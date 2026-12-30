import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { CloseButton } from "./CloseButton";
import { Illustration } from "./Illustration";
import { onToast, type ToastAction, type ToastTone } from "./toast";
import "./toast.css";

const VISIBLE_MS = 3000;
// A toast with a link needs time to be read and clicked.
const ACTION_VISIBLE_MS = 6000;
// Matches the exit transition in toast.css.
const EXIT_MS = 400;

const visibleMs = (action?: ToastAction) => (action ? ACTION_VISIBLE_MS : VISIBLE_MS);

export function Toaster() {
  const [toast, setToast] = useState<{ id: number; message: string; action?: ToastAction; tone: ToastTone } | null>(
    null,
  );
  // Hover and keyboard focus keep a toast with a link on screen.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const [leaving, setLeaving] = useState(false);
  // What is left of the current toast's time, so that a pause does not restart it.
  const clock = useRef({ id: 0, left: 0 });

  useEffect(
    () =>
      onToast((message, action, tone) => {
        setHovered(false);
        setFocused(false);
        setLeaving(false);
        setToast({ id: Date.now(), message, action, tone });
      }),
    [],
  );

  useEffect(() => {
    if (!toast || paused || leaving) return;
    if (clock.current.id !== toast.id) {
      clock.current = { id: toast.id, left: visibleMs(toast.action) };
    }
    const current = clock.current;
    const started = Date.now();
    const timer = setTimeout(() => setLeaving(true), current.left);
    return () => {
      clearTimeout(timer);
      current.left -= Date.now() - started;
    };
  }, [toast, paused, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      setToast(null);
      setLeaving(false);
    }, EXIT_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  // The live region stays mounted, so screen readers announce new messages.
  return (
    <div className="toaster" role="status">
      {toast && (
        <div
          key={toast.id}
          className={`toast${toast.action ? " has-action" : ""}${paused ? " is-paused" : ""}${leaving ? " is-leaving" : ""}`}
          onPointerEnter={toast.action ? () => setHovered(true) : undefined}
          onPointerLeave={() => setHovered(false)}
          onFocus={toast.action ? () => setFocused(true) : undefined}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}
        >
          {toast.tone === "success" && (
            // A line around the box that runs out together with the toast's time.
            <svg className="toast-ring" aria-hidden="true" style={{ "--toast-time": `${visibleMs(toast.action)}ms` } as CSSProperties}>
              <rect width="100%" height="100%" rx="24" pathLength="1" />
            </svg>
          )}
          {toast.tone === "success" && <Illustration mood="happy" />}
          <span className="toast-message">{toast.message}</span>
          {toast.action && (
            <>
              {"to" in toast.action ? (
                <Link className="button button-primary" to={toast.action.to} onClick={() => setLeaving(true)}>
                  {toast.action.label}
                </Link>
              ) : (
                <button
                  type="button"
                  className="button button-primary"
                  // Disabled while leaving, so that it cannot run twice.
                  disabled={leaving}
                  onClick={() => {
                    const { onClick } = toast.action as { onClick: () => void };
                    setLeaving(true);
                    onClick();
                  }}
                >
                  {toast.action.label}
                </button>
              )}
              <CloseButton onClick={() => setLeaving(true)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
