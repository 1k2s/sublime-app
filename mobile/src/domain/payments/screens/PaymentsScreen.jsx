// Todos os pagamentos do contrato escolhido (o "Ver todos" do Financeiro), do mais recente para o mais
// antigo, agrupados por mês, com os filtros do período e da forma (filtros da tela, sobre a lista que
// a API já devolveu)
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelectedContract } from "@/domain/account/context/useSelectedContract";
import { isOfSelection } from "@/domain/account/utils/selection";
import { Chip } from "@/shared/components/Chip";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatMonthYear, groupByMonth } from "@/shared/utils/date";
import { isInPeriod, PERIOD_LABELS, PERIODS } from "@/shared/utils/period";
import { useMyPayments } from "../api/paymentsApi";
import { PaymentRow } from "../components/PaymentRow";
import { getPaymentMethod } from "../display/paymentLabels";

const PAYMENT_PERIODS = [PERIODS.ALL, PERIODS.THIS_MONTH, PERIODS.LAST_MONTH, PERIODS.THIS_YEAR];

export function PaymentsScreen() {
  const insets = useSafeAreaInsets();
  const { selected } = useSelectedContract();
  const paymentsQuery = useMyPayments();
  const [period, setPeriod] = useState(PERIODS.ALL);
  const [method, setMethod] = useState(null);

  const ofContract = (paymentsQuery.data ?? []).filter((payment) => isOfSelection(payment.currentContractId, selected));
  // As formas que aparecem nos pagamentos (as opções do filtro)
  const methods = [...new Set(ofContract.map((payment) => payment.paymentMethod))];
  const visible = ofContract.filter(
    (payment) => isInPeriod(payment.paidAt, { period }) && (!method || payment.paymentMethod === method)
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
    >
      {selected ? <Text style={styles.contract}>{selected.label}</Text> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {PAYMENT_PERIODS.map((option) => (
          <Chip key={option} label={PERIOD_LABELS[option]} selected={period === option} onPress={() => setPeriod(option)} />
        ))}
      </ScrollView>
      {methods.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Todas as formas" selected={method === null} onPress={() => setMethod(null)} />
          {methods.map((option) => (
            <Chip
              key={option}
              label={getPaymentMethod(option).label}
              icon={getPaymentMethod(option).icon}
              selected={method === option}
              onPress={() => setMethod(option)}
            />
          ))}
        </ScrollView>
      ) : null}

      <Text style={styles.count}>{visible.length === 1 ? "1 pagamento" : `${visible.length} pagamentos`}</Text>

      <QueryState
        query={paymentsQuery}
        isEmpty={visible.length === 0}
        emptyMessage={ofContract.length > 0 ? "Nenhum pagamento com esses filtros." : "Nenhum pagamento registrado."}
      />

      {groupByMonth(visible, (payment) => payment.paidAt).map((group) => (
        <View key={group.month} style={styles.group}>
          <Text style={styles.month}>{formatMonthYear(group.month)}</Text>
          <View style={styles.card}>
            {group.items.map((payment, index) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                currentAmendmentNumber={selected?.contract?.amendmentNumber}
                isLast={index === group.items.length - 1}
              />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { padding: spacing.lg, gap: spacing.md },
  contract: { fontSize: fontSize.body, fontWeight: "700", color: colors.title, paddingHorizontal: spacing.xs },
  chips: { gap: spacing.sm },
  count: { fontSize: 13, color: colors.neutralText, paddingHorizontal: spacing.xs },
  group: { gap: spacing.sm },
  month: { fontSize: 13, fontWeight: "700", color: colors.neutralText, textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, ...cardShadow },
});
