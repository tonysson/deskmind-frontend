import { useSummaryStream } from "./use-summary-stream";
import styles from "./TicketSummary.module.scss";

const PHASE_LABEL = {
  waiting: "Connexion…",
  thinking: "L'assistant réfléchit…",
  writing: "L'assistant écrit…",
  done: "Résumé terminé",
} as const;

export function TicketSummary({ ticketId }: { ticketId: string }) {
  const { data, error, isError, isFetching, start, stop } = useSummaryStream(ticketId);
  const streaming = isFetching;

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h2>Résumé IA</h2>
        {streaming ? (
          <button onClick={stop}>■ Stop</button>
        ) : (
          <button onClick={start}>{data ? "Régénérer" : "Résumer"}</button>
        )}
      </div>

      {streaming && <p className={styles.status}>{PHASE_LABEL[data?.phase ?? "waiting"]}</p>}

      {isError ? (
        // Une réponse interrompue ou refusée ne doit pas rester à l'écran comme si elle était valable.
        <p className={styles.error}>{error.message}</p>
      ) : (
        data?.text && (
          <p className={styles.text}>
            {data.text}
            {streaming && <span className={styles.cursor}>▍</span>}
          </p>
        )
      )}

      {!streaming && data && data.phase !== "done" && !isError && data.text && (
        <p className={styles.status}>Arrêté avant la fin.</p>
      )}
      {data?.phase === "done" && !streaming && <p className={styles.meta}>Modèle : {data.model}</p>}
    </section>
  );
}