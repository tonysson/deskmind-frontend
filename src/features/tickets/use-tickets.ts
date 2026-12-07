import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../../lib/api";
import type { Ticket } from "./types";

// Toutes les clés de cache au même endroit.
export const ticketKeys = {
  all: ["tickets"] as const,
  detail: (id: string) => ["tickets", id] as const,
};

export function useTickets() {
  return useQuery({
    queryKey: ticketKeys.all,
    queryFn: ({ signal }) => apiGet<Ticket[]>("/tickets", signal),
  });
}