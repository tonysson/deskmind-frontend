import { experimental_streamedQuery as streamedQuery, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { detachedStream, stopStream } from "../../lib/detached-stream";
import { readSseEvents } from "../../lib/sse";
import { ticketKeys } from "../tickets/use-tickets";
import { agentReducer, initialAgentView } from "./agent-reducer";
import type { AgentStreamEvent, AgentViewEvent } from "./types";

export const assistKey = (ticketId: string) => [...ticketKeys.detail(ticketId), "assist"] as const;

async function* streamAssist(ticketId: string, signal: AbortSignal): AsyncGenerator<AgentViewEvent> {
  const startedAt = performance.now(); // horloge monotone : insensible à un changement d'heure du système
  // Pas de body : le client et l'utilisateur viennent du TICKET et du JETON, côté serveur.
  const response = await apiFetch(`/tickets/${encodeURIComponent(ticketId)}/assist`, { method: "POST", signal });
  for await (const event of readSseEvents<AgentStreamEvent>(response)) {
    if (event.type === "error") throw new Error(event.message);
    yield event;
    // Durée vue par l'utilisateur : réseau + file d'attente + tous les tours de la boucle.
    if (event.type === "done") yield { type: "elapsed", ms: Math.round(performance.now() - startedAt) };
  }
}

export function useAgentStream(ticketId: string) {
  const queryKey = assistKey(ticketId);

  const query = useQuery({
    queryKey,
    queryFn: streamedQuery({
      // On ne lit PAS le signal de Query : quitter la page ne coupe pas l'agent (voir detached-stream.ts).
      streamFn: () => detachedStream(queryKey, (signal) => streamAssist(ticketId, signal)),
      reducer: agentReducer,
      initialValue: initialAgentView,
    }),
    enabled: false, // un agent coûte plusieurs appels LLM : seulement sur clic
    staleTime: Infinity,
    retry: false,
  });

  return {
    ...query,
    start: () => query.refetch(),
    stop: () => stopStream(queryKey),
  };
}