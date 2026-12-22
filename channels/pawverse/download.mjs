import { copyFile, constants, readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function watchOriginal(directory, expectedHash) {
  const previous = new Set(await readdir(directory));
  return async (timeout = 30000) => {
    const deadline = Date.now() + timeout;
    do {
      for (const name of await readdir(directory)) {
        if (previous.has(name) || !name.endsWith('.mp4')) continue;
        const path = join(directory, name);
        const bytes = await readFile(path).catch(error => {
          if (!['ENOENT', 'EBUSY'].includes(error.code)) throw error;
        });
        if (bytes && createHash('sha256').update(bytes).digest('hex') === expectedHash) return path;
      }
      if (Date.now() >= deadline) throw new Error('No new matching Flow download');
      await delay(500);
    } while (true);
  };
}

function buildResolutionPattern(resolution) {
  const escaped = String(resolution).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

// Supply an authenticated Playwright page already showing the Flow library.
export async function downloadOriginal(page, title, destination, { resolution = '360p', timeout = resolution === '720p Upscaled' ? 300000 : 60000, fallback } = {}) {
  if (new URL(page.url()).origin !== 'https://flow.google.com' || !title?.trim()) {
    throw new Error('Expected a Flow project and an exact clip title');
  }
  const clip = page.getByRole('group', { name: title, exact: true });
  const media = clip.locator('[aria-label="Generated video"], [alt="Generated video thumbnail"]').filter({ visible: true });
  await clip.waitFor();
  if (await media.count()) {
    await media.click({ button: 'right' });
  } else {
    await clip.hover();
    await clip.getByRole('button', { name: 'More options', exact: true }).click();
  }
  await page.getByRole('menuitem', { name: 'Download', exact: true }).hover();
  const target = page.getByRole('menuitem', { name: buildResolutionPattern(resolution) });
  await target.waitFor({ state: 'visible', timeout: Math.min(timeout, 10000) });
  const check = fallback && await watchOriginal(fallback.directory, fallback.hash);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout }).catch(error => {
      if (!check || error.name !== 'TimeoutError') throw error;
      return null;
    }),
    target.click(),
  ]);
  const path = download ? await download.path() : await check();
  await copyFile(path, destination, constants.COPYFILE_EXCL);
}
