// A sessão guardada no cofre do celular (o Keychain do iPhone, o Keystore do Android), e não no
// armazenamento comum: o token dá acesso aos dados de saúde do paciente
import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "sublime.session";

export async function readSession() {
  const saved = await SecureStore.getItemAsync(SESSION_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

export function saveSession(session) {
  return SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  return SecureStore.deleteItemAsync(SESSION_KEY);
}
