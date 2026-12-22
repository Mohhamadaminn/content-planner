import { useState } from "react";
import { BoardView } from "../board/BoardView";
import { FilterBar } from "../board/FilterBar";
import { useBoard } from "../board/useBoard";
import { PlusIcon } from "../components/icons";
import { fetchPillars } from "../dashboard/api";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource } from "../dashboard/useResource";
import { activeCount } from "../lib/board";
import { formatNumber } from "../lib/format";

export default function BoardPage() {
  // "Today" on the cards is fixed when the page opens, in the browser's timezone.
  const [now] = useState(() => new Date());
  const { state, moveError, dismissMoveError, move, retry } = useBoard();
  const [pillars, retryPillars] = useResource(fetchPillars);
  const [pillarId, setPillarId] = useState<number | null>(null);

  let subtitle = "کارت‌ها را بکش و رها کن";
  if (state.status === "ready") {
    subtitle =
      pillarId === null
        ? `${formatNumber(activeCount(state.columns))} محتوای فعال · کارت‌ها را بکش و رها کن`
        : "برای جابه‌جایی کارت‌ها، فیلتر را روی «همه» بگذار.";
  }

  return (
    <div className="board-page">
      <header className="board-header">
        <div>
          <h1>برد تولید</h1>
          <p className="board-subtitle">{subtitle}</p>
        </div>
        <button type="button" className="button button-primary" disabled title="به‌زودی">
          <PlusIcon size={18} />
          محتوای جدید
        </button>
      </header>

      <FilterBar pillars={pillars} selected={pillarId} onSelect={setPillarId} onRetry={retryPillars} />

      {moveError && (
        <p className="board-alert" role="alert">
          <span>{moveError}</span>
          <button type="button" className="link-button" onClick={dismissMoveError}>
            بستن
          </button>
        </p>
      )}

      {state.status === "loading" && <SectionLoading />}
      {state.status === "error" && <SectionError onRetry={retry} />}
      {state.status === "ready" && (
        <BoardView
          columns={state.columns}
          windowDays={state.windowDays}
          pillarId={pillarId}
          now={now}
          onMove={move}
        />
      )}
    </div>
  );
}
