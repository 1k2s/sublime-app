import { Eye } from "lucide-react";
import { Badge } from "@/shared/components/Badge";
import { DataTable } from "@/shared/components/DataTable";
import { IconButton } from "@/shared/components/IconButton";
import { ListMessage } from "@/shared/components/ListMessage";
import { formatDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/money";
import { getContractStatus } from "../display/contractStatus";
import { getVersionLabel } from "../display/contractVersions";
import styles from "./ContractTable.module.css";

// As técnicas dos itens (um item por grupo de preço)
function formatItems(contract) {
  return contract.items.map((item) => item.techniqueName).join(" + ");
}

const MESSAGES = {
  loading: "Carregando contratos...",
  error: "Não foi possível carregar os contratos",
  filtered: "Nenhum contrato encontrado",
  empty: "Nenhum contrato cadastrado",
  emptyHint: "Clique em Novo contrato para começar.",
};

// contracts: já com patientName e beneficiaryName (withPatientNames). selectedContractId: o
// contrato aberto (detalhe ou aditivo), marcado na lista
export function ContractTable({
  contracts = [],
  isLoading = false,
  isError = false,
  hasRecords = false,
  selectedContractId = null,
  onViewDetails,
  className,
}) {
  const columns = [
    {
      key: "patient",
      header: "Titular",
      // O titular e, embaixo, o beneficiário (se houver)
      cell: (contract) => (
        <div className={styles.person}>
          <span>{contract.patientName}</span>
          {contract.beneficiaryName && <span className={styles.detail}>Benef.: {contract.beneficiaryName}</span>}
        </div>
      ),
    },
    { key: "plan", header: "Plano", cell: (contract) => contract.planName },
    { key: "items", header: "Itens", cell: formatItems },
    {
      key: "term",
      header: "Vigência",
      cell: (contract) => `${formatDate(contract.startDate)} – ${formatDate(contract.endDate)}`,
    },
    {
      key: "value",
      skeleton: "lines",
      header: "Valor",
      align: "right",
      cell: (contract) => (
        <div className={styles.value}>
          <span>{formatCurrency(contract.totalValue)}</span>
          <span className={styles.detail}>em {contract.installments}x</span>
        </div>
      ),
    },
    // A versão em texto ("Original", "Aditivo 2"): o Status fica só com o estado, em etiqueta
    { key: "version", header: "Versão", cell: getVersionLabel },
    {
      key: "status",
      header: "Status",
      skeleton: "badge",
      cell: (contract) => {
        const status = getContractStatus(contract);
        return <Badge variant={status.badge}>{status.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "Detalhes",
      align: "center",
      skeleton: "icon",
      cell: (contract) => (
        <IconButton
          label={`Ver contrato de ${contract.patientName ?? "paciente"}`}
          title="Ver detalhes"
          onClick={() => onViewDetails?.(contract)}
        >
          <Eye size={16} />
        </IconButton>
      ),
    },
  ];

  if (isLoading) {
    return <DataTable columns={columns} isLoading loadingLabel={MESSAGES.loading} className={className} />;
  }
  if (isError || contracts.length === 0) {
    return <ListMessage isError={isError} hasRecords={hasRecords} messages={MESSAGES} className={className} />;
  }

  // A linha inteira abre o detalhe (o botão do olho continua, para o teclado; o clique nele também
  // chega à linha, e abre o mesmo detalhe)
  return (
    <DataTable
      columns={columns}
      rows={contracts}
      onRowClick={(contract) => onViewDetails?.(contract)}
      selectedRowKey={selectedContractId}
      className={className}
    />
  );
}
