import { Link, useNavigate } from "@tanstack/react-router";
import { FileText, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Pager } from "../../components/Pager";
import { PersonEmail } from "../../components/PersonEmail";
import { Skeleton } from "../../components/Skeleton";
import { formatDateTime } from "../../lib/format-date";
import { useDebouncedValue } from "../../lib/use-debounced-value";
import { DocumentActions } from "./DocumentActions";
import { PublicationBadge, StatusBadge } from "./DocumentBadges";
import { FILTER_LABEL } from "./format";
import type { KnowledgeSearch } from "./knowledge-search";
import { DOCUMENT_FILTERS, type DocumentFilter, type KnowledgeDocument } from "./types";
import { useDocuments } from "./use-documents";
import styles from "./Documents.module.scss";

// Une ligne du tableau, ou une carte si la place manque : c'est le SCSS qui choisit.
function DocumentRow({ doc }: { doc: KnowledgeDocument }) {
  return (
    <tr className={styles.row}>
      <th scope="row">
        <div className={styles.docCell}>
          {/* Icône teintée pour un document importé par le web, grise pour le dépôt Git. */}
          <span className={`${styles.fileIcon} ${doc.origin === "upload" ? styles.fileIconUpload : ""}`} aria-hidden="true">
            <FileText size={18} />
          </span>
          <span>
            {/* 5.4b : le nom ouvre l'explorateur de chunks (ce que le modèle lira). */}
            <Link to="/knowledge/$documentId" params={{ documentId: doc.id }} className={styles.filename}>
              {doc.filename}
            </Link>
            <span className={styles.id}>{doc.id}</span>
          </span>
        </div>
      </th>
      <td>
        <StatusBadge status={doc.status} />
        {(doc.status === "failed" || doc.status === "rejected") && doc.error && <p className={styles.error}>{doc.error}</p>}
      </td>
      <td className={`${styles.number} ${doc.chunkCount === null ? styles.noChunks : ""}`}>{doc.chunkCount ?? "–"}</td>
      <td>
        <PublicationBadge publication={doc.publication} />
        {doc.publishedBy && (
          <span className={styles.by}>
            par <PersonEmail email={doc.publishedByEmail} />
          </span>
        )}
        {/* 5.5d : visible dès la liste, pour que le relecteur sache où regarder avant d'ouvrir le document. */}
        {doc.review && doc.review.flags.length > 0 && <span className={styles.reviewCount}>{doc.review.flags.length} à vérifier</span>}
      </td>
      <td className={styles.updated}>
        <span className={styles.date}>{formatDateTime(doc.updatedAt)}</span>
        {/* Un document du dépôt Git n'a pas été importé par une personne : la pastille « Dépôt Git » le dit déjà. */}
        {doc.origin === "upload" && (
          <span className={styles.by}>
            <PersonEmail email={doc.uploadedByEmail} />
          </span>
        )}
      </td>
      <td className={styles.actionsCell}>
        <DocumentActions doc={doc} />
      </td>
    </tr>
  );
}

// La recherche : on tape librement, l'URL (donc la requête) ne change qu'après 300 ms de pause.
function SearchBox({ value }: { value: string }) {
  const navigate = useNavigate({ from: "/knowledge" });
  const [text, setText] = useState(value);
  const debounced = useDebouncedValue(text, 300);

  useEffect(() => {
    if (debounced.trim() === value.trim()) return;
    // Nouvelle recherche = retour à la PREMIÈRE page (on oublie le curseur). replace : pas une entrée
    // d'historique par mot tapé, sinon le bouton Précédent du navigateur rejouerait chaque lettre.
    void navigate({ search: (prev) => ({ ...prev, q: debounced.trim(), after: undefined, before: undefined }), replace: true });
  }, [debounced, value, navigate]);

  return (
    <label className={styles.search}>
      <Search size={18} aria-hidden="true" />
      <span className="visually-hidden">Rechercher un document</span>
      <input type="search" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder="Rechercher un document…" maxLength={100} />
    </label>
  );
}

// 5.2a : la liste. 5.2d : pagination par curseur. 5.2e : maquette (onglets, recherche, Précédent / Suivant).
export function DocumentList({ search }: { search: KnowledgeSearch }) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useDocuments(search);
  const failed = data?.counts.failed ?? 0;
  // « En échec » n'apparaît que s'il y a des échecs (ou si on est déjà sur ce filtre) : pas d'onglet vide en permanence.
  const filters = DOCUMENT_FILTERS.filter((f) => f !== "failed" || failed > 0 || search.filter === "failed");

  return (
    <section className={styles.card}>
      <header className={styles.cardHeader}>
        <h2>
          Documents <span className={styles.count}>{data?.counts.total ?? "…"}</span>
        </h2>
        {/* aria-live : un lecteur d'écran annonce quand l'indexation avance. */}
        <span className={styles.live} aria-live="polite">
          {(data?.counts.inProgress ?? 0) > 0 && `${data?.counts.inProgress} en cours d'indexation`}
        </span>
        {/* Des LIENS : changer de filtre = changer d'URL, et revenir à la première page. */}
        <nav className={styles.filters} aria-label="Filtrer les documents">
          {filters.map((f: DocumentFilter) => (
            <Link
              key={f}
              to="/knowledge"
              search={{ filter: f, q: search.q }}
              // Actif = même filtre, quelle que soit la page ou la recherche : on compare nous-mêmes.
              className={[styles.filter, f === "failed" && styles.filterFailed, search.filter === f && styles.selected].filter(Boolean).join(" ")}
              activeOptions={{ exact: true, includeSearch: false }}
              aria-current={search.filter === f ? "page" : undefined}
            >
              {FILTER_LABEL[f]}
              {f === "failed" && <span className={styles.failedCount}>{failed}</span>}
            </Link>
          ))}
        </nav>
        <SearchBox value={search.q} />
      </header>

      {isPending ? (
        <div className={styles.loading}>
          <Skeleton label="Chargement des documents…" rows={8} />
        </div>
      ) : isError ? (
        <div className={styles.empty}>
          <ErrorPanel error={error} onRetry={() => refetch()} />
        </div>
      ) : data.items.length === 0 ? (
        <p className={styles.empty}>
          {search.q ? `Aucun document ne correspond à « ${search.q} ».` : "Aucun document pour ce filtre."}
          {(search.after || search.before) && (
            <>
              {" "}
              <Link to="/knowledge" search={{ filter: search.filter, q: search.q }}>
                Revenir à la première page
              </Link>
            </>
          )}
        </p>
      ) : (
        <>
          {/* Pendant le chargement de la page suivante, l'ancienne reste affichée, légèrement estompée. */}
          <table className={`${styles.table} ${isPlaceholderData ? styles.stale : ""}`}>
            <thead>
              <tr>
                <th scope="col">Document</th>
                <th scope="col">Indexation</th>
                <th scope="col" className={styles.number}>Chunks</th>
                <th scope="col">Fiabilité</th>
                <th scope="col">Mis à jour</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} />
              ))}
            </tbody>
          </table>
          {/* Des liens vers une URL (curseur dedans) : F5 et Précédent du navigateur retrouvent la même page. */}
          <Pager
            offset={data.offset}
            count={data.items.length}
            total={data.total}
            noun={["document", "documents"]}
            prevCursor={data.prevCursor}
            nextCursor={data.nextCursor}
            renderLink={(direction, cursor, link) => (
              <Link to="/knowledge" search={{ filter: search.filter, q: search.q, [direction]: cursor }} className={link.className}>
                {link.children}
              </Link>
            )}
          />
        </>
      )}
    </section>
  );
}