import { Check, GitBranch } from "lucide-react";
import { PUBLICATION_HINT, PUBLICATION_LABEL, STATUS_LABEL } from "./format";
import type { DocumentStatus, Publication } from "./types";
import styles from "./DocumentBadges.module.scss";

// Où en est l'indexation : en file, en cours, indexé, en échec, refusé.
export function StatusBadge({ status }: { status: DocumentStatus }) {
  return <span className={`${styles.badge} ${styles.dot} ${styles[status]}`}>{STATUS_LABEL[status]}</span>;
}

// Est-ce que les réponses s'en servent : dépôt Git, à relire, publié.
export function PublicationBadge({ publication }: { publication: Publication }) {
  return (
    <span className={`${styles.badge} ${styles[publication] ?? ""}`} title={PUBLICATION_HINT[publication]}>
      {publication === "published" && <Check size={14} aria-hidden="true" />}
      {publication === "repository" && <GitBranch size={14} aria-hidden="true" />}
      {PUBLICATION_LABEL[publication]}
    </span>
  );
}