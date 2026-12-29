import type { ImageFacts } from "./use-attachments";
import styles from "./TicketAttachments.module.scss";

// 9.2b : ce que l'IA a lu dans une capture. React affiche du TEXTE : une image qui contiendrait du HTML n'exécute rien.
export function AttachmentFacts({ facts }: { facts: ImageFacts }) {
  const rows: [string, string | null][] = [
    ["Écran", facts.screen],
    ["Message", facts.errorMessage],
    ["Code", facts.errorCode],
    ["Références", facts.references.join(", ") || null],
  ];

  return (
    <div className={styles.facts}>
      <p>{facts.description}</p>
      <dl>
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      <p className={styles.source}>Lu par l'IA, à vérifier sur l'image</p>
    </div>
  );
}