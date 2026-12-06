import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/http/apiClient";

// GET /api/me/payments: os pagamentos ativos do paciente, do mais recente para o mais antigo
export async function getMyPayments() {
  const { data } = await apiClient.get("/me/payments");
  return data;
}

export function useMyPayments() {
  return useQuery({ queryKey: ["me", "payments"], queryFn: getMyPayments });
}
