// Le contrat de POST /tickets/:id/assist, vu du front (recopié du backend : deux projets séparés).
export type AgentStopReason = "answered" | "max_turns" | "budget_exceeded" | "truncated" | "llm_stopped";

export interface AgentToolCall {
  turn: number;
  name: string;
  input: unknown;
  output: string;
  isError: boolean;
  durationMs: number;
}

export type AgentStreamEvent =
  | { type: "status"; status: "thinking" | "reviewing"; turn: number }
  | { type: "text_delta"; turn: number; text: string } // 4.5b : texte PROVISOIRE du tour en cours
  | { type: "tool_call"; id: string; turn: number; name: string; input: unknown }
  | { type: "tool_result"; id: string; turn: number; name: string; output: string; isError: boolean; durationMs: number }
  | {
      type: "done";
      stopReason: AgentStopReason;
      answer: string | null;
      toolCalls: AgentToolCall[];
      turns: number;
      usage: { inputTokens: number; outputTokens: number };
      answerId?: string; // 9.5b : pour noter cette réponse. Absent si elle n'a pas pu être enregistrée
    }
  | { type: "error"; message: string };

// Une étape affichée : un appel d'outil, d'abord « en cours », puis terminé.
export interface ToolStep {
  id: string;
  turn: number;
  name: string;
  input: unknown;
  status: "running" | "ok" | "error";
  output?: string;
  durationMs?: number;
}

export interface AgentView {
  phase: "waiting" | "thinking" | "tools" | "writing" | "reviewing" | "done";
  turn: number;
  steps: ToolStep[];
  liveText: string; // le texte qui s'écrit (tour en cours). Provisoire : remplacé par answer au done
  answer: string | null;
  answerId: string | null; // 9.5b
  stopReason: AgentStopReason | null;
  usage: { inputTokens: number; outputTokens: number } | null;
  elapsedMs: number | null; // mesuré par le FRONT : ce que l'utilisateur a réellement attendu
}

// Ce que le reducer reçoit : les événements du backend, plus un événement ajouté par le front.
// On ne modifie pas le contrat du backend pour une mesure qui n'appartient qu'à l'écran.
export type AgentViewEvent = AgentStreamEvent | { type: "elapsed"; ms: number };