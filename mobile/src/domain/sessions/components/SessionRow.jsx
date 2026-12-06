// Uma sessão numa lista: o dia, a técnica e a duração, o número no contrato e o fisioterapeuta (e
// quem foi atendido, no contrato com beneficiário), a etiqueta ("fora do contrato"), o valor e o
// status. Tudo como a API devolve (o valor vazio na aula do Grupo, cobrada pela mensalidade)
import { StyleSheet, Text, View } from "react-native";
import { Badge } from "@/shared/components/Badge";
import { colors, fontSize, radius, spacing } from "@/shared/theme/theme";
import { formatDay, formatShortMonth } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { getSessionStatus, getSessionTag, sessionNumberText } from "../display/sessionLabels";

export function SessionRow({ session, showPatient = false, isLast = false }) {
  const status = getSessionStatus(session.status);
  const tag = getSessionTag(session.tag);
  const details = [sessionNumberText(session), session.providerName].filter(Boolean).join(" · ");
  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <View style={styles.date}>
        <Text style={styles.day}>{formatDay(session.occurredAt)}</Text>
        <Text style={styles.month}>{formatShortMonth(session.occurredAt)}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{`${session.techniqueName} · ${session.durationMinutes} min`}</Text>
        <Text style={styles.muted}>{details}</Text>
        {showPatient ? <Text style={styles.muted}>{`Paciente: ${session.patientName}`}</Text> : null}
        {tag ? <Text style={styles.tag}>{tag}</Text> : null}
      </View>
      <View style={styles.end}>
        {session.value != null ? <Text style={styles.value}>{formatCurrency(session.value)}</Text> : null}
        {/* o Badge se alinha à esquerda (alignSelf); a View o leva para a direita */}
        <View>
          <Badge label={status.label} variant={status.badge} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md + 2, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  date: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  day: { fontSize: fontSize.body, fontWeight: "700", lineHeight: 18, color: colors.primaryStrong },
  month: { fontSize: 10, fontWeight: "600", color: colors.primaryStrong },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: "600", color: colors.title },
  muted: { fontSize: 13, color: colors.neutralText },
  tag: { fontSize: fontSize.caption, fontWeight: "700", color: colors.extra },
  end: { alignItems: "flex-end", gap: spacing.xs },
  value: { fontSize: 15, fontWeight: "700", color: colors.title },
});
