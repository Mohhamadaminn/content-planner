import { closestCorners, pointerWithin, rectIntersection, type CollisionDetection } from "@dnd-kit/core";
import type { Columns } from "../lib/board";
import type { CardDropData } from "./BoardCardItem";
import type { ColumnDropData } from "./BoardColumn";

type DropData = ColumnDropData | CardDropData | undefined;

/**
 * Picks the column first, then a card inside it. closestCorners alone prefers a
 * small card in the next column over a tall empty column, which made empty
 * columns unreachable.
 */
export function boardCollision(columns: Columns): CollisionDetection {
  return (args) => {
    const columnContainers = args.droppableContainers.filter(
      (container) => (container.data.current as DropData)?.type === "column",
    );
    // The keyboard sensor has no pointer: use the dragged card's overlap instead.
    const detect = args.pointerCoordinates ? pointerWithin : rectIntersection;
    const hits = detect({ ...args, droppableContainers: columnContainers });
    const hit = columnContainers.find((container) => container.id === hits[0]?.id);
    if (!hit) return []; // outside every column: dropping here does nothing

    const { status } = hit.data.current as ColumnDropData;
    const cardIds = new Set(columns[status].map((card) => card.id));
    const cards = args.droppableContainers.filter((container) => {
      const data = container.data.current as DropData;
      return data?.type === "card" && cardIds.has(data.cardId);
    });
    return cards.length > 0 ? closestCorners({ ...args, droppableContainers: cards }) : hits;
  };
}
