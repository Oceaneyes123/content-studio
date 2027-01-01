import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { archiveFeedback, captureFeedback, feedbackVersion, feedbackDocumentPath, readCreativeFeedback, saveFeedback } from "../src/server/creative-feedback";

const packet = {
  version: 1, channelId: "unwritten-stories", sourceTool: "test assistant", sourceSession: "session-1", sourceEvent: "event-1",
  ownerExcerpt: "Prefer softer shadows.",
  feedback: { category: "Lighting", decision: "APPROVED", title: "Soft shadows", reason: "Readability", guidance: "Use softer shadows" },
};

describe("Markdown feedback documents", () => {
  let directory: string;
  const previous = process.env.CONTENT_STUDIO_FEEDBACK_DIR;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "taste-doc-"));
    process.env.CONTENT_STUDIO_FEEDBACK_DIR = directory;
  });
  afterEach(async () => {
    if (previous === undefined) delete process.env.CONTENT_STUDIO_FEEDBACK_DIR;
    else process.env.CONTENT_STUDIO_FEEDBACK_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  });
  it("writes a single private per-channel document, deduplicates and isolates", async () => {
    const first = await captureFeedback(packet, packet.channelId);
    const duplicate = await captureFeedback(packet, packet.channelId);
    expect(first.status).toBe("recorded");
    expect(duplicate.status).toBe("already_recorded");
    expect(duplicate.feedbackId).toBe(first.feedbackId);
    expect(await readFile(first.document, "utf8")).toContain("# Creative feedback: unwritten-stories");
    expect(await readFile(first.document, "utf8")).toContain("Prefer softer shadows.");
    expect(await readCreativeFeedback(packet.channelId)).toHaveLength(1);
    expect(await readCreativeFeedback("bakit-nga-ba")).toEqual([]);
    await expect(captureFeedback(packet, "bakit-nga-ba")).rejects.toThrow("different channel");
    expect(() => feedbackDocumentPath("../outside")).toThrow("valid channel");
  });
  it("preserves edited and archived cards on retry; rejects conflicting payloads", async () => {
    const first = await captureFeedback(packet, packet.channelId);
    const [card] = await readCreativeFeedback(packet.channelId);
    await saveFeedback(packet.channelId, first.feedbackId, { ...card, guidance: "Use medium shadows" }, feedbackVersion(card));
    const [edited] = await readCreativeFeedback(packet.channelId);
    await archiveFeedback(packet.channelId, first.feedbackId, true, feedbackVersion(edited));
    const duplicate = await captureFeedback(packet, packet.channelId);
    expect(duplicate.archived).toBe(true);
    expect((await readCreativeFeedback(packet.channelId))[0].guidance).toBe("Use medium shadows");
    await expect(captureFeedback({ ...packet, ownerExcerpt: "No shadows." }, packet.channelId)).rejects.toThrow("different content");
  });
  it("rejects conflicting updates, archives and restores under the document lock", async () => {
    await captureFeedback(packet, packet.channelId);
    const [initial] = await readCreativeFeedback(packet.channelId);
    const initialVersion = feedbackVersion(initial);
    await saveFeedback(packet.channelId, initial.id, { ...initial, reason: "Changed reason" }, initialVersion);
    await expect(saveFeedback(packet.channelId, initial.id, { ...initial, guidance: "Stale edit" }, initialVersion)).rejects.toThrow("changed in another editor");
    await expect(archiveFeedback(packet.channelId, initial.id, true, initialVersion)).rejects.toThrow("changed in another editor");
    const [edited] = await readCreativeFeedback(packet.channelId);
    expect(edited).toMatchObject({ reason: "Changed reason", guidance: initial.guidance });
    await archiveFeedback(packet.channelId, initial.id, true, feedbackVersion(edited));
    const [archived] = await readCreativeFeedback(packet.channelId);
    await archiveFeedback(packet.channelId, initial.id, false, feedbackVersion(archived));
    const [restored] = await readCreativeFeedback(packet.channelId);
    await archiveFeedback(packet.channelId, initial.id, true, feedbackVersion(restored));
    await expect(archiveFeedback(packet.channelId, initial.id, false, feedbackVersion(archived))).rejects.toThrow("changed in another editor");
  });
  it("rejects a camera rule on non-Camera imports and manual saves", async () => {
    const feedback = { ...packet.feedback, category: "Lighting" as const, decision: "APPROVED" as const,
      beforeReference: "", afterReference: "", regressionCheck: "CONTINUOUS_CAMERA" as const };
    await expect(captureFeedback({ ...packet, feedback }, packet.channelId)).rejects.toThrow("only for Camera");
    await expect(saveFeedback(packet.channelId, null, feedback)).rejects.toThrow("only for Camera");
    expect(await readCreativeFeedback(packet.channelId)).toEqual([]);
  });
  it("serializes concurrent writers without losing decisions", async () => {
    await Promise.all(Array.from({ length: 4 }, (_, i) => captureFeedback({ ...packet, sourceEvent: "event-" + i }, packet.channelId)));
    expect(await readCreativeFeedback(packet.channelId)).toHaveLength(4);
  });
  it("refuses corrupted documents, leaving their contents intact", async () => {
    const path = feedbackDocumentPath(packet.channelId);
    await writeFile(path, "# damaged feedback\n");
    await expect(captureFeedback(packet, packet.channelId)).rejects.toThrow("format is invalid");
    expect(await readFile(path, "utf8")).toBe("# damaged feedback\n");
  });
});
