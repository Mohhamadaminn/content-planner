import { createContext } from "react";

/** Opens the content form of a board card. */
export const CardOpenContext = createContext<(cardId: number) => void>(() => {});
