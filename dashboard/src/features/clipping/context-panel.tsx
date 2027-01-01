"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { formatMs } from "@/domain/clipping";
import { contextHighlightParts, type ContextInput } from "@/domain/clip-context";
import { inspectClipContextAction } from "@/server/clipping/context-action";

type Result = Awaited<ReturnType<typeof inspectClipContextAction>>;

function OmittedExcerpt({ text, fallback }: { text: string; fallback: string }) {
  return text ? contextHighlightParts(text).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part) : fallback;
}
export function ClipContextPanel({ clipId, input, result: data, onResult, onSeek, approved }: {
  clipId: string; input: ContextInput; result?: Result; onResult: (data: Result) => void;
  onSeek: (ms: number) => void; approved: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function run(analyze: boolean) {
    const request = analyze && data?.reviewSha256 && data.provider && data.model
      ? { reviewSha256: data.reviewSha256, provider: data.provider, model: data.model } : undefined;
    if (analyze && !request) return;
    startTransition(async () => {
      try {
        onResult(await inspectClipContextAction(clipId, input, request));
      } catch {
        onResult({ ...(analyze ? data : undefined), error: "Context review request failed. Try again or listen to the source directly." });
      }
    });
  }
  return (
    <section className="section" style={{ marginTop: 22 }} aria-label="Clip context review">
      <div className="section-head">
        <h2>Clip context review</h2>
        <small>{data?.transcriptVersion ? `Transcript v${data.transcriptVersion} · ${approved ? "Human verified" : "Review pending"}` :
          "Human approval required"}</small>
      </div>
      <p className="muted">Compare each cut with up to 20 seconds of source transcript on either side. The transcript may contain errors, and sarcasm or tone requires listening.</p>
      <div className="actions">
        <Button type="button" variant="secondary" disabled={pending} onClick={() => run(false)}>Refresh transcript context</Button>
      </div>
      {pending && <p role="status">Checking context…</p>}
      {!data && <p role="status">Clip or copy changed. Refresh context before using previous findings.</p>}
      {data?.error && <p role="alert" className="form-error">{data.error}</p>}
      {data?.context?.sections.map((section, i) => (
        <details key={i} open={i === 0} className="notice" style={{ marginTop: 10, overflowWrap: "anywhere" }}>
          <summary><strong>Cut {i + 1} · {formatMs(section.inMs)} – {formatMs(section.outMs)}</strong></summary>
          <p><strong>Before:</strong> <OmittedExcerpt text={section.before} fallback="No preceding transcribed speech in this window." /></p>
          <p><strong>In clip:</strong> {section.included || "No transcribed speech in this cut."}</p>
          <p><strong>After:</strong> <OmittedExcerpt text={section.after} fallback="No following transcribed speech in this window." /></p>
          {section.editedCaptions !== null && <p><strong>Edited captions:</strong> {section.editedCaptions || "(all selected captions removed)"}</p>}
          {!!section.boundaryWords.length && <p><strong>Words cut at the boundary:</strong> {section.boundaryWords.map((word, index) => <mark key={index}>{word} </mark>)}</p>}
          {!!section.localFlags.length && <ul>{section.localFlags.map(flag => <li key={flag}>{flag}</li>)}</ul>}
          <Button type="button" variant="secondary" onClick={() => onSeek(Math.max(0, section.inMs - 20_000))}>Listen from context start</Button>
        </details>
      ))}
      {data?.context && data.provider && data.model && (
        <details className="notice" style={{ marginTop: 10 }}>
          <summary>Preview AI request · {data.provider} / {data.model}</summary>
          <p className="muted">Analysis sends these excerpts and draft copy to the displayed provider and may use API credits.</p>
          <pre aria-label="Outbound context JSON" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(data.context)}</pre>
          <Button type="button" variant="secondary" disabled={pending || !data.context.sections.some(s => s.included)} onClick={() => run(true)}>Analyze with configured AI</Button>
        </details>
      )}
      {data?.assessment && (
        <div className="notice" style={{ marginTop: 12, overflowWrap: "anywhere" }}>
          <strong>{data.assessment.verdict === "REVIEW" ? "Review flagged issues" : data.assessment.verdict === "INSUFFICIENT_CONTEXT" ? "Insufficient context" : "No obvious issue detected (not approval)"}</strong>
          <p>{data.assessment.summary}</p>
          <small>{data.provider} / {data.model}</small>
          {data.assessment.findings.map((f, i) => (
            <div key={i} style={{ marginTop: 12 }}>
              <strong>Cut {f.section} · {f.category.replaceAll("_", " ").toLowerCase()}</strong>
              <blockquote>“{f.evidence}”</blockquote>
              <Button type="button" variant="secondary" onClick={() => {
                const cut = data.context?.sections[f.section - 1];
                if (cut) onSeek(f.evidenceField === "before" ? Math.max(0, cut.inMs - 20_000) :
                  f.evidenceField === "after" ? cut.outMs : cut.inMs);
              }}>Listen to finding {i + 1}</Button>
              <p>{f.explanation}</p>
              {f.suggestion && <p><strong>Review suggestion:</strong> {f.suggestion}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
