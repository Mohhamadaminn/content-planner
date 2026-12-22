import { describe, expect, it } from "vitest";
import type { BoardCard, BoardResponse, CalendarItem, ContentStatus } from "../api/types";
import { boardStats, todayItems, weekPlan } from "./dashboard";
import { dayRange, weekRange } from "./dates";

const PILLAR = { id: 1, title: "P", color: "", is_deleted: false };

function card(id: number, status: ContentStatus): BoardCard {
  return {
    id,
    title: `c${id}`,
    content_type: "Reel",
    status,
    position: 0,
    content_pillar: 1,
    content_pillar_detail: PILLAR,
    publish_at: null,
    published_at: null,
    media_count: 0,
  };
}

function item(id: number, status: ContentStatus, at: Date): CalendarItem {
  return { ...card(id, status), calendar_at: at.toISOString() };
}

describe("boardStats", () => {
  it("groups the columns the way the dashboard shows them", () => {
    const board: BoardResponse = {
      published_window_days: 30,
      columns: [
        { status: "Planning", contents: [card(1, "Planning")] },
        { status: "Scripting", contents: [card(2, "Scripting"), card(3, "Scripting")] },
        { status: "Production", contents: [card(4, "Production")] },
        { status: "Editing", contents: [card(5, "Editing")] },
        { status: "Ready", contents: [card(6, "Ready"), card(7, "Ready"), card(8, "Ready")] },
        { status: "Published", contents: [card(9, "Published")] },
      ],
    };

    expect(boardStats(board)).toEqual({
      ready: 3,
      inProduction: 4,
      published: 1,
      publishedWindowDays: 30,
    });
  });

  it("returns zeros for an empty board", () => {
    const empty: BoardResponse = { published_window_days: 30, columns: [] };
    expect(boardStats(empty)).toEqual({
      ready: 0,
      inProduction: 0,
      published: 0,
      publishedWindowDays: 30,
    });
  });
});

describe("weekPlan", () => {
  const now = new Date(2026, 11, 23, 12, 0); // Wednesday noon
  const week = weekRange(now); // 19 Dec (Sat) to 26 Dec (Sat)

  it("counts unpublished contents planned in the week, and those still ahead", () => {
    const items = [
      item(1, "Planning", new Date(2026, 11, 20, 10)), // earlier this week
      item(2, "Scripting", new Date(2026, 11, 24, 9)),
      item(3, "Ready", new Date(2026, 11, 25, 23, 59)), // last minute of the week
      item(4, "Published", new Date(2026, 11, 22, 9)), // already out: not counted
      item(5, "Planning", new Date(2026, 11, 26, 0, 0)), // next week
    ];

    expect(weekPlan(items, now, week)).toEqual({ planned: 3, untilWeekEnd: 2 });
  });

  it("is zero without items", () => {
    expect(weekPlan([], now, week)).toEqual({ planned: 0, untilWeekEnd: 0 });
  });
});

describe("todayItems", () => {
  it("keeps only the items of the local day", () => {
    const day = dayRange(new Date(2026, 11, 23, 12));
    const items = [
      item(1, "Planning", new Date(2026, 11, 22, 23, 59)),
      item(2, "Planning", new Date(2026, 11, 23, 0, 0)),
      item(3, "Published", new Date(2026, 11, 23, 23, 59)),
      item(4, "Planning", new Date(2026, 11, 24, 0, 0)),
    ];

    expect(todayItems(items, day).map((entry) => entry.id)).toEqual([2, 3]);
  });
});
