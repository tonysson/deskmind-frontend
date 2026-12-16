import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { CopyButton } from "../../components/CopyButton";
import { Markdown } from "../../components/Markdown";
import { approvalKeys } from "../approvals/use-approvals";
import { formatDuration, groupByTurn, splitAgentAnswer, type TurnGroup } from "./agent-format";
import type { AgentStopReason, ToolStep } from "./types";
import { useAgentStream } from "./use-agent-stream";
import styles from "./Agent.module.scss";

// Des libellés pour l'humain : l'agent du support ne lit pas les noms de fonctions.
const TOOL_LABEL: Record<string, string> = {
  getCustomerAccount: "Compte client (CRM)",
  getInvoices: "Factures",
  searchKnowledge: "Recherche dans la documentation",
  computeRefund: "Calcul du remboursement (CGV)",
  proposeRefund: "Demande de remboursement (à valider)",
};

// Quand la boucle n'aboutit pas, on dit POURQUOI, et on ne montre aucune réponse partielle.
const STOP_MESSAGE: Record<Exclude<AgentStopReason, "answered">, string> = {
  max_turns: "L'assistant n'a pas conclu dans le nombre d'étapes autorisé.",
  budget_exceeded: "Le budget de ce ticket est épuisé.",
  truncated: "La réponse a été coupée.",
  llm_stopped: "L'assistant s'est arrêté sans répondre.",
};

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

function Step({ step }: { step: ToolStep }) {
  const icon = step.status === "running" ? "⏳" : step.status === "ok" ? "✓" : "⚠️";
  return (
    // <details> : repliable sans une ligne de JavaScript, accessible au clavier.
    // Une étape en erreur s'ouvre d'elle-même : c'est celle que l'humain doit lire.
    <details className={`${styles.step} ${styles[step.status]}`} open={step.status === "error" || undefined}>
      <summary>
        <span aria-hidden="true">{icon}</span>
        <span className={styles.stepName}>{TOOL_LABEL[step.name] ?? step.name}</span>
        <span className={styles.meta}>
          {step.status === "running" ? "en cours…" : step.durationMs !== undefined && formatDuration(step.durationMs)}
          {step.status === "error" && " · erreur"}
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
  );
}

// Un tour de la boucle : « le modèle a demandé ces outils, puis a relu leurs résultats ».
function Turn({ group }: { group: TurnGroup }) {
  const parallel = group.steps.length > 1;
  return (
    <li className={styles.turn}>
      <p className={styles.turnHead}>
        Tour {group.turn}
        {parallel && <span className={styles.badge}>{group.steps.length} outils en parallèle</span>}
      </p>
      <div className={styles.turnSteps}>
        {group.steps.map((step) => (
          <Step key={step.id} step={step} />
        ))}
      </div>
    </li>
  );
}

// La réponse finale : l'analyse pour l'agent, le brouillon pour le client (copiable).
// streaming : le texte s'écrit encore. On le montre, mais sans bouton Copier (on ne copie pas un texte inachevé).
function AgentAnswer({ answer, streaming = false }: { answer: string; streaming?: boolean }) {
  const { analysis, draft } = splitAgentAnswer(answer);
  if (!draft && streaming && analysis) {
    // L'analyse s'écrit, le brouillon n'a pas encore commencé.
    return (
      <div className={styles.analysis}>
        <p className={styles.label}>Analyse (pour toi, pas pour le client)</p>
        <Markdown text={analysis} />
      </div>
    );
  }
  if (!draft) {
    // Format non respecté : on montre tout, sans rien deviner.
    return (
      <div className={styles.answer}>
        <div className={styles.answerHead}>
          <p className={styles.label}>Réponse proposée (à relire avant envoi)</p>
          {!streaming && <CopyButton text={answer} />}
        </div>
        <Markdown text={answer} />
      </div>
    );
  }
  return (
    <>
      {analysis && (
        <div className={styles.analysis}>
          <p className={styles.label}>Analyse (pour toi, pas pour le client)</p>
          <Markdown text={analysis} />
        </div>
      )}
      <div className={styles.answer}>
        <div className={styles.answerHead}>
          <p className={styles.label}>Brouillon pour le client (à relire avant envoi)</p>
          {!streaming && <CopyButton text={draft} label="Copier le brouillon" />}
        </div>
        <Markdown text={draft} />
      </div>
    </>
  );
}

function statusText(phase: string | undefined, turn: number | undefined): string {
  if (phase === "tools") return "Consultation des outils…";
  if (phase === "writing") return "L'assistant écrit…";
  if (turn) return `L'assistant réfléchit (tour ${turn})…`;
  return "Connexion…";
}

export function AgentPanel({ ticketId }: { ticketId: string }) {
  const { data, error, isError, isFetching, start, stop } = useAgentStream(ticketId);
  const view = data;
  const streaming = isFetching;
  const queryClient = useQueryClient();

  // L'assistant a peut-être créé une demande (proposeRefund) : les listes de demandes en cache sont périmées.
  // Le cache de TanStack Query est le LIEN entre deux fonctionnalités qui ne se connaissent pas.
  const proposed = view?.phase === "done" && view.steps.some((s) => s.name === "proposeRefund" && s.status === "ok");
  useEffect(() => {
    if (proposed) void queryClient.invalidateQueries({ queryKey: approvalKeys.all });
  }, [proposed, queryClient]);

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <h2>Assistant IA</h2>
        {streaming ? <button onClick={stop}>■ Stop</button> : <button onClick={start}>{view ? "Relancer" : "Assister"}</button>}
      </div>

      {/* aria-live : le lecteur d'écran annonce les changements de statut, sans que l'utilisateur bouge. */}
      <p className={styles.status} aria-live="polite">
        {streaming ? statusText(view?.phase, view?.turn) : ""}
      </p>

      {view && view.steps.length > 0 && (
        <ol className={styles.turns} aria-label="Étapes de l'assistant">
          {groupByTurn(view.steps).map((group) => (
            <Turn key={group.turn} group={group} />
          ))}
        </ol>
      )}

      {/* Pendant le flux : le texte provisoire, découpé Analyse / Brouillon dès que les titres arrivent. */}
      {streaming && view?.liveText && <AgentAnswer answer={view.liveText} streaming />}

      {isError ? (
        <ErrorPanel error={error} onRetry={start} />
      ) : view?.phase === "done" ? (
        view.answer ? (
          <AgentAnswer answer={view.answer} />
        ) : (
          <div className={styles.handoff}>
            {view.stopReason && view.stopReason !== "answered" && STOP_MESSAGE[view.stopReason]} À traiter par un agent.
          </div>
        )
      ) : (
        !streaming && view && <p className={styles.status}>Arrêté avant la fin.</p>
      )}

      {view?.usage && !streaming && (
        <p className={styles.footer}>
          {view.turn} tour(s) · {view.steps.length} outil(s) · {tokens.format(view.usage.inputTokens + view.usage.outputTokens)} tokens
          {view.elapsedMs !== null && ` · ${formatDuration(view.elapsedMs)}`}
        </p>
      )}
    </section>
  );
}