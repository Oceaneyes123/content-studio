import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  computeCampaignPriority,
  computeMedian,
  estimateClipPayoutCents,
  evaluateClipCompliance,
} from "../src/domain/clipping";

describe("Clipping Studio domain math & compliance", () => {
  it("computes deterministic campaign priority ranking and zeroes inactive/expired", () => {
    const now = new Date("2026-12-27T12:00:00.000Z");
    const high = computeCampaignPriority({
      rpmCents: 300,
      totalBudgetCents: 100_000,
      remainingBudgetCents: 80_000,
      geoFitScore: 1.0,
      submissionMode: "POST_THEN_SUBMIT",
      effortTier: 1,
      status: "ACTIVE",
      expiresAt: new Date("2027-01-15T00:00:00.000Z"),
    }, now);
    const expired = computeCampaignPriority({
      rpmCents: 900,
      totalBudgetCents: 100_000,
      remainingBudgetCents: 90_000,
      geoFitScore: 1.0,
      submissionMode: "POST_THEN_SUBMIT",
      effortTier: 1,
      status: "ACTIVE",
      expiresAt: new Date("2026-12-01T00:00:00.000Z"),
    }, now);
    const paused = computeCampaignPriority({
      rpmCents: 900,
      totalBudgetCents: 100_000,
      remainingBudgetCents: 90_000,
      geoFitScore: 1.0,
      submissionMode: "POST_THEN_SUBMIT",
      effortTier: 1,
      status: "PAUSED",
    }, now);
    const depletedHighFriction = computeCampaignPriority({
      rpmCents: 300,
      totalBudgetCents: 100_000,
      remainingBudgetCents: 10_000, // <15% remaining
      geoFitScore: 0.5,
      submissionMode: "DRAFT_APPROVAL_FIRST",
      effortTier: 3,
      status: "ACTIVE",
    }, now);
    expect(high.score).toBe(3.0);
    expect(expired.score).toBe(0);
    expect(paused.score).toBe(0);
    expect(depletedHighFriction.score).toBeLessThan(high.score * 0.2);
  });

  it("estimates integer-cent payouts with min, max, budget cap, and fees", () => {
    // Below minimum threshold -> 0
    expect(
      estimateClipPayoutCents({
        eligibleViews: 2000,
        rpmCents: 150,
        minPayoutCents: 1000,
        maxPayoutPerClipCents: 50000,
        platformFeeBps: 500,
      }),
    ).toEqual({ grossCents: 0, feeCents: 0, netCents: 0 });

    // Clamped to per-clip cap and 5% fee deducted
    expect(
      estimateClipPayoutCents({
        eligibleViews: 500_000,
        rpmCents: 200,
        minPayoutCents: 500,
        maxPayoutPerClipCents: 40_000,
        remainingBudgetCents: 100_000,
        platformFeeBps: 500,
      }),
    ).toEqual({ grossCents: 40_000, feeCents: 2_000, netCents: 38_000 });
  });

  it("enforces hard campaign compliance gate with token boundaries and watermark existence", () => {
    const now = new Date("2026-12-27T12:00:00.000Z");
    const campaign = {
      status: "ACTIVE",
      expiresAt: new Date("2027-01-10T00:00:00.000Z"),
      briefConfirmedAt: null,
      minDurationMs: 15_000,
      maxDurationMs: 60_000,
      allowJumpCuts: false,
      allowOverlays: false,
      allowBackgroundMusic: false,
      requiredHashtags: "#ai #clip",
      requiredDisclosure: "ad",
      watermarkAssetPath: "E:\\clipping\\wm.png",
      submissionMode: "POST_THEN_SUBMIT",
    };

    const blocked = evaluateClipCompliance({
      segments: [
        { inMs: 0, outMs: 10_000 },
        { inMs: 15_000, outMs: 25_000 },
      ],
      suggestedCaption: "I had fresh #air #clipping", // partial matches must fail!
      suggestedHashtags: "",
      disclosureText: "",
      hookBannerText: "Illegal banner",
      humanMeaningVerified: false,
      watermarkExists: false,
      now,
      campaign,
    });
    expect(blocked.passed).toBe(false);
    expect(blocked.checks.find((c) => c.id === "hashtags")?.passed).toBe(false);
    expect(blocked.checks.find((c) => c.id === "disclosure")?.passed).toBe(false);
    expect(blocked.checks.find((c) => c.id === "watermark")?.passed).toBe(false);

    const expiredBlocked = evaluateClipCompliance({
      segments: [{ inMs: 0, outMs: 30_000 }],
      suggestedCaption: "Great insight",
      suggestedHashtags: "#ai #clip",
      disclosureText: "ad",
      hookBannerText: "",
      humanMeaningVerified: true,
      watermarkExists: true,
      now,
      campaign: { ...campaign, briefConfirmedAt: new Date(), expiresAt: new Date("2026-12-01T00:00:00.000Z") },
    });
    expect(expiredBlocked.passed).toBe(false);
    expect(expiredBlocked.checks.find((c) => c.id === "campaign_active")?.passed).toBe(false);

    const passed = evaluateClipCompliance({
      segments: [{ inMs: 0, outMs: 30_000 }],
      suggestedCaption: "Great insight",
      suggestedHashtags: "#ai #clip",
      disclosureText: "ad",
      hookBannerText: "",
      humanMeaningVerified: true,
      watermarkExists: true,
      now,
      campaign: { ...campaign, briefConfirmedAt: new Date() },
    });
    expect(passed.passed).toBe(true);
    expect(passed.blockers).toHaveLength(0);
  });

  it("computes medians safely", () => {
    expect(computeMedian([])).toBeNull();
    expect(computeMedian([30, 10, 20])).toBe(20);
    expect(computeMedian([10, 20, 30, 40])).toBe(25);
  });
});

describe("Clipping Studio path containment & SQLite job queue", () => {
  const tempRoot = mkdtempSync(join(tmpdir(), "clipping-vitest-"));
  const dbPath = join(tempRoot, "test.sqlite");
  const allowedDir = join(tempRoot, "media");
  const outsideFile = join(tempRoot, "outside.mp4");

  beforeAll(() => {
    writeFileSync(dbPath, "", { flag: "wx" });
    process.env.CONTENT_STUDIO_DB = dbPath;
    execFileSync(process.execPath, [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"], {
      env: { ...process.env, CONTENT_STUDIO_DB: dbPath, PRISMA_HIDE_UPDATE_MESSAGE: "1" },
      stdio: "pipe",
    });
    writeFileSync(outsideFile, "secret");
    vi.resetModules();
  });

  afterAll(async () => {
    try {
      const { db } = await import("../src/server/db");
      await db.$disconnect();
    } catch {
      // Ignore disconnect errors during cleanup.
    }
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it("blocks path traversal outside allowed roots", async () => {
    const { assertContainedFile, isPathWithin } = await import("../src/server/clipping/paths");
    expect(isPathWithin(allowedDir, join(allowedDir, "sub", "clip.mp4"))).toBe(true);
    expect(isPathWithin(allowedDir, outsideFile)).toBe(false);
    await expect(assertContainedFile(outsideFile, [allowedDir])).rejects.toThrow();
  });

  it("claims, expires, retries, sanitizes errors, and chains ClipJob records", async () => {
    const { db } = await import("../src/server/db");
    const { claimNextClipJob, completeClipJob, enqueueClipJob, failClipJob, sanitizeWorkerError } = await import(
      "../src/server/clipping/jobs"
    );

    const sanitized = sanitizeWorkerError("Failed at C:\\Users\\Alice\\file.mp4 Bearer supersecret123");
    expect(sanitized).not.toContain("Alice");
    expect(sanitized).not.toContain("supersecret123");

    const source = await db.clippingSource.create({
      data: {
        title: "Test Stream",
        rightsAttested: true,
        rightsAttestedAt: new Date(),
        localFilePath: join(allowedDir, "test.mp4"),
        fileSha256: "abc123",
      },
    });

    await db.$transaction(async (tx) => {
      await enqueueClipJob(tx, {
        type: "INGEST_PROBE",
        entityType: "source",
        entityId: source.id,
        payload: { localFilePath: source.localFilePath, expectedSourceSha256: source.fileSha256, autoRecommend: false },
      });
    });

    const t0 = new Date();
    const capabilities = ["verified-clipping-v3"];
    const realHash = "a".repeat(64);
    const claim1 = await claimNextClipJob("worker-a", t0, capabilities);
    expect(claim1).not.toBeNull();
    expect(claim1?.job.type).toBe("INGEST_PROBE");

    // Second worker cannot claim active lease
    const claimBlocked = await claimNextClipJob("worker-b", new Date(t0.getTime() + 5_000), capabilities);
    expect(claimBlocked).toBeNull();

    // Retryable failure requeues with backoff
    const failRes = await failClipJob({
      jobId: claim1!.job.id,
      leaseId: claim1!.leaseId,
      errorCode: "TEMP",
      message: "Timeout reading C:\\Users\\Bob\\x.mp4",
      retryable: true,
    }, t0);
    expect(failRes?.status).toBe("QUEUED");

    // Reclaim after backoff expires
    const claim2 = await claimNextClipJob("worker-b", new Date(t0.getTime() + 20_000), capabilities);
    expect(claim2?.job.id).toBe(claim1!.job.id);
    expect(claim2?.job.attempt).toBe(2);

    // Completing INGEST_PROBE updates source metadata and chains EXTRACT_TRANSCRIBE
    const done = await completeClipJob({
      jobId: claim2!.job.id,
      leaseId: claim2!.leaseId,
      result: {
        fileSha256: realHash,
        fileSizeBytes: 123456,
        durationMs: 60000,
        width: 1920,
        height: 1080,
        fps: 30,
      },
    });
    expect(done?.ok).toBe(true);

    const updatedSource = await db.clippingSource.findUniqueOrThrow({ where: { id: source.id } });
    expect(updatedSource.durationMs).toBe(60000);
    expect(updatedSource.width).toBe(1920);

    const chained = await db.clipJob.findFirst({
      where: { entityId: source.id, type: "EXTRACT_TRANSCRIBE" },
    });
    expect(chained?.status).toBe("QUEUED");

    // Duplicate realhash for defaultCampaignId = null must mark job FAILED cleanly instead of P2002 crash.
    const dupSource = await db.clippingSource.create({
      data: {
        title: "Duplicate Stream",
        rightsAttested: true,
        rightsAttestedAt: new Date(),
        localFilePath: join(allowedDir, "dup.mp4"),
        fileSha256: "pending-dup",
      },
    });
    await db.$transaction(async (tx) => {
      await enqueueClipJob(tx, {
        type: "INGEST_PROBE",
        entityType: "source",
        entityId: dupSource.id,
        priority: 10,
        payload: { localFilePath: dupSource.localFilePath, expectedSourceSha256: dupSource.fileSha256, autoRecommend: false },
      });
    });
    const dupClaim = await claimNextClipJob("worker-c", new Date(t0.getTime() + 30_000), capabilities);
    expect(dupClaim?.job.entityId).toBe(dupSource.id);
    const dupRes = await completeClipJob({
      jobId: dupClaim!.job.id,
      leaseId: dupClaim!.leaseId,
      result: { fileSha256: realHash, durationMs: 60000, width: 1920, height: 1080, fps: 30 },
    });
    expect(dupRes).toMatchObject({ duplicateOf: source.id });
    const failedJob = await db.clipJob.findUniqueOrThrow({ where: { id: dupClaim!.job.id } });
    expect(failedJob.status).toBe("FAILED");
    expect(failedJob.errorSanitized).toContain("Duplicate file");
  });
});
