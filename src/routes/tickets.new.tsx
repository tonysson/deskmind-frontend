import { createFileRoute } from "@tanstack/react-router";
import { NewTicketForm } from "../features/tickets/NewTicketForm";

// 9.1b : /tickets/new. Une adresse fixe passe AVANT /tickets/$ticketId : « new » n'est jamais pris pour un numéro.
export const Route = createFileRoute("/tickets/new")({
  component: NewTicketForm,
});