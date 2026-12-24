import { api } from "../api/client";
import type { ContentCard } from "../api/types";
import type { ContentSource } from "../lib/contentForm";

export type ContentDetail = ContentCard & ContentSource;

export type MediaType = "image" | "video" | "document" | "other";

export interface MediaLink {
  id: number;
  name: string;
  url: string;
  media_type: MediaType;
  order: number;
}

export type MediaInput = Pick<MediaLink, "name" | "url" | "media_type">;

export const fetchContent = (id: number) => api.request<ContentDetail>(`/contents/${id}/`);

export const createContent = (body: unknown) => api.request("/contents/", { method: "POST", body });

export const updateContent = (id: number, body: unknown) =>
  api.request(`/contents/${id}/`, { method: "PATCH", body });

export const deleteContent = (id: number) => api.request(`/contents/${id}/`, { method: "DELETE" });

export const fetchMedia = (contentId: number) => api.request<MediaLink[]>(`/contents/${contentId}/media/`);

export const addMedia = (contentId: number, body: MediaInput) =>
  api.request<MediaLink>(`/contents/${contentId}/media/`, { method: "POST", body });

export const updateMedia = (id: number, body: MediaInput) =>
  api.request<MediaLink>(`/media/${id}/`, { method: "PATCH", body });

export const deleteMedia = (id: number) => api.request(`/media/${id}/`, { method: "DELETE" });
