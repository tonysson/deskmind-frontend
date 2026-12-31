import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ErrorPanel } from "../components/ErrorPanel";
import { NotFound } from "../components/NotFound";
import { Skeleton } from "../components/Skeleton";
import { AgentAnswerCard } from "../features/agent/AgentAnswerCard";
import { AgentTrace } from "../features/agent/AgentTrace";
import { TicketApprovals } from "../features/approvals/TicketApprovals";
import { TicketAttachments } from "../features/attachments/TicketAttachments";
import { TicketSummary } from "../features/summary/TicketSummary";
import { TicketResolution } from "../features/tickets/TicketResolution";
import { ticketQuery } from "../features/tickets/use-tickets";
import { ApiError } from "../lib/api";
import { formatDateTime } from "../lib/format-date";
import page from "../styles/ticket-page.module.scss";

export const Route = createFileRoute("/tickets/$ticketId")({
  // Le LOADER s'exécute AVANT l'affichage : la page ne s'affiche qu'avec son ticket.
  // ensureQueryData : prend le ticket dans le cache s'il y est, sinon l'appelle (et le range dans le cache).
  loader: async ({ context: { queryClient }, params: { ticketId } }) => {
    try {
      await queryClient.ensureQueryData({ ...ticketQuery(ticketId), revalidateIfStale: true });
    } catch (error) {
      // Un 404 n'est pas une panne : c'est « ce ticket n'existe pas ». On le dit au routeur.
      if (error instanceof ApiError && error.status === 404) throw notFound();
      throw error; // le reste (réseau, 500…) part dans errorComponent
    }
  },
  pendingMs: 300, // le ticket met plus de 0,3 s à arriver : on montre les silhouettes (par défaut, le routeur attend 1 s)
  pendingComponent: () => <Skeleton label="Chargement du ticket…" rows={8} />,
  notFoundComponent: TicketNotFound,
  errorComponent: TicketError,
  component: TicketPage,
});

function TicketPage() {
  const { ticketId } = Route.useParams();
  // useSuspenseQuery : le loader a garanti la donnée, donc `ticket` n'est jamais undefined. Plus de isPending ici.
  const { data: ticket } = useSuspenseQuery(ticketQuery(ticketId));

  const closed = ticket.status === "closed"; // 9.1c : plus rien à demander à l'assistant

  return (
    <article className={page.ticket}>
      <header>
        {/* Les métadonnées en mono : id, date de réception, client. */}
        <p className={page.meta}>
          <span className={page.id}>#{ticket.id}</span>
          <span>Reçu le {formatDateTime(ticket.createdAt)}</span>
          {ticket.customerId ? (
            <span>Client {ticket.customerId}</span>
          ) : (
            <span className={page.warning}>Aucun client associé</span>
          )}
          {ticket.requesterEmail && <span className={page.email}>{ticket.requesterEmail}</span>}
        </p>
        <h1 className={page.title}>{ticket.subject}</h1>
        {/* Le message du client, présenté comme une bulle de messagerie. */}
        <div className={page.message}>
          <span className={page.avatar} aria-hidden="true">
            {ticket.customerId ? "C" : "?"}
          </span>
          <p className={page.bubble}>{ticket.body}</p>
        </div>
        <TicketAttachments key={`images-${ticket.id}`} ticketId={ticket.id} closed={closed} />
      </header>

      {/* Bureau : la réponse au centre (ce qu'on envoie), le contexte à droite (résumé, trace).
          Téléphone : une colonne, et le contexte remonte juste sous la réponse (voir .main dans le CSS). */}
      <div className={page.columns}>
        <div className={page.main}>
          {!closed && <AgentAnswerCard key={`answer-${ticket.id}`} ticketId={ticket.id} />}
          <TicketApprovals ticketId={ticket.id} />
          <TicketResolution key={`resolution-${ticket.id}`} ticket={ticket} />
        </div>
        <aside className={page.aside} aria-label="Contexte du ticket">
          {/* key : un composant neuf par ticket, aucun état ne « déborde » d'un ticket à l'autre */}
          <TicketSummary key={ticket.id} ticketId={ticket.id} />
          {!closed && <AgentTrace key={`trace-${ticket.id}`} ticketId={ticket.id} />}
        </aside>
      </div>
    </article>
  );
}

function TicketNotFound() {
  const { ticketId } = Route.useParams();
  return (
    <NotFound
      asked={`Ticket #${ticketId}`}
      title="Je ne trouve pas ce ticket."
      actions={<Link to="/tickets">Retour aux tickets</Link>}
    >
      Il n'existe pas, ou il appartient à un autre espace client. Choisis un ticket dans la liste pour continuer.
    </NotFound>
  );
}

// Une panne (backend arrêté, 500…) : on l'affiche DANS la zone du ticket, la liste et le shell restent utilisables.
function TicketError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div>
      <h1>Impossible d'afficher ce ticket</h1>
      {/* invalidate() relance les loaders de la page : c'est le « Réessayer » du routeur */}
      <ErrorPanel error={error} onRetry={() => router.invalidate()} />
    </div>
  );
}