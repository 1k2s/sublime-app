// O Financeiro do contrato em exibição, numa tela só: no cabeçalho verde, o total do contrato e o
// pago; embaixo, a situação do paciente (em dia, em atraso, em aberto...), a linha do tempo das
// parcelas e os últimos pagamentos, com o "Ver todos" (a lista inteira, com os filtros). Os números
// e a situação vêm prontos da API
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMyPayments } from "@/domain/payments/api/paymentsApi";
import { PaymentRow } from "@/domain/payments/components/PaymentRow";
import { HeaderScreen } from "@/shared/components/HeaderScreen";
import { ProgressBar } from "@/shared/components/ProgressBar";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatCurrency } from "@/shared/utils/money";
import { useMyInstallments } from "../api/installmentsApi";
import { InstallmentTimeline } from "../components/InstallmentTimeline";
import { SituationCard } from "../components/SituationCard";
import { useSelectedContract } from "../context/useSelectedContract";
import { contractHeaderText } from "../display/accountLabels";
import { isOfSelection } from "../utils/selection";

const RECENT_PAYMENTS = 5;

export function FinanceScreen() {
  const router = useRouter();
  const { accountQuery, selected } = useSelectedContract();
  const paymentsQuery = useMyPayments();
  const installmentsQuery = useMyInstallments(selected?.kind === "contract" ? selected.contractId : null);

  // O total (do contrato, ou o das sessões no avulso), o pago e a situação
  const isContract = selected?.kind === "contract";
  const totals = isContract ? selected.contract : selected?.singleSession;
  const payments = (paymentsQuery.data ?? []).filter((payment) => isOfSelection(payment.currentContractId, selected));
  const recentPayments = payments.slice(0, RECENT_PAYMENTS);

  function refresh() {
    accountQuery.refetch();
    paymentsQuery.refetch();
    if (selected?.kind === "contract") installmentsQuery.refetch();
  }

  const header = (
    <>
      <Text style={styles.title}>Financeiro</Text>
      {selected ? (
        <Text style={styles.totalLabel}>{isContract ? contractHeaderText(selected.contract) : "Sessões avulsas"}</Text>
      ) : null}
      {totals ? (
        <View style={styles.totals}>
          <View>
            <Text style={styles.totalLabel}>{isContract ? "Contrato" : "Sessões"}</Text>
            <Text style={styles.totalValue}>{formatCurrency(isContract ? totals.totalValue : totals.due)}</Text>
          </View>
          <View>
            <Text style={styles.totalLabel}>Pago</Text>
            <Text style={styles.totalValue}>{formatCurrency(totals.paid)}</Text>
          </View>
        </View>
      ) : null}
    </>
  );

  return (
    <HeaderScreen
      header={header}
      overlap={totals ? 40 : 0}
      onRefresh={refresh}
      isRefreshing={accountQuery.isRefetching || paymentsQuery.isRefetching || installmentsQuery.isRefetching}
    >
      <QueryState query={accountQuery} />
      {totals ? <SituationCard situation={totals.situation} /> : null}

      {selected?.kind === "contract" ? (
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.sectionTitle}>Parcelas</Text>
            <Text style={styles.muted}>
              {`${selected.contract.installments.paidCount} de ${selected.contract.installments.totalCount} pagas`}
            </Text>
          </View>
          <View style={styles.cardPadding}>
            <ProgressBar value={selected.contract.installments.paidCount} total={selected.contract.installments.totalCount} height={6} />
          </View>
          <QueryState query={installmentsQuery} />
          {installmentsQuery.data ? (
            <InstallmentTimeline
              installments={installmentsQuery.data.installments}
              paidBeforeAmendment={installmentsQuery.data.paidBeforeAmendment}
            />
          ) : null}
        </View>
      ) : null}

      {selected ? (
        <>
          <Text style={[styles.sectionTitle, styles.sectionSpacing]}>Pagamentos</Text>
          <QueryState query={paymentsQuery} isEmpty={payments.length === 0} emptyMessage="Nenhum pagamento registrado." />
          {recentPayments.length > 0 ? (
            <View style={styles.listCard}>
              {recentPayments.map((payment, index) => (
                <PaymentRow
                  key={payment.id}
                  payment={payment}
                  currentAmendmentNumber={selected.contract?.amendmentNumber}
                  isLast={index === recentPayments.length - 1}
                />
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/payments")}
                style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
              >
                <Text style={styles.seeAllLabel}>{`Ver todos (${payments.length})`}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.primaryStrong} />
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </HeaderScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.surface },
  totals: { flexDirection: "row", gap: spacing.xxl },
  totalLabel: { fontSize: 13, color: colors.onPrimaryMuted },
  totalValue: { fontSize: 24, fontWeight: "700", color: colors.surface },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, paddingVertical: spacing.lg, gap: spacing.md, ...cardShadow },
  cardTitleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  cardPadding: { paddingHorizontal: spacing.lg },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.title },
  sectionSpacing: { paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  muted: { fontSize: 13, color: colors.neutralText },
  listCard: { backgroundColor: colors.surface, borderRadius: radius.xl, ...cardShadow },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: 50,
    borderTopWidth: 1,
    borderTopColor: colors.rowLine,
  },
  seeAllLabel: { fontSize: fontSize.body, fontWeight: "600", color: colors.primaryStrong },
  pressed: { opacity: 0.6 },
});
