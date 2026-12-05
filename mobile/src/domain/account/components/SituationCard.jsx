// A situação do paciente no contrato escolhido (ou no avulso): uma linha por caso (em atraso, em
// aberto, devendo, com crédito), cada uma com o valor e de onde vem; sem linhas, "Em dia". O
// rodapé opcional mostra a próxima parcela. Tudo como a API resolve
import { StyleSheet, Text, View } from "react-native";
import { Badge } from "@/shared/components/Badge";
import { cardShadow, colors, radius, spacing } from "@/shared/theme/theme";
import { describeSituationItem, UP_TO_DATE } from "../display/accountLabels";

export function SituationCard({ situation, footer }) {
  return (
    <View style={styles.card}>
      {situation.length === 0 ? (
        <View style={styles.row}>
          <Badge label={UP_TO_DATE.label} variant={UP_TO_DATE.badge} />
        </View>
      ) : (
        situation.map((item, index) => {
          const line = describeSituationItem(item);
          return (
            <View key={item.kind} style={[styles.row, index < situation.length - 1 && styles.divider]}>
              <View style={styles.text}>
                <Badge label={line.label} variant={line.badge} />
                {line.detail ? <Text style={styles.detail}>{line.detail}</Text> : null}
              </View>
              <Text style={[styles.amount, { color: line.color }]}>{line.amount}</Text>
            </View>
          );
        })
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // sem overflow "hidden": no iOS ele corta a sombra; o rodapé arredonda os próprios cantos
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, ...cardShadow },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  text: { flex: 1, gap: spacing.xs },
  detail: { fontSize: 13, color: colors.neutralText },
  amount: { fontSize: 20, fontWeight: "700" },
  footer: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    paddingVertical: spacing.md - 1,
    paddingHorizontal: spacing.lg,
  },
});
