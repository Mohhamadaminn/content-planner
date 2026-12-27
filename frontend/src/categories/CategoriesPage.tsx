import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, describeError, fieldErrors } from "../api/errors";
import type { Pillar } from "../api/types";
import { CloseButton } from "../components/CloseButton";
import { confirmDialog } from "../components/confirmDialog";
import { fadeOutDialog } from "../components/dialogMotion";
import { showToast } from "../components/toast";
import { SectionError, SectionLoading } from "../dashboard/SectionState";
import { PillarChip } from "../dashboard/PillarChip";
import { useResource } from "../dashboard/useResource";
import { Illustration } from "../components/Illustration";
import {
  CATEGORY_LIMITS,
  categoryValues,
  createCategoryPayload,
  moveCategory,
  patchCategoryPayload,
  validateCategory,
  type CategoryFieldErrors,
  type CategoryFormValues,
} from "../lib/categories";
import {
  createPillar,
  deletePillar,
  fetchPillars,
  reorderPillars,
  updatePillar,
} from "./api";
import "./categories.css";
import "../components/moreFields.css";
import headerArt from "../assets/illustrations/categories-header.svg";
import "../components/scenes.css";
import "../components/pickers.css";
import planningArt from "../assets/illustrations/categories.svg";

const DELETE_MESSAGE =
  "این دسته‌بندی از فهرست فعال حذف می‌شود؛ محتواهای مرتبط، دسته‌بندی ثبت‌شده‌ی خود را نگه می‌دارند. ادامه می‌دهی؟";
const SWATCHES = ["#6c5ce7", "#2a7fb0", "#238657", "#a87400", "#f2b31b", "#c4512f", "#b8407e", "#8b5e3c", "#1f2a44", "#6b7280"];
const DISCARD_MESSAGE = "تغییرات ذخیره‌نشده از بین می‌رود. بسته شود؟";
const DRAG_INSTRUCTIONS =
  "برای جابه‌جایی دسته‌بندی، کلید فاصله یا Enter را بزن. با کلیدهای جهت‌دار جابه‌جایش کن؛ دوباره فاصله یا Enter برای رها کردن و Escape برای لغو.";

interface MutationOptions<T> {
  refreshOnFailure?: boolean;
  refreshOnSuccess?: (result: T) => boolean;
}

export default function CategoriesPage() {
  const [categories, retryCategories] = useResource(fetchPillars);
  const [dialog, setDialog] = useState<{ pillar: Pillar | null; key: string } | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reordered, setReordered] = useState<{ source: Pillar[]; result: Pillar[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const items =
    categories.status === "ready"
      ? reordered?.source === categories.data
        ? reordered.result
        : categories.data
      : [];
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  async function runMutation<T>(
    action: () => Promise<T>,
    options: MutationOptions<T> = {},
  ): Promise<T> {
    if (busyRef.current) throw new Error("A category operation is already in progress.");
    busyRef.current = true;
    setBusy(true);
    setPageError(null);
    try {
      const result = await action();
      if (options.refreshOnSuccess?.(result) ?? true) retryCategories();
      return result;
    } catch (error) {
      const ambiguous =
        !(error instanceof ApiError) ||
        error.status === 0 ||
        error.status === 404 ||
        error.status >= 500;
      if (options.refreshOnFailure || ambiguous) retryCategories();
      throw error;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      const deleted = await runMutation(
        async () => {
          if (!(await confirmDialog({ message: DELETE_MESSAGE, confirmLabel: "حذف دسته‌بندی", danger: true }))) {
            return false;
          }
          await deletePillar(id);
          return true;
        },
        { refreshOnFailure: true, refreshOnSuccess: (done) => done },
      );
      if (deleted) showToast("دسته‌بندی حذف شد.");
    } catch (error) {
      setPageError(describeError(error));
    }
  }

  async function persistOrder(next: Pillar[], source: Pillar[]) {
    try {
      const updated = await runMutation(
        () => reorderPillars(next.map(({ id }) => id)),
        { refreshOnFailure: true, refreshOnSuccess: () => false },
      );
      setReordered({ source, result: updated });
    } catch (error) {
      setPageError(describeError(error));
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const over = event.over;
    if (!over || categories.status !== "ready") return;
    const activeId = Number(event.active.id);
    const overId = Number(over.id);
    if (!Number.isSafeInteger(activeId) || !Number.isSafeInteger(overId)) return;

    const translated = event.active.rect.current.translated;
    const after = translated
      ? translated.top + translated.height / 2 > over.rect.top + over.rect.height / 2
      : false;
    const next = moveCategory(items, activeId, overId, after);
    if (next !== items) void persistOrder(next, categories.data);
  }

  const titleOf = (id: string | number) =>
    items.find((category) => category.id === Number(id))?.title ?? "";

  // The empty state has its own illustration and create button.
  const noCategories = categories.status === "ready" && items.length === 0;

  return (
    <div className="categories-page">
      <header className="categories-header">
        <div>
          <h1>دسته‌بندی‌ها</h1>
          <p>دسته‌بندی‌های محتوا را مدیریت و مرتب کن.</p>
        </div>
        {categories.status === "ready" && !noCategories && <img className="header-art" src={headerArt} alt="" />}
        {!noCategories && (
          <button
            type="button"
            className="button button-primary"
            onClick={() => setDialog({ pillar: null, key: "new" })}
            disabled={busy}
          >
            دسته‌بندی جدید
          </button>
        )}
      </header>

      {pageError && <p className="form-error categories-error" role="alert">{pageError}</p>}

      {categories.status === "loading" ? (
        <SectionLoading illustrated />
      ) : categories.status === "error" ? (
        <SectionError illustrated onRetry={retryCategories} />
      ) : items.length === 0 ? (
        <section className="category-empty" aria-labelledby="category-empty-title">
          <Illustration mood="thinking" />
          <h2 id="category-empty-title">هنوز دسته‌بندی‌ای نساخته‌ای</h2>
          <p>برای ساخت محتوا، اول یک دسته‌بندی بساز.</p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => setDialog({ pillar: null, key: "new" })}
            disabled={busy}
          >
            ساخت اولین دسته‌بندی
          </button>
        </section>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          accessibility={{
            screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
            announcements: {
              onDragStart: ({ active }) => `دسته‌بندی «${titleOf(active.id)}» برداشته شد.`,
              onDragOver: () => undefined,
              onDragEnd: ({ active }) => `دسته‌بندی «${titleOf(active.id)}» جابه‌جا شد.`,
              onDragCancel: ({ active }) => `جابه‌جایی «${titleOf(active.id)}» لغو شد.`,
            },
          }}
        >
          <ol className="category-list" aria-label="فهرست دسته‌بندی‌ها">
            {items.map((pillar) => (
              <CategoryRow
                key={pillar.id}
                pillar={pillar}
                dragDisabled={busy || dialog !== null || items.length < 2}
                onEdit={() => setDialog({ pillar, key: String(pillar.id) })}
                onDelete={() => void handleDelete(pillar.id)}
              />
            ))}
          </ol>
        </DndContext>
      )}

      <img className="scene scene-planning" src={planningArt} alt="" />

      {dialog && (
        <CategoryDialog
          key={dialog.key}
          pillar={dialog.pillar}
          busy={busy}
          onSave={(action) => runMutation(action)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function CategoryRow({
  pillar,
  dragDisabled,
  onEdit,
  onDelete,
}: {
  pillar: Pillar;
  dragDisabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const drag = useDraggable({ id: pillar.id, disabled: dragDisabled });
  const drop = useDroppable({ id: pillar.id });
  const setNodeRef = (node: HTMLElement | null) => {
    drag.setNodeRef(node);
    drop.setNodeRef(node);
  };
  const transform = drag.transform
    ? `translate3d(${drag.transform.x}px, ${drag.transform.y}px, 0)`
    : undefined;

  return (
    <li
      ref={setNodeRef}
      className={`category-item${drag.isDragging ? " is-dragging" : ""}${drop.isOver ? " is-drop-target" : ""}`}
      style={{ transform }}
    >
      <button
        ref={drag.setActivatorNodeRef}
        type="button"
        className="category-drag-handle"
        aria-label={`جابه‌جایی دسته‌بندی ${pillar.title}`}
        title="برای مرتب‌سازی بکش"
        disabled={dragDisabled}
        {...drag.attributes}
        {...drag.listeners}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="7" cy="5" r="1.25" />
          <circle cx="13" cy="5" r="1.25" />
          <circle cx="7" cy="10" r="1.25" />
          <circle cx="13" cy="10" r="1.25" />
          <circle cx="7" cy="15" r="1.25" />
          <circle cx="13" cy="15" r="1.25" />
        </svg>
      </button>
      <div className="category-item-info">
        <PillarChip id={pillar.id} title={pillar.title} color={pillar.color} />
        {pillar.description && <p dir="auto">{pillar.description}</p>}
      </div>
      <div className="category-actions">
        <button type="button" className="button" onClick={onEdit} disabled={dragDisabled}>
          ویرایش
        </button>
        <button
          type="button"
          className="button category-delete"
          onClick={onDelete}
          disabled={dragDisabled}
        >
          حذف
        </button>
      </div>
    </li>
  );
}

function CategoryDialog({
  pillar,
  busy,
  onSave,
  onClose,
}: {
  pillar: Pillar | null;
  busy: boolean;
  onSave: (action: () => Promise<unknown>) => Promise<unknown>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);
  const [initial] = useState(() => categoryValues(pillar));
  const [values, setValues] = useState(initial);
  const [showMore, setShowMore] = useState(pillar !== null);
  const [errors, setErrors] = useState<CategoryFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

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

  async function requestClose() {
    if (busy || closingRef.current || dialogRef.current?.inert) return;
    closingRef.current = true;
    try {
      if (Object.keys(patchCategoryPayload(initial, values)).length > 0) {
        const discard = await confirmDialog({
          message: DISCARD_MESSAGE,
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

  function bind(field: keyof CategoryFormValues) {
    return {
      id: `category-${field}`,
      name: field,
      value: values[field],
      "aria-invalid": errors[field] ? true : undefined,
      onChange: (event: { target: { value: string } }) => {
        const { value } = event.target;
        setValues((previous) => ({ ...previous, [field]: value }));
        setErrors((previous) => ({ ...previous, [field]: undefined }));
        setFormError(null);
      },
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateCategory(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError("خطاهای فرم را بررسی کن.");
      return;
    }

    const patch = patchCategoryPayload(initial, values);
    if (pillar && Object.keys(patch).length === 0) {
      void close();
      return;
    }

    const action = pillar
      ? () => updatePillar(pillar.id, patch)
      : () => createPillar(createCategoryPayload(values));
    try {
      await onSave(action);
      void close();
      showToast(pillar ? "تغییرات ذخیره شد." : "دسته‌بندی ساخته شد.");
    } catch (error) {
      const apiFields = fieldErrors(error);
      setErrors({
        title: apiFields.title,
        description: apiFields.description,
        color: apiFields.color,
      });
      if (error instanceof ApiError && error.status === 404) {
        setFormError("این دسته‌بندی دیگر وجود ندارد.");
      } else if (!pillar && error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
        // The server may have saved it before the connection broke.
        setFormError(`${describeError(error)} پیش از تلاش دوباره، فهرست دسته‌بندی‌ها را بررسی کن.`);
      } else {
        setFormError(
          Object.values(apiFields).some(Boolean)
            ? "خطاهای فرم را بررسی کن."
            : describeError(error),
        );
      }
    }
  }

  function field(
    name: keyof CategoryFormValues,
    label: string,
    children: ReactNode,
  ) {
    return (
      <div className="field">
        <label htmlFor={`category-${name}`}>{label}</label>
        {children}
        {errors[name] && <span className="field-error">{errors[name]}</span>}
      </div>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="category-dialog"
      aria-labelledby="category-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        void requestClose();
      }}
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
    >
      <header className="category-dialog-head">
        <h2 id="category-dialog-title">{pillar ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}</h2>
        <CloseButton onClick={() => void requestClose()} disabled={busy} />
      </header>
      <form className="form category-form" onSubmit={handleSubmit} noValidate>
        {field(
          "title",
          "عنوان",
          <input {...bind("title")} dir="auto" maxLength={CATEGORY_LIMITS.title} autoFocus={!pillar} />,
        )}
        <div className="field">
          <span id="category-color-label">رنگ (اختیاری)</span>
          <div className="swatches" role="group" aria-labelledby="category-color-label">
            {[...new Set([...SWATCHES, values.color].filter(Boolean))].map((color) => (
              <button
                key={color}
                type="button"
                className="swatch"
                style={{ background: color }}
                aria-label={`رنگ ${color}`}
                aria-pressed={values.color.toLowerCase() === color.toLowerCase()}
                onClick={() => bind("color").onChange({ target: { value: color } })}
              />
            ))}
            <button type="button" className="link-button" onClick={() => bind("color").onChange({ target: { value: "" } })}>
              بدون رنگ
            </button>
          </div>
          {errors.color && <span className="field-error">{errors.color}</span>}
        </div>
        <details
          className="more-fields"
          open={showMore || Boolean(errors.description)}
          onToggle={(event) => setShowMore(event.currentTarget.open)}
        >
          <summary><span>توضیح (اختیاری)</span></summary>
          <div className="more-fields-body">
            {field(
              "description",
              "توضیح",
              <textarea {...bind("description")} dir="auto" rows={4} maxLength={CATEGORY_LIMITS.description} />,
            )}
          </div>
        </details>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <footer className="category-dialog-foot">
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "در حال ذخیره…" : pillar ? "ذخیره" : "ساخت دسته‌بندی"}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => void requestClose()}
            disabled={busy}
          >
            انصراف
          </button>
        </footer>
      </form>
    </dialog>
  );
}
