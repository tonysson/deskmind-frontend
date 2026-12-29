import { infiniteQueryOptions, queryOptions, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../../lib/api";
import type { NewTicketInput } from "./new-ticket-schema";
import type { Ticket, TicketPage } from "./types";

// 5.2d-3 : 20 tickets par « Charger plus ».
const TICKETS_PAGE_SIZE = 20;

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

// 9.1b : le serveur renvoie le ticket complet. On le range dans le cache : sa page s'ouvre sans nouvel appel.
export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticket: NewTicketInput) => apiPost<Ticket>("/tickets", ticket),
    onSuccess: (ticket) => {
      queryClient.setQueryData(ticketQuery(ticket.id).queryKey, ticket);
      return queryClient.invalidateQueries({ queryKey: ticketKeys.list });
    },
  });
}

// 9.1c
export function useCloseTicket(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resolution: string) => apiPost<Ticket>(`/tickets/${encodeURIComponent(id)}/close`, { resolution }),
    // Succès OU erreur (409 : un collègue l'a clos avant) : la fiche et la liste sont périmées.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ticketKeys.detail(id) }),
        queryClient.invalidateQueries({ queryKey: ticketKeys.list }),
      ]),
  });
}