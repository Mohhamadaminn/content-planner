import type { ReactNode } from "react";
import { Illustration, type Mood } from "./Illustration";

export function FullPageMessage({ text, mood, children }: { text: string; mood: Mood; children?: ReactNode }) {
  return (
    <main className="center-page">
      <Illustration mood={mood} />
      <p role="status">{text}</p>
      {children}
    </main>
  );
}
