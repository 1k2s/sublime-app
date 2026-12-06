// O anel das sessões usadas do item, sobre o verde do cabeçalho. Os números vêm prontos da API; aqui
// só a proporção do desenho (cheio quando passa do contratado). O size reduz o anel quando há mais de
// uma técnica lado a lado; o traço e o número acompanham
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors } from "@/shared/theme/theme";

export function SessionRing({ used, contracted, size = 88 }) {
  const stroke = Math.round(size * 0.1);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const ratio = contracted > 0 ? Math.min(used / contracted, 1) : 0;
  return (
    <View
      style={[styles.ring, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityLabel={`${used} de ${contracted} sessões`}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.onPrimaryTrack}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.surface}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference * ratio} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <Text style={[styles.label, { fontSize: Math.round(size * 0.23) }]}>{`${used}/${contracted}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: "center", justifyContent: "center" },
  label: { position: "absolute", fontWeight: "700", color: colors.surface },
});
