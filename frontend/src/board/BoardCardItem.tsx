import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useContext } from "react";
import type { BoardCard } from "../api/types";
import { CalendarIcon, PaperclipIcon } from "../components/icons";
import { CardOpenContext } from "../content/CardOpenContext";
import { PillarChip } from "../dashboard/PillarChip";
import { formatCardDate } from "../lib/dates";
import { formatNumber } from "../lib/format";
import { NextStepButton } from "./NextStepButton";
import { contentTypeLabel } from "../lib/labels";

/** What a card tells the droppable under the pointer. */
export interface CardDropData {
  type: "card";
  cardId: number;
}

export function CardContent({ card, now }: { card: BoardCard; now: Date }) {
  // A published card shows when it went out, every other one when it is planned.
  const dateText = formatCardDate((card.status === "Published" ? card.published_at : card.publish_at) ?? "", now);

  return (
    <>
      <h3 className="board-card-title">{card.title}</h3>
      <div className="board-card-chips">
        <PillarChip
          id={card.content_pillar_detail.id}
          title={card.content_pillar_detail.title}
          color={card.content_pillar_detail.color}
        />
        <span className="chip chip-type">{contentTypeLabel(card.content_type)}</span>
      </div>
      <div className="board-card-meta">
        <span className="board-card-date">
          {dateText && (
            <>
              <CalendarIcon size={14} />
              {dateText}
            </>
          )}
        </span>
        <span className="board-card-media" aria-label={`${formatNumber(card.media_count)} پیوست`}>
          <PaperclipIcon size={14} />
          {formatNumber(card.media_count)}
        </span>
      </div>
    </>
  );
}

/** The copy that follows the pointer while a card is dragged. */
export function BoardCardOverlay({ card, now }: { card: BoardCard; now: Date }) {
  return (
    <article className={`board-card stripe-${card.status.toLowerCase()} is-overlay`}>
      <CardContent card={card} now={now} />
    </article>
  );
}

export function BoardCardItem({ card, now, dragDisabled }: { card: BoardCard; now: Date; dragDisabled: boolean }) {
  const open = useContext(CardOpenContext);
  const drag = useDraggable({ id: card.id, disabled: dragDisabled });
  const dropData: CardDropData = { type: "card", cardId: card.id };
  const drop = useDroppable({ id: card.id, data: dropData });

  const setNodeRef = (node: HTMLElement | null) => {
    drag.setNodeRef(node);
    drop.setNodeRef(node);
  };

  return (
    <div className="board-card-wrap">
      <article
        ref={setNodeRef}
        data-card-id={card.id}
        className={`board-card stripe-${card.status.toLowerCase()}${drag.isDragging ? " is-dragging" : ""}${
          dragDisabled ? "" : " is-draggable"
        }`}
        {...drag.attributes}
        {...drag.listeners}
        // dnd-kit swallows the click that ends a drag, so this only fires for real clicks.
        onClick={() => open(card.id)}
      >
        <CardContent card={card} now={now} />
      </article>
      <NextStepButton card={card} now={now} />
      <button type="button" className="board-card-edit" aria-label={`ویرایش «${card.title}»`} onClick={() => open(card.id)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
        </svg>
      </button>
    </div>
  );
}
