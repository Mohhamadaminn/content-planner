// Persian months are found with Intl, one Gregorian day at a time: no conversion formulas.
const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", { day: "numeric" });

const jalaliDay = (date: Date) => Number(parts.format(date));
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
const monthStart = (date: Date) => addDays(date, 1 - jalaliDay(date));

/** Every day (at noon) of the Persian month that contains `date`. */
export function jalaliMonth(date: Date): Date[] {
  const days = [monthStart(date)];
  for (let next = addDays(days[0], 1); jalaliDay(next) !== 1; next = addDays(next, 1)) days.push(next);
  return days;
}

export function shiftMonth(date: Date, step: 1 | -1): Date {
  return monthStart(addDays(monthStart(date), step === 1 ? 32 : -1));
}

export function toDayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const dateParts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });

/** The part order of the locale data differs between browsers, so it is fixed here. */
function partsOf(date: Date) {
  const parts = dateParts.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { day: get("day"), month: get("month"), year: get("year") };
}

export function formatJalaliMonth(date: Date): string {
  const { month, year } = partsOf(date);
  return `${month} ${year}`;
}

export function formatJalaliDay(date: Date): string {
  return `${partsOf(date).day} ${formatJalaliMonth(date)}`;
}

export const jalaliMonthName = (date: Date): string => partsOf(date).month;
