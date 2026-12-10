export const groups = ["Ideas", "Scriptwriting", "Voice production", "Visual production", "Review", "Ready", "Published"] as const;
export type Group = (typeof groups)[number];

export const stages = {
  IDEA: ["Idea", "Ideas"],
  BRIEF: ["Brief", "Ideas"],
  RESEARCH: ["Research", "Ideas"],
  SCRIPT_GENERATION: ["Script generation", "Scriptwriting"],
  SCRIPT_REVIEW: ["Script review", "Scriptwriting"],
  SCRIPT_APPROVAL: ["Script approval", "Scriptwriting"],
  VOICE_GENERATION: ["Voice generation", "Voice production"],
  AUDIO_APPROVAL: ["Audio approval", "Voice production"],
  WORD_ALIGNMENT: ["Word alignment", "Voice production"],
  PACKAGE_EXPORT: ["Package export", "Voice production"],
  STORYBOARD_GENERATION: ["Storyboard generation", "Visual production"],
  STORYBOARD_APPROVAL: ["Storyboard approval", "Visual production"],
  ANIMATION: ["Animation", "Visual production"],
  PREVIEW_RENDER: ["Preview render", "Visual production"],
  QUALITY_REVIEW: ["Quality review", "Review"],
  FINAL_RENDER: ["Final render", "Review"],
  READY_TO_PUBLISH: ["Ready to publish", "Ready"],
  PUBLISHED: ["Published", "Published"],
} as const satisfies Record<string, readonly [string, Group]>;

export type StageKey = keyof typeof stages;
export const stageKeys = Object.keys(stages) as StageKey[];

export const states = {
  NOT_STARTED: "Not started",
  QUEUED: "Queued",
  RUNNING: "Running",
  AWAITING_APPROVAL: "Awaiting approval",
  REVISION_REQUESTED: "Revision requested",
  COMPLETED: "Completed",
  FAILED: "Failed",
  BLOCKED: "Blocked",
  SKIPPED: "Skipped",
  OUTDATED: "Outdated",
  CANCELLED: "Cancelled",
} as const;

export type StageState = keyof typeof states;
export const priorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export const platforms = ["YouTube", "Facebook", "Instagram", "TikTok", "Other"] as const;
export const researchStatuses = ["UNREVIEWED", "IN_PROGRESS", "VERIFIED", "NOT_REQUIRED"] as const;
export const attentionStates: StageState[] = ["AWAITING_APPROVAL", "REVISION_REQUESTED", "FAILED", "BLOCKED", "OUTDATED"];

type Run = { key: string; state: StageState };
export const isDone = (state: StageState) => state === "COMPLETED" || state === "SKIPPED";
export const stageLabel = (key: string) => stages[key as StageKey]?.[0] ?? key;
export const currentStage = <T extends Run>(runs: T[]) => runs.find((run) => !isDone(run.state)) ?? runs.at(-1);
export const pipelineGroup = (runs: Run[]): Group => {
  const current = currentStage(runs);
  if (!current) return "Ideas";
  if (current.key === "PUBLISHED" && current.state !== "COMPLETED") return "Ready";
  return stages[current.key as StageKey]?.[1] ?? "Ideas";
};

export function validateWorkflow(keys: StageKey[]) {
  return new Set(keys).size === keys.length && keys[0] === "IDEA" &&
    keys.at(-1) === "PUBLISHED" && keys.includes("BRIEF") &&
    keys.includes("READY_TO_PUBLISH");
}

export function checkTransition(runs: Run[], index: number, state: StageState) {
  if (runs[index]?.key === "PUBLISHED" && state === "SKIPPED") {
    return "Mark publication complete only after the video is published.";
  }
  if (state !== "NOT_STARTED" && runs.slice(0, index).some((run) => !isDone(run.state))) {
    return "Complete or skip the preceding stages first.";
  }
}

export function downstreamInvalidations<T extends Run>(runs: T[], index: number, state: StageState) {
  if (!isDone(runs[index].state) || isDone(state)) return [];
  return runs.slice(index + 1).filter((run) => run.state !== "NOT_STARTED" && run.state !== "OUTDATED");
}
