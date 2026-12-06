import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/http/apiClient";

// GET /api/me/account: a conta do paciente logado (cada contrato e o avulso), pronta da API
export async function getMyAccount() {
  const { data } = await apiClient.get("/me/account");
  return data;
}

export function useMyAccount() {
  return useQuery({ queryKey: ["me", "account"], queryFn: getMyAccount });
}
