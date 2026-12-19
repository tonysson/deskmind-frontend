import { infiniteQueryOptions, queryOptions, useInfiniteQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import type { Ticket, TicketPage } from "./types";

// 5.2d-3 : 20 tickets par « Charger plus ».
const TICKETS_PAGE_SIZE = 4;

// Toutes les clés de cache au même endroit.
export const ticketKeys = {
  all: ["tickets"] as const,
  list: ["tickets", "list"] as const, // 5.2d-3 : la liste a sa propre clé (avant : ["tickets"], préfixe des détails)
  detail: (id: string) => ["tickets", id] as const,
};

// queryOptions = la RECETTE d'une requête (clé + fonction), écrite une seule fois.
// Le loader de la route et le composant utilisent la même : même clé, donc un seul appel réseau.
// 5.2d-3 : une requête « infinie » = une liste de PAGES. pageParam = le curseur de la page à charger
// (undefined pour la première) ; getNextPageParam dit où continuer, ou undefined quand c'est fini.
export const ticketsQuery = () =>
  infiniteQueryOptions({
    queryKey: ticketKeys.list,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(TICKETS_PAGE_SIZE) });
      if (pageParam) params.set("after", pageParam);
      return apiGet<TicketPage>(`/tickets?${params.toString()}`, signal);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

export const ticketQuery = (id: string) =>
  queryOptions({
    queryKey: ticketKeys.detail(id),
    queryFn: ({ signal }) => apiGet<Ticket>(`/tickets/${encodeURIComponent(id)}`, signal),
  });

export function useTickets() {
  return useInfiniteQuery(ticketsQuery());
}