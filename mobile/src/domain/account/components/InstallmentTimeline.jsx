// As parcelas da versão atual do contrato numa linha do tempo que rola para o lado: cada parcela é um
// passo (paga, atrasada, a próxima ou a vencer, como a API devolve), e a linha fica verde até a
// última paga. Abre já na atrasada mais antiga ou na próxima, para caber de 3 a 12 parcelas. Com
// aditivo, o primeiro passo, em cinza escuro, é o pago antes dele (paidBeforeAmendment, da API: o que
// as parcelas da versão anterior receberam), para o recomeço das parcelas não parecer sem motivo
import { Ionicons } from "@expo/vector-icons";
import { useRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "@/shared/theme/theme";
import { formatShortDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { getInstallmentStatus, isOpenNow } from "../display/installmentLabels";

const STEP_WIDTH = 92;
const CIRCLE = 32;

export function InstallmentTimeline({ installments, paidBeforeAmendment = 0 }) {
  const scrollRef = useRef(null);
  const hasBefore = Number(paidBeforeAmendment) > 0;
  const focusIndex =
    Math.max(
      installments.findIndex((installment) => isOpenNow(installment.status)),
      0
    ) + (hasBefore ? 1 : 0);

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
      {hasBefore ? <BeforeAmendmentStep amount={paidBeforeAmendment} hasRight={installments.length > 0} /> : null}
      {installments.map((installment, index) => {
        const previous = installments[index - 1];
        const isLast = index === installments.length - 1;
        return (
          <Step
            key={installment.number}
            installment={installment}
            leftDone={previous?.status === "PAID"}
            leftBefore={index === 0 && hasBefore}
            rightDone={installment.status === "PAID"}
            hasLeft={index > 0 || hasBefore}
            hasRight={!isLast}
          />
        );
      })}
    </ScrollView>
  );
}

// O pago antes do aditivo: um passo cinza, já quitado, sem data (é a soma da versão anterior)
function BeforeAmendmentStep({ amount, hasRight }) {
  return (
    <View style={styles.step} accessible accessibilityLabel={`${formatCurrency(amount)} pagos antes do aditivo`}>
      <View style={styles.lineRow}>
        <View style={styles.half} />
        <View style={[styles.circle, styles.circleBefore]}>
          <Ionicons name="time-outline" size={18} color={colors.surface} />
        </View>
        <View style={[styles.half, hasRight && styles.lineBefore]} />
      </View>
      <Text style={styles.date}>Antes</Text>
      <Text style={styles.value}>{formatCurrency(amount)}</Text>
      <Text style={[styles.status, styles.statusBefore]} numberOfLines={2}>
        pago antes do aditivo
      </Text>
    </View>
  );
}

// leftBefore: a linha que vem do passo do pago antes do aditivo (cinza)
function Step({ installment, leftDone, leftBefore = false, rightDone, hasLeft, hasRight }) {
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
        <View
          style={[
            styles.half,
            hasLeft && (leftBefore ? styles.lineBefore : leftDone ? styles.lineDone : styles.linePending),
          ]}
        />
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
  circleBefore: { borderWidth: 0, backgroundColor: colors.neutralText },
  lineBefore: { backgroundColor: colors.neutralText },
  statusBefore: { color: colors.neutralText },
  number: { fontSize: 13, fontWeight: "700" },
  date: { fontSize: 13, fontWeight: "700", color: colors.title },
  value: { fontSize: 13, color: colors.text },
  status: { fontSize: fontSize.caption, fontWeight: "600", textAlign: "center" },
});
