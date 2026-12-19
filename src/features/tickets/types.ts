export type TicketStatus = "open" | "triaged" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface Ticket {
  id: string;
  tenantId: string;
  customerId?: string;
  subject: string;
  body: string;
  status: TicketStatus;
  priority: TicketPriority | null;
  createdAt: string;
}

// 5.2d-3 : la réponse de GET /tickets, une page à la fois.
export interface TicketPage {
  items: Ticket[];
  nextCursor: string | null; // null = plus rien à charger
  total: number;
}