import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { describeError } from "../../lib/describe-error";
import { FEEDBACK_REASONS } from "./feedback-reasons";
import type { Feedback, FeedbackReason } from "./types";
import { useFeedback, type ExchangeRef } from "./use-feedback";
import styles from "./Ask.module.scss";

const COMMENT_MAX = 500; // la même limite que le backend

// 5.9d : 👍 / 👎 sous une réponse. Le pouce est enregistré au clic ; la raison et le commentaire viennent en plus, si on veut.
export function AnswerFeedback({ target, initial }: { target: ExchangeRef; initial: Feedback | null }) {
  const { feedback, save, error } = useFeedback(target, initial);
  const [asking, setAsking] = useState(false); // le petit panneau « pourquoi ? »
  const rating = feedback?.rating;

  function toggle(next: Feedback["rating"]) {
    const withdraw = rating === next; // recliquer sur le même pouce retire l'avis
    save(withdraw ? null : { rating: next, reason: null, comment: null });
    setAsking(next === "down" && !withdraw);
  }

  return (
    <div className={styles.feedback}>
      <div className={styles.thumbs}>
        <button type="button" aria-label="Bonne réponse" title="Bonne réponse" aria-pressed={rating === "up"} onClick={() => toggle("up")}>
          <ThumbsUp size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Mauvaise réponse" title="Mauvaise réponse" aria-pressed={rating === "down"} onClick={() => toggle("down")}>
          <ThumbsDown size={16} aria-hidden="true" />
        </button>
        {rating === "down" && !asking && <span>Signalée{feedback?.reason && ` : « ${FEEDBACK_REASONS[feedback.reason].label} »`}</span>}
      </div>

      {asking && feedback?.rating === "down" && (
        <form
          className={styles.why}
          onSubmit={(e) => {
            e.preventDefault();
            const comment = String(new FormData(e.currentTarget).get("comment")).trim();
            if (comment) save({ ...feedback, comment });
            setAsking(false);
          }}
        >
          <p>Qu'est-ce qui ne va pas ? (facultatif)</p>
          <div className={styles.reasons}>
            {(Object.keys(FEEDBACK_REASONS) as FeedbackReason[]).map((reason) => (
              <button
                key={reason}
                type="button"
                aria-pressed={feedback.reason === reason}
                onClick={() => save({ ...feedback, reason: feedback.reason === reason ? null : reason })}
              >
                {FEEDBACK_REASONS[reason].label}
              </button>
            ))}
          </div>
          <div className={styles.commentRow}>
            <input name="comment" maxLength={COMMENT_MAX} aria-label="Commentaire" placeholder="Un détail ? Par exemple : le prix a changé" autoComplete="off" />
            <button type="submit">Terminer</button>
          </div>
          <p className={styles.notice}>Un administrateur pourra lire cette question et sa réponse.</p>
        </form>
      )}

      {error && (
        <p className={styles.error} role="alert">
          Avis non enregistré. {describeError(error).detail}
        </p>
      )}
    </div>
  );
}