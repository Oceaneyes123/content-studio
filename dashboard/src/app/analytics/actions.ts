"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/server/actions";
import { AnalyticsError, authorizationUrl, messages, noticeFor } from "@/server/analytics/google";
import { analytics, cookieOptions, oauthCookie, pendingCookie, requireConfig, vault } from "@/server/analytics/runtime";

async function discardPending() {
  const jar = await cookies();
  const ref = jar.get(pendingCookie)?.value;
  if (ref && z.uuid().safeParse(ref).success) await vault.discard(ref);
  jar.set(pendingCookie, "", { ...cookieOptions, maxAge: 0 });
  jar.set(oauthCookie, "", { ...cookieOptions, maxAge: 0 });
}

export async function connectYouTube(): Promise<FormState> {
  let destination: string;
  try {
    const config = requireConfig();
    if ((await headers()).get("host") !== new URL(config.redirectUri).host) throw new AnalyticsError("origin");
    const existing = await analytics.connection();
    if (existing?.state === "DISCONNECTING") throw new AnalyticsError("revoke");
    await vault.clearExpiredPending();
    await discardPending();
    const state = randomBytes(32).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    (await cookies()).set(oauthCookie, JSON.stringify({ state, verifier, priorRef: existing?.credentialRef ?? null }), cookieOptions);
    destination = authorizationUrl(config, state, challenge);
  } catch (error) {
    return { error: messages[noticeFor(error)] };
  }
  redirect(destination);
}

export async function confirmYouTube(): Promise<FormState> {
  try {
    const config = requireConfig();
    const ref = z.uuid().safeParse((await cookies()).get(pendingCookie)?.value);
    const pending = ref.success ? await vault.pending(ref.data) : null;
    if (!pending) throw new AnalyticsError("state");
    await analytics.confirm(config, pending);
    await discardPending();
  } catch (error) {
    return { error: messages[noticeFor(error)] };
  }
  revalidatePath("/analytics");
  redirect("/analytics?notice=connected");
}

export async function cancelYouTube(): Promise<FormState> {
  try {
    await discardPending();
  } catch (error) {
    return { error: messages[noticeFor(error)] };
  }
  redirect("/analytics?notice=cancelled");
}

export async function refreshYouTube(_previous: FormState, form: FormData): Promise<FormState> {
  let response: FormState;
  try {
    const result = await analytics.sync(requireConfig(), {
      days: form.get("days") ?? undefined, format: form.get("format") ?? undefined,
      start: form.get("start") ?? undefined, end: form.get("end") ?? undefined,
    }, new Date(), "MANUAL", form.get("reportId") ?? undefined);
    response = result === "reportingLag" || result === "reportPending" ? { error: messages[result] } : { success: messages[result] };
  } catch (error) {
    response = { error: messages[noticeFor(error)] };
  }
  revalidatePath("/analytics");
  return response;
}

export async function disconnectYouTube(): Promise<FormState> {
  let notice;
  try {
    await discardPending();
    notice = await analytics.disconnect();
  } catch (error) {
    notice = noticeFor(error);
  }
  revalidatePath("/analytics");
  redirect("/analytics?notice=" + notice);
}
