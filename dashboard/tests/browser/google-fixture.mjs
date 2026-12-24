const originalFetch = globalThis.fetch;
const scope = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly";
const channelId = process.env.YOUTUBE_CHANNEL_ID;

globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === "oauth2.googleapis.com") {
    const body = new URLSearchParams(options?.body);
    if (url.pathname === "/revoke" && body.get("token") === "fixture-refresh") return new Response();
    if (body.get("refresh_token") === "fixture-refresh") return Response.json({ access_token: "fixture-access" });
    const code = body.get("code");
    if (body.get("code_verifier") && ["confirm", "wrong", "scope"].includes(code)) {
      return Response.json({ access_token: code, refresh_token: "fixture-refresh", scope: code === "scope" ? scope.split(" ")[0] : scope });
    }
    return Response.json({ error: "invalid_grant" }, { status: 400 });
  }
  if (url.hostname === "youtube.googleapis.com") {
    if (url.pathname.endsWith("/channels")) return Response.json({ items: [{
      id: new Headers(options?.headers).get("Authorization") === "Bearer wrong" ? "UC" + "B".repeat(22) : channelId,
      snippet: { title: "Unwritten Stories", thumbnails: { default: { url: "https://yt3.ggpht.com/test" } } },
      contentDetails: { relatedPlaylists: { uploads: "uploads" } },
    }] });
    if (url.pathname.endsWith("/playlistItems")) return Response.json({ items: [{ contentDetails: { videoId: "episode-1" } }] });
    if (url.pathname.endsWith("/videos")) return Response.json({ items: [{
      id: "episode-1", snippet: { channelId, title: "Room 404", publishedAt: "2025-01-01T02:00:00Z" },
    }] });
  }
  if (url.hostname === "youtubeanalytics.googleapis.com") return analyticsReportFixture(url);
  return originalFetch(input, options);
};
import { analyticsReportFixture } from "../google-report-fixture.mjs";

