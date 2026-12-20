import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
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
import styles from "./Knowledge.module.scss";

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
      <h1>Bac à sable de la recherche</h1>
      <p className={styles.muted}>
        Une question, trois moteurs. Seuls les documents publiés sont cherchés, exactement comme pour /ask.
      </p>

      <form
        className={styles.sandboxForm}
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
      {result.data && <Comparison data={result.data} />}
    </>
  );
}

function Comparison({ data }: { data: SandboxComparison }) {
  // Survoler un chunk l'allume dans les AUTRES colonnes : on voit d'un coup d'œil où il est classé ailleurs.
  const [hovered, setHovered] = useState<string | null>(null);
  const ranks = ranksById(data.results);
  return (
    <>
      {/* L'embedding domine le temps : 1 appel réseau (souvent > 1 s) contre quelques dizaines de ms de SQL. */}
      <p className={styles.sandboxTiming}>
        1 embedding ({data.embeddingModel}) : {formatDuration(data.embeddingMs)} · puis 3 requêtes SQL en parallèle
      </p>
      <div className={styles.sandboxColumns}>
        {data.results.map((result) => (
          <section key={result.mode} className={styles.sandboxColumn} aria-label={MODE_INFO[result.mode].label}>
            <header>
              <h2>
                {MODE_INFO[result.mode].label} <code>{result.mode}</code>
              </h2>
              <p>
                {MODE_INFO[result.mode].hint} · {formatDuration(result.durationMs)}
              </p>
            </header>
            {result.hits.length === 0 ? (
              <p className={styles.empty}>Aucun résultat.</p>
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
      <p className={styles.muted}>
        Chaque moteur a sa propre échelle de score : compare les <strong>rangs</strong> d'une colonne à l'autre, jamais les scores.
      </p>
    </>
  );
}

function HitCard({
  hit,
  mode,
  elsewhere,
  highlighted,
  onHover,
}: {
  hit: SandboxHit;
  mode: SandboxMode;
  elsewhere: Partial<Record<SandboxMode, number>>;
  highlighted: boolean;
  onHover: (id: string | null) => void;
}) {
  // Les autres colonnes où ce chunk apparaît, avec son rang là-bas.
  const others = (Object.keys(elsewhere) as SandboxMode[]).filter((m) => m !== mode);
  return (
    <li
      className={highlighted ? `${styles.hit} ${styles.hitHighlighted}` : styles.hit}
      onMouseEnter={() => onHover(hit.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className={styles.hitTop}>
        <span className={styles.hitRank}>#{hit.rank}</span>
        <Link to="/knowledge/$documentId" params={{ documentId: hit.documentId }} className={styles.hitId}>
          {hit.id}
        </Link>
        <span className={styles.hitScore}>{hit.score.toFixed(mode === "hybrid" ? 4 : 3)}</span>
      </div>
      <p className={styles.hitSection}>{hit.section}</p>
      <p className={styles.hitExcerpt}>{hit.excerpt}</p>
      <p className={styles.hitElsewhere}>
        {others.length === 0
          ? `seulement ici`
          : others.map((m) => `${MODE_INFO[m].label} #${elsewhere[m]}`).join(" · ")}
      </p>
    </li>
  );
}