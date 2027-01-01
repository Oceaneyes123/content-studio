"""Capture both phone sizes through the unmodified workshop preview host."""

import argparse
from base64 import b64decode
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright


SKILL = "stickman-skill-creator/skills/clay-video-animation"
TIMES = {
    "mani": [0.25, 1.75, 2.9, 4.8, 6.6, 8.4],
    "cashier": [0.25, 1.95, 2.74, 4.23, 4.87, 7.32, 7.53, 7.66, 8.4],
    "fan": [0.25, 1.75, 2.75, 5.36, 6.15, 6.96],
    "turnaround": [0.25, 2, 4.4],
}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def review(browser, origin, name, width, height, out):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    requests = set()
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: requests.add(req.url.split("?")[0]))
    page.on("requestfailed", lambda req: errors.append(f"{req.url}: {req.failure}"))
    page.on("response", lambda response: errors.append(f"{response.status}: {response.url}")
            if response.status >= 400 else None)
    page.add_init_script("""
        window.clayDrawCalls = 0;
        for (const type of [WebGLRenderingContext, WebGL2RenderingContext]) {
          for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
            const original = type.prototype[method];
            if (!Object.hasOwn(type.prototype, method) || typeof original !== 'function') continue;
            type.prototype[method] = function (...args) {
              window.clayDrawCalls++;
              return original.apply(this, args);
            };
          }
        }
    """)
    args = urlencode({"scene": f"/{SKILL}/examples/{name}.js", "width": width, "height": height})
    page.goto(f"{origin}/stickman-skill-creator/sandbox/preview-harness.html?{args}")
    page.wait_for_function("window.__stickmanPreview?.ready")
    observed = page.evaluate("""(times) => times.map(t => {
      window.clayDrawCalls = 0;
      const frame = window.__stickmanPreview.renderAndMeasure(t, 'shot');
      return { t, calls: window.clayDrawCalls, ...frame, png: document.querySelector('canvas').toDataURL() };
    })""", [0, 4, 1, 4, 0, *TIMES[name]])
    assert observed[0] == observed[4] and observed[1] == observed[3], (name, width, "seek playback")
    shot_dir = out / f"{name}-{width}"
    shot_dir.mkdir(parents=True, exist_ok=True)
    for state in observed[5:]:
        encoded = state["png"].split(",", 1)[1]
        (shot_dir / f'{state["t"]:05.2f}.png').write_bytes(b64decode(encoded))
    assert not errors, (name, width, errors)
    assert all(url.startswith(origin + "/") for url in requests), (name, width, requests)
    minimum = min(state["nonBlankRatio"] for state in observed)
    maximum = max(state["calls"] for state in observed)
    assert minimum > 0.10 and 0 < maximum <= 650, (name, width, minimum, maximum)
    page.close()
    return {"scene": name, "size": [width, height], "minNonBlank": minimum,
            "maxSampledDrawCalls": maximum, "localRequests": len(requests), "errors": len(errors)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[4]
    handler = partial(QuietHandler, directory=root)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        browser = playwright.chromium.launch(args=[
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
        ])
        try:
            results = [review(browser, origin, name, width, height, args.out)
                       for width, height in [(360, 640), (270, 480)] for name in TIMES]
        finally:
            browser.close()
            server.shutdown()
    report = json.dumps(results, indent=2)
    (args.out / "browser-report.json").write_text(report + "\n", encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
