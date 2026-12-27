import Link from "next/link";
import { Upload } from "lucide-react";
import { ActionLink, Empty, Heading, Section } from "@/components/ui";
import { formatDurationSeconds } from "@/domain/clipping";
import { shortDate } from "@/domain/format";
import { db } from "@/server/db";

export default async function SourcesPage() {
  const sources = await db.clippingSource.findMany({
    include: {
      channel: { select: { name: true } },
      _count: { select: { candidates: true, clips: true, transcripts: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <Heading
        title="Sources & Candidates"
        description="Authorized long-form videos processed locally by Faster Whisper into timestamp-grounded clip candidates."
        actions={<ActionLink href="/clipping/sources/new" primary icon={Upload}>Ingest source</ActionLink>}
      />

      <Section title="Source library">
        {!sources.length ? (
          <Empty
            title="No sources ingested yet"
            detail="Point to an authorized local video file inside your Clipping Media Root."
            action={<ActionLink href="/clipping/sources/new" primary>Ingest source</ActionLink>}
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Origin</th>
                  <th>Duration / Res</th>
                  <th>Transcript</th>
                  <th>Candidates</th>
                  <th>Added</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/clipping/sources/${s.id}`}>{s.title}</Link>
                      <small>{s.creatorAttribution || (s.rightsAttested ? "Rights attested" : "Unattested")}</small>
                    </td>
                    <td>{s.originType === "OWNED_CHANNEL" ? `Owned (${s.channel?.name ?? "Studio"})` : "Campaign authorized"}</td>
                    <td>
                      {s.durationMs > 0 ? formatDurationSeconds(s.durationMs) : "Pending probe"}
                      <small>{s.width > 0 ? `${s.width}×${s.height} @ ${s.fps}fps` : "—"}</small>
                    </td>
                    <td>{s._count.transcripts > 0 ? `v${s._count.transcripts} ready` : "Pending ASR"}</td>
                    <td>{s._count.candidates} candidates · {s._count.clips} clips</td>
                    <td><time dateTime={s.createdAt.toISOString()}>{shortDate(s.createdAt)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
