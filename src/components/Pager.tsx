import type { ReactNode } from "react";
import styles from "./Pager.module.scss";

// 5.2d-2 : le pied de liste commun à toutes les listes paginées par curseur (documents, validations…).
// « Affichage de 11–20 sur 42 demandes » + Précédent / Suivant.
//
// Pager ne connaît pas les routes : c'est la page qui fabrique le lien (renderLink), parce que chaque route
// a ses propres paramètres d'URL (filter, q, status…) et que TanStack Router les vérifie au typage.
export interface PagerProps {
  offset: number; // combien d'éléments AVANT cette page (vient du serveur)
  count: number; // combien sur cette page
  total: number;
  noun: readonly [singular: string, plural: string];
  prevCursor: string | null;
  nextCursor: string | null;
  renderLink: (direction: "before" | "after", cursor: string, link: { className: string | undefined; children: ReactNode }) => ReactNode;
}

function Disabled({ children }: { children: ReactNode }) {
  // Pas de lien du tout (et non un lien désactivé) : rien à cliquer, rien à suivre au clavier.
  return (
    <span className={`${styles.pageButton} ${styles.disabled}`} aria-disabled="true">
      {children}
    </span>
  );
}

export function Pager({ offset, count, total, noun, prevCursor, nextCursor, renderLink }: PagerProps) {
    // Tout tient sur une seule page : pas de pied. On décide avec les CURSEURS, pas avec un nombre d'éléments.
  if (!prevCursor && !nextCursor) return null;
  return (
    <footer className={styles.pagerFooter}>
      <p>
        {count === 0 ? (
          <>Aucun élément sur cette page</>
        ) : (
          <>
            Affichage de{" "}
            <b>
              {offset + 1}–{offset + count}
            </b>{" "}
            sur {total} {total > 1 ? noun[1] : noun[0]}
          </>
        )}
      </p>
      <nav className={styles.pager} aria-label="Pagination">
        {prevCursor ? renderLink("before", prevCursor, { className: styles.pageButton, children: "Précédent" }) : <Disabled>Précédent</Disabled>}
        {nextCursor ? renderLink("after", nextCursor, { className: styles.pageButton, children: "Suivant" }) : <Disabled>Suivant</Disabled>}
      </nav>
    </footer>
  );
}