import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";

// variant: "primary" (a ação principal) ou "outline" (a secundária); shape: "rounded" ou "pill" (as
// pontas redondas, nas telas de entrada)
export function Button({ label, onPress, variant = "primary", shape = "rounded", isLoading = false, disabled = false }) {
  const isPrimary = variant === "primary";
  const isDisabled = disabled || isLoading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.primary : styles.outline,
        shape === "pill" && styles.pill,
        (pressed || isDisabled) && styles.dimmed,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={isPrimary ? colors.surface : colors.primary} />
      ) : (
        <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.outlineLabel]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { minHeight: 54, borderRadius: radius.pill },
  primary: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  dimmed: { opacity: 0.7 },
  label: { fontSize: fontSize.body, fontWeight: "600" },
  primaryLabel: { color: colors.surface },
  outlineLabel: { color: colors.primaryStrong },
});
