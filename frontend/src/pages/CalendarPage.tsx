import { useCallback, useMemo, useState } from "react";
import type { CalendarItem } from "../api/types";
import { ContentDialog } from "../content/ContentDialog";
import { fetchCalendar, fetchPillars } from "../dashboard/api";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource } from "../dashboard/useResource";
import { contentTypeLabel, statusLabel } from "../lib/labels";
import { calendarDayKey, calendarDayNumber, calendarDays, calendarGrid, calendarRange, calendarTitle, calendarWeekday, calendarWeekdays, shiftCalendar, type CalendarView } from "../lib/calendar";
import { formatDate, formatTime } from "../lib/dates";
import { formatNumber } from "../lib/format";
import { jalaliMonthName } from "../lib/jalali";
import "../styles/calendar.css";

export default function CalendarPage() {
  const [anchor, setAnchor] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>("month");
  const [editingId, setEditingId] = useState<number | null>(null);
  const days = useMemo(() => calendarDays(anchor, view), [anchor, view]);
  const range = useMemo(() => calendarRange(days), [days]);
  const startTime = range.start.getTime();
  const endTime = range.end.getTime();
  const loadCalendar = useCallback(
    () => fetchCalendar({ start: new Date(startTime), end: new Date(endTime) }),
    [startTime, endTime],
  );
  const [calendar, retryCalendar] = useResource(loadCalendar);
  const [pillars, retryPillars] = useResource(fetchPillars);
  const dayGrid = calendarGrid(days, view);
  const weekdays = calendarWeekdays();
  const grouped = useMemo(() => {
    const result = new Map<string, CalendarItem[]>();
    if (calendar.status !== "ready") return result;
    for (const item of calendar.data) {
      const key = calendarDayKey(new Date(item.calendar_at));
      const existing = result.get(key);
      if (existing) existing.push(item);
      else result.set(key, [item]);
    }
    return result;
  }, [calendar]);

  function closeDialog() {
    setEditingId(null);
  }

  return (
    <div className="calendar-page">
      <header className="calendar-header">
        <div>
          <h1>تقویم محتوا</h1>
          <p>زمان‌بندی محتواهای برنامه‌ریزی‌شده و منتشرشده.</p>
        </div>
      </header>

      <section className="calendar-panel" aria-label="تقویم محتوا">
        <div className="calendar-controls">
          <div className="calendar-nav">
            <button type="button" className="button calendar-arrow" aria-label="بازه‌ی قبلی" onClick={() => setAnchor((current) => shiftCalendar(current, view, -1))}>
              قبلی
            </button>
            <button type="button" className="button" onClick={() => setAnchor(new Date())}>امروز</button>
            <button type="button" className="button calendar-arrow" aria-label="بازه‌ی بعدی" onClick={() => setAnchor((current) => shiftCalendar(current, view, 1))}>
              بعدی
            </button>
          </div>
          <h2 className="calendar-period" aria-live="polite">{calendarTitle(anchor, view)}</h2>
          <div className="calendar-view-switch" role="group" aria-label="نمای تقویم">
            <button type="button" className="button" aria-pressed={view === "month"} onClick={() => setView("month")}>ماه</button>
            <button type="button" className="button" aria-pressed={view === "week"} onClick={() => setView("week")}>هفته</button>
          </div>
        </div>

        {calendar.status === "loading" ? (
          <SectionLoading />
        ) : calendar.status === "error" ? (
          <SectionError onRetry={retryCalendar} />
        ) : (
          <div
            className={`calendar-grid calendar-${view}`}
            role="group"
            aria-label={calendarTitle(anchor, view)}
          >
            {weekdays.map((weekday, index) => (
              <div className="calendar-weekday" aria-hidden="true" key={`${weekday}-${index}`}>{weekday}</div>
            ))}
            {dayGrid.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} className="calendar-empty-cell" aria-hidden="true" />;
              const key = calendarDayKey(date);
              const events = grouped.get(key) ?? [];
              return (
                <CalendarDay
                  key={key}
                  date={date}
                  dayNumber={calendarDayNumber(date)}
                  events={events}
                  onOpen={setEditingId}
                />
              );
            })}
          </div>
        )}
        {calendar.status === "ready" && calendar.data.length === 0 && (
          <p className="calendar-empty-message">در این بازه محتوایی زمان‌بندی نشده است.</p>
        )}
        {calendar.status === "ready" && calendar.data.length > 0 && (
          <p className="calendar-count">{formatNumber(calendar.data.length)} محتوا در این بازه</p>
        )}
      </section>

      {editingId !== null && (
        <ContentDialog
          contentId={editingId}
          pillars={pillars}
          onRetryPillars={retryPillars}
          onChanged={retryCalendar}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}

function CalendarDay({
  date,
  dayNumber,
  events,
  onOpen,
}: {
  date: Date;
  dayNumber: string;
  events: CalendarItem[];
  onOpen: (id: number) => void;
}) {
  return (
    <div className="calendar-day" role="group" aria-label={formatDate(date)}>
      <div className="calendar-day-head">
        <span className="calendar-mobile-weekday">{calendarWeekday(date)}</span>
        <time dateTime={date.toISOString()}>{dayNumber}</time>
        <span className="calendar-mobile-month">{jalaliMonthName(date)}</span>
      </div>
      <ul className="calendar-events" aria-label={`محتواهای ${formatDate(date)}`}>
        {events.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={`calendar-event bg-${item.status.toLowerCase()}`}
              onClick={() => onOpen(item.id)}
              aria-label={`${item.title}، ${formatTime(item.calendar_at)}، ${statusLabel(item.status)}`}
            >
              <time className="calendar-event-time" dateTime={item.calendar_at}>{formatTime(item.calendar_at)}</time>
              <span className="calendar-event-title">{item.title}</span>
              <span className="calendar-event-type">{contentTypeLabel(item.content_type)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
