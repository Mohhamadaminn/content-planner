import { describe, expect, it } from "vitest";
import { firstName, formatNumber, initials } from "./format";

describe("format", () => {
  it("uses Persian digits", () => {
    expect(formatNumber(12)).toBe("۱۲");
    expect(formatNumber(0)).toBe("۰");
  });

  it("takes the first word of the full name", () => {
    expect(firstName("سارا محمدی")).toBe("سارا");
    expect(firstName("  Sara  ")).toBe("Sara");
    expect(firstName("")).toBe("");
  });

  it("builds initials from at most two words", () => {
    expect(initials("سارا محمدی")).toBe("س\u200cم");
    expect(initials("Ali Reza Karimi")).toBe("A\u200cR");
    expect(initials("Sara")).toBe("S");
    expect(initials("")).toBe("");
  });
});
