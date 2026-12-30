import { useDroppable } from "@dnd-kit/core";
import { Fragment } from "react";
import type { BoardCard, ContentStatus } from "../api/types";
import { formatNumber } from "../lib/format";
import { statusLabel } from "../lib/labels";
import { BoardCardItem } from "./BoardCardItem";
import standingArt from "../assets/illustrations/published.svg";
import "../components/pickers.css";

/** What a column tells the droppable under the pointer. */
export interface ColumnDropData {
  type: "column";
  status: ContentStatus;
}

/** Where the dragged card would land: before or after a card, or at the end. */
export interface DropIndicator {
  cardId: number | null;
  after: boolean;
}

function DropLine() {
  return <div className="drop-line" aria-hidden="true" />;
}

export function BoardColumn({
  status,
  cards,
  note,
  now,
  dragDisabled,
  indicator,
  isTarget,
  showArt,
}: {
  status: ContentStatus;
  cards: BoardCard[];
  note?: string;
  now: Date;
  dragDisabled: boolean;
  indicator: DropIndicator | null;
  isTarget: boolean;
  showArt: boolean;
}) {
  const dropData: ColumnDropData = { type: "column", status };
  const { setNodeRef } = useDroppable({ id: `column-${status}`, data: dropData });

  return (
    <section
      ref={setNodeRef}
      className={`board-column bg-${status.toLowerCase()}${isTarget ? " is-target" : ""}`}
      aria-label={statusLabel(status)}
    >
      <header className="board-column-head">
        <span className={`status-dot dot-${status.toLowerCase()}`} aria-hidden="true" />
        <h2>{statusLabel(status)}</h2>
        {note && <span className="board-column-note">{note}</span>}
        <span className="board-column-count">{formatNumber(cards.length)}</span>
      </header>
      <div className="board-column-body">
        {cards.map((card) => (
          <Fragment key={card.id}>
            {indicator?.cardId === card.id && !indicator.after && <DropLine />}
            <BoardCardItem card={card} now={now} dragDisabled={dragDisabled} />
            {indicator?.cardId === card.id && indicator.after && <DropLine />}
          </Fragment>
        ))}
        {indicator && indicator.cardId === null && <DropLine />}
        {showArt && status === "Published" && <img className="scene scene-standing" src={standingArt} alt="" />}
      </div>
    </section>
  );
}
