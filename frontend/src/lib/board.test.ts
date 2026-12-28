import { describe, expect, it } from "vitest";
import type { BoardCard, BoardResponse, ContentStatus } from "../api/types";
import { activeCount, dropIndex, findCard, isPublishDue, moveInColumns, nextStep, toColumns, type Columns } from "./board";

const NOW = new Date(2026, 11, 23, 12, 0);

function card(id: number, status: ContentStatus, position = 0): BoardCard {
  return {
    id,
    title: `c${id}`,
    content_type: "Reel",
    status,
    position,
    content_pillar: 1,
    content_pillar_detail: { id: 1, title: "P", color: "", is_deleted: false },
    publish_at: null,
    published_at: status === "Published" ? new Date(2026, 11, 20).toISOString() : null,
    media_count: 0,
  };
}

function board(): Columns {
  const response: BoardResponse = {
    published_window_days: 30,
    columns: [
      { status: "Planning", contents: [card(1, "Planning", 0), card(2, "Planning", 1), card(3, "Planning", 2)] },
      { status: "Scripting", contents: [card(4, "Scripting", 0)] },
      { status: "Published", contents: [card(9, "Published"), card(8, "Published")] },
    ],
  };
  return toColumns(response);
}

const ids = (cards: BoardCard[]) => cards.map((c) => c.id);

describe("toColumns", () => {
  it("creates a column for every status", () => {
    const columns = board();
    expect(Object.keys(columns)).toEqual(["Planning", "Scripting", "Production", "Editing", "Ready", "Published"]);
    expect(columns.Production).toEqual([]);
  });

  it("ignores a status the frontend does not know", () => {
    const columns = toColumns({
      published_window_days: 30,
      columns: [{ status: "Archived" as ContentStatus, contents: [card(1, "Planning")] }],
    });
    expect(Object.keys(columns)).toHaveLength(6);
    expect(findCard(columns, 1)).toBeUndefined();
  });
});

describe("activeCount", () => {
  it("counts every column except Published", () => {
    expect(activeCount(board())).toBe(4);
  });
});

describe("dropIndex", () => {
  const column = [card(1, "Planning"), card(2, "Planning"), card(3, "Planning")];

  it("appends when the card is dropped on the column itself", () => {
    expect(dropIndex(column, 99, null, false)).toBe(3);
    expect(dropIndex(column, 1, null, false)).toBe(2); // the moved card is not counted
  });

  it("goes before or after the card it is dropped on", () => {
    expect(dropIndex(column, 99, 2, false)).toBe(1);
    expect(dropIndex(column, 99, 2, true)).toBe(2);
  });

  it("does not count the moved card when it is in the same column", () => {
    expect(dropIndex(column, 1, 3, true)).toBe(2); // others are [2, 3]
    expect(dropIndex(column, 3, 1, false)).toBe(0);
  });

  it("appends when the target card is unknown", () => {
    expect(dropIndex(column, 99, 77, false)).toBe(3);
  });
});

describe("moveInColumns", () => {
  it("moves a card to another column at a position and renumbers both columns", () => {
    const next = moveInColumns(board(), 2, "Scripting", 0, NOW);
    expect(ids(next.Planning)).toEqual([1, 3]);
    expect(ids(next.Scripting)).toEqual([2, 4]);
    expect(next.Planning.map((c) => c.position)).toEqual([0, 1]);
    expect(next.Scripting.map((c) => c.position)).toEqual([0, 1]);
    expect(next.Scripting[0].status).toBe("Scripting");
  });

  it("reorders inside a column", () => {
    const next = moveInColumns(board(), 1, "Planning", 2, NOW);
    expect(ids(next.Planning)).toEqual([2, 3, 1]);
  });

  it("clamps the position like the backend", () => {
    expect(ids(moveInColumns(board(), 1, "Scripting", 99, NOW).Scripting)).toEqual([4, 1]);
    expect(ids(moveInColumns(board(), 1, "Scripting", -5, NOW).Scripting)).toEqual([1, 4]);
  });

  it("returns the same object when nothing changes", () => {
    const columns = board();
    expect(moveInColumns(columns, 2, "Planning", 1, NOW)).toBe(columns);
    expect(moveInColumns(columns, 3, "Planning", 2, NOW)).toBe(columns);
    expect(moveInColumns(columns, 99, "Ready", 0, NOW)).toBe(columns);
  });

  it("publishes a card: first in the column with the time of the move", () => {
    const next = moveInColumns(board(), 2, "Published", 5, NOW);
    expect(ids(next.Published)).toEqual([2, 9, 8]);
    expect(next.Published[0].status).toBe("Published");
    expect(next.Published[0].published_at).toBe(NOW.toISOString());
    expect(ids(next.Planning)).toEqual([1, 3]);
  });

  it("does not reorder inside Published", () => {
    const columns = board();
    expect(moveInColumns(columns, 8, "Published", 0, NOW)).toBe(columns);
  });

  it("clears the published time when a card leaves Published", () => {
    const next = moveInColumns(board(), 9, "Ready", 0, NOW);
    expect(next.Ready[0].published_at).toBeNull();
    expect(next.Ready[0].status).toBe("Ready");
    expect(ids(next.Published)).toEqual([8]);
  });

  it("does not change the input", () => {
    const columns = board();
    const before = JSON.stringify(columns);
    moveInColumns(columns, 2, "Scripting", 0, NOW);
    expect(JSON.stringify(columns)).toBe(before);
  });
});

describe("nextStep", () => {
  it("walks the stages in order and stops at Published", () => {
    expect(nextStep("Planning")?.to).toBe("Scripting");
    expect(nextStep("Scripting")?.to).toBe("Production");
    expect(nextStep("Production")?.to).toBe("Editing");
    expect(nextStep("Editing")?.to).toBe("Ready");
    expect(nextStep("Ready")?.to).toBe("Published");
    expect(nextStep("Published")).toBeNull();
  });
});

describe("isPublishDue", () => {
  const at = (date: Date, status: ContentStatus = "Ready") => ({ ...card(1, status), publish_at: date.toISOString() });

  it("is true only for a ready card whose planned time has come", () => {
    expect(isPublishDue(at(new Date(2026, 11, 23, 11, 0)), NOW)).toBe(true);
    expect(isPublishDue(at(new Date(2026, 11, 23, 13, 0)), NOW)).toBe(false);
    expect(isPublishDue(at(new Date(2026, 11, 22), "Editing"), NOW)).toBe(false);
    expect(isPublishDue(card(1, "Ready"), NOW)).toBe(false);
  });
});
