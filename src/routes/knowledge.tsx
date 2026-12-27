import { createFileRoute, Link, stripSearchParams } from "@tanstack/react-router";
import { FlaskConical, Plus, ThumbsDown } from "lucide-react";
import { DocumentDropZone } from "../features/knowledge/DocumentDropZone";
import { DocumentList } from "../features/knowledge/DocumentList";
import { knowledgeSearchSchema } from "../features/knowledge/knowledge-search";
import { useDocumentUpload } from "../features/knowledge/use-document-upload";
import { documentsQuery } from "../features/knowledge/use-documents";
import { meQuery, useMe } from "../features/me/use-me";
import styles from "../styles/shell.module.scss";
import k from "../features/knowledge/Knowledge.module.scss";

export const Route = createFileRoute("/knowledge")({
  // ?filter=&q=&after=|before= validés par zod (Standard Schema), comme /approvals?status=.
  validateSearch: knowledgeSearchSchema,
  // Les valeurs par défaut n'encombrent pas l'URL : /knowledge plutôt que /knowledge?filter=all&q=
  search: { middlewares: [stripSearchParams({ filter: "all", q: "" })] },
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps }) => {
    // On attend /me (déjà en cache : le shell l'a demandé) pour ne pas appeler la liste si on n'est pas admin.
    const me = await queryClient.ensureQueryData(meQuery);
    if (me.permissions.manageKnowledge) void queryClient.prefetchQuery(documentsQuery(deps));
  },
  component: KnowledgeRoute,
});

function KnowledgeRoute() {
  const { data: me } = useMe();
  const search = Route.useSearch();
  return (
    <main className={`${styles.content} ${styles.full} ${k.page}`}>
      {/* Cacher l'onglet ne protège rien : si on tape l'URL, on le dit clairement (et l'API renverrait 403). */}
      {me?.permissions.manageKnowledge ? (
        <KnowledgeAdmin tenantName={me.tenantName} search={search} />
      ) : (
        <>
          <PageTitle />
          <p className={k.muted}>Réservé aux admins de la base de connaissances.</p>
        </>
      )}
    </main>
  );
}

function PageTitle({ tenantName }: { tenantName?: string }) {
  return (
    <div>
      {tenantName && <p className={k.eyebrow}>{tenantName}</p>}
      <h1>Base de connaissances</h1>
      <p className={k.muted}>Les documents de ton entreprise, leur indexation et leur relecture.</p>
    </div>
  );
}

// L'écran admin : un seul useDocumentUpload, partagé par le bouton de l'en-tête et la zone de dépôt.
function KnowledgeAdmin({ tenantName, search }: { tenantName: string; search: ReturnType<typeof Route.useSearch> }) {
  const upload = useDocumentUpload();
  return (
    <>
      <div className={k.toolbar}>
        <PageTitle tenantName={tenantName} />
        <div className={k.toolbarActions}>
          {/* 5.9d-4 : les réponses signalées. C'est ici qu'on corrige les documents, donc ici qu'on lit ce qui ne va pas. */}
          <Link to="/knowledge/feedback" className={k.sandboxLink}>
            <ThumbsDown size={18} aria-hidden="true" /> Réponses signalées
          </Link>
          {/* 5.4c-2 : tester la recherche sur les documents publiés. */}
          <Link to="/knowledge/sandbox" className={k.sandboxLink}>
            <FlaskConical size={18} aria-hidden="true" /> Bac à sable
          </Link>
          <button type="button" className={k.importButton} onClick={upload.open}>
            <Plus size={18} aria-hidden="true" /> Importer des fichiers
          </button>
        </div>
      </div>
      <DocumentDropZone upload={upload} />
      <DocumentList search={search} />
    </>
  );
}