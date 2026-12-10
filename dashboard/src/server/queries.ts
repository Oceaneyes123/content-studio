import { Prisma } from "../generated/prisma/client";
import { db } from "./db";
import { attentionStates, currentStage, pipelineGroup } from "../domain/workflow";
import { workspaceDay } from "../domain/format";

export type Params = Record<string, string | string[] | undefined>;
export const param = (query: Params, key: string) => typeof query[key] === "string" ? query[key] : "";
export const selections = <T extends { id: string; name: string }>(rows: T[]) => rows.map(({ id, name }) => [id, name] as const);
export const matches = (query: string, ...values: (string | null | undefined)[]) => {
  const token = query.trim().toLowerCase();
  return !token || values.some((value) => value?.toLowerCase().includes(token));
};

const productionCardInclude = {
  channel: true, format: true, stages: { orderBy: { position: "asc" as const } },
};
export type ProductionCard = Prisma.ProductionGetPayload<{ include: typeof productionCardInclude }>;

export function productionCards() {
  return db.production.findMany({ orderBy: { updatedAt: "desc" }, include: productionCardInclude });
}

export function needsAttention(row: ProductionCard) {
  const stage = currentStage(row.stages);
  return !row.publishedAt && (Boolean(row.blockers) || Boolean(stage && attentionStates.includes(stage.state)));
}

export function filterProductions(rows: ProductionCard[], query: Params, timeZone = "Asia/Manila") {
  const channel = param(query, "channel");
  const platform = param(query, "platform");
  const format = param(query, "format");
  const priority = param(query, "priority");
  const state = param(query, "state");
  const group = param(query, "stage");
  const text = param(query, "q");
  const month = param(query, "month");
  const active = param(query, "active");
  const now = new Date();
  const currentMonth = month === "current" ? workspaceDay(now, timeZone).slice(0, 7) : "";
  return rows.filter((row) =>
    (!channel || row.channelId === channel) &&
    (!platform || row.platform === platform) &&
    (!format || row.formatId === format) &&
    (!priority || row.priority === priority) &&
    (!state || currentStage(row.stages)?.state === state) &&
    (!group || pipelineGroup(row.stages) === group) &&
    (!active || !row.publishedAt) &&
    (!currentMonth || Boolean(row.publishedAt && row.publishedAt <= now && workspaceDay(row.publishedAt, timeZone).startsWith(currentMonth))) &&
    (param(query, "attention") !== "yes" || needsAttention(row)) &&
    matches(text, row.title, row.channel.name, row.nextAction, row.blockers));
}

export function listOptions() {
  return Promise.all([
    db.channel.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.contentFormat.findMany({ orderBy: { name: "asc" } }),
  ]);
}

export function productionFormOptions() {
  return Promise.all([
    db.channel.findMany({
      include: {
        accounts: { orderBy: { platform: "asc" } },
        defaultFormats: { orderBy: { name: "asc" } },
        engines: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      },
      orderBy: { name: "asc" },
    }),
    db.contentFormat.findMany({ orderBy: { name: "asc" } }),
  ]);
}
