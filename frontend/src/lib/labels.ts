import type { ContentStatus, ContentType } from "../api/types";

export const STATUS_LABELS: Record<ContentStatus, string> = {
  Planning: "برنامه‌ریزی",
  Scripting: "سناریو",
  Production: "تولید",
  Editing: "تدوین",
  Ready: "آماده‌ی انتشار",
  Published: "منتشرشده",
};

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  Reel: "ریلز",
  Carousel: "کاروسل",
  Post: "پست",
  Story: "استوری",
  Other: "سایر",
};

// Unknown values (for example a status added by a newer backend) are shown as they are.
export function statusLabel(status: string): string {
  return (STATUS_LABELS as Record<string, string>)[status] ?? status;
}

export function contentTypeLabel(type: string): string {
  return (CONTENT_TYPE_LABELS as Record<string, string>)[type] ?? type;
}
