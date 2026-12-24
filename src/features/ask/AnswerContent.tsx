import { Markdown } from "../../components/Markdown";
import { linkCitations, shortSection } from "./citations";
import { SourcePeek } from "./SourcePeek";
import type { Citation } from "./types";
import styles from "./Ask.module.scss";

interface Props {
  text: string;
  answered: boolean | null; // null = la réponse s'écrit encore
  citations: Citation[]; // vide tant que le done n'est pas arrivé
}

// 5.9c : le texte d'une réponse et ses sources. Sorti d'AskAnswer pour servir deux fois :
// une réponse en direct, et une réponse relue dans l'historique. Les deux ont exactement le même aspect.
export function AnswerContent({ text, answered, citations }: Props) {
  // « Je ne sais pas » : un état à part entière, pas une erreur.
  if (answered === false) {
    return (
      <div className={styles.noAnswer}>
        <p>{text}</p>
      </div>
    );
  }
  if (!text) return null;

  return (
    <>
      <div className={styles.answer}>
        <Markdown
          text={linkCitations(text, citations)}
          renderCitation={(n) => {
            const citation = citations[n - 1];
            return citation ? <SourcePeek n={n} citation={citation} /> : null;
          }}
        />
      </div>
      {citations.length > 0 && (
        <>
          <p className={styles.sourcesLabel}>Sources</p>
          <ol className={styles.sources}>
            {citations.map((c) => (
              <li key={c.chunkId}>
                <strong>{c.title}</strong>
                {shortSection(c) && <span className={styles.section}>{shortSection(c)}</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}