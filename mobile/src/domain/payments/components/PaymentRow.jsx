// Um pagamento numa lista: o ícone da forma, a forma (com as parcelas do cartão), a data e o
// contrato, e o valor pago. Como a API devolve
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatDate, formatWeekday } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { contractText, getPaymentMethod, methodText } from "../display/paymentLabels";

export function PaymentRow({ payment, isLast = false }) {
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
      <Text style={styles.amount}>{formatCurrency(payment.amount)}</Text>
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
  amount: { fontSize: fontSize.body, fontWeight: "700", color: colors.title },
});
