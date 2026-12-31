import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Binary, Check, ChevronDown, ScanSearch, ShieldAlert, Tag, type LucideIcon } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { PersonEmail } from "../../components/PersonEmail";
import { Skeleton } from "../../components/Skeleton";
import { describeError } from "../../lib/describe-error";
import { formatDateTime } from "../../lib/format-date";
import { PublicationBadge, StatusBadge } from "./DocumentBadges";
import { CHUNK_MAX_CHARS, chunkAnchor, chunkPositionOf, chunkSize, formatDuration, formatUsd, PERSONAL_DATA_LABEL, publishHint } from "./format";
import { IndexingNotice } from "./IndexingNotice";
import { isInProgress, type ChunkView, type ContextReport, type DocumentRejection, type DocumentReview, type KnowledgeDocument } from "./types";
import { documentChunksQuery } from "./use-document-chunks";
import { usePublishDocument } from "./use-document-actions";
import styles from "./ChunkExplorer.module.scss";

// 5.4b : relire AVANT de publier. On montre ce que le MODÈLE lira : les chunks, pas le PDF.
// L'extraction peut se tromper (tableau mal reconstruit, titre manqué) même sur un beau PDF :
// c'est ici qu'on le voit.
export function ChunkExplorer({ doc }: { doc: KnowledgeDocument }) {
  const hint = publishHint(doc);
  // Un document PUBLIÉ qui repasse chez le worker : c'est le texte qu'on vient de relire, seule sa fiabilité change.
  // On le garde à l'écran. On n'attend le worker que pour un fichier nouveau ou modifié.
  const waiting = isInProgress(doc) && doc.publication !== "published";
  return (
    <>
      <Link to="/knowledge" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Base de connaissances
      </Link>
      <header className={styles.header}>
        <h1>{doc.filename}</h1>
        {/* Les deux états en pastilles, les mêmes que dans la liste. */}
        <div className={styles.badges}>
          <StatusBadge status={doc.status} />
          <PublicationBadge publication={doc.publication} />
        </div>
        <p className={styles.muted}>Mis à jour le {formatDateTime(doc.updatedAt)}</p>
        {doc.origin === "upload" && (
          <p className={styles.muted}>
            Importé par <PersonEmail email={doc.uploadedByEmail} />
          </p>
        )}
        {doc.publishedBy && (
          <p className={styles.muted}>
            Publié par <PersonEmail email={doc.publishedByEmail} />
          </p>
        )}
        {hint && <p className={styles.muted}>{hint}.</p>}
      </header>
      {/* 5.5c : un document refusé n'a pas de rapport à montrer (celui d'une ancienne version tromperait). */}
      {doc.indexReport && !waiting && doc.status !== "rejected" && <IndexReportPanel doc={doc} />}
      {/* 5.5d : les passages à vérifier AVANT les chunks : c'est par là que le relecteur doit commencer. */}
      {doc.review && !waiting && doc.status !== "rejected" && <ReviewPanel review={doc.review} />}
      {waiting ? (
        <>
          <IndexingNotice doc={doc} />
          <Skeleton label="Indexation en cours…" rows={8} />
        </>
      ) : doc.status === "rejected" && doc.rejection ? (
        <RejectionPanel rejection={doc.rejection} />
      ) : doc.status === "failed" || doc.status === "rejected" ? (
        <p className={styles.error}>{doc.error ?? "L'indexation a échoué."}</p>
      ) : (
        <ChunkList doc={doc} />
      )}
      <PublishBar doc={doc} />
    </>
  );
}

// 5.5c : POURQUOI le document a été refusé, et quoi faire. L'admin voit les types de données et des
// exemples MASQUÉS (assez pour retrouver l'endroit dans son fichier), jamais une valeur en clair.
function RejectionPanel({ rejection }: { rejection: DocumentRejection }) {
  return (
    <section className={styles.rejection} aria-label="Raisons du refus">
      <header className={styles.rejectionHeader}>
        <ShieldAlert size={20} aria-hidden="true" />
        <h2>{rejection.stage === "personal_data" ? "Refusé : données personnelles" : "Refusé par le contrôle automatique"}</h2>
      </header>
      <p className={styles.rejectionReason}>{rejection.reason}</p>

      {rejection.stage === "personal_data" ? (
        <>
          <ul className={styles.rejectionFindings}>
            {rejection.findings.map((f) => (
              <li key={f.kind}>
                <strong>{PERSONAL_DATA_LABEL[f.kind]}</strong> × {f.count}
                <span className={styles.rejectionExamples}>
                  {f.examples.map((example) => (
                    <code key={example}>{example}</code>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.rejectionTodo}>Refusé avant tout appel extérieur : rien n'a été envoyé au LLM ni à OpenAI.</p>
        </>
      ) : (
        <>
          {/* Les FAITS donnés par le modèle ; la règle qui en tire le refus est dans notre code. */}
          <dl className={styles.rejectionFacts}>
            <dt>Nature</dt>
            <dd>{rejection.kind}</dd>
            <dt>Document de support</dt>
            <dd>{rejection.supportDocument ? "oui" : "non"}</dd>
            <dt>Porte sur une personne</dt>
            <dd>{rejection.aboutPerson ? "oui" : "non"}</dd>
            <dt>Instructions suspectes</dt>
            <dd>{rejection.suspiciousInstructions ? "oui" : "non"}</dd>
          </dl>
          <blockquote className={styles.rejectionQuote}>
            « {rejection.modelReason} »<footer>{rejection.model}, sur le début du document</footer>
          </blockquote>
          <p className={styles.rejectionTodo}>
            Si c'est une erreur du contrôle : supprime le document et réimporte-le, ou ajoute-le au dépôt Git (relu en revue de code).
          </p>
        </>
      )}
    </section>
  );
}

// 5.5d : la lecture complète par le LLM. Trois cas : des passages signalés (on les liste, avec un lien vers
// chacun), rien à signaler (on le dit, avec ce que ça a coûté), ou relecture impossible (on le dit AUSSI :
// un contrôle absent sans le savoir est pire qu'un contrôle absent qu'on voit).
function ReviewPanel({ review }: { review: DocumentReview }) {
  if (review.status === "failed") {
    return (
      <section className={`${styles.review} ${styles.reviewFailed}`} aria-label="Relecture complète">
        <p>
          <strong>Relecture complète indisponible.</strong> Le LLM n'a pas pu relire ce document : relis-le en entier toi-même avant de
          publier.
        </p>
      </section>
    );
  }
  if (review.flags.length === 0) {
    return (
      <section className={`${styles.review} ${styles.reviewClean}`} aria-label="Relecture complète">
        <p>
          <Check size={18} aria-hidden="true" /> Relu par le LLM : aucune personne identifiable.
        </p>
      </section>
    );
  }
  const count = review.flags.length;
  return (
    <section className={`${styles.review} ${styles.reviewFlagged}`} aria-label="Passages à vérifier">
      <header className={styles.reviewHeader}>
        <ScanSearch size={20} aria-hidden="true" />
        <h2>
          {count} passage{count > 1 ? "s" : ""} à vérifier avant de publier
        </h2>
      </header>
      <p className={styles.reviewIntro}>
        Le LLM pense qu'ils parlent d'une personne identifiable. C'est toi qui décides. Si c'est vrai, corrige le fichier source et
        réimporte-le.
      </p>
      <ul className={styles.reviewFlags}>
        {review.flags.map((flag) => {
          const position = chunkPositionOf(flag.chunkId);
          return (
            <li key={flag.chunkId}>
              {/* Un lien d'ancre : il ne marche que si la carte est déjà chargée (20 chunks par page). */}
              <a href={`#${chunkAnchor(position)}`} className={styles.reviewLink}>
                #{position}
              </a>
              <span>{flag.reason}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Ce qu'a fait le worker au dernier passage, et ce que ça a coûté. Une LIGNE, qu'on ouvre si on en a besoin :
// on vient sur cette page pour relire les chunks. Une fois ouverte : le total en grand, puis d'où il vient.
function IndexReportPanel({ doc }: { doc: KnowledgeDocument }) {
  const run = doc.indexReport!;
  const { context } = run;
  // null = prix inconnu pour ce modèle : le total est alors inconnu aussi, on ne l'invente pas.
  const total = run.costUsd === null ? null : run.costUsd + (context?.costUsd ?? 0);
  const chunks: [number, string][] = [
    [run.added, "nouveaux"],
    [run.updated, "mis à jour"], // embeddings payés à nouveau
    [run.relabeled ?? 0, "ré-étiquetés"], // l'étiquette seule a changé : 0 token
    [run.unchanged, "inchangés"],
    [run.deleted, "supprimés"],
  ];
  return (
    // Un échec des contextes ouvre le panneau tout seul : il ne doit pas passer inaperçu.
    <details className={styles.report} open={context?.failed}>
      <summary>
        <span>Dernière indexation</span>
        <span className={styles.reportMeta}>{formatDuration(run.durationMs)}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className={styles.reportBody}>
        {context?.failed && (
          <p className={styles.reportWarning} role="alert">
            Les contextes n'ont pas pu être écrits ({context.error ?? "cause inconnue"}) : les chunks sont indexés sans contexte.
            La prochaine indexation réessaiera.
          </p>
        )}
        <div className={styles.reportTotal}>
          <p>
            <strong className={total === 0 ? styles.free : undefined}>{formatUsd(total)}</strong>
            {total === 0 ? "tout était déjà calculé" : "coût de ce passage"}
          </p>
          <ul aria-label="Chunks traités">
            {chunks.filter(([n]) => n > 0).map(([n, label]) => (
              <li key={label}>
                <b>{n}</b> {label}
              </li>
            ))}
          </ul>
        </div>
        <ul className={styles.costs}>
          {context && (
            <CostRow icon={Tag} name="Contextes" detail={contextDetail(context)} cost={context.costUsd} total={total} />
          )}
          <CostRow
            icon={Binary}
            name="Embeddings"
            detail={run.tokens === 0 ? "déjà calculés" : `${run.tokens.toLocaleString("fr-FR")} tokens`}
            cost={run.costUsd}
            total={total}
          />
        </ul>
        {/* Ces coûts ne sont pas ceux de CE passage : hors du total, sinon on les compterait à chaque indexation. */}
        <dl className={styles.reportMore}>
          {doc.review && (
            <div>
              <dt>Relecture, une fois par version</dt>
              <dd>{formatUsd(doc.review.costUsd)}</dd>
            </div>
          )}
          <div>
            <dt>Embeddings depuis l'import</dt>
            <dd>{formatUsd(doc.embeddingCostUsdTotal)}</dd>
          </div>
          <div>
            <dt>Modèle</dt>
            <dd>{run.embeddingModel}</dd>
          </div>
        </dl>
      </div>
    </details>
  );
}

function contextDetail({ generated, reused }: ContextReport): string {
  const parts = [generated > 0 && `${generated} écrits par le LLM`, reused > 0 && `${reused} repris`].filter(Boolean);
  return parts.join(", ") || "aucun";
}

interface CostRowProps {
  icon: LucideIcon;
  name: string;
  detail: string;
  cost: number | null;
  total: number | null;
}

// Un poste de dépense. La barre montre sa part du total : on voit tout de suite ce qui coûte.
function CostRow({ icon: Icon, name, detail, cost, total }: CostRowProps) {
  const share = cost && total ? (cost / total) * 100 : 0;
  return (
    <li>
      <span className={styles.costIcon} aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className={styles.costName}>
        <b>{name}</b>
        <span>{detail}</span>
      </div>
      <span className={styles.costValue}>{formatUsd(cost)}</span>
      <span className={styles.costBar} aria-hidden="true">
        <span style={{ width: `${share}%` }} />
      </span>
    </li>
  );
}

// Le bouton Publier vit ICI (et plus dans la liste) : on ne publie qu'après avoir vu les chunks.
// La barre reste collée en bas pendant qu'on lit, et sa ligne se remplit jusqu'au dernier chunk.
// canPublish vient du SERVEUR (4 yeux) ; l'API revérifie tout au clic.
function PublishBar({ doc }: { doc: KnowledgeDocument }) {
  const publish = usePublishDocument();
  const flagged = doc.review?.flags.length ?? 0; // 5.5d : le bouton rappelle ce qu'il faut avoir vérifié
  // On vient de publier : la barre reste là et dit la suite, au lieu de disparaître sans un mot.
  if (doc.publication === "published" && isInProgress(doc)) {
    return (
      <div className={styles.publishBar}>
        <IndexingNotice doc={doc} />
      </div>
    );
  }
  if (!doc.canPublish && !publish.error) return null; // rien à publier : pas de barre. La raison est écrite en haut de la page.
  return (
    <div className={styles.publishBar}>
      {doc.canPublish && (
        <button type="button" className="button-primary" disabled={publish.isPending} onClick={() => publish.mutate(doc.id)}>
          {publish.isPending ? "Publication…" : flagged > 0 ? `J'ai vérifié les ${flagged} passage${flagged > 1 ? "s" : ""} : publier` : "J'ai relu : publier"}
        </button>
      )}
      {publish.error && (
        <p className={styles.error} role="alert">
          {describeError(publish.error).detail}
        </p>
      )}
    </div>
  );
}

function ChunkList({ doc }: { doc: KnowledgeDocument }) {
  const { data, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(
    documentChunksQuery(doc),
  );
  if (isPending) return <Skeleton label="Chargement des chunks…" rows={8} />;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  const chunks = data.pages.flatMap((page) => page.items);
  const total = data.pages[0]?.total ?? 0;
  // 5.5d : chunkId → raison du signalement, pour surligner les cartes concernées.
  const flags = new Map((doc.review?.flags ?? []).map((f) => [f.chunkId, f.reason]));
  if (total === 0) return <p className={styles.empty}>Aucun chunk : le document est vide.</p>;

  return (
    <section aria-label="Chunks du document">
      <p className={styles.muted}>
        {total} chunk{total > 1 ? "s" : ""}, {chunks[0]?.audience === "public" ? "pour les agents et les clients" : "pour les agents seulement"}.
        C'est exactement ce que le modèle lira.
      </p>
      <ol className={styles.chunks}>
        {chunks.map((chunk) => (
          <ChunkCard key={chunk.id} chunk={chunk} flag={flags.get(chunk.id)} />
        ))}
      </ol>
      {hasNextPage && (
        <button type="button" className={styles.loadMore} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Chargement…" : `Charger plus (${chunks.length} sur ${total})`}
        </button>
      )}
    </section>
  );
}

// 5.4b-4 : au-delà de cette longueur, la carte est repliée (« Voir tout ») pour garder la page lisible.
const FOLD_AFTER_CHARS = 600;

function ChunkCard({ chunk, flag }: { chunk: ChunkView; flag?: string }) {
  const [open, setOpen] = useState(false);
  const foldable = chunk.text.length > FOLD_AFTER_CHARS;
  const size = chunkSize(chunk.text.length);
  return (
    <li id={chunkAnchor(chunk.position)} className={flag ? `${styles.chunk} ${styles.chunkFlagged}` : styles.chunk}>
      <header className={styles.chunkHeader}>
        <span className={styles.chunkPosition}>#{chunk.position}</span>
        <span className={styles.chunkSection}>{chunk.section}</span>
        {flag && <span className={styles.tagFlag}>à vérifier</span>}
      </header>
      {flag && <p className={styles.chunkFlagReason}>{flag}</p>}
      {/* 5.7e-2 : l'étiquette que la RECHERCHE lit avec le chunk (embedding, plein texte, reranker).
          Écrite par le LLM : à relire comme le reste. Jamais montrée au client ni au LLM qui répond. */}
      {chunk.context && (
        <p className={styles.chunkContext}>
          <Tag size={14} aria-hidden="true" />
          <span>
            <span className={styles.chunkContextLabel}>Contexte pour la recherche</span> {chunk.context}
          </span>
        </p>
      )}
      {/* Le texte vient d'un document importé, PAS ENCORE RELU : le composant Markdown n'exécute rien
          (pas de HTML brut, pas d'images, URL filtrées). Voir components/Markdown.tsx. */}
      <div className={foldable && !open ? `${styles.chunkBody} ${styles.chunkFolded}` : styles.chunkBody}>
        <Markdown text={chunk.text} />
      </div>
      <footer className={styles.chunkFooter}>
        {/* 5.4b-4 : la taille compte. Trop long, l'embedding dilue le sens (l'Art. 7 en 2.5c) ;
            trop court, il manque de contexte. La barre montre la taille face au maximum du découpage. */}
        <div
          className={styles.sizeBar}
          role="meter"
          aria-label="Taille du chunk"
          aria-valuemin={0}
          aria-valuemax={CHUNK_MAX_CHARS}
          aria-valuenow={chunk.text.length}
        >
          <span className={styles[size.level]} style={{ width: `${Math.min(100, (chunk.text.length / CHUNK_MAX_CHARS) * 100)}%` }} />
        </div>
        <span className={styles.sizeLabel}>
          {chunk.text.length.toLocaleString("fr-FR")} / {CHUNK_MAX_CHARS.toLocaleString("fr-FR")} caractères
          {size.hint && ` · ${size.hint}`}
        </span>
        {foldable && (
          <button type="button" className={styles.foldButton} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Replier" : "Voir tout"}
          </button>
        )}
      </footer>
    </li>
  );
}