import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { formatContractLabel } from "../display/accountLabels";
import { BALANCE_CELL_NOTE, formatBalance } from "../display/accountStatus";
import { formatWarning } from "../display/accountWarnings";
import { AccountCells } from "./AccountCells";
import { ItemUsageBar } from "./ItemUsageBar";
import { SituationPanel } from "./SituationPanel";
import styles from "./ContractAccountCard.module.css";

function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

// O consumido do cartão é o devido (o consumo + as mensalidades vencidas do Grupo): assim as
// células fecham (pago − consumido = saldo de atendimentos). Tudo vem pronto da API
function consumedNote(account) {
  const sessions = plural(account.sessionsUsed, "sessão", "sessões");
  return Number(account.groupFeesDue) > 0 ? `${sessions} + ${formatCurrency(account.groupFeesDue)} do Grupo` : sessions;
}

// O subtítulo do cartão, pelo status do contrato (da API): a vigência, o vencido com pendência, o
// encerrado ou o cancelado
function subtitleOf(account) {
  const endDate = formatDate(account.endDate);
  switch (account.contractStatus) {
    case "EXPIRED":
      return `vencido em ${endDate} · com pendência`;
    case "CLOSED":
      return `encerrado em ${endDate}`;
    case "CANCELED":
      return "contrato cancelado";
    default:
      return `vigência até ${endDate}`;
  }
}

// A nota do pago: o % do total e, com transferências de saldo, o crédito recebido ou o enviado
function paidNote(account) {
  return [
    `${account.paidPercentage}% do total`,
    Number(account.creditReceived) > 0 && `inclui ${formatCurrency(account.creditReceived)} de crédito`,
    Number(account.creditTransferred) > 0 && `${formatCurrency(account.creditTransferred)} passados a outro contrato`,
  ]
    .filter(Boolean)
    .join(" · ");
}

// O rodapé da situação: "Próxima parcela · vence 01/01 · R$ 668,00 · 1 de 3 pagas" ou, sem a
// próxima, "3 de 3 parcelas pagas"
function InstallmentsFooter({ installments }) {
  const { paidCount, totalCount, next } = installments;
  if (!next) return `${paidCount} de ${totalCount} parcelas pagas`;
  return (
    <>
      {`Próxima parcela · vence ${formatDate(next.dueDate, "dd/MM")} · `}
      <strong>{formatCurrency(next.amount)}</strong>
      {` · ${paidCount} de ${totalCount} pagas`}
    </>
  );
}

// O aviso de parcela vencida sai do cartão: a situação já mostra o atraso
function cardWarnings(warnings) {
  return warnings.filter((warning) => warning.type !== "OVERDUE_INSTALLMENTS");
}

// O cartão de um contrato no Resumo da conta: o plano e a versão, as quatro células (total do
// contrato, pago, consumido e o saldo de atendimentos, sem cor), a situação do paciente com a
// próxima parcela no rodapé, os avisos e o uso de cada item. Quem diz se o paciente deve é a
// situação, não o saldo
export function ContractAccountCard({ account, onViewInstallments }) {
  const warnings = cardWarnings(account.warnings);
  const cells = [
    {
      label: "Total do contrato",
      value: formatCurrency(account.totalValue),
      note: `em ${plural(account.installments.totalCount, "parcela", "parcelas")}`,
    },
    { label: "Pago", value: formatCurrency(account.paid), note: paidNote(account) },
    { label: "Consumido", value: formatCurrency(account.due), note: consumedNote(account) },
    { label: "Saldo de atendimentos", value: formatBalance(account.balance), note: BALANCE_CELL_NOTE },
  ];

  return (
    <div className={styles.card}>
      <AccountCells
        title={formatContractLabel(account)}
        subtitle={subtitleOf(account)}
        cells={cells}
      />

      <SituationPanel
        situation={account.situation}
        footer={<InstallmentsFooter installments={account.installments} />}
        onViewInstallments={onViewInstallments}
      />

      {warnings.length > 0 && (
        <ul className={styles.warnings}>
          {warnings.map((warning) => (
            <li key={`${warning.type}-${warning.techniqueName ?? ""}`}>{formatWarning(warning)}</li>
          ))}
        </ul>
      )}

      {account.items.length > 0 && (
        <div className={styles.section}>
          {account.items.map((item) => (
            <ItemUsageBar key={item.pricingGroupId} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
