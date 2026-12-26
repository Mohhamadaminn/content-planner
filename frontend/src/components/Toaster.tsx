import { useEffect, useState } from "react";
import { Illustration } from "./Illustration";
import { onToast } from "./toast";
import "./toast.css";

const VISIBLE_MS = 3000;

export function Toaster() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => onToast((message) => setToast({ id: Date.now(), message })), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // The live region stays mounted, so screen readers announce new messages.
  return (
    <div className="toaster" role="status">
      {toast && (
        <div key={toast.id} className="toast">
          <Illustration mood="happy" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
