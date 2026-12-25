import { api } from "../api/client";
import type { Pillar } from "../api/types";
import type { CategoryPatch, CategoryPayload } from "../lib/categories";

export function fetchPillars(): Promise<Pillar[]> {
  return api.request<Pillar[]>("/pillars/");
}

export function createPillar(body: CategoryPayload): Promise<Pillar> {
  return api.request<Pillar>("/pillars/", { method: "POST", body });
}

export function updatePillar(id: number, body: CategoryPatch): Promise<Pillar> {
  return api.request<Pillar>(`/pillars/${id}/`, { method: "PATCH", body });
}

export function deletePillar(id: number): Promise<null> {
  return api.request<null>(`/pillars/${id}/`, { method: "DELETE" });
}

export function reorderPillars(ids: number[]): Promise<Pillar[]> {
  return api.request<Pillar[]>("/pillars/reorder/", { method: "POST", body: { ids } });
}
