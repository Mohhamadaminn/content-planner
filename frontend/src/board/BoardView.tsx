import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useState } from "react";
import type { ContentStatus } from "../api/types";
import { confirmDialog } from "../components/confirmDialog";
import { dropIndex, findCard, STATUS_ORDER, type Columns } from "../lib/board";
import { formatNumber } from "../lib/format";
import type { CardDropData } from "./BoardCardItem";
import { BoardCardOverlay } from "./BoardCardItem";
import { BoardColumn, type ColumnDropData, type DropIndicator } from "./BoardColumn";
import { boardCollision } from "./collision";

interface DropTarget {
  status: ContentStatus;
  index: number;
  indicator: DropIndicator;
}

const LEAVE_PUBLISHED_MESSAGE = "با خارج‌کردن از «منتشرشده»، زمان انتشار واقعی پاک می‌شود. ادامه می‌دهی؟";

const SCREEN_READER_INSTRUCTIONS =
  "برای برداشتن کارت، کلید فاصله یا Enter را بزن. با کلیدهای جهت‌دار جابه‌جایش کن؛ دوباره فاصله یا Enter برای رها کردن و Escape برای لغو.";

function sameTarget(a: DropTarget | null, b: DropTarget | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.status === b.status &&
    a.index === b.index &&
    a.indicator.cardId === b.indicator.cardId &&
    a.indicator.after === b.indicator.after
  );
}

export function BoardView({
  columns,
  windowDays,
  pillarId,
  now,
  onMove,
}: {
  columns: Columns;
  windowDays: number;
  /** While a pillar filter is on, the shown index is not the real position, so dragging is off. */
  pillarId: number | null;
  now: Date;
  onMove: (cardId: number, toStatus: ContentStatus, toIndex: number) => void;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const [activeId, setActiveId] = useState<number | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const dragDisabled = pillarId !== null;
  const activeCard = activeId === null ? undefined : findCard(columns, activeId);

  /** Turns what is under the dragged card into a column and a position. */
  function resolveTarget(event: DragMoveEvent | DragEndEvent): DropTarget | null {
    const { active, over } = event;
    const source = findCard(columns, Number(active.id));
    if (!over || !source) return null;

    const data = over.data.current as ColumnDropData | CardDropData | undefined;
    if (!data) return null;

    let result: DropTarget | null;
    if (data.type === "column") {
      result = {
        status: data.status,
        index: dropIndex(columns[data.status], source.id, null, false),
        indicator: { cardId: null, after: false },
      };
    } else {
      if (data.cardId === source.id) return null; // still over its own place
      const overCard = findCard(columns, data.cardId);
      if (!overCard) return null;
      const dragged = active.rect.current.translated;
      const after = dragged ? dragged.top + dragged.height / 2 > over.rect.top + over.rect.height / 2 : false;
      result = {
        status: overCard.status,
        index: dropIndex(columns[overCard.status], source.id, overCard.id, after),
        indicator: { cardId: overCard.id, after },
      };
    }
    // Published is ordered by its time, so reordering inside it makes no sense.
    if (source.status === "Published" && result.status === "Published") return null;
    return result;
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragMove(event: DragMoveEvent) {
    const next = resolveTarget(event);
    setTarget((previous) => (sameTarget(previous, next) ? previous : next));
  }

  async function handleDragEnd(event: DragEndEvent) {
    const resolved = resolveTarget(event);
    const source = findCard(columns, Number(event.active.id));
    setActiveId(null);
    setTarget(null);
    if (!resolved || !source) return;
    // Leaving Published deletes the real publish time for good.
    if (source.status === "Published" && resolved.status !== "Published") {
      const confirmed = await confirmDialog({
        message: LEAVE_PUBLISHED_MESSAGE,
        confirmLabel: "جابه‌جا کن",
        danger: true,
      });
      if (!confirmed) return;
    }
    onMove(source.id, resolved.status, resolved.index);
  }

  function handleDragCancel() {
    setActiveId(null);
    setTarget(null);
  }

  // An empty board already has its own illustration.
  const boardEmpty = STATUS_ORDER.every((status) => columns[status].length === 0);
  const titleOf = (id: string | number) => findCard(columns, Number(id))?.title ?? "";

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={boardCollision(columns)}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      accessibility={{
        screenReaderInstructions: { draggable: SCREEN_READER_INSTRUCTIONS },
        announcements: {
          onDragStart: ({ active }) => `کارت «${titleOf(active.id)}» برداشته شد.`,
          onDragOver: () => undefined,
          onDragEnd: ({ active }) => `کارت «${titleOf(active.id)}» رها شد.`,
          onDragCancel: ({ active }) => `جابه‌جایی کارت «${titleOf(active.id)}» لغو شد.`,
        },
      }}
    >
      <div className="board-scroll">
        <div className="board-columns">
          {STATUS_ORDER.map((status) => {
            const all = columns[status];
            const cards = pillarId === null ? all : all.filter((card) => card.content_pillar === pillarId);
            return (
              <BoardColumn
                key={status}
                status={status}
                cards={cards}
                note={status === "Published" ? `${formatNumber(windowDays)} روز اخیر` : undefined}
                now={now}
                dragDisabled={dragDisabled}
                indicator={target?.status === status && status !== "Published" ? target.indicator : null}
                isTarget={target?.status === status}
                showArt={!boardEmpty}
              />
            );
          })}
        </div>
      </div>
      <DragOverlay>{activeCard ? <BoardCardOverlay card={activeCard} now={now} /> : null}</DragOverlay>
    </DndContext>
  );
}
