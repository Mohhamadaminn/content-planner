import type { ContentStatus, ContentType } from "../api/types";

export const FIELD_LIMITS = {
  title: 200,
  description: 5000,
  script: 20000,
  notes: 5000,
  caption: 2200,
  hashtags: 2200,
} as const;

/** Everything as the inputs hold it: strings. Dates use the datetime-local format. */
export interface ContentFormValues {
  title: string;
  content_pillar: string;
  content_type: string;
  description: string;
  script: string;
  notes: string;
  caption: string;
  hashtags: string;
  publish_at: string;
  published_at: string;
}

export interface ContentSource {
  title: string;
  content_pillar: number;
  content_type: ContentType;
  status: ContentStatus;
  description: string;
  script: string;
  notes: string;
  caption: string;
  hashtags: string;
  publish_at: string | null;
  published_at: string | null;
}

export type FormErrors = Partial<Record<keyof ContentFormValues, string>>;

export const EMPTY_VALUES: ContentFormValues = {
  title: "",
  content_pillar: "",
  content_type: "",
  description: "",
  script: "",
  notes: "",
  caption: "",
  hashtags: "",
  publish_at: "",
  published_at: "",
};

const pad = (value: number) => String(value).padStart(2, "0");

/** ISO instant to "YYYY-MM-DDTHH:mm" in the browser's timezone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The reverse of toLocalInput; the result carries an offset (UTC). */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toFormValues(content: ContentSource): ContentFormValues {
  return {
    title: content.title,
    content_pillar: String(content.content_pillar),
    content_type: content.content_type,
    description: content.description,
    script: content.script,
    notes: content.notes,
    caption: content.caption,
    hashtags: content.hashtags,
    publish_at: toLocalInput(content.publish_at),
    published_at: toLocalInput(content.published_at),
  };
}

export function validate(values: ContentFormValues, isPublished: boolean): FormErrors {
  const errors: FormErrors = {};
  if (!values.title.trim()) errors.title = "عنوان را بنویس.";
  if (!values.content_pillar) errors.content_pillar = "یک دسته‌بندی انتخاب کن.";
  if (!values.content_type) errors.content_type = "نوع محتوا را انتخاب کن.";
  if (isPublished && !values.published_at) errors.published_at = "محتوای منتشرشده باید زمان انتشار داشته باشد.";
  return errors;
}

type Payload = Record<string, string | number | null>;

function toApiValue(field: keyof ContentFormValues, value: string): string | number | null {
  if (field === "content_pillar") return Number(value);
  if (field === "publish_at" || field === "published_at") return fromLocalInput(value);
  if (field === "title") return value.trim();
  return value;
}

const FIELDS = Object.keys(EMPTY_VALUES) as (keyof ContentFormValues)[];

export function createPayload(values: ContentFormValues): Payload {
  return Object.fromEntries(
    FIELDS.filter((field) => field !== "published_at").map((field) => [field, toApiValue(field, values[field])]),
  );
}

/**
 * Only the fields the user changed, so that a save does not overwrite edits made
 * elsewhere. Compared as input values: an untouched date keeps its seconds.
 */
export function patchPayload(initial: ContentFormValues, values: ContentFormValues): Payload {
  return Object.fromEntries(
    FIELDS.filter((field) => values[field] !== initial[field]).map((field) => [
      field,
      toApiValue(field, values[field]),
    ]),
  );
}

export function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
