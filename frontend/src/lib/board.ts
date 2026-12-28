import type { BoardCard, BoardResponse, ContentStatus } from "../api/types";

export const STATUS_ORDER: ContentStatus[] = [
  "Planning",
  "Scripting",
  "Production",
  "Editing",
  "Ready",
  "Published",
];

export type Columns = Record<ContentStatus, BoardCard[]>;

const NEXT_STEPS: Record<ContentStatus, { to: ContentStatus; label: string } | null> = {
  Planning: { to: "Scripting", label: "انتقال به سناریو" },
  Scripting: { to: "Production", label: "انتقال به تولید" },
  Production: { to: "Editing", label: "انتقال به تدوین" },
  Editing: { to: "Ready", label: "انتقال به آماده‌ی انتشار" },
  Ready: { to: "Published", label: "ثبت به‌عنوان منتشرشده" },
  Published: null,
};

/** The stage that follows, or null for the last one and for unknown values. */
export function nextStep(status: ContentStatus): { to: ContentStatus; label: string } | null {
  return NEXT_STEPS[status] ?? null;
}

/** A ready card whose planned publish time has come. */
export function isPublishDue(card: BoardCard, now: Date): boolean {
  return card.status === "Ready" && card.publish_at !== null && new Date(card.publish_at) <= now;
}

/** Every status gets a column, even if the server sent none for it. */
export function toColumns(board: BoardResponse): Columns {
  const columns = Object.fromEntries(STATUS_ORDER.map((status) => [status, [] as BoardCard[]])) as Columns;
  for (const column of board.columns) {
    if (column.status in columns) columns[column.status] = column.contents;
  }
  return columns;
}

export function findCard(columns: Columns, id: number): BoardCard | undefined {
  for (const status of STATUS_ORDER) {
    const card = columns[status].find((candidate) => candidate.id === id);
    if (card) return card;
  }
  return undefined;
}

/** Cards that are still in progress: every column except Published. */
export function activeCount(columns: Columns): number {
  return STATUS_ORDER.filter((status) => status !== "Published").reduce(
    (total, status) => total + columns[status].length,
    0,
  );
}

/**
 * The position a dropped card gets in its target column, in the same terms as
 * the backend: an index in the column without the moved card.
 */
export function dropIndex(
  column: BoardCard[],
  activeId: number,
  overCardId: number | null,
  placeAfter: boolean,
): number {
  const others = column.filter((card) => card.id !== activeId);
  if (overCardId === null) return others.length;
  const at = others.findIndex((card) => card.id === overCardId);
  if (at === -1) return others.length;
  return placeAfter ? at + 1 : at;
}

function sameOrder(a: BoardCard[], b: BoardCard[]): boolean {
  return a.length === b.length && a.every((card, index) => card.id === b[index].id);
}

function renumber(cards: BoardCard[]): BoardCard[] {
  return cards.map((card, index) => (card.position === index ? card : { ...card, position: index }));
}

/**
 * Applies a move the way the backend will: Published ignores the position and
 * puts the card first (newest), every other column clamps it. Returns the same
 * object when nothing changes, so callers can skip the request.
 */
export function moveInColumns(
  columns: Columns,
  cardId: number,
  toStatus: ContentStatus,
  toIndex: number,
  now: Date,
): Columns {
  const card = findCard(columns, cardId);
  if (!card) return columns;
  const from = card.status;
  if (from === "Published" && toStatus === "Published") return columns;

  const others = columns[toStatus].filter((candidate) => candidate.id !== cardId);
  const index = toStatus === "Published" ? 0 : Math.min(Math.max(toIndex, 0), others.length);
  const moved: BoardCard = {
    ...card,
    status: toStatus,
    published_at: toStatus === "Published" ? now.toISOString() : null,
  };
  const target = [...others.slice(0, index), moved, ...others.slice(index)];
  if (from === toStatus && sameOrder(columns[from], target)) return columns;

  const next: Columns = { ...columns, [toStatus]: toStatus === "Published" ? target : renumber(target) };
  if (from !== toStatus) {
    const rest = columns[from].filter((candidate) => candidate.id !== cardId);
    next[from] = from === "Published" ? rest : renumber(rest);
  }
  return next;
}
