import { notFound } from "next/navigation";
import { StudioForm } from "@/components/form";
import { Empty, Heading, Section } from "@/components/ui";
import { JOB_STATUS_LABELS, JOB_TYPE_LABELS, formatDurationSeconds } from "@/domain/clipping";
import { CandidateTriage } from "@/features/clipping/candidate-triage";
import { JobPoller } from "@/features/clipping/job-poller";
import { reingestSourceAction, requeueSourcePipelineAction } from "@/server/clipping/actions";
import { db } from "@/server/db";

export default async function SourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = await db.clippingSource.findUnique({
    where: { id },
    include: {
      channel: { select: { name: true } },
      transcripts: { orderBy: { version: "desc" }, take: 3 },
      candidates: {
        orderBy: [{ rankOrder: "asc" }],
        include: { clipProject: { select: { id: true } } },
      },
    },
  });
  if (!source) notFound();

  const jobs = await db.clipJob.findMany({
    where: { entityType: "source", entityId: source.id },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const activeTranscript = source.transcripts[0];
  const hasActiveJobs = jobs.some((j) => ["QUEUED", "CLAIMED", "RUNNING"].includes(j.status));

  return (
    <>
      <JobPoller active={hasActiveJobs} />
      <Heading
        title={source.title}
        parent={{ href: "/clipping/sources", label: "Sources & Candidates" }}
        description={
          source.durationMs > 0
            ? `${formatDurationSeconds(source.durationMs)} · ${source.width}×${source.height} @ ${source.fps}fps · ${activeTranscript ? `${activeTranscript.wordCount} words (${activeTranscript.asrModel})` : "Pending ASR"}`
            : "Queued for local FFprobe metadata scan and 16 kHz WAV extraction."
        }
        actions={
          <>
            <StudioForm action={requeueSourcePipelineAction.bind(null, source.id)}
              label={activeTranscript?.sourceFileSha256 === source.fileSha256 ? "Re-rank candidates" : "Re-queue pipeline"}
              variant="secondary" compact />
            <StudioForm action={reingestSourceAction.bind(null, source.id)} label="Re-ingest source"
              confirm="Verify the current video bytes and transcribe again. A replaced video requires a new clip and review."
              variant="secondary" compact />
          </>
        }
      />

      {jobs.length > 0 && (
        <Section title="Processing jobs">
          <ul className="data-list">
            {jobs.map((job) => (
              <li key={job.id}>
                <div className="row-main">
                  <strong>{JOB_TYPE_LABELS[job.type] ?? job.type}</strong>
                  <small>{job.errorSanitized || job.stageLabel || "Waiting for worker"}</small>
                </div>
                <span className={`row-status ${job.status === "FAILED" ? "warning-text" : ""}`}>
                  {JOB_STATUS_LABELS[job.status] ?? job.status} ({job.progressPct}%)
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={`Clip candidates (${source.candidates.length})`}>
        {!source.candidates.length ? (
          <Empty
            title="No clip candidates yet"
            detail="Start the local worker (python -m clipping.worker) to transcribe and score standalone vertical moments."
          />
        ) : (
          <CandidateTriage
            sourceId={source.id}
            initialCandidates={source.candidates.map((c) => ({
              id: c.id,
              rankOrder: c.rankOrder,
              startMs: c.startMs,
              endMs: c.endMs,
              hookExcerpt: c.hookExcerpt,
              suggestedTitle: c.suggestedTitle,
              hookCategory: c.hookCategory,
              rationale: c.rationale,
              contextNote: c.contextNote,
              scoreOverall: c.scoreOverall,
              scoreHook: c.scoreHook,
              scoreClarity: c.scoreClarity,
              scoreEmotion: c.scoreEmotion,
              scorePayoff: c.scorePayoff,
              scorePacing: c.scorePacing,
              scoreFreshness: c.scoreFreshness,
              scoreRelevance: c.scoreRelevance,
              overlapGroupId: c.overlapGroupId,
              maxOverlapIou: c.maxOverlapIou,
              status: c.status,
              rejectionReason: c.rejectionReason,
              clipProjectId: c.clipProject?.id ?? null,
            }))}
          />
        )}
      </Section>
    </>
  );
}
