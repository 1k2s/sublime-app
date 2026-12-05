// Os rótulos da sessão, os mesmos do web: o status do atendimento e a etiqueta da numeração
const STATUS = {
  ATTENDED: { label: "Atendido", badge: "active" },
  NO_SHOW: { label: "Faltou", badge: "warning" },
  CANCELED_LATE: { label: "Desmarcou fora do prazo", badge: "warning" },
};

const TAGS = {
  BEYOND_CONTRACT: "além do contratado",
  BEYOND_CLASSES: "além das aulas previstas",
  OUT_OF_CONTRACT: "fora do contrato",
  REMOVED_ITEM: "item removido no aditivo",
};

export function getSessionStatus(status) {
  return STATUS[status] ?? { label: status, badge: "neutral" };
}

export function getSessionTag(tag) {
  return tag ? TAGS[tag] ?? null : null;
}

// "6ª de 12", "13ª" (além do contratado) ou "Avulso" (sem contrato)
export function sessionNumberText({ contractId, number, contractedCount }) {
  if (!contractId) return "Avulso";
  if (!number) return null;
  return contractedCount ? `${number}ª de ${contractedCount}` : `${number}ª`;
}
