"use client";
import { useActionState } from "react";
import { Field } from "@/components/form";
import { runCreativeRegression } from "@/server/creative-regression-action";
export function CreativeRegressionPanel({ channelId, activeRules }: { channelId: string; activeRules: number }) {
  const [state, action, pending] = useActionState(runCreativeRegression.bind(null, channelId), {});
  const result = state.result;
  return <>
    <p><strong>{activeRules}</strong> active continuous-camera {activeRules === 1 ? "rule" : "rules"}.</p>
    <form action={action} className="studio-form">
      <Field name="trace" label="Camera trace (JSON)" area wide required hint="Export sampled position, orientation, and lens from the actual animation evaluator." />
      <button type="submit" disabled={pending}>{pending ? "Checking…" : "Run creative checks"}</button>
    </form>
    {state.error && <p role="alert" className="form-error">{state.error}</p>}
    {result && <div role="status">
      <p><strong>Result: {result.status === "NOT_CONFIGURED" ? "No active camera rule" : result.status}</strong> · {result.production}</p>
      {result.findings.length > 0 && <ul>{result.findings.map(f => <li key={f.shotId} className="break-words"><strong>{f.status} — Shot {f.shotId}</strong> ({f.start.toFixed(2)}–{f.end.toFixed(2)}s): {f.reason}</li>)}</ul>}
      <p className="muted">A pass only verifies these measured samples; it is not an approval of the scene or film.</p>
    </div>}
  </>;
}
