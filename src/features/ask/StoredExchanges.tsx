import { useInfiniteQuery } from "@tanstack/react-query";
import { ErrorPanel } from "../../components/ErrorPanel";
import { AnswerContent } from "./AnswerContent";
import { AnswerFeedback } from "./AnswerFeedback";
import { QuestionBubble } from "./QuestionBubble";
import type { OpenedConversation } from "./ask-session";
import { storedExchangesQuery } from "./use-conversations";
import { Skeleton } from "../../components/Skeleton";
import styles from "./Ask.module.scss";

// 5.9c : les échanges déjà en base de la conversation rouverte, du plus ancien au plus récent (les réponses en direct suivent).
export function StoredExchanges({ opened }: { opened: OpenedConversation }) {
  const { data, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(
    storedExchangesQuery(opened.conversationId, opened.openKey),
  );

  if (isPending) return <Skeleton label="Chargement de la conversation…" rows={6} />;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  return (
    <>
      {hasNextPage && (
        <button type="button" className={styles.older} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : "Voir les échanges plus anciens"}
        </button>
      )}
      {data.pages
        .flatMap((page) => page.items)
        .reverse() // l'API donne le plus récent d'abord ; une conversation se lit dans l'autre sens
        .map((exchange) => (
          <article key={exchange.id} className={styles.exchange}>
            <QuestionBubble question={exchange.question} scope={exchange.scope} />
            <AnswerContent text={exchange.answer} answered={exchange.answered} citations={exchange.citations} />
            <AnswerFeedback target={{ conversationId: opened.conversationId, exchangeId: exchange.id }} initial={exchange.feedback} />
          </article>
        ))}
    </>
  );
}