"use client";

import { useActionState, useState, startTransition } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLIPPING_PLATFORMS } from "@/domain/clipping";
import type { FormState } from "@/server/actions";
import { extractCampaignBriefAction, saveCampaignAction } from "@/server/clipping/actions";

export type CampaignFormDefaults = {
  id: string | null;
  name: string;
  brand: string;
  campaignUrl: string;
  niche: string;
  targetPlatforms: string[];
  status: string;
  expiresAt: string;
  rpmDollars: string;
  minPayoutDollars: string;
  maxPayoutPerClipDollars: string;
  totalBudgetDollars: string;
  remainingBudgetDollars: string;
  platformFeePct: string;
  audienceCountries: string;
  eligibilityRules: string;
  minDurationSeconds: number;
  maxDurationSeconds: number;
  requiredHashtags: string;
  requiredDisclosure: string;
  watermarkAssetPath: string;
  brandingNotes: string;
  allowJumpCuts: boolean;
  allowZooms: boolean;
  allowOverlays: boolean;
  allowBackgroundMusic: boolean;
  editingRestrictions: string;
  submissionMode: string;
  submitWindowMinutes: string;
  effortTier: number;
  geoFitScore: number;
  rawBriefText: string;
  briefConfirmed: boolean;
};

export function CampaignEditor({ initial }: { initial: CampaignFormDefaults }) {
  const [values, setValues] = useState<CampaignFormDefaults>(initial);
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState<{ error?: string; info?: string }>({});
  const [unconfirmedFields, setUnconfirmedFields] = useState(false);

  const boundSave = saveCampaignAction.bind(null, initial.id);
  const [state, submit, pending] = useActionState<FormState, FormData>(boundSave, {});

  const update = <K extends keyof CampaignFormDefaults>(key: K, val: CampaignFormDefaults[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const togglePlatform = (platform: string) => {
    setValues((prev) => {
      const has = prev.targetPlatforms.includes(platform);
      const next = has ? prev.targetPlatforms.filter((p) => p !== platform) : [...prev.targetPlatforms, platform];
      return { ...prev, targetPlatforms: next.length ? next : prev.targetPlatforms };
    });
  };

  async function handleExtract() {
    setExtracting(true);
    setExtractMsg({});
    const res = await extractCampaignBriefAction(values.rawBriefText);
    setExtracting(false);
    if (res.error || !res.data) {
      setExtractMsg({ error: res.error ?? "Extraction failed." });
      return;
    }
    const d = res.data;
    setValues((prev) => ({
      ...prev,
      name: d.name || prev.name,
      brand: d.brand || prev.brand,
      niche: d.niche || prev.niche,
      targetPlatforms: d.targetPlatforms.length ? d.targetPlatforms : prev.targetPlatforms,
      rpmDollars: d.rpmUsd !== null ? String(d.rpmUsd) : prev.rpmDollars,
      minPayoutDollars: d.minPayoutUsd !== null ? String(d.minPayoutUsd) : prev.minPayoutDollars,
      maxPayoutPerClipDollars: d.maxPayoutPerClipUsd !== null ? String(d.maxPayoutPerClipUsd) : prev.maxPayoutPerClipDollars,
      totalBudgetDollars: d.totalBudgetUsd !== null ? String(d.totalBudgetUsd) : prev.totalBudgetDollars,
      remainingBudgetDollars: d.remainingBudgetUsd !== null ? String(d.remainingBudgetUsd) : prev.remainingBudgetDollars,
      audienceCountries: d.audienceCountries || prev.audienceCountries,
      eligibilityRules: d.eligibilityRules || prev.eligibilityRules,
      minDurationSeconds: d.minDurationSeconds ?? prev.minDurationSeconds,
      maxDurationSeconds: d.maxDurationSeconds ?? prev.maxDurationSeconds,
      requiredHashtags: d.requiredHashtags || prev.requiredHashtags,
      requiredDisclosure: d.requiredDisclosure || prev.requiredDisclosure,
      brandingNotes: d.brandingNotes || prev.brandingNotes,
      allowJumpCuts: d.allowJumpCuts,
      allowZooms: d.allowZooms,
      allowOverlays: d.allowOverlays,
      allowBackgroundMusic: d.allowBackgroundMusic,
      editingRestrictions: d.editingRestrictions || prev.editingRestrictions,
      submissionMode: d.submissionMode || prev.submissionMode,
      submitWindowMinutes: d.submitWindowMinutes !== null ? String(d.submitWindowMinutes) : prev.submitWindowMinutes,
      effortTier: d.effortTier ?? prev.effortTier,
      expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(d.expiresDate) ? d.expiresDate : prev.expiresAt,
      briefConfirmed: false,
    }));
    setUnconfirmedFields(true);
    setExtractMsg({
      info: d.confidenceNotes
        ? `Extracted fields (unconfirmed): ${d.confidenceNotes}`
        : "Extracted fields populated below. Review every rule carefully before confirming.",
    });
  }

  return (
    <div className="clipping-campaign-layout">
      <div className="section">
        <div className="section-head">
          <h2>AI Brief Extractor (Optional)</h2>
        </div>
        <div className="studio-form">
          <div className="field">
            <label htmlFor="raw-brief-box">Paste raw Content Rewards / campaign brief text</label>
            <textarea
              id="raw-brief-box"
              rows={8}
              value={values.rawBriefText}
              onChange={(e) => update("rawBriefText", e.target.value)}
              placeholder="Paste RPM, payout caps, min/max duration, required hashtags, disclosure, and editing restrictions..."
            />
            <small>Nothing activates until you verify every extracted rule and check Confirm below.</small>
          </div>
          <div className="actions" style={{ marginTop: 10 }}>
            <Button type="button" variant="secondary" disabled={extracting} onClick={handleExtract}>
              {extracting ? <LoaderCircle size={14} className="spinner" aria-hidden /> : <Sparkles size={14} aria-hidden />}
              Extract Fields
            </Button>
          </div>
          {extractMsg.error && <p role="alert" className="form-error">{extractMsg.error}</p>}
          {extractMsg.info && <p role="status" className="form-success">{extractMsg.info}</p>}
        </div>
      </div>

      <form
        className="studio-form"
        action={submit}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => submit(data));
        }}
      >
        {unconfirmedFields && !values.briefConfirmed && (
          <div className="notice" role="status">
            <strong className="priority-high">Unconfirmed AI-extracted rules:</strong> Review RPM, payout caps, duration limits, and restrictions before activating.
          </div>
        )}
        <input type="hidden" name="rawBriefText" value={values.rawBriefText} />
        <fieldset disabled={pending} aria-busy={pending}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="c-name">Campaign name</label>
              <input id="c-name" name="name" required value={values.name} onChange={(e) => update("name", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-brand">Brand / creator</label>
              <input id="c-brand" name="brand" required value={values.brand} onChange={(e) => update("brand", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-url">Campaign URL</label>
              <input id="c-url" name="campaignUrl" type="url" value={values.campaignUrl} onChange={(e) => update("campaignUrl", e.target.value)} placeholder="https://whop.com/..." />
            </div>
            <div className="field">
              <label htmlFor="c-niche">Niche</label>
              <input id="c-niche" name="niche" value={values.niche} onChange={(e) => update("niche", e.target.value)} placeholder="Business podcast, gaming, creator tech" />
            </div>
            <div className="field">
              <label htmlFor="c-status">Status</label>
              <select id="c-status" name="status" value={values.status} onChange={(e) => update("status", e.target.value)}>
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="EXPIRED">Expired</option>
                <option value="EXHAUSTED">Exhausted</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-expires">Expires on</label>
              <input id="c-expires" name="expiresAt" type="date" value={values.expiresAt} onChange={(e) => update("expiresAt", e.target.value)} />
            </div>

            <fieldset className="checks wide">
              <legend>Target platforms</legend>
              {CLIPPING_PLATFORMS.map((platform) => (
                <label key={platform}>
                  <input
                    type="checkbox"
                    name="targetPlatforms"
                    value={platform}
                    checked={values.targetPlatforms.includes(platform)}
                    onChange={() => togglePlatform(platform)}
                  />{" "}
                  {platform}
                </label>
              ))}
            </fieldset>

            <div className="field">
              <label htmlFor="c-rpm">Effective RPM (USD / 1k views)</label>
              <input id="c-rpm" name="rpmDollars" type="number" step="0.01" min="0" value={values.rpmDollars} onChange={(e) => update("rpmDollars", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-minpay">Min payout per clip (USD)</label>
              <input id="c-minpay" name="minPayoutDollars" type="number" step="0.01" min="0" value={values.minPayoutDollars} onChange={(e) => update("minPayoutDollars", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-maxpay">Max payout per clip (USD)</label>
              <input id="c-maxpay" name="maxPayoutPerClipDollars" type="number" step="0.01" min="0" value={values.maxPayoutPerClipDollars} onChange={(e) => update("maxPayoutPerClipDollars", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-fee">Platform / withdrawal fee (%)</label>
              <input id="c-fee" name="platformFeePct" type="number" step="0.1" min="0" max="50" value={values.platformFeePct} onChange={(e) => update("platformFeePct", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-budget">Total budget pool (USD)</label>
              <input id="c-budget" name="totalBudgetDollars" type="number" step="1" min="0" value={values.totalBudgetDollars} onChange={(e) => update("totalBudgetDollars", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-rembudget">Remaining budget (USD)</label>
              <input id="c-rembudget" name="remainingBudgetDollars" type="number" step="1" min="0" value={values.remainingBudgetDollars} onChange={(e) => update("remainingBudgetDollars", e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="c-mindur">Min duration (seconds)</label>
              <input id="c-mindur" name="minDurationSeconds" type="number" min="5" max="300" value={values.minDurationSeconds} onChange={(e) => update("minDurationSeconds", Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="c-maxdur">Max duration (seconds)</label>
              <input id="c-maxdur" name="maxDurationSeconds" type="number" min="5" max="600" value={values.maxDurationSeconds} onChange={(e) => update("maxDurationSeconds", Number(e.target.value))} />
            </div>

            <div className="field">
              <label htmlFor="c-submode">Submission mode</label>
              <select id="c-submode" name="submissionMode" value={values.submissionMode} onChange={(e) => update("submissionMode", e.target.value)}>
                <option value="POST_THEN_SUBMIT">Post then submit link</option>
                <option value="DRAFT_APPROVAL_FIRST">Draft approval first</option>
                <option value="OWNED_REPURPOSE">Owned channel repurpose</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-window">Submit deadline (minutes after post)</label>
              <input id="c-window" name="submitWindowMinutes" type="number" min="1" max="10080" value={values.submitWindowMinutes} onChange={(e) => update("submitWindowMinutes", e.target.value)} placeholder="e.g. 30" />
            </div>
            <div className="field">
              <label htmlFor="c-effort">Effort tier</label>
              <select id="c-effort" name="effortTier" value={values.effortTier} onChange={(e) => update("effortTier", Number(e.target.value))}>
                <option value={1}>1 — Low (talking head auto-crop)</option>
                <option value={2}>2 — Medium (standard edit + checks)</option>
                <option value={3}>3 — High (strict custom assets / framing)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-geo">Audience geo fit (0.25–1.0)</label>
              <input id="c-geo" name="geoFitScore" type="number" step="0.05" min="0.25" max="1" value={values.geoFitScore} onChange={(e) => update("geoFitScore", Number(e.target.value))} />
            </div>

            <div className="field">
              <label htmlFor="c-tags">Required hashtags</label>
              <input id="c-tags" name="requiredHashtags" value={values.requiredHashtags} onChange={(e) => update("requiredHashtags", e.target.value)} placeholder="#brand #topic" />
            </div>
            <div className="field">
              <label htmlFor="c-disc">Required disclosure</label>
              <input id="c-disc" name="requiredDisclosure" value={values.requiredDisclosure} onChange={(e) => update("requiredDisclosure", e.target.value)} placeholder="#ad" />
            </div>
            <div className="field wide">
              <label htmlFor="c-countries">Audience countries / eligibility rules</label>
              <input id="c-countries" name="audienceCountries" value={values.audienceCountries} onChange={(e) => update("audienceCountries", e.target.value)} placeholder="US, UK, CA, AU" />
            </div>
            <div className="field wide">
              <label htmlFor="c-wm">Watermark PNG path (optional)</label>
              <input id="c-wm" name="watermarkAssetPath" value={values.watermarkAssetPath} onChange={(e) => update("watermarkAssetPath", e.target.value)} placeholder="E:\\clipping\\assets\\watermark.png" />
            </div>

            <fieldset className="checks wide">
              <legend>Editing permissions</legend>
              <label>
                <input type="checkbox" name="allowJumpCuts" checked={values.allowJumpCuts} onChange={(e) => update("allowJumpCuts", e.target.checked)} /> Allow jump cuts
              </label>
              <label>
                <input type="checkbox" name="allowZooms" checked={values.allowZooms} onChange={(e) => update("allowZooms", e.target.checked)} /> Allow zooms
              </label>
              <label>
                <input type="checkbox" name="allowOverlays" checked={values.allowOverlays} onChange={(e) => update("allowOverlays", e.target.checked)} /> Allow text overlays
              </label>
              <label>
                <input type="checkbox" name="allowBackgroundMusic" checked={values.allowBackgroundMusic} onChange={(e) => update("allowBackgroundMusic", e.target.checked)} /> Allow background music
              </label>
            </fieldset>

            <div className="field wide">
              <label htmlFor="c-elig">Eligibility notes</label>
              <textarea id="c-elig" name="eligibilityRules" value={values.eligibilityRules} onChange={(e) => update("eligibilityRules", e.target.value)} />
            </div>
            <div className="field wide">
              <label htmlFor="c-rest">Editing restrictions</label>
              <textarea id="c-rest" name="editingRestrictions" value={values.editingRestrictions} onChange={(e) => update("editingRestrictions", e.target.value)} />
            </div>
            <div className="field wide">
              <label htmlFor="c-brandnotes">Branding / watermark notes</label>
              <textarea id="c-brandnotes" name="brandingNotes" value={values.brandingNotes} onChange={(e) => update("brandingNotes", e.target.value)} />
            </div>

            <label className="check wide">
              <input
                type="checkbox"
                name="confirmBrief"
                checked={values.briefConfirmed}
                onChange={(e) => update("briefConfirmed", e.target.checked)}
              />
              <span>
                <strong>I reviewed and confirm these campaign rules</strong> (required before exporting clips or activating campaign)
              </span>
            </label>
          </div>
          <Button variant="primary" type="submit">
            {pending && <LoaderCircle size={14} className="spinner" aria-hidden />}
            {initial.id ? "Save campaign" : "Create campaign"}
          </Button>
        </fieldset>
        {state.error && <p role="alert" className="form-error">{state.error}</p>}
        {state.success && <p role="status" className="form-success">{state.success}</p>}
      </form>
    </div>
  );
}
