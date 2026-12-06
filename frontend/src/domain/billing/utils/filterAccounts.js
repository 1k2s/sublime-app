import { normalizeText } from "@/shared/utils/text";
import { getSituationKind } from "../display/accountSituation";

// Os filtros da lista do Financeiro: um por caso da situação, pelos casos que a API manda
// (situationKinds), sem regra no front. Um paciente pode estar em dois (ex: em atraso num contrato e
// com crédito em outro)
const kindFilter = (kind) => ({
  value: kind,
  label: getSituationKind(kind).label,
  matches: (account) => account.situationKinds.includes(kind),
});

export const ACCOUNT_FILTERS = {
  ALL: { value: "ALL", label: "Todos", matches: () => true },
  LATE: kindFilter("LATE"),
  OPEN: kindFilter("OPEN"),
  OWING: kindFilter("OWING"),
  CREDIT: kindFilter("CREDIT"),
};

// Busca e filtro em memória sobre a lista inteira (lista pequena). A ordem é a da API
export function filterAccounts(accounts, { search, filter }) {
  const term = normalizeText(search);
  const matches = ACCOUNT_FILTERS[filter]?.matches ?? ACCOUNT_FILTERS.ALL.matches;
  return accounts.filter(
    (account) => matches(account) && (!term || normalizeText(account.patientName).includes(term)),
  );
}

// A contagem de cada filtro (na lista inteira, sem a busca): { ALL: 9, LATE: 2, ... }
export function countAccounts(accounts) {
  return Object.fromEntries(
    Object.values(ACCOUNT_FILTERS).map((filter) => [filter.value, accounts.filter(filter.matches).length]),
  );
}
