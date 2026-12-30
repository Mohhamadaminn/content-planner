import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/useAuth";
import { Avatar } from "../components/Avatar";
import publishedArt from "../assets/illustrations/stat-published.svg";
import { PlusIcon } from "../components/icons";
import "../components/scenes.css";
import { fetchBoard, fetchCalendar, fetchIdeaCount } from "../dashboard/api";
import { MobileToday } from "../dashboard/MobileToday";
import { StatCards } from "../dashboard/StatCards";
import { TodayList } from "../dashboard/TodayList";
import { WeekStrip } from "../dashboard/WeekStrip";
import { mapResource, useResource } from "../dashboard/useResource";
import { aheadRange, boardStats, todayItems } from "../lib/dashboard";
import { dayRange, formatDate } from "../lib/dates";
import { formatNumber } from "../lib/format";

const loadRawIdeas = () => fetchIdeaCount("Raw");

export default function DashboardPage() {
  const { user } = useAuth();

  // "Today" and the days after it are fixed when the page opens, in the browser's timezone.
  const [clock] = useState(() => {
    const now = new Date();
    return { now, day: dayRange(now), ahead: aheadRange(now) };
  });
  const loadCalendar = useCallback(() => fetchCalendar(clock.ahead), [clock]);

  const [board, retryBoard] = useResource(fetchBoard);
  const [calendar, retryCalendar] = useResource(loadCalendar);
  const [rawIdeas, retryRawIdeas] = useResource(loadRawIdeas);

  const today = mapResource(calendar, (items) => todayItems(items, clock.day));

  return (
    <div className="dashboard">
      <MobileToday
        date={formatDate(clock.now)}
        summary={[
          rawIdeas.status === "ready" ? `${formatNumber(rawIdeas.data)} ایده‌ی خام` : null,
          board.status === "ready" ? `${formatNumber(boardStats(board.data).inProduction)} در حال تولید` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        onCreated={retryRawIdeas}
      >
        <TodayList state={today} onRetry={retryCalendar} />
      </MobileToday>
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>داشبورد</h1>
            <p className="dashboard-date">{formatDate(clock.now)}</p>
          </div>
          <img className="header-art" src={publishedArt} alt="" />
          <div className="dashboard-actions">
            <Link to="/board?new=1" className="button button-primary">
              <PlusIcon size={18} />
              محتوای جدید
            </Link>
            {user && (
              <Link to="/profile" className="dashboard-profile">
                <Avatar avatar={user.avatar} size="sm" />
                <span>{user.full_name}</span>
              </Link>
            )}
          </div>
        </header>

        <section className="panel" aria-labelledby="today-title">
          <div className="panel-header">
            <h2 id="today-title">امروز</h2>
            <Link className="panel-link" to="/calendar">
              تقویم
            </Link>
          </div>
          <TodayList state={today} onRetry={retryCalendar} />
        </section>
        <StatCards
          stats={mapResource(board, boardStats)}
          rawIdeas={rawIdeas}
          onRetryBoard={retryBoard}
          onRetryIdeas={retryRawIdeas}
        />
        <WeekStrip state={calendar} now={clock.now} onRetry={retryCalendar} />
      </div>
    </div>
  );
}
