import { Field, StudioForm } from "@/components/form";
import { Heading, Section } from "@/components/ui";
import { ingestSourceAction } from "@/server/clipping/actions";
import { getAllowedSourceRoots } from "@/server/clipping/paths";
import { db } from "@/server/db";

export default async function NewSourcePage() {
  const [campaigns, channels, allowedRoots] = await Promise.all([
    db.clippingCampaign.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, brand: true } }),
    db.channel.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getAllowedSourceRoots(),
  ]);

  return (
    <>
      <Heading
        title="Ingest source video"
        parent={{ href: "/clipping/sources", label: "Sources & Candidates" }}
        description="Register an authorized local video file for non-destructive probing, 16 kHz WAV extraction, and Faster Whisper transcription."
      />
      <Section title="Source registration" className="form-section">
        <p className="section-note">
          Allowed directories: <code>{allowedRoots.join(" | ")}</code>
        </p>
        <StudioForm action={ingestSourceAction} label="Queue probe & transcription">
          <div className="form-grid">
            <Field name="title" label="Source title" required wide placeholder="Podcast Ep 42 — Founder Interview" />
            <Field
              name="localFilePath"
              label="Absolute local file path"
              required
              wide
              placeholder={`${allowedRoots[0]}\\source.mp4`}
              hint="File is opened read-only forever; extracted WAVs and exports go into your private media root."
            />
            <Field
              name="originType"
              label="Origin type"
              value="CAMPAIGN_AUTHORIZED"
              options={[
                ["CAMPAIGN_AUTHORIZED", "Campaign authorized footage"],
                ["OWNED_CHANNEL", "Owned studio channel"],
              ]}
            />
            <Field
              name="defaultCampaignId"
              label="Linked campaign (optional)"
              options={[
                ["", "None"],
                ...campaigns.map((c) => [c.id, `${c.name} (${c.brand})`] as const),
              ]}
            />
            <Field
              name="channelId"
              label="Owned channel (if applicable)"
              options={[["", "None"], ...channels.map((ch) => [ch.id, ch.name] as const)]}
            />
            <Field name="creatorAttribution" label="Creator attribution" placeholder="Creator / Show name" />
            <Field name="sourceUrl" label="Source URL (optional)" type="url" wide placeholder="https://youtube.com/watch?v=..." />

            <label className="check wide">
              <input type="checkbox" name="autoRecommend" value="1" defaultChecked />
              Automatically rank highlight candidates after transcription finishes
            </label>

            <label className="check wide">
              <input type="checkbox" name="rightsAttested" value="1" required />
              <strong>I confirm this footage is authorized by the campaign brief or owned by our studio.</strong>
            </label>
          </div>
        </StudioForm>
      </Section>
    </>
  );
}
