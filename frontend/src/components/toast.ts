/** A link, or a button that runs something. */
export type ToastAction = { label: string; to: string } | { label: string; onClick: () => void };

type Listener = (message: string, action?: ToastAction) => void;

let listener: Listener | null = null;

export function showToast(message: string, action?: ToastAction): void {
  listener?.(message, action);
}

export function onToast(next: Listener): () => void {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
}
