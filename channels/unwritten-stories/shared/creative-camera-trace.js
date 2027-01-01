/**
 * Capture evaluated camera poses, not storyboard descriptions.
 * evaluateAt(t) must run the real episode's camera update path (including drift/shake).
 * Use a dedicated camera or restore the original preview time after sampling.
 */
export function captureCreativeCameraTrace({ channelId = "unwritten-stories", production, shots, duration, camera, evaluateAt }) {
  if (!camera?.isPerspectiveCamera || typeof camera.getEffectiveFOV !== "function") {
    throw new Error("Camera motion traces require a Three.js PerspectiveCamera.");
  }
  const validTags = new Set(["LOCKED_EVIDENCE", "SHOCK_HOLD", "MOTIVATED_MOVE", "SUBTLE_DRIFT"]);
  if (!Number.isFinite(duration) || duration <= 0 || !shots.length || typeof evaluateAt !== "function") throw new Error("Provide the episode's real shot timeline, duration and camera evaluator.");
  return {
    version: 1, channelId, production,
    shots: shots.map((shot, i) => {
      const start = shot.start;
      const end = shots[i + 1]?.start ?? duration;
      if (!Number.isFinite(start) || start < 0 || end <= start || end > duration) throw new Error("Invalid shot boundaries.");
      const count = Math.ceil((end - start) * 8);
      const samples = Array.from({ length: count + 1 }, (_, index) => {
        const time = (end - start) * index / count;
        evaluateAt(index === count ? Math.max(start, end - 0.000001) : start + time);
        camera.updateWorldMatrix(true, false);
        return { time, position: camera.getWorldPosition(camera.position.clone()).toArray(), quaternion: camera.getWorldQuaternion(camera.quaternion.clone()).toArray(), fov: camera.getEffectiveFOV() };
      });
      return {
        id: String(shot.id ?? i + 1), start, end,
        motionTag: validTags.has(shot.motionTag) ? shot.motionTag : "UNSPECIFIED",
        ...(shot.exceptionReason ? { exceptionReason: shot.exceptionReason } : {}),
        samples,
      };
    }),
  };
}
