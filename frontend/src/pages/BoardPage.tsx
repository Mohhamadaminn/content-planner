import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { BoardView } from "../board/BoardView";
import { MobileBoard } from "../board/MobileBoard";
import { useIsPhone } from "../board/useIsPhone";
import "../board/mobileBoard.css";
import { FilterBar } from "../board/FilterBar";
import { useBoard } from "../board/useBoard";
import { NextStepContext } from "../board/NextStepContext";
import { useNextStep } from "../board/useNextStep";
import { Illustration } from "../components/Illustration";
import { showToast } from "../components/toast";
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
  const { state, moveError, dismissMoveError, move, retry, refresh, statusOf } = useBoard();
  const nextStepActions = useNextStep(state.status === "ready" ? state.columns : null, move, statusOf);
  const isPhone = useIsPhone();
  const [pillars, retryPillars] = useResource(fetchPillars);
  const [pillarId, setPillarId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  // In the URL, so that other pages and the icon rail can open the create form.
  const [searchParams, setSearchParams] = useSearchParams();
  const creating = searchParams.get("new") === "1";
  // "?highlight=<id>" points out one card, for example right after an idea became a content.
  const highlightParam = Number(searchParams.get("highlight"));
  const highlightId = Number.isSafeInteger(highlightParam) && highlightParam > 0 ? highlightParam : null;
  const ready = state.status === "ready";
  // The pillar filter could hide the card.
  if (highlightId !== null && pillarId !== null) setPillarId(null);

  useEffect(() => {
    if (highlightId === null || !ready || pillarId !== null) return;
    const card = document.querySelector(`[data-card-id="${highlightId}"]`);
    if (card) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      card.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center", inline: "center" });
      card.setAttribute("data-highlight", "");
      setTimeout(() => card.removeAttribute("data-highlight"), 4000);
    } else {
      showToast("این محتوا روی برد پیدا نشد.", undefined, "error");
    }
    // Used once, so that a reload does not highlight it again.
    setSearchParams(
      (current) => {
        current.delete("highlight");
        return current;
      },
      { replace: true },
    );
  }, [highlightId, ready, pillarId, setSearchParams]);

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
          <NextStepContext.Provider value={nextStepActions}>
          {isPhone ? (
            <MobileBoard
              columns={state.columns}
              windowDays={state.windowDays}
              pillarId={pillarId}
              highlightId={highlightId}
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
          </NextStepContext.Provider>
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
