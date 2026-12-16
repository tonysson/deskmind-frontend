import { useMemo, useState, type ReactNode } from "react";
import { AskSessionContext } from "./ask-session";
import type { AskRequest } from "./types";

// Monté une seule fois, dans le shell (__root.tsx) : il ne se démonte jamais quand on change de page.
export function AskSessionProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<AskRequest[]>([]);
  const session = useMemo(
    () => ({ history, ask: (request: AskRequest) => setHistory((list) => [...list, request]) }),
    [history],
  );
  return <AskSessionContext.Provider value={session}>{children}</AskSessionContext.Provider>;
}