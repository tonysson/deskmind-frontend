import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiPut } from "../../lib/api";
import type { Feedback } from "./types";

export interface ExchangeRef {
  conversationId: string;
  exchangeId: string;
}

// 5.9d : l'avis d'UNE réponse. Il vit dans le cache de Query, pas dans un useState : changer de page et revenir le garde.
// initial : celui que la base a renvoyé (conversation rouverte), ou null (réponse en direct).
export function useFeedback({ conversationId, exchangeId }: ExchangeRef, initial: Feedback | null) {
  const queryClient = useQueryClient();
  const queryKey = ["feedback", exchangeId] as const;
  const path = `/conversations/${encodeURIComponent(conversationId)}/exchanges/${encodeURIComponent(exchangeId)}/feedback`;

  // skipToken : rien à aller chercher, cette « requête » n'est qu'une case du cache qu'on lit et qu'on remplit.
  const { data: feedback } = useQuery<Feedback | null>({ queryKey, queryFn: skipToken, initialData: initial, staleTime: Infinity, gcTime: Infinity });

  const save = useMutation({
    scope: { id: exchangeId }, // les envois d'une même réponse partent l'un APRÈS l'autre : le dernier clic gagne toujours
    mutationFn: (next: Feedback | null) =>
      next ? apiPut(path, next.rating === "up" ? { rating: "up" } : { rating: "down", reason: next.reason ?? undefined, comment: next.comment ?? undefined }) : apiDelete(path),
    // Mise à jour OPTIMISTE : le pouce se remplit au clic, sans attendre le serveur. S'il refuse, on remet l'avis d'avant.
    onMutate: (next) => {
      const previous = queryClient.getQueryData<Feedback | null>(queryKey) ?? null;
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (_error, _next, context) => queryClient.setQueryData(queryKey, context?.previous ?? null),
  });

  return { feedback: feedback ?? null, save: save.mutate, error: save.error };
}