import { autoUpdate, flip, offset, shift, size, useFloating, type ReferenceType } from "@floating-ui/react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ErrorPanel } from "../../components/ErrorPanel";
import { Markdown } from "../../components/Markdown";
import { shortSection } from "./citations";
import type { Citation } from "./types";
import { sourceQuery } from "./use-source";
import styles from "./Ask.module.scss";

interface Props {
  n: number;
  citation: Citation;
}

// Le renvoi [n] d'une réponse. Un clic ouvre une bulle avec le PASSAGE EXACT de la source :
// l'agent vérifie la réponse sans quitter l'écran (et sans croire l'IA sur parole).
export function SourcePeek({ n, citation }: Props) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const query = useQuery({ ...sourceQuery(citation.chunkId), enabled: open }); // appel seulement une fois ouverte
  const popoverId = useId();

  // Où placer la bulle : À DROITE de la réponse si la place existe (elle ne cache aucun texte),
  // sinon SOUS le renvoi (petit écran). Décidé à l'ouverture.
  const [side, setSide] = useState<"right" | "below">("right");
  // Le point d'accroche de la bulle (le renvoi, ou un point « virtuel » au bord droit de la réponse).
  const [anchor, setAnchor] = useState<ReferenceType | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Placer une bulle « à la main » est un piège (bord de l'écran, petit écran, défilement).
  // Floating UI calcule la position et la RECALCULE (autoUpdate) quand la page défile ou change de taille :
  //  - offset : l'écart avec le point d'accroche ;
  //  - flip   : plus de place du côté prévu → l'autre côté (jamais à GAUCHE : elle cacherait la réponse) ;
  //  - shift  : elle glisse pour rester dans l'écran ;
  //  - size   : sa hauteur et sa largeur max s'adaptent à la place disponible (elle défile à l'intérieur).
  const { refs, floatingStyles } = useFloating({
    open,
    placement: side === "right" ? "right-start" : "bottom-start",
    strategy: "fixed",
    elements: { reference: anchor },
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(side === "right" ? 16 : 6),
      flip({ padding: 8, fallbackPlacements: side === "right" ? ["bottom-start", "top-start"] : ["top-start"] }),
      // size AVANT shift (4.10d) : d'abord rétrécir la bulle à la place disponible, ensuite seulement la décaler.
      // Dans l'autre ordre, shift la poussait vers la gauche… par-dessus la réponse.
      size({
        padding: 8,
        apply({ availableHeight, availableWidth, elements }) {
          Object.assign(elements.floating.style, {
            maxHeight: `${Math.min(420, availableHeight)}px`,
            maxWidth: `${Math.min(380, availableWidth)}px`,
          });
        },
      }),
      shift({ padding: 8 }),
    ],
  });

  function toggle() {
    if (open) return setOpen(false);
    const chipEl = button.current;
    if (!chipEl) return;
    const answer = chipEl.closest("article"); // la carte de la réponse
    if (answer && window.innerWidth - answer.getBoundingClientRect().right >= 300) {
      // Point d'accroche « virtuel » : le bord DROIT de la carte, à la hauteur du renvoi.
      // Une fonction (pas une valeur figée) : autoUpdate la rappelle quand la page défile.
      setAnchor({
        contextElement: chipEl,
        getBoundingClientRect: () => {
          const card = answer.getBoundingClientRect();
          const chip = chipEl.getBoundingClientRect();
          return { x: card.right, y: chip.top, left: card.right, right: card.right, top: chip.top, bottom: chip.bottom, width: 0, height: chip.height };
        },
      });
      setSide("right");
    } else {
      setAnchor(chipEl); // accroché au renvoi lui-même
      setSide("below");
    }
    setOpen(true);
  }

  // Fermer : Échap (le focus revient sur le renvoi) ou clic ailleurs dans la page.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!refs.floating.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, refs]);

  // La « callback ref » qui branche la bulle sur Floating UI.
  const { setFloating } = refs;
  const section = shortSection(citation);
  const prefetch = () => void queryClient.prefetchQuery(sourceQuery(citation.chunkId));

  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.cite}
        aria-label={`Source ${n} : ${citation.title}`}
        aria-expanded={open}
        aria-controls={popoverId}
        // Au survol (ou au focus clavier), on prépare déjà l'extrait : la bulle s'ouvrira sans attendre.
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onClick={toggle}
      >
        {n}
      </button>

      {/* PORTAIL : la bulle est rendue à la fin de <body>, hors du paragraphe de la réponse.
          Un <p> ne peut pas contenir de blocs (<div>, <p>) : le Markdown de l'extrait y serait du HTML invalide. */}
      {open &&
        createPortal(
          <div
            ref={setFloating}
            id={popoverId}
            role="dialog"
            aria-label={`Source ${n}`}
            className={styles.popover}
            style={floatingStyles}
          >
            <p className={styles.popoverHead}>
              <strong>{citation.title}</strong>
              {section && <span className={styles.section}>{section}</span>}
              {query.data?.audience === "internal" && <span className={styles.internal}>interne : ne pas transmettre au client</span>}
            </p>
            {query.isPending ? (
              <p className={styles.status}>Chargement de l'extrait…</p>
            ) : query.isError ? (
              <ErrorPanel error={query.error} onRetry={() => query.refetch()} />
            ) : (
              // Le texte d'une documentation OFFICIELLE (trust = trusted), mais affiché avec les mêmes règles.
              <Markdown text={query.data.text} />
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
