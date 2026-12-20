import type { BoardResponse, CalendarItem, ContentStatus } from "../api/types";
import { isWithin, type DateRange } from "./dates";

export interface BoardStats {
  ready: number;
  inProduction: number;
  published: number;
  publishedWindowDays: number;
}

const IN_PRODUCTION: ContentStatus[] = ["Scripting", "Production", "Editing"];

export function boardStats(board: BoardResponse): BoardStats {
  const count = (statuses: ContentStatus[]) =>
    board.columns
      .filter((column) => statuses.includes(column.status))
      .reduce((total, column) => total + column.contents.length, 0);
  return {
    ready: count(["Ready"]),
    inProduction: count(IN_PRODUCTION),
    published: count(["Published"]),
    publishedWindowDays: board.published_window_days,
  };
}

export interface WeekPlan {
  /** Contents that are not published yet and are planned inside the week. */
  planned: number;
  /** The same, from now until the end of the week. */
  untilWeekEnd: number;
}

export function weekPlan(items: CalendarItem[], now: Date, week: DateRange): WeekPlan {
  const pending = items.filter(
    (item) => item.status !== "Published" && isWithin(item.calendar_at, week),
  );
  const nowTime = now.getTime();
  return {
    planned: pending.length,
    untilWeekEnd: pending.filter((item) => Date.parse(item.calendar_at) >= nowTime).length,
  };
}

export function todayItems(items: CalendarItem[], day: DateRange): CalendarItem[] {
  return items.filter((item) => isWithin(item.calendar_at, day));
}
