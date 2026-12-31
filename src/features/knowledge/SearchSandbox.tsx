import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { useRef, useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Skeleton } from "../../components/Skeleton";
import { formatDuration } from "./format";
import {
  MODE_INFO,
  ranksById,
  SANDBOX_QUERY_MAX,
  sandboxQuery,
  type SandboxComparison,
  type SandboxHit,
  type SandboxMode,
  type SandboxScope,
  type SandboxSearch,
} from "./search-sandbox";
import styles from "./SearchSandbox.module.scss";

// 5.4c-2 : le bac à sable. UNE question, les 5 résultats de chaque moteur côte à côte.
// Il ne voit que les documents PUBLIÉS, comme /ask : c'est « ce que le modèle recevrait ».
// 5.4c-2 (retour de Teyi) : la recherche LANCÉE vient de l'URL ; le champ garde le brouillon en cours de frappe.
export function SearchSandbox({ search }: { search: SandboxSearch }) {
  const navigate = useNavigate({ from: "/knowledge/sandbox" });
  const [query, setQuery] = useState(search.q);
  const [scope, setScope] = useState<SandboxScope>(search.scope);
  const result = useQuery(sandboxQuery(search));
  const trimmed = query.trim();

  return (
    <>
      <Link to="/knowledge" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Base de connaissances
      </Link>
      <h1 className={styles.title}>Bac à sable de la recherche</h1>
      <p className={styles.muted}>Une question, trois moteurs de recherche. Seuls les documents publiés sont cherchés.</p>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          // Lancer = changer l'URL. La query (clé = question + mode) suit, et sert le cache si on l'a déjà posée.
          if (trimmed) void navigate({ search: { q: trimmed, scope } });
        }}
      >
        <label htmlFor="sandbox-query" className="visually-hidden">
          Question
        </label>
        <input
          id="sandbox-query"
          type="search"
          value={query}
          maxLength={SANDBOX_QUERY_MAX}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex. : J'ai été prélevé deux fois, sous quel délai suis-je remboursé ?"
        />
        {/* « Voir comme un client » : la même policy que /ask, qui peut restreindre l'audience, jamais l'élargir. */}
        <select value={scope} onChange={(e) => setScope(e.target.value as SandboxScope)} aria-label="Voir comme">
          <option value="all">Voir comme un agent</option>
          <option value="public">Voir comme un client</option>
        </select>
        <button type="submit" className="button-primary" disabled={!trimmed || result.isFetching}>
          {result.isFetching ? "Recherche…" : "Comparer"}
        </button>
      </form>

      {result.isError && <ErrorPanel error={result.error} onRetry={() => result.refetch()} />}
      {result.data ? (
        <Comparison data={result.data} />
      ) : result.isFetching ? (
        <Skeleton label="Recherche en cours…" rows={9} />
      ) : (
        !result.isError && (
          <div className={styles.start}>
            <FlaskConical size={32} aria-hidden="true" />
            <p>Pose une question de client : tu verras les passages que chaque moteur trouve, et dans quel ordre.</p>
          </div>
        )
      )}
    </>
  );
}

function Comparison({ data }: { data: SandboxComparison }) {
  // Survoler un chunk l'allume dans les AUTRES colonnes : on voit d'un coup d'œil où il est classé ailleurs.
  const [hovered, setHovered] = useState<string | null>(null);
  const ranks = ranksById(data.results);

  // Téléphone : un moteur à la fois. Les onglets et le doigt font défiler la même zone, donc c'est
  // SA position qui dit quel onglet est choisi : les deux ne peuvent pas se contredire.
  const columns = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const lastColumn = data.results.length - 1;
  const showColumn = (index: number) => {
    const el = columns.current;
    el?.scrollTo({ left: ((el.scrollWidth - el.clientWidth) / lastColumn) * index });
  };
  const onScroll = () => {
    const el = columns.current;
    if (!el || el.scrollWidth <= el.clientWidth) return; // bureau : tout est visible, rien ne défile
    setShown(Math.round((el.scrollLeft / (el.scrollWidth - el.clientWidth)) * lastColumn));
  };

  return (
    <>
      <div className={styles.tabs} role="group" aria-label="Moteur affiché">
        {data.results.map((result, i) => (
          <button key={result.mode} type="button" aria-pressed={i === shown} onClick={() => showColumn(i)}>
            {MODE_INFO[result.mode].label}
          </button>
        ))}
      </div>
      <div className={styles.columns} ref={columns} onScroll={onScroll}>
        {data.results.map((result) => (
          <section
            key={result.mode}
            className={result.mode === "hybrid" ? `${styles.column} ${styles.columnUsed}` : styles.column}
            aria-label={MODE_INFO[result.mode].label}
          >
            <header>
              <h2>
                <span className={styles.columnName}>{MODE_INFO[result.mode].label}</span>
                {result.mode === "hybrid" && <span className={styles.usedTag}>utilisé pour répondre</span>}
              </h2>
              <span className={styles.duration}>{formatDuration(result.durationMs)}</span>
              <p>{MODE_INFO[result.mode].hint}</p>
            </header>
            {result.hits.length === 0 ? (
              <p className={styles.none}>Aucun résultat.</p>
            ) : (
              <ol>
                {result.hits.map((hit) => (
                  <HitCard
                    key={hit.id}
                    hit={hit}
                    mode={result.mode}
                    elsewhere={ranks.get(hit.id) ?? {}}
                    highlighted={hovered === hit.id}
                    onHover={setHovered}
                  />
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
      {/* L'embedding domine le temps : 1 appel réseau (souvent > 1 s) contre quelques dizaines de ms de SQL. */}
      <p className={styles.footnote}>
        Compare les <strong>rangs</strong> d'un moteur à l'autre, jamais les scores : chacun a sa propre échelle. L'embedding de la question
        ({data.embeddingModel}) a pris {formatDuration(data.embeddingMs)}, avant les trois recherches.
      </p>
    </>
  );
}

interface HitCardProps {
  hit: SandboxHit;
  mode: SandboxMode;
  elsewhere: Partial<Record<SandboxMode, number>>;
  highlighted: boolean;
  onHover: (id: string | null) => void;
}

function HitCard({ hit, mode, elsewhere, highlighted, onHover }: HitCardProps) {
  // Le dernier morceau du chemin : « Conditions générales > Article 5 - Paiement » donne « Article 5 - Paiement ».
  // Le nom du document est déjà écrit juste dessous.
  const title = hit.section.split(" > ").at(-1) || hit.title;
  // Les autres colonnes où ce chunk apparaît, avec son rang là-bas.
  const others = (Object.keys(elsewhere) as SandboxMode[]).filter((m) => m !== mode);
  return (
    <li
      className={highlighted ? `${styles.hit} ${styles.hitHighlighted}` : styles.hit}
      onMouseEnter={() => onHover(hit.id)}
      onMouseLeave={() => onHover(null)}
    >
      <span className={hit.rank === 1 ? `${styles.rank} ${styles.rankFirst}` : styles.rank}>{hit.rank}</span>
      <div>
        <Link to="/knowledge/$documentId" params={{ documentId: hit.documentId }} className={styles.hitTitle}>
          {title}
        </Link>
        {title !== hit.title && <p className={styles.hitSource}>{hit.title}</p>}
        <p className={styles.excerpt}>{hit.excerpt}</p>
        <p className={styles.hitFoot}>
          {others.length === 0
            ? "Trouvé seulement ici"
            : others.map((m) => (
                <span key={m} className={styles.elsewhere}>
                  {MODE_INFO[m].label} n° {elsewhere[m]}
                </span>
              ))}
          <span className={styles.score}>score {hit.score.toLocaleString("fr-FR", { maximumFractionDigits: mode === "hybrid" ? 4 : 3 })}</span>
        </p>
      </div>
    </li>
  );
}