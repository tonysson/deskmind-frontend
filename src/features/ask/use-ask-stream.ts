import { experimental_streamedQuery as streamedQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { readSseEvents } from "../../lib/sse";
import { askReducer, initialAnswer } from "./ask-reducer";
import type { AskRequest, AskStreamEvent } from "./types";

// Un événement "error" devient une exception : pour TanStack Query, la requête est en erreur (isError).
async function* streamAnswer(request: AskRequest, signal: AbortSignal): AsyncGenerator<AskStreamEvent> {
  const response = await apiFetch("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: request.question, scope: request.scope }),
    signal,
  });
  for await (const event of readSseEvents<AskStreamEvent>(response)) {
    if (event.type === "error") throw new Error(event.message);
    yield event;
  }
}

// Une question posée = une requête, lancée dès que sa réponse s'affiche.
export function useAskAnswer(request: AskRequest) {
  const queryClient = useQueryClient();
  const queryKey = ["ask", request.id] as const; // un id par question : deux fois la même question = deux réponses

  const query = useQuery({
    queryKey,
    queryFn: streamedQuery({
      streamFn: ({ signal }) => streamAnswer(request, signal),
      reducer: askReducer,
      initialValue: initialAnswer,
    }),
    staleTime: Infinity, // une réponse obtenue ne se relance jamais toute seule
    gcTime: Infinity, // elle reste en cache le temps de la session
    retry: false, // pas de retry en streaming
  });

  return {
    ...query,
    // Annule le fetch → le backend reçoit "close" → il coupe l'appel au LLM.
    stop: () => queryClient.cancelQueries({ queryKey }),
  };
}