import { useEffect, useMemo, useRef, useState } from "react";
import type { BoardCard, ContentStatus } from "../api/types";
import { showToast } from "../components/toast";
import { nextStep, type Columns } from "../lib/board";
import { STATUS_LABELS } from "../lib/labels";
import type { NextStepActions } from "./NextStepContext";

// A second tap right after a step would hit the card that slid into its place.
const LOCK_MS = 600;

export function useNextStep(
  columns: Columns | null,
  move: (cardId: number, toStatus: ContentStatus, toIndex: number) => void,
  statusOf: (cardId: number) => ContentStatus | undefined,
): NextStepActions {
  const [locked, setLocked] = useState(false);
  const lockedRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return useMemo(
    () => ({
      locked,
      advance(card: BoardCard) {
        const step = nextStep(card.status);
        if (!columns || !step || lockedRef.current) return;
        lockedRef.current = true;
        setLocked(true);
        timer.current = setTimeout(() => {
          lockedRef.current = false;
          setLocked(false);
        }, LOCK_MS);

        const from = card.status;
        const fromIndex = columns[from].findIndex((candidate) => candidate.id === card.id);
        // The end of the full column, so that a pillar filter does not matter.
        move(card.id, step.to, columns[step.to].length);
        showToast(`به «${STATUS_LABELS[step.to]}» رفت`, {
          label: "برگرداندن",
          onClick: () => {
            // Undo only this step: not a later move, and not after the board was left.
            if (statusOf(card.id) === step.to) move(card.id, from, Math.max(fromIndex, 0));
            else showToast("برگرداندن ممکن نشد. کارت را در برد جابه‌جا کن.", undefined, "error");
          },
        });
      },
    }),
    [columns, locked, move, statusOf],
  );
}
