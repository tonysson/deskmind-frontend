import { createRouter } from "@tanstack/react-router";
import { RouteError } from "./components/RouteError";
import { queryClient } from "./lib/query-client";
import { routeTree } from "./routeTree.gen";

// Le routeur de l'application : l'arbre (généré depuis src/routes/) + le contexte partagé par toutes les routes.
export const router = createRouter({
  routeTree,
  context: { queryClient }, // servira aux loaders (4.2) : précharger les données AVANT d'afficher la page
  defaultPreload: "intent", // survoler un lien lance déjà le loader de la page cible
  // Le routeur a son propre petit cache de loaders. On le désactive : c'est TanStack Query qui décide
  // si une donnée est fraîche (staleTime). Un seul cache, une seule règle.
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  // Changer de page passe par les View Transitions du navigateur : fondu, et le repère du menu qui glisse.
  // false = pas d'animation à l'ouverture de l'application, ni si la page reste la même (filtre, recherche dans l'URL).
  // Un navigateur qui ne les connaît pas change de page comme avant.
  defaultViewTransition: { types: ({ fromLocation, pathChanged }) => (fromLocation && pathChanged ? [] : false) },
  // Adresse inconnue → toujours la page « introuvable » de __root. Sans ça (mode "fuzzy", le défaut),
  // /tickets/12/nimporte-quoi affiche le ticket 12, comme si l'adresse était bonne.
  notFoundMode: "root",
  // Le filet de sécurité : toute route sans errorComponent à elle affiche celui-ci, à SA place dans la page.
  defaultErrorComponent: RouteError,
});

// Enregistre NOTRE routeur auprès de la bibliothèque : c'est ce qui rend <Link to="..."> typé partout.
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}