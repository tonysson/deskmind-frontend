import { createFileRoute } from "@tanstack/react-router";
import { MousePointerClick } from "lucide-react";
import styles from "../styles/shell.module.scss";

// /tickets tout court : aucun ticket choisi. Visible sur bureau seulement (ailleurs, la liste prend toute la place).
export const Route = createFileRoute("/tickets/")({
  component: () => (
    <div className={styles.nothing}>
      <MousePointerClick size={32} aria-hidden="true" />
      <p>Choisis un ticket dans la liste : son message, la réponse proposée et le résumé s'afficheront ici.</p>
    </div>
  ),
});