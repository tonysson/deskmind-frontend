import { useEffect, useState } from "react";

const DURATION_MS = 900;

// Un nombre qui monte jusqu'à sa valeur à l'ouverture de l'écran. Quand la valeur change ensuite, il repart de l'ancienne.
// Animations réduites (réglage du téléphone ou du PC) : la valeur s'affiche tout de suite.
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let from: number | undefined;
    let start: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const progress = reduced ? 1 : Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - (1 - progress) ** 3; // vite au début, doucement à la fin
      setShown((current) => {
        from ??= current;
        return from + (target - from) * eased;
      });
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}