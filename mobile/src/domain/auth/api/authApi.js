import { apiClient } from "@/shared/http/apiClient";

// POST /api/auth/login (público). Devolve { token, expiresAt, user: { id, email, role } }; com a senha
// provisória, 403 com firstAccessRequired (o app segue para o primeiro acesso)
export async function login({ email, password }) {
  const { data } = await apiClient.post("/auth/login", { email, password });
  return data;
}

// POST /api/auth/first-access (público). Troca a senha provisória pela definitiva e devolve a sessão
export async function completeFirstAccess({ email, provisionalPassword, newPassword }) {
  const { data } = await apiClient.post("/auth/first-access", { email, provisionalPassword, newPassword });
  return data;
}
