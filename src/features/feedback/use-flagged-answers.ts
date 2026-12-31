import { infiniteQueryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPut } from "../../lib/api";
import type { AskScope, Citation, FeedbackReason } from "../ask/types";

// 5.9d-4 : le contrat de GET /feedback (recopié du backend).
export interface FlaggedAnswer {
  id: string;
  question: string;
  understoodAs: string | null;
  scope: AskScope;
  answered: boolean;
  answer: string;
  citations: Citation[];
  reason: FeedbackReason | null;
  comment: string | null;
  ratedAt: string;
}

interface Page {
  items: FlaggedAnswer[];
  nextCursor: string | null;
}

export const flaggedAnswersQuery = () =>
  infiniteQueryOptions({
    queryKey: ["feedback-review"] as const,
    queryFn: ({ pageParam, signal }) =>
      apiGet<Page>(`/feedback?${new URLSearchParams({ limit: "20", ...(pageParam ? { after: pageParam } : {}) })}`, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0, // les utilisateurs notent pendant qu'on lit : on relit à chaque affichage
  });

// onReviewed : c'est enregistré, mais la liste pas encore relue. On attend sa promesse : la carte a le temps de sortir.
export function useMarkReviewed(onReviewed: () => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (exchangeId: string) => apiPut(`/feedback/${encodeURIComponent(exchangeId)}/reviewed`, {}),
    onSuccess: onReviewed,
    // Succès OU erreur (404 : l'utilisateur a retiré son avis entre-temps) : la liste est périmée.
    // return : « Traité » reste grisé jusqu'à ce que la liste soit relue.
    onSettled: () => queryClient.invalidateQueries({ queryKey: flaggedAnswersQuery().queryKey }),
  });
}