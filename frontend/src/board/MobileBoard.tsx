import { useContext, useState } from "react";
import type { BoardCard, ContentStatus } from "../api/types";
import { confirmDialog } from "../components/confirmDialog";
import { showToast } from "../components/toast";
import { CardOpenContext } from "../content/CardOpenContext";
import { findCard, STATUS_ORDER, type Columns } from "../lib/board";
import { formatNumber } from "../lib/format";
import { STATUS_LABELS } from "../lib/labels";
import { CardContent } from "./BoardCardItem";
import { NextStepButton } from "./NextStepButton";
import publishedArt from "../assets/illustrations/published.svg";

/** Phone view: one stage at a time, and a menu instead of dragging. */
export function MobileBoard({ columns, windowDays, pillarId, highlightId, now, onMove }: {
  columns: Columns;
  windowDays: number;
  pillarId: number | null;
  highlightId: number | null;
  now: Date;
  onMove: (cardId: number, toStatus: ContentStatus, toIndex: number) => void;
}) {
  const open = useContext(CardOpenContext);
  const [stage, setStage] = useState<ContentStatus>(
    () => STATUS_ORDER.find((status) => columns[status].length > 0) ?? "Planning",
  );
  // Open the stage of the highlighted card. Adjusted during render, so the card exists when the page looks for it.
  const [shownHighlight, setShownHighlight] = useState<number | null>(null);
  if (highlightId !== shownHighlight) {
    setShownHighlight(highlightId);
    const target = highlightId === null ? undefined : findCard(columns, highlightId);
    if (target) setStage(target.status);
  }
  const visible = (status: ContentStatus) =>
    pillarId === null ? columns[status] : columns[status].filter((card) => card.content_pillar === pillarId);
  const cards = visible(stage);

  async function move(card: BoardCard, to: ContentStatus) {
    if (card.status === "Published") {
      const confirmed = await confirmDialog({
        message: "با خارج‌کردن از «منتشرشده»، زمان انتشار واقعی پاک می‌شود. ادامه می‌دهی؟",
        confirmLabel: "جابه‌جا کن",
        danger: true,
      });
      if (!confirmed) return;
    }
    // The end of the full column, so that a pillar filter does not matter.
    onMove(card.id, to, columns[to].length);
    showToast(`به «${STATUS_LABELS[to]}» رفت`);
  }

  return (
    <div className="mobile-board">
      <div className="stage-tabs" role="group" aria-label="مرحله‌ی تولید">
        {STATUS_ORDER.map((status) => (
          <button key={status} type="button" aria-pressed={status === stage} onClick={() => setStage(status)}>
            <span>{STATUS_LABELS[status]}</span>
            <strong>{formatNumber(visible(status).length)}</strong>
          </button>
        ))}
      </div>
      {stage === "Published" && <p className="section-state">{formatNumber(windowDays)} روز اخیر</p>}
      {cards.length === 0 && <p className="section-state">در این مرحله چیزی نیست.</p>}
      {cards.map((card) => (
        <article key={card.id} data-card-id={card.id} className={`board-card stripe-${card.status.toLowerCase()}`}>
          <button type="button" className="mobile-card-open" onClick={() => open(card.id)}>
            <CardContent card={card} now={now} />
          </button>
          {/* A native select opens the phone's own menu. */}
          <select
            className="mobile-move"
            aria-label={`انتقال «${card.title}» به مرحله‌ی دیگر`}
            value=""
            onChange={(event) => void move(card, event.target.value as ContentStatus)}
          >
            <option value="" disabled>
              انتقال
            </option>
            {STATUS_ORDER.filter((status) => status !== card.status).map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <NextStepButton card={card} now={now} />
        </article>
      ))}
      {stage === "Published" && <img className="mobile-board-art" src={publishedArt} alt="" />}
    </div>
  );
}
