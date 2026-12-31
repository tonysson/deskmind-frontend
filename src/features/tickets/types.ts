import type { TicketFilter } from "./ticket-search";

export type TicketStatus = "open" | "triaged" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface Ticket {
  id: string;
  tenantId: string;
  customerId?: string;
  requesterEmail?: string; // 9.1b
  subject: string;
  body: string;
  status: TicketStatus;
  priority: TicketPriority | null;
  createdAt: string;
  resolution?: string; // 9.1c : seulement si le ticket est clos
  closedAt?: string;
}

// La réponse de GET /tickets : une page, et de quoi dessiner les onglets et les numéros.
export interface TicketPage {
  items: Ticket[];
  page: number; // la page rendue : la dernière qui existe, si on en demande une trop loin
  pageCount: number;
  counts: Record<TicketFilter, number>;
}