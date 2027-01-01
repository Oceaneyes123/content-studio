import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { expect, it } from "vitest";

it("invalidates unbound approvals and cancels unsettled final jobs while preserving historical artifacts", () => {
  const db = new DatabaseSync(":memory:");
  const migrations = join(process.cwd(), "prisma", "migrations");
  const identityMigration = "202701010001_clipping_review_identity";
  const apply = (name: string) => db.exec(readFileSync(join(migrations, name, "migration.sql"), "utf8"));
  try {
    for (const entry of readdirSync(migrations, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory() && entry.name < identityMigration) apply(entry.name);
    }
    db.exec(`
      INSERT INTO ClippingSource (id, title, rightsAttested, localFilePath, fileSha256, updatedAt)
        VALUES ('source', 'Test source', true, '/fixture.mp4', 'fixture', CURRENT_TIMESTAMP);
      INSERT INTO ClippingTranscript (id, sourceId, version, audioSha256, asrModel, computeType, language, wordCount, wordsJsonPath, segmentsJsonPath)
        VALUES ('transcript', 'source', 1, 'fixture', 'test', 'test', 'en', 1, '/words.json', '/segments.json');
      INSERT INTO ClipProject (id, sourceId, transcriptVersionId, title, startMs, endMs, segmentsJson, updatedAt,
        status, humanMeaningVerified, complianceApprovedAt, complianceSnapshot, exportRevision, exportVideoPath)
        VALUES ('pending', 'source', 'transcript', 'Queued clip', 0, 3000, '[]', CURRENT_TIMESTAMP,
            'EXPORT_QUEUED', true, CURRENT_TIMESTAMP, '{}', 0, ''),
          ('done', 'source', 'transcript', 'Historical clip', 0, 3000, '[]', CURRENT_TIMESTAMP,
            'EXPORTED', true, CURRENT_TIMESTAMP, '{}', 1, '/export-r1.mp4');
      INSERT INTO ClipJob (id, type, entityType, entityId, idempotencyKey, inputHash, payload, status, leaseId, updatedAt)
        VALUES ('queued', 'RENDER_FINAL', 'clip', 'pending', 'queued', 'fixture', '{}', 'QUEUED', NULL, CURRENT_TIMESTAMP),
          ('claimed', 'RENDER_FINAL', 'clip', 'pending', 'claimed', 'fixture', '{}', 'CLAIMED', 'claim', CURRENT_TIMESTAMP),
          ('running', 'RENDER_FINAL', 'clip', 'pending', 'running', 'fixture', '{}', 'RUNNING', 'run', CURRENT_TIMESTAMP),
          ('completed', 'RENDER_FINAL', 'clip', 'done', 'completed', 'fixture', '{}', 'SUCCEEDED', NULL, CURRENT_TIMESTAMP),
          ('preview', 'RENDER_PREVIEW', 'clip', 'done', 'preview', 'fixture', '{}', 'QUEUED', NULL, CURRENT_TIMESTAMP);
    `);
    apply(identityMigration);
    for (const [id, status] of [["done", "EXPORTED"], ["pending", "DRAFT"]]) {
      expect(db.prepare("SELECT * FROM ClipProject WHERE id = ?").get(id)).toMatchObject({
        status, humanMeaningVerified: 0, meaningReviewSha256: null, revision: 2, complianceApprovedAt: null, complianceSnapshot: null,
      });
    }
    expect(db.prepare("SELECT wordsSha256, wordsJsonPath FROM ClippingTranscript").get()).toMatchObject({
      wordsSha256: null, wordsJsonPath: "/words.json",
    });
    expect(db.prepare("SELECT exportRevision, exportVideoPath FROM ClipProject WHERE id = 'done'").get()).toMatchObject({
      exportRevision: 1, exportVideoPath: "/export-r1.mp4",
    });
    const jobs = db.prepare("SELECT id, status, leaseId FROM ClipJob ORDER BY id").all();
    expect(jobs).toEqual([
      { id: "claimed", status: "CANCELLED", leaseId: null },
      { id: "completed", status: "SUCCEEDED", leaseId: null },
      { id: "preview", status: "QUEUED", leaseId: null },
      { id: "queued", status: "CANCELLED", leaseId: null },
      { id: "running", status: "CANCELLED", leaseId: null },
    ]);
  } finally {
    db.close();
  }
});

it("invalidates jobs and approvals from the first review protocol without deleting media records", () => {
  const db = new DatabaseSync(":memory:");
  const root = join(process.cwd(), "prisma", "migrations");
  try {
    const migrations = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    const apply = (id: string) => db.exec(readFileSync(join(root, id, "migration.sql"), "utf8"));
    const current = migrations.indexOf("202701010002_clipping_attempt_integrity");
    migrations.slice(0, current).forEach(apply);
    db.exec(`
      INSERT INTO ClippingSource (id,title,localFilePath,fileSha256,rightsAttested,updatedAt)
        VALUES ('source','Fixture','/fixture.mp4','old-sha',true,CURRENT_TIMESTAMP);
      INSERT INTO ClipProject (id,sourceId,transcriptVersionId,title,startMs,endMs,segmentsJson,updatedAt,
        status,humanMeaningVerified,meaningReviewSha256,revision,previewVideoPath,exportVideoPath)
        VALUES ('clip','source','version','Fixture',0,6000,'[]',CURRENT_TIMESTAMP,
            'PREVIEW_QUEUED',true,'legacy-pin',4,'/preview.mp4','/export.mp4');
      INSERT INTO ClipJob (id,type,entityType,entityId,idempotencyKey,inputHash,payload,status,leaseId,updatedAt)
        VALUES ('preview','RENDER_PREVIEW','clip','clip','preview','fixture','{}','RUNNING','old-lease',CURRENT_TIMESTAMP),
          ('recommend','RECOMMEND_CANDIDATES','source','source','recommend','fixture','{}','QUEUED',NULL,CURRENT_TIMESTAMP),
          ('complete','RENDER_FINAL','clip','clip','complete','fixture','{}','SUCCEEDED',NULL,CURRENT_TIMESTAMP);
    `);
    apply(migrations[current]);
    expect(db.prepare("SELECT * FROM ClipProject WHERE id='clip'").get()).toMatchObject({
      status: "DRAFT", revision: 5, humanMeaningVerified: 0, meaningReviewSha256: null,
      previewVideoPath: "/preview.mp4", exportVideoPath: "/export.mp4", exportSourceIdentity: null,
    });
    expect(db.prepare("SELECT id,status,leaseId FROM ClipJob ORDER BY id").all()).toEqual([
      { id: "complete", status: "SUCCEEDED", leaseId: null },
      { id: "preview", status: "CANCELLED", leaseId: null },
      { id: "recommend", status: "CANCELLED", leaseId: null },
    ]);
  } finally { db.close(); }
});

it("keeps legacy submission tracking without granting an artifact binding", () => {
  const db = new DatabaseSync(":memory:");
  const root = join(process.cwd(), "prisma", "migrations");
  const current = "202701010003_submission_artifact_binding";
  const apply = (id: string) => db.exec(readFileSync(join(root, id, "migration.sql"), "utf8"));
  try {
    readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() && entry.name < current)
      .map(entry => entry.name).sort().forEach(apply);
    db.exec(`
      INSERT INTO ClippingSource (id,title,localFilePath,fileSha256,rightsAttested,updatedAt)
        VALUES ('source','Fixture','/fixture.mp4','legacy',true,CURRENT_TIMESTAMP);
      INSERT INTO ClipProject (id,sourceId,transcriptVersionId,title,startMs,endMs,segmentsJson,updatedAt)
        VALUES ('clip','source','version','Fixture',0,6000,'[]',CURRENT_TIMESTAMP);
      INSERT INTO ClipSubmission (id,clipProjectId,platform,approvalStatus,exportRevision,postUrl,eligibleViews,updatedAt)
        VALUES ('slot','clip','TikTok','READY_TO_POST',3,'https://example.com/post',42,CURRENT_TIMESTAMP);
    `);
    apply(current);
    expect(db.prepare("SELECT * FROM ClipSubmission WHERE id='slot'").get()).toMatchObject({
      exportRevision: 3, exportArtifactSha256: null, approvalStatus: "READY_TO_POST",
      postUrl: "https://example.com/post", eligibleViews: 42,
    });
  } finally { db.close(); }
});
