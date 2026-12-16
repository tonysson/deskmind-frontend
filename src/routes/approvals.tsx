import { createFileRoute } from "@tanstack/react-router";
import { approvalsSearchSchema } from "../features/approvals/approvals-search";
import { ApprovalsPanel } from "../features/approvals/ApprovalsPanel";
import { approvalsQuery } from "../features/approvals/use-approvals";
import styles from "../styles/shell.module.scss";

export const Route = createFileRoute("/approvals")({
  // Le schéma zod est passé tel quel (Standard Schema, comme pour TanStack Form).
  // Résultat : Route.useSearch() renvoie { status } TYPÉ et VALIDE, jamais une chaîne brute.
  validateSearch: approvalsSearchSchema,
  // Le loader ne voit pas l'URL : on lui dit de quoi il dépend. Changer de filtre relance le loader.
  loaderDeps: ({ search }) => ({ status: search.status }),
  loader: ({ context: { queryClient }, deps }) => {
    void queryClient.prefetchQuery(approvalsQuery({ status: deps.status }));
  },
  component: ApprovalsRoute,
});

function ApprovalsRoute() {
  const { status } = Route.useSearch();
  return (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      <ApprovalsPanel status={status} />
    </main>
  );
}
