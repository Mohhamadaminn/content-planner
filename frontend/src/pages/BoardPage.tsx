import { useState } from "react";
import { useSearchParams } from "react-router";
import { BoardView } from "../board/BoardView";
import { MobileBoard } from "../board/MobileBoard";
import { useIsPhone } from "../board/useIsPhone";
import "../board/mobileBoard.css";
import { FilterBar } from "../board/FilterBar";
import { useBoard } from "../board/useBoard";
import { Illustration } from "../components/Illustration";
import { PlusIcon } from "../components/icons";
import { CardOpenContext } from "../content/CardOpenContext";
import { ContentDialog } from "../content/ContentDialog";
import { fetchPillars } from "../dashboard/api";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource } from "../dashboard/useResource";
import { activeCount } from "../lib/board";
import { formatNumber } from "../lib/format";
import boardArt from "../assets/illustrations/board-header.svg";
import "../components/scenes.css";

export default function BoardPage() {
  // "Today" on the cards is fixed when the page opens, in the browser's timezone.
  const [now] = useState(() => new Date());
  const { state, moveError, dismissMoveError, move, retry, refresh } = useBoard();
  const isPhone = useIsPhone();
  const [pillars, retryPillars] = useResource(fetchPillars);
  const [pillarId, setPillarId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  // In the URL, so that other pages and the icon rail can open the create form.
  const [searchParams, setSearchParams] = useSearchParams();
  const creating = searchParams.get("new") === "1";

  function closeDialog() {
    setEditingId(null);
    if (creating) setSearchParams({}, { replace: true });
  }

  const boardEmpty =
    state.status === "ready" && Object.values(state.columns).every((cards) => cards.length === 0);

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
        {state.status === "ready" && !boardEmpty && <img className="header-art" src={boardArt} alt="" />}
        <button type="button" className="button button-primary" onClick={() => setSearchParams({ new: "1" })}>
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

      {state.status === "loading" && <SectionLoading illustrated />}
      {state.status === "error" && <SectionError illustrated onRetry={retry} />}
      {boardEmpty && (
        <div className="art-state">
          <Illustration mood="thinking" />
          <p className="section-state">برد خالی است. اولین محتوا را بساز.</p>
        </div>
      )}
      {state.status === "ready" && (
        <CardOpenContext.Provider value={setEditingId}>
          {isPhone ? (
            <MobileBoard
              columns={state.columns}
              windowDays={state.windowDays}
              pillarId={pillarId}
              now={now}
              onMove={move}
            />
          ) : (
            <BoardView
              columns={state.columns}
              windowDays={state.windowDays}
              pillarId={pillarId}
              now={now}
              onMove={move}
            />
          )}
        </CardOpenContext.Provider>
      )}

      {(creating || editingId !== null) && (
        <ContentDialog
          key={editingId ?? "new"}
          contentId={editingId}
          pillars={pillars}
          onRetryPillars={retryPillars}
          onChanged={refresh}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
