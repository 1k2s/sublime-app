// O app do paciente logado: o contrato escolhido vale para as abas, para a lista de pagamentos
// ("Ver todos") e para o detalhe do contrato, que abrem por cima das abas, com o voltar
import { Stack } from "expo-router";
import { SelectedContractProvider } from "@/domain/account/context/SelectedContractContext";
import { colors } from "@/shared/theme/theme";

export default function AppLayout() {
  return (
    <SelectedContractProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
          headerTintColor: colors.surface,
          headerStyle: { backgroundColor: colors.primary },
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="payments" options={{ headerShown: true, title: "Pagamentos", headerBackTitle: "Voltar" }} />
        <Stack.Screen name="contract/[id]" options={{ headerShown: true, title: "Contrato", headerBackTitle: "Contratos" }} />
      </Stack>
    </SelectedContractProvider>
  );
}
