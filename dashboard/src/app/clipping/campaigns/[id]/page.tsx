import { notFound } from "next/navigation";
import { Heading, Section } from "@/components/ui";
import { computeCampaignPriority, splitCsv } from "@/domain/clipping";
import { CampaignEditor } from "@/features/clipping/campaign-editor";
import { db } from "@/server/db";

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await db.clippingCampaign.findUnique({ where: { id } });
  if (!campaign) notFound();

  const rank = computeCampaignPriority(campaign);
  return (
    <>
      <Heading
        title={campaign.name}
        parent={{ href: "/clipping/campaigns", label: "Campaigns" }}
        description={`${campaign.brand} · Priority score ${rank.score.toFixed(2)} (RPM $${rank.rpmUsd.toFixed(2)} × Budget ${rank.budgetHealthFactor} × Geo ${rank.geoFitFactor} × Approval ${rank.approvalFrictionFactor} ÷ Effort ${rank.effortMultiplier})`}
      />
      {!campaign.briefConfirmedAt && (
        <div className="notice" role="status">
          <strong className="priority-high">Unconfirmed campaign rules:</strong> Clips linked to this campaign cannot render final exports until you check confirmation and save.
        </div>
      )}
      <Section title="Campaign rules & brief">
        <CampaignEditor
          initial={{
            id: campaign.id,
            name: campaign.name,
            brand: campaign.brand,
            campaignUrl: campaign.campaignUrl,
            niche: campaign.niche,
            targetPlatforms: splitCsv(campaign.targetPlatforms),
            status: campaign.status,
            expiresAt: campaign.expiresAt ? campaign.expiresAt.toISOString().slice(0, 10) : "",
            rpmDollars: (campaign.rpmCents / 100).toFixed(2),
            minPayoutDollars: (campaign.minPayoutCents / 100).toFixed(2),
            maxPayoutPerClipDollars: campaign.maxPayoutPerClipCents !== null ? (campaign.maxPayoutPerClipCents / 100).toFixed(2) : "",
            totalBudgetDollars: campaign.totalBudgetCents !== null ? String(campaign.totalBudgetCents / 100) : "",
            remainingBudgetDollars: campaign.remainingBudgetCents !== null ? String(campaign.remainingBudgetCents / 100) : "",
            platformFeePct: String(campaign.platformFeeBps / 100),
            audienceCountries: campaign.audienceCountries,
            eligibilityRules: campaign.eligibilityRules,
            minDurationSeconds: Math.round(campaign.minDurationMs / 1000),
            maxDurationSeconds: Math.round(campaign.maxDurationMs / 1000),
            requiredHashtags: campaign.requiredHashtags,
            requiredDisclosure: campaign.requiredDisclosure,
            watermarkAssetPath: campaign.watermarkAssetPath,
            brandingNotes: campaign.brandingNotes,
            allowJumpCuts: campaign.allowJumpCuts,
            allowZooms: campaign.allowZooms,
            allowOverlays: campaign.allowOverlays,
            allowBackgroundMusic: campaign.allowBackgroundMusic,
            editingRestrictions: campaign.editingRestrictions,
            submissionMode: campaign.submissionMode,
            submitWindowMinutes: campaign.submitWindowMinutes !== null ? String(campaign.submitWindowMinutes) : "",
            effortTier: campaign.effortTier,
            geoFitScore: campaign.geoFitScore,
            rawBriefText: campaign.rawBriefText,
            briefConfirmed: Boolean(campaign.briefConfirmedAt),
          }}
        />
      </Section>
    </>
  );
}
