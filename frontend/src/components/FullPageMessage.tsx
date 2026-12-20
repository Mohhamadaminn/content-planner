import type { ReactNode } from "react";

export function FullPageMessage({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <main className="center-page">
      <p role="status">{text}</p>
      {children}
    </main>
  );
}
