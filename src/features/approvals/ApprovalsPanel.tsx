import { Link } from "@tanstack/react-router";
import { ErrorPanel } from "../../components/ErrorPanel";
import { ApprovalCard } from "./ApprovalCard";
import { STATUS_LABEL } from "./format";
import { APPROVAL_STATUSES, type ApprovalStatus } from "./types";
import { useApprovals } from "./use-approvals";
import styles from "./Approvals.module.scss";

// La file de validation : ce que voit un team lead (ou le head of support) en arrivant le matin.
// Le filtre vient de l'URL (prop status) : F5, Précédent et un lien partagé gardent le filtre.
export function ApprovalsPanel({ status }: { status: ApprovalStatus }) {
  const { data, isPending, isError, error, refetch } = useApprovals({ status });

  return (
    <section>
      <div className={styles.toolbar}>
        <h1>Validations</h1>
        <div className={styles.filters}>
          {/* Des LIENS, plus des boutons : changer de filtre = changer d'URL. Le routeur pose aria-current. */}
          {APPROVAL_STATUSES.map((s) => (
            <Link
              key={s}
              to="/approvals"
              search={{ status: s }}
              className={styles.filter}
              activeProps={{ className: `${styles.filter} ${styles.selected}` }}
              activeOptions={{ includeSearch: true }} // actif seulement si ?status= correspond aussi
            >
              {STATUS_LABEL[s]}
            </Link>
          ))}
        </div>
      </div>

      {isPending ? (
        <p className={styles.muted}>Chargement…</p>
      ) : isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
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