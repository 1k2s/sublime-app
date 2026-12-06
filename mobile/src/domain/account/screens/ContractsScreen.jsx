// A aba Contratos: o vigente em cima, os encerrados (vencido, encerrado, cancelado) embaixo e, se
// houver, as sessões avulsas. O contrato acompanhado nas outras abas leva a marca "Acompanhando". O
// toque num contrato abre o detalhe (onde se escolhe acompanhá-lo); nos avulsos, escolhe direto
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Badge } from "@/shared/components/Badge";
import { HeaderScreen } from "@/shared/components/HeaderScreen";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { useSelectedContract } from "../context/useSelectedContract";
import { contractTitle, frequencyText, getContractStatus, itemTitle } from "../display/accountLabels";

export function ContractsScreen() {
  const router = useRouter();
  const { accountQuery, options, selected, select } = useSelectedContract();
  const contracts = options.filter((option) => option.kind === "contract");
  const current = contracts.filter((option) => option.contract.contractStatus === "CURRENT");
  const ended = contracts.filter((option) => option.contract.contractStatus !== "CURRENT");
  const single = options.find((option) => option.kind === "single");
  const countText = contracts.length === 1 ? "1 contrato" : `${contracts.length} contratos`;

  const header = (
    <>
      <Text style={styles.title}>Contratos</Text>
      <Text style={styles.headerCount}>{countText}</Text>
    </>
  );

  function renderContract(option) {
    return (
      <ContractCard
        key={option.key}
        contract={option.contract}
        isFollowed={option.key === selected?.key}
        onPress={() => router.push(`/contract/${option.contractId}`)}
      />
    );
  }

  return (
    <HeaderScreen header={header} onRefresh={() => accountQuery.refetch()} isRefreshing={accountQuery.isRefetching}>
      <QueryState
        query={accountQuery}
        isEmpty={Boolean(accountQuery.data) && options.length === 0}
        emptyMessage="Você ainda não tem contrato na clínica."
      />
      {accountQuery.data ? (
        <>
          <Text style={styles.section}>Vigente</Text>
          {current.length > 0 ? current.map(renderContract) : <Text style={styles.empty}>Nenhum contrato vigente.</Text>}

          <Text style={styles.section}>Encerrados</Text>
          {ended.length > 0 ? ended.map(renderContract) : <Text style={styles.empty}>Nenhum contrato encerrado.</Text>}

          {single ? (
            <>
              <Text style={styles.section}>Sem contrato</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => select(single.key)}
                style={({ pressed }) => [styles.card, single.key === selected?.key && styles.cardFollowed, pressed && styles.pressed]}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>Sessões avulsas</Text>
                  {single.key === selected?.key ? <FollowedMark /> : null}
                </View>
                <Text style={styles.cardText}>{`Sessões ${formatCurrency(single.singleSession.due)} · pago ${formatCurrency(single.singleSession.paid)}`}</Text>
              </Pressable>
            </>
          ) : null}
        </>
      ) : null}
    </HeaderScreen>
  );
}

function ContractCard({ contract, isFollowed, onPress }) {
  const status = getContractStatus(contract.contractStatus);
  const [main] = contract.items;
  const installments = contract.installments.totalCount;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre o detalhe do contrato"
      onPress={onPress}
      style={({ pressed }) => [styles.card, isFollowed && styles.cardFollowed, pressed && styles.pressed]}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardTitle}>{contractTitle(contract.planName, contract.amendmentNumber)}</Text>
        <Badge label={status.label} variant={status.badge} />
      </View>
      {main ? <Text style={styles.cardText}>{[itemTitle(main), frequencyText(main)].filter(Boolean).join(" · ")}</Text> : null}
      <Text style={styles.cardText}>{`${formatDate(contract.startDate)} a ${formatDate(contract.endDate)}`}</Text>
      <View style={styles.cardBottom}>
        <Text style={styles.cardTotal}>
          {`${formatCurrency(contract.totalValue)} · ${installments === 1 ? "1 parcela" : `${installments} parcelas`}`}
        </Text>
        {isFollowed ? <FollowedMark /> : <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
      </View>
    </Pressable>
  );
}

function FollowedMark() {
  return (
    <View style={styles.followed}>
      <Ionicons name="checkmark" size={16} color={colors.primaryStrong} />
      <Text style={styles.followedText}>Acompanhando</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.surface },
  headerCount: { fontSize: fontSize.small, color: colors.onPrimaryMuted },
  section: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.neutralText,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: spacing.xs,
    marginTop: spacing.xs,
  },
  empty: { fontSize: fontSize.small, color: colors.neutralText, paddingHorizontal: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: "transparent",
    padding: spacing.lg,
    gap: spacing.sm,
    ...cardShadow,
  },
  cardFollowed: { borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  cardTitle: { flexShrink: 1, fontSize: 18, fontWeight: "700", color: colors.title },
  cardText: { fontSize: fontSize.small, color: colors.text },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm + 2,
  },
  cardTotal: { fontSize: 15, fontWeight: "700", color: colors.title },
  followed: { flexDirection: "row", alignItems: "center", gap: 4 },
  followedText: { fontSize: 13, fontWeight: "700", color: colors.primaryStrong },
});
