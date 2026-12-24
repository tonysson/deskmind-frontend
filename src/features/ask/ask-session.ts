import { createContext, useContext } from "react";
import type { AskRequest } from "./types";

export interface OpenedConversation {
  conversationId: string;
  openKey: string; // différent à chaque ouverture (voir storedExchangesQuery)
}

// Les questions posées pendant la session. C'est un état d'INTERFACE (pas une donnée du serveur),
// mais il doit survivre au changement de page : il vit donc AU-DESSUS du routeur, dans le shell.
export interface AskSession {
  history: AskRequest[];
  opened: OpenedConversation | null; // 5.9c : la conversation rouverte depuis la liste, s'il y en a une
  ask: (request: AskRequest) => void;
  open: (conversationId: string) => void; // 5.9c
  startNew: () => void; // 5.9b : l'écran repart de zéro. Les conversations passées restent en base (5.9c)
}

export const AskSessionContext = createContext<AskSession | null>(null);

export function useAskSession(): AskSession {
  const session = useContext(AskSessionContext);
  if (!session) throw new Error("useAskSession doit être utilisé sous <AskSessionProvider>");
  return session;
}