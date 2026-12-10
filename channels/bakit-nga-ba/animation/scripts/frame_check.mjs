// Framing linter: node scripts/frame_check.mjs <episode dir> — projects every actor head through each shot camera.
import * as T from "three";
const dir = process.argv[2] ?? "src/videos/tv";
const { PLAN, SHOTS } = await import(new URL(`../${dir}/PLAN.ts`, import.meta.url).href);
const V = (a) => new T.Vector3(...a);
const cam = new T.PerspectiveCamera(50, 1080 / 1920, .05, 400);

function posAt(actor, t) {
  let p = actor.initialPos.slice();
  for (const w of actor.waypoints ?? []) if (w.sec <= t) p = w.pos.slice();
  return V(p);
}

function project(shot, t, actor) {
  const key = shot.keys.reduce((a, k) => (k.sec <= t ? k : a), shot.keys[0]);
  cam.fov = key.fov;
  cam.position.copy(V(key.camPos));
  cam.lookAt(V(key.target));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const p = posAt(actor, t), h = actor.character.heightM;
  const feet = V([p.x, 0, p.z]).project(cam), top = V([p.x, h, p.z]).project(cam);
  return { dist: cam.position.distanceTo(V([p.x, h * .55, p.z])), height: Math.abs(top.y - feet.y) / 2, x: top.x, y: top.y, front: top.z < 1 };
}

const samples = (shot) => [shot.startSec + .25, (shot.startSec + shot.endSec) / 2, shot.endSec - .1];
const rows = [];
for (const shot of SHOTS) {
  for (const t of samples(shot)) {
    const key = shot.keys.reduce((a, k) => (k.sec <= t ? k : a), shot.keys[0]);
    cam.fov = key.fov;
    cam.position.copy(V(key.camPos));
    cam.lookAt(V(key.target));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const actor of PLAN.actors) {
      if (actor.setId !== shot.setId) continue;
      const p = posAt(actor, t);
      if (!p) continue;
      const h = actor.character.heightM;
      const feet = V([p.x, 0, p.z]), top = V([p.x, h, p.z]);
      const pFeet = feet.clone().project(cam), pTop = top.clone().project(cam);
      if (pFeet.z > 1 || pTop.z > 1 || pFeet.z < -1) continue;
      const dist = cam.position.distanceTo(V([p.x, h * .55, p.z]));
      const heightFrac = Math.abs(pTop.y - pFeet.y) / 2;
      const onScreen = Math.abs(pTop.x) < 1 && Math.abs(pTop.y) < 1.4;
      const bad = onScreen && (heightFrac > .92 || Math.abs(pTop.y) > .95 || dist < 2.2);
      if (bad || onScreen)
        rows.push({
          shot: shot.id, name: shot.name, arch: shot.archetype, t: +t.toFixed(2), who: actor.character.id,
          dist: +dist.toFixed(2), heightPct: +(heightFrac * 100).toFixed(0),
          ndcX: +pTop.x.toFixed(2), ndcY: +pTop.y.toFixed(2), flag: bad ? "TIGHT" : "",
        });
    }
  }
}
console.table(rows.filter((r) => r.flag || r.heightPct > 60));
console.log(`${rows.filter((r) => r.flag).length} tight framings of ${rows.length} on-screen actor samples`);

const fixAt = Number(process.argv[process.argv.indexOf("--fix") + 1] ?? 0);
if (process.argv.includes("--fix")) {
  for (const shot of SHOTS) {
    const key = shot.keys[0], target = V(key.target), base = V(key.camPos), delta = base.clone().sub(target);
    const withK = (k) => ({ ...shot, keys: [{ ...key, camPos: target.clone().addScaledVector(delta, k).toArray() }] });
    let worst = 1;
    for (const t of samples(shot)) for (const actor of PLAN.actors.filter((a) => a.setId === shot.setId)) {
      const start = project(withK(1), t, actor);
      if (!start.front || Math.abs(start.x) > 1 || Math.abs(start.y) > 1.2) continue;
      let lo = 1, hi = 6;
      for (let i = 0; i < 22; i++) {
        const k = (lo + hi) / 2, m = project(withK(k), t, actor);
        if (m.height <= fixAt && Math.abs(m.y) <= .9 && m.dist >= 2.2) hi = k; else lo = k;
      }
      worst = Math.max(worst, hi);
    }
    if (worst > 1.02) console.log(`shot ${shot.id}\t${shot.name}\tk=${worst.toFixed(2)}\t[${target.clone().addScaledVector(delta, worst).toArray().map((n) => +n.toFixed(2)).join(", ")}]`);
  }
}
