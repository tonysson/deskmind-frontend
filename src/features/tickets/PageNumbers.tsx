import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./PageNumbers.module.scss";

interface PageNumbersProps {
  page: number;
  pageCount: number;
  label: string; // « 1–7 sur 10 »
}

// ‹ 1 2 3 › : des LIENS qui ne changent que ?page=. Le ticket ouvert à côté reste ouvert.
export function PageNumbers({ page, pageCount, label }: PageNumbersProps) {
  return (
    <footer className={styles.footer}>
      <p>{label}</p>
      {pageCount > 1 && (
        <nav className={styles.pages} aria-label="Pages de la liste">
          <Arrow to={page - 1} disabled={page === 1} name="Page précédente" icon={ChevronLeft} />
          {visiblePages(page, pageCount).map((n, i) =>
            n === null ? (
              <span key={`gap-${i}`} className={styles.gap}>
                …
              </span>
            ) : (
              <Link
                key={n}
                to="."
                search={(prev) => ({ ...prev, page: n })}
                resetScroll={false} // on ne remonte pas le ticket qu'on est en train de lire
                className={n === page ? styles.current : undefined}
                activeProps={{}} // c'est NOUS qui disons quelle page est la bonne
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
              >
                {n}
              </Link>
            ),
          )}
          <Arrow to={page + 1} disabled={page === pageCount} name="Page suivante" icon={ChevronRight} />
        </nav>
      )}
    </footer>
  );
}

function Arrow({ to, disabled, name, icon: Icon }: { to: number; disabled: boolean; name: string; icon: typeof ChevronLeft }) {
  // Au bout : pas de lien du tout, donc rien à cliquer et rien à suivre au clavier.
  if (disabled) {
    return (
      <span className={styles.disabled} aria-hidden="true">
        <Icon size={18} />
      </span>
    );
  }
  return (
    <Link to="." search={(prev) => ({ ...prev, page: to })} resetScroll={false} aria-label={name}>
      <Icon size={18} aria-hidden="true" />
    </Link>
  );
}

// Cinq cases au plus, pour tenir dans la colonne : la première page, la dernière, et celle où on est. null = « … ».
// 5 pages : 1 2 3 4 5. 12 pages : 1 2 3 … 12, puis 1 … 6 … 12, puis 1 … 10 11 12.
function visiblePages(page: number, pageCount: number): (number | null)[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, null, pageCount];
  if (page >= pageCount - 2) return [1, null, pageCount - 2, pageCount - 1, pageCount];
  return [1, null, page, null, pageCount];
}