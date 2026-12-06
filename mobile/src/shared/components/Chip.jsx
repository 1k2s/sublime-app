// O botão de escolha em pílula (o contrato, o período, a técnica). tone: "onPrimary" (sobre o verde
// do cabeçalho: o escolhido branco) ou "light" (sobre o fundo claro: o escolhido escuro). icon: um
// nome do Ionicons, antes do texto; count: a bolinha com o número (ex: os filtros ativos)
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";

export function Chip({ label, selected = false, onPress, tone = "light", icon, count }) {
  const onPrimary = tone === "onPrimary";
  const palette = onPrimary
    ? selected
      ? { background: colors.surface, border: colors.surface, text: colors.primaryStrong }
      : { background: "transparent", border: colors.onPrimaryLine, text: colors.surface }
    : selected
      ? { background: colors.ink, border: colors.ink, text: colors.surface }
      : { background: colors.surface, border: colors.borderStrong, text: colors.title };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={palette.text} /> : null}
      <Text style={[styles.label, { color: palette.text }, selected && styles.selectedLabel]}>{label}</Text>
      {count ? (
        <View style={styles.count}>
          <Text style={styles.countLabel}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pressed: { opacity: 0.75 },
  label: { fontSize: fontSize.small },
  selectedLabel: { fontWeight: "600" },
  count: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  countLabel: { fontSize: fontSize.caption, fontWeight: "700", color: colors.surface },
});
