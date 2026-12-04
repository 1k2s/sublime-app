// Carregamento da composição do repasse (skeleton): o anel e a legenda em blocos, no lugar e no
// tamanho do gráfico. Fora do PayoutCompositionChart para servir também de fallback do lazy dele (o
// ECharts carrega à parte) sem puxar o gráfico. withCard: com o card e o título (no fallback); sem
// ele, só o conteúdo (dentro do card do gráfico)
import { Card } from "@/shared/components/Card";
import { Skeleton, SkeletonStatus } from "@/shared/components/Skeleton";
import styles from "./PayoutCompositionChart.module.css";

export function PayoutCompositionSkeleton({ label = "Carregando a composição do repasse...", withCard = false, className }) {
  const body = (
    <div className={styles.body}>
      <SkeletonStatus label={label} />
      <div className={styles.chartBox}>
        <Skeleton variant="ring" width="100%" height="100%" />
      </div>
      <ul className={styles.legend} aria-hidden="true">
        {[0, 1].map((index) => (
          <li key={index} className={styles.item}>
            <Skeleton width={12} height={12} radius="50%" />
            <Skeleton width={index === 0 ? "70%" : "55%"} height={13} className={styles.name} />
            <Skeleton width={72} height={14} className={styles.value} />
            <Skeleton width="45%" height={10} className={styles.count} />
            <Skeleton height={6} className={styles.count} />
          </li>
        ))}
      </ul>
    </div>
  );

  if (!withCard) return body;
  return (
    <Card title="Composição do repasse" className={[styles.card, className].filter(Boolean).join(" ")}>
      {body}
    </Card>
  );
}
