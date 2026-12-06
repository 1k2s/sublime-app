// A barra de navegação flutuante: uma pílula no cinza-azulado do menu do web, solta do rodapé, com
// a aba aberta em verde (o ícone cheio e o nome) e as outras só com o ícone e o nome pequeno. É o
// tabBar das abas do expo-router, que entrega o estado das abas, o emitter (o aviso de "tabPress") e o
// navigateToTab (sem o navigation do React Navigation), como na barra padrão dele
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, raisedShadow, radius, spacing } from "@/shared/theme/theme";

// O espaço que o conteúdo das abas deixa livre embaixo, para o fim da lista não ficar sob a barra
export const TAB_BAR_SPACE = 120;

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom - 6, spacing.lg) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        // tabBarIcon: o nome base do Ionicons ("home"); a aba aberta usa o cheio, as outras o contorno
        const icon = isFocused ? options.tabBarIcon : `${options.tabBarIcon}-outline`;

        function onPress() {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={options.title}
            onPress={onPress}
            style={[styles.tab, isFocused && styles.tabFocused]}
          >
            <Ionicons name={icon} size={isFocused ? 20 : 22} color={isFocused ? colors.surface : colors.menuMuted} />
            <Text style={isFocused ? styles.labelFocused : styles.label}>{options.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    height: 66,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    // A barra mais retangular; o botão da aba aberta continua em pílula
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.menuLine,
    backgroundColor: colors.menu,
    ...raisedShadow,
  },
  tab: { flex: 1, height: 50, alignItems: "center", justifyContent: "center", gap: 1 },
  // A aba aberta é mais larga: o ícone e o nome lado a lado cabem com as quatro abas
  tabFocused: {
    flex: 1.45,
    flexDirection: "row",
    gap: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  label: { fontSize: 11, fontWeight: "600", color: colors.menuText },
  labelFocused: { fontSize: 13, fontWeight: "700", color: colors.surface },
});
