// Campo de senha: o TextField escondido, com o olho à direita para mostrar ou esconder o que foi
// digitado (como o PasswordInput do web)
import { Ionicons } from "@expo/vector-icons";
import { forwardRef, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { colors, spacing } from "@/shared/theme/theme";
import { TextField } from "./TextField";

export const PasswordField = forwardRef(function PasswordField(props, ref) {
  const [isVisible, setIsVisible] = useState(false);
  const toggleLabel = isVisible ? "Esconder senha" : "Mostrar senha";

  return (
    <TextField
      ref={ref}
      {...props}
      secureTextEntry={!isVisible}
      autoCapitalize="none"
      accessory={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={toggleLabel}
          onPress={() => setIsVisible(!isVisible)}
          hitSlop={8}
          style={styles.toggle}
        >
          <Ionicons name={isVisible ? "eye-off-outline" : "eye-outline"} size={22} color={colors.neutralText} />
        </Pressable>
      }
    />
  );
});

const styles = StyleSheet.create({
  toggle: { paddingHorizontal: spacing.md, alignSelf: "stretch", justifyContent: "center" },
});
