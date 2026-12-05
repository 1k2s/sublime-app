// As abas do paciente: Início, Sessões, Financeiro e Contratos, com a barra flutuante (cada tela tem o próprio
// cabeçalho verde). A barra de status fica clara sobre o verde
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FloatingTabBar } from "@/shared/components/FloatingTabBar";

const renderTabBar = (props) => <FloatingTabBar {...props} />;

export default function TabsLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: "home" }} />
        <Tabs.Screen name="sessions" options={{ title: "Sessões", tabBarIcon: "calendar" }} />
        <Tabs.Screen name="finance" options={{ title: "Financeiro", tabBarIcon: "card" }} />
        <Tabs.Screen name="contracts" options={{ title: "Contratos", tabBarIcon: "document-text" }} />
      </Tabs>
    </>
  );
}
