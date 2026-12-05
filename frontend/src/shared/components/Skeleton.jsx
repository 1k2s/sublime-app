// Carregamento "skeleton": no lugar do conteúdo que a API ainda não devolveu, blocos no formato
// final (texto, número, etiqueta, anel), para a tela já aparecer montada e o conteúdo entrar sem
// pular. A marca "Sublime" desenhada (PageLoader) fica só na entrada do app, sem layout para imitar.
// Os blocos são decorativos (aria-hidden): quem os usa anuncia o carregamento com o
// SkeletonStatus, que o leitor de tela lê (ex: "Carregando pacientes...").
import styles from "./Skeleton.module.css";

// Larguras das linhas de texto, em %: variadas, para não parecer uma grade
const LINE_WIDTHS = [92, 78, 85, 64, 88, 72];

function toSize(value) {
  return typeof value === "number" ? `${value}px` : value;
}

// width, height: número (px) ou texto CSS ("60%"). radius: o arredondamento (ex: 6, "50%").
// variant: "ring" para o anel de um gráfico de rosca
export function Skeleton({ width = "100%", height, radius, variant, className, style }) {
  return (
    <span
      aria-hidden="true"
      className={[styles.block, variant && styles[variant], className].filter(Boolean).join(" ")}
      style={{ width: toSize(width), height: toSize(height), borderRadius: toSize(radius), ...style }}
    />
  );
}

// O aviso para o leitor de tela; invisível na tela
export function SkeletonStatus({ label }) {
  return (
    <span role="status" className={styles["sr-only"]}>
      {label}
    </span>
  );
}

// Um bloco de texto: algumas linhas de larguras variadas, a última mais curta. label: o aviso ao
// leitor de tela (opcional, se o pai já anuncia)
export function SkeletonLines({ lines = 3, label, className }) {
  return (
    <div className={[styles.lines, className].filter(Boolean).join(" ")}>
      {label && <SkeletonStatus label={label} />}
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={index === lines - 1 && lines > 1 ? "45%" : `${LINE_WIDTHS[index % LINE_WIDTHS.length]}%`} />
      ))}
    </div>
  );
}

// Um formulário: o rótulo e o campo de cada linha (ex: Configurações, o aditivo abrindo)
export function SkeletonForm({ fields = 4, label, className }) {
  return (
    <div className={[styles.form, className].filter(Boolean).join(" ")}>
      {label && <SkeletonStatus label={label} />}
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className={styles.field}>
          <Skeleton width={`${LINE_WIDTHS[index % LINE_WIDTHS.length] / 3}%`} height={10} />
          <Skeleton height={44} radius="var(--radius)" />
        </div>
      ))}
    </div>
  );
}
