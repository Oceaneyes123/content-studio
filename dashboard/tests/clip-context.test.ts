import { describe, expect, it } from "vitest";
import { buildClipContext, contextInputSchema, parseContextAssessment, type ContextInput } from "../src/domain/clip-context";
import { evaluateClipCompliance } from "../src/domain/clipping";

const words = (parts: string[]) => parts.map((word, index) => ({ word, index, startMs: index * 1000, endMs: (index + 1) * 1000 }));
const input = (start = 2000, end = 5000, extra: Partial<ContextInput> = {}): ContextInput => ({
  segments: [{ inMs: start, outMs: end }], clipTitle: "", title: "", hook: "", caption: "", hashtags: "", disclosure: "", overrides: {}, ...extra,
});
const report = (category: string, evidence: string, evidenceField = "included", section = 1) => JSON.stringify({
  verdict: "REVIEW", summary: "Check against source.", findings: [
    { section, category, evidenceField, evidence, explanation: "Possible missing context.", suggestion: "Listen to the original." },
  ],
});
describe("Clip context review", () => {
  it("preserves a preceding negation outside the cut", () => {
    const c = buildClipContext(words(["I", "never", "recommend", "that", "product", "to", "beginners"]), input());
    expect(c.sections[0]).toMatchObject({ before: "I never", included: "recommend that product", after: "to beginners" });
    expect(c.sections[0].localFlags).toHaveLength(1);
    expect(parseContextAssessment(report("QUALIFICATION", "I never", "before"), c).findings[0].evidence).toBe("I never");
  });
  it("finds a qualification after an apparently positive claim", () => {
    const c = buildClipContext(words(["In", "theory", "It", "works", "well", "but", "fails", "often"]), input());
    expect(c.sections[0].after).toBe("but fails often");
    expect(c.sections[0].localFlags[0]).toContain("qualification");
  });
  it("preserves uncertain sarcasm evidence without claiming tone", () => {
    const c = buildClipContext(words(["Sure", "right", "That", "sounds", "great", "I", "am", "joking"]), input());
    expect(parseContextAssessment(report("SARCASM", "I am joking", "after"), c).verdict).toBe("REVIEW");
  });
  it("retains question and incomplete answer in the surrounding text", () => {
    const c = buildClipContext(words(["Can", "everyone", "use", "it?", "Yes", "if", "trained"]), input(4000, 5000));
    expect(c.sections[0].before).toBe("Can everyone use it?");
    expect(c.sections[0].after).toBe("if trained");
    expect(parseContextAssessment(report("INCOMPLETE_ANSWER", "if trained", "after"), c).findings).toHaveLength(1);
  });
  it("allows evidence of a misleading hook while preserving original speech", () => {
    const c = buildClipContext(words(["Maybe", "two", "people", "benefited"]), input(0, 4000, { hook: "EVERYONE BENEFITS!" }));
    expect(parseContextAssessment(report("MISLEADING_COPY", "EVERYONE BENEFITS!", "hook"), c).verdict).toBe("REVIEW");
    expect(c.sections[0].included).toBe("Maybe two people benefited");
  });
  it("shows captions distinctly from actual speech", () => {
    const c = buildClipContext(words(["It's", "not", "guaranteed"]), input(0, 3000, { overrides: { 1: "" } }));
    expect(c.sections[0]).toMatchObject({ included: "It's not guaranteed", editedCaptions: "It's  guaranteed" });
    expect(c.sections[0].localFlags[0]).toContain("Caption overrides");
  });
  it("shows omitted context at every jump cut", () => {
    const c = buildClipContext(words(["a","b","c","d","e","f","g"]), input(0, 0, { segments: [{inMs:0,outMs:2000},{inMs:5000,outMs:7000}] }));
    expect(c.sections.map(s => s.included)).toEqual(["a b","f g"]);
    expect(c.sections[0].after).toContain("c d e");
    expect(c.sections[1].before).toContain("c d e");
  });
  it("warns on partial words and empty speech", () => {
    const w = words(["word","another"]);
    expect(buildClipContext(w,input(500,1500)).sections[0].boundaryWords).toEqual(["word","another"]);
    expect(buildClipContext(w,input(3000,4000)).sections[0].localFlags[0]).toContain("No transcribed speech");
  });
  it("rejects overlapping, reversed, and excessive cuts", () => {
    for (const segments of [[{inMs:5,outMs:4}],[{inMs:0,outMs:10},{inMs:9,outMs:20}],[{inMs:0,outMs:181000}]]) {
      expect(contextInputSchema.safeParse(input(0,0,{segments})).success).toBe(false);
    }
  });
  it("verifies complete words in the named field and allows short, substantive quotes", () => {
    const c = buildClipContext(words(["notable", "café", "not", "good"]), input(0, 2000));
    expect(() => parseContextAssessment(report("OTHER", "not"), c)).toThrow();
    expect(() => parseContextAssessment(report("OTHER", "caf"), c)).toThrow();
    expect(() => parseContextAssessment(report("OTHER", "café", "after"), c)).toThrow();
    expect(parseContextAssessment(report("OTHER", "not", "after"), c).findings[0].evidence).toBe("not");
  });
  it.each(["can't", "can’t", "canʼt"])("keeps contractions together in %s", (word) => {
    const context = buildClipContext(words([word, "stop", "'can'"]), input(0, 2000));
    expect(() => parseContextAssessment(report("OTHER", "can"), context)).toThrow();
    expect(() => parseContextAssessment(report("OTHER", "t"), context)).toThrow();
    expect(parseContextAssessment(report("OTHER", "can't stop"), context).findings[0].evidence).toBe("can't stop");
    expect(parseContextAssessment(report("OTHER", "can", "after"), context).findings[0].evidence).toBe("can");
  });
  it("keeps long overlapping words while selecting context by time", () => {
    const overlapping = [{ index: 4, word: "overlap", startMs: 5, endMs: 4500 }, ...words(["a", "b", "c", "d", "e"])];
    expect(buildClipContext(overlapping, input(3000, 4000)).sections[0]).toMatchObject({
      before: "a b c", included: "overlap d", after: "e", boundaryWords: ["overlap"],
    });
  });
  it("rejects invented/blank evidence, wrong cut and contradictory AI verdict", () => {
    const c = buildClipContext(words(["This","is","fine"]),input(0,3000));
    for (const raw of [report("OTHER","invented"),report("OTHER","  "),report("OTHER","fine","included",2),"not json",report("OTHER","fine").replace('"REVIEW"','"NO_OBVIOUS_ISSUE"')]) {
      expect(()=>parseContextAssessment(raw,c)).toThrow();
    }
    expect(parseContextAssessment(JSON.stringify({verdict:"NO_OBVIOUS_ISSUE", findings:[],summary:"Nothing obvious"}),c).verdict).toBe("NO_OBVIOUS_ISSUE");
    // AI result is not an approval and cannot pass the existing compliance gate.
    expect(evaluateClipCompliance({segments:input(0,6000).segments,suggestedCaption:"",suggestedHashtags:"",disclosureText:"",hookBannerText:"",humanMeaningVerified:false,campaign:null}).passed).toBe(false);
  });
});
