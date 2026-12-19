import { ApprovalCard } from "./ApprovalCard";
import { useApprovals } from "./use-approvals";
import styles from "./Approvals.module.scss";

// Dans la vue d'un ticket : les demandes créées pour CE ticket (par l'assistant), et leur statut.
// L'agent sait ainsi s'il peut confirmer au client, ou s'il doit attendre. 5.2d-2 : la 1re page (les plus récentes).
export function TicketApprovals({ ticketId }: { ticketId: string }) {
  const { data } = useApprovals({ ticketId });
  if (!data || data.total === 0) return null; // rien à montrer : pas de bloc vide

  return (
    <section className={styles.ticketSection}>
      <h2>Demandes de validation</h2>
      <div className={styles.list}>
        {data.items.map((approval) => (
          <ApprovalCard key={approval.id} approval={approval} />
        ))}
      </div>
      {/* 5.2d-2 : un ticket a rarement plus de 10 demandes. Si ça arrive, on le DIT au lieu de les cacher. */}
      {data.nextCursor && (
        <p className={styles.muted}>
          Les {data.items.length} plus récentes sur {data.total}.
        </p>
      )}
    </section>
  );
}