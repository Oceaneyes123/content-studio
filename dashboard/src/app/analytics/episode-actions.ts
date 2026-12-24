"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/server/actions";
import { messages, noticeFor } from "@/server/analytics/google";
import { episodeAnalytics, requireConfig } from "@/server/analytics/runtime";

export async function linkEpisode(productionId: string, _previous: FormState, form: FormData): Promise<FormState> {
  try {
    await episodeAnalytics.link(requireConfig(), productionId, {
      videoId: form.get("videoId"), story: form.get("story"), sequence: form.get("sequence"),
    });
    revalidatePath("/productions/" + productionId);
    revalidatePath("/analytics", "layout");
    return { success: "YouTube episode linked." };
  } catch (error) { return { error: messages[noticeFor(error)] }; }
}

export async function unlinkEpisode(productionId: string): Promise<FormState> {
  try {
    await episodeAnalytics.unlink(productionId);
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
