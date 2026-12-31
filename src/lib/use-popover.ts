import { useEffect, useState } from "react";

// Un panneau ouvert et fermé par le navigateur (attribut popover), qui devient une simple colonne sur grand écran.
// Usage : <div ref={setPanel} popover="auto">. close() le ferme quand on a choisi quelque chose dedans.
// columnFrom : la largeur à partir de laquelle il n'y a plus de panneau. S'il était ouvert (tablette qu'on tourne), on le ferme.
export function usePopover(columnFrom: number) {
  const [panel, setPanel] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const wide = window.matchMedia(`(width >= ${columnFrom}px)`);
    const onChange = () => closePopover(panel);
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [columnFrom, panel]);

  return { panel, setPanel, close: () => closePopover(panel) };
}

// hidePopover() lève une erreur si le panneau n'est pas ouvert : on vérifie avant.
function closePopover(panel: HTMLElement | null) {
  if (panel?.matches(":popover-open")) panel.hidePopover();
}