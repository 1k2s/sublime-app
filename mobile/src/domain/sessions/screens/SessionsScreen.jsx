// As sessões do contrato em exibição (escolhido na aba Contratos), com o valor de cada uma, da mais recente para a mais antiga, numa linha do tempo agrupada
// por mês. O "Filtrar" abre o painel do período, da técnica e da duração (filtros da tela, sobre a
// lista que a API já devolveu)
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSelectedContract } from "@/domain/account/context/useSelectedContract";
import { contractHeaderText } from "@/domain/account/display/accountLabels";
import { isOfSelection } from "@/domain/account/utils/selection";
import { Chip } from "@/shared/components/Chip";
import { HeaderScreen } from "@/shared/components/HeaderScreen";
import { QueryState } from "@/shared/components/QueryState";
import { cardShadow, colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatMonthYear, groupByMonth } from "@/shared/utils/date";
import { PERIOD_LABELS, PERIODS } from "@/shared/utils/period";
import { useMySessions } from "../api/sessionsApi";
import { SessionFilterSheet } from "../components/SessionFilterSheet";
import { SessionRow } from "../components/SessionRow";
import { countActiveFilters, EMPTY_SESSION_FILTERS, filterSessions } from "../utils/sessionFilters";

// O resumo dos filtros ligados: "Mês passado · RPG · 60 min"
function describeFilters(filters) {
  const period =
    filters.period === PERIODS.CUSTOM
      ? [filters.from, filters.to].filter(Boolean).join(" a ") || PERIOD_LABELS[PERIODS.CUSTOM]
      : filters.period !== PERIODS.ALL
        ? PERIOD_LABELS[filters.period]
        : null;
  return [period, filters.technique, filters.duration ? `${filters.duration} min` : null].filter(Boolean).join(" · ");
}

export function SessionsScreen() {
  const { selected } = useSelectedContract();
  const sessionsQuery = useMySessions();
  const [filters, setFilters] = useState(EMPTY_SESSION_FILTERS);
  const [isFilterOpen, setFilterOpen] = useState(false);

  const ofContract = (sessionsQuery.data ?? []).filter((session) => isOfSelection(session.contractId, selected));
  const visible = filterSessions(ofContract, filters);
  const activeCount = countActiveFilters(filters);
  // A coluna de quem foi atendido só aparece no contrato com beneficiário
  const showPatient = new Set(ofContract.map((session) => session.patientName)).size > 1;
  const countText = visible.length === 1 ? "1 sessão" : `${visible.length} sessões`;

  const header = (
    <>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Sessões</Text>
        <Text style={styles.headerCount}>{countText}</Text>
      </View>
      {selected ? (
        <Text style={styles.headerCount}>
          {selected.kind === "contract" ? contractHeaderText(selected.contract) : "Sessões avulsas"}
        </Text>
      ) : null}
    </>
  );

  return (
    <HeaderScreen header={header} onRefresh={() => sessionsQuery.refetch()} isRefreshing={sessionsQuery.isRefetching}>
      <View style={styles.toolbar}>
        <View style={styles.summary}>
          <Text style={styles.summaryText} numberOfLines={1}>
            {activeCount > 0 ? describeFilters(filters) : "Todas as sessões"}
          </Text>
          {activeCount > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setFilters(EMPTY_SESSION_FILTERS)} hitSlop={10}>
              <Text style={styles.clear}>Limpar</Text>
            </Pressable>
          ) : null}
        </View>
        <Chip label="Filtrar" icon="options-outline" count={activeCount} onPress={() => setFilterOpen(true)} />
      </View>

      <QueryState
        query={sessionsQuery}
        isEmpty={visible.length === 0}
        emptyMessage={activeCount > 0 ? "Nenhuma sessão com esses filtros." : "Nenhuma sessão ainda."}
      />

      {groupByMonth(visible, (session) => session.occurredAt).map((group) => (
        <View key={group.month} style={styles.group}>
          <Text style={styles.month}>{`${formatMonthYear(group.month)} · ${group.items.length}`}</Text>
          {group.items.map((session, index) => (
            <View key={session.consultationId} style={styles.timelineItem}>
              <View style={styles.rail}>
                <View style={styles.dot} />
                {index < group.items.length - 1 ? <View style={styles.line} /> : null}
              </View>
              <View style={styles.card}>
                <SessionRow session={session} showPatient={showPatient} isLast />
              </View>
            </View>
          ))}
        </View>
      ))}

      {isFilterOpen ? (
        <SessionFilterSheet
          visible
          onClose={() => setFilterOpen(false)}
          sessions={ofContract}
          filters={filters}
          onApply={setFilters}
        />
      ) : null}
    </HeaderScreen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  title: { fontSize: 26, fontWeight: "700", color: colors.surface },
  headerCount: { fontSize: fontSize.small, color: colors.onPrimaryMuted },
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, paddingHorizontal: spacing.xs },
  summary: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md },
  summaryText: { flexShrink: 1, fontSize: fontSize.small, color: colors.neutralText },
  clear: { fontSize: fontSize.small, fontWeight: "600", color: colors.primaryStrong, paddingVertical: spacing.sm },
  group: { gap: spacing.sm },
  month: { fontSize: 13, fontWeight: "700", color: colors.neutralText, textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  timelineItem: { flexDirection: "row", gap: spacing.md },
  rail: { width: 14, alignItems: "center" },
  dot: { width: 14, height: 14, borderRadius: 7, marginTop: 26, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.primarySoft },
  line: { flex: 1, width: 2, marginTop: 2, marginBottom: -spacing.sm - 26, backgroundColor: colors.borderStrong },
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, ...cardShadow },
});
