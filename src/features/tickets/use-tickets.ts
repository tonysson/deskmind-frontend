import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import type { Ticket } from "./types";

// Toutes les clés de cache au même endroit.
export const ticketKeys = {
  all: ["tickets"] as const,
  detail: (id: string) => ["tickets", id] as const,
};

// queryOptions = la RECETTE d'une requête (clé + fonction), écrite une seule fois.
// Le loader de la route et le composant utilisent la même : même clé, donc un seul appel réseau.
export const ticketsQuery = () =>
  queryOptions({
    queryKey: ticketKeys.all,
    queryFn: ({ signal }) => apiGet<Ticket[]>("/tickets", signal),
  });

export const ticketQuery = (id: string) =>
  queryOptions({
    queryKey: ticketKeys.detail(id),
    queryFn: ({ signal }) => apiGet<Ticket>(`/tickets/${encodeURIComponent(id)}`, signal),
  });

export function useTickets() {
  return useQuery(ticketsQuery());
}