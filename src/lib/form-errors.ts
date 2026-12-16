// TanStack Form range les erreurs dans un tableau dont le contenu dépend du validateur :
// une chaîne (validateur maison) ou une « issue » Standard Schema { message } (zod, valibot…).
// Une seule fonction pour en tirer le texte à afficher.
export function firstErrorMessage(errors: readonly unknown[]): string | undefined {
  for (const error of errors) {
    if (typeof error === "string" && error) return error;
    if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  }
  return undefined;
}
