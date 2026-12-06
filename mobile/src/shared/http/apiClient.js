// Cliente HTTP único do app, como no web: a URL da API, o token da sessão em cada requisição e a
// mensagem de erro da própria API. Telas e componentes nunca o usam direto: só a camada api/ dos
// domínios
import axios from "axios";

let authToken = null;
let unauthorizedHandler = null;

// A sessão informa o token ao entrar e o tira ao sair (o cofre é lido uma vez, ao abrir o app)
export function setAuthToken(token) {
  authToken = token;
}

// Registrado pela sessão: um 401 (token vencido ou acesso cortado) encerra a sessão
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// Sem a URL, o app chamaria um endereço vazio e falharia sem dizer o motivo: falha logo, com a causa.
// O process.env.EXPO_PUBLIC_* precisa ser lido assim, por inteiro (o Expo o troca pelo valor no build)
function requireApiUrl() {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    throw new Error(
      "EXPO_PUBLIC_API_URL não definida. Crie o mobile/.env.local a partir do mobile/.env.example e reinicie o npx expo start."
    );
  }
  return url;
}

export const apiClient = axios.create({
  baseURL: requireApiUrl(),
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      unauthorizedHandler?.();
    }
    error.message = describeApiError(error);
    return Promise.reject(error);
  }
);

// A mensagem é da API (o "detail" do ProblemDetail); as de reserva cobrem quando ela não mandou nenhuma
function describeApiError(error) {
  if (!error.response) {
    return "Não foi possível conectar ao servidor. Verifique a internet e tente novamente.";
  }
  return error.response.data?.detail ?? "Ocorreu um erro inesperado. Tente novamente.";
}
