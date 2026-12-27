import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 760px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export const useIsPhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
