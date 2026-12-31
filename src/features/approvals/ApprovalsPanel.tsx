import { Link } from "@tanstack/react-router";
import { CircleCheckBig } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Pager } from "../../components/Pager";
import { Skeleton } from "../../components/Skeleton";
import { ApprovalCard } from "./ApprovalCard";
import { STATUS_LABEL } from "./format";
import type { ApprovalsSearch } from "./approvals-search";
import { APPROVAL_STATUSES } from "./types";
import { useApprovals } from "./use-approvals";
import styles from "./Approvals.module.scss";

// La file de validation : ce que voit un team lead (ou le head of support) en arrivant le matin.
// Le filtre ET la page viennent de l'URL : F5, Précédent du navigateur et un lien partagé les gardent.
export function ApprovalsPanel({ search }: { search: ApprovalsSearch }) {
  const { status } = search;
  const { data, isPending, isError, error, refetch } = useApprovals(search);

  return (
    <section>
      <div className={styles.toolbar}>
        <h1>Validations</h1>
        <div className={styles.filters}>
          {/* Des LIENS : changer de filtre = changer d'URL, SANS curseur (on repart de la page 1 du nouveau filtre).
              L'onglet actif est calculé à la main : avec ?after=… dans l'URL, activeOptions.includeSearch ne le
              reconnaîtrait plus. */}
          {APPROVAL_STATUSES.map((s) => (
            <Link
              key={s}
              to="/approvals"
              search={{ status: s }}
              className={`${styles.filter} ${s === status ? styles.selected : ""}`}
              aria-current={s === status ? "page" : undefined}
            >
              {STATUS_LABEL[s]}
            </Link>
          ))}
        </div>
      </div>

      {isPending ? (
        <Skeleton label="Chargement des demandes…" rows={8} />
      ) : isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : data.total === 0 ? (
        <div className={styles.empty}>
          <CircleCheckBig size={32} aria-hidden="true" />
          <p>{status === "pending" ? "Rien à valider, tout est à jour." : "Aucune demande."}</p>
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {data.items.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} leavesOnDecision={status === "pending"} />
            ))}
          </div>
          <div className={styles.pagerCard}>
            <Pager
              offset={data.offset}
              count={data.items.length}
              total={data.total}
              noun={["demande", "demandes"]}
              prevCursor={data.prevCursor}
              nextCursor={data.nextCursor}
              renderLink={(direction, cursor, link) => (
                <Link to="/approvals" search={{ status, [direction]: cursor }} className={link.className}>
                  {link.children}
                </Link>
              )}
            />
          </div>
        </>
      )}
    </section>
  );
}