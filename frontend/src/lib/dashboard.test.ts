import { describe, expect, it } from "vitest";
import type { BoardCard, BoardResponse, CalendarItem, ContentStatus } from "../api/types";
import { aheadRange, boardStats, dayCounts, todayItems } from "./dashboard";
import { dayRange } from "./dates";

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
    });
  });

  it("returns zeros for an empty board", () => {
    const empty: BoardResponse = { published_window_days: 30, columns: [] };
    expect(boardStats(empty)).toEqual({
      ready: 0,
      inProduction: 0,
    });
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

describe("dayCounts", () => {
  const now = new Date(2026, 11, 30, 18, 0);

  it("covers today and the six days after it, across a year boundary", () => {
    const { start, end } = aheadRange(now);
    expect(start).toEqual(new Date(2026, 11, 30));
    expect(end).toEqual(new Date(2027, 0, 6));
  });

  it("counts the items of each local day", () => {
    const items = [
      item(1, "Planning", new Date(2026, 11, 29, 23, 59)), // yesterday: not counted
      item(2, "Published", new Date(2026, 11, 30, 0, 0)),
      item(3, "Ready", new Date(2026, 11, 30, 23, 59)),
      item(4, "Planning", new Date(2027, 0, 5, 12)),
      item(5, "Planning", new Date(2027, 0, 6, 0, 0)), // after the range
    ];

    expect(dayCounts(items, now).map((day) => day.count)).toEqual([2, 0, 0, 0, 0, 0, 1]);
  });
});
