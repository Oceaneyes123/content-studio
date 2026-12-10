import type { Prisma } from "../generated/prisma/client";
import { checkTransition, downstreamInvalidations, stageKeys, stageLabel, states, type StageState } from "../domain/workflow";
import type { z } from "zod";
import type { productionSchema } from "./validation";

export class CommandError extends Error {}
type Tx = Prisma.TransactionClient;

export function activity(tx: Tx, entity: string, entityId: string, message: string) {
  return tx.activityLog.create({ data: { entity, entityId, message } });
}

export async function createProduction(tx: Tx, data: z.output<typeof productionSchema>, ideaId?: string) {
  const idea = ideaId ? await tx.idea.findUnique({ where: { id: ideaId }, include: { production: true } }) : null;
  if (ideaId && (!idea || idea.archivedAt || idea.production)) {
    throw new CommandError("Choose an active idea that has not already become a production.");
  }

  const channel = await tx.channel.findUnique({
    where: { id: data.channelId },
    include: { accounts: true, workflow: { include: { stages: { orderBy: { position: "asc" } } } } },
  });
  if (!channel || !channel.accounts.some((account) => account.platform === data.platform)) {
    throw new CommandError("Choose a platform configured for this channel.");
  }
  const engineId = data.engineId || null;
  await verifyEngine(tx, engineId, channel.id);

  const keys = channel.workflow?.stages.map((stage) => stage.key) ?? stageKeys;
  const production = await tx.production.create({
    data: {
      ...data, engineId, ideaId, publishAt: data.publishAt ? new Date(data.publishAt) : null,
      stages: { create: keys.map((key, position) => ({ key, position, state: key === "IDEA" ? "COMPLETED" : "NOT_STARTED" })) },
      brief: { create: {
        topic: idea?.description || data.title, references: idea?.sourceUrl, researchNotes: idea?.notes,
        audience: idea?.audience || channel.audience, durationSeconds: channel.durationSeconds, skills: channel.writingSkills,
      } },
    },
  });
  if (idea) await activity(tx, "idea", idea.id, `Converted “${idea.title}” into a production`);
  await activity(tx, "production", production.id, `Created “${production.title}”`);
  return production;
}

export async function verifyEngine(tx: Tx, engineId: string | null, channelId: string, currentEngineId?: string | null) {
  if (!engineId || engineId === currentEngineId) return;
  const engine = await tx.animationEngine.findFirst({ where: { id: engineId, channels: { some: { id: channelId } } } });
  if (!engine) throw new CommandError("Choose a compatible engine from the channel profile.");
}

export async function changeStage(tx: Tx, id: string, stageId: string, state: StageState) {
  const production = await tx.production.findUniqueOrThrow({ where: { id }, include: { stages: { orderBy: { position: "asc" } } } });
  const index = production.stages.findIndex((stage) => stage.id === stageId);
  const stage = production.stages[index];
  if (!stage) throw new CommandError("This stage does not belong to the production.");
  if (stage.state === state) return;
  const error = checkTransition(production.stages, index, state);
  if (error) throw new CommandError(error);

  const outdated = downstreamInvalidations(production.stages, index, state);
  await tx.stageRun.update({ where: { id: stage.id }, data: { state } });
  if (outdated.length) {
    await tx.stageRun.updateMany({ where: { id: { in: outdated.map((run) => run.id) } }, data: { state: "OUTDATED" } });
  }

  const publishedAt = stage.key === "PUBLISHED" && state === "COMPLETED"
    ? new Date()
    : stage.key === "PUBLISHED" || outdated.some((run) => run.key === "PUBLISHED") ? null : production.publishedAt;
  await tx.production.update({ where: { id }, data: { publishedAt } });
  const suffix = outdated.length ? ` (${outdated.length} downstream stages marked outdated)` : "";
  await activity(tx, "production", id, `${stageLabel(stage.key)} set to ${states[state].toLowerCase()} for “${production.title}”${suffix}`);
}
