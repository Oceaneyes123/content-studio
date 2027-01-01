import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { db } from "../../src/server/db";

async function seed() {
  const root = process.env.CLIPPING_MEDIA_ROOT;
  if (!root || !process.env.CONTENT_STUDIO_DB) throw new Error("Set test-only media and database paths.");
  await mkdir(root, { recursive: true });
  const videoPath = join(root, "fictional.mp4");
  execFileSync("ffmpeg", [
    "-loglevel", "error", "-y", "-f", "lavfi", "-i", "color=gray:s=160x90:r=6:d=11",
    "-c:v", "libx264", "-threads", "1", "-movflags", "+faststart", videoPath,
  ]);
  const fileSha256 = createHash("sha256").update(await readFile(videoPath)).digest("hex");
  const words = ["I", "never", "recommend", "this", "product", "for", "everyone", "but", "some", "people", "benefit"]
    .map((word, index) => ({ word, index, startMs: index * 1000, endMs: (index + 1) * 1000 }));
  const wordsJson = JSON.stringify({ words, audioSha256: "fixture", asrModel: "fixture" });
  for (const scenario of ["context", "stale", "replaced", "legacy", "guards", "artifacts", "poll", "watermark"]) {
    const prefix = `${scenario}-fixture`;
    const wordsPath = join(root, `${scenario}-words.json`);
    await writeFile(wordsPath, wordsJson);
    const source = await db.clippingSource.create({ data: {
      id: `${prefix}-source`, title: "Fictional context example", rightsAttested: true, localFilePath: videoPath,
      fileSha256, durationMs: 11000,
    } });
    const transcript = await db.clippingTranscript.create({ data: {
      id: `${prefix}-transcript`, sourceId: source.id, version: 1, audioSha256: "fixture", asrModel: "fixture",
      computeType: "fixture", language: "en", wordCount: words.length, wordsJsonPath: wordsPath, segmentsJsonPath: wordsPath,
      wordsSha256: createHash("sha256").update(wordsJson).digest("hex"), sourceFileSha256: fileSha256,
    } });
    await db.clipProject.create({ data: {
      id: `${prefix}-clip`, sourceId: source.id, transcriptVersionId: transcript.id,
      title: "Context fixture", startMs: 2000, endMs: 8000, segmentsJson: [{ inMs: 2000, outMs: 8000 }],
      suggestedTitle: "Context fixture", humanMeaningVerified: scenario === "legacy",
    } });
  }
}

seed().finally(() => db.$disconnect()).catch(error => { console.error(error); process.exitCode = 1; });
