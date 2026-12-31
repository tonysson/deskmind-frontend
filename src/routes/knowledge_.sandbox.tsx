import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { SearchSandbox } from "../features/knowledge/SearchSandbox";
import { sandboxSearchSchema } from "../features/knowledge/search-sandbox";
import { useMe } from "../features/me/use-me";
import styles from "../styles/shell.module.scss";
import k from "../features/knowledge/SearchSandbox.module.scss";

// 5.4c-2 : /knowledge/sandbox. Une route STATIQUE : elle passe avant /knowledge/$documentId
// (TanStack Router préfère toujours un segment écrit en dur à un paramètre).
export const Route = createFileRoute("/knowledge_/sandbox")({
  // ?q=…&scope=public validés par zod : une valeur abîmée retombe sur un défaut au lieu de casser la page.
  validateSearch: sandboxSearchSchema,
  search: { middlewares: [stripSearchParams({ q: "", scope: "all" })] }, // /knowledge/sandbox tout court par défaut
  component: SandboxRoute,
});

function SandboxRoute() {
  const { data: me } = useMe();
  const search = Route.useSearch();
  return (
    <main className={`${styles.content} ${styles.full} ${k.page}`}>
      {/* Cacher le lien ne protège rien : l'API renverrait 403. On le dit clairement. */}
      {me?.permissions.manageKnowledge ? <SearchSandbox search={search} /> : <p className={k.muted}>Réservé aux admins de la base de connaissances.</p>}
    </main>
  );
}