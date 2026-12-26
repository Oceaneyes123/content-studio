import { z } from "zod";
import { setTimeout as delay } from "node:timers/promises";
import type { Period } from "./period";

const oauth = "https://oauth2.googleapis.com";
const dataApi = "https://youtube.googleapis.com/youtube/v3";
const scopes = ["https://www.googleapis.com/auth/youtube.readonly", "https://www.googleapis.com/auth/yt-analytics.readonly"];
const configSchema = z.object({
  clientId: z.string().endsWith(".apps.googleusercontent.com"),
  clientSecret: z.string().min(1),
  redirectUri: z.url().refine((value) => /^http:\/\/(localhost|127\.0\.0\.1):\d+\/analytics\/callback$/.test(value)),
  expectedChannelId: z.string().regex(/^UC[\w-]{22}$/),
});

export type GoogleConfig = z.infer<typeof configSchema>;
export function googleConfig() {
  const result = configSchema.safeParse({
    clientId: process.env.YOUTUBE_OAUTH_CLIENT_ID,
    clientSecret: process.env.YOUTUBE_OAUTH_CLIENT_SECRET,
    redirectUri: process.env.YOUTUBE_OAUTH_REDIRECT_URI,
    expectedChannelId: process.env.YOUTUBE_CHANNEL_ID,
  });
  return result.success ? result.data : null;
}

export const messages = {
  setup: "Configure the Google OAuth client, callback URL and Unwritten Stories channel ID.",
  origin: "Open the dashboard at the exact local origin in the OAuth callback URL.",
  state: "The connection request expired or could not be verified. Start Connect YouTube again.",
  cancelled: "Authorization cancelled. You can connect again when ready.",
  scopes: "Google did not grant both read-only permissions. Reconnect and allow both.",
  offline: "Google did not return offline access. Reconnect and approve access.",
  wrongChannel: "Google returned a different YouTube channel. Reconnect and select Unwritten Stories.",
  staleConnection: "The connection changed during this request. Reload Analytics and try again.",
  expired: "YouTube authorization expired or was revoked. Reconnect to import again.",
  credentials: "The Windows credential is unavailable. Run the dashboard under the same Windows user or reconnect.",
  quota: "YouTube quota is exhausted. Wait for the Google quota to reset, then refresh.",
  api: "YouTube could not complete the request. Check that both APIs are enabled in Google Cloud, then try again.",
  report: "YouTube returned an unsupported daily report. Check the enabled APIs and validate the daily query in Google.",
  dates: "Choose a preset or enter both Pacific dates in order for up to 365 completed reporting days.",
  syncBusy: "A YouTube refresh is in progress. Wait for it to finish, then reopen Analytics.",
  reportingLag: "YouTube has not published data for these dates. Try an earlier range or refresh later.",
  reportMissing: "This report is unavailable. Reopen Reports and select a saved entry.",
  reportRevised: "The report was regenerated and saved.",
  reportPending: "YouTube has not supplied the complete report. Check its coverage and try again later.",
  videoMissing: "YouTube did not return this video for the connected channel. Check the video ID and refresh Analytics.",
  videoLinked: "This video is already linked to a production. Unlink it there before assigning it again.",
  episodeSlot: "This story already has an episode with that sequence number.",
  episodeInput: "Enter an 11-character YouTube video ID, a story name and a positive episode number.",
  sceneMapConfirmation: "This change removes the confirmed scene map and its notes. Review and confirm the removal first.",
  productionChannel: "Episode linking is available for Unwritten Stories YouTube productions.",
  failed: "Analytics could not complete the request. Check local database and credential storage access, then retry.",
  connected: "YouTube connected.",
  refreshed: "YouTube import complete.",
  disconnected: "YouTube disconnected and its cached data deleted.",
  revoke: "Local YouTube data was cleared. Retry Disconnect to complete Google revocation.",
  revokeMissing: "Local YouTube data was deleted. Remove Content Studio access in Google Account because the saved credential was missing.",
  missingChannel: "The Unwritten Stories channel profile is missing. Seed the dashboard to restore it.",
} as const;

export type Notice = keyof typeof messages;
export class AnalyticsError extends Error {
  constructor(readonly notice: Notice) { super(messages[notice]); }
}

export function noticeFor(error: unknown): Notice {
  return error instanceof AnalyticsError ? error.notice : "failed";
}

export const channelIdentity = z.object({
  youtubeChannelId: z.string().regex(/^UC[\w-]{22}$/),
  title: z.string().min(1),
  thumbnailUrl: z.url().refine((url) => {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && ["yt3.ggpht.com", "yt3.googleusercontent.com"].includes(parsed.hostname);
  }).nullable(),
  uploads: z.string().min(1),
});
export type ChannelIdentity = z.infer<typeof channelIdentity>;

export function requireChannel(channel: ChannelIdentity, expectedId: string) {
  if (channel.youtubeChannelId !== expectedId) throw new AnalyticsError("wrongChannel");
  return channel;
}

export function authorizationUrl(config: GoogleConfig, state: string, challenge: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId, redirect_uri: config.redirectUri, response_type: "code",
    scope: scopes.join(" "), access_type: "offline", prompt: "consent select_account",
    state, code_challenge: challenge, code_challenge_method: "S256",
  }).toString();
  return url.toString();
}

const errorResponse = z.object({
  error: z.union([z.string(), z.object({ errors: z.array(z.object({ reason: z.string() })).optional() })]),
});

async function request(url: string, init?: RequestInit, fallback: Notice = "api") {
  const maxAttempts = init?.body instanceof URLSearchParams && init.body.has("code") ? 1 : 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt) await delay(250 * 2 ** (attempt - 1));
    let response: Response;
    try {
      response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15000) });
    } catch {
      continue;
    }
    const body: unknown = await response.json().catch(() => null);
    if (response.ok && body !== null) return body;
    const parsed = errorResponse.safeParse(body);
    const error = parsed.success ? parsed.data.error : null;
    const reasons = typeof error === "object" && error ? error.errors?.map(({ reason }) => reason) ?? [] : [];
    if (error === "invalid_grant" || (response.status === 401 && !url.startsWith(oauth)) || reasons.includes("insufficientPermissions")) {
      throw new AnalyticsError("expired");
    }
    if (reasons.some((reason) => ["quotaExceeded", "dailyLimitExceeded", "dailyLimitExceededUnreg"].includes(reason))) {
      throw new AnalyticsError("quota");
    }
    if (response.ok || response.status >= 500 || response.status === 429 || reasons.some((reason) =>
      reason === "rateLimitExceeded" || reason === "userRateLimitExceeded")) continue;
    throw new AnalyticsError(response.status === 400 ? fallback : "api");
  }
  throw new AnalyticsError("api");
}

const tokenResponse = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1).optional(), scope: z.string().optional() });
async function token(config: GoogleConfig, parameters: Record<string, string>) {
  const result = tokenResponse.safeParse(await request(oauth + "/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, ...parameters }),
  }));
  if (!result.success) throw new AnalyticsError("api");
  return result.data;
}

export async function exchangeCode(config: GoogleConfig, code: string, verifier: string) {
  const result = await token(config, {
    code, code_verifier: verifier, redirect_uri: config.redirectUri, grant_type: "authorization_code",
  });
  const granted = new Set(result.scope?.split(/\s+/));
  if (granted.size !== scopes.length || !scopes.every((scope) => granted.has(scope))) throw new AnalyticsError("scopes");
  if (!result.refresh_token) throw new AnalyticsError("offline");
  return { accessToken: result.access_token, refreshToken: result.refresh_token };
}

export async function refreshAccess(config: GoogleConfig, refreshToken: string) {
  const result = await token(config, { refresh_token: refreshToken, grant_type: "refresh_token" });
  return result.access_token;
}

export async function revokeAccess(refreshToken: string) {
  try {
    const response = await fetch(oauth + "/revoke", {
      method: "POST", body: new URLSearchParams({ token: refreshToken }), cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) return;
    const body = errorResponse.safeParse(await response.json().catch(() => null));
    if (response.status === 400 && body.success && body.data.error === "invalid_token") return;
  } catch {
    throw new AnalyticsError("revoke");
  }
  throw new AnalyticsError("revoke");
}

function get(url: string, accessToken: string, params: Record<string, string>, fallback?: Notice) {
  return request(url + "?" + new URLSearchParams(params), { headers: { Authorization: "Bearer " + accessToken } }, fallback);
}

const channelResponse = z.object({
  items: z.array(z.object({
    id: z.string(), snippet: z.object({ title: z.string(), thumbnails: z.object({
      default: z.object({ url: z.string() }).optional(),
    }).optional() }),
    contentDetails: z.object({ relatedPlaylists: z.object({ uploads: z.string() }) }),
  })).default([]),
  nextPageToken: z.string().optional(),
});

export async function ownChannel(accessToken: string) {
  const result = channelResponse.safeParse(await get(dataApi + "/channels", accessToken, { mine: "true", part: "snippet,contentDetails" }));
  if (!result.success) throw new AnalyticsError("api");
  if (result.data.items.length !== 1 || result.data.nextPageToken) throw new AnalyticsError("wrongChannel");
  const [channel] = result.data.items;
  const identity = channelIdentity.safeParse({
    youtubeChannelId: channel.id, title: channel.snippet.title,
    thumbnailUrl: channel.snippet.thumbnails?.default?.url ?? null,
    uploads: channel.contentDetails.relatedPlaylists.uploads,
  });
  if (!identity.success) throw new AnalyticsError("api");
  return identity.data;
}

const playlistPage = z.object({
  nextPageToken: z.string().optional(),
  items: z.array(z.object({ contentDetails: z.object({ videoId: z.string() }) })),
});
const videoResult = z.object({
  items: z.array(z.object({
    id: z.string(), snippet: z.object({ channelId: z.string(), title: z.string(), publishedAt: z.iso.datetime() }),
    contentDetails: z.object({ duration: z.string() }).optional(),
    status: z.object({ privacyStatus: z.string() }).optional(),
  })),
});

export function durationSeconds(duration?: string) {
  const parsed = duration?.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
  if (!parsed) return null;
  const [, days, hours, minutes, seconds] = parsed;
  const result = Number(days ?? 0) * 86400 + Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(seconds ?? 0);
  return Number.isFinite(result) && result > 0 ? result : null;
}

export async function videoDetails(token: string, channelId: string, ids: string[]) {
  const details = videoResult.safeParse(await get(dataApi + "/videos", token, { id: ids.join(","), part: "snippet,contentDetails,status" }));
  if (!details.success) throw new AnalyticsError("api");
  return details.data.items.flatMap(({ id, snippet, contentDetails, status }) => {
    if (snippet.channelId !== channelId || !ids.includes(id)) return [];
    return [{
      videoId: id, title: snippet.title, publishedAt: new Date(snippet.publishedAt),
      durationSeconds: durationSeconds(contentDetails?.duration), privacyStatus: status?.privacyStatus ?? null,
    }];
  });
}
export type VideoDetails = Awaited<ReturnType<typeof videoDetails>>[number];

export async function uploads(accessToken: string, channel: ChannelIdentity) {
  const videos = new Map<string, VideoDetails>();
  const seenPages = new Set<string>();
  let pageToken = "";
  do {
    if (seenPages.has(pageToken)) throw new AnalyticsError("api");
    seenPages.add(pageToken);
    const result = playlistPage.safeParse(await get(dataApi + "/playlistItems", accessToken, {
      playlistId: channel.uploads, part: "contentDetails", maxResults: "50", ...(pageToken ? { pageToken } : {}),
    }));
    if (!result.success) throw new AnalyticsError("api");
    const ids = result.data.items.map(({ contentDetails }) => contentDetails.videoId);
    if (ids.length) for (const video of await videoDetails(accessToken, channel.youtubeChannelId, ids)) videos.set(video.videoId, video);
    pageToken = result.data.nextPageToken ?? "";
  } while (pageToken);
  return [...videos.values()];
}

const dailyMetrics = ["views", "estimatedMinutesWatched", "averageViewDuration", "subscribersGained", "subscribersLost"] as const;
const videoMetrics = ["views", "estimatedMinutesWatched", "averageViewPercentage", "subscribersGained"] as const;
const reportResult = z.object({
  columnHeaders: z.array(z.object({ name: z.string() })),
  rows: z.array(z.array(z.union([z.string(), z.number()]))).default([]),
});
const count = z.int().nonnegative();
const measure = z.number().nonnegative();
const metricCells = [count, measure, measure, count, count] as const;
const videoCells = [count, measure, measure, count] as const;
const kind = z.string().min(1).max(64);
const contentTypes = new Map([
  ["shorts", "SHORTS"], ["videoondemand", "VIDEO_ON_DEMAND"],
  ["livestream", "LIVE_STREAM"], ["story", "STORY"], ["unspecified", "UNSPECIFIED"],
]);
const contentTypeCell = kind.transform((type) => contentTypes.get(type.replaceAll("_", "").toLowerCase()) ?? type);
const metricsShape = { views: count, estimatedMinutes: measure, averageViewSeconds: measure, subscribersGained: count, subscribersLost: count };
export const channelMetricsSchema = z.object(metricsShape);
export const episodeMetricsSchema = z.array(z.object({
  videoId: z.string(), contentType: kind, views: count, estimatedMinutes: measure, averagePercentage: measure, subscribersGained: count,
}));
export const publicationMetricsSchema = episodeMetricsSchema.element.omit({ videoId: true, contentType: true });
export const retentionSampleSchema = z.object({ elapsedRatio: z.number().min(0).max(1), watchRatio: measure });
export const trafficMetricsSchema = z.array(z.object({ source: kind, views: count, estimatedMinutes: measure }));
export const audienceMetricsSchema = z.array(z.object({ ageGroup: kind, gender: kind, viewerPercentage: measure }));

async function report<T extends z.ZodType>(accessToken: string, period: Period, columns: readonly string[], schema: T, params: Record<string, string>) {
  const result = reportResult.safeParse(await get("https://youtubeanalytics.googleapis.com/v2/reports", accessToken, {
    ids: "channel==MINE", startDate: period.start, endDate: period.end, ...params,
  }, "report"));
  if (!result.success) throw new AnalyticsError("report");
  const headers = result.data.columnHeaders.map(({ name }) => name);
  const indexes = columns.map((name) => headers.indexOf(name));
  if (indexes.some((index) => index < 0) || new Set(headers).size !== headers.length) throw new AnalyticsError("report");
  const keys = new Set<string>();
  const dimensions = params.dimensions?.split(",") ?? [];
  return result.data.rows.map((row) => {
    const parsed = schema.safeParse(indexes.map((index) => row[index]));
    const key = JSON.stringify(indexes.slice(0, dimensions.length).map((index) => row[index]));
    const day = dimensions.includes("day") ? row[headers.indexOf("day")] : null;
    if (!parsed.success || keys.has(key) || (typeof day === "string" && (day < period.start || day > period.end))) {
      throw new AnalyticsError("report");
    }
    keys.add(key);
    return parsed.data;
  });
}

function channelMetrics([views, estimatedMinutes, averageViewSeconds, subscribersGained, subscribersLost]: z.infer<ReturnType<typeof channelTuple>>) {
  return { views, estimatedMinutes, averageViewSeconds, subscribersGained, subscribersLost };
}

function channelTuple() {
  return z.tuple(metricCells);
}

export async function channelDays(token: string, period: Period) {
  const metrics = dailyMetrics.join(",");
  const [whole, typed] = await Promise.all([
    report(token, period, ["day", ...dailyMetrics], z.tuple([z.iso.date(), ...metricCells]), { dimensions: "day", metrics, sort: "day" }),
    report(token, period, ["day", "creatorContentType", ...dailyMetrics], z.tuple([z.iso.date(), contentTypeCell, ...metricCells]),
      { dimensions: "day,creatorContentType", metrics, sort: "day" }),
  ]);
  return [
    ...whole.map(([day, ...data]) => ({ day, contentFilter: "ALL", ...channelMetrics(data) })),
    ...typed.map(([day, contentFilter, ...data]) => ({ day, contentFilter, ...channelMetrics(data) })),
  ];
}

export async function channelPeriods(token: string, period: Period) {
  const metrics = dailyMetrics.join(",");
  const [whole, typed] = await Promise.all([
    report(token, period, dailyMetrics, channelTuple(), { metrics }),
    report(token, period, ["creatorContentType", ...dailyMetrics], z.tuple([contentTypeCell, ...metricCells]), { dimensions: "creatorContentType", metrics }),
  ]);
  return new Map([
    ...whole.map((data) => ["ALL", channelMetrics(data)] as const),
    ...typed.map(([contentFilter, ...data]) => [contentFilter, channelMetrics(data)] as const),
  ]);
}

async function videoReport<T extends z.ZodType>(token: string, period: Period, videoIds: string[], dimensions: string[], schema: T) {
  const result: z.infer<T>[] = [];
  for (let offset = 0; offset < videoIds.length; offset += 50) {
    const ids = videoIds.slice(offset, offset + 50);
    // Explicit video filters support creatorContentType where the top-video query does not.
    result.push(...await report(token, period, [...dimensions, ...videoMetrics], schema, {
      dimensions: dimensions.join(","), metrics: videoMetrics.join(","), filters: "video==" + ids.join(","),
    }));
  }
  return result;
}

export async function videoDays(token: string, period: Period, videoIds: string[]) {
  return (await videoReport(token, period, videoIds, ["day", "video", "creatorContentType"],
    z.tuple([z.iso.date(), z.string(), contentTypeCell, ...videoCells]))).map(
    ([day, videoId, contentType, views, estimatedMinutes, averagePercentage, subscribersGained]) =>
      ({ day, videoId, contentType, views, estimatedMinutes, averagePercentage, subscribersGained }));
}

export async function videoPeriods(token: string, period: Period, videoIds: string[]) {
  return (await videoReport(token, period, videoIds, ["video", "creatorContentType"],
    z.tuple([z.string(), contentTypeCell, ...videoCells]))).map(
    ([videoId, contentType, views, estimatedMinutes, averagePercentage, subscribersGained]) =>
      ({ videoId, contentType, views, estimatedMinutes, averagePercentage, subscribersGained }));
}

export async function trafficPeriods(token: string, period: Period) {
  const metrics = ["views", "estimatedMinutesWatched"];
  const [whole, typed] = await Promise.all([
    report(token, period, ["insightTrafficSourceType", ...metrics], z.tuple([kind, count, measure]),
      { dimensions: "insightTrafficSourceType", metrics: metrics.join(","), sort: "-views" }),
    report(token, period, ["insightTrafficSourceType", "creatorContentType", ...metrics], z.tuple([kind, contentTypeCell, count, measure]),
      { dimensions: "insightTrafficSourceType,creatorContentType", metrics: metrics.join(","), sort: "-views" }),
  ]);
  return [
    ...whole.map(([source, views, estimatedMinutes]) => ({ source, views, estimatedMinutes, contentFilter: "ALL" })),
    ...typed.map(([source, contentFilter, views, estimatedMinutes]) => ({ source, views, estimatedMinutes, contentFilter })),
  ];
}

export async function audiencePeriod(token: string, period: Period) {
  const rows = await report(token, period, ["ageGroup", "gender", "viewerPercentage"], z.tuple([kind, kind, measure]),
    { dimensions: "ageGroup,gender", metrics: "viewerPercentage" });
  return rows.map(([ageGroup, gender, viewerPercentage]) => ({ ageGroup, gender, viewerPercentage }));
}

export async function publicationPeriod(token: string, period: Period, videoId: string) {
  const rows = await report(token, period, videoMetrics, z.tuple(videoCells),
    { metrics: videoMetrics.join(","), filters: "video==" + videoId });
  if (!rows.length) return null;
  const [views, estimatedMinutes, averagePercentage, subscribersGained] = rows[0];
  return { views, estimatedMinutes, averagePercentage, subscribersGained };
}

export async function retentionPeriod(token: string, period: Period, videoId: string) {
  const rows = await report(token, period, ["elapsedVideoTimeRatio", "audienceWatchRatio"],
    z.tuple([z.number().min(0).max(1), measure]), {
      dimensions: "elapsedVideoTimeRatio", metrics: "audienceWatchRatio", filters: "video==" + videoId, sort: "elapsedVideoTimeRatio",
    });
  return rows.map(([elapsedRatio, watchRatio]) => ({ elapsedRatio, watchRatio })).sort((a, b) => a.elapsedRatio - b.elapsedRatio);
}
