// A barra de uso (ex: as sessões usadas do contrato). O valor vem pronto da API; aqui só a proporção
import { StyleSheet, View } from "react-native";
import { colors, radius } from "@/shared/theme/theme";

// trackColor: o trilho (ex: um tom mais claro sobre um cartão colorido)
export function ProgressBar({ value, total, color = colors.primary, trackColor = colors.track, height = 8 }) {
  const ratio = total > 0 ? Math.min(value / total, 1) : 0;
  return (
    <View
      style={[styles.track, { backgroundColor: trackColor, height }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: Math.min(value, total) }}
    >
      <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.pill, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill },
});
