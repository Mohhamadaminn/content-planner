import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, describeError, fieldErrors } from "../api/errors";
import type { Pillar } from "../api/types";
import { CloseButton } from "../components/CloseButton";
import { confirmDialog } from "../components/confirmDialog";
import { fadeOutDialog } from "../components/dialogMotion";
import { showToast } from "../components/toast";
import { createPillar } from "../categories/api";
import { CATEGORY_LIMITS, createCategoryPayload, EMPTY_CATEGORY, validateCategory } from "../lib/categories";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource, type Resource } from "../dashboard/useResource";
import {
  createPayload,
  EMPTY_VALUES,
  FIELD_LIMITS,
  fromLocalInput,
  patchPayload,
  toFormValues,
  validate,
  type ContentFormValues,
  type FormErrors,
} from "../lib/contentForm";
import { formatDate, formatTime } from "../lib/dates";
import { formatNumber } from "../lib/format";
import { CONTENT_TYPE_LABELS, statusLabel } from "../lib/labels";
import { createContent, deleteContent, fetchContent, updateContent, type ContentDetail } from "./api";
import { MediaSection } from "./MediaSection";
import { JalaliDateTime } from "../components/JalaliDateTime";
import "./content.css";

interface Props {
  /** null creates a new content. */
  contentId: number | null;
  pillars: Resource<Pillar[]>;
  onRetryPillars: () => void;
  /** Something was saved or deleted (or may have been): reload the board. */
  onChanged: () => void;
  onClose: () => void;
}

const DISCARD_MESSAGE = "تغییرات ذخیره‌نشده از بین می‌رود. بسته شود؟";
const GONE_MESSAGE = "این محتوا دیگر وجود ندارد.";

export function ContentDialog(props: Props) {
  const { contentId, onClose } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Set by the form below; refs, because they only matter when closing.
  const dirtyRef = useRef(false);
  const busyRef = useRef(false);
  const load = useCallback(
    () => (contentId === null ? Promise.resolve(null) : fetchContent(contentId)),
    [contentId],
  );
  const [content, reload] = useResource<ContentDetail | null>(load);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const close = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.inert) return;
    await fadeOutDialog(dialog);
    // The page may have been left while the animation was running.
    if (dialog.isConnected) onClose();
  }, [onClose]);

  const requestClose = useCallback(async () => {
    if (busyRef.current || dialogRef.current?.inert) return;
    if (dirtyRef.current) {
      const discard = await confirmDialog({
        message: DISCARD_MESSAGE,
        confirmLabel: "بستن بدون ذخیره",
        cancelLabel: "ادامه‌ی ویرایش",
        danger: true,
      });
      if (!discard) return;
    }
    void close();
  }, [close]);

  return (
    <dialog
      ref={dialogRef}
      className="content-dialog"
      aria-labelledby="content-dialog-title"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        requestClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={() => {
        // StrictMode closes and reopens the dialog; only a real close counts.
        if (!dialogRef.current?.open) onClose();
      }}
    >
      <header className="content-dialog-head">
        <h2 id="content-dialog-title">{contentId === null ? "محتوای جدید" : "جزئیات محتوا"}</h2>
        {content.status === "ready" && content.data && (
          <span className={`chip bg-${content.data.status.toLowerCase()}`}>{statusLabel(content.data.status)}</span>
        )}
        <span className="content-dialog-close">
          <CloseButton onClick={requestClose} />
        </span>
      </header>
      {content.status === "ready" ? (
        <ContentForm {...props} onClose={() => void close()} content={content.data} requestClose={requestClose} dirtyRef={dirtyRef} busyRef={busyRef} />
      ) : (
        <div className="content-dialog-body">
          {content.status === "loading" ? <SectionLoading /> : <SectionError onRetry={reload} />}
        </div>
      )}
    </dialog>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: keyof ContentFormValues;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={`content-${id}`}>{label}</label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

function ContentForm({
  content,
  contentId,
  pillars,
  onRetryPillars,
  onChanged,
  onClose,
  requestClose,
  dirtyRef,
  busyRef,
}: Props & {
  content: ContentDetail | null;
  requestClose: () => void;
  dirtyRef: { current: boolean };
  busyRef: { current: boolean };
}) {
  const [initial] = useState(() => (content ? toFormValues(content) : EMPTY_VALUES));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mediaDirty, setMediaDirty] = useState(false);
  const [showMore, setShowMore] = useState(false);
  // null while the inline "new category" row is closed.
  const [newPillar, setNewPillar] = useState<string | null>(null);
  const [newPillarError, setNewPillarError] = useState<string | null>(null);
  const [addedPillars, setAddedPillars] = useState<Pillar[]>([]);
  const isPublished = content?.status === "Published";
  const formDirty = Object.keys(patchPayload(initial, values)).length > 0;
  dirtyRef.current = formDirty || mediaDirty || Boolean(newPillar?.trim());

  // The content's own pillar stays selectable even if it was deleted.
  const options = pillars.status === "ready" ? pillars.data.map(({ id, title }) => ({ id, title })) : [];
  for (const { id, title } of addedPillars) {
    if (!options.some((option) => option.id === id)) options.push({ id, title });
  }
  const own = content?.content_pillar_detail;
  if (own && !options.some((option) => option.id === own.id)) {
    options.push({ id: own.id, title: own.is_deleted ? `${own.title} (حذف‌شده)` : own.title });
  }
  const noPillars = !content && pillars.status === "ready" && options.length === 0;
  // A new content with only one possible category gets it without asking.
  const onlyPillar = !content && options.length === 1 ? String(options[0].id) : "";
  const effective = values.content_pillar ? values : { ...values, content_pillar: onlyPillar };

  function showHiddenErrors(found: FormErrors) {
    const visible = ["title", "content_pillar", "content_type"];
    if (Object.entries(found).some(([key, value]) => value && !visible.includes(key))) setShowMore(true);
  }

  async function addPillar() {
    if (busyRef.current || newPillar === null) return;
    const draft = { ...EMPTY_CATEGORY, title: newPillar };
    const invalid = validateCategory(draft).title;
    if (invalid) {
      setNewPillarError(invalid);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNewPillarError(null);
    try {
      const created = await createPillar(createCategoryPayload(draft));
      setAddedPillars((previous) => [...previous, created]);
      setValues((previous) => ({ ...previous, content_pillar: String(created.id) }));
      setErrors((previous) => ({ ...previous, content_pillar: undefined }));
      setNewPillar(null);
      onRetryPillars();
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 0 || caught.status >= 500)) {
        // The server may have saved it: reload so it shows up in the list.
        setNewPillarError(`${describeError(caught)} پیش از تلاش دوباره، فهرست دسته‌بندی‌ها را بررسی کن.`);
        onRetryPillars();
      } else {
        setNewPillarError(fieldErrors(caught).title ?? describeError(caught));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function bind(field: keyof ContentFormValues) {
    return {
      id: `content-${field}`,
      name: field,
      value: values[field],
      "aria-invalid": errors[field] ? true : undefined,
      onChange: (e: { target: { value: string } }) => {
        const { value } = e.target;
        setValues((previous) => ({ ...previous, [field]: value }));
      },
    };
  }

  async function run(action: () => Promise<unknown>, success: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFormError(null);
    try {
      await action();
      onChanged();
      onClose();
      showToast(success);
    } catch (caught) {
      const fields: FormErrors = fieldErrors(caught);
      if (fields.content_pillar) fields.content_pillar = "این دسته‌بندی دیگر در دسترس نیست.";
      if (fields.published_at) fields.published_at = "زمان انتشار ذخیره نشد. فرم را ببند و دوباره باز کن.";
      setErrors(fields);
      showHiddenErrors(fields);
      if (caught instanceof ApiError && caught.status === 404) {
        setFormError(GONE_MESSAGE);
        onChanged();
      } else if (caught instanceof ApiError && (caught.status === 0 || caught.status >= 500)) {
        // The server may have saved it before the connection broke.
        setFormError(`${describeError(caught)} پیش از تلاش دوباره، برد را بررسی کن.`);
        onChanged();
      } else {
        setFormError(Object.keys(fields).length ? "خطاهای فرم را بررسی کن." : describeError(caught));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(effective, isPublished);
    // A half-typed date has an empty value; without this it would be saved as "no date".
    for (const input of event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]')) {
      if (input.validity.badInput) found[input.name as keyof ContentFormValues] = "تاریخ و ساعت را کامل وارد کن.";
    }
    setErrors(found);
    showHiddenErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("خطاهای فرم را بررسی کن.");
      return;
    }
    if (contentId === null) {
      void run(() => createContent(createPayload(effective)), "محتوا ساخته شد.");
      return;
    }
    const body = patchPayload(initial, values);
    if (Object.keys(body).length === 0) requestClose();
    else void run(() => updateContent(contentId, body), "تغییرات ذخیره شد.");
  }

  async function handleDelete() {
    if (contentId === null) return;
    const message = "این محتوا حذف شود؟ امکان بازیابی وجود ندارد.";
    if (!(await confirmDialog({ message, confirmLabel: "حذف محتوا", danger: true }))) return;
    void run(() => deleteContent(contentId), "محتوا حذف شد.");
  }

  function textArea(field: keyof typeof FIELD_LIMITS, label: string, rows: number) {
    const count = `${formatNumber(values[field].length)} از ${formatNumber(FIELD_LIMITS[field])}`;
    return (
      <Field id={field} label={label} error={errors[field]} hint={count}>
        <textarea {...bind(field)} rows={rows} dir="auto" maxLength={FIELD_LIMITS[field]} />
      </Field>
    );
  }

  function dateField(field: "publish_at" | "published_at", label: string) {
    const iso = fromLocalInput(values[field]);
    const persian = iso ? `${formatDate(new Date(iso))}، ساعت ${formatTime(iso)}` : undefined;
    return (
      <Field id={field} label={label} error={errors[field]} hint={persian}>
        <JalaliDateTime id={`content-${field}`} value={values[field]} onChange={(value) => bind(field).onChange({ target: { value } })} />
      </Field>
    );
  }

  const extraSections = (
    <>
          <section className="content-section" aria-labelledby="production-title">
            <h3 id="production-title">تولید</h3>
            {textArea("script", "سناریو", 8)}
            {textArea("notes", "یادداشت", 3)}
          </section>
          <section className="content-section" aria-labelledby="publish-title">
            <h3 id="publish-title">انتشار</h3>
            {textArea("caption", "کپشن", 4)}
            {textArea("hashtags", "هشتگ", 2)}
            {dateField("publish_at", "زمان برنامه‌ریزی‌شده‌ی انتشار")}
            {isPublished && dateField("published_at", "زمان واقعی انتشار")}
          </section>
    </>
  );

  return (
    <>
      <div className="content-dialog-body">
        <form id="content-form" className="form" onSubmit={handleSubmit} noValidate>
          {noPillars && (
            <p className="form-error" role="alert">
              برای ساخت محتوا، اول یک دسته‌بندی بساز.
            </p>
          )}
          {pillars.status === "error" && <SectionError onRetry={onRetryPillars} />}
          <section className="content-section" aria-labelledby="main-title">
            <h3 id="main-title">اطلاعات اصلی</h3>
            <Field id="title" label="عنوان" error={errors.title}>
              <input {...bind("title")} dir="auto" maxLength={FIELD_LIMITS.title} autoFocus={!content} />
            </Field>
            <div className="content-row">
              <Field id="content_pillar" label="دسته‌بندی" error={errors.content_pillar}>
                <select {...bind("content_pillar")} value={effective.content_pillar}>
                  <option value="" disabled hidden>انتخاب کن</option>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="content_type" label="نوع محتوا" error={errors.content_type}>
                <select {...bind("content_type")}>
                  <option value="" disabled hidden>انتخاب کن</option>
                  {Object.entries(CONTENT_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {newPillar === null ? (
              <button type="button" className="link-button new-pillar-toggle" onClick={() => setNewPillar("")} disabled={busy}>
                + دسته‌بندی جدید
              </button>
            ) : (
              <div className="field">
                <label htmlFor="content-new-pillar">نام دسته‌بندی جدید</label>
                <div className="new-pillar-row">
                  <input
                    id="content-new-pillar"
                    value={newPillar}
                    dir="auto"
                    maxLength={CATEGORY_LIMITS.title}
                    autoFocus
                    onChange={(event) => setNewPillar(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== "Escape") return;
                      // Enter must not submit the content, and Escape must not close the dialog.
                      event.preventDefault();
                      event.stopPropagation();
                      if (event.key === "Enter") void addPillar();
                      else if (!busy) setNewPillar(null);
                    }}
                  />
                  <button type="button" className="button button-primary" onClick={() => void addPillar()} disabled={busy}>
                    ساخت
                  </button>
                  <button type="button" className="button" onClick={() => setNewPillar(null)} disabled={busy}>
                    لغو
                  </button>
                </div>
                {newPillarError && <span className="field-error" role="alert">{newPillarError}</span>}
              </div>
            )}
            {content && textArea("description", "توضیح", 3)}
          </section>
          {content ? (
            extraSections
          ) : (
            <details className="more-fields" open={showMore} onToggle={(event) => setShowMore(event.currentTarget.open)}>
              <summary>جزئیات بیشتر</summary>
              <div className="more-fields-body">
                {textArea("description", "توضیح", 3)}
                {extraSections}
              </div>
            </details>
          )}
        </form>
        {contentId !== null && (
          <MediaSection contentId={contentId} onChanged={onChanged} onDirtyChange={setMediaDirty} />
        )}
      </div>
      <footer className="content-dialog-foot">
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" form="content-form" className="button button-primary" disabled={busy || noPillars}>
          {busy ? "کمی صبر کن…" : contentId === null ? "ساخت محتوا" : "ذخیره"}
        </button>
        <button type="button" className="button" onClick={requestClose} disabled={busy}>
          انصراف
        </button>
        {contentId !== null && (
          <button type="button" className="link-button content-delete" onClick={handleDelete} disabled={busy}>
            حذف محتوا
          </button>
        )}
      </footer>
    </>
  );
}
