import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/http/apiClient";

// GET /api/me/sessions: as sessões do paciente (e do beneficiário dele), da mais recente para a mais
// antiga, numeradas pela API
export async function getMySessions() {
  const { data } = await apiClient.get("/me/sessions");
  return data;
}

export function useMySessions() {
  return useQuery({ queryKey: ["me", "sessions"], queryFn: getMySessions });
}
