// O anel das sessões usadas do item, sobre o verde do cabeçalho. Os números vêm prontos da API; aqui
// só a proporção do desenho (cheio quando passa do contratado)
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors } from "@/shared/theme/theme";

const SIZE = 88;
const STROKE = 9;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function SessionRing({ used, contracted }) {
  const ratio = contracted > 0 ? Math.min(used / contracted, 1) : 0;
  return (
    <View
      style={styles.ring}
      accessibilityRole="progressbar"
      accessibilityLabel={`${used} de ${contracted} sessões`}
    >
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={colors.onPrimaryTrack} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.surface}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <Text style={styles.label}>{`${used}/${contracted}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  label: { position: "absolute", fontSize: 20, fontWeight: "700", color: colors.surface },
});
