import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { linkCitations, shortSection } from "./citations";
import { SourcePeek } from "./SourcePeek";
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
  const { data, error, isError, isFetching, stop, refetch } = useAskAnswer(request);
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
        // Réessayer = reposer la MÊME question (même requête, même clé de cache).
        <ErrorPanel error={error} onRetry={() => refetch()} />
      ) : view?.answered === false ? (
        // « Je ne sais pas » : un état à part entière, pas une erreur.
        <div className={styles.noAnswer}>
          <p>{view.text}</p>
        </div>
      ) : (
        view?.text && (
          <div className={styles.answer}>
            <Markdown
              text={linkCitations(view.text, view.citations)}
              renderCitation={(n) => {
                const citation = view.citations[n - 1];
                return citation ? <SourcePeek n={n} citation={citation} /> : null;
              }}
            />
          </div>
        )
      )}

      {!streaming && !isError && view && view.phase !== "done" && view.text && <p className={styles.status}>Arrêté avant la fin.</p>}

      {view?.phase === "done" && view.citations.length > 0 && (
        <p className={styles.sourcesLabel}>Sources</p>
      )}
      {view?.phase === "done" && view.citations.length > 0 && (
        <ol className={styles.sources}>
          {view.citations.map((c) => (
            <li key={c.chunkId}>
              <strong>{c.title}</strong>
              {shortSection(c) && <span className={styles.section}>{shortSection(c)}</span>}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

