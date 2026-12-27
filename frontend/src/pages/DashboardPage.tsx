import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/useAuth";
import { PlusIcon } from "../components/icons";
import { fetchBoard, fetchCalendar, fetchIdeaCount, fetchPillars } from "../dashboard/api";
import { BoardPreview } from "../dashboard/BoardPreview";
import { GreetingCard } from "../dashboard/GreetingCard";
import { MobileToday } from "../dashboard/MobileToday";
import { ProfilePanel, TodayList } from "../dashboard/ProfilePanel";
import { StatCards } from "../dashboard/StatCards";
import { mapResource, useResource } from "../dashboard/useResource";
import { boardStats, todayItems, weekPlan } from "../lib/dashboard";
import { dayRange, formatDate, weekRange } from "../lib/dates";
import { formatNumber } from "../lib/format";

const loadRawIdeas = () => fetchIdeaCount("Raw");
const loadIdeasUnderReview = () => fetchIdeaCount("UnderReview");

export default function DashboardPage() {
  const { user } = useAuth();

  // "Today" and "this week" are fixed when the page opens, in the browser's timezone.
  const [clock] = useState(() => {
    const now = new Date();
    return { now, day: dayRange(now), week: weekRange(now) };
  });
  const loadCalendar = useCallback(() => fetchCalendar(clock.week), [clock]);

  const [board, retryBoard] = useResource(fetchBoard);
  const [calendar, retryCalendar] = useResource(loadCalendar);
  const [rawIdeas, retryRawIdeas] = useResource(loadRawIdeas);
  const [ideasUnderReview] = useResource(loadIdeasUnderReview);
  const [pillars, retryPillars] = useResource(fetchPillars);

  const name = user?.full_name ?? "";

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
          <Link to="/board?new=1" className="button button-primary">
            <PlusIcon size={18} />
            محتوای جدید
          </Link>
        </header>

        <GreetingCard
          name={name}
          avatar={user?.avatar ?? "female-1"}
          plan={mapResource(calendar, (items) => weekPlan(items, clock.now, clock.week))}
          reviewIdeas={ideasUnderReview}
        />
        <StatCards
          stats={mapResource(board, boardStats)}
          rawIdeas={rawIdeas}
          onRetryBoard={retryBoard}
          onRetryIdeas={retryRawIdeas}
        />
        <BoardPreview board={board} onRetry={retryBoard} />
      </div>

      <ProfilePanel
        name={name}
        email={user?.email ?? ""}
        avatar={user?.avatar ?? "female-1"}
        today={today}
        pillars={pillars}
        onRetryToday={retryCalendar}
        onRetryPillars={retryPillars}
      />
    </div>
  );
}
