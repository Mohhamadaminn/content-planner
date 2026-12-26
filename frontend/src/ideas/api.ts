import { api } from "../api/client";
import type { ContentType, Idea, IdeaStatus, Page } from "../api/types";
import type { IdeaPayload } from "../lib/ideaForm";

export function fetchIdeas(status: IdeaStatus | "", page: number): Promise<Page<Idea>> {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  return api.request<Page<Idea>>(`/ideas/?${query.toString()}`);
}

export const createIdea = (body: IdeaPayload) =>
  api.request<Idea>("/ideas/", { method: "POST", body });

export const updateIdea = (id: number, body: Partial<IdeaPayload>) =>
  api.request<Idea>(`/ideas/${id}/`, { method: "PATCH", body });

export const deleteIdea = (id: number) =>
  api.request<void>(`/ideas/${id}/`, { method: "DELETE" });

export const convertIdea = (id: number, contentType: ContentType, pillarId: number) =>
  api.request<{ id: number }>(`/ideas/${id}/convert/`, {
    method: "POST",
    body: { content_type: contentType, content_pillar: pillarId },
  });
