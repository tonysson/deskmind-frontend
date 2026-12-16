import { createFileRoute } from "@tanstack/react-router";
import { AskPanel } from "../features/ask/AskPanel";
import styles from "../styles/shell.module.scss";

export const Route = createFileRoute("/ask")({
  component: () => (
    <main className={`${styles.content} ${styles.full} ${styles.narrow}`}>
      <AskPanel />
    </main>
  ),
});
