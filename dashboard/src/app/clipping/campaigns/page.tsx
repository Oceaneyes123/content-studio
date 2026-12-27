import Link from "next/link";
import { Plus } from "lucide-react";
import { ActionLink, Empty, Heading, Section } from "@/components/ui";
import {
  CAMPAIGN_STATUS_LABELS,
  computeCampaignPriority,
  formatCents,
  splitCsv,
} from "@/domain/clipping";
import { shortDate } from "@/domain/format";
import { db } from "@/server/db";

export default async function CampaignsPage() {
  const campaigns = await db.clippingCampaign.findMany({
    include: { _count: { select: { candidates: true, clips: true, submissions: true } } },
    orderBy: { updatedAt: "desc" },
  });

  const ranked = campaigns
    .map((campaign) => ({ campaign, rank: computeCampaignPriority(campaign) }))
    .sort((a, b) => b.rank.score - a.rank.score);

  return (
    <>
      <Heading
        title="Campaigns"
        description="Rank Content Rewards and owned-repurpose campaigns by deterministic expected return vs effort."
        actions={<ActionLink href="/clipping/campaigns/new" primary icon={Plus}>New campaign</ActionLink>}
      />

      <Section title="Campaign ranking ledger">
        {!ranked.length ? (
          <Empty
            title="No campaigns added yet"
            detail="Paste a raw Whop Content Rewards brief to extract rules or add one manually."
            action={<ActionLink href="/clipping/campaigns/new" primary>New campaign</ActionLink>}
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Brand / Campaign</th>
                  <th>Platforms</th>
                  <th>Effective RPM</th>
                  <th>Min / Max</th>
                  <th>Budget left</th>
                  <th>Submit rule</th>
                  <th>Effort</th>
                  <th>Expiry</th>
                  <th>Priority Score</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map(({ campaign: c, rank }) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/clipping/campaigns/${c.id}`}>{c.name}</Link>
                      <small>
                        {c.brand} · {CAMPAIGN_STATUS_LABELS[c.status] ?? c.status}
                        {!c.briefConfirmedAt && <span className="priority-high"> · Unconfirmed</span>}
                      </small>
                    </td>
                    <td>{splitCsv(c.targetPlatforms).map((p) => p.slice(0, 2).toUpperCase()).join(", ")}</td>
                    <td>{formatCents(c.rpmCents)}/1k</td>
                    <td>
                      {formatCents(c.minPayoutCents)} / {c.maxPayoutPerClipCents ? formatCents(c.maxPayoutPerClipCents) : "No cap"}
                    </td>
                    <td>{rank.budgetRemainingPct !== null ? `${rank.budgetRemainingPct}%` : "—"}</td>
                    <td>
                      {c.submissionMode === "DRAFT_APPROVAL_FIRST"
                        ? "Prior draft"
                        : c.submissionMode === "OWNED_REPURPOSE"
                          ? "Owned"
                          : c.submitWindowMinutes
                            ? `Within ${c.submitWindowMinutes}m`
                            : "Post & submit"}
                    </td>
                    <td>{c.effortTier === 1 ? "Low" : c.effortTier === 2 ? "Med" : "High"}</td>
                    <td>{c.expiresAt ? shortDate(c.expiresAt) : "—"}</td>
                    <td
                      title={`RPM $${rank.rpmUsd.toFixed(2)} × Budget(${rank.budgetHealthFactor}) × Geo(${rank.geoFitFactor}) × Approval(${rank.approvalFrictionFactor}) ÷ Effort(${rank.effortMultiplier})`}
                    >
                      <strong>{rank.score.toFixed(2)}</strong>
                      <small>{c._count.clips} clips · {c._count.submissions} subs</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
