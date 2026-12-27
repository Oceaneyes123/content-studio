import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const [url, output] = process.argv.slice(2);
if (!url || !output || !process.env.PLAYWRIGHT_CORE) {
  throw new Error("Usage: PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node verify.mjs URL OUTPUT_DIR");
}
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  await mkdir(output, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 772 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => { if (response.status() >= 400) errors.push(response.status() + " " + response.url()); });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.episode || document.querySelector("canvas")?.dataset.error, undefined, { timeout: 15000 }).catch(error => {
    throw new Error(errors.join("\n") || error.message);
  });
  const data = await page.evaluate(() => {
    const { duration, timing } = window.episode;
    return { duration, shots: timing.map(({id,title,start,end,count,proof}) => ({id,title,start,end,count,proof})) };
  });
  assert.ok(Math.abs(data.shots.reduce((acc, s) => acc + s.count, 0) * 60 / 165 - data.duration) < 1e-9);
  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() => Number(document.querySelector("#seek").value) > .15);
  await page.getByRole("button", { name: "Pause" }).click();
  const stopped = await page.locator("#seek").inputValue();
  await page.waitForTimeout(140);
  assert.equal(stopped, await page.locator("#seek").inputValue());
  await page.getByRole("slider", { name: "Seek" }).fill(String(data.duration - .1));
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Play" }).waitFor();
  assert.ok(Math.abs(Number(await page.locator("#seek").inputValue()) - data.duration) < .011);
  async function capture(seconds) {
    return page.evaluate(t => {
      const state = window.episode.seek(t);
      return { state, image: document.querySelector("canvas").toDataURL("image/png").split(",")[1] };
    }, seconds);
  }
  const report = [];
  const referenceFrames = [];
  const hash = frame => createHash("sha256").update(frame.image).digest("hex");
  for (const shot of data.shots) {
    const center = (shot.start + shot.end) / 2;
    const early = await capture(shot.start + .04);
    const middle = await capture(center);
    const late = await capture(shot.end - .04);
    assert.equal(early.state.id, shot.id);
    assert.equal(middle.state.id, shot.id);
    assert.equal(late.state.id, shot.id);
    assert.notDeepEqual(early.state.camera, late.state.camera);
    assert.notEqual(hash(early), hash(late));
    const reversed = await capture(center);
    assert.equal(hash(middle), hash(reversed), "Reverse seek must reproduce shot " + shot.id);
    await writeFile(output + "/" + String(shot.id).padStart(2,"0") + ".png", Buffer.from(middle.image, "base64"));
    for (const [index, moment] of (shot.proof ?? []).entries()) {
      assert.ok(moment > 0 && moment < 1);
      const proof = await capture(shot.start + moment * (shot.end - shot.start));
      assert.equal(proof.state.id, shot.id);
      await writeFile(output + "/" + String(shot.id).padStart(2,"0") + "-proof-" + (index + 1) + ".png", Buffer.from(proof.image, "base64"));
    }
    referenceFrames.push({ center, digest: hash(middle), id: shot.id });
    report.push({ ...shot, midEvidence: middle.state.evidence, deterministic: true });
  }
  for (const reference of referenceFrames.filter((_, index) => index % 3 === 0).reverse()) {
    const sampled = await capture(reference.center);
    assert.equal(hash(sampled), reference.digest, "Cross-shot seek must restore shot " + reference.id);
  }
  assert.deepEqual(errors, []);
  await writeFile(output + "/verification.json", JSON.stringify({ duration: data.duration, screenshots: report.length, shots: report }, null, 2));
  console.log(report.length + " shots checked at " + data.duration.toFixed(3) + " seconds. Play, pause, end, seek, camera motion and deterministic reverse seeks passed.");
} finally {
  await browser.close();
}
