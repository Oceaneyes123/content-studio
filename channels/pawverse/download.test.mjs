import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '../../dashboard/node_modules/playwright/index.mjs';
import { downloadOriginal, watchOriginal } from './download.mjs';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('missing event requires a fresh matching MP4', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'pawverse-'));
  try {
    await writeFile(join(dir, 'old.mp4'), 'clip');
    const check = await watchOriginal(dir, createHash('sha256').update('clip').digest('hex'));
    await writeFile(join(dir, 'wrong.mp4'), 'other');
    await assert.rejects(check(0), /No new matching/);
    const fresh = join(dir, 'old (1).mp4');
    await writeFile(fresh, 'clip');
    assert.equal(await check(0), fresh);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('downloads 360p by default and preserves an existing file', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const tempDir = await mkdtemp(join(tmpdir(), 'pawverse-'));
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const bytes360 = Buffer.from('clip-360p');
    const bytes720 = Buffer.from('clip-720p');
    const target = join(tempDir, 'clip.mp4');
    await page.route('**/*', route => route.request().isNavigationRequest() &&
      route.request().url().endsWith('/project/test')
      ? route.fulfill({ contentType: 'text/html', body: `
        <button>More options</button>
        <div role="group" aria-label="Dogs">
          <button onclick="menu.hidden=false">More options</button>
        </div>
        <div hidden id="menu" role="menuitem" onmouseenter="res360.hidden=false; res720.hidden=false">Download</div>
        <a hidden id="res360" role="menuitem" href="data:video/mp4;base64,${bytes360.toString('base64')}" download="clip-360.mp4">360p Original size</a>
        <a hidden id="res720" role="menuitem" href="data:video/mp4;base64,${bytes720.toString('base64')}" download="clip-720.mp4">720p Upscaled</a>` })
      : route.abort());
    await page.goto('https://flow.google.com/project/test');
    await downloadOriginal(page, 'Dogs', target);
    await assert.rejects(downloadOriginal(page, 'Dogs', target), { code: 'EEXIST' });
    assert.deepEqual(await readFile(target), bytes360);
    const enhanced = join(tempDir, 'enhanced.mp4');
    await downloadOriginal(page, 'Dogs', enhanced, { resolution: '720p Upscaled' });
    assert.deepEqual(await readFile(enhanced), bytes720);
  } finally {
    await browser.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});

test('fails instead of falling back to 720p when 360p option is absent', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const tempDir = await mkdtemp(join(tmpdir(), 'pawverse-'));
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const target = join(tempDir, 'clip.mp4');
    await page.route('**/*', route => route.request().isNavigationRequest() &&
      route.request().url().endsWith('/project/test')
      ? route.fulfill({ contentType: 'text/html', body: `
        <div role="group" aria-label="Dogs">
          <button onclick="menu.hidden=false">More options</button>
        </div>
        <div hidden id="menu" role="menuitem" onmouseenter="res720.hidden=false">Download</div>
        <a hidden id="res720" role="menuitem" href="data:video/mp4;base64,dGVzdA==" download="clip.mp4">720p Original size</a>` })
      : route.abort());
    await page.goto('https://flow.google.com/project/test');
    await assert.rejects(() => downloadOriginal(page, 'Dogs', target, { timeout: 1000 }));
  } finally {
    await browser.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});
