import { chromium } from '../../dashboard/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { downloadOriginal } from './download.mjs';

const interactive = process.argv.includes('--login');
const context = await chromium.launchPersistentContext(
  join(process.env.LOCALAPPDATA, 'Pawverse', 'FlowProfile'),
  { channel: 'chrome', headless: !interactive, acceptDownloads: true },
);
try {
  const page = context.pages()[0] ?? await context.newPage();
  const project = '3a493125-c33f-4583-a70d-b959640ce6a5';
  const title = 'Chihuahua and Rottweiler in livi…';
  await page.goto('https://flow.google.com/project/' + project, { waitUntil: 'domcontentloaded' });
  await page.getByRole('group', { name: title, exact: true })
    .waitFor({ timeout: interactive ? 300000 : 30000 });
  if (!new URL(page.url()).pathname.endsWith('/project/' + project)) {
    throw new Error('Unexpected Flow project');
  }
  const path = join(await mkdtemp(join(tmpdir(), 'pawverse-live-')), 'original.mp4');
  const expected = '71a289bbd38d3eca61ea1b4a354e479272603768a56bca2a64ecff2ced44c007';
  await downloadOriginal(page, title, path, {
    resolution: '720p Original size',
    fallback: { directory: join(homedir(), 'Downloads'), hash: expected },
  });
  const hash = createHash('sha256').update(await readFile(path)).digest('hex');
  if (hash !== expected) {
    throw new Error('Downloaded file differs from the verified Pawverse original');
  }
  console.log('Verified fresh Flow download', path, hash);
} finally {
  await context.close();
}
