import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { formatDateTime } from "../../lib/format-date";
import { ConversationMenu } from "./ConversationMenu";
import { useAskSession } from "./ask-session";
import { currentConversationId, useIsAnswering } from "./use-ask-stream";
import { conversationsQuery } from "./use-conversations";
import styles from "./Ask.module.scss";

// 5.9c-3 : la colonne de gauche. « Nouvelle conversation » et le titre ne bougent pas ; seule la liste défile.
export function ConversationList() {
  const { startNew } = useAskSession();
  const answering = useIsAnswering();

  return (
    <nav className={styles.conversations} aria-labelledby="conversations-title">
      <button type="button" className={styles.newConversation} onClick={startNew} disabled={answering}>
        <Plus size={16} aria-hidden="true" /> Nouvelle conversation
      </button>
      <h2 id="conversations-title">Mes conversations</h2>
      <div className={styles.scroll}>
        <ConversationItems />
      </div>
    </nav>
  );
}

function ConversationItems() {
  const { history, opened, open, startNew } = useAskSession();
  const queryClient = useQueryClient();
  const answering = useIsAnswering();
  const { data, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(conversationsQuery());

  if (isPending) return <p className={styles.empty}>Chargement…</p>;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  const conversations = data.pages.flatMap((page) => page.items);
  if (conversations.length === 0) return <p className={styles.empty}>Tes questions apparaîtront ici.</p>;

  // La même règle que pour envoyer une question (AskPanel) : celle qu'on continue est celle qu'on montre.
  const currentId = currentConversationId(queryClient, history) ?? opened?.conversationId;

  return (
    <>
      <ul>
        {conversations.map((c) => (
          <li key={c.id}>
            {/* Une réponse est en train d'arriver : on attend sa fin avant de changer de conversation. */}
            <button type="button" onClick={() => open(c.id)} disabled={answering} aria-current={c.id === currentId ? "true" : undefined}>
              {/* title : le titre est coupé à une ligne, le survol le montre en entier. */}
              <span className={styles.conversationTitle} title={c.title}>
                {c.title}
              </span>
              <span className={styles.section}>{formatDateTime(c.lastMessageAt)}</span>
            </button>
            {/* 5.9c-4 : à CÔTÉ du bouton, pas dedans : un bouton dans un bouton est du HTML invalide. */}
            <ConversationMenu
              conversation={c}
              disabled={answering}
              onDeleted={() => {
                if (c.id === currentId) startNew(); // elle était affichée à droite : retour à l'accueil
              }}
            />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <button type="button" className={styles.loadMore} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : "Charger plus"}
        </button>
      )}
    </>
  );
}