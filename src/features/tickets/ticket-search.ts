import { z } from "zod";

// L'onglet et la page vivent dans l'URL : /tickets/T-1003?status=closed&page=2
// F5, Précédent du navigateur et un lien partagé retrouvent la même liste.
export const TICKET_FILTERS = ["open", "closed", "all"] as const;
export type TicketFilter = (typeof TICKET_FILTERS)[number];

// Absents de l'URL = les tickets ouverts, page 1. Une valeur abîmée est ignorée au lieu de casser la page.
export const ticketSearchSchema = z.object({
  status: z.enum(TICKET_FILTERS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});

export type TicketSearch = z.infer<typeof ticketSearchSchema>;