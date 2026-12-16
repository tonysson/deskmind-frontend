import { experimental_streamedQuery as streamedQuery, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { detachedStream, stopStream } from "../../lib/detached-stream";
import { readSseEvents } from "../../lib/sse";
import { ticketKeys } from "../tickets/use-tickets";
import { initialSummary, summaryReducer } from "./summary-reducer";
import type { SummaryStreamEvent } from "./types";

export const summaryKey = (ticketId: string) => [...ticketKeys.detail(ticketId), "summary"] as const;

// Ouvre le flux et le traduit en événements. Un événement "error" devient une exception :
// pour TanStack Query, c'est alors une requête en erreur (isError), comme un 503 classique.
async function* streamSummary(ticketId: string, signal: AbortSignal): AsyncGenerator<SummaryStreamEvent> {
  const response = await apiFetch(`/tickets/${encodeURIComponent(ticketId)}/summary/stream`, { method: "POST", signal });
  for await (const event of readSseEvents<SummaryStreamEvent>(response)) {
    if (event.type === "error") throw new Error(event.message);
    yield event;
  }
}

export function useSummaryStream(ticketId: string) {
  const queryKey = summaryKey(ticketId);

  const query = useQuery({
    queryKey,
    queryFn: streamedQuery({
      // On ne lit PAS le signal de Query : quitter la page ne coupe pas le résumé (voir detached-stream.ts).
      streamFn: () => detachedStream(queryKey, (signal) => streamSummary(ticketId, signal)),
      reducer: summaryReducer,
      initialValue: initialSummary,
    }),
    enabled: false, // on ne paie un appel LLM que sur clic, jamais automatiquement
    staleTime: Infinity, // un résumé obtenu reste valable : revenir sur le ticket ne relance rien
    retry: false, // pas de retry en streaming (voir étape 8a)
  });

  return {
    ...query,
    start: () => query.refetch(),
    stop: () => stopStream(queryKey),
  };
}