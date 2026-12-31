import { useForm, useStore } from "@tanstack/react-form";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { FieldError } from "../../components/FieldError";
import { PersonEmail } from "../../components/PersonEmail";
import { decisionSchema, type DecisionAction, type DecisionInput } from "./decision-schema";
import { formatCents, LEVEL_LABEL, STATUS_LABEL } from "./format";
import type { Approval } from "./types";
import { useDecideApproval } from "./use-approvals";
import styles from "./Approvals.module.scss";

const dateTime = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

const emptyDecision: DecisionInput = { action: "approve", note: "" };

// Le formulaire de décision : une note, deux boutons. La règle de la note dépend du bouton (voir decision-schema.ts).
function DecisionForm({ approvalId, onDecided }: { approvalId: string; onDecided: (action: DecisionAction) => void | Promise<void> }) {
  const decide = useDecideApproval(onDecided);
  const form = useForm({
    defaultValues: emptyDecision,
    validators: { onChange: decisionSchema },
    onSubmit: async ({ value, formApi }) => {
      const { action, note } = decisionSchema.parse(value); // sortie nettoyée (trim)
      try {
        await decide.mutateAsync({ id: approvalId, action, note: note || undefined });
        formApi.reset();
      } catch {
        // L'erreur est déjà affichée par <ErrorPanel> (decide.error) : rien à faire ici.
      }
    },
  });

  // Une erreur ne s'affiche qu'après un premier clic : on ne gronde pas avant que l'utilisateur ait agi.
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0);

  // Le bouton cliqué choisit la règle : on range l'action DANS les valeurs, puis on valide le tout.
  function submit(action: DecisionAction) {
    form.setFieldValue("action", action);
    void form.handleSubmit();
  }

  return (
    <form
      className={styles.actions}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit("approve");
      }}
    >
      <form.Field name="note">
        {(field) => {
          const id = `note-${approvalId}`;
          const show = submitted && !field.state.meta.isValid;
          return (
            <>
              <label htmlFor={id} className="visually-hidden">
                Note de décision
              </label>
              <textarea
                id={id}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={show}
                aria-describedby={`${id}-error`}
                placeholder="Note (obligatoire pour refuser)"
                rows={2}
              />
              <FieldError id={`${id}-error`} errors={field.state.meta.errors} show={show} />
            </>
          );
        }}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <div className={styles.buttons}>
            <button type="submit" className={styles.approve} disabled={isSubmitting}>
              Approuver
            </button>
            <button type="button" disabled={isSubmitting} onClick={() => submit("reject")}>
              Refuser
            </button>
          </div>
        )}
      </form.Subscribe>
      {/* Pas de « Réessayer » : une décision ne se rejoue pas automatiquement (409, 403…). */}
      {decide.isError && <ErrorPanel error={decide.error} />}
    </form>
  );
}

interface ApprovalCardProps {
  approval: Approval;
  leavesOnDecision?: boolean; // dans la file « En attente », une demande tranchée sort de la liste ; ailleurs, elle reste
}

const LEAVE_MS = 900; // la durée de .leaving dans Approvals.module.scss : la décision se lit, puis la carte sort

export function ApprovalCard({ approval, leavesOnDecision = false }: ApprovalCardProps) {
  // La décision qu'on vient de prendre : la carte change tout de suite de couleur, sans attendre la relecture de la liste.
  const [decided, setDecided] = useState<DecisionAction | null>(null);
  const status = decided === "approve" ? "approved" : decided === "reject" ? "rejected" : approval.status;

  function onDecided(action: DecisionAction): void | Promise<void> {
    setDecided(action);
    if (leavesOnDecision) return new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
  }

  return (
    <article className={`${styles.card} ${styles[status]} ${decided ? styles.decided : ""} ${decided && leavesOnDecision ? styles.leaving : ""}`}>
      <header className={styles.cardHeader}>
        <strong className={styles.amount}>{formatCents(approval.amountTtcCents)} TTC</strong>
        <span className={styles.badge}>{STATUS_LABEL[status]}</span>
      </header>

      <p>
        Remboursement de <b>{approval.invoiceId}</b>
      </p>
      {/* Les identifiants en mono, comme partout ailleurs (4.10). */}
      <p className={styles.ids}>
        client {approval.customerId} · ticket {approval.ticketId}
      </p>
      <p className={styles.muted}>
        {formatCents(approval.amountHtCents)} HT + {formatCents(approval.vatCents)} TVA · {approval.rule} : {approval.explanation}
      </p>
      <p className={styles.muted}>
        Demandé par <PersonEmail email={approval.requestedByEmail} /> le {dateTime.format(new Date(approval.requestedAt))} · à valider par :{" "}
        <b>{LEVEL_LABEL[approval.requiredLevel]}</b>
      </p>

      {approval.status !== "pending" && (
        <p className={styles.decision}>
          {STATUS_LABEL[approval.status]} par <PersonEmail email={approval.decidedByEmail} />
          {approval.decidedAt && ` le ${dateTime.format(new Date(approval.decidedAt))}`}
          {approval.decisionNote && ` : « ${approval.decisionNote} »`}
        </p>
      )}

      {/* canDecide vient du serveur. Le cacher ne protège rien : l'API revérifie le rôle à chaque clic. */}
      {approval.status === "pending" && !approval.canDecide && (
        <p className={styles.muted}>En attente d'un autre valideur (niveau requis : {LEVEL_LABEL[approval.requiredLevel]}).</p>
      )}
      {approval.canDecide && <DecisionForm approvalId={approval.id} onDecided={onDecided} />}
    </article>
  );
}