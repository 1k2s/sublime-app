import { formatDate } from "@/shared/utils/date";

// O rótulo de cada opção do "o que está sendo pago", com os tipos do PaymentSuggestion do backend.
// O valor, a data e o destino vêm prontos da API (paymentSuggestions da conta)
const SUGGESTION_LABELS = {
  // "vence": sem a palavra, o "(11/12)" parecia "parcela 11 de 12"
  OPEN_INSTALLMENT: ({ dueDate }) => `Parcela em aberto (vence ${formatDate(dueDate, "dd/MM")})`,
  ALL_OPEN_INSTALLMENTS: () => "Todas as parcelas em aberto",
  OPEN_SESSIONS: () => "Sessões em aberto",
  BALANCE_DUE: () => "Saldo de atendimentos",
  SINGLE_SESSION_DUE: () => "Débito em aberto",
};

export const OTHER_AMOUNT = "OTHER";

export function getSuggestionLabel(suggestion) {
  return SUGGESTION_LABELS[suggestion.type]?.(suggestion) ?? suggestion.type;
}

// O destino do pagamento (o PaymentDestination do backend): a escolha do "Outro valor"; nas
// sugestões, ele vem da API. Ver "Destino do pagamento" em Payment, no domain-model
export const DESTINATION_OPTIONS = [
  { value: "INSTALLMENTS", label: "Parcelas do contrato" },
  { value: "OPEN_SESSIONS", label: "Sessões em aberto" },
];

const OPEN_ORIGIN_LABELS = {
  OUT_OF_CONTRACT: "fora do contrato",
  BEYOND_CONTRACT: "além do contratado",
};

// De onde vêm as sessões em aberto ("fora do contrato", "além do contratado" ou os dois), pela
// linha "em aberto" da situação do contrato (da API)
export function getOpenSessionsDetail(contract) {
  const open = contract?.situation?.find((item) => item.kind === "OPEN");
  return (open?.origins ?? []).map((origin) => OPEN_ORIGIN_LABELS[origin]).filter(Boolean).join(" e ");
}
