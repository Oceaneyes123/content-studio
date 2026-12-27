import Link from "next/link";
import { Field, StudioForm } from "@/components/form";
import { Empty, Heading, Section } from "@/components/ui";
import {
  APPROVAL_STATUS_LABELS,
  CLIPPING_PLATFORMS,
  computeSubmissionCountdown,
  formatCents,
} from "@/domain/clipping";
import { CopyPackButton } from "@/features/clipping/copy-pack-button";
import { createSubmissionAction, updateSubmissionAction } from "@/server/clipping/actions";
import { db } from "@/server/db";

export default async function SubmissionsPage() {
  const [submissions, clips] = await Promise.all([
    db.clipSubmission.findMany({
      include: {
        clipProject: true,
        campaign: true,
      },
      orderBy: [{ approvalStatus: "asc" }, { submitDeadlineAt: "asc" }, { updatedAt: "desc" }],
    }),
    db.clipProject.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, activeEditSeconds: true },
    }),
  ]);

  const urgent = submissions
    .filter((s) => s.approvalStatus === "POSTED_UNSUBMITTED")
    .map((s) => ({ sub: s, countdown: computeSubmissionCountdown(s.submitDeadlineAt) }));

  const estimatedUnsettledCents = submissions
    .filter((s) => !["SETTLED", "REJECTED", "APPROVED"].includes(s.approvalStatus))
    .reduce((sum, s) => sum + Math.max(0, s.estimatedGrossCents - s.estimatedFeeCents), 0);
  const pendingApprovedCents = submissions
    .filter((s) => s.approvalStatus === "APPROVED")
    .reduce((sum, s) => sum + Math.max(0, s.estimatedGrossCents - s.estimatedFeeCents), 0);
  const settledNetCents = submissions
    .filter((s) => s.approvalStatus === "SETTLED")
    .reduce((sum, s) => sum + Math.max(0, s.settledPayoutCents - s.settledFeeCents), 0);

  const totalActiveHours =
    clips.reduce((sum, c) => sum + Math.max(0, c.activeEditSeconds), 0) / 3600;
  const effectiveHourlyCents =
    totalActiveHours > 0 ? Math.round((settledNetCents + pendingApprovedCents) / totalActiveHours) : null;

  return (
    <>
      <Heading
        title="Submissions & Earnings"
        description="Track manual posts, Content Rewards submit deadlines, eligible views, and settled cash payouts separately from estimates."
      />

      {urgent.length > 0 && (
        <div className="notice warning-text" role="alert">
          <strong>Urgent — {urgent.length} posted clip(s) missing campaign submission URL:</strong>{" "}
          {urgent.map(({ sub, countdown }, i) => (
            <span key={sub.id}>
              {i > 0 && " · "}
              {sub.clipProject.title} ({sub.platform}) {countdown ? `— ${countdown.label}` : ""}
            </span>
          ))}
        </div>
      )}

      <Section title="Financial ledger (strict separation)">
        <dl className="analytics-metrics">
          <div>
            <dt>Estimated Unsettled</dt>
            <dd>{formatCents(estimatedUnsettledCents)}</dd>
            <dd>Projected net from eligible views</dd>
          </div>
          <div>
            <dt>Pending Approved</dt>
            <dd>{formatCents(pendingApprovedCents)}</dd>
            <dd>Approved, awaiting payout</dd>
          </div>
          <div>
            <dt>Settled Net Payouts</dt>
            <dd>{formatCents(settledNetCents)}</dd>
            <dd>Actual received cash</dd>
          </div>
          <div>
            <dt>Effective $/Active Hour</dt>
            <dd>{effectiveHourlyCents !== null ? formatCents(effectiveHourlyCents) : "—"}</dd>
            <dd>Approved + settled / edit hrs</dd>
          </div>
        </dl>
      </Section>

      <Section title="Add platform submission slot" className="form-section">
        {!clips.length ? (
          <Empty title="No clips yet" detail="Approve a candidate into the review queue first." />
        ) : (
          <StudioForm action={createSubmissionAction} label="Add submission">
            <div className="form-grid">
              <Field name="clipProjectId" label="Clip" required options={clips.map((c) => [c.id, c.title] as const)} />
              <Field name="platform" label="Platform" required options={CLIPPING_PLATFORMS.map((p) => [p, p] as const)} />
              <Field name="accountHandle" label="Account handle" placeholder="@yourhandle" />
              <Field name="notes" label="Notes" placeholder="Optional" />
            </div>
          </StudioForm>
        )}
      </Section>

      <Section title={`Tracked submissions (${submissions.length})`}>
        {!submissions.length ? (
          <Empty title="No submissions tracked yet" detail="Add a platform slot above or send an exported clip from the workbench." />
        ) : (
          <div>
            {submissions.map((sub) => {
              const countdown = sub.approvalStatus === "POSTED_UNSUBMITTED" ? computeSubmissionCountdown(sub.submitDeadlineAt) : null;
              const copyBlock = [sub.clipProject.suggestedCaption, sub.clipProject.suggestedHashtags, sub.clipProject.disclosureText]
                .filter(Boolean)
                .join("\n\n");
              return (
                <details key={sub.id} className="source-entry" open={sub.approvalStatus === "POSTED_UNSUBMITTED"}>
                  <summary>
                    <Link href={`/clipping/clips/${sub.clipProjectId}`}>{sub.clipProject.title}</Link>
                    <small>
                      {sub.platform} · {APPROVAL_STATUS_LABELS[sub.approvalStatus] ?? sub.approvalStatus}
                      {countdown && <span className="priority-high"> · {countdown.label}</span>}
                      {" · "}Est: {formatCents(Math.max(0, sub.estimatedGrossCents - sub.estimatedFeeCents))}
                      {" · "}Settled: {formatCents(Math.max(0, sub.settledPayoutCents - sub.settledFeeCents))}
                    </small>
                  </summary>
                  <div className="actions" style={{ marginTop: 8 }}>
                    <CopyPackButton text={copyBlock} />
                    {sub.clipProject.exportVideoPath && (
                      <a className="button secondary" href={`/api/clipping/media/export/${sub.clipProjectId}`} download>
                        Download 1080p MP4
                      </a>
                    )}
                  </div>
                  <StudioForm action={updateSubmissionAction} label="Update submission">
                    <input type="hidden" name="submissionId" value={sub.id} />
                    <div className="form-grid">
                      <Field
                        name="approvalStatus"
                        label="Approval status"
                        value={sub.approvalStatus}
                        options={Object.entries(APPROVAL_STATUS_LABELS)}
                      />
                      <Field name="accountHandle" label="Account handle" value={sub.accountHandle} />
                      <Field name="postUrl" label="Public post URL" type="url" value={sub.postUrl} wide placeholder="https://www.tiktok.com/@..." />
                      <Field name="campaignSubmitUrl" label="Content Rewards submission URL" type="url" value={sub.campaignSubmitUrl} wide />
                      <Field name="organicViews" label="Organic views" type="number" value={Number(sub.organicViews)} />
                      <Field name="eligibleViews" label="Eligible views" type="number" value={Number(sub.eligibleViews)} />
                      <Field name="likes" label="Likes" type="number" value={Number(sub.likes)} />
                      <Field name="comments" label="Comments" type="number" value={Number(sub.comments)} />
                      <Field name="shares" label="Shares" type="number" value={Number(sub.shares)} />
                      <Field name="settledPayoutDollars" label="Settled payout (USD)" type="number" value={(sub.settledPayoutCents / 100).toFixed(2)} />
                      <Field name="settledFeeDollars" label="Settled fees (USD)" type="number" value={(sub.settledFeeCents / 100).toFixed(2)} />
                      <Field name="payoutReference" label="Payout reference" value={sub.payoutReference} />
                      <Field name="rejectionReason" label="Rejection reason" value={sub.rejectionReason} wide />
                      <label className="check">
                        <input type="checkbox" name="markPostedNow" value="1" /> Stamp posted now (starts deadline timer)
                      </label>
                      <label className="check">
                        <input type="checkbox" name="markSubmittedNow" value="1" /> Stamp submitted now
                      </label>
                      <label className="check">
                        <input type="checkbox" name="markSettledNow" value="1" /> Stamp settled now
                      </label>
                    </div>
                  </StudioForm>
                </details>
              );
            })}
          </div>
        )}
      </Section>
    </>
  );
}
