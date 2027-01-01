"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "./db";
import { Prisma } from "../generated/prisma/client";
import { activity, changeStage, CommandError, createProduction, verifyEngine } from "./commands";
import { briefSchema, channelSchema, engineSchema, ideaSchema, productionSchema, researchStatus, settingsSchema, sourceSchema, stageState } from "./validation";
import { humanize } from "../domain/format";
import { tasteSchema } from "../domain/creative-taste";
import { archiveFeedback, captureFeedback, saveFeedback } from "./creative-feedback";

export type FormState = { error?: string; success?: string };
type Operation = (tx: Prisma.TransactionClient) => Promise<string | void>;

function parse<T extends z.ZodType>(schema: T, form: FormData, extra = {}) {
  const result = schema.safeParse({ ...Object.fromEntries(form), ...extra });
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new CommandError(`${issue.path.join(" ").replace(/([a-z])([A-Z])/g, "$1 $2") || "Form"}: ${issue.message}`);
  }
  return result.data;
}

async function submit(operation: Operation, success = "Saved."): Promise<FormState> {
  let destination: string | void;
  try {
    destination = await db.$transaction(operation);
  } catch (error) {
    if (error instanceof CommandError) return { error: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { error: "A record with these details already exists." };
      if (error.code === "P2003") return { error: "A related record changed or is still in use. Refresh and check the linked records." };
      if (error.code === "P2025") return { error: "This record no longer exists. Refresh the page." };
    }
    console.error(JSON.stringify({ event: "mutation_failed", type: error instanceof Error ? error.name : "Unknown" }));
    return { error: "Could not save. Check that the studio database is available, then try again." };
  }
  revalidatePath("/", "layout");
  if (destination) redirect(destination);
  return { success };
}

const ideaKey = (title: string) => title.normalize("NFKC").toLowerCase().replace(/\s+/g, " ");

export async function saveIdea(id: string | null, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const values = parse(ideaSchema, form);
    const data = { ...values, channelId: values.channelId || null, formatId: values.formatId || null };
    if (!form.has("allowDuplicate")) {
      const existing = await tx.idea.findMany({ where: { id: { not: id ?? "" } }, select: { title: true } });
      if (existing.some(({ title }) => ideaKey(title) === ideaKey(data.title))) {
        throw new CommandError("An idea already has this title. Check the inbox or select Allow duplicate title.");
      }
    }
    const idea = id ? await tx.idea.update({ where: { id }, data }) : await tx.idea.create({ data });
    await activity(tx, "idea", idea.id, `${id ? "Updated" : "Captured"} “${idea.title}”`);
    return id ? undefined : "/ideas";
  });
}

export async function bulkIdeas(_previous: FormState, form: FormData) {
  let added = 0;
  let skipped = 0;
  const result = await submit(async (tx) => {
    const input = String(form.get("titles") ?? "");
    const titles = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!titles.length || titles.length > 100 || titles.some((title) => title.length > 160)) {
      throw new CommandError("Enter 1–100 titles, one per line, with up to 160 characters each.");
    }
    const existing = await tx.idea.findMany({ select: { title: true } });
    const known = new Set(existing.map(({ title }) => ideaKey(title)));
    for (const title of titles) {
      const key = ideaKey(title);
      if (known.has(key)) { skipped++; continue; }
      const idea = await tx.idea.create({ data: { title } });
      await activity(tx, "idea", idea.id, `Captured “${title}”`);
      known.add(key);
      added++;
    }
  });
  return result.error ? result : { success: `Captured ${added} ideas. Skipped ${skipped} duplicate titles.` };
}

export async function archiveIdea(id: string, archive: boolean) {
  return submit(async (tx) => {
    const idea = await tx.idea.update({ where: { id }, data: { archivedAt: archive ? new Date() : null } });
    await activity(tx, "idea", id, `${archive ? "Archived" : "Restored"} “${idea.title}”`);
    return archive ? "/ideas" : "/ideas?scope=archived";
  });
}

export async function moveIdea(id: string, from: string, to: string) {
  const values = z.object({ id: z.string().min(1).max(100), from: researchStatus, to: researchStatus }).safeParse({ id, from, to });
  if (!values.success) return { error: "Choose a valid research status." };
  return submit(async (tx) => {
    const result = await tx.idea.updateMany({
      where: { id, researchStatus: values.data.from, archivedAt: null }, data: { researchStatus: values.data.to },
    });
    if (!result.count) throw new CommandError("This idea changed. Refresh the inbox and try again.");
    const idea = await tx.idea.findUniqueOrThrow({ where: { id }, select: { title: true } });
    await activity(tx, "idea", id, `Set research status to ${humanize(to).toLowerCase()} for “${idea.title}”`);
  });
}

export async function saveChannel(id: string | null, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const { platforms, formatIds, engineIds, workflow, defaultEngineId, ...fields } = parse(channelSchema, form, {
      platforms: form.getAll("platforms"), formatIds: form.getAll("formatIds"), engineIds: form.getAll("engineIds"),
      workflow: String(form.get("workflow") ?? "").split(/[\s,]+/).filter(Boolean),
    });
    if (defaultEngineId && !engineIds.includes(defaultEngineId)) throw new CommandError("The default engine must also be a compatible engine.");
    if (id && await tx.production.count({ where: { channelId: id, platform: { notIn: platforms } } })) {
      throw new CommandError("Keep platforms already assigned to productions.");
    }

    const channel = id
      ? await tx.channel.update({ where: { id }, data: fields })
      : await tx.channel.create({ data: fields });
    const workflowId = `channel-${channel.id}`;
    const stages = workflow.map((key, position) => ({ key, position }));
    await tx.workflow.upsert({
      where: { id: workflowId }, create: { id: workflowId, name: channel.name, stages: { create: stages } },
      update: { name: channel.name, stages: { deleteMany: {}, create: stages } },
    });
    await tx.platformAccount.deleteMany({ where: { channelId: channel.id } });
    await tx.channel.update({
      where: { id: channel.id },
      data: {
        workflowId, defaultEngineId: defaultEngineId || null,
        accounts: { create: platforms.map((platform) => ({ platform })) },
        defaultFormats: { set: formatIds.map((id) => ({ id })) },
        engines: { set: engineIds.map((id) => ({ id })) },
      },
    });
    await activity(tx, "channel", channel.id, `${id ? "Updated" : "Added"} ${channel.name}`);
    return id ? undefined : `/channels/${channel.id}`;
  });
}

export async function saveEngine(id: string | null, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const data = parse(engineSchema, form);
    const engine = id ? await tx.animationEngine.update({ where: { id }, data }) : await tx.animationEngine.create({ data });
    await activity(tx, "engine", engine.id, `${id ? "Updated" : "Registered"} ${engine.name}`);
    return id ? undefined : `/engines/${engine.id}`;
  });
}

export async function saveProduction(id: string | null, ideaId: string | null, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const input = parse(productionSchema, form);
    if (!id) {
      const production = await createProduction(tx, input, ideaId || undefined);
      return `/productions/${production.id}`;
    }
    const current = await tx.production.findUniqueOrThrow({ where: { id } });
    if (current.channelId !== input.channelId || current.platform !== input.platform) {
      if (await tx.youTubeProductionLink.findUnique({ where: { productionId: id } })) {
        throw new CommandError("Unlink the YouTube video in Publishing before changing this channel or platform.");
      }
      await tx.productionEpisode.deleteMany({ where: { productionId: id } });
    }
    const account = await tx.platformAccount.findUnique({ where: { channelId_platform: { channelId: input.channelId, platform: input.platform } } });
    if (!account) throw new CommandError("Choose a platform configured for this channel.");
    const engineId = input.engineId || null;
    await verifyEngine(tx, engineId, input.channelId, current.channelId === input.channelId ? current.engineId : null);
    await tx.production.update({
      where: { id },
      data: { ...input, engineId, publishAt: input.publishAt ? new Date(input.publishAt) : null },
    });
    await activity(tx, "production", id, `Updated “${input.title}”`);
  });
}

export async function saveBrief(id: string, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const { formatId, ...data } = parse(briefSchema, form);
    const production = await tx.production.update({
      where: { id }, data: { formatId, brief: { upsert: { create: data, update: data } } },
    });
    await activity(tx, "production", id, `Updated brief for “${production.title}”`);
  });
}

export async function saveResearchNotes(id: string, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const { researchNotes } = parse(z.object({ researchNotes: z.string().max(12000) }), form);
    const production = await tx.production.update({
      where: { id }, data: { brief: { upsert: { create: { researchNotes }, update: { researchNotes } } } },
    });
    await activity(tx, "production", id, `Updated research notes for “${production.title}”`);
  });
}

export async function saveSource(id: string, sourceId: string | null, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const data = parse(sourceSchema, form);
    if (sourceId) await tx.researchSource.update({ where: { id: sourceId, productionId: id }, data });
    else await tx.researchSource.create({ data: { ...data, productionId: id } });
    await tx.production.update({ where: { id }, data: { updatedAt: new Date() } });
    await activity(tx, "production", id, `${sourceId ? "Updated" : "Added"} research source “${data.title}”`);
    if (!sourceId) return `/productions/${id}?tab=research`;
  });
}

export async function removeSource(id: string, sourceId: string) {
  return submit(async (tx) => {
    const source = await tx.researchSource.delete({ where: { id: sourceId, productionId: id } });
    await tx.production.update({ where: { id }, data: { updatedAt: new Date() } });
    await activity(tx, "production", id, `Removed research source “${source.title}”`);
    return `/productions/${id}?tab=research`;
  });
}

export async function setStage(id: string, stageId: string, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const { state } = parse(z.object({ state: stageState }), form);
    await changeStage(tx, id, stageId, state);
  });
}

export async function removeRecord(entity: "channel" | "engine" | "production", id: string) {
  return submit(async (tx) => {
    if (entity === "channel") {
      if (await tx.analyticsConnection.findUnique({ where: { channelId: id }, select: { channelId: true } })) {
        throw new CommandError("Disconnect YouTube in Analytics before removing this channel.");
      }
      const channel = await tx.channel.delete({ where: { id } });
      await tx.workflow.deleteMany({ where: { id: `channel-${id}` } });
      await activity(tx, entity, id, `Removed ${channel.name}`);
      return "/channels";
    }
    if (entity === "engine") {
      const engine = await tx.animationEngine.delete({ where: { id } });
      await activity(tx, entity, id, `Removed ${engine.name}`);
      return "/engines";
    }
    const production = await tx.production.delete({ where: { id } });
    await activity(tx, entity, id, `Removed “${production.title}”`);
    return "/productions";
  });
}

export async function saveSettings(_previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const data = parse(settingsSchema, form);
    await tx.settings.upsert({ where: { id: "workspace" }, create: { id: "workspace", ...data }, update: data });
    await activity(tx, "settings", "workspace", "Updated workspace settings");
  });
}

export async function savePublishDate(id: string, _previous: FormState, form: FormData) {
  return submit(async (tx) => {
    const { publishAt } = parse(z.object({ publishAt: z.union([z.literal(""), z.iso.date()]) }), form);
    const production = await tx.production.update({ where: { id }, data: { publishAt: publishAt ? new Date(publishAt) : null } });
    await activity(tx, "production", id, `Updated the target publication date for “${production.title}”`);
  });
}

// Creative feedback is document-backed; do not open a Prisma transaction for its writes.
async function submitFeedback(channelId: string, operation: () => Promise<string | void>): Promise<FormState> {
  try {
    if (!await db.channel.findUnique({ where: { id: channelId }, select: { id: true } })) return { error: "Unknown channel." };
    const success = await operation();
    revalidatePath(`/channels/${channelId}/taste`);
    return { success: success || "Saved to the feedback document." };
  } catch (error) {
    if (error instanceof CommandError) return { error: error.message };
    return { error: "Could not save the feedback document. Check its path, permissions and format." };
  }
}
export async function saveCreativeFeedback(channelId: string, id: string | null, expected: string | undefined, _previous: FormState, form: FormData) {
  return submitFeedback(channelId, async () => { await saveFeedback(channelId, id, parse(tasteSchema, form), expected); });
}
export async function archiveCreativeFeedback(channelId: string, id: string, archive: boolean, expected: string) {
  return submitFeedback(channelId, async () => { await archiveFeedback(channelId, id, archive, expected); });
}
export async function importCreativeFeedback(channelId: string, _previous: FormState, form: FormData) {
  const raw = String(form.get("packet") ?? "");
  if (!raw || raw.length > 32_000) return { error: "Paste one feedback packet (up to 32 KB)." };
  let packet: unknown;
  try { packet = JSON.parse(raw); } catch { return { error: "Invalid JSON feedback packet." }; }
  return submitFeedback(channelId, async () => {
    const receipt = await captureFeedback(packet, channelId);
    return `${receipt.status === "recorded" ? "Saved" : "Already recorded"}: ${receipt.feedbackId}${receipt.archived ? " (archived)" : ""}. Refresh to see the latest brief.`;
  });
}
