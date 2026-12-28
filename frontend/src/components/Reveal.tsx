import { useEffect, useState, type ReactNode } from "react";
import "./reveal.css";

// Matches the closing animation in reveal.css.
const EXIT_MS = 200;

/**
 * Keeps a conditional panel mounted long enough to animate out.
 * "collapse" is for panels in the page flow, "pop" for floating ones.
 */
export function Reveal({ open, variant = "collapse", children }: { open: boolean; variant?: "collapse" | "pop"; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open || !mounted) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setMounted(false), calm ? 0 : EXIT_MS);
    return () => clearTimeout(timer);
  }, [open, mounted]);

  if (!open && !mounted) return null;

  return (
    <div className={`reveal reveal-${variant}${open ? "" : " is-closing"}`} aria-hidden={open ? undefined : true}>
      <div className="reveal-inner">{children}</div>
    </div>
  );
}
