"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/server/actions";
import { messages, noticeFor } from "@/server/analytics/google";
import { SceneReviewError } from "@/server/analytics/scene-review";
import { episodeAnalytics, requireConfig, sceneReview } from "@/server/analytics/runtime";

export async function linkEpisode(productionId: string, _previous: FormState, form: FormData): Promise<FormState> {
  try {
    await episodeAnalytics.link(requireConfig(), productionId, {
      videoId: form.get("videoId"), story: form.get("story"), sequence: form.get("sequence"),
    }, form.get("mapId") ? { expectedMapId: String(form.get("mapId")), confirmed: form.get("removeMap") === "on" } : undefined);
    revalidatePath("/productions/" + productionId);
    revalidatePath("/analytics", "layout");
    return { success: "YouTube episode linked." };
  } catch (error) { return { error: messages[noticeFor(error)] }; }
}

export async function unlinkEpisode(productionId: string, _previous: FormState, form: FormData): Promise<FormState> {
  try {
    await episodeAnalytics.unlink(productionId, form.get("mapId") ? { expectedMapId: String(form.get("mapId")), confirmed: form.get("removeMap") === "on" } : undefined);
    revalidatePath("/productions/" + productionId);
    revalidatePath("/analytics", "layout");
    return { success: "YouTube video unlinked." };
  } catch (error) { return { error: messages[noticeFor(error)] }; }
}

export async function loadEpisodeMetrics(videoId: string, includeStory: boolean): Promise<FormState> {
  try {
    await episodeAnalytics.loadPublication(requireConfig(), videoId, includeStory);
    revalidatePath("/analytics", "layout");
    revalidatePath("/productions", "layout");
    return { success: "Publication metrics checked." };
  } catch (error) { return { error: messages[noticeFor(error)] }; }
}

export async function loadEpisodeRetention(videoId: string): Promise<FormState> {
  try {
    await episodeAnalytics.loadRetention(requireConfig(), videoId);
    revalidatePath("/analytics", "layout");
    revalidatePath("/productions", "layout");
    return { success: "Retention checked." };
  } catch (error) { return { error: messages[noticeFor(error)] }; }
}

const sceneMessage = (error: unknown) => error instanceof SceneReviewError ? ({ invalid: "The manifest or note is invalid, does not match the linked public upload, or its source sample has changed.", unavailable: "The linked YouTube connection or video is unavailable. Reopen Publishing after checking the connection.", stale: "The scene map or upload changed. Reload this page before trying again.", confirmation: "Confirm the published cut and any removal of existing notes before continuing." })[error.code] : "Could not save the scene review. Check the file and try again.";
function refreshScene(productionId: string) { revalidatePath("/productions/" + productionId); revalidatePath("/analytics", "layout"); }
export async function confirmSceneMap(productionId: string, _previous: FormState, form: FormData): Promise<FormState> {
  try { const raw = form.get("manifest"); if (typeof raw !== "string" || raw.length > 1000000) throw new SceneReviewError("invalid"); let parsed: unknown; try { parsed = JSON.parse(raw); } catch { throw new SceneReviewError("invalid"); } await sceneReview.confirm(productionId, parsed, { confirmed: form.get("confirmed") === "on", expectedMapId: String(form.get("mapId") || "") || null, replaceConfirmed: form.get("replaceConfirmed") === "on" }); refreshScene(productionId); return { success: "Published cut confirmed." }; } catch (error) { return { error: sceneMessage(error) }; }
}
export async function removeSceneMap(productionId: string, mapId: string, _previous: FormState, form: FormData): Promise<FormState> { try { await sceneReview.remove(productionId, mapId, form.get("removeConfirmed") === "on"); refreshScene(productionId); return { success: "Scene map and notes removed." }; } catch (error) { return { error: sceneMessage(error) }; } }
export async function saveSceneNote(productionId: string, mapId: string, noteId: string | null, _previous: FormState, form: FormData): Promise<FormState> { try { await sceneReview.saveNote(productionId, mapId, { shotId: form.get("shotId"), elapsedRatio: Number(form.get("elapsedRatio")), sourceStart: form.get("sourceStart"), sourceEnd: form.get("sourceEnd"), body: form.get("body") }, noteId ?? undefined); refreshScene(productionId); return { success: "Editorial note saved locally." }; } catch (error) { return { error: sceneMessage(error) }; } }
export async function deleteSceneNote(productionId: string, mapId: string, noteId: string): Promise<FormState> { try { await sceneReview.deleteNote(productionId, mapId, noteId); refreshScene(productionId); return { success: "Editorial note deleted." }; } catch (error) { return { error: sceneMessage(error) }; } }
