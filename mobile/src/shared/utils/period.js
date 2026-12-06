// Os períodos dos filtros das listas (sessões e pagamentos). Filtrar a lista na tela não é regra de
// negócio: a API já devolveu tudo; aqui só se escolhe o que mostrar. As datas são as da API (ISO)
import { parseBrDate, todayIso } from "./date";

export const PERIODS = {
  ALL: "all",
  THIS_MONTH: "thisMonth",
  LAST_MONTH: "lastMonth",
  THIS_YEAR: "thisYear",
  CUSTOM: "custom",
};

export const PERIOD_LABELS = {
  [PERIODS.ALL]: "Tudo",
  [PERIODS.THIS_MONTH]: "Este mês",
  [PERIODS.LAST_MONTH]: "Mês passado",
  [PERIODS.THIS_YEAR]: "Este ano",
  [PERIODS.CUSTOM]: "Personalizado",
};

function previousMonth(isoMonth) {
  const [year, month] = isoMonth.split("-").map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
}

// Se a data (ISO) está no período. No personalizado, from e to são o que a pessoa digitou
// ("dd/mm/aaaa"); a ponta incompleta não limita
export function isInPeriod(isoDate, { period, from, to }, today = todayIso()) {
  const date = (isoDate ?? "").slice(0, 10);
  switch (period) {
    case PERIODS.THIS_MONTH:
      return date.startsWith(today.slice(0, 7));
    case PERIODS.LAST_MONTH:
      return date.startsWith(previousMonth(today.slice(0, 7)));
    case PERIODS.THIS_YEAR:
      return date.startsWith(today.slice(0, 4));
    case PERIODS.CUSTOM: {
      const start = parseBrDate(from);
      const end = parseBrDate(to);
      return (!start || date >= start) && (!end || date <= end);
    }
    default:
      return true;
  }
}
