import { notFound } from "next/navigation";
import { ActionLink, Dot, Heading, Section } from "@/components/ui";
import { StudioForm } from "@/components/form";
import { ChannelForm, channelInclude } from "@/features/channels/form";
import { removeRecord } from "@/server/actions";
import { db } from "@/server/db";

export default async function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [channel, formats, engines] = await Promise.all([
    id === "new" ? null : db.channel.findUnique({ where: { id }, include: channelInclude }),
    db.contentFormat.findMany({ orderBy: { name: "asc" } }),
    db.animationEngine.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (id !== "new" && !channel) notFound();
  return <>
    <Heading title={channel?.name ?? "Add Channel"} parent={{ href: "/channels", label: "All Channels" }}
      description={channel?.niche || "Configure a channel’s creative profile and production defaults."}
      actions={channel && <><ActionLink href={`/channels/${id}/taste`}>Creative taste</ActionLink><ActionLink href={`/productions?channel=${id}`}>View productions</ActionLink></>}
      eyebrow={channel && <span className="heading-channel"><Dot color={channel.color} /> {channel.accounts.map(({ platform }) => platform).join(" / ")}</span>} />
    <Section title="Channel profile" className="form-section"><ChannelForm channel={channel ?? undefined} formats={formats} engines={engines} /></Section>
    {channel && <Section title="Remove channel" className="form-section">
      {channel._count.productions ? <p className="muted">Reassign or remove this channel’s productions before removing it.</p> :
        <StudioForm action={removeRecord.bind(null, "channel", id)} label="Remove channel" variant="danger" confirm={`Remove ${channel.name}? This cannot be undone.`} />}
    </Section>}
  </>;
}
