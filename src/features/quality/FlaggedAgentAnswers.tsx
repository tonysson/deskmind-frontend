import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { formatDateTime } from "../../lib/format-date";
import { flaggedAgentAnswersQuery, type FlaggedAgentAnswer } from "./use-agent-quality";
import { Skeleton } from "../../components/Skeleton";
import styles from "./FlaggedAgentAnswers.module.scss";

// 9.5c-3 : le pourcentage dit QU'IL Y A un problème, cette liste dit LEQUEL. Le 👎 le plus récent d'abord.
export function FlaggedAgentAnswers() {
  const { data, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(flaggedAgentAnswersQuery);
  const answers = data?.pages.flatMap((page) => page.items);

  return (
    <section className={styles.section} aria-labelledby="flagged-title">
      <h2 id="flagged-title">Réponses notées 👎</h2>
      {isError ? (
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : !answers ? (
      <Skeleton label="Chargement des réponses notées…" rows={4} />
      ) : answers.length === 0 ? (
        <p>Aucun 👎 pour l'instant.</p>
      ) : (
        <ul>
          {answers.map((answer) => (
            <li key={answer.id}>
              <Flagged {...answer} />
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && (
        <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : "Charger plus"}
        </button>
      )}
    </section>
  );
}

function Flagged({ ticketId, subject, answer, comment, ratedAt }: FlaggedAgentAnswer) {
  return (
    <article>
      {/* Le commentaire d'abord : c'est lui qui dit ce qui ne va pas. */}
      <h3>{comment ?? "Sans commentaire"}</h3>
      <p>
        <Link to="/tickets/$ticketId" params={{ ticketId }}>
          #{ticketId} {subject}
        </Link>{" "}
        · <time dateTime={ratedAt}>{formatDateTime(ratedAt)}</time>
      </p>
      <details>
        <summary>Voir la réponse de l'agent</summary>
        <Markdown text={answer} />
      </details>
    </article>
  );
}