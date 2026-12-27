"use client";

import { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateWorkerTokenAction } from "@/server/clipping/actions";

export function WorkerTokenPanel({ hasToken }: { hasToken: boolean }) {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function revealOrCreate() {
    setError(null);
    const res = await generateWorkerTokenAction();
    if (res.error || !res.token) setError(res.error ?? "Failed to access worker token.");
    else setToken(res.token);
  }

  async function copyCommand() {
    if (!token) return;
    await navigator.clipboard.writeText(`python -m clipping.worker --server http://127.0.0.1:3000 --token ${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="studio-form">
      <p className="muted" style={{ marginBottom: 10 }}>
        <ShieldCheck size={14} aria-hidden style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        Status: {hasToken ? "Worker bearer token stored in Windows DPAPI vault." : "Not generated yet."}
      </p>
      <div className="actions">
        <Button type="button" variant="secondary" onClick={revealOrCreate}>
          <KeyRound size={14} aria-hidden />
          {hasToken ? "Reveal worker command" : "Generate worker token"}
        </Button>
        {token && (
          <Button type="button" variant="primary" onClick={copyCommand}>
            {copied ? "Copied!" : "Copy worker command"}
          </Button>
        )}
      </div>
      {token && (
        <div className="notice" style={{ marginTop: 10 }}>
          <code>python -m clipping.worker --server http://127.0.0.1:3000 --token {token}</code>
        </div>
      )}
      {error && <p role="alert" className="form-error">{error}</p>}
    </div>
  );
}
