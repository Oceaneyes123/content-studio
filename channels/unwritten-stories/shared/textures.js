import * as THREE from "three";
export { createScreenTexture, createIdCardTexture } from "./legacy-textures.js";
export function createContactShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, "rgba(2, 6, 23, 0.58)");
  grad.addColorStop(0.55, "rgba(2, 6, 23, 0.24)");
  grad.addColorStop(1, "rgba(2, 6, 23, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createCalloutTexture(label, accent = "#22d3ee") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fillRect(4, 4, 504, 120);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = accent;
  ctx.font = "bold 34px monospace";
  ctx.textAlign = "center";
  ctx.fillText(label, 256, 76);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural multi-shape mouth textures: smile, open, round, shock, worried, smug.
 */
export function createMouthTextureSet() {
  const shapes = {};
  for (const mode of ["smile", "open", "round", "shock", "worried", "smug"]) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 128, 64);

    if (mode === "smile") {
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(64, 22, 34, 0.25, Math.PI - 0.25);
      ctx.stroke();
    } else if (mode === "open") {
      ctx.fillStyle = "#450a0a";
      ctx.beginPath();
      ctx.ellipse(64, 32, 36, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(36, 14, 56, 10);
      ctx.fillStyle = "#f87171";
      ctx.beginPath();
      ctx.ellipse(64, 46, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === "round") {
      ctx.fillStyle = "#450a0a";
      ctx.beginPath();
      ctx.ellipse(64, 32, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === "shock") {
      ctx.fillStyle = "#450a0a";
      ctx.beginPath();
      ctx.ellipse(64, 32, 26, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fecaca";
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (mode === "worried") {
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(28, 42);
      ctx.quadraticCurveTo(64, 22, 100, 42);
      ctx.stroke();
    } else {
      // smug
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(32, 36);
      ctx.quadraticCurveTo(74, 40, 102, 22);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    shapes[mode] = tex;
  }
  return shapes;
}
