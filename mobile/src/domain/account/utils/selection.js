// Se um item da lista (sessão ou pagamento) é do contrato escolhido. contractId: o da versão atual do
// contrato, como a API devolve (nulo: o avulso)
export function isOfSelection(contractId, selected) {
  if (!selected) return false;
  return selected.kind === "single" ? contractId == null : contractId === selected.contractId;
}
