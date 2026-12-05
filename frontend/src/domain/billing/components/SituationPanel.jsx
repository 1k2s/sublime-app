import { Badge } from "@/shared/components/Badge";
import { describeSituationItem, UP_TO_DATE } from "../display/accountSituation";
import styles from "./SituationPanel.module.css";

// A faixa da situação embaixo das células da conta, como o cartão do app: uma fileira por caso (o
// selo e de onde vem; o valor à direita) ou "Em dia". O rodapé opcional traz um texto (ex: a próxima
// parcela) e, no contrato, o "Ver parcelas". situation: a lista da API
export function SituationPanel({ situation, footer, onViewInstallments }) {
  const hasFooter = Boolean(footer || onViewInstallments);
  return (
    <div className={styles.panel}>
      <span className={styles.title}>Situação</span>
      {situation.length === 0 ? (
        <div className={styles.row}>
          <span className={styles.text}>
            <Badge variant={UP_TO_DATE.badge}>{UP_TO_DATE.label}</Badge>
            <span className={styles.detail}>nada vencido nem em aberto</span>
          </span>
        </div>
      ) : (
        situation.map((item) => {
          const line = describeSituationItem(item);
          return (
            <div key={item.kind} className={styles.row}>
              <span className={styles.text}>
                <Badge variant={line.badge}>{line.label}</Badge>
                {line.detail && <span className={styles.detail}>{line.detail}</span>}
              </span>
              <strong className={[styles.amount, line.tone && styles[line.tone]].filter(Boolean).join(" ")}>
                {line.amount}
              </strong>
            </div>
          );
        })
      )}
      {hasFooter && (
        <div className={styles.footer}>
          <span>{footer}</span>
          {onViewInstallments && (
            <button type="button" className={styles.link} onClick={onViewInstallments}>
              Ver parcelas
            </button>
          )}
        </div>
      )}
    </div>
  );
}
