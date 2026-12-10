import { describe, expect, it } from "vitest";
import { checkTransition, downstreamInvalidations, pipelineGroup, stageKeys, validateWorkflow, type StageState } from "../src/domain/workflow";
import { engineSchema, productionSchema } from "../src/server/validation";

const stage = (key: string, state: StageState) => ({ key, state });

describe("manual workflow", () => {
  it("blocks work when its predecessor is unfinished", () => {
    const runs = [stage("BRIEF", "RUNNING"), stage("RESEARCH", "NOT_STARTED")];
    expect(checkTransition(runs, 1, "RUNNING")).toMatch(/preceding/);
    expect(checkTransition(runs, 1, "NOT_STARTED")).toBeUndefined();
  });

  it("invalidates downstream work on reopen and keeps untouched stages", () => {
    const runs = [stage("BRIEF", "COMPLETED"), stage("RESEARCH", "RUNNING"), stage("SCRIPT_GENERATION", "NOT_STARTED")];
    expect(downstreamInvalidations(runs, 0, "REVISION_REQUESTED")).toEqual([runs[1]]);
    expect(downstreamInvalidations(runs, 0, "SKIPPED")).toEqual([]);
  });

  it("keeps publication in Ready until it is confirmed", () => {
    const ready = stage("READY_TO_PUBLISH", "COMPLETED");
    expect(pipelineGroup([ready, stage("PUBLISHED", "NOT_STARTED")])).toBe("Ready");
    expect(pipelineGroup([ready, stage("PUBLISHED", "COMPLETED")])).toBe("Published");
    expect(checkTransition([ready, stage("PUBLISHED", "NOT_STARTED")], 1, "SKIPPED")).toMatch(/publication complete/);
  });

  it("validates custom workflows and allows omitting research", () => {
    expect(validateWorkflow(stageKeys.filter((key) => key !== "RESEARCH"))).toBe(true);
    expect(validateWorkflow(["IDEA", "BRIEF", "BRIEF", "READY_TO_PUBLISH", "PUBLISHED"])).toBe(false);
    expect(validateWorkflow(["IDEA", "BRIEF", "PUBLISHED"])).toBe(false);
  });
});

describe("input boundaries", () => {
  it("accepts Windows and Linux engine paths and rejects relative paths", () => {
    const path = engineSchema.shape.repositoryPath;
    expect(path.safeParse("E:\\Projects\\engine").success).toBe(true);
    expect(path.safeParse("/home/dave/engine").success).toBe(true);
    expect(path.safeParse("../engine").success).toBe(false);
    expect(path.safeParse("E:engine").success).toBe(false);
  });

  it("rejects invalid publication dates", () => {
    expect(productionSchema.shape.publishAt.safeParse("2026-02-29").success).toBe(false);
    expect(productionSchema.shape.publishAt.safeParse("2028-02-29").success).toBe(true);
  });
});
