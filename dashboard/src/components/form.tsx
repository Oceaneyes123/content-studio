"use client";

import { startTransition, useActionState, useId, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/server/actions";

export type StudioAction = (state: FormState, data: FormData) => Promise<FormState>;

export function StudioForm({ action, children, label = "Save changes", variant = "primary", compact = false, confirm }: {
  action: StudioAction; children?: ReactNode; label?: string; variant?: "primary" | "secondary" | "danger"; compact?: boolean; confirm?: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className={compact ? "compact-form" : "studio-form"} onSubmit={(event) => {
      event.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    }}>
      <fieldset disabled={pending} aria-busy={pending}>
        {children}
        <Button variant={variant} type="submit">{pending && <LoaderCircle size={14} className="spinner" aria-hidden />} {label}</Button>
      </fieldset>
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      {state.success && <p role="status" className="form-success">{state.success}</p>}
    </form>
  );
}

type Choice = readonly [string, string];

export function Field({ label, name, value, placeholder, type = "text", required, wide, area, options, hint }: {
  label: string; name: string; value?: string | number | null; placeholder?: string; type?: string;
  required?: boolean; wide?: boolean; area?: boolean; options?: readonly Choice[]; hint?: string;
}) {
  const id = useId();
  return (
    <div className={`field ${wide ? "wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {options
        ? <select id={id} name={name} defaultValue={value ?? ""} required={required} aria-describedby={hint ? id + "-hint" : undefined}>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
        : area
          ? <textarea id={id} name={name} defaultValue={value ?? ""} placeholder={placeholder} required={required} aria-describedby={hint ? id + "-hint" : undefined} />
          : <input id={id} name={name} type={type} defaultValue={value ?? ""} placeholder={placeholder} required={required} aria-describedby={hint ? id + "-hint" : undefined} />}
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}

export function Checks({ legend, name, options, selected }: { legend: string; name: string; options: readonly Choice[]; selected: string[] }) {
  return <fieldset className="checks wide"><legend>{legend}</legend>
    {options.map(([value, label]) => <label key={value}><input type="checkbox" name={name} value={value} defaultChecked={selected.includes(value)} /> {label}</label>)}
    {!options.length && <p className="muted">None registered yet.</p>}
  </fieldset>;
}
