import { describe, expect, it } from "vitest";
import {
  createIdeaPayload,
  EMPTY_IDEA_VALUES,
  patchIdeaPayload,
  validateIdea,
} from "./ideaForm";

describe("idea form payloads", () => {
  it("normalizes the title and empty optional values on create", () => {
    expect(createIdeaPayload({ ...EMPTY_IDEA_VALUES, title: "  Idea  " })).toEqual({
      title: "Idea",
      description: "",
      content_pillar: null,
      content_type: "",
      source: "",
      priority: 2,
      status: "Raw",
      notes: "",
    });
  });

  it("sends only changed fields when editing", () => {
    const initial = { ...EMPTY_IDEA_VALUES, title: "Idea", content_pillar: "4" };
    const changed = { ...initial, status: "Approved" };

    expect(patchIdeaPayload(initial, changed)).toEqual({ status: "Approved" });
  });

  it("requires a title and rejects unsupported values", () => {
    expect(validateIdea(EMPTY_IDEA_VALUES)).toMatchObject({
      title: expect.any(String),
    });
    expect(validateIdea({ ...EMPTY_IDEA_VALUES, title: "Idea", priority: "9" })).toMatchObject({
      priority: expect.any(String),
    });
  });
});
