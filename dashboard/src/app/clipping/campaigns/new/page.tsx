import { Heading } from "@/components/ui";
import { CampaignEditor } from "@/features/clipping/campaign-editor";

export default function NewCampaignPage() {
  return (
    <>
      <Heading
        title="New clipping campaign"
        parent={{ href: "/clipping/campaigns", label: "Campaigns" }}
        description="Paste a raw campaign brief for optional AI extraction, or enter every payout and compliance rule manually."
      />
      <CampaignEditor
        initial={{
          id: null,
          name: "",
          brand: "",
          campaignUrl: "",
          niche: "",
          targetPlatforms: ["TikTok", "Instagram", "YouTube"],
          status: "DRAFT",
          expiresAt: "",
          rpmDollars: "1.50",
          minPayoutDollars: "0",
          maxPayoutPerClipDollars: "",
          totalBudgetDollars: "",
          remainingBudgetDollars: "",
          platformFeePct: "0",
          audienceCountries: "",
          eligibilityRules: "",
          minDurationSeconds: 15,
          maxDurationSeconds: 60,
          requiredHashtags: "",
          requiredDisclosure: "#ad",
          watermarkAssetPath: "",
          brandingNotes: "",
          allowJumpCuts: true,
          allowZooms: true,
          allowOverlays: true,
          allowBackgroundMusic: false,
          editingRestrictions: "",
          submissionMode: "POST_THEN_SUBMIT",
          submitWindowMinutes: "30",
          effortTier: 2,
          geoFitScore: 1.0,
          rawBriefText: "",
          briefConfirmed: false,
        }}
      />
    </>
  );
}
