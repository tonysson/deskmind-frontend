import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import styles from "./BackToTickets.module.scss";

// Une note que TicketList attache à la navigation (elle vit dans l'historique du navigateur, pas dans l'URL).
declare module "@tanstack/react-router" {
  interface HistoryState {
    fromTicketList?: boolean;
  }
}

// Le retour vers la liste, sur téléphone et tablette. Sur bureau, la liste est déjà à côté : le CSS le cache.
export function BackToTickets() {
  const router = useRouter();
  const fromList = useLocation({ select: ({ state }) => state.fromTicketList === true });

  return (
    <Link
      to="/tickets"
      search={true}
      className={styles.back}
      onClick={(e) => {
        // On vient de la liste : un VRAI retour arrière, qui la rend là où on l'avait laissée (même défilement).
        // Sinon (lien reçu, nouvel onglet, ticket tout juste créé) : le lien ouvre la liste normalement.
        // Ctrl ou Cmd + clic garde son sens : ouvrir dans un nouvel onglet.
        if (!fromList || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        router.history.back();
      }}
    >
      <ArrowLeft size={18} aria-hidden="true" /> Tickets
    </Link>
  );
}