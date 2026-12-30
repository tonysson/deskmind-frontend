import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import { ticketKeys } from "../tickets/use-tickets";
import type { Rating } from "./use-answer-rating";

export interface SavedAnswer {
  id: string;
  answer: string;
  rating: "up" | "down" | null;
  comment: string | null;
  createdAt: string;
}

// 9.5b-5 : la dernière réponse gardée dans la base. Elle revient après un rechargement de la page.
// enabled : seulement s'il n'y a pas de réponse en direct. Deux composants l'utilisent, une seule requête part.
// staleTime et gcTime à 0 : on relit la base à chaque ouverture du ticket, sans montrer d'abord une réponse plus ancienne.
export function useSavedAnswer(ticketId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...ticketKeys.detail(ticketId), "saved-answer"],
    queryFn: ({ signal }) => apiGet<SavedAnswer | null>(`/tickets/${encodeURIComponent(ticketId)}/answers/latest`, signal),
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
}

// L'avis de la base, dans la forme que les boutons attendent.
export function ratingOf({ rating, comment }: SavedAnswer): Rating | null {
  if (rating === "down") return { rating, ...(comment && { comment }) };
  return rating ? { rating } : null;
}