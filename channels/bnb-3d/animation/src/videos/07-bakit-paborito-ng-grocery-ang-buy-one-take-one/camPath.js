import * as THREE from 'three';

const {clamp, lerp} = THREE.MathUtils;

function easeExpoOut(u) {
  return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
}

function easeExpoIn(u) {
  return u <= 0 ? 0 : Math.pow(2, 10 * (u - 1));
}

function easeSineIn(u) {
  return 1 - Math.cos((u * Math.PI) / 2);
}

function smooth(u) {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
}

// Deterministic pseudo-random shake value in [-1, 1] without runtime state
function hashNoise(x) {
  const s = Math.sin(x * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

/**
 * Pure deterministic JS port of animation-skill-claude's continuous CamPath engine:
 *  - Every major sentence beat lands via EXPO ease-out slam()/whip()
 *  - Automatic _creepTo() accelerates gently forward + lateral drift between every landing
 *  - True orbit() reads exact current camera azimuth/radius/height so arcs never pop (Lesson 46)
 *  - exit() accelerates out (EXPO ease-in) into next world's slam() for seamless whip-match transitions
 *  - shake() adds deterministic impact feedback on physical hits
 *  - Enforces non-overlapping move windows (Lessons 72-73)
 */
export class CamPath {
  constructor({creep = 0.22} = {}) {
    this.creep = creep;
    this.keys = [];
    this.shakes = [];
    this.warnings = [];
    this.moves = [];
  }

  _last() {
    return this.keys.length ? this.keys[this.keys.length - 1] : null;
  }

  start(sec, pos, aim, fov = 42) {
    this.keys.push({
      t: sec,
      pos: new THREE.Vector3(...pos),
      aim: new THREE.Vector3(...aim),
      fov,
      style: 'creep',
    });
    return this;
  }

  _creepTo(sec) {
    const k = this._last();
    if (!k || sec <= k.t + 0.03) return;
    const prev = this.keys.length > 1 ? this.keys[this.keys.length - 2] : null;
    const tf = Math.min(1.0, (sec - k.t) / 1.5);
    const v = k.aim.clone().sub(k.pos);
    const dist = v.length();
    const fwd = dist > 1e-6 ? v.clone().divideScalar(dist) : new THREE.Vector3(0, 0, -1);

    const d = prev ? k.pos.clone().sub(prev.pos) : new THREE.Vector3();
    const lat = d.clone().sub(fwd.clone().multiplyScalar(d.dot(fwd)));
    const drift = lat.length() > 1e-6
      ? lat.normalize().multiplyScalar(Math.min(0.18, lat.length() * 0.08) * tf)
      : new THREE.Vector3();

    const daRaw = prev ? k.aim.clone().sub(prev.aim) : new THREE.Vector3();
    const da = daRaw.length() > 1e-6
      ? daRaw.normalize().multiplyScalar(Math.min(0.08, daRaw.length() * 0.05) * tf)
      : new THREE.Vector3();

    this.keys.push({
      t: sec,
      pos: k.pos.clone().addScaledVector(fwd, dist * this.creep * tf).add(drift),
      aim: k.aim.clone().add(da),
      fov: k.fov * (1 - 0.025 * tf), // subtle push-tighten like +2.5% lens
      style: 'creep',
    });
  }

  _warnStart(kind, t0, t1, planned) {
    const k = this._last();
    if (!k) return;
    if (k.t >= t1) {
      this.warnings.push(`CAMWARN ${kind} landing ${t1.toFixed(2)}s: prev key at ${k.t.toFixed(2)}s (out of order)`);
    } else if (k.t > t0 + 0.03) {
      this.warnings.push(`CAMWARN ${kind} ${t0.toFixed(2)}-${t1.toFixed(2)}s: starts late at ${k.t.toFixed(2)}s (${(t1 - k.t).toFixed(2)}s vs ${planned.toFixed(2)}s)`);
    }
  }

  slam(secLand, pos, aim, fov = null, durSec = 0.42) {
    const t0 = secLand - durSec;
    this._warnStart('slam', t0, secLand, durSec);
    this._creepTo(t0);
    const last = this._last();
    last.style = 'slam';
    this.moves.push({t0: last.t, t1: secLand, kind: 'slam'});
    this.keys.push({
      t: secLand,
      pos: new THREE.Vector3(...pos),
      aim: new THREE.Vector3(...aim),
      fov: fov ?? last.fov,
      style: 'creep',
    });
    return this;
  }

  whip(secLand, pos, aim, fov = null, durSec = 0.25) {
    return this.slam(secLand, pos, aim, fov, durSec);
  }

  push(t0, t1, pos, aim, fov = null) {
    this._warnStart('push', t0, t1, t1 - t0);
    this._creepTo(t0);
    const last = this._last();
    last.style = 'push';
    this.moves.push({t0: last.t, t1, kind: 'push'});
    this.keys.push({
      t: t1,
      pos: new THREE.Vector3(...pos),
      aim: new THREE.Vector3(...aim),
      fov: fov ?? last.fov,
      style: 'creep',
    });
    return this;
  }

  // Smooth circular orbit around center; reads exact current azimuth/radius/height (Lesson 46!)
  orbit(t0, t1, center, radius, azDegEnd, yEnd, fovEnd = null, aimY = null) {
    this._warnStart('orbit', t0, t1, t1 - t0);
    this._creepTo(t0);
    const c = new THREE.Vector3(...center);
    const last = this._last();
    const aimEnd = new THREE.Vector3(c.x, aimY ?? c.y, c.z);
    const d = last.pos.clone().sub(c);
    const azStart = Math.atan2(d.x, d.z) * (180 / Math.PI);
    const rStart = Math.hypot(d.x, d.z);
    const yStart = last.pos.y;
    let azEnd = azDegEnd;
    if (Math.abs(azEnd - azStart) > 180) {
      azEnd += 360 * Math.round((azStart - azEnd) / 360);
    }
    const fStart = last.fov;
    const fEnd = fovEnd ?? fStart;
    if (last.t < t0 - 0.01) {
      this.keys.push({
        t: t0,
        pos: last.pos.clone(),
        aim: last.aim.clone(),
        fov: fStart,
        style: 'linear',
      });
    } else {
      last.style = 'linear';
    }
    const steps = Math.max(8, Math.round((t1 - t0) * 30));
    this.moves.push({t0, t1, kind: 'orbit'});
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const s = smooth(u);
      const a = ((azStart + (azEnd - azStart) * s) * Math.PI) / 180;
      const r = lerp(rStart, radius, s);
      const y = lerp(yStart, yEnd, s);
      this.keys.push({
        t: lerp(t0, t1, u),
        pos: new THREE.Vector3(c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r),
        aim: last.aim.clone().lerp(aimEnd, s),
        fov: lerp(fStart, fEnd, s),
        style: i < steps ? 'linear' : 'creep',
      });
    }
    return this;
  }

  exit(t0, t1, pos, aim, fov = null) {
    this._warnStart('exit', t0, t1, t1 - t0);
    this._creepTo(t0);
    const last = this._last();
    last.style = 'exit';
    this.moves.push({t0: last.t, t1, kind: 'exit'});
    this.keys.push({
      t: t1,
      pos: new THREE.Vector3(...pos),
      aim: new THREE.Vector3(...aim),
      fov: fov ?? last.fov,
      style: 'creep',
    });
    return this;
  }

  shake(sec, durSec = 0.24, amp = 0.065) {
    this.shakes.push({t: sec, dur: durSec, amp});
    return this;
  }

  apply(camera, sec) {
    const ks = this.keys;
    if (!ks.length) return;
    let pos, aim, fov;
    if (sec <= ks[0].t) {
      pos = ks[0].pos.clone();
      aim = ks[0].aim.clone();
      fov = ks[0].fov;
    } else if (sec >= ks[ks.length - 1].t) {
      const l = ks[ks.length - 1];
      pos = l.pos.clone();
      aim = l.aim.clone();
      fov = l.fov;
    } else {
      let i = 0;
      for (let j = 0; j < ks.length - 1; j++) {
        if (sec >= ks[j].t && sec <= ks[j + 1].t) {
          i = j;
          break;
        }
      }
      const a = ks[i];
      const b = ks[i + 1];
      const u = clamp((sec - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
      let s = u;
      if (a.style === 'slam') s = easeExpoOut(u);
      else if (a.style === 'exit') s = easeExpoIn(u);
      else if (a.style === 'push') s = smooth(u);
      else if (a.style === 'creep') s = easeSineIn(u);
      pos = a.pos.clone().lerp(b.pos, s);
      aim = a.aim.clone().lerp(b.aim, s);
      fov = lerp(a.fov, b.fov, s);
    }

    // Add damped deterministic impact shakes on physical hits
    for (const sh of this.shakes) {
      if (sec >= sh.t && sec <= sh.t + sh.dur) {
        const u = (sec - sh.t) / sh.dur;
        const env = Math.sin((1 - u) * Math.PI * 0.5);
        const phase = (sec - sh.t) * 65 + sh.t * 17.3;
        const sx = hashNoise(phase) * sh.amp * env;
        const sy = hashNoise(phase + 11.4) * sh.amp * env;
        aim.x += sx;
        aim.y += sy;
        pos.x += sx * 0.35;
        pos.y += sy * 0.35;
      }
    }

    camera.position.copy(pos);
    camera.lookAt(aim);
    if (Math.abs(camera.fov - fov) > 1e-4) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }
}
