// Formatação de valores em reais. Os valores chegam prontos da API: o app só formata, nunca calcula
const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// 1234.5 -> "R$ 1.234,50". Devolve "" para valor vazio ou inválido
export function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) ? currencyFormatter.format(number) : "";
}
