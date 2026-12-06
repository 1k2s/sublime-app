import { Eye } from "lucide-react";
import { Badge } from "@/shared/components/Badge";
import { DataTable } from "@/shared/components/DataTable";
import { IconButton } from "@/shared/components/IconButton";
import { ListMessage } from "@/shared/components/ListMessage";
import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { formatBalance, getAccountStatus } from "../display/accountStatus";
import styles from "./BillingTable.module.css";

const MESSAGES = {
  loading: "Carregando as contas...",
  error: "Não foi possível carregar as contas",
  filtered: "Nenhum paciente encontrado",
  empty: "Nenhuma conta ainda",
  emptyHint: "As contas aparecem com o primeiro contrato ou atendimento avulso.",
};

// O próximo vencimento, numa linha: a parcela vencida mais antiga (em vermelho, "01/12 · vencida"
// ou "01/11 · 2 vencidas") ou, sem vencida, a data da próxima. Tudo vem pronto da API (ver "Lista do
// Financeiro" em Payment, no domain-model)
function NextDue({ account }) {
  if (account.hasOverdue) {
    const count = account.overdueCount > 1 ? `${account.overdueCount} vencidas` : "vencida";
    return (
      <span className={styles.late}>
        {formatDate(account.oldestOverdueDate, "dd/MM")} · {count}
      </span>
    );
  }
  if (account.nextDue) return <span className={styles.name}>{formatDate(account.nextDue.dueDate, "dd/MM")}</span>;
  return <span className={styles.empty}>—</span>;
}

// Os selos da situação do paciente (os casos que a API manda) ou "Em dia"
function SituationBadges({ kinds }) {
  const statuses = kinds.length > 0 ? kinds.map(getAccountStatus) : [getAccountStatus("UP_TO_DATE")];
  return (
    <span className={styles.badges}>
      {statuses.map((status) => (
        <Badge key={status.label} variant={status.badge}>
          {status.label}
        </Badge>
      ))}
    </span>
  );
}

// accounts: as linhas da API, já na ordem (a da "Lista do Financeiro"). selectedPatientId: a conta aberta, marcada
export function BillingTable({
  accounts = [],
  isLoading = false,
  isError = false,
  hasRecords = false,
  selectedPatientId = null,
  onViewAccount,
  className,
}) {
  const columns = [
    {
      key: "patient",
      header: "Paciente",
      cell: (account) => <span className={styles.name}>{account.patientName}</span>,
    },
    {
      key: "situation",
      header: "Situação",
      skeleton: "badge",
      cell: (account) => <SituationBadges kinds={account.situationKinds} />,
    },
    {
      key: "receivable",
      header: "A receber",
      align: "right",
      cell: (account) =>
        Number(account.receivable) > 0 ? (
          <span className={styles.money}>{formatCurrency(account.receivable)}</span>
        ) : (
          <span className={styles.empty}>—</span>
        ),
    },
    {
      key: "balance",
      header: "Saldo de atendimentos",
      align: "right",
      cell: (account) => <span className={styles.balance}>{formatBalance(account.balance)}</span>,
    },
    { key: "nextDue", header: "Próximo vencimento", cell: (account) => <NextDue account={account} /> },
    {
      key: "actions",
      header: "Detalhes",
      align: "center",
      skeleton: "icon",
      cell: (account) => (
        <IconButton
          label={`Ver a conta de ${account.patientName}`}
          title="Ver detalhes"
          onClick={() => onViewAccount?.(account)}
        >
          <Eye size={16} />
        </IconButton>
      ),
    },
  ];

  if (isLoading) {
    return <DataTable columns={columns} isLoading loadingLabel={MESSAGES.loading} className={className} />;
  }
  if (isError || accounts.length === 0) {
    return <ListMessage isError={isError} hasRecords={hasRecords} messages={MESSAGES} className={className} />;
  }

  // A linha inteira abre a conta (o botão do olho continua, para o teclado)
  return (
    <DataTable
      columns={columns}
      rows={accounts}
      getRowKey={(account) => account.patientId}
      onRowClick={(account) => onViewAccount?.(account)}
      selectedRowKey={selectedPatientId}
      className={className}
    />
  );
}
