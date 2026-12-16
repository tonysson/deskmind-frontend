import { createFileRoute } from "@tanstack/react-router";
import styles from "../styles/shell.module.scss";

// /tickets tout court : aucun ticket choisi.
export const Route = createFileRoute("/tickets/")({
  component: () => <p className={styles.placeholder}>Sélectionne un ticket à gauche.</p>,
});