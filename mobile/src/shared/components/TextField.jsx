// Campo de texto com rótulo e erro, para os formulários (o React Hook Form controla o valor).
// accessory: um elemento dentro do campo, à direita (ex: o olho do PasswordField)
import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";

export const TextField = forwardRef(function TextField({ label, error, accessory, ...inputProps }, ref) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.frame, error && styles.frameInvalid]}>
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          {...inputProps}
        />
        {accessory}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: fontSize.small, fontWeight: "600", color: colors.text },
  // A moldura é a borda do campo: o texto e o accessory ficam dentro dela
  frame: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  frameInvalid: { borderColor: colors.danger },
  input: {
    flex: 1,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.body,
    color: colors.title,
  },
  error: { fontSize: fontSize.caption, color: colors.danger },
});
