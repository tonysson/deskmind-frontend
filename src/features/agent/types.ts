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
  | { type: "status"; status: "thinking"; turn: number }
  | { type: "tool_call"; id: string; turn: number; name: string; input: unknown }
  | { type: "tool_result"; id: string; turn: number; name: string; output: string; isError: boolean; durationMs: number }
  | {
      type: "done";
      stopReason: AgentStopReason;
      answer: string | null;
      toolCalls: AgentToolCall[];
      turns: number;
      usage: { inputTokens: number; outputTokens: number };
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
  phase: "waiting" | "thinking" | "tools" | "done";
  turn: number;
  steps: ToolStep[];
  answer: string | null;
  stopReason: AgentStopReason | null;
  usage: { inputTokens: number; outputTokens: number } | null;
}