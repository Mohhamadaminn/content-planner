import type { ContentType, Idea, IdeaStatus } from "../api/types";

export interface IdeaFormValues {
  title: string;
  description: string;
  content_pillar: string;
  content_type: string;
  source: string;
  priority: string;
  status: string;
  notes: string;
}

export interface IdeaPayload {
  title: string;
  description: string;
  content_pillar: number | null;
  content_type: ContentType | "";
  source: string;
  priority: number;
  status: IdeaStatus;
  notes: string;
}

export type IdeaFormErrors = Partial<Record<keyof IdeaFormValues, string>>;

export const IDEA_LIMITS = {
  title: 200,
  description: 5000,
  source: 255,
  notes: 5000,
} as const;

export const EMPTY_IDEA_VALUES: IdeaFormValues = {
  title: "",
  description: "",
  content_pillar: "",
  content_type: "",
  source: "",
  priority: "2",
  status: "Raw",
  notes: "",
};

export function ideaValues(idea: Idea | null): IdeaFormValues {
  if (!idea) return EMPTY_IDEA_VALUES;
  return {
    title: idea.title,
    description: idea.description,
    content_pillar: idea.content_pillar === null ? "" : String(idea.content_pillar),
    content_type: idea.content_type,
    source: idea.source,
    priority: String(idea.priority),
    status: idea.status,
    notes: idea.notes,
  };
}

export function createIdeaPayload(values: IdeaFormValues): IdeaPayload {
  return {
    title: values.title.trim(),
    description: values.description,
    content_pillar: values.content_pillar ? Number(values.content_pillar) : null,
    content_type: values.content_type as ContentType | "",
    source: values.source,
    priority: Number(values.priority),
    status: values.status as IdeaStatus,
    notes: values.notes,
  };
}

export function patchIdeaPayload(
  initial: IdeaFormValues,
  values: IdeaFormValues,
): Partial<IdeaPayload> {
  const patch: Partial<IdeaPayload> = {};
  if (values.title !== initial.title) patch.title = values.title.trim();
  if (values.description !== initial.description) patch.description = values.description;
  if (values.content_pillar !== initial.content_pillar) {
    patch.content_pillar = values.content_pillar ? Number(values.content_pillar) : null;
  }
  if (values.content_type !== initial.content_type) {
    patch.content_type = values.content_type as ContentType | "";
  }
  if (values.source !== initial.source) patch.source = values.source;
  if (values.priority !== initial.priority) patch.priority = Number(values.priority);
  if (values.status !== initial.status) patch.status = values.status as IdeaStatus;
  if (values.notes !== initial.notes) patch.notes = values.notes;
  return patch;
}

export function validateIdea(values: IdeaFormValues): IdeaFormErrors {
  const errors: IdeaFormErrors = {};
  if (!values.title.trim()) errors.title = "عنوان ایده را بنویس.";
  if (!["1", "2", "3"].includes(values.priority)) errors.priority = "اولویت معتبر نیست.";
  if (!["Raw", "UnderReview", "Approved"].includes(values.status)) errors.status = "وضعیت معتبر نیست.";
  if (values.content_type && !["Reel", "Carousel", "Post", "Story", "Other"].includes(values.content_type)) {
    errors.content_type = "نوع محتوا معتبر نیست.";
  }
  return errors;
}
