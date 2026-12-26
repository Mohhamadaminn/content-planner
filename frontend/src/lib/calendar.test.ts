import { describe, expect, it } from "vitest";
import {
  calendarDays,
  calendarDayNumber,
  calendarGrid,
  calendarRange,
  calendarWeekdays,
  shiftCalendar,
} from "./calendar";
import { weekRange } from "./dates";

describe("calendar date ranges", () => {
  it("uses seven Persian week days from Saturday through Friday", () => {
    const days = calendarDays(new Date(2026, 11, 24), "week");

    expect(days).toHaveLength(7);
    expect(days[0].getDay()).toBe(6);
    expect(days[6].getDay()).toBe(5);
    expect(calendarWeekdays()).toHaveLength(7);
  });

  it("makes month grid begin on Saturday and keeps its API range within a month", () => {
    const days = calendarDays(new Date(2026, 11, 24), "month");
    const grid = calendarGrid(days, "month");
    const range = calendarRange(days);

    expect(grid.slice(0, (days[0].getDay() + 1) % 7).every((day) => day === null)).toBe(true);
    expect(range.start.getTime()).toBeLessThan(range.end.getTime());
    expect(range.end.getTime() - range.start.getTime()).toBeLessThan(32 * 24 * 60 * 60 * 1000);
  });

  it("shifts weeks by exactly seven local calendar days", () => {
    const date = new Date(2026, 11, 24, 12);
    const shifted = shiftCalendar(date, "week", 1);
    const { start } = weekRange(date);
    const shiftedMidnight = new Date(
      shifted.getFullYear(),
      shifted.getMonth(),
      shifted.getDate(),
    );

    expect(shiftedMidnight.getTime() - start.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
    expect(calendarDayNumber(date)).toBeTruthy();
  });
});
