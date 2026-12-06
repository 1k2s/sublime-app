import { formatCurrency } from "@/shared/utils/money";

// A situação do paciente numa conta (contrato ou avulso), como a API resolve: uma linha por caso
// (em atraso, em aberto, devendo, com crédito), cada uma com o valor e de onde vem; sem linhas, em
// dia. Os mesmos textos do app. Ver "Situação do paciente" em Payment, no domain-model.
// badge: a variante do Badge; tone: a cor do valor
const SITUATION_KINDS = {
  LATE: { label: "Em atraso", badge: "inactive", tone: "negative", sign: "−" },
  OPEN: { label: "Em aberto", badge: "warning", tone: "warning", sign: "" },
  OWING: { label: "Devendo", badge: "inactive", tone: "negative", sign: "−" },
  CREDIT: { label: "Com crédito", badge: "suggestion", tone: "positive", sign: "" },
};

const SITUATION_ORIGINS = {
  INSTALLMENTS: "parcela do contrato",
  OUT_OF_CONTRACT: "fora do contrato",
  BEYOND_CONTRACT: "além do contratado",
  CONTRACT_BALANCE: "saldo do contrato",
  SINGLE_SESSION: "sessão avulsa",
};

export const UP_TO_DATE = { label: "Em dia", badge: "active" };

// O rótulo, o selo e a cor de um caso (LATE, OPEN, OWING, CREDIT)
export function getSituationKind(kind) {
  return SITUATION_KINDS[kind] ?? { label: kind, badge: "neutral", tone: null, sign: "" };
}

// Uma linha da situação: o rótulo, o selo, a cor, o valor ("−R$ 668,00") e de onde vem
// ("parcela do contrato")
export function describeSituationItem(item) {
  const kind = getSituationKind(item.kind);
  return {
    ...kind,
    amount: `${kind.sign}${formatCurrency(item.amount)}`,
    detail: item.origins.map((origin) => SITUATION_ORIGINS[origin]).filter(Boolean).join(" e "),
  };
}
