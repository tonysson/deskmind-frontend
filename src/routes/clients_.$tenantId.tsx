import { createFileRoute } from "@tanstack/react-router";
import { useMe } from "../features/me/use-me";
import { MembersPanel } from "../features/members/MembersPanel";
import styles from "../styles/shell.module.scss";

// 8.5g : /clients/factura, les personnes d'un client. « clients_ » : la page REMPLACE /clients à l'écran.
export const Route = createFileRoute("/clients_/$tenantId")({
  component: ClientRoute,
});

function ClientRoute() {
  const { tenantId } = Route.useParams();
  const { data: me } = useMe();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      {/* key : en changeant de client, le formulaire repart de zéro. */}
      {me?.permissions.viewTenants ? (
        <MembersPanel key={tenantId} tenantId={tenantId} />
      ) : (
        <p className={styles.placeholder}>Réservé à l'équipe DeskMind.</p>
      )}
    </main>
  );
}