import { experimental_streamedQuery as streamedQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { readSseEvents } from "../../lib/sse";
import { ticketKeys } from "../tickets/use-tickets";
import { agentReducer, initialAgentView } from "./agent-reducer";
import type { AgentStreamEvent } from "./types";

export const assistKey = (ticketId: string) => [...ticketKeys.detail(ticketId), "assist"] as const;

async function* streamAssist(ticketId: string, signal: AbortSignal): AsyncGenerator<AgentStreamEvent> {
  // Pas de body : le client et l'utilisateur viennent du TICKET et du JETON, côté serveur.
  const response = await apiFetch(`/tickets/${encodeURIComponent(ticketId)}/assist`, { method: "POST", signal });
  for await (const event of readSseEvents<AgentStreamEvent>(response)) {
    if (event.type === "error") throw new Error(event.message);
    yield event;
  }
}

export function useAgentStream(ticketId: string) {
  const queryClient = useQueryClient();
  const queryKey = assistKey(ticketId);

  const query = useQuery({
    queryKey,
    queryFn: streamedQuery({
      streamFn: ({ signal }) => streamAssist(ticketId, signal),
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
    stop: () => queryClient.cancelQueries({ queryKey }),
  };
}