import { api } from "../api/client";
import type { BoardResponse, CalendarItem, IdeaStatus, Page, Pillar } from "../api/types";
import type { DateRange } from "../lib/dates";

export function fetchBoard(): Promise<BoardResponse> {
  return api.request<BoardResponse>("/contents/board/");
}

/** The backend wants ISO 8601 datetimes with an offset; toISOString() gives UTC ("Z"). */
export function fetchCalendar(range: DateRange): Promise<CalendarItem[]> {
  const query = new URLSearchParams({
    from: range.start.toISOString(),
    to: range.end.toISOString(),
  });
  return api.request<CalendarItem[]>(`/contents/calendar/?${query.toString()}`);
}

export async function fetchIdeaCount(status: IdeaStatus): Promise<number> {
  const query = new URLSearchParams({ status });
  const page = await api.request<Page<unknown>>(`/ideas/?${query.toString()}`);
  return page.count;
}

export function fetchPillars(): Promise<Pillar[]> {
  return api.request<Pillar[]>("/pillars/");
}
