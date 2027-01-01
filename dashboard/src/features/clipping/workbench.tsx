"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, LoaderCircle, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClipContextPanel } from "./context-panel";
import { reviewInput, reviewKey, reviewSegments } from "@/domain/clip-review";
import type { ContextResult } from "@/server/clipping/review";
import {
  CAPTION_TEMPLATES,
  FRAMING_MODES,
  evaluateClipCompliance,
  formatDurationSeconds,
  formatMs,
} from "@/domain/clipping";
import type { FormState } from "@/server/actions";
import {
  approveAndExportClipAction,
  createDefaultSubmissionsForClipAction,
  saveClipEditsAction,
} from "@/server/clipping/actions";

export type WorkbenchWord = {
  index: number;
  word: string;
  startMs: number;
  endMs: number;
};

export type WorkbenchClipData = {
  id: string;
  sourceId: string;
  sourceAuthorized: boolean;
  title: string;
  startMs: number;
  endMs: number;
  segmentsJson: unknown;
  framingMode: string;
  detectedCenterX: number | null;
  manualCropX: number;
  captionTemplate: string;
  captionOverrides: Record<string, string>;
  hookBannerText: string;
  denoiseAudio: boolean;
  targetLufs: number;
  suggestedTitle: string;
  suggestedCaption: string;
  suggestedHashtags: string;
  disclosureText: string;
  humanMeaningVerified: boolean;
  previewRevision: number;
  previewCurrent: boolean;
  previewAvailable: boolean;
  exportAvailable: boolean;
  exportRevision: number;
  submissionReady: boolean;
  exportSha256: string;
  watermarkExists: boolean;
  status: string;
  revision: number;
  renderInputSha256: string;
  campaign: {
    id: string;
    name: string;
    status: string;
    expiresAt: string | null;
    briefConfirmedAt: string | null;
    minDurationMs: number;
    maxDurationMs: number;
    allowJumpCuts: boolean;
    allowOverlays: boolean;
    allowBackgroundMusic: boolean;
    requiredHashtags: string;
    requiredDisclosure: string;
    watermarkAssetPath: string;
    submissionMode: string;
  } | null;
};

type WorkbenchProps = {
  clip: WorkbenchClipData;
  words: WorkbenchWord[];
  initialContext: ContextResult;
};

export function ClipWorkbench(props: WorkbenchProps) {
  const { clip } = props;
  const [base, setBase] = useState(props);
  const [saveState, saveSubmit, saving] = useActionState(
    saveClipEditsAction.bind(null, clip.id),
    {},
  );
  const revisionChanged = base.clip.revision !== clip.revision;
  if (revisionChanged && "revision" in saveState && saveState.revision === clip.revision) {
    setBase(props);
  }
  const editorProps = revisionChanged ? base : props;
  return <>
    {revisionChanged && <div className="notice" role="alert">
      Revision {clip.revision} is available. Your draft still uses revision {base.clip.revision}.
      Copy your unsaved edits before loading the latest revision.
      <Button type="button" variant="secondary" onClick={() => {
        if (window.confirm("Discard the local draft and load the latest revision?")) setBase(props);
      }}>Load latest revision</Button>
    </div>}
    <ClipEditor key={`${clip.id}:${editorProps.clip.revision}`} {...editorProps}
      stale={revisionChanged} saveState={saveState} saveSubmit={saveSubmit} saving={saving} />
  </>;
}

function ClipEditor({ clip, words, initialContext, stale, saveState, saveSubmit, saving }: WorkbenchProps & {
  stale: boolean;
  saveState: FormState;
  saveSubmit: (form: FormData) => void;
  saving: boolean;
}) {
  const sourceVideoRef = useRef<HTMLVideoElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const sessionStartRef = useRef<number | null>(null);

  useEffect(() => {
    sessionStartRef.current = Date.now();
  }, []);

  const [title, setTitle] = useState(clip.title);
  const [startMs, setStartMs] = useState(clip.startMs);
  const [endMs, setEndMs] = useState(clip.endMs);
  const [framingMode, setFramingMode] = useState(clip.framingMode);
  const [manualCropX, setManualCropX] = useState(clip.manualCropX);
  const [captionTemplate, setCaptionTemplate] = useState(clip.captionTemplate);
  const [hookBannerText, setHookBannerText] = useState(clip.hookBannerText);
  const [denoiseAudio, setDenoiseAudio] = useState(clip.denoiseAudio);
  const [targetLufs, setTargetLufs] = useState(clip.targetLufs);
  const [suggestedTitle, setSuggestedTitle] = useState(clip.suggestedTitle);
  const [suggestedCaption, setSuggestedCaption] = useState(clip.suggestedCaption);
  const [suggestedHashtags, setSuggestedHashtags] = useState(clip.suggestedHashtags);
  const [disclosureText, setDisclosureText] = useState(clip.disclosureText);
  const [overrides, setOverrides] = useState<Record<string, string>>(clip.captionOverrides);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [editingWordIdx, setEditingWordIdx] = useState<number | null>(null);
  const [renderPreviewFlag, setRenderPreviewFlag] = useState<"0" | "1">("0");

  const [exportState, exportSubmit, exporting] = useActionState<FormState, FormData>(
    (_, form) => approveAndExportClipAction(clip.id, form),
    {},
  );
  const [subState, subSubmit, creatingSubs] = useActionState<FormState, FormData>(
    () => createDefaultSubmissionsForClipAction(clip.id, clip.exportRevision, clip.exportSha256),
    {},
  );

  const activeSegments = reviewSegments(clip.segmentsJson, startMs, endMs);
  const contextInput = reviewInput(
    { title, suggestedTitle, suggestedCaption, suggestedHashtags, disclosureText, hookBannerText },
    activeSegments, overrides,
  );
  const meaningKey = reviewKey(contextInput);
  const savedMeaningKey = reviewKey(reviewInput(clip,
    reviewSegments(clip.segmentsJson, clip.startMs, clip.endMs), clip.captionOverrides,
  ));
  const [inspected, setInspected] = useState<{ key: string; data: ContextResult }>();
  const context = inspected?.key === meaningKey ? inspected.data :
    meaningKey === savedMeaningKey ? initialContext : undefined;
  const [approvedSha, setApprovedSha] = useState(clip.humanMeaningVerified ? initialContext.reviewSha256 : undefined);
  const humanMeaningVerified = !!context?.reviewSha256 && approvedSha === context.reviewSha256;
  const meaningSaved = humanMeaningVerified && clip.humanMeaningVerified &&
    approvedSha === initialContext.reviewSha256;
  const renderSaved = framingMode === clip.framingMode && manualCropX === clip.manualCropX &&
    captionTemplate === clip.captionTemplate && denoiseAudio === clip.denoiseAudio && targetLufs === clip.targetLufs &&
    startMs === clip.startMs && endMs === clip.endMs;
  const overlayCenterX =
    framingMode === "AUTO_ACTIVE_SPEAKER" && clip.detectedCenterX !== null
      ? clip.detectedCenterX
      : manualCropX;

  const compliance = evaluateClipCompliance({
    segments: activeSegments,
    suggestedCaption,
    suggestedHashtags,
    disclosureText,
    hookBannerText,
    humanMeaningVerified,
    watermarkExists: clip.watermarkExists,
    campaign: clip.campaign
      ? {
          ...clip.campaign,
          briefConfirmedAt: clip.campaign.briefConfirmedAt ? new Date(clip.campaign.briefConfirmedAt) : null,
          expiresAt: clip.campaign.expiresAt ? new Date(clip.campaign.expiresAt) : null,
        }
      : null,
  });

  function seekBoth(sourceMs: number) {
    if (sourceVideoRef.current) sourceVideoRef.current.currentTime = Math.max(0, sourceMs / 1000);
    if (previewVideoRef.current && clip.previewCurrent) previewVideoRef.current.currentTime = Math.max(0, (sourceMs - startMs) / 1000);
  }

  return (
    <div className="clipping-workbench">
      {/* Dual Monitor Row */}
      <div className="clipping-monitors">
        <div className="clipping-monitor-card">
          <div className="clipping-monitor-head">
            <strong>Source Monitor (16:9)</strong>
            <small>{formatMs(startMs)} – {formatMs(endMs)} ({formatDurationSeconds(endMs - startMs)})</small>
          </div>
          <div className="clipping-stage-16x9">
            {clip.sourceAuthorized
              ? <video ref={sourceVideoRef} controls preload="metadata" src={`/api/clipping/media/source/${clip.sourceId}`} />
              : <p>Source rights are required to play this video.</p>}
            {framingMode !== "CENTER_CARD_16_9" && (
              <div
                className="clipping-crop-box"
                aria-hidden
                style={{ left: `${Math.max(0, Math.min(68, overlayCenterX * 100 - 15.8))}%` }}
              />
            )}
          </div>
        </div>

        <div className="clipping-monitor-card">
          <div className="clipping-monitor-head">
            <strong>Preview Monitor (9:16)</strong>
            {clip.previewAvailable && !clip.previewCurrent && <small>Previous preview · Revision {clip.previewRevision}</small>}
            <label className="check">
              <input type="checkbox" checked={showSafeZones} onChange={(e) => setShowSafeZones(e.target.checked)} />
              Safe zones
            </label>
          </div>
          <div className="clipping-stage-9x16">
            {clip.previewAvailable ? (
              <video ref={previewVideoRef} controls preload="metadata" src={`/api/clipping/media/preview/${clip.id}?r=${clip.previewRevision}`} />
            ) : (
              <div className="clipping-preview-empty">
                <p>No verified 540p preview available.</p>
                <small>Save &amp; Queue Preview or run the local Python worker.</small>
              </div>
            )}
            {showSafeZones && (
              <div className="clipping-safe-zones" aria-hidden>
                <div className="sz-right">UI rail</div>
                <div className="sz-bottom">Caption / handle safe margin (440px)</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Edit Form + Compliance Column */}
      <div className="clipping-edit-grid">
        <form
          className="studio-form"
          action={saveSubmit}
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const now = Date.now();
            const started = sessionStartRef.current ?? now;
            const elapsedSec = Math.max(0, Math.min(3600, Math.round((now - started) / 1000)));
            sessionStartRef.current = now;
            data.set("elapsedSeconds", String(elapsedSec));
            data.set("revision", String(clip.revision));
            if (humanMeaningVerified && approvedSha) data.set("reviewSha256", approvedSha);
            data.set("hookBannerText", hookBannerText);
            data.set("renderPreview", renderPreviewFlag);
            startTransition(() => saveSubmit(data));
          }}
        >
          <input type="hidden" name="captionOverridesJson" value={JSON.stringify(overrides)} />
          <input type="hidden" name="segmentsJson" value={JSON.stringify(activeSegments)} />

          <fieldset disabled={saving} aria-busy={saving}>
            <div className="form-grid">
              <div className="field wide">
                <label htmlFor="w-title">Clip title</label>
                <input id="w-title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="w-start">Start (ms)</label>
                <input id="w-start" name="startMs" type="number" value={startMs} onChange={(e) => setStartMs(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="w-end">End (ms)</label>
                <input id="w-end" name="endMs" type="number" value={endMs} onChange={(e) => setEndMs(Number(e.target.value))} />
              </div>

              <div className="field">
                <label htmlFor="w-frame">Framing mode</label>
                <select id="w-frame" name="framingMode" value={framingMode} onChange={(e) => setFramingMode(e.target.value)}>
                  {FRAMING_MODES.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="w-cropx">Manual crop X ({Math.round(manualCropX * 100)}%)</label>
                <input id="w-cropx" name="manualCropX" type="range" min={0} max={1} step={0.01} value={manualCropX} onChange={(e) => setManualCropX(Number(e.target.value))} />
              </div>

              <div className="field">
                <label htmlFor="w-tpl">Caption template</label>
                <select id="w-tpl" name="captionTemplate" value={captionTemplate} onChange={(e) => setCaptionTemplate(e.target.value)}>
                  {CAPTION_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="w-lufs">Target loudness (LUFS)</label>
                <input id="w-lufs" name="targetLufs" type="number" step="0.5" min={-24} max={-9} value={targetLufs} onChange={(e) => setTargetLufs(Number(e.target.value))} />
              </div>

              <div className="field wide">
                <label htmlFor="w-hook">Hook banner overlay (0.0s–2.5s, optional)</label>
                <input
                  id="w-hook"
                  name="hookBannerText"
                  value={hookBannerText}
                  onChange={(e) => setHookBannerText(e.target.value)}
                  disabled={clip.campaign ? !clip.campaign.allowOverlays : false}
                  placeholder={clip.campaign && !clip.campaign.allowOverlays ? "Disabled by campaign rules" : "e.g. THE $10M MISTAKE"}
                />
              </div>

              <label className="check wide">
                <input type="checkbox" name="denoiseAudio" checked={denoiseAudio} onChange={(e) => setDenoiseAudio(e.target.checked)} />
                Apply gentle speech denoise (highpass 70 Hz + afftdn)
              </label>

              <div className="field wide">
                <label htmlFor="w-stitle">Suggested post title</label>
                <input id="w-stitle" name="suggestedTitle" value={suggestedTitle} onChange={(e) => setSuggestedTitle(e.target.value)} />
              </div>
              <div className="field wide">
                <label htmlFor="w-scap">Suggested caption / description</label>
                <textarea id="w-scap" name="suggestedCaption" rows={3} value={suggestedCaption} onChange={(e) => setSuggestedCaption(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="w-tags">Hashtags</label>
                <input id="w-tags" name="suggestedHashtags" value={suggestedHashtags} onChange={(e) => setSuggestedHashtags(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="w-disc">Disclosure</label>
                <input id="w-disc" name="disclosureText" value={disclosureText} onChange={(e) => setDisclosureText(e.target.value)} />
              </div>

              <label className="check wide">
                <input
                  type="checkbox"
                  name="humanMeaningVerified"
                  checked={humanMeaningVerified}
                  disabled={!context?.reviewSha256}
                  onChange={(e) => setApprovedSha(e.target.checked ? context?.reviewSha256 : undefined)}
                />
                <strong>Verified clip preserves speaker meaning without misleading cuts</strong>
              </label>
            </div>

            <div className="actions">
              <Button type="submit" variant="secondary" onClick={() => setRenderPreviewFlag("0")}>
                {saving && renderPreviewFlag === "0" && <LoaderCircle size={14} className="spinner" aria-hidden />}
                Save edits
              </Button>
              <Button type="submit" variant="primary" onClick={() => setRenderPreviewFlag("1")}>
                {saving && renderPreviewFlag === "1" && <LoaderCircle size={14} className="spinner" aria-hidden />}
                Save &amp; render 540p preview
              </Button>
            </div>
          </fieldset>
          {saveState.error && <p role="alert" className="form-error">{saveState.error}</p>}
          {saveState.success && <p role="status" className="form-success">{saveState.success}</p>}

          <ClipContextPanel clipId={clip.id}
            input={contextInput}
            result={context}
            onResult={(data) => setInspected({ key: meaningKey, data })}
            approved={humanMeaningVerified}
            onSeek={(ms) => {
              const video = sourceVideoRef.current;
              if (!video) return;
              video.currentTime = ms / 1000;
              void video.play().catch(() => { /* Native controls remain available. */ });
            }}
          />

          {/* Interactive Word-Level Caption Typo Editor */}
          <div className="section" style={{ marginTop: 22 }}>
            <div className="section-head">
              <h2>Word-level caption editor ({words.length} words)</h2>
              <small>Click to seek · Double-click to fix typo (preserves exact timing)</small>
            </div>
            <div className="clipping-word-chips">
              {words.map((w) => {
                const key = String(w.index);
                const hasOverride = Object.prototype.hasOwnProperty.call(overrides, key);
                const text = hasOverride ? overrides[key] : w.word;
                const isRemoved = hasOverride && text.trim() === "";
                const isEditing = editingWordIdx === w.index;
                return isEditing ? (
                  <input
                    key={w.index}
                    className="clipping-word-input"
                    value={text}
                    autoFocus
                    onChange={(e) => setOverrides((prev) => ({ ...prev, [key]: e.target.value }))}
                    onBlur={() => setEditingWordIdx(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") setEditingWordIdx(null);
                    }}
                  />
                ) : (
                  <button
                    key={w.index}
                    type="button"
                    className={`clipping-word-chip ${hasOverride ? "edited" : ""} ${isRemoved ? "removed" : ""}`}
                    title={`${formatMs(w.startMs)} – ${formatMs(w.endMs)}${isRemoved ? " (removed from captions — double-click to restore)" : ""}`}
                    onClick={() => seekBoth(w.startMs)}
                    onDoubleClick={() => setEditingWordIdx(w.index)}
                  >
                    {isRemoved ? `[removed: ${w.word}]` : text}
                  </button>
                );
              })}
              {!words.length && <p className="muted">No word timestamps in this range.</p>}
            </div>
          </div>
        </form>

        {/* Compliance Gate Sidebar */}
        <aside className="clipping-compliance">
          <div className="section-head">
            <h2>Compliance gate</h2>
            <small>{compliance.passed ? "Ready" : `${compliance.blockers.length} blocker(s)`}</small>
          </div>
          <ul className="clipping-checks">
            {compliance.checks.map((item) => (
              <li key={item.id} className={item.passed ? "ok" : "fail"}>
                {item.passed ? <CheckCircle2 size={15} aria-hidden /> : <ShieldAlert size={15} aria-hidden />}
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </div>
              </li>
            ))}
          </ul>

          <form action={exportSubmit} className="studio-form">
            <input type="hidden" name="revision" value={clip.revision} />
            <input type="hidden" name="reviewSha256" value={approvedSha ?? ""} />
            <input type="hidden" name="renderInputSha256" value={clip.renderInputSha256} />
            <Button type="submit" variant="primary" disabled={stale || !compliance.passed || !meaningSaved || !renderSaved || saving || exporting}>
              {exporting ? <LoaderCircle size={14} className="spinner" aria-hidden /> : !compliance.passed ? <Lock size={14} aria-hidden /> : null}
              Render Final 1080p MP4
            </Button>
            {(!meaningSaved || !renderSaved) && humanMeaningVerified && <p className="muted">Save your edits and human approval before final export.</p>}
            {exportState.error && <p role="alert" className="form-error">{exportState.error}</p>}
            {exportState.success && <p role="status" className="form-success">{exportState.success}</p>}
          </form>

          {clip.exportAvailable && (
            <div className="notice" style={{ marginTop: 12 }}>
              <strong className="form-success">{clip.submissionReady && compliance.passed
                ? "1080×1920 Export Ready" : `Previous export · Revision ${clip.exportRevision}`}</strong>
              <div className="actions" style={{ marginTop: 8 }}>
                <a className="button secondary" href={`/api/clipping/media/export/${clip.id}?r=${clip.exportRevision}`} download>
                  Download MP4
                </a>
                {!stale && clip.submissionReady && compliance.passed && <form action={subSubmit}>
                  <Button type="submit" variant="secondary" disabled={creatingSubs}>
                    Send to Submissions Desk
                  </Button>
                </form>}
              </div>
              {subState.error && <p role="alert" className="form-error">{subState.error}</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
