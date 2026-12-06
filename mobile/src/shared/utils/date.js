// Formatação das datas da API (ISO, "2026-12-04"). Sem converter para Date: uma data sem hora,
// convertida, pode virar o dia anterior no fuso do celular

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function parts(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate ?? "");
  return match ? { year: match[1], month: match[2], day: match[3] } : null;
}

// "2026-12-04" -> "04/12/2026"
export function formatDate(isoDate) {
  const date = parts(isoDate);
  return date ? `${date.day}/${date.month}/${date.year}` : "";
}

// "2026-12-04" -> "04/12"
export function formatShortDate(isoDate) {
  const date = parts(isoDate);
  return date ? `${date.day}/${date.month}` : "";
}

// "2026-12-04" -> "sex" (o dia da semana, pelo calendário, sem fuso)
export function formatWeekday(isoDate) {
  const date = parts(isoDate);
  if (!date) return "";
  const utc = new Date(Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day)));
  return WEEKDAYS[utc.getUTCDay()];
}

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const SHORT_MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

// "2026-12-04" -> "04"
export function formatDay(isoDate) {
  return parts(isoDate)?.day ?? "";
}

// "2026-12-04" -> "DEZ"
export function formatShortMonth(isoDate) {
  const date = parts(isoDate);
  return date ? SHORT_MONTHS[Number(date.month) - 1] : "";
}

// "2026-12" ou "2026-12-04" -> "Dezembro de 2026" (o título dos grupos por mês)
export function formatMonthYear(isoDate) {
  const match = /^(\d{4})-(\d{2})/.exec(isoDate ?? "");
  if (!match) return "";
  const month = MONTHS[Number(match[2]) - 1];
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} de ${match[1]}`;
}

// A data de hoje no celular, no formato da API ("2026-12-05")
export function todayIso(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

// "05/12/2026" (o que a pessoa digita) -> "2026-12-05"; null se não for uma data completa
export function parseBrDate(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((text ?? "").trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const utc = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const valid = utc.getUTCFullYear() === Number(year) && utc.getUTCMonth() === Number(month) - 1;
  return valid ? `${year}-${month}-${day}` : null;
}

// Põe as barras enquanto a pessoa digita: "05122026" -> "05/12/2026"
export function maskBrDate(text) {
  const digits = (text ?? "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

// Agrupa uma lista já ordenada pelo mês do campo de data, mantendo a ordem: [{ month, items }]
export function groupByMonth(items, dateOf) {
  const groups = [];
  for (const item of items) {
    const month = (dateOf(item) ?? "").slice(0, 7);
    const last = groups[groups.length - 1];
    if (last?.month === month) {
      last.items.push(item);
    } else {
      groups.push({ month, items: [item] });
    }
  }
  return groups;
}
