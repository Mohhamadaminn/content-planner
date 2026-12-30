import type { ReactNode } from "react";
import { Link } from "react-router";
import { BoardIcon, BulbIcon, CheckIcon } from "../components/icons";
import type { BoardStats } from "../lib/dashboard";
import { formatNumber } from "../lib/format";
import { mapResource, type Resource } from "./useResource";

type Tone = "ideas" | "progress" | "ready";

function StatCard({
  tone,
  icon,
  label,
  to,
  state,
  onRetry,
}: {
  tone: Tone;
  icon: ReactNode;
  label: string;
  to: string;
  state: Resource<number>;
  onRetry: () => void;
}) {
  const value = state.status === "ready" ? formatNumber(state.data) : state.status === "loading" ? "…" : "—";

  return (
    <div className={`stat-card tone-${tone}`} aria-busy={state.status === "loading"}>
      <Link to={to} className="stat-link">
        <span className="stat-icon">{icon}</span>
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </Link>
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
  return (
    <div className="stat-grid">
      <StatCard
        tone="ideas"
        icon={<BulbIcon size={18} />}
        label="ایده‌ی خام"
        to="/ideas"
        state={rawIdeas}
        onRetry={onRetryIdeas}
      />
      <StatCard
        tone="progress"
        icon={<BoardIcon size={18} />}
        label="در حال تولید"
        to="/board"
        state={mapResource(stats, (s) => s.inProduction)}
        onRetry={onRetryBoard}
      />
      <StatCard
        tone="ready"
        icon={<CheckIcon size={18} />}
        label="آماده‌ی انتشار"
        to="/board"
        state={mapResource(stats, (s) => s.ready)}
        onRetry={onRetryBoard}
      />
    </div>
  );
}
