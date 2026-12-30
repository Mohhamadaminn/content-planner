import type { BoardResponse, CalendarItem, ContentStatus } from "../api/types";
import { dayRange, isWithin, type DateRange } from "./dates";

export interface BoardStats {
  ready: number;
  inProduction: number;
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
  };
}

export interface DayCount {
  date: Date;
  count: number;
}

/** The given day and the six after it, in the browser's timezone. */
export function aheadRange(now: Date): DateRange {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  return { start: new Date(year, month, day), end: new Date(year, month, day + 7) };
}

/** How many calendar items fall on each day of aheadRange. */
export function dayCounts(items: CalendarItem[], now: Date): DayCount[] {
  const { start } = aheadRange(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index, 12);
    const day = dayRange(date);
    return { date, count: items.filter((item) => isWithin(item.calendar_at, day)).length };
  });
}

export function todayItems(items: CalendarItem[], day: DateRange): CalendarItem[] {
  return items.filter((item) => isWithin(item.calendar_at, day));
}
