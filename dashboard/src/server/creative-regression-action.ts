"use server";
import { cameraTraceSchema, evaluateCreativeRegression, type RegressionResult } from "../domain/creative-regression";
import { readCreativeFeedback } from "./creative-feedback";
import { db } from "./db";
export type RegressionState = { error?: string; result?: RegressionResult };
export async function runCreativeRegression(channelId: string, _previous: RegressionState, form: FormData): Promise<RegressionState> {
  const raw = String(form.get("trace") ?? "");
  if (!raw || raw.length > 850_000) return { error: "Paste a camera trace of up to 850 KB, or use the taste check command for larger traces." };
  try {
    if (!await db.channel.findUnique({ where: { id: channelId }, select: { id: true } })) return { error: "Unknown channel." };
    const parsed = cameraTraceSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { error: "Invalid camera trace: " + parsed.error.issues[0].path.join(".") + " " + parsed.error.issues[0].message };
    return { result: evaluateCreativeRegression(channelId, await readCreativeFeedback(channelId), parsed.data) };
  } catch (error) {
    return { error: error instanceof Error && error.message.includes("different channel") ? error.message : "Could not check the trace. Verify JSON, unique shot IDs and the channel feedback document." };
  }
}
