import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { approvalKeys } from "../approvals/use-approvals";
import { formatDuration, groupByTurn, toolErrorCode } from "./agent-format";
import { TOOL_LABEL } from "./agent-labels";
import type { ToolStep } from "./types";
import { useAgentStream } from "./use-agent-stream";
import { useSavedAnswer } from "./use-saved-answer";
import styles from "./AgentTrace.module.scss";

const tokens = new Intl.NumberFormat("fr-FR"); // 5430 → « 5 430 »

function pretty(value: unknown): string {
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

// La colonne de droite : CE QUE L'AGENT A FAIT, en frise (4.10c). C'est ici qu'on lance, relance ou arrête.
export function AgentTrace({ ticketId }: { ticketId: string }) {
  const { data: view, isFetching: streaming, isError, start, stop } = useAgentStream(ticketId);
  // 9.5b-5 : une réponse relue dans la base n'a pas de trace. On le dit, au lieu de laisser croire que l'agent n'a rien fait.
  const live = streaming || isError || view !== undefined;
  const { data: savedAnswer } = useSavedAnswer(ticketId, !live);
  const saved = !live && Boolean(savedAnswer);
  const queryClient = useQueryClient();

  // L'assistant a peut-être créé une demande (proposeRefund) : les listes de demandes en cache sont périmées.
  const proposed = view?.phase === "done" && view.steps.some((s) => s.name === "proposeRefund" && s.status === "ok");
  useEffect(() => {
    if (proposed) void queryClient.invalidateQueries({ queryKey: approvalKeys.all });
  }, [proposed, queryClient]);

  const steps = view?.steps ?? [];
  // Les outils d'un même tour sont partis ENSEMBLE (en parallèle) : on le signale sur chaque ligne.
  const parallel = new Set(groupByTurn(steps).flatMap((g) => (g.steps.length > 1 ? g.steps.map((s) => s.id) : [])));

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <div>
          <h2>Trace de l'agent</h2>
          {view && view.turn > 0 && (
            <p className={styles.sub}>
              {steps.length} appel{steps.length > 1 ? "s" : ""} · {view.turn} tour{view.turn > 1 ? "s" : ""}
            </p>
          )}
        </div>
        {streaming ? <button onClick={stop}>■ Stop</button> : <button onClick={start}>{view || saved ? "Relancer" : "Assister"}</button>}
      </header>

      {steps.length > 0 ? (
        <ol className={streaming ? `${styles.timeline} ${styles.live}` : styles.timeline} aria-label="Étapes de l'assistant">
          {steps.map((step) => (
            <TraceItem key={step.id} step={step} parallel={parallel.has(step.id)} />
          ))}
        </ol>
      ) : (
        <p className={styles.empty}>{streaming ? "L'assistant réfléchit…" : saved ? "Les étapes de cette réponse n'ont pas été gardées." : "Aucun outil appelé pour l'instant."}</p>
      )}

      {view?.usage && !streaming && (
        <p className={styles.foot}>
          {tokens.format(view.usage.inputTokens + view.usage.outputTokens)} tokens
          {view.elapsedMs !== null && ` · ${formatDuration(view.elapsedMs)}`}
        </p>
      )}
    </section>
  );
}

function TraceItem({ step, parallel }: { step: ToolStep; parallel: boolean }) {
  const code = step.status === "error" ? toolErrorCode(step.output) : null;
  const icon = step.status === "running" ? "" : step.status === "ok" ? "✓" : "!";
  return (
    <li className={`${styles.item} ${styles[step.status]}`}>
      <span className={styles.marker} aria-hidden="true">
        {icon}
      </span>
      {/* <details> : le détail (arguments, résultat) se déplie au clic, au clavier, sans JavaScript. */}
      {/* Une étape en erreur reste repliée : son CODE est affiché juste dessous, c'est l'info utile. */}
      <details className={styles.details}>
        <summary>
          <span className={styles.name}>{TOOL_LABEL[step.name] ?? step.name}</span>
          <span className={styles.meta}>
            {parallel && (
              <abbr className={styles.parallel} title="Exécuté en parallèle avec les autres outils du tour">
                ∥
              </abbr>
            )}
            tour {step.turn} ·{" "}
            {step.status === "running" ? "en cours" : step.durationMs !== undefined && formatDuration(step.durationMs)}
          </span>
        </summary>
        <p className={styles.label}>Arguments proposés par le modèle</p>
        <pre>{pretty(step.input)}</pre>
        {step.output !== undefined && (
          <>
            <p className={styles.label}>Résultat renvoyé au modèle</p>
            <pre>{pretty(step.output)}</pre>
          </>
        )}
      </details>
      {/* Le code d'erreur reste visible même replié : c'est l'information utile en un coup d'œil. */}
      {code && <p className={styles.code}>{code}</p>}
    </li>
  );
}