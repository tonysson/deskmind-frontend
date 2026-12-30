import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";

// 9.5c : le contrat de GET /tickets/answers/quality (recopié du backend).
export interface WeeklyQuality {
  week: string; // le lundi, « 2026-12-28 »
  answers: number; // toutes les réponses, notées ou non
  up: number;
  down: number;
}

export const agentQualityQuery = queryOptions({
  queryKey: ["agent-quality"],
  queryFn: ({ signal }) => apiGet<WeeklyQuality[]>("/tickets/answers/quality", signal),
  staleTime: 0, // l'équipe note pendant qu'on regarde : on relit à chaque ouverture de la page
});

// 9.5c-3 : le contrat de GET /tickets/answers/flagged.
export interface FlaggedAgentAnswer {
  id: string;
  ticketId: string;
  subject: string;
  answer: string;
  comment: string | null;
  ratedAt: string;
}

export const flaggedAgentAnswersQuery = infiniteQueryOptions({
  queryKey: ["agent-answers-flagged"],
  queryFn: ({ pageParam, signal }) =>
    apiGet<{ items: FlaggedAgentAnswer[]; nextCursor: string | null }>(
      `/tickets/answers/flagged?${new URLSearchParams({ limit: "10", ...(pageParam ? { after: pageParam } : {}) })}`,
      signal,
    ),
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  staleTime: 0,
});