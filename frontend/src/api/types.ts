export type ContentStatus = "Planning" | "Scripting" | "Production" | "Editing" | "Ready" | "Published";
export type ContentType = "Reel" | "Carousel" | "Post" | "Story" | "Other";
export type IdeaStatus = "Raw" | "UnderReview" | "Approved";
export type HomeView = "dashboard" | "board" | "ideas" | "calendar";
export type AvatarPreset =
  | "female-1"
  | "female-2"
  | "female-3"
  | "female-4"
  | "female-5"
  | "female-6"
  | "male-1"
  | "male-2"
  | "male-3"
  | "male-4"
  | "male-5"
  | "male-6";

/** Lets the UI show a pillar even after it was deleted. */
export interface PillarSummary {
  id: number;
  title: string;
  color: string;
  is_deleted: boolean;
}

export interface Pillar {
  id: number;
  title: string;
  description: string;
  color: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ContentCard {
  id: number;
  title: string;
  content_type: ContentType;
  status: ContentStatus;
  position: number;
  content_pillar: number;
  content_pillar_detail: PillarSummary;
  publish_at: string | null;
  published_at: string | null;
}

export interface BoardCard extends ContentCard {
  media_count: number;
}

export interface CalendarItem extends ContentCard {
  /** published_at for a published content, publish_at for every other one. */
  calendar_at: string;
}

export interface BoardColumn {
  status: ContentStatus;
  contents: BoardCard[];
}

export interface BoardResponse {
  published_window_days: number;
  columns: BoardColumn[];
}

export interface Page<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Idea {
  id: number;
  content_pillar: number | null;
  content_pillar_detail: PillarSummary | null;
  title: string;
  description: string;
  content_type: ContentType | "";
  source: string;
  priority: 1 | 2 | 3;
  status: IdeaStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}
