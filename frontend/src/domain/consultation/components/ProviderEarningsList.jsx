// Só para o ADMIN: o rendimento de cada prestador no período (o `byProvider` do earnings sem
// prestador, na ordem do backend), com "Todos" no topo. Clicar numa linha filtra os números, a
// pizza e a lista. A altura é a do pai; a lista rola quando passa dela.
// A barra de cada linha mostra a parte do prestador no rendimento total: é só a largura do
// desenho, nenhum valor é calculado nem exibido (os valores vêm do backend)
import { ChevronRight } from "lucide-react";
import { Skeleton, SkeletonStatus } from "@/shared/components/Skeleton";
import { formatCurrency } from "@/shared/utils/money";
import styles from "./ProviderEarningsList.module.css";

function shareOf(value, total) {
  return Number(total) > 0 ? Math.min(100, (Number(value) / Number(total)) * 100) : 0;
}

// Carregando: linhas em bloco no lugar dos prestadores
const SKELETON_NAME_WIDTHS = ["68%", "54%", "74%", "60%"];

// earnings: o earnings sem prestador; selectedId: "" = todos. isLoading: os prestadores em skeleton
export function ProviderEarningsList({ earnings, selectedId, onSelect, isLoading = false, className }) {
  const providers = earnings?.byProvider ?? [];

  function renderRow({ value, label, payoutTotal, showBar }) {
    const isActive = selectedId === value;
    return (
      <li key={value || "all"}>
        <button
          type="button"
          aria-pressed={isActive}
          className={[styles.row, isActive && styles.active].filter(Boolean).join(" ")}
          onClick={() => onSelect(value)}
        >
          <span className={styles.name}>{label}</span>
          <span className={styles.value}>{formatCurrency(payoutTotal) || "—"}</span>
          <ChevronRight className={styles.chevron} size={16} aria-hidden />
          {showBar && (
            <span className={styles.bar} aria-hidden="true">
              <span className={styles.fill} style={{ width: `${shareOf(payoutTotal, earnings?.payoutTotal)}%` }} />
            </span>
          )}
        </button>
      </li>
    );
  }

  return (
    <section className={[styles.card, className].filter(Boolean).join(" ")} aria-label="Rendimento por prestador">
      <h2 className={styles.title}>Rendimento por prestador</h2>
      {isLoading && <SkeletonStatus label="Carregando o rendimento por prestador..." />}
      <ul className={styles.list} aria-busy={isLoading || undefined}>
        {renderRow({ value: "", label: "Todos", payoutTotal: earnings?.payoutTotal, showBar: false })}
        {isLoading &&
          SKELETON_NAME_WIDTHS.map((width) => (
            <li key={width} className={styles.skeletonRow} aria-hidden="true">
              <Skeleton width={width} />
              <Skeleton width={64} />
              <Skeleton height={4} className={styles.skeletonBar} />
            </li>
          ))}
        {providers.map((provider) =>
          renderRow({
            value: String(provider.providerId),
            label: provider.providerName,
            payoutTotal: provider.payoutTotal,
            showBar: true,
          })
        )}
      </ul>
    </section>
  );
}
