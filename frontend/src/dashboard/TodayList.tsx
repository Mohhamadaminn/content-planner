import { Illustration } from "../components/Illustration";
import type { CalendarItem } from "../api/types";
import { formatTime } from "../lib/dates";
import { contentTypeLabel } from "../lib/labels";
import { SectionError, SectionLoading } from "./SectionState";
import type { Resource } from "./useResource";

export function TodayList({ state, onRetry }: { state: Resource<CalendarItem[]>; onRetry: () => void }) {
  if (state.status === "loading") return <SectionLoading />;
  if (state.status === "error") return <SectionError onRetry={onRetry} />;
  if (state.data.length === 0) {
    return (
      <div className="art-state">
        <Illustration mood="thinking" />
        <p className="section-state">برای امروز چیزی برنامه‌ریزی نشده.</p>
      </div>
    );
  }

  return (
    <ul className="today-list">
      {state.data.map((item) => (
        <li key={item.id} className="today-item">
          <div className="today-text">
            <p className="today-title">{item.title}</p>
            <p className="today-meta">
              {contentTypeLabel(item.content_type)} · {item.content_pillar_detail.title}
            </p>
          </div>
          <span className={`time-badge bg-${item.status.toLowerCase()}`}>{formatTime(item.calendar_at)}</span>
        </li>
      ))}
    </ul>
  );
}
