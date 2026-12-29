import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { formatDateTime } from "../../lib/format-date";
import { useTickets } from "./use-tickets";
import styles from "./TicketList.module.scss";

// Plus de props selectedId / onSelect : le ticket choisi, c'est l'URL.
export function TicketList() {
  const { data, isPending, isError, error, refetch, isFetching, hasNextPage, fetchNextPage, isFetchingNextPage } = useTickets();

  if (isPending) return <p className={styles.info}>Chargement des tickets…</p>;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  // 5.2d-3 : les pages chargées, mises bout à bout. Le total vient du serveur (pas tickets.length).
  const tickets = data.pages.flatMap((page) => page.items);
  const total = data.pages[0]?.total ?? 0;

  return (
    <div>
      <div className={styles.header}>
        <h2>
          Tickets <span className={styles.count}>{total}</span>
        </h2>
        {/* Un bouton « texte » : action secondaire, elle ne doit pas attirer l'œil. */}
        <button className={styles.refresh} onClick={() => refetch()} disabled={isFetching}>
          <span aria-hidden="true" className={isFetching ? styles.spinning : undefined}>
            ↻
          </span>{" "}
          Rafraîchir
        </button>
      </div>
      {/* 9.1b */}
      <Link to="/tickets/new" className={styles.new}>
        <Plus size={16} aria-hidden="true" /> Nouveau ticket
      </Link>
      <ul className={styles.list}>
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            {/* Un vrai lien : clic molette = nouvel onglet, et la page se prépare au survol. */}
            <Link
              to="/tickets/$ticketId"
              params={{ ticketId: ticket.id }}
              className={styles.item}
              activeProps={{ className: styles.selected }}
            >
              <span className={styles.subject}>
                {ticket.subject}
                {ticket.status === "closed" && <span className={styles.closed}>Clos</span>}
              </span>
              <span className={styles.meta}>
                #{ticket.id}&nbsp;&nbsp;{formatDateTime(ticket.createdAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Le bouton n'existe que s'il reste des tickets à charger. */}
      {hasNextPage && (
        <button className={styles.loadMore} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : `Charger plus (${tickets.length} sur ${total})`}
        </button>
      )}
    </div>
  );
}