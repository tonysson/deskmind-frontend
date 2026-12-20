import { Upload } from "lucide-react";
import type { Audience } from "./types";
import type { DocumentUpload, UploadState } from "./use-document-upload";
import { MAX_FILES_PER_DROP } from "./upload-rules";
import styles from "./Knowledge.module.scss";

const STATE_LABEL: Record<UploadState, string> = {
  sending: "Envoi…",
  queued: "Reçu, en file d'indexation",
  unchanged: "Déjà à jour (même contenu)",
  rejected: "Refusé",
};

// Une classe par état (bordure colorée). Noms distincts des badges de statut (.queued…) du même fichier SCSS.
const STATE_CLASS: Record<UploadState, string> = {
  sending: styles.lineSending ?? "",
  queued: styles.lineQueued ?? "",
  unchanged: styles.lineUnchanged ?? "",
  rejected: styles.lineRejected ?? "",
};

// 5.2b : la zone de dépôt. 5.2e : purement visuelle, la logique vient de useDocumentUpload (partagée avec
// le bouton de l'en-tête). On peut glisser des fichiers dessus, ou cliquer sur le lien.
export function DocumentDropZone({ upload }: { upload: DocumentUpload }) {
  const { getRootProps, getInputProps, isDragActive, isDragReject, open, lines, clearLines, sending, audience, setAudience } = upload;
  const zoneClass = [styles.dropzone, isDragActive && styles.dragging, isDragReject && styles.dragReject].filter(Boolean).join(" ");

  return (
    <section className={styles.upload} aria-label="Importer des documents">
      <div {...getRootProps({ className: zoneClass })}>
        <input {...getInputProps()} />
        <span className={styles.dropIcon} aria-hidden="true">
          <Upload size={22} />
        </span>
        <div className={styles.dropText}>
          <p className={styles.dropTitle}>{isDragActive ? "Lâche les fichiers ici" : "Glisse tes fichiers Markdown ou PDF ici"}</p>
          <p className={styles.muted}>
            ou{" "}
            {/* Un vrai BOUTON (stylé en lien) : il est atteignable au clavier et annoncé comme un bouton. */}
            <button type="button" className={styles.inlineLink} onClick={open}>
              parcours ton ordinateur
            </button>{" "}
            : ils seront découpés en chunks et indexés automatiquement.
          </p>
        </div>
        <ul className={styles.chips} aria-label="Règles d'import">
          <li>.md ou .pdf</li>
          <li>10 Mo max</li>
          <li>{MAX_FILES_PER_DROP} fichiers max</li>
        </ul>
      </div>

      {/* 5.3c-2 : un PDF n'a pas d'en-tête qui dit qui peut le lire. C'est l'admin qui choisit, ici. */}
      <label className={styles.audience}>
        Les PDF importés seront visibles par
        <select value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
          <option value="internal">les agents du support seulement</option>
          <option value="public">les agents et les clients</option>
        </select>
      </label>

      {lines.length > 0 && (
        // aria-live : chaque changement d'état (Envoi… → Reçu) est annoncé aux lecteurs d'écran.
        <ul className={styles.uploads} aria-live="polite">
          {lines.map((line) => (
            <li key={line.key} className={STATE_CLASS[line.state]}>
              <span className={styles.filename}>{line.name}</span>
              <span className={styles.uploadState}>{STATE_LABEL[line.state]}</span>
              {line.message && <span className={styles.meta}>{line.message}</span>}
            </li>
          ))}
        </ul>
      )}
      {lines.length > 0 && !sending && (
        <button type="button" className={styles.clear} onClick={clearLines}>
          Effacer le suivi des envois
        </button>
      )}
    </section>
  );
}