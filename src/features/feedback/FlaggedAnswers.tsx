import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, FileText, FlaskConical } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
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
      <h1>Réponses signalées</h1>
      <p className={styles.muted}>Les 👎 des utilisateurs, le plus récent d'abord. Cherche la cause, corrige, puis marque comme traité.</p>

      {isPending ? (
        <p className={styles.muted}>Chargement…</p>
      ) : isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : answers.length === 0 ? (
        <p className={styles.empty}>
          <Check size={18} aria-hidden="true" /> Rien à relire.
        </p>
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
        <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : "Charger plus"}
        </button>
      )}
    </>
  );
}

function FlaggedCard({ answer }: { answer: FlaggedAnswer }) {
  const review = useMarkReviewed();
  // La question que la recherche a vraiment reçue : c'est elle qu'il faut rejouer dans le bac à sable.
  const searched = answer.understoodAs ?? answer.question;

  return (
    <article className={styles.card}>
      <header>
        <h2>{answer.question}</h2>
        {answer.understoodAs && <p className={styles.muted}>Compris comme : {answer.understoodAs}</p>}
        <p className={styles.meta}>
          <span className={styles.reason}>{answer.reason ? FEEDBACK_REASONS[answer.reason].label : "Sans raison"}</span>
          {answer.scope === "public" && <span>sources publiques</span>}
          <time dateTime={answer.ratedAt}>{formatDateTime(answer.ratedAt)}</time>
        </p>
        {answer.comment && <blockquote>{answer.comment}</blockquote>}
      </header>

      <div className={styles.answer}>
        {answer.answered ? <AnswerContent text={answer.answer} answered citations={answer.citations} /> : answer.answer}
      </div>

      <footer>
        <p className={styles.lookAt}>{lookAt(answer)}</p>
        <div className={styles.actions}>
          {uniqueDocuments(answer.citations).map((c) => (
            <Link key={c.documentId} to="/knowledge/$documentId" params={{ documentId: c.documentId }}>
              <FileText size={15} aria-hidden="true" /> {c.title}
            </Link>
          ))}
          <Link to="/knowledge/sandbox" search={{ q: searched.slice(0, SANDBOX_QUERY_MAX), scope: answer.scope }}>
            <FlaskConical size={15} aria-hidden="true" /> Tester la recherche
          </Link>
          <button type="button" className="button-primary" disabled={review.isPending} onClick={() => review.mutate(answer.id)}>
            {review.isPending ? "…" : "Marquer comme traité"}
          </button>
        </div>
        {review.error && (
          <p className={styles.error} role="alert">
            {describeError(review.error).detail}
          </p>
        )}
      </footer>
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