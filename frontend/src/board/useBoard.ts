import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/errors";
import type { ContentStatus } from "../api/types";
import { fetchBoard } from "../dashboard/api";
import { findCard, moveInColumns, toColumns, type Columns } from "../lib/board";
import { moveContent } from "./api";

export type BoardState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; columns: Columns; windowDays: number };

function describeMoveError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) return "این محتوا دیگر وجود ندارد. برد دوباره بارگذاری شد.";
    if (error.status === 0) return "ارتباط با سرور برقرار نشد. جابه‌جایی انجام نشد.";
  }
  return "جابه‌جایی انجام نشد. برد دوباره بارگذاری شد.";
}

/**
 * The board with optimistic moves.
 *
 * - A move changes the screen at once and is sent to the server.
 * - Moves are sent one after another: the backend serialises them per user, and
 *   the position of a later move depends on the result of the earlier ones.
 * - The board is fetched again only when no move is waiting, so a refresh can
 *   never overwrite a move that has not reached the server yet. The refresh
 *   also repairs the screen after a failed move or a change from another tab.
 */
export function useBoard() {
  const [state, setState] = useState<BoardState>({ status: "loading" });
  const [moveError, setMoveError] = useState<string | null>(null);
  const stateRef = useRef<BoardState>(state);
  const pending = useRef(0);
  const loadSeq = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const mounted = useRef(true);

  const commit = useCallback((next: BoardState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    const stale = () => !mounted.current || seq !== loadSeq.current || pending.current > 0;
    try {
      const board = await fetchBoard();
      if (stale()) return;
      commit({ status: "ready", columns: toColumns(board), windowDays: board.published_window_days });
    } catch {
      if (stale()) return;
      if (stateRef.current.status === "ready") {
        setMoveError("به‌روزرسانی برد انجام نشد. صفحه را دوباره بارگذاری کن.");
      } else {
        commit({ status: "error" });
      }
    }
  }, [commit]);

  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const move = useCallback(
    (cardId: number, toStatus: ContentStatus, toIndex: number) => {
      const current = stateRef.current;
      if (current.status !== "ready") return;
      const columns = moveInColumns(current.columns, cardId, toStatus, toIndex, new Date());
      if (columns === current.columns) return; // nothing changed: no request

      commit({ ...current, columns });
      pending.current += 1;
      queue.current = queue.current.then(async () => {
        try {
          await moveContent(cardId, toStatus, toIndex);
        } catch (error) {
          if (mounted.current) setMoveError(describeMoveError(error));
        } finally {
          pending.current -= 1;
          if (pending.current === 0) await load();
        }
      });
    },
    [commit, load],
  );

  const retry = useCallback(() => {
    commit({ status: "loading" });
    void load();
  }, [commit, load]);

  /** The latest status of a card, or undefined once the board is left. */
  const statusOf = useCallback((cardId: number) => {
    const current = stateRef.current;
    return mounted.current && current.status === "ready" ? findCard(current.columns, cardId)?.status : undefined;
  }, []);

  const dismissMoveError = useCallback(() => setMoveError(null), []);

  return { state, moveError, dismissMoveError, move, retry, refresh: load, statusOf };
}
