// A situação de cada parcela, os mesmos rótulos do web (como a API resolve). color: a cor do texto
// e do contorno do passo na linha do tempo
import { colors } from "@/shared/theme/theme";

const INSTALLMENT_STATUS = {
  PAID: { label: "Paga", color: colors.success },
  OVERDUE: { label: "Atrasada", color: colors.danger },
  NEXT: { label: "Próxima", color: colors.warningText },
  UPCOMING: { label: "A vencer", color: colors.neutralText },
  REPLACED: { label: "Substituída pelo aditivo", color: colors.neutralText },
  CANCELED: { label: "Cancelada", color: colors.neutralText },
  ENDED: { label: "Não cobrada", color: colors.neutralText },
};

export function getInstallmentStatus(status) {
  return INSTALLMENT_STATUS[status] ?? { label: status, color: colors.neutralText };
}

// A parcela que a linha do tempo mostra primeiro: a atrasada mais antiga, senão a próxima
export function isOpenNow(status) {
  return status === "OVERDUE" || status === "NEXT";
}
