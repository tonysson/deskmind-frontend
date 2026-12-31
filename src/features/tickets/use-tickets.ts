import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../../lib/api";
import type { NewTicketInput } from "./new-ticket-schema";
import type { TicketSearch } from "./ticket-search";
import type { Ticket, TicketPage } from "./types";

export const TICKETS_PAGE_SIZE = 7;

// Toutes les clés de cache au même endroit.
export const ticketKeys = {
  all: ["tickets"] as const,
  list: ["tickets", "list"] as const, // le début de la clé de TOUTES les pages : l'invalider les rafraîchit toutes
  detail: (id: string) => ["tickets", id] as const,
};

// queryOptions = la RECETTE d'une requête (clé + fonction), écrite une seule fois.
// Le loader de la route et le composant utilisent la même : même clé, donc un seul appel réseau.
export const ticketsQuery = ({ status = "open", page = 1 }: TicketSearch) =>
  queryOptions({
    queryKey: [...ticketKeys.list, status, page], // une entrée de cache par onglet et par page : y revenir est instantané
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ status, page: String(page), limit: String(TICKETS_PAGE_SIZE) });
      return apiGet<TicketPage>(`/tickets?${params.toString()}`, signal);
    },
    placeholderData: keepPreviousData, // pendant le chargement, l'ancienne page reste affichée au lieu d'un trou
  });

export const ticketQuery = (id: string) =>
  queryOptions({
    queryKey: ticketKeys.detail(id),
    queryFn: ({ signal }) => apiGet<Ticket>(`/tickets/${encodeURIComponent(id)}`, signal),
  });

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