import { createFileRoute } from "@tanstack/react-router";
import { useMe } from "../features/me/use-me";
import { AgentQuality } from "../features/quality/AgentQuality";
import styles from "../styles/shell.module.scss";

// 9.5c : /quality, l'avis du support sur les réponses de l'agent.
export const Route = createFileRoute("/quality")({
  component: QualityRoute,
});

function QualityRoute() {
  const { data: me } = useMe();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      {/* Cacher l'onglet ne protège rien : l'API renverrait 403. On le dit clairement. */}
      {me?.permissions.viewAgentQuality ? <AgentQuality /> : <p className={styles.placeholder}>Réservé aux responsables du support.</p>}
    </main>
  );
}