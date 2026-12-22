import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ScanSearch, ShieldAlert, Tag } from "lucide-react";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { describeError } from "../../lib/describe-error";
import { formatDateTime } from "../../lib/format-date";
import {
  CHUNK_MAX_CHARS, chunkAnchor, chunkPositionOf, chunkSize, formatDuration, formatUsd, PERSONAL_DATA_LABEL, PUBLICATION_HINT,
  PUBLICATION_LABEL, publishHint, STATUS_LABEL,
} from "./format";
import { isInProgress, type ChunkView, type ContextReport, type DocumentRejection, type DocumentReview, type KnowledgeDocument } from "./types";
import { documentChunksQuery } from "./use-document-chunks";
import { usePublishDocument } from "./use-document-actions";
import styles from "./Knowledge.module.scss";

// 5.4b : relire AVANT de publier. On montre ce que le MODÈLE lira : les chunks, pas le PDF.
// L'extraction peut se tromper (tableau mal reconstruit, titre manqué) même sur un beau PDF :
// c'est ici qu'on le voit.
export function ChunkExplorer({ doc }: { doc: KnowledgeDocument }) {
  return (
    <>
      <Link to="/knowledge" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Base de connaissances
      </Link>
      <header className={styles.explorerHeader}>
        <div>
          <p className={styles.eyebrow}>{doc.id}</p>
          <h1>{doc.filename}</h1>
          {/* 5.4b-4 : les deux états en pastilles (les mêmes que dans la liste), l'auteur en petit dessous. */}
          <div className={styles.explorerBadges}>
            <span className={`${styles.badge} ${styles.dot} ${styles[doc.status]}`}>{STATUS_LABEL[doc.status]}</span>
            <span className={`${styles.badge} ${styles[doc.publication]}`} title={PUBLICATION_HINT[doc.publication]}>
              {PUBLICATION_LABEL[doc.publication]}
            </span>
          </div>
          <p className={styles.explorerBy}>
            importé par {doc.uploadedBy}, le {formatDateTime(doc.updatedAt)}
          </p>
        </div>
        <PublishPanel doc={doc} />
      </header>
      {/* 5.5c : un document refusé n'a pas de rapport à montrer (celui d'une ancienne version tromperait). */}
      {doc.indexReport && !isInProgress(doc) && doc.status !== "rejected" && <IndexReportPanel doc={doc} />}
      {/* 5.5d : les passages à vérifier AVANT les chunks : c'est par là que le relecteur doit commencer. */}
      {doc.review && !isInProgress(doc) && doc.status !== "rejected" && <ReviewPanel review={doc.review} />}
      {isInProgress(doc) ? (
        <p className={styles.empty}>Indexation en cours… les chunks s'afficheront dès qu'elle sera finie.</p>
      ) : doc.status === "rejected" && doc.rejection ? (
        <RejectionPanel rejection={doc.rejection} />
      ) : doc.status === "failed" || doc.status === "rejected" ? (
        <p className={styles.error}>{doc.error ?? "L'indexation a échoué."}</p>
      ) : (
        <ChunkList doc={doc} />
      )}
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
  const cost = `${review.windows} appel${review.windows > 1 ? "s" : ""} au LLM, ${formatUsd(review.costUsd)}`;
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
          Relu en entier par le LLM : aucun passage sur une personne identifiable. <span className={styles.reviewCost}>{cost}</span>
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
        <span className={styles.reviewCost}>{cost}</span>
      </header>
      <p className={styles.reviewIntro}>
        Le LLM a relu tout le document et pense que ces passages parlent d'une personne identifiable. Il ne refuse rien : c'est toi qui
        décides. Si c'est le cas, corrige le fichier source et réimporte-le.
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

// 5.4b-2 : ce qu'a fait le worker au dernier passage, et ce que le document a coûté depuis son import.
// « Mis à jour » = embeddings PAYÉS À NOUVEAU. 5.4b-3 : une publication donne « Ré-étiquetés », à 0 token.
// 5.4b-4 : des tuiles en deux groupes (ce qui a été fait / ce que ça a coûté) ; un zéro est atténué,
// et un passage à 0 token le DIT en clair : c'est le résultat qu'on veut voir après une publication.
// 5.7e-2 : un 3e groupe pour les contextes (LLM) : écrits (payés) ou repris (0 appel).
function IndexReportPanel({ doc }: { doc: KnowledgeDocument }) {
  const run = doc.indexReport!;
  const context = run.context;
  const nothingPaid = run.tokens === 0 && (context?.generated ?? 0) === 0;
  const work: [string, number][] = [
    ["Nouveaux", run.added],
    ["Mis à jour", run.updated],
    ["Ré-étiquetés", run.relabeled ?? 0], // l'étiquette seule a changé : vecteur gardé, 0 token
    ["Inchangés", run.unchanged],
    ["Supprimés", run.deleted],
  ];
  return (
    <section className={styles.indexReport} aria-label="Rapport d'indexation">
      <header className={styles.reportHeader}>
        <h2>Dernière indexation</h2>
        <span className={styles.reportMeta}>
          {formatDuration(run.durationMs)}
        </span>
      </header>
      <div className={styles.reportGroups}>
        <dl className={styles.tiles} aria-label="Chunks traités">
          {work.map(([label, value]) => (
            <div key={label} className={value === 0 ? `${styles.tile} ${styles.tileZero}` : styles.tile}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <dl className={styles.tiles} aria-label="Coût">
          <div className={run.tokens === 0 ? `${styles.tile} ${styles.tileFree}` : `${styles.tile} ${styles.tileCost}`}>
            <dt>Tokens</dt>
            <dd>{run.tokens.toLocaleString("fr-FR")}</dd>
          </div>
          <div className={run.tokens === 0 ? `${styles.tile} ${styles.tileFree}` : `${styles.tile} ${styles.tileCost}`}>
            <dt>Coût</dt>
            <dd>{formatUsd(run.costUsd)}</dd>
          </div>
        </dl>
        {context && <ContextTiles context={context} />}
      </div>
      {context?.failed && (
        <p className={styles.reportWarning} role="alert">
          Les contextes n'ont pas pu être écrits ({context.error ?? "cause inconnue"}) : les chunks sont indexés sans contexte.
          La prochaine indexation réessaiera.
        </p>
      )}
      {nothingPaid && (
        <p className={styles.reportFree}>
          Aucun appel payant : vecteurs{context ? " et contextes" : ""} déjà calculés, tous réutilisés.
        </p>
      )}
      <p className={styles.reportTotal}>
        <span>
          Total depuis l'import : {doc.embeddingTokensTotal.toLocaleString("fr-FR")} tokens, {formatUsd(doc.embeddingCostUsdTotal)}
        </span>
        <span className={styles.reportModel}>modèle {run.embeddingModel}</span>
      </p>
    </section>
  );
}

// 5.7e-2 : « Écrits » = payés au LLM à ce passage ; « Repris » = rien n'avait changé, 0 appel.
function ContextTiles({ context }: { context: ContextReport }) {
  return (
    <dl className={styles.tiles} aria-label="Contextes (LLM)">
      <div className={context.generated === 0 ? `${styles.tile} ${styles.tileZero}` : styles.tile}>
        <dt>Contextes écrits</dt>
        <dd>{context.generated}</dd>
      </div>
      <div className={context.reused === 0 ? `${styles.tile} ${styles.tileZero}` : styles.tile}>
        <dt>Contextes repris</dt>
        <dd>{context.reused}</dd>
      </div>
      <div className={context.generated === 0 ? `${styles.tile} ${styles.tileFree}` : `${styles.tile} ${styles.tileCost}`}>
        <dt>Coût LLM</dt>
        <dd>{formatUsd(context.costUsd)}</dd>
      </div>
    </dl>
  );
}

// Le bouton Publier vit ICI (et plus dans la liste) : on ne publie qu'après avoir vu les chunks.
// canPublish vient du SERVEUR (4 yeux) ; l'API revérifie tout au clic.
function PublishPanel({ doc }: { doc: KnowledgeDocument }) {
  const publish = usePublishDocument();
  const hint = publishHint(doc);
  const flagged = doc.review?.flags.length ?? 0; // 5.5d : le bouton rappelle ce qu'il faut avoir vérifié
  return (
    <div className={styles.publishPanel}>
      {doc.canPublish && (
        <button type="button" className="button-primary" disabled={publish.isPending} onClick={() => publish.mutate(doc.id)}>
          {publish.isPending ? "Publication…" : flagged > 0 ? `J'ai vérifié les ${flagged} passage${flagged > 1 ? "s" : ""} : publier` : "J'ai relu : publier"}
        </button>
      )}
      {hint && <span className={styles.hint}>{hint}</span>}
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
  if (isPending) return <p className={styles.empty}>Chargement des chunks…</p>;
  if (isError) return <ErrorPanel error={error} onRetry={() => refetch()} />;

  const chunks = data.pages.flatMap((page) => page.items);
  const total = data.pages[0]?.total ?? 0;
  // 5.5d : chunkId → raison du signalement, pour surligner les cartes concernées.
  const flags = new Map((doc.review?.flags ?? []).map((f) => [f.chunkId, f.reason]));
  if (total === 0) return <p className={styles.empty}>Aucun chunk : le document est vide.</p>;

  return (
    <section aria-label="Chunks du document">
      <p className={styles.muted}>
        {total} chunk{total > 1 ? "s" : ""}, dans l'ordre du texte. C'est exactement ce que le modèle lira.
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
        <span className={styles.chunkTags}>
          <span className={styles.tag}>{chunk.audience === "public" ? "agents et clients" : "agents seulement"}</span>
          {chunk.trust === "untrusted" && <span className={`${styles.tag} ${styles.tagWarning}`}>pas encore lu par le modèle</span>}
          {flag && <span className={`${styles.tag} ${styles.tagFlag}`}>à vérifier</span>}
        </span>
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