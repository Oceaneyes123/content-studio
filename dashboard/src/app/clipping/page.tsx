import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { ActionLink, ActivityList, Empty, Heading, Section } from "@/components/ui";
import {
  CAMPAIGN_STATUS_LABELS,
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  computeCampaignPriority,
  computeSubmissionCountdown,
  formatCents,
} from "@/domain/clipping";
import { shortDate } from "@/domain/format";
import { db } from "@/server/db";

export default async function ClippingOverviewPage() {
  const [campaigns, sourceCount, candidateCount, clipCount, activeJobs, submissions, recentActivity] =
    await Promise.all([
      db.clippingCampaign.findMany({ orderBy: { updatedAt: "desc" } }),
      db.clippingSource.count(),
      db.clipCandidate.count({ where: { status: "SUGGESTED" } }),
      db.clipProject.count({ where: { status: { not: "ARCHIVED" } } }),
      db.clipJob.findMany({
        where: { status: { in: ["QUEUED", "CLAIMED", "RUNNING", "FAILED"] } },
        orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
        take: 6,
      }),
      db.clipSubmission.findMany({
        include: { clipProject: { select: { title: true } } },
        orderBy: { updatedAt: "desc" },
      }),
      db.activityLog.findMany({
        where: { entity: { in: ["clippingCampaign", "clippingSource", "clipProject"] } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

  const rankedCampaigns = campaigns
    .map((c) => ({ campaign: c, rank: computeCampaignPriority(c) }))
    .sort((a, b) => b.rank.score - a.rank.score)
    .slice(0, 5);

  const urgentSubmissions = submissions
    .filter((s) => s.approvalStatus === "POSTED_UNSUBMITTED")
    .map((s) => ({ submission: s, countdown: computeSubmissionCountdown(s.submitDeadlineAt) }));

  const estimatedUnsettledCents = submissions
    .filter((s) => !["SETTLED", "REJECTED", "APPROVED"].includes(s.approvalStatus))
    .reduce((sum, s) => sum + Math.max(0, s.estimatedGrossCents - s.estimatedFeeCents), 0);
  const pendingApprovedCents = submissions
    .filter((s) => s.approvalStatus === "APPROVED")
    .reduce((sum, s) => sum + Math.max(0, s.estimatedGrossCents - s.estimatedFeeCents), 0);
  const settledNetCents = submissions
    .filter((s) => s.approvalStatus === "SETTLED")
    .reduce((sum, s) => sum + Math.max(0, s.settledPayoutCents - s.settledFeeCents), 0);

  return (
    <>
      <Heading
        title="Clipping Studio"
        description="Campaign desk, local Faster Whisper candidate mining, active-speaker framing, compliance review, and payout tracking."
        actions={
          <>
            <ActionLink href="/clipping/sources/new" icon={Upload}>
              Ingest source
            </ActionLink>
            <ActionLink href="/clipping/campaigns/new" primary icon={Plus}>
              New campaign
            </ActionLink>
          </>
        }
      />

      {urgentSubmissions.length > 0 && (
        <div className="notice warning-text" role="alert">
          <strong>{urgentSubmissions.length} posted clip(s) awaiting campaign link submission:</strong>{" "}
          {urgentSubmissions.slice(0, 3).map(({ submission, countdown }, i) => (
            <span key={submission.id}>
              {i > 0 && " · "}
              <Link className="analytics-link" href="/clipping/submissions">
                {submission.clipProject.title} ({submission.platform})
              </Link>
              {countdown && ` — ${countdown.label}`}
            </span>
          ))}
        </div>
      )}

      <Section title="Funnel & payout snapshot">
        <dl className="analytics-metrics">
          <div>
            <dt>Campaigns</dt>
            <dd>{campaigns.length}</dd>
            <dd>{campaigns.filter((c) => c.status === "ACTIVE").length} active</dd>
          </div>
          <div>
            <dt>Sources</dt>
            <dd>{sourceCount}</dd>
            <dd>{candidateCount} suggested clips</dd>
          </div>
          <div>
            <dt>Review queue</dt>
            <dd>{clipCount}</dd>
            <dd>{activeJobs.filter((j) => j.status === "QUEUED" || j.status === "RUNNING").length} jobs active</dd>
          </div>
          <div>
            <dt>Estimated unsettled</dt>
            <dd>{formatCents(estimatedUnsettledCents)}</dd>
            <dd>Projected net</dd>
          </div>
          <div>
            <dt>Pending approved</dt>
            <dd>{formatCents(pendingApprovedCents)}</dd>
            <dd>Awaiting settlement</dd>
          </div>
          <div>
            <dt>Settled net payouts</dt>
            <dd>{formatCents(settledNetCents)}</dd>
            <dd>Received cash</dd>
          </div>
        </dl>
      </Section>

      <div className="overview-grid">
        <Section title="Top-ranked campaigns" link={{ href: "/clipping/campaigns", label: "All campaigns" }}>
          {!rankedCampaigns.length ? (
            <Empty
              title="No clipping campaigns yet"
              detail="Paste a Content Rewards brief or create one manually to rank RPM vs effort."
              action={<ActionLink href="/clipping/campaigns/new" primary>New campaign</ActionLink>}
            />
          ) : (
            <ul className="data-list">
              {rankedCampaigns.map(({ campaign, rank }) => (
                <li key={campaign.id}>
                  <div className="row-main">
                    <Link href={`/clipping/campaigns/${campaign.id}`}>{campaign.name}</Link>
                    <small>
                      {campaign.brand} · {CAMPAIGN_STATUS_LABELS[campaign.status] ?? campaign.status}
                      {!campaign.briefConfirmedAt && " · Unconfirmed"}
                    </small>
                  </div>
                  <span className="row-status" title="Deterministic EV / effort priority score">
                    Score {rank.score.toFixed(2)}
                    <small>{formatCents(campaign.rpmCents)}/1k</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Worker queue" link={{ href: "/clipping/settings", label: "Worker setup" }}>
          {!activeJobs.length ? (
            <Empty
              title="Queue is idle"
              detail="Run python -m clipping.worker to process probes, Faster Whisper ASR, framing, and renders."
            />
          ) : (
            <ul className="data-list">
              {activeJobs.map((job) => (
                <li key={job.id}>
                  <div className="row-main">
                    <Link href={job.entityType === "source" ? `/clipping/sources/${job.entityId}` : `/clipping/clips/${job.entityId}`}>
                      {JOB_TYPE_LABELS[job.type] ?? job.type}
                    </Link>
                    <small>{job.errorSanitized || job.stageLabel || "Waiting for worker"}</small>
                  </div>
                  <span className={`row-status ${job.status === "FAILED" ? "warning-text" : ""}`}>
                    {JOB_STATUS_LABELS[job.status] ?? job.status}
                    <small>{job.progressPct}%</small>
                  </span>
                  <time dateTime={job.createdAt.toISOString()}>{shortDate(job.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Recent clipping activity">
        <ActivityList items={recentActivity} />
      </Section>
    </>
  );
}
