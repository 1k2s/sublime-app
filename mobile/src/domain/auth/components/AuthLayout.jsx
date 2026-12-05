// A moldura das telas de entrada (login e primeiro acesso): o fundo cinza-azulado do menu do web, o
// logo e o nome "Sublime" na fonte da marca no alto, e o formulário numa folha clara que sobe de
// baixo, com a borda e a sombra marcando os cantos arredondados. O teclado empurra a folha
import { StatusBar } from "expo-status-bar";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { brandFont, colors, fontSize, radius, raisedShadow, spacing } from "@/shared/theme/theme";

export function AuthLayout({ title, subtitle, children }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.brand, { paddingTop: insets.top + spacing.xxl }]}>
          <Image
            source={require("../../../../assets/images/logo-symbol.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.brandName} accessibilityRole="header">
            Sublime
          </Text>
        </View>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.menu },
  scroll: { flexGrow: 1 },
  brand: { alignItems: "center", paddingBottom: spacing.xxl, gap: spacing.xs },
  logo: { width: 150, height: 150 },
  brandName: { fontFamily: brandFont, fontSize: 40, lineHeight: 44, color: colors.menuText },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.menuLine,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.lg + 2,
    ...raisedShadow,
    shadowOffset: { width: 0, height: -4 },
  },
  sheetHeader: { gap: spacing.xs },
  title: { fontSize: 22, fontWeight: "700", color: colors.title },
  subtitle: { fontSize: fontSize.small, color: colors.neutralText },
});
