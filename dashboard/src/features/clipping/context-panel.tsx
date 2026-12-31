"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { formatMs } from "@/domain/clipping";
import type { ContextInput } from "@/domain/clip-context";
import { inspectClipContextAction } from "@/server/clipping/context-action";

type Result = Awaited<ReturnType<typeof inspectClipContextAction>>;
export function ClipContextPanel({ clipId, input, initialResult, onSeek }: {
  clipId: string; input: ContextInput; initialResult: Result; onSeek: (ms: number) => void;
}) {
  const fingerprint = JSON.stringify(input);
  const [result, setResult] = useState({ fingerprint, data: initialResult });
  const [pending, startTransition] = useTransition();
  const stale = result.fingerprint !== fingerprint;
  const data = stale ? undefined : result.data;

  function run(analyze: boolean) {
    startTransition(async () => {
      try {
        const data = await inspectClipContextAction(clipId, input, analyze);
        setResult({ fingerprint, data });
      } catch {
        setResult({ fingerprint, data: { error: "Context review request failed. Try again or listen to the source directly." } });
      }
    });
  }
  return (
    <section className="section" style={{ marginTop: 22 }} aria-label="Clip context review">
      <div className="section-head">
        <h2>Clip context review</h2>
        <small>Advisory only · human approval required</small>
      </div>
      <p className="muted">Compare each cut with up to 20 seconds of source transcript on either side. The transcript may contain errors, and sarcasm or tone requires listening.</p>
      <div className="actions">
        <Button type="button" variant="secondary" disabled={pending} onClick={() => run(false)}>Refresh transcript context</Button>
        <Button type="button" variant="secondary" disabled={pending || !data?.context || !data.context.sections.some(s => s.included)} onClick={() => run(true)}>Analyze with configured AI</Button>
      </div>
      <p className="muted">AI analysis sends the displayed excerpts and current draft copy to your configured LLM provider and may use API credits. No AI request is made by opening or refreshing this panel.</p>
      {pending && <p role="status">Checking context…</p>}
      {stale && <p role="status">Clip or copy changed. Refresh context before using previous findings.</p>}
      {data?.error && <p role="alert" className="form-error">{data.error}</p>}
      {data?.context?.sections.map((section, i) => (
        <details key={i} open={i === 0} className="notice" style={{ marginTop: 10, overflowWrap: "anywhere" }}>
          <summary><strong>Cut {i + 1} · {formatMs(section.inMs)} – {formatMs(section.outMs)}</strong></summary>
          <p><strong>Before:</strong> {section.before || "No preceding transcribed speech in this window."}</p>
          <p><strong>In clip:</strong> {section.included || "No transcribed speech in this cut."}</p>
          <p><strong>After:</strong> {section.after || "No following transcribed speech in this window."}</p>
          {section.editedCaptions !== null && <p><strong>Edited captions:</strong> {section.editedCaptions || "(all selected captions removed)"}</p>}
          {!!section.localFlags.length && <ul>{section.localFlags.map(flag => <li key={flag}>{flag}</li>)}</ul>}
          <Button type="button" variant="secondary" onClick={() => onSeek(Math.max(0, section.inMs - 20_000))}>Listen from context start</Button>
        </details>
      ))}
      {data?.assessment && (
        <div className="notice" style={{ marginTop: 12, overflowWrap: "anywhere" }}>
          <strong>{data.assessment.verdict === "REVIEW" ? "Review flagged issues" : data.assessment.verdict === "INSUFFICIENT_CONTEXT" ? "Insufficient context" : "No obvious issue detected (not approval)"}</strong>
          <p>{data.assessment.summary}</p>
          <small>{data.model}</small>
          {data.assessment.findings.map((f, i) => (
            <div key={i} style={{ marginTop: 12 }}>
              <strong>Cut {f.section} · {f.category.replaceAll("_", " ").toLowerCase()}</strong>
              <blockquote>“{f.evidence}”</blockquote>
              <p>{f.explanation}</p>
              {f.suggestion && <p><strong>Review suggestion:</strong> {f.suggestion}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
