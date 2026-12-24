import { infiniteQueryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet } from "../../lib/api";
import type { AskScope, Citation, Feedback } from "./types";

// 5.9c : relire ses conversations. Le contrat de GET /conversations (recopié du backend).
export interface ConversationSummary {
  id: string;
  title: string;
  lastMessageAt: string;
}

export interface StoredExchange {
  id: string;
  question: string;
  scope: AskScope;
  answered: boolean;
  answer: string;
  citations: Citation[];
  feedback: Feedback | null; // 5.9d
  createdAt: string;
}

interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

const PAGE_SIZE = 20;

function fetchPage<T>(path: string, after: string | undefined, signal: AbortSignal): Promise<Page<T>> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
  if (after) params.set("after", after);
  return apiGet<Page<T>>(`${path}?${params.toString()}`, signal);
}

export const conversationsQuery = () =>
  infiniteQueryOptions({
    queryKey: ["conversations", "list"] as const,
    queryFn: ({ pageParam, signal }) => fetchPage<ConversationSummary>("/conversations", pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // Relue à chaque affichage de la page, et après chaque réponse (voir streamAnswer dans use-ask-stream.ts).
    staleTime: 0,
  });

// Les échanges d'une conversation, tels qu'ils étaient À L'OUVERTURE : une photo, jamais relue toute seule.
// Les questions posées ensuite s'affichent en direct au-dessus : une relecture les ferait apparaître DEUX fois.
// openKey change à chaque ouverture : rouvrir la conversation prend une nouvelle photo, à jour.
export const storedExchangesQuery = (conversationId: string, openKey: string) =>
  infiniteQueryOptions({
    queryKey: ["conversations", "opened", conversationId, openKey] as const,
    queryFn: ({ pageParam, signal }) =>
      fetchPage<StoredExchange>(`/conversations/${encodeURIComponent(conversationId)}/exchanges`, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: Infinity,
    gcTime: Infinity, // changer de page et revenir ne doit pas reprendre la photo
  });

// 5.9c-4 : supprimer pour de bon. Succès OU erreur (404 : déjà supprimée dans un autre onglet) : la liste est périmée.
// onDeleted est ici, et pas dans mutate() : la liste relue fait disparaître la ligne, et Query n'appelle plus
// les fonctions passées à mutate() quand leur composant n'est plus à l'écran.
export function useDeleteConversation(onDeleted: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => apiDelete(`/conversations/${encodeURIComponent(conversationId)}`),
    onSuccess: onDeleted,
    onSettled: () => queryClient.invalidateQueries({ queryKey: conversationsQuery().queryKey }),
  });
}