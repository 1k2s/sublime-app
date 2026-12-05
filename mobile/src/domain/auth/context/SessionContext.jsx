// A sessão do paciente no app: restaurada do cofre ao abrir (se o token ainda vale), aberta no login
// ou no primeiro acesso e encerrada ao sair ou num 401. Guarda também, só na memória, o e-mail e a
// senha provisória entre o login e a tela do primeiro acesso (nunca na rota nem no cofre)
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { setAuthToken, setUnauthorizedHandler } from "@/shared/http/apiClient";
import { clearSession, readSession, saveSession } from "../storage/sessionStorage";

export const SessionContext = createContext(null);

// O token vale até a expiresAt do login (8h); vencido, a sessão nem é restaurada
function isExpired(session) {
  return !session?.expiresAt || new Date(session.expiresAt).getTime() <= Date.now();
}

export function SessionProvider({ children }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [pendingFirstAccess, setPendingFirstAccess] = useState(null);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setSession(null);
    queryClient.clear();
    await clearSession();
  }, [queryClient]);

  const signIn = useCallback(async (newSession) => {
    setAuthToken(newSession.token);
    setPendingFirstAccess(null);
    setSession(newSession);
    await saveSession(newSession);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    readSession()
      .then((saved) => {
        if (saved && !isExpired(saved)) {
          setAuthToken(saved.token);
          setSession(saved);
        } else if (saved) {
          clearSession();
        }
      })
      .finally(() => setIsRestoring(false));
  }, []);

  const value = useMemo(
    () => ({
      session,
      isRestoring,
      signIn,
      signOut,
      pendingFirstAccess,
      startFirstAccess: setPendingFirstAccess,
    }),
    [session, isRestoring, signIn, signOut, pendingFirstAccess]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
