import { parseSegments } from "./clipping";
import type { ContextInput } from "./clip-context";

type ReviewCopy = {
  title: string;
  suggestedTitle: string;
  suggestedCaption: string;
  suggestedHashtags: string;
  disclosureText: string;
  hookBannerText: string;
};

export function reviewSegments(value: unknown, startMs: number, endMs: number) {
  const segments = parseSegments(value, startMs, endMs);
  return segments.length > 1 ? segments : [{ inMs: startMs, outMs: endMs }];
}

export function reviewInput(copy: ReviewCopy, segments: ContextInput["segments"], overrides: ContextInput["overrides"]): ContextInput {
  return {
    segments,
    clipTitle: copy.title,
    title: copy.suggestedTitle.trim() || copy.title,
    hook: copy.hookBannerText,
    caption: copy.suggestedCaption,
    hashtags: copy.suggestedHashtags,
    disclosure: copy.disclosureText,
    overrides,
  };
}

const normalize = (value: string) => value.trim().replace(/\s+/gu, " ");

export function canonicalReview(input: ContextInput): ContextInput {
  return {
    segments: input.segments.map(({ inMs, outMs }) => ({ inMs, outMs })),
    clipTitle: normalize(input.clipTitle),
    title: normalize(input.title),
    hook: normalize(input.hook),
    caption: normalize(input.caption),
    hashtags: normalize(input.hashtags),
    disclosure: normalize(input.disclosure),
    overrides: Object.fromEntries(Object.entries(input.overrides)
      .sort(([a], [b]) => a.localeCompare(b, "en"))
      .map(([key, value]) => [key, normalize(value)])),
  };
}

export function reviewKey(input: ContextInput) {
  return JSON.stringify(canonicalReview(input));
}
