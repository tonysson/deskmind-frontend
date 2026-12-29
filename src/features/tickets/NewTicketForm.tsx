import { useForm, useStore } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { ErrorPanel } from "../../components/ErrorPanel";
import { FieldError } from "../../components/FieldError";
import { newTicketSchema, type NewTicketInput } from "./new-ticket-schema";
import { useCreateTicket } from "./use-tickets";
import styles from "./NewTicketForm.module.scss";

const emptyTicket: NewTicketInput = { requesterEmail: "", subject: "", body: "" };

// 9.1b : le support saisit la demande d'un client (un appel, par exemple). Le client est retrouvé par le SERVEUR.
export function NewTicketForm() {
  const create = useCreateTicket();
  const navigate = useNavigate();
  const form = useForm({
    defaultValues: emptyTicket,
    validators: { onChange: newTicketSchema },
    onSubmit: async ({ value }) => {
      try {
        const ticket = await create.mutateAsync(newTicketSchema.parse(value));
        await navigate({ to: "/tickets/$ticketId", params: { ticketId: ticket.id } });
      } catch {
        // L'erreur est affichée par <ErrorPanel> (create.error), et la saisie reste en place.
      }
    },
  });
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <h1>Nouveau ticket</h1>
      <form.Field name="requesterEmail">
        {(field) => {
          const show = submitted && !field.state.meta.isValid;
          return (
            <div>
              <label htmlFor="ticket-email">Adresse e-mail du client</label>
              <input
                id="ticket-email"
                type="email"
                autoComplete="off"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={show}
                aria-describedby="ticket-email-help ticket-email-error"
              />
              <p id="ticket-email-help" className={styles.help}>
                Le compte du client est retrouvé à partir de cette adresse.
              </p>
              <FieldError id="ticket-email-error" errors={field.state.meta.errors} show={show} />
            </div>
          );
        }}
      </form.Field>
      <form.Field name="subject">
        {(field) => {
          const show = submitted && !field.state.meta.isValid;
          return (
            <div>
              <label htmlFor="ticket-subject">Sujet</label>
              <input
                id="ticket-subject"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={show}
                aria-describedby="ticket-subject-error"
              />
              <FieldError id="ticket-subject-error" errors={field.state.meta.errors} show={show} />
            </div>
          );
        }}
      </form.Field>
      <form.Field name="body">
        {(field) => {
          const show = submitted && !field.state.meta.isValid;
          return (
            <div>
              <label htmlFor="ticket-body">Message du client</label>
              <textarea
                id="ticket-body"
                rows={8}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={show}
                aria-describedby="ticket-body-error"
              />
              <FieldError id="ticket-body-error" errors={field.state.meta.errors} show={show} />
            </div>
          );
        }}
      </form.Field>
      {create.isError && <ErrorPanel error={create.error} />}
      <button type="submit" className="button-primary" disabled={create.isPending}>
        {create.isPending ? "Création…" : "Créer le ticket"}
      </button>
    </form>
  );
}