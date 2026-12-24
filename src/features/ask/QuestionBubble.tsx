import type { AskScope } from "./types";
import styles from "./Ask.module.scss";

// 5.9c-3 : la question de l'agent, dans une bulle à droite. Servie deux fois : en direct et dans l'historique.
export function QuestionBubble({ question, scope }: { question: string; scope: AskScope }) {
  return (
    <div className={styles.question}>
      <p>{question}</p>
      {scope === "public" && <span className={styles.badge}>sources publiques</span>}
    </div>
  );
}