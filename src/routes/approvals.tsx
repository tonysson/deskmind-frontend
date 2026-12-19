import { createFileRoute } from "@tanstack/react-router";
import { approvalsSearchSchema } from "../features/approvals/approvals-search";
import { ApprovalsPanel } from "../features/approvals/ApprovalsPanel";
import { approvalsQuery } from "../features/approvals/use-approvals";
import styles from "../styles/shell.module.scss";

export const Route = createFileRoute("/approvals")({
  // Le schéma zod est passé tel quel (Standard Schema, comme pour TanStack Form).
  // Résultat : Route.useSearch() renvoie { status, after?, before? } TYPÉ et VALIDE, jamais une chaîne brute.
  validateSearch: approvalsSearchSchema,
  // Le loader ne voit pas l'URL : on lui dit de quoi il dépend. Changer de filtre relance le loader.
  // 5.2d-2 : la page (after / before) en fait partie.
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) => {
    void queryClient.prefetchQuery(approvalsQuery(deps));
  },
  component: ApprovalsRoute,
});

function ApprovalsRoute() {
  const search = Route.useSearch();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      <ApprovalsPanel search={search} />
    </main>
  );
}