// Os números do período, como o backend devolve (o front não soma): o rendimento (só os
// realizados, com a quantidade), as faltas cobradas à parte e o repasse total.
// stacked: dois em cima e o repasse total embaixo, na largura toda (o ADMIN, com a lista dos
// prestadores ao lado); sem ele, os três numa linha (o PROVIDER)
import { Skeleton, SkeletonStatus } from "@/shared/components/Skeleton";
import { formatCurrency } from "@/shared/utils/money";
import { formatAttendedCount, formatChargedAbsenceCount } from "../display/earningsLabels";
import styles from "./EarningsNumbers.module.css";

// errorMessage: a mensagem da API (ex: a data inicial depois da final, no Personalizado)
export function EarningsNumbers({ earnings, isLoading = false, errorMessage, stacked = false, className }) {
  const classes = [styles.numbers, stacked && styles.stacked, className].filter(Boolean).join(" ");

  if (errorMessage) {
    return (
      <div className={classes}>
        <p className={styles.error} role="alert">
          {errorMessage}
        </p>
      </div>
    );
  }

  const isPending = isLoading || !earnings;
  // Carregando: os cards de verdade, com o valor e o detalhe em bloco
  const loading = <Skeleton width="62%" height={24} radius={8} className={styles.valueSkeleton} />;
  const loadingDetail = <Skeleton width="48%" height={10} className={styles.detailSkeleton} />;

  const tiles = [
    {
      key: "payout",
      caption: "Rendimento",
      value: isPending ? loading : formatCurrency(earnings.payoutTotal),
      detail: isPending ? loadingDetail : formatAttendedCount(earnings.consultationCount),
      highlighted: true,
    },
    {
      key: "absences",
      caption: "Faltas cobradas",
      value: isPending ? loading : formatCurrency(earnings.chargedAbsencePayoutTotal),
      detail: isPending ? loadingDetail : formatChargedAbsenceCount(earnings.chargedAbsenceCount),
    },
    {
      key: "total",
      caption: "Repasse total",
      value: isPending ? loading : formatCurrency(earnings.totalPayout),
      detail: "rendimento + faltas cobradas",
      wide: true,
    },
  ];

  return (
    <div className={classes} aria-live="polite" aria-busy={isPending || undefined}>
      {isPending && <SkeletonStatus label="Carregando o rendimento do período..." />}
      {tiles.map((tile) => (
        <div key={tile.key} className={[styles.tile, tile.wide && styles.wide].filter(Boolean).join(" ")}>
          <span className={styles.caption}>{tile.caption}</span>
          <span className={[styles.value, tile.highlighted && styles.highlighted].filter(Boolean).join(" ")}>
            {tile.value}
          </span>
          <span className={styles.detail}>{tile.detail}</span>
        </div>
      ))}
    </div>
  );
}
