import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { analyticsReportFixture } from "../google-report-fixture.mjs";

const originalFetch = globalThis.fetch;
const scope = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly";
const channelId = process.env.YOUTUBE_CHANNEL_ID;
const videos = [
  { id: "episode0001", title: "Room 404", publishedAt: "2025-01-01T02:00:00Z", duration: "PT2M" },
  { id: "episode0002", title: "Room 405", publishedAt: "2025-01-05T22:00:00Z", duration: "PT2M10S" },
  { id: "episode0003", title: "Brief trailer", publishedAt: "2025-01-06T22:00:00Z", duration: "PT22S" },
];

globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.href === "http://127.0.0.1:11435/api/chat") {
    const payload = JSON.parse(options.body);
    const context = JSON.parse(payload.messages[1].content);
    appendFileSync(join(process.env.CLIPPING_MEDIA_ROOT, "ai-requests.jsonl"), JSON.stringify({
      model: payload.model, context: payload.messages[1].content,
    }) + "\n");
    if (context.title === "Mock provider failure") return Response.json({}, { status: 503 });
    if (context.sections[0].before !== "I never") return Response.json({error:"Unexpected context"}, {status:400});
    return Response.json({message:{content:JSON.stringify({verdict:"REVIEW",summary:"The clip excludes a negation.",findings:[{section:1,category:"QUALIFICATION",evidenceField:"before",evidence:"I never",explanation:"The omitted phrase changes the meaning.",suggestion:"Include the first two words."}]})}});
  }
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
    if (url.pathname.endsWith("/playlistItems")) return Response.json({ items: videos.map(({ id }) => ({ contentDetails: { videoId: id } })) });
    if (url.pathname.endsWith("/videos")) return Response.json({ items: videos.filter(({ id }) =>
      url.searchParams.get("id").split(",").includes(id)).map(({ id, title, publishedAt, duration }) => ({
      id, snippet: { channelId, title, publishedAt }, contentDetails: { duration }, status: { privacyStatus: "public" },
    })) });
  }
  if (url.searchParams.get("dimensions") === "elapsedVideoTimeRatio") return Response.json({
    columnHeaders: ["elapsedVideoTimeRatio", "audienceWatchRatio"].map((name) => ({ name })),
    rows: url.searchParams.get("filters") === "video==episode0001" ?
      [[0.01, 1.1], [0.24, 0.75], [0.25, 0.72], [0.26, 0.71], [0.49, 0.56], [0.5, 0.55], [0.51, 0.53], [1, 0.25]] : [],
  });
  if (url.hostname === "youtubeanalytics.googleapis.com") return analyticsReportFixture(url);
  return originalFetch(input, options);
};

