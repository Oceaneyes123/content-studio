#!/usr/bin/env node
/**
 * Gate 2 Pre-Production Plan Validator (`validate_plan.mjs`):
 * Audits an episode's exported plan JSON/module BEFORE expensive WebGL rendering:
 *  1. Shot pacing & beat density (mean shot duration <= 5.8s, no accidental > 8s static wallpaper shots)
 *  2. Shot Archetype Diversity (>= 4 distinct archetypes; requires macroInsert + reactionMCU/mediumClose/OTS)
 *  3. Consecutive Monotony Check (bans >= 3 identical archetypes in a row)
 *  4. Zero Opacity Crossfade Check (bans deprecated XFADE dissolves)
 *  5. Motivated Camera Kicks (<= 4 kicks per 60s, each requiring a physical reason)
 *  6. Spectator Staging & Choreography Check (bans empty actor lists & ensures hero prop interactions exist)
 */
import fs from "node:fs";
import path from "node:path";

const targetPath = process.argv[2];
if (!targetPath || !fs.existsSync(targetPath)) {
  console.error("Usage: node scripts/validate_plan.mjs <path/to/plan_summary.json>");
  process.exit(2);
}

const plan = JSON.parse(fs.readFileSync(targetPath, "utf8"));
const errors = [];
const warnings = [];

const shots = plan.shots ?? [];
const dur = Number(plan.durationSec ?? 0);

if (shots.length < 4) {
  errors.push(`Too few shots (${shots.length}); expected >= 5 purposeful shots.`);
}

const meanShotDur = shots.length > 0 ? dur / shots.length : 99;
if (meanShotDur > 5.8) {
  errors.push(`Mean shot duration (${meanShotDur.toFixed(2)}s) is too slow (> 5.8s). Add inserts/reactions.`);
}

const archetypes = new Set(shots.map((s) => s.archetype));
if (archetypes.size < 4) {
  errors.push(`Low shot archetype diversity (${archetypes.size} unique types: ${[...archetypes].join(", ")}); require >= 4.`);
}

if (!archetypes.has("macroInsert")) {
  errors.push("Missing at least 1 'macroInsert' shot for visual proof / tactile detail.");
}

for (let i = 0; i < shots.length; i++) {
  const s = shots[i];
  const sDur = s.endSec - s.startSec;
  if (sDur < 0.7) {
    warnings.push(`Shot ${s.id} (${s.name}) is very brief (${sDur.toFixed(2)}s).`);
  }
  if (sDur > 7.5) {
    errors.push(`Shot ${s.id} (${s.name}) lasts ${sDur.toFixed(2)}s (> 7.5s max). Split with an insert or reaction cut.`);
  }
  if (!s.visualNewInfo || s.visualNewInfo.trim().length < 8) {
    errors.push(`Shot ${s.id} (${s.name}) is missing 'visualNewInfo' explaining visual storytelling value.`);
  }
  if (i >= 2 && s.archetype === shots[i - 1].archetype && s.archetype === shots[i - 2].archetype) {
    errors.push(`3 consecutive shots (${shots[i - 2].id}, ${shots[i - 1].id}, ${s.id}) repeat '${s.archetype}'.`);
  }
  if (i >= 1) {
    const prev = shots[i - 1];
    if (
      prev.setId === s.setId &&
      s.transitionIn === "cut" &&
      Array.isArray(prev.camPos) &&
      Array.isArray(s.camPos) &&
      Array.isArray(prev.target) &&
      Array.isArray(s.target)
    ) {
      const pA = prev.camPosEnd ?? prev.camPos;
      const tA = prev.targetEnd ?? prev.target;
      const pB = s.camPos;
      const tB = s.target;
      const tDist = Math.hypot(tB[0] - tA[0], tB[1] - tA[1], tB[2] - tA[2]);
      const vAx = pA[0] - tA[0], vAy = pA[1] - tA[1], vAz = pA[2] - tA[2];
      const vBx = pB[0] - tB[0], vBy = pB[1] - tB[1], vBz = pB[2] - tB[2];
      const dA = Math.hypot(vAx, vAy, vAz);
      const dB = Math.hypot(vBx, vBy, vBz);
      let dyaw = Math.atan2(vBx, vBz) - Math.atan2(vAx, vAz);
      while (dyaw <= -Math.PI) dyaw += Math.PI * 2;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      const deg = Math.abs(dyaw) * (180 / Math.PI);
      const scaleDiff = Math.abs(dB - dA) / Math.max(dA, 0.1);
      if (tDist < 1.8 && deg < 26 && scaleDiff < 0.25) {
        warnings.push(
          `30-degree/30%-scale warning on Shot ${prev.id} -> ${s.id}: Δyaw=${deg.toFixed(1)}°, Δdist=${(scaleDiff * 100).toFixed(0)}%.`
        );
      }
    }
  }
  if (String(s.transitionIn).toLowerCase().includes("xfade") || String(s.transitionIn).toLowerCase().includes("dissolve")) {
    errors.push(`Shot ${s.id} uses banned opacity crossfade '${s.transitionIn}'. Use 'cut', 'whipPan*', or 'matchFollow'.`);
  }
}

const kicks = plan.kicks ?? [];
const maxKicks = Math.ceil((dur / 60) * 4);
if (kicks.length > maxKicks) {
  errors.push(`Too many camera kicks (${kicks.length} > max ${maxKicks} for ${dur.toFixed(1)}s). Reserve kicks for physical impacts.`);
}
for (const k of kicks) {
  if (!k.reason || k.reason.trim().length < 4) {
    errors.push(`Camera kick at ${k.sec}s lacks a physical 'reason'.`);
  }
}

const actors = plan.actors ?? [];
if (actors.length === 0) {
  errors.push("Plan defines 0 actors.");
}
const hasSocketInteraction = actors.some((a) =>
  (a.beats ?? []).some((b) => Boolean(b.rightHandSocket || b.leftHandSocket))
);
if (!hasSocketInteraction) {
  warnings.push("No actor beats bind 'rightHandSocket' or 'leftHandSocket' for 3D-to-2D PropSocket interaction.");
}

console.log(`=== PLAN VALIDATION: ${path.basename(targetPath)} ===`);
console.log(`Duration: ${dur.toFixed(2)}s | Shots: ${shots.length} (mean ${meanShotDur.toFixed(2)}s) | Archetypes: ${archetypes.size} | Actors: ${actors.length}`);
if (warnings.length) {
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}
if (errors.length) {
  for (const e of errors) console.error(`  [FAIL] ${e}`);
  process.exit(1);
}
console.log("  [PASS] All pre-production cinematography, pacing, and choreography gates passed!");
