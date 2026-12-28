import { Reveal } from "../components/Reveal";
import { useEffect, useRef, useState } from "react";
import { PillarChip } from "../dashboard/PillarChip";
import { CATEGORY_LIMITS } from "../lib/categories";
import "./pillarPicker.css";

export interface PillarOption {
  id: number;
  title: string;
  color: string;
}

interface Props {
  id: string;
  options: PillarOption[];
  value: string;
  invalid: boolean;
  busy: boolean;
  /** Name of the category being typed; null while the input is closed. */
  draft: string | null;
  draftError: string | null;
  onDraftChange: (draft: string | null) => void;
  onSelect: (id: string) => void;
  /** Resolves to true once the category was created and selected. */
  onCreate: () => Promise<boolean>;
}

export function PillarPicker({ id, options, value, invalid, busy, draft, draftError, onDraftChange, onSelect, onCreate }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => String(option.id) === value);

  function close() {
    // A request in flight keeps the panel open, so that its result is visible.
    if (busy) return;
    setOpen(false);
    onDraftChange(null);
  }

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  });

  async function create() {
    if (await onCreate()) {
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <div
      ref={rootRef}
      className="pillar-picker"
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        // Escape closes this panel only, not the whole dialog.
        event.preventDefault();
        event.stopPropagation();
        if (busy) return;
        close();
        triggerRef.current?.focus();
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="pillar-picker-trigger"
        aria-expanded={open}
        aria-describedby={`${id}-value`}
        data-invalid={invalid || undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span id={`${id}-value`} className="pillar-picker-value">{selected ? <PillarChip {...selected} /> : "انتخاب کن"}</span>
        <span className="pillar-picker-arrow" aria-hidden="true" />
      </button>
      <Reveal open={open} variant="pop">
        <div className="pillar-picker-panel">
          <ul>
            {options.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  className="pillar-picker-option"
                  aria-pressed={String(option.id) === value}
                  disabled={busy}
                  onClick={() => {
                    onSelect(String(option.id));
                    close();
                    triggerRef.current?.focus();
                  }}
                >
                  <PillarChip {...option} />
                </button>
              </li>
            ))}
          </ul>
          {draft === null ? (
            <button type="button" className="pillar-picker-add" onClick={() => onDraftChange("")} disabled={busy}>
              + دسته‌بندی جدید
            </button>
          ) : (
            <div className="pillar-picker-create">
              <input
                aria-label="نام دسته‌بندی جدید"
                placeholder="نام دسته‌بندی جدید"
                value={draft}
                dir="auto"
                maxLength={CATEGORY_LIMITS.title}
                autoFocus
                onChange={(event) => onDraftChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  // Enter must create the category, not submit the content.
                  event.preventDefault();
                  void create();
                }}
              />
              <button type="button" className="button button-primary" onClick={() => void create()} disabled={busy}>
                ساخت
              </button>
              {draftError && <span className="field-error" role="alert">{draftError}</span>}
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}
