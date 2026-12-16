import type { ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./Markdown.module.scss";

interface Props {
  text: string;
  // Comment afficher le renvoi n° n (un lien Markdown "#cite-n", voir linkCitations). Absent : pas de renvois.
  renderCitation?: (n: number) => ReactNode;
}

const CITE = /^#cite-(\d+)$/;

// Le texte vient d'un LLM : c'est une donnée NON FIABLE (un document piégé peut l'avoir influencé).
// Ce composant affiche du Markdown SANS jamais exécuter ni charger quoi que ce soit :
//  - pas de HTML brut (skipHtml) : « <img onerror=…> » reste du texte ignoré ;
//  - URL filtrées (defaultUrlTransform) : « javascript: » et compagnie sont vidés ;
//  - pas d'images : une image se charge TOUTE SEULE, elle pourrait envoyer des données à un tiers (RT-18) ;
//  - liens externes ouverts dans un nouvel onglet, sans transmettre notre page (noopener, noreferrer).
// C'est une 2ᵉ couche : le backend filtre déjà la sortie (output-policy.ts). On ne compte pas sur une seule.
export function Markdown({ text, renderCitation }: Props) {
  const components: Components = {
    a: ({ href, children }) => {
      const cite = href?.match(CITE);
      if (cite && renderCitation) return <>{renderCitation(Number(cite[1]))}</>;
      if (!href) return <>{children}</>;
      return (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow">
          {children}
        </a>
      );
    },
    img: ({ alt }) => <span className={styles.muted}>[image non affichée{alt ? ` : ${alt}` : ""}]</span>,
  };

  return (
    <div className={styles.markdown}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={defaultUrlTransform} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}