import Link from "next/link";
import { Empty, Heading, Section } from "@/components/ui";
import { formatDurationSeconds } from "@/domain/clipping";
import { shortDate } from "@/domain/format";
import { db } from "@/server/db";

export default async function ClipsQueuePage() {
  const clips = await db.clipProject.findMany({
    include: {
      source: { select: { title: true } },
      campaign: { select: { name: true, brand: true } },
      _count: { select: { submissions: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <Heading
        title="Review Queue"
        description="Edit captions, verify framing and safe zones, pass campaign compliance checks, and queue 1080×1920 exports."
      />
      <Section title="Clip projects">
        {!clips.length ? (
          <Empty
            title="No clips in the review queue"
            detail="Approve top-scoring moments from Sources & Candidates to open them in the Workbench."
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Clip title</th>
                  <th>Campaign</th>
                  <th>Duration</th>
                  <th>Framing / Template</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {clips.map((clip) => (
                  <tr key={clip.id}>
                    <td>
                      <Link href={`/clipping/clips/${clip.id}`}>{clip.title}</Link>
                      <small>{clip.source.title} · rev {clip.revision}</small>
                    </td>
                    <td>{clip.campaign ? `${clip.campaign.name} (${clip.campaign.brand})` : "Owned / No campaign"}</td>
                    <td>{formatDurationSeconds(clip.endMs - clip.startMs)}</td>
                    <td>
                      {clip.framingMode}
                      <small>{clip.captionTemplate}</small>
                    </td>
                    <td>
                      {clip.status}
                      <small>{clip.exportVideoPath ? "Export ready" : clip.previewVideoPath ? "Preview ready" : "Pending render"}</small>
                    </td>
                    <td><time dateTime={clip.updatedAt.toISOString()}>{shortDate(clip.updatedAt)}</time></td>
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
