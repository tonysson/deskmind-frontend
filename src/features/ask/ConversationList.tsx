import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { MessagesSquare, Plus } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { formatDateTime } from "../../lib/format-date";
import { usePopover } from "../../lib/use-popover";
import { ConversationMenu } from "./ConversationMenu";
import { useAskSession } from "./ask-session";
import { currentConversationId, useIsAnswering } from "./use-ask-stream";
import { conversationsQuery } from "./use-conversations";
import styles from "./Conversations.module.scss";

// 5.9c-3 : les conversations. Bureau : la colonne de gauche. Téléphone et tablette : une barre avec deux boutons,
// et la liste dans un panneau qui entre par la gauche. Le titre ne bouge pas ; seule la liste défile.
export function ConversationList() {
  const { startNew } = useAskSession();
  const answering = useIsAnswering();
  const { panel, setPanel, close } = usePopover(1024); // $desktop, dans _variables.scss

  return (
    <>
      <div className={styles.bar}>
        <button type="button" popoverTarget="conversations">
          <MessagesSquare size={18} aria-hidden="true" /> Mes conversations
        </button>
        <button type="button" onClick={startNew} disabled={answering} aria-label="Nouvelle conversation">
          <Plus size={18} aria-hidden="true" /> Nouvelle
        </button>
      </div>

      <aside ref={setPanel} id="conversations" popover="auto" className={styles.sidebar}>
        <nav className={styles.conversations} aria-labelledby="conversations-title">
          <button type="button" className={styles.newConversation} onClick={startNew} disabled={answering}>
            <Plus size={16} aria-hidden="true" /> Nouvelle conversation
          </button>
          <h2 id="conversations-title">Mes conversations</h2>
          <div className={styles.scroll}>
            <ConversationItems panel={panel} onOpened={close} />
          </div>
        </nav>
      </aside>
    </>
  );
}

function ConversationItems({ panel, onOpened }: { panel: HTMLElement | null; onOpened: () => void }) {
  const { history, opened, open, startNew } = useAskSession();
  const queryClient = useQueryClient();
  const answering = useIsAnswering();
  const { data, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(conversationsQuery());

  if (isPending) return <Skeleton label="Chargement des conversations…" rows={6} />;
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
            <button
              type="button"
              onClick={() => {
                open(c.id);
                onOpened(); // le panneau a fini son travail
              }}
              disabled={answering}
              aria-current={c.id === currentId ? "true" : undefined}
            >
              {/* title : le titre est coupé à une ligne, le survol le montre en entier. */}
              <span className={styles.conversationTitle} title={c.title}>
                {c.title}
              </span>
              <span className={styles.date}>{formatDateTime(c.lastMessageAt)}</span>
            </button>
            {/* 5.9c-4 : à CÔTÉ du bouton, pas dedans : un bouton dans un bouton est du HTML invalide. */}
            <ConversationMenu
              conversation={c}
              disabled={answering}
              container={panel}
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