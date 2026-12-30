import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { describeError } from "../../lib/describe-error";
import { useAnswerRating, type Rating } from "./use-answer-rating";
import styles from "./AnswerRating.module.scss";

const COMMENT_MAX = 500; // la même limite que le backend

// 9.5b : la personne du support dit si la réponse de l'agent est bonne. Le pouce part au clic ; le détail est facultatif.
export function AnswerRating({ ticketId, answerId, initial }: { ticketId: string; answerId: string; initial: Rating | null }) {
  const { rating, save, error } = useAnswerRating(ticketId, answerId, initial);
  const [asking, setAsking] = useState(false); // la question « que manque-t-il ? »

  function rate(next: "up" | "down") {
    if (rating?.rating !== next) save({ rating: next });
    setAsking(next === "down");
  }

  return (
    <div className={styles.rating}>
      <div className={styles.row}>
        <span>Cette réponse est-elle bonne ?</span>
        <button type="button" aria-label="Bonne réponse" title="Bonne réponse" aria-pressed={rating?.rating === "up"} onClick={() => rate("up")}>
          <ThumbsUp size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Il manque quelque chose" title="Il manque quelque chose" aria-pressed={rating?.rating === "down"} onClick={() => rate("down")}>
          <ThumbsDown size={16} aria-hidden="true" />
        </button>
        {rating && !asking && !error && <span role="status">Merci, c'est noté.</span>}
      </div>

      {asking && rating?.rating === "down" && (
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault();
            const comment = String(new FormData(e.currentTarget).get("comment")).trim();
            if (comment) save({ rating: "down", comment });
            setAsking(false);
          }}
        >
          <input
            name="comment"
            maxLength={COMMENT_MAX}
            defaultValue={rating.comment}
            aria-label="Que manque-t-il ?"
            placeholder="Que manque-t-il ? (facultatif)"
            autoComplete="off"
          />
          <button type="submit">Terminer</button>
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