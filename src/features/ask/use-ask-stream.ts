import { experimental_streamedQuery as streamedQuery, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { detachedStream, stopStream } from "../../lib/detached-stream";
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
  const queryKey = ["ask", request.id] as const; // un id par question : deux fois la même question = deux réponses

  const query = useQuery({
    queryKey,
    queryFn: streamedQuery({
      // On ne lit PAS le signal de Query : quitter la page ne coupe pas la réponse (voir detached-stream.ts).
      streamFn: () => detachedStream(queryKey, (signal) => streamAnswer(request, signal)),
      reducer: askReducer,
      initialValue: initialAnswer,
    }),
    staleTime: Infinity, // une réponse obtenue ne se relance jamais toute seule
    gcTime: Infinity, // elle reste en cache le temps de la session
    retry: false, // pas de retry en streaming
  });

  return {
    ...query,
    stop: () => stopStream(queryKey),
  };
}