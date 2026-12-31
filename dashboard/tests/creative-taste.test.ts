import { describe, expect, it } from "vitest";
import { creativeBrief, feedbackPacketSchema, tasteSchema } from "../src/domain/creative-taste";

const active = {
  ...tasteSchema.parse({
    category: "Camera", decision: "REJECTED", title: "Locked camera",
    reason: "The shot feels static", guidance: "Keep subtle, continuous movement",
    beforeReference: "previews/locked.png", afterReference: "previews/handheld.png",
  }), archivedAt: null,
};
describe("Creative taste", () => {
  it("requires human-review rationale and actionable guidance", () => {
    expect(tasteSchema.safeParse({ ...active, reason: "  " }).success).toBe(false);
    expect(tasteSchema.safeParse({ ...active, guidance: "" }).success).toBe(false);
    expect(tasteSchema.safeParse({ ...active, decision: "UNKNOWN" }).success).toBe(false);
    expect(tasteSchema.safeParse({ ...active, category: "Unknown" }).success).toBe(false);
  });
  it("exports actual rejection, examples and guidance without implying approval", () => {
    const brief = creativeBrief("Unwritten Stories", [active]);
    expect(brief).toContain('"decision": "REJECTED"');
    expect(brief).toContain("Keep subtle, continuous movement");
    expect(brief).toContain("previews/locked.png");
    expect(brief).toContain("previews/handheld.png");
    expect(brief).toContain("Never infer approval");
  });
  it("excludes archived and nonmatching categories", () => {
    const approved = { ...active, category: "Lighting" as const, decision: "APPROVED" as const, title: "Warm key light" };
    const archived = { ...active, title: "Outdated instruction", archivedAt: new Date() };
    const brief = creativeBrief("Unwritten Stories", [active, approved, archived], "Camera");
    expect(brief).toContain("Locked camera");
    expect(brief).not.toContain("Warm key light");
    expect(brief).not.toContain("Outdated instruction");
    expect(creativeBrief("Unwritten Stories", [archived])).toContain("No active decisions");
  });
});

describe("Feedback packet", () => {
  const packet = { version: 1, channelId: "unwritten-stories", sourceTool: "test-assistant", sourceSession: "s1", sourceEvent: "e1", ownerExcerpt: "This camera is too still.", feedback: tasteSchema.parse(active) };
  it("requires exact explicit source and owner excerpt", () => {
    expect(feedbackPacketSchema.safeParse(packet).success).toBe(true);
    expect(feedbackPacketSchema.safeParse({ ...packet, ownerExcerpt: " " }).success).toBe(false);
    expect(feedbackPacketSchema.safeParse({ ...packet, sourceEvent: "" }).success).toBe(false);
    expect(feedbackPacketSchema.safeParse({ ...packet, version: 2 }).success).toBe(false);
  });
  it("rejects extra untrusted payload fields", () => {
    expect(feedbackPacketSchema.safeParse({ ...packet, channelId: "", sourceTool: "test" }).success).toBe(false);
    expect(feedbackPacketSchema.safeParse({ ...packet, extra: "unrelated" }).success).toBe(false);
  });
});
