import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { ApiError, describeError, fieldErrors } from "../api/errors";
import type { ContentType, Idea, IdeaStatus, Pillar } from "../api/types";
import { CloseButton } from "../components/CloseButton";
import { confirmDialog } from "../components/confirmDialog";
import { fadeOutDialog } from "../components/dialogMotion";
import { Illustration } from "../components/Illustration";
import { showToast } from "../components/toast";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { useResource } from "../dashboard/useResource";
import { formatNumber } from "../lib/format";
import { CONTENT_TYPE_LABELS } from "../lib/labels";
import {
  createIdeaPayload,
  EMPTY_IDEA_VALUES,
  IDEA_LIMITS,
  ideaValues,
  patchIdeaPayload,
  validateIdea,
  type IdeaFormErrors,
  type IdeaFormValues,
} from "../lib/ideaForm";
import { fetchPillars } from "../categories/api";
import { deleteIdea, fetchIdeas, createIdea, updateIdea, convertIdea } from "./api";
import "./ideas.css";
import "../components/moreFields.css";

const STATUSES: { value: IdeaStatus | ""; label: string }[] = [
  { value: "", label: "همه‌ی ایده‌ها" },
  { value: "Raw", label: "خام" },
  { value: "UnderReview", label: "در حال بررسی" },
  { value: "Approved", label: "تأییدشده" },
];
const PRIORITIES = [
  { value: "1", label: "کم" },
  { value: "2", label: "متوسط" },
  { value: "3", label: "زیاد" },
];
const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "Reel", label: CONTENT_TYPE_LABELS.Reel },
  { value: "Carousel", label: CONTENT_TYPE_LABELS.Carousel },
  { value: "Post", label: CONTENT_TYPE_LABELS.Post },
  { value: "Story", label: CONTENT_TYPE_LABELS.Story },
  { value: "Other", label: CONTENT_TYPE_LABELS.Other },
];
const STATUS_LABELS: Record<IdeaStatus, string> = {
  Raw: "خام",
  UnderReview: "در حال بررسی",
  Approved: "تأییدشده",
};

export default function IdeasPage() {
  const [filter, setFilter] = useState<IdeaStatus | "">("");
  const [page, setPage] = useState(1);
  const loadIdeas = useCallback(() => fetchIdeas(filter, page), [filter, page]);
  const [ideas, retryIdeas] = useResource(loadIdeas);
  const [pillars, retryPillars] = useResource(fetchPillars);
  const [dialog, setDialog] = useState<{ kind: "edit"; idea: Idea | null } | { kind: "convert"; idea: Idea } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const busyRef = useRef(false);
  // "?new=1" lets other pages open the quick capture form directly.
  const [searchParams, setSearchParams] = useSearchParams();
  const creating = searchParams.get("new") === "1";
  const activeDialog = dialog ?? (creating ? ({ kind: "edit", idea: null } as const) : null);

  function closeDialog() {
    setDialog(null);
    if (creating) setSearchParams({}, { replace: true });
  }

  async function runMutation<T>(action: () => Promise<T>): Promise<T> {
    if (busyRef.current) throw new Error("An idea operation is already in progress.");
    busyRef.current = true;
    setBusy(true);
    setPageError(null);
    try {
      return await action();
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.status === 0 ||
        error.status === 404 ||
        error.status >= 500
      ) {
        retryIdeas();
      }
      throw error;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function saveIdea(idea: Idea | null, values: IdeaFormValues) {
    const payload = idea ? patchIdeaPayload(ideaValues(idea), values) : createIdeaPayload(values);
    if (idea && Object.keys(payload).length === 0) {
      return;
    }
    await runMutation(() =>
      idea ? updateIdea(idea.id, payload) : createIdea(createIdeaPayload(values)),
    );
    if (!idea) {
      setFilter("");
      setPage(1);
    }
    retryIdeas();
    showToast(idea ? "ایده ویرایش شد." : "ایده ثبت شد.");
  }

  async function removeIdea(idea: Idea) {
    const confirmed = await confirmDialog({
      message: `ایده‌ی «${idea.title}» حذف شود؟`,
      confirmLabel: "حذف ایده",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await runMutation(() => deleteIdea(idea.id));
      if (ideas.status === "ready" && ideas.data.results.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        retryIdeas();
      }
      showToast("ایده حذف شد.");
    } catch (error) {
      setPageError(describeError(error));
    }
  }

  async function convert(idea: Idea, contentType: ContentType, pillarId: number) {
    const content = await runMutation(() => convertIdea(idea.id, contentType, pillarId));
    showToast("ایده به برد تولید اضافه شد.", { label: "مشاهده در برد", to: `/board?highlight=${content.id}` });
  }

  const visiblePillars = pillars.status === "ready" ? pillars.data : [];
  const totalPages =
    ideas.status === "ready" ? Math.max(1, Math.ceil(ideas.data.count / 20)) : 1;

  // With no ideas at all, the empty state holds the only create button.
  const noIdeas = ideas.status === "ready" && filter === "" && ideas.data.results.length === 0;

  return (
    <div className="ideas-page">
      <header className="ideas-header">
        <div>
          <h1>ایده‌ها</h1>
          <p>ایده‌ها را ثبت کن، مرتب کن و برای تولید به محتوا تبدیل کن.</p>
        </div>
        {!noIdeas && (
          <button
            type="button"
            className="button button-primary"
            onClick={() => setDialog({ kind: "edit", idea: null })}
            disabled={busy}
          >
            ثبت ایده
          </button>
        )}
      </header>

      {pageError && <p className="form-error" role="alert">{pageError}</p>}

      <div className="ideas-toolbar">
        <label htmlFor="ideas-status">نمایش</label>
        <select
          id="ideas-status"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value as IdeaStatus | "");
            setPage(1);
          }}
          disabled={busy}
        >
          {STATUSES.map(({ value, label }) => <option key={value || "all"} value={value}>{label}</option>)}
        </select>
        {ideas.status === "ready" && <span>{formatNumber(ideas.data.count)} ایده</span>}
      </div>

      {ideas.status === "loading" ? (
        <SectionLoading illustrated />
      ) : ideas.status === "error" ? (
        <SectionError illustrated onRetry={retryIdeas} />
      ) : ideas.data.results.length === 0 ? (
        <section className="ideas-empty">
          <Illustration mood="thinking" />
          <h2>ایده‌ای در این فهرست نیست</h2>
          {noIdeas && (
            <>
              <p>ایده‌ی تازه‌ای ثبت کن تا بعدا به محتوای آماده تبدیلش کنی.</p>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setDialog({ kind: "edit", idea: null })}
                disabled={busy}
              >
                ثبت اولین ایده
              </button>
            </>
          )}
        </section>
      ) : (
        <>
          <ul className="idea-list" aria-label="فهرست ایده‌ها">
            {ideas.data.results.map((idea) => (
              <li className="idea-card" key={idea.id}>
                <div className="idea-card-main">
                  <div className="idea-card-heading">
                    <h2 dir="auto">{idea.title}</h2>
                    <span className={`idea-status status-${idea.status.toLowerCase()}`}>
                      {STATUS_LABELS[idea.status]}
                    </span>
                  </div>
                  {idea.description && <p className="idea-description" dir="auto">{idea.description}</p>}
                  <div className="idea-meta">
                    <span>اولویت: {PRIORITIES.find(({ value }) => Number(value) === idea.priority)?.label}</span>
                    {idea.content_type && <span>{CONTENT_TYPE_LABELS[idea.content_type]}</span>}
                    {idea.content_pillar_detail && <span>{idea.content_pillar_detail.title}</span>}
                    {idea.source && <span dir="auto">منبع: {idea.source}</span>}
                  </div>
                </div>
                <div className="idea-actions">
                  <button type="button" className="button" onClick={() => setDialog({ kind: "edit", idea })} disabled={busy}>
                    ویرایش
                  </button>
                  <button type="button" className="button button-primary" onClick={() => setDialog({ kind: "convert", idea })} disabled={busy}>
                    تبدیل به محتوا
                  </button>
                  <button type="button" className="button idea-delete" onClick={() => void removeIdea(idea)} disabled={busy}>
                    حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <nav className="ideas-pagination" aria-label="صفحه‌های ایده‌ها">
              <button type="button" className="button" onClick={() => setPage((current) => current - 1)} disabled={page <= 1 || busy}>
                قبلی
              </button>
              <span>صفحه‌ی {formatNumber(page)} از {formatNumber(totalPages)}</span>
              <button type="button" className="button" onClick={() => setPage((current) => current + 1)} disabled={page >= totalPages || busy}>
                بعدی
              </button>
            </nav>
          )}
        </>
      )}

      {activeDialog?.kind === "edit" && (
        <IdeaDialog
          idea={activeDialog.idea}
          pillars={pillars.status === "ready" ? pillars.data : []}
          pillarsLoading={pillars.status === "loading"}
          pillarsError={pillars.status === "error"}
          onRetryPillars={retryPillars}
          busy={busy}
          onSave={saveIdea}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "convert" && (
        <ConvertDialog
          idea={dialog.idea}
          pillars={visiblePillars}
          pillarsLoading={pillars.status === "loading"}
          pillarsError={pillars.status === "error"}
          onRetryPillars={retryPillars}
          busy={busy}
          onConvert={convert}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

function IdeaDialog({
  idea,
  pillars,
  pillarsLoading,
  pillarsError,
  onRetryPillars,
  busy,
  onSave,
  onClose,
}: {
  idea: Idea | null;
  pillars: Pillar[];
  pillarsLoading: boolean;
  pillarsError: boolean;
  onRetryPillars: () => void;
  busy: boolean;
  onSave: (idea: Idea | null, values: IdeaFormValues) => Promise<void>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);
  const [initial] = useState(() => ideaValues(idea));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<IdeaFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Open from the start only when the idea already has something besides its title.
  const [showMore, setShowMore] = useState(
    () => Object.keys(patchIdeaPayload(EMPTY_IDEA_VALUES, { ...initial, title: "" })).length > 0,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const options = [...pillars];
  const currentPillar = idea?.content_pillar_detail;
  if (currentPillar && !options.some((pillar) => pillar.id === currentPillar.id)) {
    options.push({
      id: currentPillar.id,
      title: currentPillar.is_deleted ? `${currentPillar.title} (حذف‌شده)` : currentPillar.title,
      description: "",
      color: currentPillar.color,
      order: 0,
      created_at: idea.created_at,
      updated_at: idea.updated_at,
    });
  }

  async function close() {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.inert) return;
    await fadeOutDialog(dialog);
    dialog.close();
  }

  async function requestClose() {
    if (busy || closingRef.current || dialogRef.current?.inert) return;
    closingRef.current = true;
    try {
      if (Object.keys(patchIdeaPayload(initial, values)).length > 0) {
        const discard = await confirmDialog({
          message: "تغییرات ذخیره‌نشده از بین می‌رود. بسته شود؟",
          confirmLabel: "بستن بدون ذخیره",
          cancelLabel: "ادامه‌ی ویرایش",
          danger: true,
        });
        if (!discard) return;
      }
      await close();
    } finally {
      closingRef.current = false;
    }
  }

  function bind(field: keyof IdeaFormValues) {
    return {
      id: `idea-${field}`,
      name: field,
      value: values[field],
      "aria-invalid": errors[field] ? true : undefined,
      onChange: (event: { target: { value: string } }) => {
        setValues((current) => ({ ...current, [field]: event.target.value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
        setFormError(null);
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateIdea(values);
    setErrors(found);
    if (Object.keys(found).some((key) => key !== "title")) setShowMore(true);
    if (Object.keys(found).length) {
      setFormError("خطاهای فرم را بررسی کن.");
      return;
    }
    try {
      await onSave(idea, values);
      await close();
    } catch (error) {
      const fields = fieldErrors(error);
      setErrors({
        title: fields.title,
        description: fields.description,
        content_pillar: fields.content_pillar,
        content_type: fields.content_type,
        source: fields.source,
        priority: fields.priority,
        status: fields.status,
        notes: fields.notes,
      });
      if (Object.entries(fields).some(([key, value]) => key !== "title" && value)) setShowMore(true);
      // The server may have saved it before the connection broke.
      const ambiguous = !idea && error instanceof ApiError && (error.status === 0 || error.status >= 500);
      setFormError(
        Object.values(fields).some(Boolean)
          ? "خطاهای فرم را بررسی کن."
          : ambiguous
            ? `${describeError(error)} پیش از تلاش دوباره، فهرست ایده‌ها را بررسی کن.`
            : describeError(error),
      );
    }
  }

  function field(name: keyof IdeaFormValues, label: string, child: ReactNode) {
    return <Field id={`idea-${name}`} label={label} error={errors[name]}>{child}</Field>;
  }

  return (
    <dialog
      ref={dialogRef}
      className="idea-dialog"
      aria-labelledby="idea-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        void requestClose();
      }}
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
    >
      <header className="idea-dialog-head">
        <h2 id="idea-dialog-title">{idea ? "ویرایش ایده" : "ثبت ایده"}</h2>
        <CloseButton onClick={() => void requestClose()} disabled={busy} />
      </header>
      <form className="form idea-form" onSubmit={(event) => void submit(event)} noValidate>
        {field("title", idea ? "عنوان" : "چی به ذهنت رسید؟", <input {...bind("title")} dir="auto" maxLength={IDEA_LIMITS.title} autoFocus />)}
        <details className="more-fields" open={showMore} onToggle={(event) => setShowMore(event.currentTarget.open)}>
          <summary><span>جزئیات بیشتر</span></summary>
          <div className="more-fields-body">
        {field("description", "توضیح", <textarea {...bind("description")} dir="auto" rows={3} maxLength={IDEA_LIMITS.description} />)}
        {field(
          "content_pillar",
          "دسته‌بندی",
          <select {...bind("content_pillar")} disabled={pillarsLoading || pillarsError}>
            <option value="">بدون دسته‌بندی</option>
            {options.map((pillar) => <option key={pillar.id} value={pillar.id}>{pillar.title}</option>)}
          </select>,
        )}
        {pillarsError && <SectionError onRetry={onRetryPillars} />}
        {field(
          "content_type",
          "نوع محتوا (اختیاری)",
          <select {...bind("content_type")}>
            <option value="">انتخاب نشده</option>
            {CONTENT_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>,
        )}
        <div className="idea-form-row">
          {field("priority", "اولویت", <select {...bind("priority")}>{PRIORITIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>)}
          {field("status", "وضعیت", <select {...bind("status")}>{STATUSES.filter((item) => item.value).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>)}
        </div>
        {field("source", "منبع (اختیاری)", <input {...bind("source")} dir="auto" maxLength={IDEA_LIMITS.source} />)}
        {field("notes", "یادداشت (اختیاری)", <textarea {...bind("notes")} dir="auto" rows={3} maxLength={IDEA_LIMITS.notes} />)}
          </div>
        </details>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <footer className="idea-dialog-foot">
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "در حال ذخیره…" : idea ? "ذخیره‌ی تغییرات" : "ثبت ایده"}
          </button>
          <button type="button" className="button" onClick={() => void requestClose()} disabled={busy}>انصراف</button>
        </footer>
      </form>
    </dialog>
  );
}

function ConvertDialog({
  idea,
  pillars,
  pillarsLoading,
  pillarsError,
  onRetryPillars,
  busy,
  onConvert,
  onClose,
}: {
  idea: Idea;
  pillars: Pillar[];
  pillarsLoading: boolean;
  pillarsError: boolean;
  onRetryPillars: () => void;
  busy: boolean;
  onConvert: (idea: Idea, contentType: ContentType, pillarId: number) => Promise<void>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [contentType, setContentType] = useState<ContentType | "">(idea.content_type);
  const usablePillars = pillars;
  const initialPillar = pillars.some((pillar) => pillar.id === idea.content_pillar)
    ? String(idea.content_pillar)
    : "";
  const [pillarId, setPillarId] = useState(initialPillar);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function close() {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.inert) return;
    await fadeOutDialog(dialog);
    dialog.close();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedPillar = Number(pillarId);
    if (!contentType || !Number.isSafeInteger(parsedPillar) || parsedPillar <= 0) {
      setError("برای تبدیل، نوع محتوا و یک دسته‌بندی فعال انتخاب کن.");
      return;
    }
    setError(null);
    try {
      await onConvert(idea, contentType, parsedPillar);
      await close();
    } catch (caught) {
      const fields = fieldErrors(caught);
      setError(
        fields.content_pillar || fields.content_type
          ? "این دسته‌بندی یا نوع محتوا دیگر در دسترس نیست."
          : describeError(caught),
      );
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="idea-dialog"
      aria-labelledby="convert-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) void close();
      }}
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
    >
      <header className="idea-dialog-head">
        <h2 id="convert-dialog-title">تبدیل ایده به محتوا</h2>
        <CloseButton onClick={() => void close()} disabled={busy} />
      </header>
      <form className="form idea-form" onSubmit={(event) => void submit(event)} noValidate>
        <p className="convert-idea-title" dir="auto">{idea.title}</p>
        <Field id="convert-content-type" label="نوع محتوا">
          <select id="convert-content-type" value={contentType} onChange={(event) => setContentType(event.target.value as ContentType | "")}>
            <option value="">انتخاب کن</option>
            {CONTENT_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field id="convert-pillar" label="دسته‌بندی فعال">
          <select id="convert-pillar" value={pillarId} onChange={(event) => setPillarId(event.target.value)} disabled={pillarsLoading || pillarsError}>
            <option value="">انتخاب کن</option>
            {usablePillars.map((pillar) => <option key={pillar.id} value={pillar.id}>{pillar.title}</option>)}
          </select>
        </Field>
        {pillarsError && <SectionError onRetry={onRetryPillars} />}
        {pillars.length === 0 && !pillarsLoading && !pillarsError && <p className="field-error">برای تبدیل ایده، ابتدا یک دسته‌بندی بساز.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="idea-dialog-foot">
          <button type="submit" className="button button-primary" disabled={busy || pillarsLoading || pillarsError || pillars.length === 0}>
            {busy ? "در حال ساخت…" : "ساخت محتوا"}
          </button>
          <button type="button" className="button" onClick={() => void close()} disabled={busy}>انصراف</button>
        </footer>
      </form>
    </dialog>
  );
}
