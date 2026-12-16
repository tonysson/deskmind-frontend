import { createFileRoute, redirect } from "@tanstack/react-router";

// « / » n'a pas d'écran à lui : on envoie vers les tickets, AVANT tout affichage.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/tickets" });
  },
});