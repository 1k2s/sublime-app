// Tabela das listagens, igual em todas as telas: cabeçalho claro e em negrito, parado no topo; linhas
// brancas, todas no mesmo cinza e sem negrito, com barra verde na linha com o mouse em cima. A
// rolagem é sempre da tabela, não da página. Cada tela passa só as colunas e as linhas; o visual é
// todo daqui.
// columns: [{ key, header, cell: (row) => conteúdo, align: "left" | "right" | "center", skeleton }]
// skeleton: o formato da célula no carregamento: "text" (padrão), "lines" (duas linhas, ex: nome e
// detalhe embaixo), "badge" (etiqueta) ou "icon" (botão de ação)
import { Skeleton, SkeletonStatus } from "./Skeleton";
import styles from "./DataTable.module.css";

// Larguras do texto no carregamento, em %: variam por linha e coluna, para não parecer uma grade
const SKELETON_WIDTHS = [72, 56, 84, 62, 78, 50];

function SkeletonCell({ column, rowIndex, columnIndex }) {
  const width = `${SKELETON_WIDTHS[(rowIndex + columnIndex * 2) % SKELETON_WIDTHS.length]}%`;
  const alignClass = styles[`skeleton-${column.align ?? "left"}`];
  switch (column.skeleton) {
    case "badge":
      return <Skeleton width={56} height={22} className={alignClass} />;
    case "icon":
      return <Skeleton width={30} height={30} radius={8} className={alignClass} />;
    case "lines":
      return (
        <span className={styles["skeleton-stack"]}>
          <Skeleton width={width} className={alignClass} />
          <Skeleton width="40%" height={10} className={alignClass} />
        </span>
      );
    default:
      return <Skeleton width={width} className={alignClass} />;
  }
}

// onRowClick(row): opcional; a linha inteira fica clicável (cursor de mão). Não substitui o botão
// de ação da linha, que é o caminho pelo teclado. selectedRowKey: a linha aberta (ex: no modal de
// detalhe) ou em destaque (ex: o último lançamento) fica marcada como no hover. compact: tabela com
// muitas colunas cabe na largura (títulos quebram linha, colunas mais juntas). getRowClassName(row):
// opcional, uma classe a mais na linha (ex: a sessão além do contratado, destacada). isLoading: o
// carregamento (skeleton): o cabeçalho de verdade e skeletonRows linhas de blocos no formato das
// células; loadingLabel é o que o leitor de tela lê (ex: "Carregando pacientes...")
export function DataTable({
  columns,
  rows = [],
  getRowKey = (row) => row.id,
  onRowClick,
  selectedRowKey = null,
  getRowClassName,
  compact = false,
  isLoading = false,
  loadingLabel = "Carregando...",
  skeletonRows = 6,
  className,
}) {
  const tableClass = [styles.table, onRowClick && styles.clickable].filter(Boolean).join(" ");
  return (
    <div
      className={[styles.wrapper, compact && styles.compact, className].filter(Boolean).join(" ")}
      aria-busy={isLoading || undefined}
    >
      {isLoading && <SkeletonStatus label={loadingLabel} />}
      <table className={isLoading ? styles.table : tableClass}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={styles[column.align ?? "left"]}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading &&
            Array.from({ length: skeletonRows }, (_, rowIndex) => (
              <tr key={rowIndex} className={styles["skeleton-row"]} aria-hidden="true">
                {columns.map((column, columnIndex) => (
                  <td key={column.key} className={styles[column.align ?? "left"]}>
                    <SkeletonCell column={column} rowIndex={rowIndex} columnIndex={columnIndex} />
                  </td>
                ))}
              </tr>
            ))}
          {!isLoading && rows.map((row) => (
            <tr
              key={getRowKey(row)}
              className={
                [selectedRowKey != null && getRowKey(row) === selectedRowKey && styles.selected, getRowClassName?.(row)]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} className={styles[column.align ?? "left"]}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
