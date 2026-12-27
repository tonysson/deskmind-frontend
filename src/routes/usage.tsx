import { createFileRoute } from "@tanstack/react-router";
import { useMe } from "../features/me/use-me";
import { UsagePanel } from "../features/usage/UsagePanel";
import styles from "../styles/shell.module.scss";

// 7.6 : /usage, la consommation de l'IA de MON entreprise.
export const Route = createFileRoute("/usage")({
  component: UsageRoute,
});

function UsageRoute() {
  const { data: me } = useMe();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      {/* Cacher l'onglet ne protège rien : l'API renverrait 403. On le dit clairement. */}
      {me?.permissions.viewAiUsage ? <UsagePanel tenantName={me.tenantName} /> : <p className={styles.placeholder}>Réservé aux admins.</p>}
    </main>
  );
}