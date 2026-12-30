/** A link, or a button that runs something. */
export type ToastAction = { label: string; to: string } | { label: string; onClick: () => void };

/** "error" is for something that did not work: no character and no countdown line. */
export type ToastTone = "success" | "error";

type Listener = (message: string, action: ToastAction | undefined, tone: ToastTone) => void;

let listener: Listener | null = null;

export function showToast(message: string, action?: ToastAction, tone: ToastTone = "success"): void {
  listener?.(message, action, tone);
}

export function onToast(next: Listener): () => void {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
}
