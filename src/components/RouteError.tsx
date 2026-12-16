import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect } from "react";
import { ErrorPanel } from "./ErrorPanel";

// L'error boundary par défaut de chaque route. Il attrape :
//  - les erreurs des loaders (réseau, 500…),
//  - les BUGS : une exception levée pendant l'affichage d'un composant de la route.
// Seule la zone de la route est remplacée : le shell, les onglets et les autres zones restent utilisables.
export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryReset = useQueryErrorResetBoundary();

  useEffect(() => {
    queryReset.reset(); // permet aux useSuspenseQuery en erreur de réessayer au prochain affichage
  }, [queryReset]);

  return (
    <ErrorPanel
      error={error}
      onRetry={() => {
        reset(); // remet la zone à zéro…
        void router.invalidate(); // …et relance les loaders
      }}
    />
  );
}