import { formatCurrency } from "@/shared/utils/money";
import { getSituationKind, UP_TO_DATE } from "./accountSituation";

// O status de uma conta ou do paciente (o caso mais grave da situação, da API), com o mesmo rótulo
// e o mesmo selo da situação: "Em atraso", "Devendo", "Em aberto", "Com crédito" ou "Em dia". Ver
// "Situação do paciente" em Payment, no domain-model
export function getAccountStatus(status) {
  return !status || status === "UP_TO_DATE" ? UP_TO_DATE : getSituationKind(status);
}

// O saldo de atendimentos é pago − devido: negativo = usou mais do que pagou; positivo = pagou mais
// "− R$ 334,00", "+ R$ 167,00" ou "R$ 0,00". Sem cor: quem diz se o paciente deve é a situação
export function formatBalance(balance) {
  const value = Number(balance);
  if (value < 0) return `− ${formatCurrency(-value)}`;
  if (value > 0) return `+ ${formatCurrency(value)}`;
  return formatCurrency(0);
}

// A nota da célula do saldo de atendimentos, no Resumo
export const BALANCE_CELL_NOTE = "pago − consumido";
