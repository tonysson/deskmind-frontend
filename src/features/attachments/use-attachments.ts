import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPostForm } from "../../lib/api";

// 9.2b : ce que l'IA a lu dans l'image. null = pas visible.
export interface ImageFacts {
  description: string;
  screen: string | null;
  errorMessage: string | null;
  errorCode: string | null;
  references: string[];
}

// 9.2a : le contrat de /tickets/:id/attachments (recopié du backend).
export interface Attachment {
  id: string;
  width: number;
  height: number;
  createdAt: string;
  facts: ImageFacts | null; // null = pas encore lue
}

const attachmentsPath = (ticketId: string) => `/tickets/${encodeURIComponent(ticketId)}/attachments`;

// L'adresse mise dans <img src>. Le navigateur y joint tout seul le cookie de session : l'image reste privée.
export const attachmentUrl = (ticketId: string, id: string) => `/api${attachmentsPath(ticketId)}/${id}`;

export const attachmentsQuery = (ticketId: string) =>
  queryOptions({
    queryKey: ["attachments", ticketId],
    queryFn: ({ signal }) => apiGet<Attachment[]>(attachmentsPath(ticketId), signal),
  });

export function useAddAttachment(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiPostForm<Attachment>(attachmentsPath(ticketId), form);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attachmentsQuery(ticketId).queryKey }),
  });
}

// 9.2b : demande à l'IA de lire l'image. Le serveur garde le résultat : redemander ne coûte rien.
export function useReadAttachment(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost<ImageFacts>(`${attachmentsPath(ticketId)}/${id}/facts`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attachmentsQuery(ticketId).queryKey }),
  });
}