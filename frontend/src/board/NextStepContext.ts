import { createContext } from "react";
import type { BoardCard } from "../api/types";

export interface NextStepActions {
  advance: (card: BoardCard) => void;
  /** True for a moment after a step, while the cards are still shifting. */
  locked: boolean;
}

export const NextStepContext = createContext<NextStepActions>({ advance: () => {}, locked: false });
