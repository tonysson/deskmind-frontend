import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { UnknownAddress } from "../components/NotFound";
import { ThemeSelect } from "../components/ThemeSelect";
import { useApprovals } from "../features/approvals/use-approvals";
import { AskSessionProvider } from "../features/ask/AskSessionProvider";
import { LogoutButton } from "../features/auth/LogoutButton";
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

// 8.2c : l'écran de connexion est seul dans la page, sans la barre (ni ses appels : compteur, profil).
function Root() {
  const isLogin = useLocation({ select: (location) => location.pathname === "/login" });
  return isLogin ? <Outlet /> : <Shell />;
}

// Le SHELL : ce qui ne change jamais d'une page à l'autre. <Outlet /> = « ici, la page de l'URL actuelle ».
function Shell() {
  // Le compteur de l'onglet : les demandes que JE peux trancher (même clé que la page 1 de la file : un seul appel).
  // 5.2d-2 : compté par le SERVEUR sur tout le tenant — compter les canDecide de la page n'en verrait que 10.
  const pending = useApprovals({ status: "pending" });
  const toDecide = pending.data?.counts.toDecide ?? 0;
  // 5.2a : l'onglet admin n'apparaît que si le SERVEUR dit qu'on a le droit (GET /me).
  const permissions = useMe().data?.permissions;

  return (
    <div className={styles.layout}>
      <header className={styles.topbar}>
        {/* exact : le logo n'est « page actuelle » que sur /tickets même, pas sur /tickets/f1. */}
        <Link to="/tickets" className={styles.brand} activeOptions={{ exact: true }}>
          <span className={styles.logo} aria-hidden="true" />
          DeskMind
        </Link>
        <nav className={styles.tabs}>
          {/* activeProps : le lien de la page actuelle reçoit cette classe (et aria-current="page"). */}
          <Link to="/tickets" activeProps={{ className: styles.active }}>
            Tickets
          </Link>
          <Link to="/ask" activeProps={{ className: styles.active }}>
            Poser une question
          </Link>
          <Link to="/approvals" activeProps={{ className: styles.active }}>
            Validations{toDecide > 0 && <span className={styles.count}>{toDecide}</span>}
          </Link>
          {permissions?.manageKnowledge && (
            <Link to="/knowledge" activeProps={{ className: styles.active }}>
              Base de connaissances
            </Link>
          )}
          {/* 7.6 */}
          {permissions?.viewAiUsage && (
            <Link to="/usage" activeProps={{ className: styles.active }}>
              Consommation
            </Link>
          )}
        </nav>
        <ThemeSelect />
        <LogoutButton />
      </header>
      {/* Au-dessus de l'Outlet : l'historique des questions survit au changement de page. */}
      <AskSessionProvider>
        <Outlet />
      </AskSessionProvider>
    </div>
  );
}