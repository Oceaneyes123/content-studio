"use client";

import { useState } from "react";
import { Field } from "@/components/form";
import type { PeriodInput } from "@/server/analytics/period";

export function PeriodControls({ selection, view, presets, contents }: {
  selection: PeriodInput; view: string; presets: readonly string[]; contents: readonly (readonly [string, string])[];
}) {
  const [days, setDays] = useState(selection.days);
  return <form className="analytics-filters" action="/analytics" method="get">
    <input type="hidden" name="view" value={view} />
    <label className="field">Reporting period
      <select name="days" value={days} onChange={(event) => setDays(event.target.value as PeriodInput["days"])}>
        {presets.map((preset) => <option key={preset} value={preset}>{preset} days</option>)}
        <option value="custom">Custom dates</option>
      </select>
    </label>
    {days === "custom" && <>
      <Field name="start" type="date" label="Start (Pacific)" value={selection.start} required />
      <Field name="end" type="date" label="End (Pacific)" value={selection.end} required />
    </>}
    <Field name="format" label="Content" options={contents} value={selection.format} />
    <button type="submit" className="button">Apply</button>
  </form>;
}
