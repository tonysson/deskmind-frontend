import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { BackToTickets } from "../features/tickets/BackToTickets";
import { TicketList } from "../features/tickets/TicketList";
import { ticketSearchSchema } from "../features/tickets/ticket-search";
import { ticketsQuery } from "../features/tickets/use-tickets";
import styles from "../styles/shell.module.scss";

// La route PARENTE de /tickets et /tickets/$ticketId : la liste reste montée, seul le contenu change.
export const Route = createFileRoute("/tickets")({
  // ?status= et ?page= : valables aussi pour les pages enfants (/tickets/T-1003, /tickets/new).
  validateSearch: ticketSearchSchema,
  loaderDeps: ({ search: { status, page } }) => ({ status, page }),
  // Démarre le chargement de la liste dès que la navigation commence (ou dès le survol du lien).
  // Pas de await : la liste a son propre « Chargement… », inutile de bloquer toute la page pour elle.
  loader: ({ context: { queryClient }, deps }) => {
    void queryClient.prefetchQuery(ticketsQuery(deps));
  },
  component: TicketsLayout,
});

// Bureau : la liste et le contenu, côte à côte. Téléphone et tablette : /tickets montre la liste,
// /tickets/T-1003 ou /tickets/new montre le contenu en plein écran. C'est l'URL qui décide, il n'y a pas d'état.
function TicketsLayout() {
  // La page AFFICHÉE, pas l'adresse : l'adresse change dès le clic, un peu avant que le ticket soit prêt.
  const onList = useChildMatches({ select: (matches) => matches[0]?.routeId === "/tickets/" });

  return (
    <div className={styles.view}>
      <aside className={onList ? styles.sidebar : `${styles.sidebar} ${styles.paneHidden}`}>
        <TicketList />
      </aside>
      <main className={onList ? `${styles.content} ${styles.paneHidden}` : styles.content}>
        {!onList && <BackToTickets />}
        <Outlet />
      </main>
    </div>
  );
}