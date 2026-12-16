import { Link } from "@tanstack/react-router";
import { ErrorPanel } from "../../components/ErrorPanel";
import { formatDateTime } from "../../lib/format-date";
import { useTickets } from "./use-tickets";
import styles from "./TicketList.module.scss";

// Plus de props selectedId / onSelect : le ticket choisi, c'est l'URL.
export function TicketList() {
  const { data: tickets, isPending, isError, error, refetch, isFetching } = useTickets();

  if (isPending) return <p className={styles.info}>Chargement des tickets…</p>;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  return (
    <div>
      <div className={styles.header}>
        <h2>
          Tickets <span className={styles.count}>{tickets.length}</span>
        </h2>
        {/* Un bouton « texte » : action secondaire, elle ne doit pas attirer l'œil. */}
        <button className={styles.refresh} onClick={() => refetch()} disabled={isFetching}>
          <span aria-hidden="true" className={isFetching ? styles.spinning : undefined}>
            ↻
          </span>{" "}
          Rafraîchir
        </button>
      </div>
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
              <span className={styles.subject}>{ticket.subject}</span>
              <span className={styles.meta}>
                #{ticket.id}&nbsp;&nbsp;{formatDateTime(ticket.createdAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
