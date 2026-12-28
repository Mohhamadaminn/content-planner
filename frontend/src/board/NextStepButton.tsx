import { useContext } from "react";
import type { BoardCard } from "../api/types";
import { isPublishDue, nextStep } from "../lib/board";
import { NextStepContext } from "./NextStepContext";

export function NextStepButton({ card, now }: { card: BoardCard; now: Date }) {
  const { advance, locked } = useContext(NextStepContext);
  const step = nextStep(card.status);
  if (!step) return null;
  const label = isPublishDue(card, now) ? "منتشر شد؟ ثبتش کن" : step.label;
  const due = isPublishDue(card, now);

  return (
    <button
      type="button"
      className={due ? "next-step is-due" : "next-step"}
      aria-label={`${label}: «${card.title}»`}
      disabled={locked}
      onClick={() => advance(card)}
    >
      <span>{label}</span>
      {/* Forward is to the left in a right-to-left page. */}
      <span className="next-step-arrow" aria-hidden="true">←</span>
    </button>
  );
}
