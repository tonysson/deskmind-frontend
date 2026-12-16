import type { QueryKey } from "@tanstack/react-query";

// Le problème : TanStack Query ANNULE une requête quand plus aucun composant ne l'affiche,
// si sa fonction a lu le `signal` fourni par Query. Avec le routeur, changer de page démonte
// le composant… et coupait la réponse de l'IA en cours (déjà payée en partie).
//
// La règle voulue : changer de page ne coupe rien, SEUL le bouton Stop coupe.
// Donc on ne lit pas le signal de Query : chaque flux a son propre AbortController, rangé ici par clé.
const controllers = new Map<string, AbortController>();
const idOf = (key: QueryKey) => JSON.stringify(key);

// Enveloppe un flux : lui donne un signal qui ne dépend que de stopStream(key).
export async function* detachedStream<T>(
  key: QueryKey,
  open: (signal: AbortSignal) => AsyncIterable<T>,
): AsyncGenerator<T> {
  const id = idOf(key);
  controllers.get(id)?.abort(); // un flux relancé (Relancer, Régénérer) remplace l'ancien
  const controller = new AbortController();
  controllers.set(id, controller);
  try {
    yield* open(controller.signal);
  } catch (error) {
    // Stop = fin NORMALE : on garde le texte déjà reçu (« Arrêté avant la fin »), ce n'est pas une erreur.
    if (!controller.signal.aborted) throw error;
  } finally {
    if (controllers.get(id) === controller) controllers.delete(id);
  }
}

// Le bouton Stop : coupe la connexion → le backend reçoit "close" → il arrête l'appel au LLM.
export function stopStream(key: QueryKey): void {
  controllers.get(idOf(key))?.abort();
}