import { useContext, useRef, useState } from "react";
import type { BoardCard, ContentStatus } from "../api/types";
import { confirmDialog } from "../components/confirmDialog";
import { showToast } from "../components/toast";
import { CardOpenContext } from "../content/CardOpenContext";
import { STATUS_ORDER, type Columns } from "../lib/board";
import { formatNumber } from "../lib/format";
import { STATUS_LABELS } from "../lib/labels";
import { CardContent } from "./BoardCardItem";

/** Phone view: one stage at a time, and buttons instead of dragging. */
export function MobileBoard({ columns, windowDays, pillarId, now, onMove }: {
  columns: Columns;
  windowDays: number;
  pillarId: number | null;
  now: Date;
  onMove: (cardId: number, toStatus: ContentStatus, toIndex: number) => void;
}) {
  const open = useContext(CardOpenContext);
  const [stage, setStage] = useState<ContentStatus>(
    () => STATUS_ORDER.find((status) => columns[status].length > 0) ?? "Planning",
  );
  const lastMove = useRef(0);
  const visible = (status: ContentStatus) =>
    pillarId === null ? columns[status] : columns[status].filter((card) => card.content_pillar === pillarId);
  const position = STATUS_ORDER.indexOf(stage);
  const previous = STATUS_ORDER[position - 1];
  const next = STATUS_ORDER[position + 1];
  const cards = visible(stage);

  async function move(card: BoardCard, to: ContentStatus) {
    // The next card slides under the finger: ignore an accidental second tap.
    if (Date.now() - lastMove.current < 500) return;
    lastMove.current = Date.now();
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
        <article key={card.id} className={`board-card stripe-${card.status.toLowerCase()}`}>
          <button type="button" className="mobile-card-open" onClick={() => open(card.id)}>
            <CardContent card={card} now={now} />
          </button>
          <div className="mobile-card-moves">
            {next && (
              <button type="button" className="mobile-next" onClick={() => void move(card, next)}>
                برو به {STATUS_LABELS[next]}
              </button>
            )}
            {previous && (
              <button type="button" onClick={() => void move(card, previous)}>
                برگشت
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
