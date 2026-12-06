// Os estados de uma leitura da API, iguais em todas as telas: carregando, erro (com "Tentar de
// novo") e vazio. Devolve null quando há dados: a tela mostra o conteúdo
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Button } from "./Button";
import { colors, fontSize, spacing } from "@/shared/theme/theme";

export function QueryState({ query, isEmpty = false, emptyMessage }) {
  if (query.isPending) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (query.isError) {
    return (
      <View style={styles.box}>
        <Text style={styles.message}>{query.error.message}</Text>
        <Button label="Tentar de novo" variant="outline" onPress={() => query.refetch()} />
      </View>
    );
  }
  if (isEmpty) {
    return (
      <View style={styles.box}>
        <Text style={styles.message}>{emptyMessage}</Text>
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  box: { paddingVertical: spacing.xxl, alignItems: "center", gap: spacing.lg },
  message: { fontSize: fontSize.body, color: colors.muted, textAlign: "center" },
});
