const { chromium } = require('../../../dashboard/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const root = path.resolve(__dirname, '../../..');
const mime = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wav': 'audio/wav',
};
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = path.resolve(root, '.' + decodeURIComponent(u.pathname));
    if (!p.startsWith(root + path.sep)) {
      res.writeHead(403);
      return res.end();
    }
    const b = fs.readFileSync(p);
    res.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' });
    res.end(b);
  } catch (e) {
    res.writeHead(404);
    res.end(String(e));
  }
});

function jointDelta(poseA, poseB) {
  if (!poseA || !poseB) return 0;
  return (
    Math.abs((poseA.leftHipX || 0) - (poseB.leftHipX || 0)) +
    Math.abs((poseA.rightHipX || 0) - (poseB.rightHipX || 0)) +
    Math.abs((poseA.leftShoulderX || 0) - (poseB.leftShoulderX || 0)) +
    Math.abs((poseA.rightShoulderX || 0) - (poseB.rightShoulderX || 0)) +
    Math.abs((poseA.rightElbowX || 0) - (poseB.rightElbowX || 0)) +
    Math.abs((poseA.chestX || 0) - (poseB.chestX || 0)) +
    Math.abs((poseA.chestY || 0) - (poseB.chestY || 0)) +
    Math.abs((poseA.headX || 0) - (poseB.headX || 0)) +
    Math.abs((poseA.headY || 0) - (poseB.headY || 0)) +
    Math.hypot(
      (poseA.rightWrist?.[0] || 0) - (poseB.rightWrist?.[0] || 0),
      (poseA.rightWrist?.[1] || 0) - (poseB.rightWrist?.[1] || 0),
      (poseA.rightWrist?.[2] || 0) - (poseB.rightWrist?.[2] || 0)
    )
  );
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: [
        '--no-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-dev-shm-usage',
      ],
    });
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
    const errs = [];
    page.on('pageerror', (e) => {
      errs.push(e.message);
      console.error('PAGEERROR', e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errs.push(m.text());
        console.error('CONSOLE ERROR', m.text());
      }
    });

    await page.goto(
      'http://127.0.0.1:' + server.address().port + '/productions/unwritten-stories/what-if-sell-your-memories/index.html?quality=test',
      { waitUntil: 'load', timeout: 60000 }
    );
    await page.waitForFunction(() => !!window.episode, { timeout: 120000 });
    console.log('loaded', await page.evaluate(() => ({ duration: episode.duration, shots: episode.timing.length })));

    const sampled = await page.evaluate(() => {
      const e = episode;
      const results = [];
      const fails = [];
      const motionChecks = {
        S003: 'Dad',
        S007: 'Daughter age ten',
        S013: 'Dad',
        S034: 'Grandfather',
        S064: 'Daughter age ten',
        S082: 'Dad',
        S092: 'Dad earlier',
        S150: 'Dad',
        S171: 'Daughter age ten',
      };
      const motionReport = {};
      const supineShots = ['S024', 'S132', 'S138', 'S141', 'S143'];
      const groundFails = [];

      for (const s of e.timing) {
        const span = s.endSec - s.startSec;
        const mid = (s.startSec + s.endSec) / 2;
        try {
          const b = e.seek(mid, { draw: false });
          const a = e.seek(s.startSec + span * 0.1, { draw: false });
          const c = e.seek(s.startSec + span * 0.9, { draw: false });
          const again = e.seek(mid, { draw: false });
          const d = Math.hypot(...a.position.map((x, i) => x - c.position[i]));
          if (
            b.id !== s.id ||
            JSON.stringify(b.position) !== JSON.stringify(again.position) ||
            (b.visible.length === 0 && s.id !== 'S186') ||
            !b.position.every(Number.isFinite)
          ) {
            fails.push(s.id + ':invalid');
          }
          if (s.camera.mode === 'LOCKED_EVIDENCE' && d > 1e-6) fails.push(s.id + ':locked drift ' + d);
          if (s.camera.mode !== 'LOCKED_EVIDENCE' && d < 1e-5) fails.push(s.id + ':no move');

          if (motionChecks[s.id]) {
            const who = motionChecks[s.id];
            motionReport[s.id] = { who, start: a.poses[who], mid: b.poses[who], end: c.poses[who] };
          }
          if (supineShots.includes(s.id)) {
            const lying = Object.entries(b.poses).filter(([, v]) => v.isSupine);
            if (lying.length === 0) groundFails.push(s.id + ':expected supine actor');
          }
          // Grounding check on standing/walking/seated adults in K, H, F
          if (s.id === 'S150' || s.id === 'S064' || s.id === 'S062' || s.id === 'S138') {
            for (const [name, pose] of Object.entries(b.poses)) {
              if (pose.isSupine) continue;
              const minFoot = Math.min(pose.leftFootY, pose.rightFootY);
              if (Math.abs(minFoot) > 0.08) {
                groundFails.push(`${s.id}:${name}:footY=${minFoot.toFixed(3)}`);
              }
            }
          }

          results.push({ id: s.id, delta: d, mode: s.camera.mode, focus: b.focus, visible: b.visible });
        } catch (err) {
          fails.push(s.id + ':' + err.message);
        }
      }
      return { fails, groundFails, motionReport, results };
    });

    const motionFails = [];
    const motionSummary = {};
    for (const [sid, entry] of Object.entries(sampled.motionReport)) {
      const d1 = jointDelta(entry.start, entry.mid);
      const d2 = jointDelta(entry.mid, entry.end);
      const dTotal = Math.max(d1, d2, jointDelta(entry.start, entry.end));
      motionSummary[sid] = { who: entry.who, delta: Number(dTotal.toFixed(3)) };
      if (dTotal < 0.08) motionFails.push(`${sid}:${entry.who}:frozen_delta=${dTotal.toFixed(3)}`);
    }

    console.log('all camera samples', sampled.results.length, 'failures', sampled.fails);
    console.log('character motion summary', motionSummary, 'motionFails', motionFails);
    console.log('grounding/supine failures', sampled.groundFails);

    assert.equal(sampled.results.length, 188);
    assert.deepEqual(sampled.fails, []);
    assert.deepEqual(motionFails, []);
    assert.deepEqual(sampled.groundFails, []);

    const ids = [
      'S001', 'S003', 'S005', 'S007', 'S009', 'S013', 'S023', 'S034',
      'S044', 'S053', 'S057', 'S062', 'S064', 'S072', 'S073', 'S082',
      'S088', 'S092', 'S093', 'S104', 'S113', 'S117', 'S127', 'S130',
      'S138', 'S141', 'S143', 'S152', 'S158', 'S163', 'S171', 'S173',
      'S184', 'S186', 'S188',
    ];
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
      for (const id of ids) {
        await page.evaluate((id) => {
          const s = episode.timing.find((x) => x.id === id);
          episode.seek((s.startSec + s.endSec) / 2);
        }, id);
        await page.locator('canvas').screenshot({ path: path.join(process.env.SCREENSHOT_DIR, id + '.png'), timeout: 30000 });
        console.log('frame', id);
      }
    }

    const same = async (id) => {
      await page.evaluate((id) => {
        const s = episode.timing.find((x) => x.id === id);
        episode.seek((s.startSec + s.endSec) / 2);
      }, id);
      return crypto.createHash('sha256').update(await page.locator('canvas').screenshot()).digest('hex');
    };
    const before = await same('S164');
    await same('S033');
    const after = await same('S164');
    console.log('reverse seek pixels', before === after);
    assert.equal(before, after);

    await page.click('#play');
    await page.waitForTimeout(1800);
    await page.click('#play');
    const state = await page.evaluate(() => ({
      playing: episode.playing,
      time: Number(document.querySelector('#seek').value),
    }));
    console.log('play control', state);
    assert.equal(state.playing, false);
    assert.ok(state.time > 0);

    console.log('errors', errs);
    assert.deepEqual(errs, []);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exitCode = 1;
});
