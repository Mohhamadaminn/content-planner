import type { ReactNode } from "react";
import publishedArt from "../assets/illustrations/stat-published.svg";
import "../components/scenes.css";
import { BoardIcon, BulbIcon, CheckIcon, SendIcon } from "../components/icons";
import type { BoardStats } from "../lib/dashboard";
import { formatNumber } from "../lib/format";
import { mapResource, type Resource } from "./useResource";

type Tone = "ideas" | "progress" | "ready" | "published";

function StatCard({
  tone,
  icon,
  label,
  state,
  onRetry,
  wide = false,
  art,
}: {
  tone: Tone;
  icon: ReactNode;
  label: string;
  state: Resource<number>;
  onRetry: () => void;
  wide?: boolean;
  art?: string;
}) {
  const value = state.status === "ready" ? formatNumber(state.data) : state.status === "loading" ? "…" : "—";

  return (
    <div
      className={`stat-card tone-${tone}${wide ? " stat-card-wide" : ""}`}
      role="group"
      aria-label={label}
      aria-busy={state.status === "loading"}
    >
      <span className="stat-icon">{icon}</span>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
      {art && <img className="stat-art" src={art} alt="" />}
      {state.status === "error" && (
        <button type="button" className="link-button" onClick={onRetry}>
          تلاش دوباره
        </button>
      )}
    </div>
  );
}

export function StatCards({
  stats,
  rawIdeas,
  onRetryBoard,
  onRetryIdeas,
}: {
  stats: Resource<BoardStats>;
  rawIdeas: Resource<number>;
  onRetryBoard: () => void;
  onRetryIdeas: () => void;
}) {
  const publishedLabel =
    stats.status === "ready"
      ? `منتشرشده در ${formatNumber(stats.data.publishedWindowDays)} روز اخیر`
      : "منتشرشده در روزهای اخیر";

  return (
    <div className="stat-grid">
      <StatCard tone="ideas" icon={<BulbIcon size={22} />} label="ایده‌ی خام" state={rawIdeas} onRetry={onRetryIdeas} />
      <StatCard
        tone="progress"
        icon={<BoardIcon size={22} />}
        label="در حال تولید"
        state={mapResource(stats, (s) => s.inProduction)}
        onRetry={onRetryBoard}
      />
      <StatCard
        tone="ready"
        icon={<CheckIcon size={22} />}
        label="آماده‌ی انتشار"
        state={mapResource(stats, (s) => s.ready)}
        onRetry={onRetryBoard}
      />
      <StatCard
        tone="published"
        icon={<SendIcon size={22} />}
        label={publishedLabel}
        state={mapResource(stats, (s) => s.published)}
        onRetry={onRetryBoard}
        wide
        art={publishedArt}
      />
    </div>
  );
}
