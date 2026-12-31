import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { NotFound } from "../components/NotFound";
import { Skeleton } from "../components/Skeleton";
import { ChunkExplorer } from "../features/knowledge/ChunkExplorer";
import { documentQuery } from "../features/knowledge/use-document-chunks";
import { ApiError } from "../lib/api";
import styles from "../styles/shell.module.scss";
import k from "../features/knowledge/ChunkExplorer.module.scss";

// 5.4b : /knowledge/factura%2Fpdf%2Fgrille-tarifaire-2026 → l'explorateur de chunks d'un document.
// « knowledge_ » (avec le tiret bas) : la page n'est PAS imbriquée dans /knowledge (qui n'a pas d'<Outlet />),
// elle la REMPLACE à l'écran, comme /tickets/$ticketId le fait pour un ticket.
export const Route = createFileRoute("/knowledge_/$documentId")({
  loader: async ({ context: { queryClient }, params: { documentId } }) => {
    try {
      await queryClient.ensureQueryData(documentQuery(documentId));
    } catch (error) {
      // 404 (inexistant, autre tenant) : « ce document n'existe pas ». 403 (pas admin) : l'écran le dit aussi.
      if (error instanceof ApiError && (error.status === 404 || error.status === 403)) throw notFound();
      throw error;
    }
  },
  pendingComponent: () => (
    <main className={`${styles.content} ${styles.full} ${k.page}`}>
      <Skeleton label="Chargement du document…" rows={10} />
    </main>
  ),
  notFoundComponent: DocumentNotFound,
  component: DocumentPage,
});

function DocumentPage() {
  const { documentId } = Route.useParams();
  const { data: doc } = useSuspenseQuery(documentQuery(documentId));
  return (
    <main className={`${styles.content} ${styles.full} ${k.page}`}>
      <ChunkExplorer doc={doc} />
    </main>
  );
}

function DocumentNotFound() {
  const { documentId } = Route.useParams();
  return (
    <main className={`${styles.content} ${styles.full}`}>
      <NotFound
        asked={documentId}
        title="Je ne trouve pas ce document."
        actions={
          <>
            <Link to="/knowledge">Retour à la base de connaissances</Link>
            <Link to="/ask">Poser une question</Link>
          </>
        }
      >
        Il a peut-être été supprimé, ou il est réservé aux admins.
      </NotFound>
    </main>
  );
}