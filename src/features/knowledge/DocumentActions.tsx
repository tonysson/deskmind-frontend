import { Trash2 } from "lucide-react";
import { useState } from "react";
import { describeError } from "../../lib/describe-error";
import type { KnowledgeDocument } from "./types";
import { useDeleteDocument, usePublishDocument } from "./use-document-actions";
import styles from "./Knowledge.module.scss";

// Pourquoi on ne peut pas (encore) publier : on le DIT au lieu de cacher le bouton sans explication.
function publishHint(doc: KnowledgeDocument): string | null {
  if (doc.publication !== "pending_review" || doc.canPublish) return null;
  if (doc.status !== "indexed") return "Publiable une fois indexé";
  return "Un autre admin doit le publier"; // tu l'as importé toi-même : les 4 yeux
}

// 5.2c : les actions d'une ligne. canPublish vient du SERVEUR : le cacher ne protège rien,
// l'API revérifie tout au clic (rôle, 4 yeux, statut, version). 5.2e : la poubelle de la maquette.
export function DocumentActions({ doc }: { doc: KnowledgeDocument }) {
  const publish = usePublishDocument();
  const remove = useDeleteDocument();
  // Suppression en DEUX clics : le 1er arme, le 2e confirme. Pas de window.confirm() (bloquant, non stylable).
  const [confirming, setConfirming] = useState(false);
  const busy = publish.isPending || remove.isPending;
  const hint = publishHint(doc);
  const error = publish.error ?? remove.error;

  return (
    <div className={styles.actions}>
      {doc.canPublish && (
        <button type="button" className="button-primary" disabled={busy} onClick={() => publish.mutate(doc.id)}>
          {publish.isPending ? "Publication…" : "Publier"}
        </button>
      )}
      {hint && <span className={styles.hint}>{hint}</span>}

      {confirming ? (
        <span className={styles.confirm} role="group" aria-label={`Confirmer la suppression de ${doc.filename}`}>
          <button type="button" className={styles.danger} disabled={busy} onClick={() => remove.mutate(doc.id, { onSettled: () => setConfirming(false) })}>
            {remove.isPending ? "Suppression…" : "Oui, supprimer"}
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)}>
            Annuler
          </button>
          {/* Un document du dépôt Git reviendrait au prochain kb:import : on prévient. */}
          {doc.origin === "repository" && <span className={styles.hint}>Il reviendra au prochain kb:import.</span>}
        </span>
      ) : (
        // Une icône seule : son NOM est donné par aria-label (et title, pour l'infobulle à la souris).
        <button
          type="button"
          className={styles.iconButton}
          disabled={busy}
          onClick={() => setConfirming(true)}
          aria-label={`Supprimer ${doc.filename}`}
          title="Supprimer"
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      )}

      {/* 403 (4 yeux), 409 (déjà publié, réimporté entre-temps) : la phrase vient du serveur. */}
      {error && (
        <p className={styles.error} role="alert">
          {describeError(error).detail}
        </p>
      )}
    </div>
  );
}