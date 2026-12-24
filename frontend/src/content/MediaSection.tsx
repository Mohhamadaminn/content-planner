import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, describeError, fieldErrors } from "../api/errors";
import { confirmDialog } from "../components/confirmDialog";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource } from "../dashboard/useResource";
import { isWebUrl } from "../lib/contentForm";
import { addMedia, deleteMedia, fetchMedia, updateMedia, type MediaInput, type MediaType } from "./api";

const TYPE_LABELS: Record<MediaType, string> = { image: "تصویر", video: "ویدیو", document: "سند", other: "سایر" };
const EMPTY: MediaInput = { name: "", url: "", media_type: "other" };

/** Media links are saved one by one, immediately, not with the content form. */
export function MediaSection({
  contentId,
  onChanged,
  onDirtyChange,
}: {
  contentId: number;
  onChanged: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const load = useCallback(() => fetchMedia(contentId), [contentId]);
  const [media, reload] = useResource(load);
  const [draft, setDraft] = useState<MediaInput>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const dirty = editingId !== null || draft.url !== "" || draft.name !== "";
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  function reset() {
    setDraft(EMPTY);
    setEditingId(null);
  }

  async function run(action: () => Promise<unknown>, done: () => void) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      done();
      reload();
      onChanged();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        setError("این لینک یا محتوا دیگر وجود ندارد.");
        reset();
        reload();
        onChanged();
      } else {
        setError(fieldErrors(caught).url ? "آدرس لینک معتبر نیست." : describeError(caught));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body = { ...draft, name: draft.name.trim(), url: draft.url.trim() };
    if (!isWebUrl(body.url)) {
      setError("آدرس باید با http:// یا https:// شروع شود.");
      return;
    }
    void run(() => (editingId === null ? addMedia(contentId, body) : updateMedia(editingId, body)), reset);
  }

  return (
    <section className="content-section" aria-labelledby="media-title">
      <h3 id="media-title">لینک‌های رسانه</h3>
      <p className="field-hint">هر لینک همان لحظه ذخیره می‌شود.</p>
      {media.status === "loading" && <SectionLoading />}
      {media.status === "error" && <SectionError onRetry={reload} />}
      {media.status === "ready" && (
        <ul className="media-list">
          {media.data.map((link) => (
            <li key={link.id}>
              {isWebUrl(link.url) ? (
                <a href={link.url} target="_blank" rel="noopener noreferrer" dir="auto">
                  {link.name || link.url}
                </a>
              ) : (
                <span dir="auto">{link.name || link.url}</span>
              )}
              <span className="chip chip-type">{TYPE_LABELS[link.media_type]}</span>
              <button
                type="button"
                className="link-button"
                disabled={busy}
                onClick={() => {
                  setEditingId(link.id);
                  setDraft({ name: link.name, url: link.url, media_type: link.media_type });
                  setError(null);
                }}
              >
                ویرایش
              </button>
              <button
                type="button"
                className="link-button"
                disabled={busy}
                onClick={async () => {
                  const message = "این لینک حذف شود؟";
                  if (!(await confirmDialog({ message, confirmLabel: "حذف لینک", danger: true }))) return;
                  void run(
                    () => deleteMedia(link.id),
                    () => editingId === link.id && reset(),
                  );
                }}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <form className="media-form" onSubmit={handleSubmit} noValidate>
        <input
          aria-label="آدرس لینک"
          placeholder="https://"
          type="url"
          dir="ltr"
          maxLength={2000}
          value={draft.url}
          onChange={(e) => setDraft({ ...draft, url: e.target.value })}
        />
        <input
          aria-label="نام لینک"
          placeholder="نام (اختیاری)"
          dir="auto"
          maxLength={100}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <select
          aria-label="نوع لینک"
          value={draft.media_type}
          onChange={(e) => setDraft({ ...draft, media_type: e.target.value as MediaType })}
        >
          {Object.entries(TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="button" disabled={busy || !draft.url.trim()}>
          {editingId === null ? "افزودن لینک" : "ذخیره‌ی لینک"}
        </button>
        {editingId !== null && (
          <button type="button" className="link-button" onClick={reset}>
            انصراف از ویرایش
          </button>
        )}
      </form>
    </section>
  );
}
