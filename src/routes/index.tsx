import { createFileRoute, redirect } from "@tanstack/react-router";
import { meQuery } from "../features/me/use-me";

// « / » n'a pas d'écran à lui : on envoie vers le premier écran utile, AVANT tout affichage.
export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery); // déjà en cache : le gardien vient de le lire
    throw redirect({ to: me.permissions.viewTenants ? "/clients" : "/tickets" }); // 8.3b : l'équipe DeskMind n'a pas de tickets
  },
});