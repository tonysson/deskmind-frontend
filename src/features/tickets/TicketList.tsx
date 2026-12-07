import type { Ticket } from "./types";
import { useTickets } from "./use-tickets";
import styles from "./TicketList.module.scss";

interface Props {
  selectedId: string | null;
  onSelect: (ticket: Ticket) => void;
}

export function TicketList({ selectedId, onSelect }: Props) {
  const { data: tickets, isPending, isError, error, refetch, isFetching } = useTickets();

  if (isPending) return <p className={styles.info}>Chargement des tickets…</p>;
  if (isError) {
    return (
      <div className={styles.error}>
        <p>Impossible de charger les tickets : {error.message}</p>
        <button onClick={() => refetch()}>Réessayer</button>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.header}>
        <h2>Tickets ({tickets.length})</h2>
        <button onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? "…" : "Rafraîchir"}
        </button>
      </div>
      <ul className={styles.list}>
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <button
              className={`${styles.item} ${ticket.id === selectedId ? styles.selected : ""}`}
              onClick={() => onSelect(ticket)}
            >
              <span className={styles.subject}>{ticket.subject}</span>
              <span className={styles.meta}>
                #{ticket.id} · {new Date(ticket.createdAt).toLocaleString("fr-FR")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}