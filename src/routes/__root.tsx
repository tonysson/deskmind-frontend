import { useQuery, type QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { AppNav } from "../components/AppNav";
import { UnknownAddress } from "../components/NotFound";
import { approvalsQuery } from "../features/approvals/use-approvals";
import { AskSessionProvider } from "../features/ask/AskSessionProvider";
import { meQuery, useMe } from "../features/me/use-me";
import { ApiError } from "../lib/api";
import styles from "../styles/shell.module.scss";

// Ce que chaque route reçoit dans son contexte (fourni par createRouter dans router.ts).
export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  // 8.2c : le GARDIEN. Il passe avant chaque page : sans session, on va sur /login et aucun autre appel ne part.
  // /me n'est demandé qu'une fois (cache infini). C'est du confort : la vraie protection reste le 401 du backend.
  beforeLoad: async ({ context, location }) => {
    if (location.pathname === "/login") return;
    try {
      await context.queryClient.ensureQueryData(meQuery);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw redirect({ to: "/login", replace: true });
      throw error; // backend arrêté, 500… : ce n'est pas une déconnexion, RouteError l'affiche
    }
  },
  component: Root,
  notFoundComponent: () => (
    <main className={`${styles.content} ${styles.full}`}>
      <UnknownAddress
        actions={
          <>
            <Link to="/ask">Poser une question</Link>
            <Link to="/tickets">Voir les tickets</Link>
          </>
        }
      />
    </main>
  ),
});

// 8.2c : l'écran de connexion est seul dans la page, sans le menu (ni ses appels : compteur, profil).
function Root() {
  const isLogin = useLocation({ select: (location) => location.pathname === "/login" });
  return isLogin ? <Outlet /> : <Shell />;
}

// Le SHELL : ce qui ne change jamais d'une page à l'autre. <Outlet /> = « ici, la page de l'URL actuelle ».
function Shell() {
  const permissions = useMe().data?.permissions;
  // Le compteur de Validations dans le menu : les demandes que JE peux trancher (même clé que la page 1 de la file : un seul appel).
  // 5.2d-2 : compté par le SERVEUR sur tout le tenant — compter les canDecide de la page n'en verrait que 10.
  // 8.3b : l'équipe DeskMind n'a rien à valider, donc pas d'appel toutes les 30 secondes.
  const pending = useQuery({ ...approvalsQuery({ status: "pending" }), enabled: permissions?.viewTenants === false });
  const toDecide = pending.data?.counts.toDecide ?? 0;

  return (
    <div className={styles.layout}>
      <AppNav permissions={permissions} toDecide={toDecide} />
      {/* Au-dessus de l'Outlet : l'historique des questions survit au changement de page. */}
      <AskSessionProvider>
        <div className={styles.page}>
          <Outlet />
        </div>
      </AskSessionProvider>
    </div>
  );
}