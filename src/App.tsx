import { useState } from "react";
import { AgentPanel } from "./features/agent/AgentPanel";
import { ApprovalsPanel } from "./features/approvals/ApprovalsPanel";
import { TicketApprovals } from "./features/approvals/TicketApprovals";
import { useApprovals } from "./features/approvals/use-approvals";
import { AskPanel } from "./features/ask/AskPanel";
import { TicketSummary } from "./features/summary/TicketSummary";
import { TicketList } from "./features/tickets/TicketList";
import type { Ticket } from "./features/tickets/types";
import styles from "./App.module.scss";

type View = "tickets" | "ask" | "approvals";

export default function App() {
  // États d'INTERFACE : un simple useState suffit. Les DONNÉES du serveur sont dans TanStack Query.
  const [view, setView] = useState<View>("tickets");
  const [selected, setSelected] = useState<Ticket | null>(null);
  // Le compteur de l'onglet : les demandes que JE peux trancher. Même clé que la file : un seul appel réseau.
  const pending = useApprovals({ status: "pending" });
  const toDecide = pending.data?.filter((a) => a.canDecide).length ?? 0;

  return (
    <div className={styles.layout}>
      <header className={styles.topbar}>
        <span>DeskMind</span>
        <nav className={styles.tabs}>
          <button className={view === "tickets" ? styles.active : ""} onClick={() => setView("tickets")}>
            Tickets
          </button>
          <button className={view === "ask" ? styles.active : ""} onClick={() => setView("ask")}>
            Poser une question
          </button>
          <button className={view === "approvals" ? styles.active : ""} onClick={() => setView("approvals")}>
            Validations{toDecide > 0 && <span className={styles.count}>{toDecide}</span>}
          </button>
        </nav>
      </header>

      {/* Les deux vues restent MONTÉES, on cache seulement l'autre : changer d'onglet
          ne coupe pas une réponse en cours et ne perd pas l'historique. */}
      <div className={styles.view} hidden={view !== "tickets"}>
        <aside className={styles.sidebar}>
          <TicketList selectedId={selected?.id ?? null} onSelect={setSelected} />
        </aside>
        <main className={styles.content}>
          {selected ? (
            <article>
              <h1>{selected.subject}</h1>
              {selected.customerId && <p className={styles.placeholder}>Client {selected.customerId}</p>}
              <p>{selected.body}</p>
              {/* key : un composant neuf par ticket, aucun état ne « déborde » d'un ticket à l'autre */}
              <TicketSummary key={selected.id} ticketId={selected.id} />
              <AgentPanel key={`agent-${selected.id}`} ticketId={selected.id} />
              <TicketApprovals ticketId={selected.id} />
            </article>
          ) : (
            <p className={styles.placeholder}>Sélectionne un ticket à gauche.</p>
          )}
        </main>
      </div>

      <div className={styles.view} hidden={view !== "ask"}>
        <main className={`${styles.content} ${styles.full}`}>
          <AskPanel />
        </main>
      </div>

      <div className={styles.view} hidden={view !== "approvals"}>
        <main className={`${styles.content} ${styles.full}`}>
          <ApprovalsPanel />
        </main>
      </div>
    </div>
  );
}