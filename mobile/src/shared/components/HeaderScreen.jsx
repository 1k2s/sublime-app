// A moldura das abas: o cabeçalho verde da marca (com os cantos de baixo arredondados) e o conteúdo
// embaixo, que pode subir sobre o verde (overlap) para os primeiros cartões ficarem sobrepostos. Rola
// junto com o "puxar para atualizar" (onRefresh), e deixa o espaço da barra flutuante no fim
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/shared/theme/theme";
import { TAB_BAR_SPACE } from "./FloatingTabBar";

export function HeaderScreen({ header, children, onRefresh, isRefreshing = false, overlap = 0 }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.surface} />
          ) : undefined
        }
      >
        {/* O verde acima do cabeçalho: ao puxar a tela para baixo, aparece o verde, não o fundo claro */}
        <View style={styles.pullArea} />
        <View style={[styles.header, { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xl + overlap }]}>
          {header}
        </View>
        <View style={[styles.content, { marginTop: overlap ? -overlap : spacing.md }]}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  pullArea: { position: "absolute", top: -1000, left: 0, right: 0, height: 1000, backgroundColor: colors.primary },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl - 4,
    gap: spacing.lg - 2,
    borderBottomLeftRadius: radius.sheet,
    borderBottomRightRadius: radius.sheet,
  },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md, backgroundColor: "transparent" },
});
