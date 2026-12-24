import { useEffect, useRef } from "react";
import { AskAnswer } from "./AskAnswer";
import { AskComposer } from "./AskComposer";
import { StoredExchanges } from "./StoredExchanges";
import { useAskSession } from "./ask-session";
import styles from "./Ask.module.scss";

// 5.9c-3 : la colonne de droite, en deux états.
//  - rien d'ouvert : le titre et le champ, au centre ;
//  - une conversation : les échanges défilent, le champ reste en bas.
export function AskPanel() {
  const { history, opened } = useAskSession();
  const continuing = history.length > 0 || opened !== null;

  // Le fil est « column-reverse » (voir .thread) : sa position 0, c'est le BAS. Il y reste collé pendant que la réponse s'écrit.
  // Si l'agent était remonté lire un vieil échange, poser une question le ramène en bas.
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = 0;
  }, [history.length]);

  return (
    <>
      {continuing ? (
        // key : une autre conversation s'ouvre en bas, pas là où on lisait la précédente.
        <div key={opened?.openKey ?? "new"} ref={thread} className={styles.thread}>
          <div className={styles.exchanges}>
            <h1 className="visually-hidden">Poser une question</h1>
            {/* Du plus ancien au plus récent : d'abord ce qui était en base à l'ouverture, puis les questions de la session. */}
            {opened && <StoredExchanges opened={opened} />}
            {history.map((request) => (
              <AskAnswer key={request.id} request={request} />
            ))}
          </div>
        </div>
      ) : (
        <header className={styles.intro}>
          <h1>Poser une question</h1>
          <p>Réponses tirées de la documentation, avec leurs sources.</p>
        </header>
      )}
      <AskComposer continuing={continuing} />
    </>
  );
}