// O Início: a saudação, o contrato em exibição ("Evolução · RPG 60 min · 1x por semana", escolhido
// na aba Contratos) e o anel das sessões no cabeçalho verde; embaixo, a próxima parcela e a situação
// do paciente, e as últimas sessões. Os números e a situação vêm prontos da API
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSession } from "@/domain/auth/context/useSession";
import { useMySessions } from "@/domain/sessions/api/sessionsApi";
import { SessionRow } from "@/domain/sessions/components/SessionRow";
import { Badge } from "@/shared/components/Badge";
import { HeaderScreen } from "@/shared/components/HeaderScreen";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatShortDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { SessionRing } from "../components/SessionRing";
import { SituationCard } from "../components/SituationCard";
import { useSelectedContract } from "../context/useSelectedContract";
import {
  contractHeaderText,
  contractPeriodText,
  describeSituationItem,
  firstName,
  greeting,
  itemTitle,
  itemUsageText,
  UP_TO_DATE,
} from "../display/accountLabels";
import { isOfSelection } from "../utils/selection";

const RECENT_SESSIONS = 4;

export function HomeScreen() {
  const router = useRouter();
  const { signOut } = useSession();
  const { accountQuery, options, selected } = useSelectedContract();
  const sessionsQuery = useMySessions();
  const account = accountQuery.data;
  const recentSessions = (sessionsQuery.data ?? [])
    .filter((session) => isOfSelection(session.contractId, selected))
    .slice(0, RECENT_SESSIONS);
  const hasCards = Boolean(selected);

  function refresh() {
    accountQuery.refetch();
    sessionsQuery.refetch();
  }

  // Sair pede confirmação (o diálogo do sistema), para um toque sem querer não deslogar
  function confirmSignOut() {
    Alert.alert("Sair do app?", "Para entrar de novo, use o seu e-mail e a sua senha.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: signOut },
    ]);
  }

  const header = (
    <>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.greeting}>{`${greeting()},`}</Text>
          <Text style={styles.name}>{firstName(account?.patientName)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Sair" onPress={confirmSignOut} style={styles.signOut} hitSlop={8}>
          <Ionicons name="log-out-outline" size={20} color={colors.surface} />
        </Pressable>
      </View>
      {selected?.kind === "contract" ? (
        <>
          <View>
            <Text style={styles.onPrimaryMuted}>{contractHeaderText(selected.contract)}</Text>
            <Text style={styles.onPrimaryMuted}>{contractPeriodText(selected.contract)}</Text>
          </View>
          <ContractSummary contract={selected.contract} />
        </>
      ) : null}
      {selected?.kind === "single" ? <Text style={styles.onPrimaryMuted}>Sessões avulsas, sem contrato</Text> : null}
    </>
  );

  return (
    <HeaderScreen
      header={header}
      overlap={hasCards ? 48 : 0}
      onRefresh={refresh}
      isRefreshing={accountQuery.isRefetching || sessionsQuery.isRefetching}
    >
      <QueryState
        query={accountQuery}
        isEmpty={Boolean(account) && options.length === 0}
        emptyMessage="Você ainda não tem contrato nem sessões na clínica."
      />
      {selected?.kind === "contract" ? <ContractCards contract={selected.contract} /> : null}
      {selected?.kind === "single" ? (
        <SituationCard
          situation={selected.singleSession.situation}
          footer={
            <Text style={styles.footerText}>
              {`Sessões ${formatCurrency(selected.singleSession.due)} · pago ${formatCurrency(selected.singleSession.paid)}`}
            </Text>
          }
        />
      ) : null}

      {hasCards ? (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Últimas sessões</Text>
            <Pressable accessibilityRole="link" onPress={() => router.navigate("/sessions")} hitSlop={10}>
              <Text style={styles.link}>Ver todas</Text>
            </Pressable>
          </View>
          <QueryState
            query={sessionsQuery}
            isEmpty={recentSessions.length === 0}
            emptyMessage="Nenhuma sessão ainda."
          />
          {recentSessions.length > 0 ? (
            <View style={styles.listCard}>
              {recentSessions.map((session, index) => (
                <SessionRow key={session.consultationId} session={session} isLast={index === recentSessions.length - 1} />
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </HeaderScreen>
  );
}

// No cabeçalho, as sessões de cada técnica contratada: com um item, o anel ("RPG · 5 de 12
// sessões"); com mais de um, um anel menor por técnica, lado a lado numa faixa que arrasta para o
// lado quando não cabe (como a linha do tempo das parcelas), com o nome embaixo. O que o aditivo
// mudou fica no detalhe do contrato. A vigência fica no topo, embaixo do contrato
function ContractSummary({ contract }) {
  const items = contract.items;
  if (items.length === 0) return null;

  if (items.length === 1) {
    const [main] = items;
    return (
      <View style={styles.ringRow}>
        <SessionRing used={main.used} contracted={main.contracted} />
        <View style={styles.ringText}>
          <Text style={styles.ringTitle}>{`${main.techniqueName} · ${itemUsageText(main)}`}</Text>
          {main.extraCount > 0 ? <Text style={styles.extra}>{`+${main.extraCount} além do contratado`}</Text> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.summary}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rings}>
        {items.map((item) => (
          <View
            key={itemTitle(item)}
            style={styles.ringItem}
            accessible
            accessibilityLabel={`${item.techniqueName}, ${item.used} de ${item.contracted} sessões`}
          >
            <SessionRing used={item.used} contracted={item.contracted} size={72} />
            <Text style={styles.itemTitle} numberOfLines={2}>
              {item.techniqueName}
            </Text>
            {item.extraCount > 0 ? (
              <Text style={[styles.extra, styles.centered]}>{`+${item.extraCount} além do contratado`}</Text>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// A próxima parcela e a situação. Em dia: só a próxima parcela. Um caso só: os dois lado a lado.
// Mais de um caso (ou sem próxima parcela): o cartão da situação, com a próxima parcela no rodapé
function ContractCards({ contract }) {
  const { installments, situation } = contract;
  const next = installments.next;
  if (next && situation.length === 0) {
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardLabel}>Próxima parcela</Text>
          <Badge label={UP_TO_DATE.label} variant={UP_TO_DATE.badge} />
        </View>
        <Text style={styles.cardValue}>{formatCurrency(next.amount)}</Text>
        <Text style={styles.cardDetail}>{nextDetail(installments)}</Text>
      </View>
    );
  }
  if (next && situation.length === 1) {
    const line = describeSituationItem(situation[0]);
    return (
      <View style={styles.cardsRow}>
        <View style={[styles.card, styles.halfCard]}>
          <Text style={styles.cardLabel}>Próxima parcela</Text>
          <Text style={styles.cardValue}>{formatCurrency(next.amount)}</Text>
          <Text style={styles.cardDetail}>{nextDetail(installments)}</Text>
        </View>
        <View style={[styles.card, styles.halfCard]}>
          <Badge label={line.label} variant={line.badge} />
          <Text style={[styles.cardValue, { color: line.color }]}>{line.amount}</Text>
          <Text style={styles.cardDetail}>{line.detail}</Text>
        </View>
      </View>
    );
  }
  return (
    <SituationCard
      situation={situation}
      footer={
        next ? (
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>{`Próxima parcela · vence ${formatShortDate(next.dueDate)}`}</Text>
            <Text style={styles.footerValue}>{formatCurrency(next.amount)}</Text>
          </View>
        ) : (
          <Text style={styles.footerText}>{`${installments.paidCount} de ${installments.totalCount} parcelas pagas`}</Text>
        )
      }
    />
  );
}

// "vence 11/12 · 1 de 3 pagas"
function nextDetail(installments) {
  return `vence ${formatShortDate(installments.next.dueDate)} · ${installments.paidCount} de ${installments.totalCount} pagas`;
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { fontSize: fontSize.small, color: colors.onPrimaryMuted },
  name: { fontSize: 26, fontWeight: "700", color: colors.surface },
  signOut: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.onPrimaryLine,
    alignItems: "center",
    justifyContent: "center",
  },
  summary: { gap: spacing.md },
  ringRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  ringText: { flex: 1, gap: 3 },
  ringTitle: { fontSize: 17, fontWeight: "600", color: colors.surface },
  onPrimaryMuted: { fontSize: fontSize.small, color: colors.onPrimaryMuted },
  extra: { fontSize: fontSize.small, fontWeight: "700", color: colors.warningSoft },
  rings: { flexGrow: 1, justifyContent: "space-evenly", gap: spacing.sm },
  ringItem: { width: 100, alignItems: "center", gap: spacing.xs },
  itemTitle: { fontSize: fontSize.small, fontWeight: "600", color: colors.surface, textAlign: "center" },
  centered: { textAlign: "center" },
  cardsRow: { flexDirection: "row", gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.xs + 2,
    ...cardShadow,
  },
  halfCard: { flex: 1 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardLabel: { fontSize: 13, color: colors.neutralText },
  cardValue: { fontSize: 22, fontWeight: "700", color: colors.title },
  cardDetail: { fontSize: 13, color: colors.neutralText },
  footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  footerText: { fontSize: 13, color: colors.neutralText },
  footerValue: { fontSize: fontSize.small, fontWeight: "600", color: colors.text },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.title },
  link: { fontSize: fontSize.small, fontWeight: "600", color: colors.primaryStrong, paddingVertical: spacing.sm },
  listCard: { backgroundColor: colors.surface, borderRadius: radius.xl, ...cardShadow },
});
