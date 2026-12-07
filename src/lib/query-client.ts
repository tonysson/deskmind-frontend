import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 s de fraîcheur : aucun nouvel appel
      refetchOnWindowFocus: false,
      // On réessaie les pannes réseau et les 5xx, jamais les 4xx.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) return false;
        return failureCount < 2;
      },
    },
  },
});