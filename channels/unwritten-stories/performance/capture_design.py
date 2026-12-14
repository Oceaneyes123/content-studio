import base64
import http.server
import os
import threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parent.parent)
OUT = Path("../../productions/unwritten-stories/performance-tests/design").resolve()
OUT.mkdir(parents=True, exist_ok=True)
CHAR_REF = Path("visual-identity/v1/char.png").resolve()

HTML = """<!doctype html>
<script type="importmap">
  { "imports": { "three": "/node_modules/three/build/three.module.js" } }
</script>
<script type="module">
  import * as T from "three";
  import { actor } from "/performance/actor.js";

  const scene = new T.Scene();
  scene.background = new T.Color(0x4b5767);
  let camera = new T.PerspectiveCamera(26, 1, 0.02, 20);
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(720, 720);
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  document.body.append(renderer.domElement);

  // Studio shadow-catcher floor plane at y=0 for grounded loafer contact shadows
  const floor = new T.Mesh(
    new T.PlaneGeometry(3, 3),
    new T.ShadowMaterial({ opacity: 0.36 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.001;
  floor.receiveShadow = true;
  scene.add(floor);

  scene.add(new T.HemisphereLight(0xfff1e4, 0x556478, 1.38));
  const key = new T.DirectionalLight(0xffd2a0, 1.95);
  key.position.set(2.4, 3.2, 3.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -1.2;
  key.shadow.camera.right = 1.2;
  key.shadow.camera.top = 2.0;
  key.shadow.camera.bottom = -0.5;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new T.DirectionalLight(0xa4bfd9, 0.72);
  rim.position.set(-2.8, 1.8, -2.6);
  scene.add(rim);

  const bounce = new T.DirectionalLight(0xd99e72, 0.42);
  bounce.position.set(0.4, -1.4, 2.4);
  scene.add(bounce);

  const a = actor(scene);

  window.renderPose = ({ cam, look, pose }) => {
    if (cam.length === 4) {
      const [w,h,y,height] = cam
      camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,12)
      renderer.setSize(Math.round(height*w/h),height)
      camera.position.set(0,y,4)
      camera.lookAt(0,y,0)
      pose.position=new T.Vector3(0,.944,0)
    } else {
      camera.position.set(...cam)
      camera.lookAt(...look)
    }
    a.pose(0, pose);
    renderer.render(scene, camera);
    return document.querySelector("canvas").toDataURL("image/png").split(",")[1];
  };
</script>
"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == "/__design_capture__.html":
            data = HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()


POSES = {
    "after-face.png": {
        "cam": [0.04, 1.505, 0.76],
        "look": [0, 1.505, 0],
        "pose": {"pitch": 0.02, "turn": 0, "tilt": 0},
    },
    "after-doubt.png": {
        "cam": [0.04, 1.505, 0.76],
        "look": [0, 1.505, 0],
        "pose": {
            "gaze": 0.75,
            "turn": 0.3,
            "tilt": -0.09,
            "brow": 0.24,
            "asym": 0.27,
            "squint": 0.28,
            "pitch": 0.08,
        },
    },
    "after-alarm.png": {
        "cam": [0.04, 1.505, 0.76],
        "look": [0, 1.505, 0],
        "pose": {
            "gaze": -0.1,
            "turn": -0.18,
            "brow": -0.35,
            "squint": -0.25,
            "jaw": 0.68,
            "pitch": -0.06,
        },
    },
    "after-turn.png": {
        "cam": [0.52, 1.515, 0.72],
        "look": [0, 1.505, 0],
        "pose": {"pitch": 0.02},
    },
    "after-side.png": {
        "cam": [0.86, 1.515, 0.0],
        "look": [0, 1.505, 0],
        "pose": {"pitch": 0.02},
    },
}


def build_overlap_sheet():
    ref = Image.open(CHAR_REF).convert("RGBA")
    # char.png (1536x1024) bottom row crops aligned without top-row shoes
    refs = [
        ("after-face.png", ref.crop((35, 565, 495, 1024)).resize((720, 720), Image.Resampling.LANCZOS)),
        ("after-doubt.png", ref.crop((538, 565, 998, 1024)).resize((720, 720), Image.Resampling.LANCZOS)),
        ("after-alarm.png", ref.crop((1041, 565, 1501, 1024)).resize((720, 720), Image.Resampling.LANCZOS)),
    ]
    sheet = Image.new("RGBA", (720 * 3, 720 * 3), (30, 35, 45, 255))
    for col, (fname, r_img) in enumerate(refs):
        c_img = Image.open(OUT / fname).convert("RGBA")
        blend = Image.blend(r_img, c_img, 0.5)
        sheet.paste(r_img, (col * 720, 0))
        sheet.paste(blend, (col * 720, 720))
        sheet.paste(c_img, (col * 720, 1440))
    sheet.resize((1080, 1080), Image.Resampling.LANCZOS).save(OUT / "face-overlap-sheet.png")


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.goto(f"http://127.0.0.1:{server.server_port}/__design_capture__.html")
        page.wait_for_function("!!window.renderPose", timeout=5000)
        for fname, cfg in POSES.items():
            b64 = page.evaluate("cfg => window.renderPose(cfg)", cfg)
            (OUT / fname).write_bytes(base64.b64decode(b64))
            print("Saved", fname)
        browser.close()
    build_overlap_sheet()
    print("Saved face-overlap-sheet.png")


if __name__ == "__main__":
    main()
