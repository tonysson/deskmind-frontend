import { createFileRoute } from "@tanstack/react-router";
import { FlaggedAnswers } from "../features/feedback/FlaggedAnswers";
import { useMe } from "../features/me/use-me";
import styles from "../styles/shell.module.scss";

// 5.9d-4 : /knowledge/feedback. Une route STATIQUE, comme /knowledge/sandbox : elle passe avant /knowledge/$documentId.
export const Route = createFileRoute("/knowledge_/feedback")({
  component: FeedbackRoute,
});

function FeedbackRoute() {
  const { data: me } = useMe();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      {/* Cacher le lien ne protège rien : l'API renverrait 403. On le dit clairement. */}
      {me?.permissions.manageKnowledge ? <FlaggedAnswers /> : <p className={styles.placeholder}>Réservé aux admins de la base de connaissances.</p>}
    </main>
  );
}