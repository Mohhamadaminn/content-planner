import { Link } from "react-router";
import type { CalendarItem } from "../api/types";
import { calendarDayNumber, calendarWeekday } from "../lib/calendar";
import { dayCounts } from "../lib/dashboard";
import { formatNumber } from "../lib/format";
import { SectionError, SectionLoading } from "./SectionState";
import type { Resource } from "./useResource";

export function WeekStrip({
  state,
  now,
  onRetry,
}: {
  state: Resource<CalendarItem[]>;
  now: Date;
  onRetry: () => void;
}) {
  return (
    <section className="panel" aria-labelledby="week-title">
      <div className="panel-header">
        <h2 id="week-title">۷ روز آینده</h2>
      </div>
      {state.status === "loading" && <SectionLoading />}
      {state.status === "error" && <SectionError onRetry={onRetry} />}
      {state.status === "ready" && (
        <ol className="week-strip">
          {dayCounts(state.data, now).map(({ date, count }) => (
            <li key={date.getTime()}>
              <Link to="/calendar" className={`week-day${count > 0 ? " has-items" : ""}`}>
                <span className="week-day-name">{calendarWeekday(date)}</span>
                <strong>{calendarDayNumber(date)}</strong>
                <span className="week-day-count">{count > 0 ? `${formatNumber(count)} محتوا` : "—"}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
