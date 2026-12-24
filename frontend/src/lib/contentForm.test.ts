import { describe, expect, it } from "vitest";
import {
  createPayload,
  EMPTY_VALUES,
  fromLocalInput,
  isWebUrl,
  patchPayload,
  toFormValues,
  toLocalInput,
  validate,
  type ContentSource,
} from "./contentForm";

const content: ContentSource = {
  title: "Reel",
  content_pillar: 3,
  content_type: "Reel",
  status: "Planning",
  description: "",
  script: "s",
  notes: "",
  caption: "",
  hashtags: "",
  publish_at: new Date(2026, 11, 24, 19, 30, 45).toISOString(),
  published_at: null,
};

describe("local date inputs", () => {
  it("converts to the local input format and back", () => {
    const iso = new Date(2026, 0, 5, 7, 8).toISOString();
    expect(toLocalInput(iso)).toBe("2026-01-05T07:08");
    expect(fromLocalInput("2026-01-05T07:08")).toBe(iso);
  });

  it("treats empty and invalid values as no date", () => {
    expect(toLocalInput(null)).toBe("");
    expect(toLocalInput("nope")).toBe("");
    expect(fromLocalInput("")).toBe(null);
    expect(fromLocalInput("nope")).toBe(null);
  });
});

describe("validate", () => {
  it("requires the title, pillar and type", () => {
    const errors = validate({ ...EMPTY_VALUES, title: "   " }, false);
    expect(Object.keys(errors)).toEqual(["title", "content_pillar", "content_type"]);
  });

  it("requires a published time only for published content", () => {
    expect(validate(toFormValues(content), false)).toEqual({});
    expect(Object.keys(validate(toFormValues(content), true))).toEqual(["published_at"]);
  });
});

describe("payloads", () => {
  it("creates with a numeric pillar, a trimmed title and no published time", () => {
    const body = createPayload({ ...EMPTY_VALUES, title: " A ", content_pillar: "3", content_type: "Post" });
    expect(body.title).toBe("A");
    expect(body.content_pillar).toBe(3);
    expect(body.publish_at).toBe(null);
    expect("published_at" in body).toBe(false);
  });

  it("patches nothing when nothing changed", () => {
    const initial = toFormValues(content);
    expect(patchPayload(initial, { ...initial })).toEqual({});
  });

  it("patches only changed fields and can clear the planned time", () => {
    const initial = toFormValues(content);
    expect(patchPayload(initial, { ...initial, caption: "c", publish_at: "" })).toEqual({
      caption: "c",
      publish_at: null,
    });
  });
});

describe("isWebUrl", () => {
  it("accepts only http and https", () => {
    expect(isWebUrl("https://example.com/a")).toBe(true);
    expect(isWebUrl("http://example.com")).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("ftp://example.com")).toBe(false);
    expect(isWebUrl("example.com")).toBe(false);
  });
});
