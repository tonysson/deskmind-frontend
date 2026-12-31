import { createFileRoute } from "@tanstack/react-router";
import { AskPanel } from "../features/ask/AskPanel";
import { ConversationList } from "../features/ask/ConversationList";
import styles from "../features/ask/Ask.module.scss";

export const Route = createFileRoute("/ask")({
  // 5.9c-3 : les conversations, puis le fil. ConversationList choisit sa forme : colonne sur bureau, panneau ailleurs.
  component: () => (
    <div className={styles.page}>
      <ConversationList />
      <main className={styles.main}>
        <AskPanel />
      </main>
    </div>
  ),
});