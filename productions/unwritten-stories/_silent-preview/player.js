import * as T from "three";
import { gsap } from "../../../channels/unwritten-stories/node_modules/gsap/index.js";
import { verticalFov } from "../../../channels/unwritten-stories/shared/camera-director.js";
import { applyHandheld } from "../03-hotel-guest-visual-type/handheld-camera.js";

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const mix = (a, b, u) => a + (b - a) * u;
export const ease = (a, b, u) => T.MathUtils.smoothstep(u, a, b);
export const words = text => text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? [];
const wpm = 165;
const aspect = 16 / 9;

export async function mount({ shots, draw, script = "./SCRIPT.reconstructed.md" }) {
  const response = await fetch(script);
  if (!response.ok) throw new Error("Preview narration could not be loaded.");
  const narration = (await response.text()).split("## Narration\n\n")[1]?.trim().split(/\n\s*\n/);
  if (narration?.length !== shots.length) throw new Error("Each shot needs exactly one narration paragraph.");
  const canvas = document.querySelector("canvas");
  const stage = document.querySelector("[data-composition-id]");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.setClearColor(0x171722);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(38, aspect, .025, 80);
  let wordStart = 0;
  const timed = shots.map((shot, i) => {
    const start = wordStart * 60 / wpm;
    const count = words(narration[i]).length;
    if (!count || !shot.title) throw new Error("Empty shot at " + i);
    const speech = {};
    if (shot.speakers) {
      for (const [index, quote] of [...narration[i].matchAll(/“([^”]+)”|"([^"]+)"/g)].entries()) {
        const name = shot.speakers[index];
        if (!name) continue;
        const offset = wordStart + words(narration[i].slice(0, quote.index)).length;
        speech[name] ??= [];
        speech[name].push(...words(quote[1] ?? quote[2]).map((word, j) => ({
          word, start: (offset + j) * 60 / wpm, end: (offset + j + 1) * 60 / wpm,
        })));
      }
    }
    wordStart += count;
    return { ...shot, id: i + 1, start, end: wordStart * 60 / wpm, count, speech };
  });
  const duration = timed.at(-1).end;
  stage.dataset.duration = duration;
  const slider = document.querySelector("#seek");
  const toggle = document.querySelector("#play");
  const timecode = document.querySelector("#clock");
  slider.max = duration;
  const clock = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  let current = 0;
  let playing = false;
  let origin = 0;
  let animationFrame;
  function seek(seconds) {
    current = T.MathUtils.clamp(seconds, 0, duration);
    const shot = timed.findLast(item => item.start <= current) ?? timed[0];
    const elapsed = current - shot.start;
    const progress = elapsed / (shot.end - shot.start);
    const { scene, frame, evidence } = draw({ shot, elapsed, progress, t: current, renderer });
    const pos = V(...frame.pos);
    const aim = V(...frame.aim);
    if (frame.move) pos.addScaledVector(V(...frame.move), ease(0, 1, progress));
    if (frame.follow) aim.addScaledVector(V(...frame.follow), ease(0, 1, progress));
    camera.fov = verticalFov(frame.lens ?? 44, aspect);
    camera.updateProjectionMatrix();
    applyHandheld(camera, pos, aim, current, frame.steadiness ?? .5);
    renderer.render(scene, camera);
    slider.value = current;
    slider.setAttribute("aria-valuetext", clock(current));
    timecode.value = clock(current) + " / " + clock(duration);
    return { id: shot.id, title: shot.title, x: current, evidence, camera: camera.position.toArray() };
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(animationFrame);
    toggle.textContent = "Play";
  }
  function tick(now) {
    seek((now - origin) / 1000);
    if (current >= duration) pause();
    if (playing) animationFrame = requestAnimationFrame(tick);
  }
  toggle.addEventListener("click", () => {
    if (playing) return pause();
    if (current >= duration) seek(0);
    playing = true;
    toggle.textContent = "Pause";
    origin = performance.now() - current * 1000;
    animationFrame = requestAnimationFrame(tick);
  });
  slider.addEventListener("input", () => {
    seek(Number(slider.value));
    origin = performance.now() - current * 1000;
  });
  const playhead = { seconds: 0 };
  const timeline = gsap.timeline({ paused: true });
  timeline.to(playhead, { seconds: duration, duration, ease: "none", onUpdate: () => seek(playhead.seconds) });
  window.__timelines ??= {};
  window.__timelines[stage.dataset.compositionId] = timeline;
  window.episode = { duration, timing: timed, seek, get playing() { return playing; } };
  seek(0);
}
