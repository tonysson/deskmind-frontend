import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { Inbox, Plus, RotateCw } from "lucide-react";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { formatDate, formatTime } from "../../lib/format-date";
import { PageNumbers } from "./PageNumbers";
import { TICKET_FILTERS, type TicketFilter } from "./ticket-search";
import type { Ticket } from "./types";
import { TICKETS_PAGE_SIZE, ticketsQuery } from "./use-tickets";
import styles from "./TicketList.module.scss";

const FILTER_LABEL: Record<TicketFilter, string> = { open: "Ouverts", closed: "Clos", all: "Tous" };
const EMPTY: Record<TicketFilter, string> = {
  open: "Aucun ticket ouvert, tout est traité.",
  closed: "Aucun ticket clos pour l'instant.",
  all: "Aucun ticket pour l'instant.",
};

// Le ticket choisi, l'onglet et la page : tout est dans l'URL.
export function TicketList() {
  const search = useSearch({ from: "/tickets" });
  const filter = search.status ?? "open";
  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useQuery(ticketsQuery(search));

  if (isPending) return <Skeleton label="Chargement des tickets…" rows={9} />;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  const { items, page, pageCount, counts } = data;
  const first = (page - 1) * TICKETS_PAGE_SIZE + 1;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2>
          Tickets <span className={styles.total}>{counts.all}</span>
        </h2>
        {/* Un bouton « texte » : action secondaire, elle ne doit pas attirer l'œil. */}
        <button type="button" className={styles.refresh} onClick={() => refetch()} disabled={isFetching}>
          <RotateCw size={15} aria-hidden="true" /> Rafraîchir
        </button>
      </div>
      <Link to="/tickets/new" search={search} className={`button-primary ${styles.new}`}>
        <Plus size={17} aria-hidden="true" /> Nouveau ticket
      </Link>

      {/* Changer d'onglet revient à la page 1. Le ticket ouvert à côté reste ouvert (to="."). */}
      <nav className={styles.filters} aria-label="Filtrer les tickets">
        {TICKET_FILTERS.map((f) => (
          <Link
            key={f}
            to="."
            search={(prev) => ({ ...prev, status: f === "open" ? undefined : f, page: undefined })}
            resetScroll={false}
            className={f === filter ? `${styles.filter} ${styles.selected}` : styles.filter}
            activeProps={{}}
            aria-current={f === filter ? "page" : undefined}
          >
            {FILTER_LABEL[f]} <span className={styles.count}>{counts[f]}</span>
          </Link>
        ))}
      </nav>

      <div className={styles.box}>
        {items.length === 0 ? (
          <div className={styles.empty}>
            <Inbox size={32} aria-hidden="true" />
            <p>{EMPTY[filter]}</p>
          </div>
        ) : (
          <>
            {/* key : une autre page est une autre liste. Elle s'affiche depuis le haut, avec son animation. */}
            <div key={`${filter}-${page}`} className={isPlaceholderData ? `${styles.scroll} ${styles.stale}` : styles.scroll}>
              <TicketsByDay tickets={items} showClosed={filter === "all"} />
            </div>
            <PageNumbers page={page} pageCount={pageCount} label={`${first}–${first + items.length - 1} sur ${counts[filter]}`} />
          </>
        )}
      </div>
    </div>
  );
}

function TicketsByDay({ tickets, showClosed }: { tickets: Ticket[]; showClosed: boolean }) {
  const search = useSearch({ from: "/tickets" });
  // Le dernier ticket ouvert. Il ne sert qu'à l'animation : c'est SON titre qui glisse vers la page, et qui en revient.
  const { ticketId } = useParams({ strict: false });
  const [lastOpened, setLastOpened] = useState(ticketId);

  return groupByDay(tickets).map(([day, sameDay]) => (
    <section key={day} className={styles.day}>
      <h3>{day}</h3>
      <ul>
        {sameDay.map((ticket) => (
          <li key={ticket.id}>
            {/* Un vrai lien : clic molette = nouvel onglet, et la page se prépare au survol. */}
            <Link
              to="/tickets/$ticketId"
              params={{ ticketId: ticket.id }}
              search={search} // la liste garde son onglet et sa page
              state={{ fromTicketList: true }} // lu par BackToTickets
              onClick={() => setLastOpened(ticket.id)}
              className={ticket.id === lastOpened ? `${styles.item} ${styles.lastOpened}` : styles.item}
              activeOptions={{ includeSearch: false }} // le même ticket, quelle que soit la page de la liste
              activeProps={{ className: styles.opened }}
              data-status={ticket.status}
            >
              <span className={styles.title}>{ticket.subject}</span>
              <span className={styles.meta}>
                #{ticket.id} · {formatTime(ticket.createdAt)}
                {/* Le mot, pas seulement la couleur du point. Inutile dans l'onglet « Clos » : ils le sont tous. */}
                {showClosed && ticket.status === "closed" && <span className={styles.closed}>Clos</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ));
}

// Les tickets arrivent déjà triés : on ouvre un nouveau groupe quand le jour change.
function groupByDay(tickets: Ticket[]): [day: string, tickets: Ticket[]][] {
  const groups: [string, Ticket[]][] = [];
  for (const ticket of tickets) {
    const day = formatDate(ticket.createdAt);
    const last = groups.at(-1);
    if (last?.[0] === day) last[1].push(ticket);
    else groups.push([day, [ticket]]);
  }
  return groups;
}