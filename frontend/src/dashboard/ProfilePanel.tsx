import { Link } from "react-router";
import type { AvatarPreset, CalendarItem, Pillar } from "../api/types";
import { Avatar } from "../components/Avatar";
import { Illustration } from "../components/Illustration";
import { formatTime } from "../lib/dates";
import { contentTypeLabel } from "../lib/labels";
import { PillarChip } from "./PillarChip";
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

function PillarList({ state, onRetry }: { state: Resource<Pillar[]>; onRetry: () => void }) {
  if (state.status === "loading") return <SectionLoading />;
  if (state.status === "error") return <SectionError onRetry={onRetry} />;
  if (state.data.length === 0) return <p className="section-state">هنوز دسته‌بندی‌ای نساخته‌ای.</p>;

  return (
    <div className="chip-list">
      {state.data.map((pillar) => (
        <PillarChip key={pillar.id} id={pillar.id} title={pillar.title} color={pillar.color} />
      ))}
    </div>
  );
}

export function ProfilePanel({
  name,
  email,
  avatar,
  today,
  pillars,
  onRetryToday,
  onRetryPillars,
}: {
  name: string;
  email: string;
  avatar: AvatarPreset;
  today: Resource<CalendarItem[]>;
  pillars: Resource<Pillar[]>;
  onRetryToday: () => void;
  onRetryPillars: () => void;
}) {
  return (
    <aside className="profile-panel" aria-label="پروفایل">
      <h2 className="panel-title">پروفایل من</h2>
      <div className="profile-card">
        <Avatar avatar={avatar} size="lg" />
        <p className="profile-name">{name}</p>
        <p className="profile-email" dir="ltr">
          {email}
        </p>
      </div>

      <section aria-labelledby="today-title">
        <div className="panel-header">
          <h2 id="today-title">امروز</h2>
          <Link className="panel-link" to="/calendar">
            تقویم
          </Link>
        </div>
        <TodayList state={today} onRetry={onRetryToday} />
      </section>

      <section aria-labelledby="pillars-title">
        <div className="panel-header">
          <h2 id="pillars-title">دسته‌بندی‌ها</h2>
        </div>
        <PillarList state={pillars} onRetry={onRetryPillars} />
      </section>
    </aside>
  );
}
