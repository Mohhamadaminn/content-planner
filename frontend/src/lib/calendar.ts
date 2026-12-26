import type { DateRange } from "./dates";
import { formatDate, weekRange } from "./dates";
import { jalaliMonth, shiftMonth, toDayKey } from "./jalali";

export type CalendarView = "month" | "week";

const monthFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  year: "numeric",
});
const weekdayFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "short",
});
const weekdayLongFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "long",
});
const dayNumberFormat = new Intl.NumberFormat("fa-IR");
const jalaliDayFormat = new Intl.DateTimeFormat("en-US-u-ca-persian", {
  day: "numeric",
});

export function calendarDays(anchor: Date, view: CalendarView): Date[] {
  if (view === "month") return jalaliMonth(anchor);
  const { start } = weekRange(anchor);
  return Array.from({ length: 7 }, (_, index) =>
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + index, 12),
  );
}

export function calendarRange(days: Date[]): DateRange {
  const first = days[0];
  const last = days[days.length - 1];
  return {
    start: new Date(first.getFullYear(), first.getMonth(), first.getDate()),
    end: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1),
  };
}

export function calendarTitle(anchor: Date, view: CalendarView): string {
  if (view === "month") return monthFormat.format(anchor);
  const days = calendarDays(anchor, "week");
  return `${formatDate(days[0])} – ${formatDate(days[days.length - 1])}`;
}

export function calendarWeekdays(): string[] {
  return Array.from({ length: 7 }, (_, index) =>
    weekdayFormat.format(new Date(2024, 0, 6 + index, 12)),
  );
}

export function calendarWeekday(date: Date): string {
  return weekdayLongFormat.format(date);
}

export function calendarDayNumber(date: Date): string {
  return dayNumberFormat.format(Number(jalaliDayFormat.format(date)));
}

export function calendarGrid(days: Date[], view: CalendarView): (Date | null)[] {
  if (view === "week") return days;
  const first = days[0];
  const leading = (first.getDay() + 1) % 7;
  return [...Array<Date | null>(leading).fill(null), ...days];
}

export function shiftCalendar(anchor: Date, view: CalendarView, step: 1 | -1): Date {
  if (view === "month") return shiftMonth(anchor, step);
  const { start } = weekRange(anchor);
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * step, 12);
}

export function calendarDayKey(date: Date): string {
  return toDayKey(date);
}
