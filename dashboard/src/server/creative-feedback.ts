import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rmdir, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { creativeFeedbackSchema, feedbackChannelId, feedbackPacketSchema, tasteSchema, type CreativeFeedback } from "../domain/creative-taste";
import { CommandError } from "./commands";

const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code;
const cardsSchema = z.array(creativeFeedbackSchema);
export function feedbackDirectory() {
  const custom = process.env.CONTENT_STUDIO_FEEDBACK_DIR;
  if (custom && !isAbsolute(custom)) throw new CommandError("CONTENT_STUDIO_FEEDBACK_DIR must be an absolute path.");
  return custom || resolve(process.cwd(), "../creative-feedback");
}
export function feedbackDocumentPath(channelId: string) {
  const parsed = feedbackChannelId.safeParse(channelId);
  if (!parsed.success || parsed.data !== channelId) throw new CommandError("Use an exact, valid channel ID.");
  return join(feedbackDirectory(), channelId + ".md");
}
const heading = (channelId: string) => `# Creative feedback: ${channelId}\n\nExplicit owner decisions. The JSON block below is the source of truth; use the taste command for safe updates.\n\n`;
export function serializeFeedback(channelId: string, cards: CreativeFeedback[]) {
  return heading(channelId) + "```json\n" + JSON.stringify(cards, null, 2) + "\n```\n";
}
export function parseFeedback(channelId: string, document: string) {
  const normalized = document.replace(/\r\n/g, "\n");
  const prefix = heading(channelId) + "```json\n";
  if (!normalized.startsWith(prefix) || !normalized.endsWith("\n```\n")) throw new CommandError("Feedback document format is invalid. Repair or restore the document before writing.");
  let parsed: unknown;
  try { parsed = JSON.parse(normalized.slice(prefix.length, -5)); } catch { throw new CommandError("Feedback document JSON is invalid. No changes were made."); }
  const cards = cardsSchema.safeParse(parsed);
  if (!cards.success || cards.data.some(card => card.channelId !== channelId) || new Set(cards.data.map(card => card.id)).size !== cards.data.length) {
    throw new CommandError("Feedback document contains invalid, duplicate or cross-channel records. No changes were made.");
  }
  return cards.data;
}
export async function readCreativeFeedback(channelId: string) {
  const path = feedbackDocumentPath(channelId);
  let raw: string;
  try { raw = await readFile(path, "utf8"); } catch (error) {
    if (code(error) === "ENOENT") return [];
    throw error;
  }
  return parseFeedback(channelId, raw).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
}
/** Serialize writers across CLI/dashboard processes, write an atomic replacement.
 * A stale lock is deliberately not broken automatically.
 */
async function mutate<T>(channelId: string, operation: (cards: CreativeFeedback[]) => { result: T; changed: boolean }) {
  const path = feedbackDocumentPath(channelId);
  await mkdir(feedbackDirectory(), { recursive: true, mode: 0o700 });
  const lock = path + ".lock";
  for (let attempt = 0; ; attempt++) {
    try { await mkdir(lock, { mode: 0o700 }); break; } catch (error) {
      if (code(error) !== "EEXIST") throw error;
      if (attempt >= 19) throw new CommandError("Feedback document is busy. Retry later; if the lock remains, verify no writer is running before removing it.");
      await delay(100);
    }
  }
  const temporary = path + "." + randomUUID() + ".tmp";
  try {
    const cards = await readCreativeFeedback(channelId);
    const { result, changed } = operation(cards);
    if (changed) {
      await writeFile(temporary, serializeFeedback(channelId, cards), { flag: "wx", mode: 0o600, flush: true });
      await rename(temporary, path);
    }
    return result;
  } finally {
    try { await unlink(temporary); } catch (error) { if (code(error) !== "ENOENT") throw error; }
    await rmdir(lock);
  }
}
const nextUpdate = (card: CreativeFeedback) => new Date(Math.max(Date.now(), Date.parse(card.updatedAt) + 1)).toISOString();

export const feedbackVersion = (card: CreativeFeedback) => digest(card);

function requireFeedbackVersion(card: CreativeFeedback | undefined, expected: string | undefined): asserts card is CreativeFeedback {
  if (!card || feedbackVersion(card) !== expected) {
    throw new CommandError("This decision changed in another editor. Your draft is still here. Copy your edits, then reload and reconcile with the latest decision.");
  }
}

export async function saveFeedback(channelId: string, id: string | null, values: z.infer<typeof tasteSchema>, expected?: string) {
  const feedback = tasteSchema.parse(values);
  return mutate(channelId, cards => {
    const now = new Date().toISOString();
    if (id) {
      const card = cards.find(c => c.id === id && !c.archivedAt);
      requireFeedbackVersion(card, expected);
      Object.assign(card, feedback, { regressionCheck: feedback.regressionCheck ?? "", updatedAt: nextUpdate(card) });
    } else {
      cards.push(creativeFeedbackSchema.parse({ id: randomUUID(), channelId, ...feedback, createdAt: now, updatedAt: now, archivedAt: null }));
    }
    return { result: undefined, changed: true };
  });
}
export async function archiveFeedback(channelId: string, id: string, archive: boolean, expected: string) {
  return mutate(channelId, cards => {
    const card = cards.find(c => c.id === id && !!c.archivedAt !== archive);
    requireFeedbackVersion(card, expected);
    const now = nextUpdate(card);
    card.archivedAt = archive ? now : null;
    card.updatedAt = now;
    return { result: undefined, changed: true };
  });
}
/** Trusted local operator/session submits explicit owner feedback, idempotently. */
export async function captureFeedback(untrusted: unknown, expectedChannel: string) {
  const parsed = feedbackPacketSchema.safeParse(untrusted);
  if (!parsed.success) throw new CommandError("Invalid feedback packet. " + parsed.error.issues.map(i => i.path.join(".") + ": " + i.message).join("; "));
  const packet = parsed.data;
  if (packet.channelId !== expectedChannel) throw new CommandError("The packet belongs to a different channel.");
  const { channelId, sourceTool, sourceSession, sourceEvent, ownerExcerpt, feedback } = packet;
  const id = "capture-" + digest([channelId, sourceTool, sourceSession, sourceEvent]);
  const captureHash = digest(packet);
  return mutate(channelId, cards => {
    const existing = cards.find(card => card.id === id);
    if (existing && existing.captureHash !== captureHash) throw new CommandError("That source event already exists with different content. Review the existing card; do not overwrite it by retrying.");
    const now = new Date().toISOString();
    const card = existing || creativeFeedbackSchema.parse({ id, channelId, ...feedback, sourceTool, sourceSession, sourceEvent, ownerExcerpt, captureHash, createdAt: now, updatedAt: now, archivedAt: null });
    if (!existing) cards.push(card);
    return { result: { status: existing ? "already_recorded" : "recorded", feedbackId: id, channelId, archived: !!card.archivedAt, savedAt: card.createdAt, document: feedbackDocumentPath(channelId) }, changed: !existing };
  });
}
