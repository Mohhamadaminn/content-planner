/** Start is inclusive, end is exclusive; both are instants in the browser's timezone. */
export interface DateRange {
  start: Date;
  end: Date;
}

export function dayRange(now: Date): DateRange {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  return { start: new Date(year, month, day), end: new Date(year, month, day + 1) };
}

/** The Persian week: from Saturday (inclusive) to the next Saturday (exclusive). */
export function weekRange(now: Date): DateRange {
  const year = now.getFullYear();
  const month = now.getMonth();
  const sinceSaturday = (now.getDay() + 1) % 7; // getDay(): Sunday is 0, Saturday is 6
  const day = now.getDate() - sinceSaturday;
  return { start: new Date(year, month, day), end: new Date(year, month, day + 7) };
}

export function isWithin(iso: string, range: DateRange): boolean {
  const time = Date.parse(iso);
  return time >= range.start.getTime() && time < range.end.getTime();
}

const dateFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const monthDayFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
});

export function formatDate(date: Date): string {
  // Assembled by hand: browsers disagree on the order of the Persian date parts.
  const parts = Object.fromEntries(dateFormat.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : timeFormat.format(date);
}

/** "امروز ۱۹:۰۰" for a time of the current day, otherwise the Persian day and month. */
export function formatCardDate(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (isWithin(iso, dayRange(now))) return `امروز ${formatTime(iso)}`;
  return monthDayFormat.format(date);
}
