import { CopyButton } from "../../components/CopyButton";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { Skeleton } from "../../components/Skeleton";
import { formatDateTime } from "../../lib/format-date";
import { countWords, splitAgentAnswer } from "./agent-format";
import { STOP_MESSAGE, statusText } from "./agent-labels";
import { AnswerRating } from "./AnswerRating";
import { useAgentStream } from "./use-agent-stream";
import { ratingOf, useSavedAnswer } from "./use-saved-answer";
import styles from "./AgentAnswerCard.module.scss";

// La colonne principale de la page ticket : la RÉPONSE proposée (4.10c).
// Même flux que la trace (même clé de requête) : deux affichages d'une seule exécution de l'agent.
export function AgentAnswerCard({ ticketId }: { ticketId: string }) {
  const { data: view, error, isError, isFetching: streaming, start } = useAgentStream(ticketId);

  // 9.5b-5 : rien en direct (page rechargée, ticket rouvert) ? On montre la dernière réponse gardée dans la base.
  const live = streaming || isError || view !== undefined;
  const { data: savedAnswer, isLoading: loadingSaved } = useSavedAnswer(ticketId, !live);
  const saved = live ? null : (savedAnswer ?? null);

  // Le texte à montrer : la réponse finale (elle fait foi) ou, pendant le flux, le texte provisoire.
  const text = saved ? saved.answer : view?.phase === "done" ? view.answer : streaming ? view?.liveText || null : null;
  const finished = saved !== null || view?.phase === "done";
  const answerId = saved?.id ?? (view?.phase === "done" ? view.answerId : null);
  const parts = text ? splitAgentAnswer(text) : null;
  const wordsOf = parts?.draft ?? text;

  return (
    <section className={streaming ? `${styles.card} ${styles.working}` : styles.card} aria-labelledby={`answer-${ticketId}`}>
      <header className={styles.head}>
        <h2 id={`answer-${ticketId}`}>Réponse proposée</h2>
        {text && <span className={styles.chip}>À relire avant envoi</span>}
        {wordsOf && <span className={styles.words}>{countWords(wordsOf)} mots</span>}
      </header>

      <div className={styles.body}>
        {/* aria-live : le lecteur d'écran annonce les changements de statut, sans que l'utilisateur bouge. */}
        <p className={styles.status} aria-live="polite">
          {streaming ? statusText(view?.phase, view?.turn) : ""}
        </p>

        {isError ? (
          <ErrorPanel error={error} onRetry={start} />
        ) : text && parts ? (
          <AnswerBody text={text} analysis={parts.analysis} draft={parts.draft} streaming={streaming} />
        ) : view?.phase === "done" ? (
          <div className={styles.handoff}>
            {view.stopReason && view.stopReason !== "answered" && STOP_MESSAGE[view.stopReason]} À traiter par un agent.
          </div>
        ) : !streaming && view ? (
          <p className={styles.empty}>Arrêté avant la fin.</p>
        ) : loadingSaved ? (
          <Skeleton label="Chargement de la réponse…" rows={4} />
        ) : !streaming ? (
          // État vide : on dit quoi faire, avec l'action sous la main.
          <div className={styles.emptyState}>
            <p className={styles.empty}>L'assistant consulte le compte, les factures et la documentation, puis propose une réponse.</p>
            <button className="button-primary" onClick={start}>
              Assister
            </button>
          </div>
        ) : null}
      </div>

      {/* 9.5b : key = une nouvelle réponse a ses propres boutons, sans l'avis de la précédente. */}
      {answerId && <AnswerRating key={answerId} ticketId={ticketId} answerId={answerId} initial={saved && ratingOf(saved)} />}

      {finished && text && (
        <footer className={styles.foot}>
          <span className={styles.hint}>{saved && `Proposée le ${formatDateTime(saved.createdAt)}. `}Relisez avant d'envoyer au client.</span>
          <CopyButton text={parts?.draft ?? text} label={parts?.draft ? "Copier le brouillon" : "Copier"} className="button-primary" />
        </footer>
      )}
    </section>
  );
}

function AnswerBody({ text, analysis, draft, streaming }: { text: string; analysis: string | null; draft: string | null; streaming: boolean }) {
  // Format non respecté (et pas en cours d'écriture d'une analyse) : on montre tout, sans rien deviner.
  if (!draft && !(streaming && analysis)) {
    return (
      <div className={styles.draft}>
        <Markdown text={text} />
      </div>
    );
  }
  return (
    <>
      {analysis && (
        <div className={styles.block}>
          <p className={styles.label}>Analyse interne</p>
          <Markdown text={analysis} />
        </div>
      )}
      {draft && (
        <div className={styles.block}>
          <p className={`${styles.label} ${styles.labelAccent}`}>Brouillon pour le client</p>
          <div className={styles.draft}>
            <Markdown text={draft} />
          </div>
        </div>
      )}
    </>
  );
}