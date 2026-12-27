import { Empty, Heading, Section } from "@/components/ui";
import { computeMedian, durationBucketLabel, formatCents } from "@/domain/clipping";
import { db } from "@/server/db";

const MIN_SAMPLE_FOR_RECOMMENDATION = 20;

type CohortRow = {
  label: string;
  n: number;
  approved: number;
  approvalRatePct: number;
  medianEligibleViews: number | null;
  medianPayoutCents: number | null;
  lowSample: boolean;
};

function buildCohortRows<T extends { approvalStatus: string; eligibleViews: bigint; settledPayoutCents: number; settledFeeCents: number; estimatedGrossCents: number; estimatedFeeCents: number }>(
  items: T[],
  keyFn: (item: T) => string,
): CohortRow[] {
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFn(item) || "Unspecified";
    const arr = buckets.get(key) ?? [];
    arr.push(item);
    buckets.set(key, arr);
  }
  const rows: CohortRow[] = [];
  for (const [label, group] of buckets.entries()) {
    const approved = group.filter((g) => g.approvalStatus === "APPROVED" || g.approvalStatus === "SETTLED").length;
    const views = group.map((g) => Number(g.eligibleViews));
    const payouts = group.map((g) =>
      g.approvalStatus === "SETTLED"
        ? Math.max(0, g.settledPayoutCents - g.settledFeeCents)
        : Math.max(0, g.estimatedGrossCents - g.estimatedFeeCents),
    );
    rows.push({
      label,
      n: group.length,
      approved,
      approvalRatePct: Math.round((approved / group.length) * 100),
      medianEligibleViews: computeMedian(views),
      medianPayoutCents: computeMedian(payouts),
      lowSample: group.length < MIN_SAMPLE_FOR_RECOMMENDATION,
    });
  }
  return rows.sort((a, b) => b.n - a.n);
}

function CohortTable({ title, rows }: { title: string; rows: CohortRow[] }) {
  if (!rows.length) return null;
  return (
    <Section title={title}>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Cohort</th>
              <th>Sample (n)</th>
              <th>Approval Rate</th>
              <th>Median Eligible Views</th>
              <th>Median Net Payout</th>
              <th>Reliability</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td><strong>{r.label}</strong></td>
                <td>{r.n}</td>
                <td>{r.approvalRatePct}% ({r.approved}/{r.n})</td>
                <td>{r.medianEligibleViews !== null ? Math.round(r.medianEligibleViews).toLocaleString("en-US") : "—"}</td>
                <td>{r.medianPayoutCents !== null ? formatCents(r.medianPayoutCents) : "—"}</td>
                <td>
                  {r.lowSample ? (
                    <span className="priority-high">Low Sample (Descriptive Only)</span>
                  ) : (
                    <span className="form-success">Directional (n ≥ {MIN_SAMPLE_FOR_RECOMMENDATION})</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export default async function ClippingPerformancePage() {
  const submissions = await db.clipSubmission.findMany({
    include: {
      clipProject: {
        include: { candidate: { select: { hookCategory: true } } },
      },
    },
  });

  const byDuration = buildCohortRows(submissions, (s) =>
    durationBucketLabel(s.clipProject.endMs - s.clipProject.startMs),
  );
  const byHook = buildCohortRows(submissions, (s) => s.clipProject.candidate?.hookCategory ?? "MANUAL");
  const byFraming = buildCohortRows(submissions, (s) => s.clipProject.framingMode);
  const byTemplate = buildCohortRows(submissions, (s) => s.clipProject.captionTemplate);

  return (
    <>
      <Heading
        title="Performance & Cohort Insights"
        description={`Median-based descriptive cohorts across duration, hook category, framing mode, and caption template. Cohorts with n < ${MIN_SAMPLE_FOR_RECOMMENDATION} suppress ranking recommendations.`}
      />
      {!submissions.length ? (
        <Empty
          title="No submission performance data yet"
          detail="Log submissions, eligible views, and settled payouts under Submissions & Earnings to populate cohort tables."
        />
      ) : (
        <>
          <CohortTable title="By duration bucket" rows={byDuration} />
          <CohortTable title="By hook category" rows={byHook} />
          <CohortTable title="By framing mode" rows={byFraming} />
          <CohortTable title="By caption template" rows={byTemplate} />
        </>
      )}
    </>
  );
}
