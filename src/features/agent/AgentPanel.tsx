import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { approvalKeys } from "../approvals/use-approvals";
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
    <details className={`${styles.step} ${styles[step.status]}`}>
      <summary>
        <span>{icon}</span>
        <span className={styles.stepName}>{TOOL_LABEL[step.name] ?? step.name}</span>
        <span className={styles.meta}>
          tour {step.turn}
          {step.durationMs !== undefined && ` · ${step.durationMs} ms`}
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

      {streaming && (
        <p className={styles.status}>
          {view?.phase === "tools" ? "Consultation des outils…" : view?.turn ? `L'assistant réfléchit (étape ${view.turn})…` : "Connexion…"}
        </p>
      )}

      {view && view.steps.length > 0 && (
        <div className={styles.steps}>
          {view.steps.map((step) => (
            <Step key={step.id} step={step} />
          ))}
        </div>
      )}

      {isError ? (
        <p className={styles.error}>{error.message}</p>
      ) : view?.phase === "done" ? (
        view.answer ? (
          <div className={styles.answer}>
            <p className={styles.label}>Réponse proposée (à relire avant envoi)</p>
            <p>{view.answer}</p>
          </div>
        ) : (
          <div className={styles.handoff}>
            {view.stopReason && view.stopReason !== "answered" && STOP_MESSAGE[view.stopReason]} À traiter par un agent.
          </div>
        )
      ) : (
        !streaming && view && <p className={styles.status}>Arrêté avant la fin.</p>
      )}

      {view?.usage && !streaming && (
        <p className={styles.meta}>
          {view.steps.length} appel(s) d'outils · {view.usage.inputTokens + view.usage.outputTokens} tokens
        </p>
      )}
    </section>
  );
}