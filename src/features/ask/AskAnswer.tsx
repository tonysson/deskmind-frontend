import { splitCitations } from "./citations";
import type { AskRequest } from "./types";
import { useAskAnswer } from "./use-ask-stream";
import styles from "./Ask.module.scss";

const PHASE_LABEL = {
  waiting: "Connexion…",
  searching: "Recherche dans la documentation…",
  thinking: "L'assistant lit les sources…",
  writing: "L'assistant écrit…",
  done: "",
} as const;

export function AskAnswer({ request }: { request: AskRequest }) {
  const { data, error, isError, isFetching, stop } = useAskAnswer(request);
  const view = data;
  const streaming = isFetching;

  return (
    <article className={styles.card}>
      <p className={styles.question}>
        {request.question}
        {request.scope === "public" && <span className={styles.badge}>sources publiques</span>}
      </p>

      {streaming && (
        <div className={styles.statusRow}>
          <span className={styles.status}>{PHASE_LABEL[view?.phase ?? "waiting"]}</span>
          <button onClick={stop}>■ Stop</button>
        </div>
      )}

      {isError ? (
        <p className={styles.error}>{error.message}</p>
      ) : view?.answered === false ? (
        // « Je ne sais pas » : un état à part entière, pas une erreur.
        <div className={styles.noAnswer}>
          <p>{view.text}</p>
        </div>
      ) : (
        view?.text && (
          <p className={styles.answer}>
            {splitCitations(view.text, view.citations).map((segment, i) =>
              segment.kind === "text" ? (
                segment.value
              ) : (
                <a key={i} href={`#${request.id}-source-${segment.n}`} className={styles.cite} title={segment.citation.title}>
                  [{segment.n}]
                </a>
              ),
            )}
            {streaming && <span className={styles.cursor}>▍</span>}
          </p>
        )
      )}

      {!streaming && !isError && view && view.phase !== "done" && view.text && <p className={styles.status}>Arrêté avant la fin.</p>}

      {view?.phase === "done" && view.citations.length > 0 && (
        <ol className={styles.sources}>
          {view.citations.map((c, i) => (
            <li key={c.chunkId} id={`${request.id}-source-${i + 1}`}>
                <strong>{c.title}</strong>
              {c.section.split(" > ").at(-1) !== c.title && (
                <span className={styles.section}>{c.section.split(" > ").at(-1)}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}