import { createFileRoute, Outlet } from "@tanstack/react-router";
import { TicketList } from "../features/tickets/TicketList";
import { ticketsQuery } from "../features/tickets/use-tickets";
import styles from "../styles/shell.module.scss";

// La route PARENTE de /tickets et /tickets/$ticketId : la liste reste affichée, seul le contenu change.
export const Route = createFileRoute("/tickets")({
  // Démarre le chargement de la liste dès que la navigation commence (ou dès le survol du lien).
  // Pas de await : la liste a son propre « Chargement… », inutile de bloquer toute la page pour elle.
  loader: ({ context: { queryClient } }) => {
       void queryClient.prefetchInfiniteQuery(ticketsQuery()); // 5.2d-3 : liste paginée → prefetchInfiniteQuery
  },
  component: TicketsLayout,
});

function TicketsLayout() {
  return (
    <div className={styles.view}>
      <aside className={styles.sidebar}>
        <TicketList />
      </aside>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}