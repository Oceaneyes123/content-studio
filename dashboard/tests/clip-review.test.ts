import { describe, expect, it } from "vitest";
import { reviewInput, reviewKey } from "../src/domain/clip-review";

const copy = {
  title: "Clip name", suggestedTitle: "Post name", suggestedCaption: "Caption",
  suggestedHashtags: "#example", disclosureText: "#ad", hookBannerText: "Hook",
};
const segments = [{ inMs: 1000, outMs: 4500 }];
const overrides = { 1: "a word", 2: "" };
const key = (draft = copy) => reviewKey(reviewInput(draft, segments, overrides));

describe("canonical clip review", () => {
  it.each(Object.keys(copy) as (keyof typeof copy)[])("binds approval to %s", field => {
    expect(key({ ...copy, [field]: "Different" })).not.toBe(key());
  });

  it("uses the clip title as the fallback and restores the same key after reverting", () => {
    expect(reviewInput({ ...copy, suggestedTitle: " " }, segments, overrides).title).toBe(copy.title);
    const changed = { ...copy, title: "Different", suggestedTitle: "" };
    expect(key(changed)).not.toBe(key());
    expect(key({ ...changed, title: copy.title, suggestedTitle: copy.suggestedTitle })).toBe(key());
  });

  it("normalizes whitespace and override order while preserving deletion and timing", () => {
    expect(reviewKey(reviewInput({ ...copy, suggestedTitle: "  Post  name\n" }, segments, { 2: " ", 1: "a   word" }))).toBe(key());
    expect(reviewKey(reviewInput(copy, segments, { 1: "a word" }))).not.toBe(key());
    expect(reviewKey(reviewInput(copy, [{ inMs: 2000, outMs: 4500 }], overrides))).not.toBe(key());
  });
});
