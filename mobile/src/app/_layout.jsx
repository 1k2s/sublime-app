// A raiz do app: a fonte da marca, o TanStack Query, a sessão e as rotas protegidas. Sem sessão, só o
// login e o primeiro acesso existem; com sessão, só o grupo (app) (o expo-router troca sozinho quando
// a sessão muda)
import { CormorantGaramond_500Medium, useFonts } from "@expo-google-fonts/cormorant-garamond";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SessionProvider } from "@/domain/auth/context/SessionContext";
import { useSession } from "@/domain/auth/context/useSession";
import { colors } from "@/shared/theme/theme";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { session, isRestoring } = useSession();
  // Sem a fonte carregada, o nome "Sublime" do login piscaria na fonte do sistema
  const [fontsLoaded] = useFonts({ CormorantGaramond_500Medium });

  // Lendo a sessão do cofre: sem isto, o login piscaria antes de o app entrar
  if (isRestoring || !fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" />
        <Stack.Screen name="first-access" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(session)}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.menu },
});
