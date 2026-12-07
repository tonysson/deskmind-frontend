import type { Citation } from "./types";

export type Segment = { kind: "text"; value: string } | { kind: "cite"; n: number; citation: Citation };

const CITATION = /\[([^\]\s]+#\d+)\]/g; // [factura/cgv-abonnement-remboursement#4]

// Découpe la réponse en morceaux de texte et en renvois numérotés [1], [2]…
// Seuls les ids présents dans `citations` (vérifiés par le backend) deviennent des renvois ;
// les autres (citation inventée, ou réponse encore en cours) sont retirés du texte.
export function splitCitations(text: string, citations: Citation[]): Segment[] {
  const numberOf = new Map(citations.map((c, i) => [c.chunkId, i + 1]));
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(CITATION)) {
    if (match.index > last) segments.push({ kind: "text", value: text.slice(last, match.index) });
    const n = numberOf.get(match[1] ?? "");
    const citation = citations[(n ?? 0) - 1];
    if (n !== undefined && citation) segments.push({ kind: "cite", n, citation });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ kind: "text", value: text.slice(last) });
  return segments;
}