// O painel dos filtros das sessões: o período (com as datas no personalizado), a técnica e a duração.
// A escolha fica num rascunho até "Ver N sessões"; o número já conta com o rascunho
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { Chip } from "@/shared/components/Chip";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { maskBrDate } from "@/shared/utils/date";
import { PERIOD_LABELS, PERIODS } from "@/shared/utils/period";
import { durationOptions, EMPTY_SESSION_FILTERS, filterSessions, techniqueOptions } from "../utils/sessionFilters";

const SESSION_PERIODS = [PERIODS.ALL, PERIODS.THIS_MONTH, PERIODS.LAST_MONTH, PERIODS.CUSTOM];

export function SessionFilterSheet({ visible, onClose, sessions, filters, onApply }) {
  const [draft, setDraft] = useState(filters);
  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));
  const resultCount = filterSessions(sessions, draft).length;

  // Ao abrir, o rascunho parte dos filtros em uso
  function handleShow() {
    setDraft(filters);
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onShow={handleShow}
      title="Filtrar sessões"
      headerAction={
        <Pressable accessibilityRole="button" onPress={() => setDraft(EMPTY_SESSION_FILTERS)} hitSlop={10}>
          <Text style={styles.clear}>Limpar</Text>
        </Pressable>
      }
    >
      <View style={styles.group}>
        <Text style={styles.groupTitle}>Período</Text>
        <View style={styles.options}>
          {SESSION_PERIODS.map((period) => (
            <Chip
              key={period}
              label={PERIOD_LABELS[period]}
              selected={draft.period === period}
              onPress={() => update({ period })}
            />
          ))}
        </View>
        {draft.period === PERIODS.CUSTOM ? (
          <View style={styles.dates}>
            <DateField label="De" value={draft.from} onChange={(from) => update({ from })} />
            <DateField label="Até" value={draft.to} onChange={(to) => update({ to })} />
          </View>
        ) : null}
      </View>

      <OptionGroup
        title="Técnica"
        options={techniqueOptions(sessions)}
        value={draft.technique}
        onChange={(technique) => update({ technique })}
        labelOf={(technique) => technique}
      />
      <OptionGroup
        title="Duração"
        options={durationOptions(sessions)}
        value={draft.duration}
        onChange={(duration) => update({ duration })}
        labelOf={(duration) => `${duration} min`}
      />

      <Button
        label={resultCount === 1 ? "Ver 1 sessão" : `Ver ${resultCount} sessões`}
        onPress={() => {
          onApply(draft);
          onClose();
        }}
      />
    </BottomSheet>
  );
}

// "Todas" mais uma opção por valor
function OptionGroup({ title, options, value, onChange, labelOf }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.options}>
        <Chip label="Todas" selected={value === null} onPress={() => onChange(null)} />
        {options.map((option) => (
          <Chip key={String(option)} label={labelOf(option)} selected={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}

function DateField({ label, value, onChange }) {
  return (
    <View style={styles.dateField}>
      <Text style={styles.dateLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(maskBrDate(text))}
        placeholder="dd/mm/aaaa"
        placeholderTextColor={colors.muted}
        keyboardType="number-pad"
        maxLength={10}
        accessibilityLabel={`${label} (dd/mm/aaaa)`}
        style={styles.dateInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  clear: { fontSize: fontSize.body, fontWeight: "600", color: colors.primaryStrong },
  group: { gap: spacing.sm },
  groupTitle: { fontSize: 13, fontWeight: "600", color: colors.neutralText, textTransform: "uppercase", letterSpacing: 0.6 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  dates: { flexDirection: "row", gap: spacing.md },
  dateField: { flex: 1, gap: spacing.xs },
  dateLabel: { fontSize: 13, color: colors.neutralText },
  dateInput: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md - 2,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.body,
    color: colors.title,
  },
});
