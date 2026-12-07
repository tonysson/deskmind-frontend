import type { AgentStreamEvent, AgentView } from "./types";

export const initialAgentView: AgentView = { phase: "waiting", turn: 0, steps: [], answer: null, stopReason: null, usage: null };

// Fonction PURE : (état, événement) → nouvel état. Même principe que pour /ask.
export function agentReducer(view: AgentView, event: AgentStreamEvent): AgentView {
  switch (event.type) {
    case "status":
      return { ...view, phase: "thinking", turn: event.turn };
    case "tool_call":
      // L'outil est annoncé AVANT d'être exécuté : on l'affiche tout de suite, « en cours ».
      return {
        ...view,
        phase: "tools",
        steps: [...view.steps, { id: event.id, turn: event.turn, name: event.name, input: event.input, status: "running" }],
      };
    case "tool_result":
      // On retrouve l'étape par son id (les outils d'un même tour tournent en parallèle).
      return {
        ...view,
        steps: view.steps.map((s) =>
          s.id === event.id ? { ...s, status: event.isError ? "error" : "ok", output: event.output, durationMs: event.durationMs } : s,
        ),
      };
    case "done":
      return { ...view, phase: "done", answer: event.answer, stopReason: event.stopReason, usage: event.usage };
    case "error":
      return view; // jamais atteint : le hook transforme "error" en exception
  }
}