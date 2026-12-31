import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CircleCheckBig, FileText, FlaskConical, Lightbulb } from "lucide-react";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { describeError } from "../../lib/describe-error";
import { formatDateTime } from "../../lib/format-date";
import { AnswerContent } from "../ask/AnswerContent";
import { FEEDBACK_REASONS } from "../ask/feedback-reasons";
import type { Citation } from "../ask/types";
import { SANDBOX_QUERY_MAX } from "../knowledge/search-sandbox";
import { flaggedAnswersQuery, useMarkReviewed, type FlaggedAnswer } from "./use-flagged-answers";
import styles from "./FlaggedAnswers.module.scss";

// 5.9d-4 : la boîte de réception des 👎. Le but n'est pas de lire, c'est de réparer :
// chaque carte dit par où commencer, et mène à l'outil qui sert à vérifier.
export function FlaggedAnswers() {
  const { data, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(flaggedAnswersQuery());
  const answers = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <Link to="/knowledge" search={{ filter: "all", q: "" }} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Base de connaissances
      </Link>
      <h1 className={styles.title}>Réponses signalées</h1>
      <p className={styles.muted}>Les 👎 des utilisateurs. Cherche la cause, corrige, puis marque comme traité.</p>

      {isPending ? (
        <Skeleton label="Chargement des réponses signalées…" rows={8} />
      ) : isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : answers.length === 0 ? (
        <div className={styles.empty}>
          <CircleCheckBig size={32} aria-hidden="true" />
          <p>Rien à relire, tout est traité.</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {answers.map((answer) => (
            <li key={answer.id}>
              <FlaggedCard answer={answer} />
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && (
        <button type="button" className={styles.more} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : "Charger plus"}
        </button>
      )}
    </>
  );
}

const LEAVE_MS = 400; // la durée de .leaving dans FlaggedAnswers.module.scss

function FlaggedCard({ answer }: { answer: FlaggedAnswer }) {
  const [leaving, setLeaving] = useState(false);
  const review = useMarkReviewed(() => {
    setLeaving(true);
    return new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
  });
  // La question que la recherche a vraiment reçue : c'est elle qu'il faut rejouer dans le bac à sable.
  const searched = answer.understoodAs ?? answer.question;

  return (
    <article className={leaving ? `${styles.card} ${styles.leaving}` : styles.card}>
      <p className={styles.meta}>
        <span className={styles.reason}>{answer.reason ? FEEDBACK_REASONS[answer.reason].label : "Sans raison"}</span>
        {answer.scope === "public" && <span>sources publiques</span>}
        <time dateTime={answer.ratedAt}>{formatDateTime(answer.ratedAt)}</time>
      </p>
      <h2>{answer.question}</h2>
      {answer.understoodAs && <p className={styles.understood}>Compris comme : {answer.understoodAs}</p>}
      {answer.comment && <blockquote>{answer.comment}</blockquote>}

      <details className={styles.answer}>
        <summary>Voir la réponse donnée</summary>
        <div>{answer.answered ? <AnswerContent text={answer.answer} answered citations={answer.citations} /> : answer.answer}</div>
      </details>

      {/* Par où commencer, juste au-dessus des outils qui servent à vérifier. */}
      <p className={styles.lookAt}>
        <Lightbulb size={18} aria-hidden="true" /> {lookAt(answer)}
      </p>
      <div className={styles.actions}>
        {uniqueDocuments(answer.citations).map((c) => (
          <Link key={c.documentId} to="/knowledge/$documentId" params={{ documentId: c.documentId }}>
            <FileText size={16} aria-hidden="true" /> <span>{c.title}</span>
          </Link>
        ))}
        <Link to="/knowledge/sandbox" search={{ q: searched.slice(0, SANDBOX_QUERY_MAX), scope: answer.scope }}>
          <FlaskConical size={16} aria-hidden="true" /> <span>Tester la recherche</span>
        </Link>
        <button type="button" className="button-primary" disabled={review.isPending} onClick={() => review.mutate(answer.id)}>
          {review.isPending ? "Enregistrement…" : "Marquer comme traité"}
        </button>
      </div>
      {review.error && (
        <p className={styles.error} role="alert">
          {describeError(review.error).detail}
        </p>
      )}
    </article>
  );
}

function lookAt({ answered, reason }: FlaggedAnswer): string {
  if (!answered) return "L'assistant n'a rien trouvé : le sujet est-il dans la documentation ?";
  return reason ? FEEDBACK_REASONS[reason].lookAt : "Commence par comparer la réponse avec ses sources.";
}

// Deux passages du même document = un seul lien.
function uniqueDocuments(citations: Citation[]): Citation[] {
  return [...new Map(citations.map((c) => [c.documentId, c])).values()];
}