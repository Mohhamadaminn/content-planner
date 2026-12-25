import { describe, expect, it } from "vitest";
import type { Pillar } from "../api/types";
import {
  CATEGORY_LIMITS,
  createCategoryPayload,
  EMPTY_CATEGORY,
  moveCategory,
  patchCategoryPayload,
  validateCategory,
} from "./categories";

function pillar(id: number): Pillar {
  return {
    id,
    title: `Category ${id}`,
    description: "",
    color: "",
    order: id - 1,
    created_at: "",
    updated_at: "",
  };
}

describe("category forms", () => {
  it("requires a non-blank title and enforces server limits and color format", () => {
    expect(validateCategory({ ...EMPTY_CATEGORY, title: " " }).title).toBeTruthy();
    expect(
      validateCategory({
        ...EMPTY_CATEGORY,
        title: "x".repeat(CATEGORY_LIMITS.title + 1),
        description: "x".repeat(CATEGORY_LIMITS.description + 1),
        color: "red",
      }),
    ).toEqual({
      title: "عنوان حداکثر ۱۰۰ نویسه است.",
      description: "توضیح حداکثر ۲۰۰۰ نویسه است.",
      color: "رنگ انتخاب‌شده معتبر نیست.",
    });
    expect(validateCategory({ ...EMPTY_CATEGORY, title: "Valid", color: "#8B5E3C" })).toEqual({});
  });

  it("trims created titles and patches only changed values", () => {
    expect(createCategoryPayload({ ...EMPTY_CATEGORY, title: "  Work  " })).toEqual({
      title: "Work",
      description: "",
      color: "",
    });
    const initial = { title: "Work", description: "Draft", color: "#8B5E3C" };
    expect(
      patchCategoryPayload(initial, { ...initial, title: "Work ", description: "Updated" }),
    ).toEqual({ description: "Updated" });
    expect(patchCategoryPayload(initial, { ...initial })).toEqual({});
  });
});

describe("moveCategory", () => {
  it("moves a category before or after a drop target", () => {
    const categories = [pillar(1), pillar(2), pillar(3)];
    expect(moveCategory(categories, 1, 2, false).map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(moveCategory(categories, 1, 2, true).map(({ id }) => id)).toEqual([2, 1, 3]);
    expect(moveCategory(categories, 3, 1, false).map(({ id }) => id)).toEqual([3, 1, 2]);
  });

  it("does not mutate or replace the list for an unknown or unchanged drop", () => {
    const categories = [pillar(1), pillar(2)];
    expect(moveCategory(categories, 1, 2, false)).toBe(categories);
    expect(moveCategory(categories, 99, 2, true)).toBe(categories);
    expect(categories.map(({ id }) => id)).toEqual([1, 2]);
  });
});
