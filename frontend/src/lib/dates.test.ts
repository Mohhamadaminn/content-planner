import { describe, expect, it } from "vitest";
import { dayRange, formatCardDate, formatDate, formatTime, isWithin, weekRange } from "./dates";

// 19 December 2026 is a Saturday (28 Azar 1405).
const SATURDAY = new Date(2026, 11, 19, 8, 0);

describe("weekRange", () => {
  it("starts on Saturday and lasts seven days, whatever the weekday is", () => {
    for (let offset = 0; offset < 7; offset++) {
      const now = new Date(2026, 11, 19 + offset, 15, 30);
      const { start, end } = weekRange(now);
      expect(start).toEqual(new Date(2026, 11, 19));
      expect(end).toEqual(new Date(2026, 11, 26));
    }
  });

  it("moves to the next week on the following Saturday at midnight", () => {
    const { start } = weekRange(new Date(2026, 11, 26, 0, 0));
    expect(start).toEqual(new Date(2026, 11, 26));
  });

  it("crosses a month and a year boundary", () => {
    const { start, end } = weekRange(new Date(2027, 0, 2, 12)); // Saturday
    expect(start).toEqual(new Date(2027, 0, 2));
    expect(end).toEqual(new Date(2027, 0, 9));
    const { start: before } = weekRange(new Date(2027, 0, 1, 12)); // Friday
    expect(before).toEqual(new Date(2026, 11, 26));
  });
});

describe("dayRange", () => {
  it("covers the local day", () => {
    expect(dayRange(new Date(2026, 11, 23, 22, 15))).toEqual({
      start: new Date(2026, 11, 23),
      end: new Date(2026, 11, 24),
    });
  });
});

describe("isWithin", () => {
  const range = dayRange(SATURDAY);

  it("includes the start and excludes the end", () => {
    expect(isWithin(range.start.toISOString(), range)).toBe(true);
    expect(isWithin(new Date(range.end.getTime() - 1).toISOString(), range)).toBe(true);
    expect(isWithin(range.end.toISOString(), range)).toBe(false);
    expect(isWithin(new Date(range.start.getTime() - 1).toISOString(), range)).toBe(false);
  });

  it("rejects values that are not dates", () => {
    expect(isWithin("not a date", range)).toBe(false);
  });
});

describe("formatting", () => {
  it("formats the Persian date", () => {
    const text = formatDate(SATURDAY);
    expect(text).toContain("۲۸");
    expect(text).toContain("آذر");
    expect(text).toContain("۱۴۰۵");
  });

  it("formats a time with Persian digits on a 24 hour clock", () => {
    expect(formatTime(new Date(2026, 11, 19, 19, 0).toISOString())).toBe("۱۹:۰۰");
    expect(formatTime(new Date(2026, 11, 19, 0, 5).toISOString())).toBe("۰۰:۰۵");
  });

  it("returns an empty string for an invalid time", () => {
    expect(formatTime("nope")).toBe("");
  });
});

describe("formatCardDate", () => {
  const now = new Date(2026, 11, 19, 8, 0);

  it("shows the time for the current day", () => {
    expect(formatCardDate(new Date(2026, 11, 19, 19, 0).toISOString(), now)).toBe("امروز ۱۹:۰۰");
  });

  it("shows the Persian day and month for other days", () => {
    expect(formatCardDate(new Date(2026, 11, 22, 19, 0).toISOString(), now)).toBe("۱ دی");
    expect(formatCardDate(new Date(2026, 11, 18, 23, 59).toISOString(), now)).toBe("۲۷ آذر");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatCardDate("nope", now)).toBe("");
  });
});
