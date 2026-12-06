// As parcelas da versão atual do contrato numa linha do tempo que rola para o lado: cada parcela é um
// passo (paga, atrasada, a próxima ou a vencer, como a API devolve), e a linha fica verde até a
// última paga. Abre já na atrasada mais antiga ou na próxima, para caber de 3 a 12 parcelas
import { Ionicons } from "@expo/vector-icons";
import { useRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "@/shared/theme/theme";
import { formatShortDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { getInstallmentStatus, isOpenNow } from "../display/installmentLabels";

const STEP_WIDTH = 92;
const CIRCLE = 32;

export function InstallmentTimeline({ installments }) {
  const scrollRef = useRef(null);
  const focusIndex = Math.max(
    installments.findIndex((installment) => isOpenNow(installment.status)),
    0
  );

  // Centraliza o passo em aberto, conforme a largura disponível
  function handleLayout(event) {
    const { width } = event.nativeEvent.layout;
    const x = focusIndex * STEP_WIDTH - (width - STEP_WIDTH) / 2;
    scrollRef.current?.scrollTo({ x: Math.max(x, 0), animated: false });
  }

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={handleLayout}
      contentContainerStyle={styles.track}
    >
      {installments.map((installment, index) => {
        const previous = installments[index - 1];
        const isLast = index === installments.length - 1;
        return (
          <Step
            key={installment.number}
            installment={installment}
            leftDone={previous?.status === "PAID"}
            rightDone={installment.status === "PAID"}
            hasLeft={index > 0}
            hasRight={!isLast}
          />
        );
      })}
    </ScrollView>
  );
}

function Step({ installment, leftDone, rightDone, hasLeft, hasRight }) {
  const status = getInstallmentStatus(installment.status);
  const isPaid = installment.status === "PAID";
  const isOverdue = installment.status === "OVERDUE";
  const isNext = installment.status === "NEXT";
  // Atrasada com parte paga: o que falta (o remaining vem da API)
  const detail = isOverdue && Number(installment.paid) > 0 ? `falta ${formatCurrency(installment.remaining)}` : status.label;
  return (
    <View
      style={styles.step}
      accessible
      accessibilityLabel={`${installment.number}ª parcela, ${formatShortDate(installment.dueDate)}, ${formatCurrency(installment.value)}, ${status.label}`}
    >
      <View style={styles.lineRow}>
        <View style={[styles.half, hasLeft && (leftDone ? styles.lineDone : styles.linePending)]} />
        <View
          style={[
            styles.circle,
            isPaid && styles.circlePaid,
            isNext && styles.circleNext,
            isOverdue && styles.circleOverdue,
          ]}
        >
          {isPaid ? (
            <Ionicons name="checkmark" size={18} color={colors.surface} />
          ) : (
            <Text style={[styles.number, { color: status.color }]}>{installment.number}</Text>
          )}
        </View>
        <View style={[styles.half, hasRight && (rightDone ? styles.lineDone : styles.linePending)]} />
      </View>
      <Text style={styles.date}>{formatShortDate(installment.dueDate)}</Text>
      <Text style={styles.value}>{formatCurrency(installment.value)}</Text>
      <Text style={[styles.status, { color: status.color }]} numberOfLines={2}>
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { paddingHorizontal: spacing.sm },
  step: { width: STEP_WIDTH, alignItems: "center", gap: 3 },
  lineRow: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", marginBottom: spacing.xs },
  half: { flex: 1, height: 3 },
  lineDone: { backgroundColor: colors.primary },
  linePending: { backgroundColor: colors.border },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  circlePaid: { borderWidth: 0, backgroundColor: colors.primary },
  circleNext: { borderColor: colors.extra },
  circleOverdue: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  number: { fontSize: 13, fontWeight: "700" },
  date: { fontSize: 13, fontWeight: "700", color: colors.title },
  value: { fontSize: 13, color: colors.text },
  status: { fontSize: fontSize.caption, fontWeight: "600", textAlign: "center" },
});
