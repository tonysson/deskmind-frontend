import { createFileRoute } from "@tanstack/react-router";
import { AskPanel } from "../features/ask/AskPanel";
import { ConversationList } from "../features/ask/ConversationList";
import styles from "../features/ask/Ask.module.scss";

export const Route = createFileRoute("/ask")({
  // 5.9c-3 : deux colonnes. Les conversations restent affichées, seul le contenu de droite change.
  component: () => (
    <div className={styles.page}>
      <aside className={styles.sidebar}>
        <ConversationList />
      </aside>
      <main className={styles.main}>
        <AskPanel />
      </main>
    </div>
  ),
});