"""Phase 7 articulation & deformation validation across all required poses."""
import base64
import http.server
import threading
from pathlib import Path
import cv2
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = (ROOT / "../../productions/unwritten-stories/performance-tests/design/revised").resolve()
OUT.mkdir(parents=True, exist_ok=True)

HTML = """<!doctype html>
<script type="importmap">
  { "imports": { "three": "/node_modules/three/build/three.module.js" } }
</script>
<script type="module">
  import * as T from "three";
  import { actor } from "/performance/actor.js";

  const scene = new T.Scene();
  scene.background = new T.Color(0x3a4859);
  const camera = new T.PerspectiveCamera(28, 1, 0.02, 20);
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(420, 420);
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  document.body.append(renderer.domElement);

  scene.add(new T.HemisphereLight(0xfff1e4, 0x556478, 1.38));
  const key = new T.DirectionalLight(0xffd2a0, 1.95);
  key.position.set(2.4, 3.2, 3.6);
  key.castShadow = true;
  scene.add(key);
  const rim = new T.DirectionalLight(0xa4bfd9, 0.72);
  rim.position.set(-2.8, 1.8, -2.6);
  scene.add(rim);

  const a = actor(scene);
  const q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));

  window.renderStudy = (kind) => {
    const p = { position: new T.Vector3(0, 0.944, 0) };
    let cam = [0.75, 1.05, 2.55], look = [0, 0.95, 0];
    if (kind === "idle") {
      p.yaw = 0.32;
      p.breath = 0.8;
      cam = [1.0, 1.0, 3.6]; look = [0, 0.88, 0];
    } else if (kind === "walking") {
      p.position = new T.Vector3(0, 0.918, 0);
      p.yaw = 0.75;
      p.twist = 0.14;
      const ry = (v) => v.applyAxisAngle(new T.Vector3(0, 1, 0), p.yaw);
      p.feet = [
        { point: ry(new T.Vector3(-0.10, 0.14, 0.22)), pitch: 0.22 },
        { point: ry(new T.Vector3(0.10, 0.088, -0.20)), pitch: -0.18 },
      ];
      p.hands = [
        { point: ry(new T.Vector3(-0.22, 0.92, -0.16)), rotation: q(0, p.yaw, -1.3), curl: 0.15 },
        { point: ry(new T.Vector3(0.22, 0.95, 0.22)), rotation: q(0, p.yaw, 1.3), curl: 0.15 },
      ];
      cam = [2.4, 1.0, 2.4]; look = [0, 0.88, 0];
    } else if (kind === "sitting") {
      p.position = new T.Vector3(0, 0.565, -0.26);
      p.lean = 0.12;
      p.feet = [
        { point: new T.Vector3(-0.10, 0.088, 0.14) },
        { point: new T.Vector3(0.10, 0.088, 0.14) },
      ];
      p.hands = [
        { point: new T.Vector3(-0.19, 0.72, 0.06), rotation: q(0.6, 0, -1.2), curl: 0.25 },
        { point: new T.Vector3(0.19, 0.72, 0.06), rotation: q(0.6, 0, 1.2), curl: 0.25 },
      ];
      cam = [2.05, 0.85, 1.65]; look = [0, 0.65, -0.06];
    } else if (kind === "arm_raising") {
      p.yaw = 0.35;
      const ry = (v) => v.applyAxisAngle(new T.Vector3(0, 1, 0), p.yaw);
      p.hands = [
        { point: ry(new T.Vector3(-0.32, 1.68, 0.14)), pole: new T.Vector3(-0.6, -0.4, -0.4), rotation: q(0, p.yaw, -2.5), curl: 0.1 },
        { point: ry(new T.Vector3(0.42, 1.44, 0.20)), pole: new T.Vector3(0.6, -0.4, -0.4), rotation: q(0, p.yaw, 1.6), curl: 0.1 },
      ];
      cam = [0.85, 1.32, 2.65]; look = [0, 1.25, 0];
    } else if (kind === "elbow_bending") {
      p.yaw = 0.75;
      const ry = (v) => v.applyAxisAngle(new T.Vector3(0, 1, 0), p.yaw);
      p.hands = [
        { point: ry(new T.Vector3(-0.20, 1.30, 0.24)), rotation: q(0.5, p.yaw + 0.4, -1.2), curl: 0.4 },
        { point: ry(new T.Vector3(0.20, 1.28, 0.26)), rotation: q(0.5, p.yaw - 0.4, 1.2), curl: 0.4 },
      ];
      cam = [1.25, 1.22, 1.35]; look = [0, 1.16, 0.10];
    } else if (kind === "knee_bending") {
      p.position = new T.Vector3(0, 0.74, 0);
      p.feet = [
        { point: new T.Vector3(-0.10, 0.088, -0.02) },
        { point: new T.Vector3(0.10, 0.26, -0.32), pitch: 0.45 },
      ];
      cam = [1.95, 0.65, 1.25]; look = [0, 0.56, -0.06];
    } else if (kind === "head_rotation") {
      p.turn = -0.58;
      p.pitch = 0.22;
      p.tilt = 0.18;
      p.gaze = -0.6;
      cam = [0.35, 1.56, 0.85]; look = [0, 1.52, 0];
    } else if (kind === "finger_articulation") {
      p.hands = [
        { point: new T.Vector3(-0.12, 1.06, 0.36), rotation: q(-0.3, 0.7, -1.4), curl: 0.92, pointing: true, thumb: 0.85 },
        { point: new T.Vector3(0.12, 1.06, 0.36), rotation: q(-0.3, -0.7, 1.4), curl: 0.78, hook: 0.7, thumb: 0.1 },
      ];
      cam = [0, 1.04, 0.88]; look = [0, 0.98, 0.34];
    } else if (kind === "facial_expressions") {
      p.turn = 0.22; p.brow = -0.38; p.squint = -0.28; p.jaw = 0.78; p.round = 0.45; p.gaze = 0.5;
      cam = [0.16, 1.54, 0.72]; look = [0, 1.51, 0];
    }
    a.pose(0, p);
    camera.position.set(...cam);
    camera.lookAt(...look);
    renderer.render(scene, camera);
    return document.querySelector("canvas").toDataURL("image/png").split(",")[1];
  };
</script>
"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == "/__pose_val__.html":
            data = HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()


def main():
    import os
    os.chdir(ROOT)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    studies = [
        ("idle", "Idle"),
        ("walking", "Walking"),
        ("sitting", "Sitting"),
        ("arm_raising", "Arm Raising"),
        ("elbow_bending", "Elbow Bending"),
        ("knee_bending", "Knee Bending"),
        ("head_rotation", "Head Rotation"),
        ("finger_articulation", "Finger Articulation"),
        ("facial_expressions", "Facial Expression"),
    ]
    tiles = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{server.server_port}/__pose_val__.html")
        page.wait_for_function("!!window.renderStudy", timeout=5000)
        for key, label in studies:
            b64 = page.evaluate("k => window.renderStudy(k)", key)
            arr = np.frombuffer(base64.b64decode(b64), dtype=np.uint8)
            img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            cv2.rectangle(img, (0, 0), (420, 34), (16, 25, 35), -1)
            cv2.putText(img, label, (12, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 223, 172), 2)
            tiles.append(img)
        browser.close()
    grid = np.vstack([
        np.hstack(tiles[0:3]),
        np.hstack(tiles[3:6]),
        np.hstack(tiles[6:9]),
    ])
    cv2.imwrite(str(OUT / "animation_validation.png"), grid)
    print("Saved animation_validation.png")


if __name__ == "__main__":
    main()
