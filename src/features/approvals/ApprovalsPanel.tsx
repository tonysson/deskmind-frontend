import { useState } from "react";
import { ApprovalCard } from "./ApprovalCard";
import { STATUS_LABEL } from "./format";
import type { ApprovalStatus } from "./types";
import { useApprovals } from "./use-approvals";
import styles from "./Approvals.module.scss";

const STATUSES: ApprovalStatus[] = ["pending", "approved", "rejected"];

// La file de validation : ce que voit un team lead (ou le head of support) en arrivant le matin.
export function ApprovalsPanel() {
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  const { data, isPending, isError, error } = useApprovals({ status });

  return (
    <section>
      <div className={styles.toolbar}>
        <h1>Validations</h1>
        <div className={styles.filters}>
          {STATUSES.map((s) => (
            <button key={s} className={s === status ? styles.selected : ""} onClick={() => setStatus(s)}>
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {isPending ? (
        <p className={styles.muted}>Chargement…</p>
      ) : isError ? (
        <p className={styles.error}>{error.message}</p>
      ) : data.length === 0 ? (
        <p className={styles.muted}>Aucune demande.</p>
      ) : (
        <div className={styles.list}>
          {data.map((approval) => (
            <ApprovalCard key={approval.id} approval={approval} />
          ))}
        </div>
      )}
    </section>
  );
}