"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REJECTION_TAGS, formatDurationSeconds, formatMs } from "@/domain/clipping";
import { reorderCandidateAction, triageCandidateAction } from "@/server/clipping/actions";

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
  const autoStopSecRef = useRef<number | null>(null);
  const sessionStartRef = useRef<number | null>(null);
  const [trims, setTrims] = useState<Record<string, { startMs: number; endMs: number }>>({});
  const [localRejected, setLocalRejected] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(initialCandidates[0]?.id ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectTagById, setRejectTagById] = useState<Record<string, string>>({});

  useEffect(() => {
    sessionStartRef.current = Date.now();
  }, []);

  const candidates = initialCandidates.map((c) => {
    const t = trims[c.id];
    const rej = localRejected[c.id];
    return {
      ...c,
      startMs: t?.startMs ?? c.startMs,
      endMs: t?.endMs ?? c.endMs,
      status: rej !== undefined ? "REJECTED" : c.status,
      rejectionReason: rej !== undefined ? rej : c.rejectionReason,
    };
  });

  function previewSlice(cand: TriageCandidate) {
    setActiveId(cand.id);
    const vid = videoRef.current;
    if (!vid) return;
    const pre = Math.max(0, (cand.startMs - 2000) / 1000);
    autoStopSecRef.current = (cand.endMs + 1000) / 1000;
    vid.currentTime = pre;
    void vid.play().catch(() => {});
  }

  function handleTimeUpdate() {
    const vid = videoRef.current;
    const stopAt = autoStopSecRef.current;
    if (vid && stopAt !== null && vid.currentTime >= stopAt) {
      vid.pause();
      autoStopSecRef.current = null;
    }
  }

  function nudge(id: string, field: "startMs" | "endMs", deltaMs: number) {
    const base = candidates.find((c) => c.id === id);
    if (!base) return;
    const nextStart = field === "startMs" ? Math.max(0, base.startMs + deltaMs) : base.startMs;
    const nextEnd = field === "endMs" ? Math.max(nextStart + 2000, base.endMs + deltaMs) : Math.max(nextStart + 2000, base.endMs);
    setTrims((prev) => ({ ...prev, [id]: { startMs: nextStart, endMs: nextEnd } }));
  }

  async function act(cand: TriageCandidate, action: "APPROVE" | "REJECT") {
    setBusyId(cand.id);
    setError(null);
    const now = Date.now();
    const startAt = sessionStartRef.current ?? now;
    const elapsedSec = Math.max(0, Math.min(3600, Math.round((now - startAt) / 1000)));
    sessionStartRef.current = now;
    const reason = rejectTagById[cand.id] ?? REJECTION_TAGS[0];
    const res = await triageCandidateAction({
      candidateId: cand.id,
      action,
      startMs: cand.startMs,
      endMs: cand.endMs,
      rejectionReason: reason,
      triageSeconds: elapsedSec,
    });
    setBusyId(null);
    if (res?.error) {
      setError(res.error);
      return;
    }
    if (action === "REJECT") {
      setLocalRejected((prev) => ({ ...prev, [cand.id]: reason }));
    }
  }

  async function reorder(candId: string, direction: "UP" | "DOWN") {
    setBusyId(candId);
    setError(null);
    const res = await reorderCandidateAction(sourceId, candId, direction);
    setBusyId(null);
    if (res?.error) setError(res.error);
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
          onTimeUpdate={handleTimeUpdate}
          className="clipping-source-video"
        />
        {activeCand && (
          <p className="muted" style={{ marginTop: 6 }}>
            Auditioning <strong>#{activeCand.rankOrder}</strong> ({formatMs(activeCand.startMs)} – {formatMs(activeCand.endMs)} · {formatDurationSeconds(activeCand.endMs - activeCand.startMs)}) — HTTP 206 byte-range stream (auto-pauses at end+1s)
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
            {candidates.map((cand, index) => {
              const breakdown = `Hook ${cand.scoreHook} · Clarity ${cand.scoreClarity} · Emotion ${cand.scoreEmotion} · Payoff ${cand.scorePayoff} · Pacing ${cand.scorePacing} · Fresh ${cand.scoreFreshness} · Fit ${cand.scoreRelevance}`;
              return (
                <tr key={cand.id} className={cand.id === activeId ? "clipping-row-active" : undefined}>
                  <td>
                    <strong>#{cand.rankOrder}</strong>
                    <div className="clipping-nudge">
                      <button type="button" disabled={index === 0 || busyId === cand.id} onClick={() => reorder(cand.id, "UP")} title="Move up">
                        <ArrowUp size={11} aria-hidden />
                      </button>
                      <button type="button" disabled={index === candidates.length - 1 || busyId === cand.id} onClick={() => reorder(cand.id, "DOWN")} title="Move down">
                        <ArrowDown size={11} aria-hidden />
                      </button>
                    </div>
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
