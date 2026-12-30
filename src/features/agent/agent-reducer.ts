import type { AgentView, AgentViewEvent } from "./types";

export const initialAgentView: AgentView = { phase: "waiting", turn: 0, steps: [], liveText: "", answer: null, answerId: null, stopReason: null, usage: null, elapsedMs: null };

// Fonction PURE : (état, événement) → nouvel état. Même principe que pour /ask.
export function agentReducer(view: AgentView, event: AgentViewEvent): AgentView {
  switch (event.type) {
    case "status":
      // 9.4a-3 : le relecteur lit la réponse. Elle reste à l'écran : le plus souvent, elle ne changera pas.
      if (event.status === "reviewing") return { ...view, phase: "reviewing" };
      // Nouveau tour : le texte du tour précédent (s'il y en avait) n'était pas la réponse.
      return { ...view, phase: "thinking", turn: event.turn, liveText: "" };
    case "text_delta":
      // On ne sait pas encore si ce tour donnera la réponse ou des appels d'outils : on affiche quand même.
      return event.turn === view.turn ? { ...view, phase: "writing", liveText: view.liveText + event.text } : view;
    case "tool_call":
      // L'outil est annoncé AVANT d'être exécuté : on l'affiche tout de suite, « en cours ».
      return {
        ...view,
        phase: "tools",
        liveText: "", // le texte de ce tour n'était qu'un préambule (« Je vais vérifier… ») : il s'efface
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
      // Le done FAIT FOI : sa réponse a passé le contrôle de sortie du backend, pas les morceaux.
      return { ...view, phase: "done", liveText: "", answer: event.answer, answerId: event.answerId ?? null, stopReason: event.stopReason, usage: event.usage };
    case "elapsed":
      return { ...view, elapsedMs: event.ms };
    case "error":
      return view; // jamais atteint : le hook transforme "error" en exception
  }
}