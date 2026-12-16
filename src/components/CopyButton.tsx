import { useEffect, useState } from "react";

type CopyState = "idle" | "copied" | "failed";

// Copie un texte dans le presse-papiers (Clipboard API).
// Elle n'existe que dans un contexte sûr : https, ou http://localhost en dev.
export function CopyButton({ text, label = "Copier", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<CopyState>("idle");

  // Le libellé « Copié ✓ » revient à la normale après 2 s.
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed"); // permission refusée, ou page non sûre
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => void copy()}>
        {state === "copied" ? "Copié ✓" : state === "failed" ? "Copie impossible" : label}
      </button>
      {/* Annonce le résultat aux lecteurs d'écran, sans voler le focus. */}
      <span role="status" className="visually-hidden">
        {state === "copied" ? "Texte copié dans le presse-papiers" : state === "failed" ? "La copie a échoué" : ""}
      </span>
    </>
  );
}
