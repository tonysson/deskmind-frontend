import { ApprovalCard } from "./ApprovalCard";
import { useApprovals } from "./use-approvals";
import styles from "./Approvals.module.scss";

// Dans la vue d'un ticket : les demandes créées pour CE ticket (par l'assistant), et leur statut.
// L'agent sait ainsi s'il peut confirmer au client, ou s'il doit attendre.
export function TicketApprovals({ ticketId }: { ticketId: string }) {
  const { data } = useApprovals({ ticketId });
  if (!data || data.length === 0) return null; // rien à montrer : pas de bloc vide

  return (
    <section className={styles.ticketSection}>
      <h2>Demandes de validation</h2>
      <div className={styles.list}>
        {data.map((approval) => (
          <ApprovalCard key={approval.id} approval={approval} />
        ))}
      </div>
    </section>
  );
}