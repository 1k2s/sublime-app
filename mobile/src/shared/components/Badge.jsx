// A etiqueta de status, com as mesmas variantes do Badge do web
import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";

const VARIANTS = {
  active: { background: colors.successSoft, text: colors.success },
  warning: { background: colors.warningSoft, text: colors.warningText },
  inactive: { background: colors.dangerSoft, text: colors.danger },
  suggestion: { background: colors.infoSoft, text: colors.info },
  neutral: { background: colors.neutralSoft, text: colors.neutralText },
};

export function Badge({ label, variant = "neutral" }) {
  const palette = VARIANTS[variant] ?? VARIANTS.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  label: { fontSize: fontSize.caption, fontWeight: "600" },
});
