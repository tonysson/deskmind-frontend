import { experimental_streamedQuery as streamedQuery, type QueryClient, useIsFetching, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { detachedStream, stopStream } from "../../lib/detached-stream";
import { readSseEvents } from "../../lib/sse";
import { askReducer, initialAnswer } from "./ask-reducer";
import type { AskRequest, AskStreamEvent, AskView } from "./types";
import { conversationsQuery } from "./use-conversations";

// Un événement "error" devient une exception : pour TanStack Query, la requête est en erreur (isError).
async function* streamAnswer(request: AskRequest, signal: AbortSignal, queryClient: QueryClient): AsyncGenerator<AskStreamEvent> {
  const response = await apiFetch("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: request.question, scope: request.scope, conversationId: request.conversationId }),
    signal,
  });
  for await (const event of readSseEvents<AskStreamEvent>(response)) {
    if (event.type === "error") throw new Error(event.message);
    yield event;
    // 5.9c-3 : la réponse est rangée en base, la liste de gauche n'est plus à jour. On vise la LISTE seulement :
    // relire aussi la conversation rouverte (["conversations", "opened", …]) afficherait la question deux fois.
    if (event.type === "done") void queryClient.invalidateQueries({ queryKey: conversationsQuery().queryKey });
  }
}

const askKey = (requestId: string) => ["ask", requestId] as const;

// 5.9b : la conversation en cours. Le backend donne son id avec la FIN d'une réponse, et cette réponse est déjà dans le
// cache de Query : on la relit là, plutôt que d'en garder une copie dans un état de plus.
// On remonte depuis la plus récente : une réponse arrêtée ou en erreur n'a pas d'id, la précédente en a un.
export function currentConversationId(queryClient: QueryClient, history: AskRequest[]): string | undefined {
  for (const request of [...history].reverse()) {
    const id = queryClient.getQueryData<AskView>(askKey(request.id))?.conversationId ?? request.conversationId;
    if (id) return id;
  }
  return undefined;
}

// 5.9b : une réponse est-elle en train d'arriver ? On attend sa fin avant d'envoyer la question suivante :
// sans elle, le backend ne saurait pas quelle conversation continuer.
export const useIsAnswering = (): boolean => useIsFetching({ queryKey: ["ask"] }) > 0;

// Une question posée = une requête, lancée dès que sa réponse s'affiche.
export function useAskAnswer(request: AskRequest) {
  const queryKey = askKey(request.id); // un id par question : deux fois la même question = deux réponses

  return useQuery({
    queryKey,
    queryFn: streamedQuery({
      // On ne lit PAS le signal de Query : quitter la page ne coupe pas la réponse (voir detached-stream.ts).
      streamFn: ({ client }) => detachedStream(queryKey, (signal) => streamAnswer(request, signal, client)),
      reducer: askReducer,
      initialValue: initialAnswer,
    }),
    staleTime: Infinity, // une réponse obtenue ne se relance jamais toute seule
    gcTime: Infinity, // elle reste en cache le temps de la session
    retry: false, // pas de retry en streaming
  });
}

// 5.9c-3 : le bouton « Arrêter » est dans le champ de saisie, plus dans la réponse. Il ne sait pas QUELLE réponse s'écrit
// (la dernière question, ou une ancienne qu'on réessaie) : on le demande au cache.
export function stopAnswer(queryClient: QueryClient): void {
  for (const query of queryClient.getQueryCache().findAll({ queryKey: ["ask"], fetchStatus: "fetching" })) stopStream(query.queryKey);
}