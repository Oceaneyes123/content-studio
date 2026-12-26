import { z } from "zod";
import { db } from "../db";
import { databasePath } from "../database-path";
import { AnalyticsError, googleConfig } from "./google";
import { analyticsService } from "./service";
import { episodeService } from "./episodes";
import { sceneReviewService } from "./scene-review";
import { pendingLifetime, windowsVault } from "./vault";

export const vault = windowsVault(databasePath);
export const analytics = analyticsService(db, vault);
export const episodeAnalytics = episodeService(db, analytics);
export const sceneReview = sceneReviewService(db, analytics);
export const oauthCookie = "studio-youtube-oauth";
export const pendingCookie = "studio-youtube-pending";
export const cookieOptions = { path: "/analytics", httpOnly: true, sameSite: "lax", maxAge: pendingLifetime / 1000 } as const;

export const oauthState = z.object({
  state: z.string().regex(/^[\w-]{43}$/),
  verifier: z.string().regex(/^[\w-]{43}$/),
  priorRef: z.uuid().nullable(),
});

export function requireConfig() {
  const config = googleConfig();
  if (!config || process.platform !== "win32" || !process.env.LOCALAPPDATA) throw new AnalyticsError("setup");
  return config;
}
