"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REJECTION_TAGS, formatDurationSeconds, formatMs } from "@/domain/clipping";
import { triageCandidateAction } from "@/server/clipping/actions";

export type TriageCandidate = {
  id: string;
  rankOrder: number;
  startMs: number;
  endMs: number;
  hookExcerpt: string;
  suggestedTitle: string;
  hookCategory: string;
  rationale: string;
  contextNote: string;
  scoreOverall: number;
  scoreHook: number;
  scoreClarity: number;
  scoreEmotion: number;
  scorePayoff: number;
  scorePacing: number;
  scoreFreshness: number;
  scoreRelevance: number;
  overlapGroupId: string | null;
  maxOverlapIou: number;
  status: string;
  rejectionReason: string;
  clipProjectId: string | null;
};

export function CandidateTriage({
  sourceId,
  initialCandidates,
}: {
  sourceId: string;
  initialCandidates: TriageCandidate[];
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [candidates, setCandidates] = useState(initialCandidates);
  const [activeId, setActiveId] = useState<string | null>(initialCandidates[0]?.id ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectTagById, setRejectTagById] = useState<Record<string, string>>({});

  function previewSlice(cand: TriageCandidate) {
    setActiveId(cand.id);
    const vid = videoRef.current;
    if (!vid) return;
    const pre = Math.max(0, (cand.startMs - 2000) / 1000);
    vid.currentTime = pre;
    void vid.play().catch(() => {});
  }

  function nudge(id: string, field: "startMs" | "endMs", deltaMs: number) {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextStart = field === "startMs" ? Math.max(0, c.startMs + deltaMs) : c.startMs;
        const nextEnd = field === "endMs" ? Math.max(nextStart + 2000, c.endMs + deltaMs) : Math.max(nextStart + 2000, c.endMs);
        return { ...c, startMs: nextStart, endMs: nextEnd };
      }),
    );
  }

  async function act(cand: TriageCandidate, action: "APPROVE" | "REJECT") {
    setBusyId(cand.id);
    setError(null);
    const res = await triageCandidateAction({
      candidateId: cand.id,
      action,
      startMs: cand.startMs,
      endMs: cand.endMs,
      rejectionReason: rejectTagById[cand.id] ?? REJECTION_TAGS[0],
    });
    setBusyId(null);
    if (res?.error) {
      setError(res.error);
      return;
    }
    if (action === "REJECT") {
      setCandidates((prev) =>
        prev.map((c) => (c.id === cand.id ? { ...c, status: "REJECTED", rejectionReason: rejectTagById[cand.id] ?? REJECTION_TAGS[0] } : c)),
      );
    }
  }

  const activeCand = candidates.find((c) => c.id === activeId);

  return (
    <div className="clipping-triage">
      <div className="clipping-player-box">
        <video
          ref={videoRef}
          controls
          preload="metadata"
          src={`/api/clipping/media/source/${sourceId}`}
          className="clipping-source-video"
        />
        {activeCand && (
          <p className="muted" style={{ marginTop: 6 }}>
            Auditioning <strong>#{activeCand.rankOrder}</strong> ({formatMs(activeCand.startMs)} – {formatMs(activeCand.endMs)} · {formatDurationSeconds(activeCand.endMs - activeCand.startMs)}) — HTTP 206 byte-range stream
          </p>
        )}
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Window & trim</th>
              <th>Opening hook & rationale</th>
              <th>Score</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((cand) => {
              const breakdown = `Hook ${cand.scoreHook} · Clarity ${cand.scoreClarity} · Emotion ${cand.scoreEmotion} · Payoff ${cand.scorePayoff} · Pacing ${cand.scorePacing} · Fresh ${cand.scoreFreshness} · Fit ${cand.scoreRelevance}`;
              return (
                <tr key={cand.id} className={cand.id === activeId ? "clipping-row-active" : undefined}>
                  <td>
                    <strong>#{cand.rankOrder}</strong>
                    {cand.overlapGroupId && (
                      <small className="priority-high" title={`Max IoU overlap ${(cand.maxOverlapIou * 100).toFixed(0)}%`}>
                        Group {cand.overlapGroupId}
                      </small>
                    )}
                  </td>
                  <td>
                    <div className="clipping-mono">
                      {formatMs(cand.startMs)} – {formatMs(cand.endMs)}
                    </div>
                    <small>{formatDurationSeconds(cand.endMs - cand.startMs)}</small>
                    <div className="clipping-nudge">
                      <button type="button" onClick={() => nudge(cand.id, "startMs", -500)} title="Start 0.5s earlier">S-</button>
                      <button type="button" onClick={() => nudge(cand.id, "startMs", 500)} title="Start 0.5s later">S+</button>
                      <button type="button" onClick={() => nudge(cand.id, "endMs", -500)} title="End 0.5s earlier">E-</button>
                      <button type="button" onClick={() => nudge(cand.id, "endMs", 500)} title="End 0.5s later">E+</button>
                    </div>
                  </td>
                  <td>
                    <strong>{cand.suggestedTitle || cand.hookExcerpt}</strong>
                    <small>“{cand.hookExcerpt}”</small>
                    <small className="muted">
                      {cand.hookCategory} · {cand.rationale}
                      {cand.contextNote && <span className="priority-high"> · Note: {cand.contextNote}</span>}
                    </small>
                  </td>
                  <td title={breakdown}>
                    <strong>{cand.scoreOverall.toFixed(1)}</strong>
                    <small>Hook {cand.scoreHook.toFixed(0)}</small>
                  </td>
                  <td>
                    <div className="actions">
                      <Button type="button" variant="secondary" onClick={() => previewSlice(cand)}>
                        <Play size={13} aria-hidden /> Preview
                      </Button>
                      {cand.clipProjectId ? (
                        <Link className="button primary" href={`/clipping/clips/${cand.clipProjectId}`}>
                          Open workbench
                        </Link>
                      ) : cand.status === "REJECTED" ? (
                        <small className="muted">Rejected: {cand.rejectionReason}</small>
                      ) : (
                        <>
                          <Button type="button" variant="primary" disabled={busyId === cand.id} onClick={() => act(cand, "APPROVE")}>
                            <Check size={13} aria-hidden /> Approve
                          </Button>
                          <select
                            aria-label={`Rejection reason for candidate ${cand.rankOrder}`}
                            value={rejectTagById[cand.id] ?? REJECTION_TAGS[0]}
                            onChange={(e) => setRejectTagById((prev) => ({ ...prev, [cand.id]: e.target.value }))}
                          >
                            {REJECTION_TAGS.map((tag) => (
                              <option key={tag} value={tag}>{tag}</option>
                            ))}
                          </select>
                          <Button type="button" variant="danger" disabled={busyId === cand.id} onClick={() => act(cand, "REJECT")}>
                            <X size={13} aria-hidden /> Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
