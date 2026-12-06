// Os rótulos da conta, os mesmos do web (como a API resolve, sem regra no app). badge: a variante do Badge
import { colors } from "@/shared/theme/theme";
import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";

const CONTRACT_STATUS = {
  CURRENT: { label: "Vigente", badge: "active" },
  EXPIRED: { label: "Vencido", badge: "warning" },
  CLOSED: { label: "Encerrado", badge: "neutral" },
  CANCELED: { label: "Cancelado", badge: "inactive" },
};

export function getContractStatus(status) {
  return CONTRACT_STATUS[status] ?? { label: status, badge: "neutral" };
}

// "Evolução" ou "Evolução · Aditivo 1"
export function contractTitle(planName, amendmentNumber) {
  return amendmentNumber > 0 ? `${planName} · Aditivo ${amendmentNumber}` : planName;
}

// "Rafael Almeida Souza" -> "Rafael" (a saudação do Início)
export function firstName(fullName) {
  return (fullName ?? "").trim().split(/\s+/)[0] ?? "";
}

// "Bom dia", "Boa tarde" ou "Boa noite", pela hora do celular
export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Bom dia";
  return hour < 18 ? "Boa tarde" : "Boa noite";
}

// O item do contrato: "RPG · 60 min" ou, no Grupo, "Pilates em Grupo · 2x por semana"
export function itemTitle(item) {
  if (item.groupItem) {
    return item.weeklyFrequency ? `${item.techniqueName} · ${item.weeklyFrequency}x por semana` : item.techniqueName;
  }
  return item.durationMinutes ? `${item.techniqueName} · ${item.durationMinutes} min` : item.techniqueName;
}

// "6 de 12 sessões" (no Grupo, "aulas")
export function itemUsageText(item) {
  return `${item.used} de ${item.contracted} ${item.groupItem ? "aulas" : "sessões"}`;
}

// A frequência do item por duração, os mesmos rótulos do web (o SessionFrequency do backend)
const FREQUENCIES = {
  ONCE_A_WEEK: "1x por semana",
  TWICE_A_WEEK: "2x por semana",
  THREE_TIMES_A_WEEK: "3x por semana",
  FOUR_TIMES_A_WEEK: "4x por semana",
  FIVE_TIMES_A_WEEK: "5x por semana",
  BIWEEKLY: "Quinzenal",
  MONTHLY: "1x por mês",
};

// "1x por semana"; no Grupo, a frequência das aulas ("2x por semana")
export function frequencyText(item) {
  if (item.groupItem) return item.weeklyFrequency ? `${item.weeklyFrequency}x por semana` : null;
  return FREQUENCIES[item.frequency] ?? null;
}

// A linha do contrato nos cabeçalhos: "Evolução · RPG 60 min · 1x por semana" (pelo primeiro item;
// os outros aparecem no detalhe do contrato)
export function contractHeaderText(contract) {
  const [main] = contract.items;
  if (!main) return contractTitle(contract.planName, contract.amendmentNumber);
  const technique = main.durationMinutes ? `${main.techniqueName} ${main.durationMinutes} min` : main.techniqueName;
  return [contractTitle(contract.planName, contract.amendmentNumber), technique, frequencyText(main)]
    .filter(Boolean)
    .join(" · ");
}

// A situação do paciente numa conta, como a API resolve (ver "Situação do paciente" em Payment, no
// domain-model): uma linha por caso; nenhuma = em dia. sign: o em atraso e o devendo aparecem como
// saldo negativo; o em aberto e o crédito, pelo valor
const SITUATION_KINDS = {
  LATE: { label: "Em atraso", badge: "inactive", color: colors.danger, sign: "−" },
  OPEN: { label: "Em aberto", badge: "warning", color: colors.warningText, sign: "" },
  OWING: { label: "Devendo", badge: "inactive", color: colors.danger, sign: "−" },
  CREDIT: { label: "Com crédito", badge: "suggestion", color: colors.info, sign: "" },
};

const SITUATION_ORIGINS = {
  INSTALLMENTS: "parcela do contrato",
  OUT_OF_CONTRACT: "fora do contrato",
  BEYOND_CONTRACT: "além do contratado",
  CONTRACT_BALANCE: "saldo do contrato",
  SINGLE_SESSION: "sessão avulsa",
};

export const UP_TO_DATE = { label: "Em dia", badge: "active" };

// Uma linha da situação: o rótulo, a cor, o valor ("−R$ 668,00") e de onde vem ("parcela do contrato")
export function describeSituationItem(item) {
  const kind = SITUATION_KINDS[item.kind] ?? { label: item.kind, badge: "neutral", color: colors.title, sign: "" };
  return {
    ...kind,
    amount: `${kind.sign}${formatCurrency(item.amount)}`,
    detail: item.origins.map((origin) => SITUATION_ORIGINS[origin]).filter(Boolean).join(" e "),
  };
}

// "Vigente até 15/02/2027" ou "Encerrado · fim em 15/02/2027"
export function contractPeriodText(contract) {
  const end = formatDate(contract.endDate);
  if (contract.contractStatus === "CURRENT") return `Vigente até ${end}`;
  return `${getContractStatus(contract.contractStatus).label} · fim em ${end}`;
}

// O selo do item que o aditivo incluiu: o mesmo texto e a mesma cor do web
export const ADDED_IN_AMENDMENT = { label: "Novo no aditivo", badge: "suggestion" };
