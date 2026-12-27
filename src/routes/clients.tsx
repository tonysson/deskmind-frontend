import { createFileRoute } from "@tanstack/react-router";
import { useMe } from "../features/me/use-me";
import { TenantsPanel } from "../features/usage/TenantsPanel";
import styles from "../styles/shell.module.scss";

// 8.3b : /clients, la vue de l'équipe DeskMind sur tous les clients.
export const Route = createFileRoute("/clients")({
  component: ClientsRoute,
});

function ClientsRoute() {
  const { data: me } = useMe();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      {me?.permissions.viewTenants ? <TenantsPanel /> : <p className={styles.placeholder}>Réservé à l'équipe DeskMind.</p>}
    </main>
  );
}