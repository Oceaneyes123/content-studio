"use client";

import { useId, useState } from "react";
import { Field, StudioForm, type StudioAction } from "@/components/form";
import { dayValue, humanize } from "@/domain/format";
import { priorities } from "@/domain/workflow";

type Option = { id: string; name: string };
type Channel = Option & { accounts: { platform: string }[]; defaultFormats: Option[]; engines: Option[]; defaultEngineId: string | null };
type Defaults = {
  title?: string; channelId?: string | null; platform?: string; formatId?: string | null; engineId?: string | null;
  priority?: string; nextAction?: string; blockers?: string; publishAt?: Date | null;
};

export function ProductionForm({ action, channels, formats, defaults, editing }: {
  action: StudioAction; channels: Channel[]; formats: Option[]; defaults?: Defaults; editing?: boolean;
}) {
  const selectId = useId();
  const [channelId, setChannelId] = useState(defaults?.channelId ?? "");
  const channel = channels.find(({ id }) => id === channelId);
  const initial = channelId === defaults?.channelId;
  const platform = initial && channel?.accounts.some((account) => account.platform === defaults?.platform) ? defaults?.platform : channel?.accounts[0]?.platform;
  const format = initial && defaults?.formatId ? defaults.formatId : channel?.defaultFormats[0]?.id;
  const engine = initial && editing ? defaults?.engineId ?? "" : channel?.defaultEngineId;
  const availableEngines = channel?.engines ?? [];
  const legacyEngine = editing && initial && engine && !availableEngines.some(({ id }) => id === engine);
  return <StudioForm action={action} label={editing ? "Save production" : "Create production"}>
    <div className="form-grid">
      <Field label="Production title" name="title" value={defaults?.title} required wide />
      <div className="field"><label htmlFor={selectId}>Channel</label><select id={selectId} name="channelId" value={channelId} onChange={(event) => setChannelId(event.target.value)} required>
        <option value="">Choose a channel</option>{channels.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></div>
      <Field key={`platform-${channelId}`} label="Platform" name="platform" value={platform} required
        options={[["", "Choose a platform"], ...(channel?.accounts.map(({ platform }) => [platform, platform] as const) ?? [])]} />
      <Field key={`format-${channelId}`} label="Content format" name="formatId" required value={format}
        options={[["", "Choose a format"], ...formats.map(({ id, name }) => [id, name] as const)]} />
      <Field key={`engine-${channelId}`} label="Animation engine" name="engineId" value={engine}
        options={[["", "Unassigned"], ...availableEngines.map(({ id, name }) => [id, name] as const), ...(legacyEngine ? [[engine, "Current engine (removed from channel defaults)"] as const] : [])]} />
      <Field label="Priority" name="priority" value={defaults?.priority ?? "NORMAL"} options={priorities.map((key) => [key, humanize(key)])} />
      <Field label="Target publication date" name="publishAt" type="date" value={dayValue(defaults?.publishAt ?? null)} />
      <Field label="Next required action" name="nextAction" value={defaults?.nextAction} wide />
      <Field label="Blockers" name="blockers" value={defaults?.blockers} wide area />
    </div>
  </StudioForm>;
}
