import { useForm, useStore } from "@tanstack/react-form";
import { z } from "zod";
import { ErrorPanel } from "../../components/ErrorPanel";
import { FieldError } from "../../components/FieldError";
import { formatDateTime } from "../../lib/format-date";
import type { Ticket } from "./types";
import { useCloseTicket } from "./use-tickets";
import styles from "./TicketResolution.module.scss";

// Les mêmes tailles que le backend, qui revérifie tout.
const closeSchema = z.object({
  resolution: z.string().trim().min(20, "Décris la solution en une phrase au moins (20 caractères).").max(2_000, "2 000 caractères au maximum."),
});

// 9.1c : comment le problème a été réglé. Un formulaire tant que le ticket est ouvert, puis le texte enregistré.
export function TicketResolution({ ticket }: { ticket: Ticket }) {
  return (
    <section className={styles.card} aria-labelledby="resolution-title">
      <h2 id="resolution-title">Solution</h2>
      {ticket.status === "closed" ? (
        <>
          <p className={styles.text}>{ticket.resolution}</p>
          {ticket.closedAt && <p className={styles.help}>Ticket clos le {formatDateTime(ticket.closedAt)}</p>}
        </>
      ) : (
        <CloseForm ticketId={ticket.id} />
      )}
    </section>
  );
}

function CloseForm({ ticketId }: { ticketId: string }) {
  const close = useCloseTicket(ticketId);
  const form = useForm({
    defaultValues: { resolution: "" },
    validators: { onChange: closeSchema },
    // Pas de mutateAsync : après un succès, ce formulaire disparaît ; après une erreur, <ErrorPanel> l'affiche.
    onSubmit: ({ value }) => close.mutate(closeSchema.parse(value).resolution),
  });
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="resolution">
        {(field) => {
          const show = submitted && !field.state.meta.isValid;
          return (
            <>
              <label htmlFor="resolution">Comment le problème a-t-il été réglé ?</label>
              <textarea
                id="resolution"
                rows={4}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={show}
                aria-describedby="resolution-help resolution-error"
              />
              <p id="resolution-help" className={styles.help}>
                La cause, puis ce qui a été fait. Sans nom ni coordonnées : cette solution aidera à traiter d'autres tickets.
              </p>
              <FieldError id="resolution-error" errors={field.state.meta.errors} show={show} />
            </>
          );
        }}
      </form.Field>
      {close.isError && <ErrorPanel error={close.error} />}
      <button type="submit" disabled={close.isPending}>
        {close.isPending ? "Clôture…" : "Clore le ticket"}
      </button>
    </form>
  );
}