// Take WORD TIDE's 4 screenshots with Playwright: serve game/ from the repo,
// open each ?shot= scene at 1280x720, wait for window.__shotReady, save JPEG.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO = '/home/hatch/workspace/makefun/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01';
const PORT = 8094;
const SHOTS = JSON.parse(readFileSync(`${REPO}/shots.json`, 'utf8'));

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

for (const shot of SHOTS) {
  await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  } catch {
    console.log(shot.name, 'TIMEOUT waiting for __shotReady');
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${REPO}/screenshots/${shot.name}`, type: 'jpeg', quality: 85 });
  const state = await page.evaluate(() => {
    const s = window.__game.state;
    return JSON.stringify({
      score: s.score, tideRows: s.tideRows, over: s.over,
      found: s.found.map((f) => f.word), selection: s.selection.length,
      message: s.message,
    });
  });
  console.log(shot.name, state);
}
await browser.close();
server.kill();
console.log('done');
