import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/http/apiClient";

// GET /api/me/contracts/{id}/installments: as parcelas da versão atual de um contrato do paciente,
// com a situação de cada uma, prontas da API
export async function getMyInstallments(contractId) {
  const { data } = await apiClient.get(`/me/contracts/${contractId}/installments`);
  return data;
}

export function useMyInstallments(contractId) {
  return useQuery({
    queryKey: ["me", "installments", contractId],
    queryFn: () => getMyInstallments(contractId),
    enabled: Boolean(contractId),
  });
}
