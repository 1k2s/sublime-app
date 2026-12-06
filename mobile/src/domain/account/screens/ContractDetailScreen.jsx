// O detalhe de um contrato (aberto pela aba Contratos): a vigência (com o aditivo, o dia dele e o fim
// de antes, se mudou), o que foi contratado (cada item com a frequência, as sessões e o valor; o
// incluído pelo aditivo, com o selo) e o pagamento combinado (o total, a forma, as parcelas e o
// 1º vencimento). O botão escolhe o contrato para as outras abas. Tudo como a API devolve, na conta
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useLayoutEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getPaymentMethod } from "@/domain/payments/display/paymentLabels";
import { Badge } from "@/shared/components/Badge";
import { Button } from "@/shared/components/Button";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { useSelectedContract } from "../context/useSelectedContract";
import { ADDED_IN_AMENDMENT, contractTitle, frequencyText, getContractStatus, itemTitle } from "../display/accountLabels";

export function ContractDetailScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { accountQuery, options, selected, select } = useSelectedContract();
  const option = options.find((candidate) => candidate.kind === "contract" && String(candidate.contractId) === id);
  const contract = option?.contract;

  // O título do cabeçalho: o plano (e o aditivo)
  useLayoutEffect(() => {
    if (contract) navigation.setOptions({ title: contractTitle(contract.planName, contract.amendmentNumber) });
  }, [contract, navigation]);

  if (!contract) {
    return (
      <View style={styles.screen}>
        <View style={styles.content}>
          <QueryState query={accountQuery} isEmpty={Boolean(accountQuery.data)} emptyMessage="Contrato não encontrado." />
        </View>
      </View>
    );
  }

  const status = getContractStatus(contract.contractStatus);
  const installments = contract.installments;
  const isFollowed = option.key === selected?.key;
  // O aditivo mudou o fim (ex: prorrogou para caber as sessões do item incluído)
  const hasNewEnd = Boolean(contract.previousEndDate) && contract.previousEndDate !== contract.endDate;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
      <View style={styles.statusRow}>
        <Badge label={status.label} variant={status.badge} />
      </View>

      <Text style={styles.section}>Vigência</Text>
      <View style={styles.card}>
        <Row label="Início" value={formatDate(contract.startDate)} />
        <Row label="Fim" value={formatDate(contract.endDate)} isLast={!contract.amendedOn} />
        {contract.amendedOn ? (
          <Row
            label={`Aditivo ${contract.amendmentNumber}`}
            value={formatDate(contract.amendedOn)}
            isLast={!hasNewEnd}
          />
        ) : null}
        {hasNewEnd ? <Row label="Fim antes do aditivo" value={formatDate(contract.previousEndDate)} isLast /> : null}
      </View>

      <Text style={styles.section}>O que foi contratado</Text>
      <View style={styles.card}>
        {contract.items.map((item, index) => (
          <View key={itemTitle(item)} style={[styles.item, index < contract.items.length - 1 && styles.divider]}>
            <View style={styles.itemTop}>
              <Text style={styles.itemTitle}>{itemTitle(item)}</Text>
              <Text style={styles.itemTitle}>{formatCurrency(item.contractedValue)}</Text>
            </View>
            <Text style={styles.itemText}>{itemDetail(item)}</Text>
            {item.addedInCurrentVersion ? (
              <Badge label={ADDED_IN_AMENDMENT.label} variant={ADDED_IN_AMENDMENT.badge} />
            ) : null}
          </View>
        ))}
      </View>

      <Text style={styles.section}>Pagamento</Text>
      <View style={styles.card}>
        <Row label="Total" value={formatCurrency(contract.totalValue)} />
        <Row label="Forma" value={getPaymentMethod(contract.paymentMethod).label} />
        <Row
          label="Parcelas"
          value={installments.firstValue != null ? `${installments.totalCount} × ${formatCurrency(installments.firstValue)}` : "—"}
        />
        <Row label="1º vencimento" value={formatDate(installments.firstDueDate)} isLast />
      </View>

      <View style={styles.action}>
        <Button
          label={isFollowed ? "Em exibição nas outras abas" : "Mostrar nas outras abas"}
          variant={isFollowed ? "outline" : "primary"}
          shape="pill"
          disabled={isFollowed}
          onPress={() => select(option.key)}
        />
      </View>
    </ScrollView>
  );
}

// "1x por semana · 12 sessões × R$ 167,00"; no Grupo, "2x por semana · 26 aulas"
function itemDetail(item) {
  const sessions = item.groupItem ? `${item.contracted} aulas` : `${item.contracted} sessões`;
  const count = item.sessionValue != null ? `${sessions} × ${formatCurrency(item.sessionValue)}` : sessions;
  return [frequencyText(item), count].filter(Boolean).join(" · ");
}

function Row({ label, value, isLast = false }) {
  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { padding: spacing.lg, gap: spacing.sm },
  statusRow: { flexDirection: "row", paddingHorizontal: spacing.xs },
  section: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.neutralText,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: spacing.xs,
    marginTop: spacing.sm,
  },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, ...cardShadow },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  rowLabel: { fontSize: 15, color: colors.neutralText },
  rowValue: { fontSize: 15, fontWeight: "600", color: colors.title },
  item: { paddingVertical: spacing.md + 2, paddingHorizontal: spacing.lg, gap: spacing.xs },
  itemTop: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  itemTitle: { fontSize: fontSize.body, fontWeight: "700", color: colors.title },
  itemText: { fontSize: fontSize.small, color: colors.neutralText },
  action: { marginTop: spacing.md },
});
