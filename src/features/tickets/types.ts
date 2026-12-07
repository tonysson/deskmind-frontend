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