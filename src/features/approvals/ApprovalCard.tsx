import { useState } from "react";
import { formatCents, LEVEL_LABEL, STATUS_LABEL } from "./format";
import type { Approval } from "./types";
import { useDecideApproval } from "./use-approvals";
import styles from "./Approvals.module.scss";

const dateTime = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

export function ApprovalCard({ approval }: { approval: Approval }) {
  const [note, setNote] = useState("");
  const decide = useDecideApproval();
  const noteOk = note.trim().length >= 3;

  return (
    <article className={`${styles.card} ${styles[approval.status]}`}>
      <header className={styles.cardHeader}>
        <strong className={styles.amount}>{formatCents(approval.amountTtcCents)} TTC</strong>
        <span className={styles.badge}>{STATUS_LABEL[approval.status]}</span>
      </header>

      <p>
        Remboursement de <b>{approval.invoiceId}</b> · client {approval.customerId} · ticket {approval.ticketId}
      </p>
      <p className={styles.muted}>
        {formatCents(approval.amountHtCents)} HT + {formatCents(approval.vatCents)} TVA · {approval.rule} : {approval.explanation}
      </p>
      <p className={styles.muted}>
        Demandé par {approval.requestedBy} le {dateTime.format(new Date(approval.requestedAt))} · à valider par :{" "}
        <b>{LEVEL_LABEL[approval.requiredLevel]}</b>
      </p>

      {approval.status !== "pending" && (
        <p className={styles.decision}>
          {STATUS_LABEL[approval.status]} par {approval.decidedBy}
          {approval.decidedAt && ` le ${dateTime.format(new Date(approval.decidedAt))}`}
          {approval.decisionNote && ` : « ${approval.decisionNote} »`}
        </p>
      )}

      {/* canDecide vient du serveur. Le cacher ne protège rien : l'API revérifie le rôle à chaque clic. */}
      {approval.status === "pending" && !approval.canDecide && (
  <p className={styles.muted}>
    En attente d'un autre valideur (niveau requis : {LEVEL_LABEL[approval.requiredLevel]}).
  </p>
)}
      {approval.canDecide && (
        <div className={styles.actions}>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (obligatoire pour refuser)"
            maxLength={500}
            rows={2}
          />
          <div className={styles.buttons}>
            <button
              className={styles.approve}
              disabled={decide.isPending}
              onClick={() => decide.mutate({ id: approval.id, action: "approve", note: note.trim() || undefined })}
            >
              Approuver
            </button>
            <button
              disabled={decide.isPending || !noteOk}
              title={noteOk ? undefined : "Indique le motif du refus"}
              onClick={() => decide.mutate({ id: approval.id, action: "reject", note: note.trim() })}
            >
              Refuser
            </button>
          </div>
        </div>
      )}
      {decide.isError && <p className={styles.error}>{decide.error.message}</p>}
    </article>
  );
}