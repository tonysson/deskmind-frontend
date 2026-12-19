import { useEffect, useState } from "react";

// La valeur, mais seulement quand elle n'a plus bougé depuis `delayMs`.
// Pour une recherche : une requête quand l'utilisateur fait une pause, pas une par touche frappée.
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer); // une nouvelle frappe annule le minuteur précédent
  }, [value, delayMs]);
  return debounced;
}