import { NextResponse, type NextRequest } from "next/server";
import {
  authorizeClipJobLlm,
  claimNextClipJob,
  completeClipJob,
  failClipJob,
  heartbeatClipJob,
  verifyWorkerBearerToken,
} from "@/server/clipping/jobs";
import { callJsonLlmWithMeta, LlmConfigError } from "@/server/clipping/llm";
import {
  workerClaimSchema,
  workerCompleteSchema,
  workerFailSchema,
  workerHeartbeatSchema,
  workerLlmSchema,
} from "@/server/clipping/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  const authorized = await verifyWorkerBearerToken(request.headers.get("authorization"));
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized worker token." }, { status: 401 });
  }

  const { action } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (action === "claim") {
    const parsed = workerClaimSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid claim." }, { status: 400 });
    const claimed = await claimNextClipJob(parsed.data.workerId, new Date(), parsed.data.capabilities);
    return NextResponse.json(claimed ?? { job: null });
  }

  if (action === "heartbeat") {
    const parsed = workerHeartbeatSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid heartbeat." }, { status: 400 });
    const res = await heartbeatClipJob(parsed.data);
    if (!res) return NextResponse.json({ error: "Lease expired or job not found." }, { status: 409 });
    return NextResponse.json(res);
  }

  if (action === "complete") {
    const parsed = workerCompleteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid completion." }, { status: 400 });
    const res = await completeClipJob(parsed.data);
    if (!res) return NextResponse.json({ error: "Lease expired or job already finalized." }, { status: 409 });
    return NextResponse.json(res);
  }

  if (action === "fail") {
    const parsed = workerFailSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid failure report." }, { status: 400 });
    const res = await failClipJob(parsed.data);
    if (!res) return NextResponse.json({ error: "Lease expired or job already finalized." }, { status: 409 });
    return NextResponse.json(res);
  }

  if (action === "llm") {
    const parsed = workerLlmSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid LLM request." }, { status: 400 });
    if (!await authorizeClipJobLlm(parsed.data.jobId, parsed.data.leaseId)) {
      return NextResponse.json({ error: "The recommendation lease or source authorization is no longer valid." }, { status: 403 });
    }
    try {
      const llmRes = await callJsonLlmWithMeta(parsed.data.systemPrompt, parsed.data.userPrompt);
      return NextResponse.json(llmRes);
    } catch (error) {
      const msg = error instanceof LlmConfigError ? error.message : "LLM request failed.";
      return NextResponse.json({ error: msg }, { status: 502 });
    }
  }

  return NextResponse.json({ error: "Unknown worker action." }, { status: 404 });
}
