import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AnalyticsError, exchangeCode, noticeFor, ownChannel, requireChannel, type Notice } from "@/server/analytics/google";
import { analytics, cookieOptions, oauthCookie, oauthState, pendingCookie, requireConfig, vault } from "@/server/analytics/runtime";
import { pendingLifetime } from "@/server/analytics/vault";

const callbackQuery = z.object({
  state: z.string().regex(/^[\w-]{43}$/),
  code: z.string().min(1).max(4096).optional(),
  error: z.string().max(128).optional(),
});

export async function GET(request: NextRequest) {
  const rawState = request.cookies.get(oauthCookie)?.value;
  const response = (notice?: Notice, ref?: string) => {
    const result = new NextResponse(null, { status: 303, headers: {
      Location: notice ? "/analytics?notice=" + notice : "/analytics",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    } });
    result.cookies.set(oauthCookie, "", { ...cookieOptions, maxAge: 0 });
    if (ref) result.cookies.set(pendingCookie, ref, cookieOptions);
    return result;
  };
  try {
    const query = callbackQuery.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    const state = rawState ? oauthState.safeParse(JSON.parse(rawState)) : null;
    if (!state?.success || !query.success || query.data.state !== state.data.state ||
        request.nextUrl.searchParams.getAll("state").length !== 1 ||
        request.nextUrl.searchParams.getAll("code").length > 1) return response("state");
    if (query.data.error === "access_denied") return response("cancelled");
    if (query.data.error || !query.data.code) return response("api");
    const config = requireConfig();
    if (request.headers.get("host") !== new URL(config.redirectUri).host) throw new AnalyticsError("origin");
    const existing = await analytics.connection();
    if ((existing?.credentialRef ?? null) !== state.data.priorRef || existing?.state === "DISCONNECTING") return response("staleConnection");
    const { refreshToken, accessToken } = await exchangeCode(config, query.data.code, state.data.verifier);
    const channel = requireChannel(await ownChannel(accessToken), existing?.youtubeChannelId ?? config.expectedChannelId);
    requireChannel(channel, config.expectedChannelId);
    const ref = randomUUID();
    await vault.stage(ref, { channel, refreshToken, priorRef: state.data.priorRef, expiresAt: Date.now() + pendingLifetime });
    return response(undefined, ref);
  } catch (error) {
    return response(error instanceof SyntaxError ? "state" : noticeFor(error));
  }
}
