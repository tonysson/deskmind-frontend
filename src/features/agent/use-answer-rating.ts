import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiPut } from "../../lib/api";

export type Rating = { rating: "up" } | { rating: "down"; comment?: string };

// 9.5b : l'avis sur UNE réponse de l'agent. Il vit dans le cache de Query : changer de page et revenir le garde.
// initial (9.5b-5) : l'avis relu dans la base, ou null pour une réponse qui vient d'arriver.
export function useAnswerRating(ticketId: string, answerId: string, initial: Rating | null) {
  const queryClient = useQueryClient();
  const queryKey = ["answer-rating", answerId] as const;

  // skipToken : rien à aller chercher. C'est une case du cache, qu'on lit et qu'on remplit.
  const { data: rating } = useQuery<Rating | null>({ queryKey, queryFn: skipToken, initialData: initial, staleTime: Infinity, gcTime: Infinity });

  const save = useMutation({
    scope: { id: answerId }, // les envois partent l'un APRÈS l'autre : le dernier clic gagne toujours
    mutationFn: (next: Rating) => apiPut(`/tickets/${encodeURIComponent(ticketId)}/answers/${answerId}/rating`, next),
    // Le pouce se remplit au clic, sans attendre le serveur. S'il refuse, on remet l'avis d'avant.
    onMutate: (next) => {
      const previous = queryClient.getQueryData<Rating | null>(queryKey) ?? null;
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (_error, _next, context) => queryClient.setQueryData(queryKey, context?.previous ?? null),
  });

  return { rating, save: save.mutate, error: save.error };
}