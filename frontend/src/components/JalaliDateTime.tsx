import { useState } from "react";
import { jalaliMonth, shiftMonth, toDayKey } from "../lib/jalali";
import "./pickers.css";

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const title = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" });
const dayNumber = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });

/** A Persian calendar. The value keeps the "YYYY-MM-DDTHH:mm" format of datetime-local. */
export function JalaliDateTime({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const [day = "", time = ""] = value.split("T");
  const selected = day ? new Date(`${day}T12:00`) : null;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => selected ?? new Date());
  const days = jalaliMonth(view);
  const blanks = (days[0].getDay() + 1) % 7; // the week starts on Saturday

  return (
    <div className="jalali">
      <div className="jalali-row">
        <button type="button" id={id} className="jalali-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {selected ? `${dayNumber.format(selected)} ${title.format(selected)}` : "انتخاب تاریخ"}
        </button>
        {day && (
          <>
            <input type="time" dir="ltr" aria-label="ساعت" value={time} onChange={(e) => e.target.value && onChange(`${day}T${e.target.value}`)} />
            <button type="button" className="link-button" onClick={() => onChange("")}>پاک‌کردن</button>
          </>
        )}
      </div>
      {open && (
        <div className="jalali-panel">
          <div className="jalali-head">
            <button type="button" className="link-button" onClick={() => setView(shiftMonth(view, -1))}>ماه قبل</button>
            <strong aria-live="polite">{title.format(view)}</strong>
            <button type="button" className="link-button" onClick={() => setView(shiftMonth(view, 1))}>ماه بعد</button>
          </div>
          <div className="jalali-grid">
            {WEEKDAYS.map((name) => <span key={name}>{name}</span>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
            {days.map((date) => {
              const key = toDayKey(date);
              return (
                <button type="button" key={key} aria-pressed={key === day} onClick={() => { onChange(`${key}T${time || "12:00"}`); setOpen(false); }}>
                  {dayNumber.format(date)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
