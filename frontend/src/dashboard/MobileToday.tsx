import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, describeError } from "../api/errors";
import { showToast } from "../components/toast";
import { createIdea } from "../ideas/api";
import { createIdeaPayload, EMPTY_IDEA_VALUES, IDEA_LIMITS } from "../lib/ideaForm";
import art from "../assets/illustrations/categories.svg";
import "./mobileToday.css";

export function MobileToday({ date, summary, onCreated, children }: {
  date: string;
  summary: string;
  onCreated: () => void;
  /** Today's schedule. */
  children: ReactNode;
}) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || !title.trim()) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await createIdea(createIdeaPayload({ ...EMPTY_IDEA_VALUES, title }));
      setTitle("");
      showToast("ایده ثبت شد");
      onCreated();
    } catch (caught) {
      // The server may have saved it before the connection broke.
      const ambiguous = caught instanceof ApiError && (caught.status === 0 || caught.status >= 500);
      setError(ambiguous ? `${describeError(caught)} پیش از تلاش دوباره، فهرست ایده‌ها را بررسی کن.` : describeError(caught));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="mobile-today">
      <header>
        <div>
          <h1>امروز</h1>
          <p>{date}</p>
        </div>
        <img src={art} alt="" />
      </header>
      <form onSubmit={(event) => void submit(event)}>
        <input
          aria-label="چی به ذهنت رسید؟"
          placeholder="چی به ذهنت رسید؟"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={IDEA_LIMITS.title}
          dir="auto"
        />
        <button type="submit" className="button button-primary" disabled={busy || !title.trim()}>
          ثبت
        </button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <h2>برنامه‌ی امروز</h2>
      {children}
      {summary && <p className="mobile-summary">{summary}</p>}
    </div>
  );
}
