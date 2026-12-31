import { ErrorPanel } from "../../components/ErrorPanel";
import { AnswerContent } from "./AnswerContent";
import { AnswerFeedback } from "./AnswerFeedback";
import { QuestionBubble } from "./QuestionBubble";
import type { AskRequest } from "./types";
import { useAskAnswer } from "./use-ask-stream";
import styles from "./Ask.module.scss";

const PHASE_LABEL = {
  waiting: "Connexion…",
  searching: "Recherche dans la documentation…",
  thinking: "L'assistant lit les sources…",
  writing: "",
  done: "",
} as const;

export function AskAnswer({ request }: { request: AskRequest }) {
  const { data: view, error, isError, isFetching: streaming, refetch } = useAskAnswer(request);
  const phase = PHASE_LABEL[view?.phase ?? "waiting"]; // vide pendant l'écriture : le texte qui avance suffit

  return (
    <article className={`${styles.exchange} ${styles.live} ${streaming ? styles.writing : ""}`}>
      <QuestionBubble question={request.question} scope={request.scope} />

      {/* 5.9b : ce que l'assistant a compris d'une question de suivi. S'il s'est trompé, on le voit tout de suite. */}
      {view?.understoodAs && <p className={styles.understoodAs}>Compris comme : {view.understoodAs}</p>}

      {streaming && phase && (
        <p className={styles.phase} role="status">
          <span className={styles.dots} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {phase}
        </p>
      )}

      {isError ? (
        // Réessayer = reposer la MÊME question (même requête, même clé de cache).
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : (
        view && <AnswerContent text={view.text} answered={view.answered} citations={view.citations} />
      )}

      {/* 5.9d : seulement une réponse finie ET rangée en base (sinon, rien à noter). */}
      {!isError && view?.conversationId && view.exchangeId && (
        <AnswerFeedback target={{ conversationId: view.conversationId, exchangeId: view.exchangeId }} initial={null} />
      )}

      {!streaming && !isError && view?.phase !== "done" && <p className={styles.status}>Réponse arrêtée.</p>}
    </article>
  );
}