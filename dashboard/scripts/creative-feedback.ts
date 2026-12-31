import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";
import { cameraTraceSchema, evaluateCreativeRegression } from "../src/domain/creative-regression";
import { creativeBrief } from "../src/domain/creative-taste";
import { captureFeedback, feedbackDocumentPath, feedbackDirectory, readCreativeFeedback } from "../src/server/creative-feedback";

async function main() {
  loadEnvConfig(process.cwd());
  const [command, channelId, file, ...rest] = process.argv.slice(2);
  if (command === "directory" && !channelId) console.log(feedbackDirectory());
  else if (command === "document" && channelId && !file) console.log(feedbackDocumentPath(channelId));
  else if (command === "brief" && channelId && !file) console.log(creativeBrief(channelId, await readCreativeFeedback(channelId)));
  else if (command === "record" && channelId && file && !rest.length) {
    const raw = readFileSync(file === "-" ? 0 : file, "utf8");
    if (raw.length > 32_000) throw new Error("Feedback packet exceeds 32 KB.");
    console.log(JSON.stringify(await captureFeedback(JSON.parse(raw), channelId)));
  } else if (command === "check" && channelId && file && !rest.length) {
    const raw = readFileSync(file === "-" ? 0 : file, "utf8");
    if (raw.length > 10_000_000) throw new Error("Trace exceeds 10 MB; check a smaller shot batch.");
    const result = evaluateCreativeRegression(channelId, await readCreativeFeedback(channelId), cameraTraceSchema.parse(JSON.parse(raw)));
    console.log(JSON.stringify(result, null, 2));
    if (result.status !== "PASS") process.exitCode = 2;
  } else throw new Error("Usage: npm run taste -- directory | document <channel-id> | brief <channel-id> | record <channel-id> <json-file-or-> | check <channel-id> <trace-file-or->");
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Capture failed."); process.exitCode = 1; });
