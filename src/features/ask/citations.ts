import type { Citation } from "./types";

const CITATION = /\[([^\]\s]+#\d+)\]/g; // [factura/cgv-abonnement-remboursement#4]

// Remplace chaque marqueur [id] par un lien Markdown numéroté [1](#cite-1), que <Markdown> affiche en renvoi.
// Seuls les ids présents dans `citations` (vérifiés par le backend) deviennent des renvois ;
// les autres (citation inventée, ou réponse encore en cours) sont retirés du texte.
export function linkCitations(text: string, citations: Citation[]): string {
  const numberOf = new Map(citations.map((c, i) => [c.chunkId, i + 1]));
  return text.replace(CITATION, (_marker, id: string) => {
    const n = numberOf.get(id);
    return n === undefined ? "" : `[${n}](#cite-${n})`;
  });
}

// Le dernier morceau du chemin de section (« Art. 7 > 7.3 Double prélèvement » → « 7.3 Double prélèvement »).
export function shortSection(citation: Citation): string | null {
  const last = citation.section.split(" > ").at(-1) ?? "";
  return last && last !== citation.title ? last : null;
}