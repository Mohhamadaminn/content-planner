import type { Pillar } from "../api/types";

export const CATEGORY_LIMITS = {
  title: 100,
  description: 2000,
} as const;

export interface CategoryFormValues {
  title: string;
  description: string;
  color: string;
}

export type CategoryFieldErrors = Partial<Record<keyof CategoryFormValues, string>>;
export type CategoryPayload = Pick<CategoryFormValues, "title" | "description" | "color">;
export type CategoryPatch = Partial<CategoryPayload>;

export const EMPTY_CATEGORY: CategoryFormValues = {
  title: "",
  description: "",
  color: "",
};

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export function categoryValues(pillar: Pillar | null): CategoryFormValues {
  if (!pillar) return EMPTY_CATEGORY;
  return {
    title: pillar.title,
    description: pillar.description,
    color: pillar.color,
  };
}

export function validateCategory(values: CategoryFormValues): CategoryFieldErrors {
  const errors: CategoryFieldErrors = {};
  if (!values.title.trim()) errors.title = "عنوان دسته‌بندی را بنویس.";
  if (values.title.length > CATEGORY_LIMITS.title) errors.title = "عنوان حداکثر ۱۰۰ نویسه است.";
  if (values.description.length > CATEGORY_LIMITS.description) {
    errors.description = "توضیح حداکثر ۲۰۰۰ نویسه است.";
  }
  if (values.color && !HEX_COLOR.test(values.color)) {
    errors.color = "رنگ انتخاب‌شده معتبر نیست.";
  }
  return errors;
}

export function createCategoryPayload(values: CategoryFormValues): CategoryPayload {
  return {
    title: values.title.trim(),
    description: values.description,
    color: values.color,
  };
}

export function patchCategoryPayload(
  initial: CategoryFormValues,
  values: CategoryFormValues,
): CategoryPatch {
  const patch: CategoryPatch = {};
  const title = values.title.trim();
  if (title !== initial.title) patch.title = title;
  if (values.description !== initial.description) patch.description = values.description;
  if (values.color !== initial.color) patch.color = values.color;
  return patch;
}

export function moveCategory(
  categories: Pillar[],
  activeId: number,
  overId: number,
  after: boolean,
): Pillar[] {
  const from = categories.findIndex((category) => category.id === activeId);
  const over = categories.findIndex((category) => category.id === overId);
  if (from < 0 || over < 0 || from === over && !after) return categories;

  let destination = over + (after ? 1 : 0);
  if (from < destination) destination -= 1;
  if (destination === from) return categories;

  const result = [...categories];
  const [moved] = result.splice(from, 1);
  result.splice(destination, 0, moved);
  return result;
}
