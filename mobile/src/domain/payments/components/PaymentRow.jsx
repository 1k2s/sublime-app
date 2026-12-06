// Um pagamento numa lista: o ícone da forma, a forma (com as parcelas do cartão), a data e o
// contrato, e o valor pago. Como a API devolve. Com o currentAmendmentNumber (o aditivo do contrato
// escolhido), o pagamento feito numa versão anterior leva o selo "Antes do aditivo"
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { Badge } from "@/shared/components/Badge";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatDate, formatWeekday } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { contractText, getPaymentMethod, isBeforeAmendment, methodText } from "../display/paymentLabels";

export function PaymentRow({ payment, currentAmendmentNumber, isLast = false }) {
  const weekday = formatWeekday(payment.paidAt);
  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <View style={styles.icon}>
        <Ionicons name={getPaymentMethod(payment.paymentMethod).icon} size={20} color={colors.success} />
      </View>
      <View style={styles.body}>
        <Text style={styles.method}>{methodText(payment)}</Text>
        <Text style={styles.muted}>
          {`${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(payment.paidAt)} · ${contractText(payment)}`}
        </Text>
      </View>
      <View style={styles.side}>
        <Text style={styles.amount}>{formatCurrency(payment.amount)}</Text>
        {isBeforeAmendment(payment, currentAmendmentNumber) ? <Badge label="Antes do aditivo" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.successSoft,
  },
  body: { flex: 1, gap: 2 },
  method: { fontSize: 15, fontWeight: "600", color: colors.title },
  muted: { fontSize: 13, color: colors.neutralText },
  side: { alignItems: "flex-end", gap: 4 },
  amount: { fontSize: fontSize.body, fontWeight: "700", color: colors.title },
});
