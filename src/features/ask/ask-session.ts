import { createContext, useContext } from "react";
import type { AskRequest } from "./types";

// Les questions posées pendant la session. C'est un état d'INTERFACE (pas une donnée du serveur),
// mais il doit survivre au changement de page : il vit donc AU-DESSUS du routeur, dans le shell.
export interface AskSession {
  history: AskRequest[];
  ask: (request: AskRequest) => void;
}

export const AskSessionContext = createContext<AskSession | null>(null);

export function useAskSession(): AskSession {
  const session = useContext(AskSessionContext);
  if (!session) throw new Error("useAskSession doit être utilisé sous <AskSessionProvider>");
  return session;
}