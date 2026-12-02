// Browser play-test: drive WORD TIDE in a real Chromium page the way a
// person would — click to start, click letters to spell a word, press Enter,
// try a wrong word, pause and resume — and assert the visible state changes.
// Clicks are consumed on the next animation frame, so every assertion waits
// for the state it checks (headless software rendering runs slow frames).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const REPO = '/home/hatch/workspace/makefun/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01';
const PORT = 8095;
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures += 1;
}

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

/** A word path on the board as it is right now, found by the game's own autopilot. */
async function liveWordPath(minLength) {
  return page.evaluate(async (min) => {
    const shots = await import('/src/shots.js');
    const tideRows = window.__game.state.tideRows;
    const world = {
      state: window.__game.state,
      isFlooded: (i) => Math.floor(i / 6) > 5 - tideRows,
    };
    return shots.findWordPath(world, min);
  }, minLength);
}

async function clickPath(path) {
  for (const cell of path) {
    const row = Math.floor(cell / 6);
    const col = cell % 6;
    await page.mouse.click(96 + col * 92 + 42, 96 + row * 92 + 42);
  }
  // Wait until the frame loop has consumed every click.
  await page.waitForFunction((n) => window.__game.state.selection.length === n, path.length, { timeout: 10000 });
}

await page.goto(`http://localhost:${PORT}/?seed=7`, { waitUntil: 'load' });
await page.waitForTimeout(500);
check('page loads with a canvas', await page.evaluate(() => !!document.getElementById('game')));

// Start the game with a click.
await page.mouse.click(640, 360);
await page.waitForTimeout(500);
check('click starts the game', await page.evaluate(() => window.__game.state.time >= 0));

// Find a real word on this board and click its letters, then Enter.
const path = await liveWordPath(4);
check('a 4+ letter word exists on the board', !!path);
if (path) {
  const word = await page.evaluate((p) => p.map((i) => window.__game.state.letters[i]).join(''), path);
  await clickPath(path);
  const selected = await page.evaluate(() => window.__game.state.selection.length);
  check('clicking the word selects its letters', selected === path.length, `selected ${selected}/${path.length}`);
  await page.keyboard.press('Enter');
  await page.waitForFunction((w) => window.__game.state.found.some((f) => f.word === w), word, { timeout: 10000 });
  const after = await page.evaluate(() => ({ score: window.__game.state.score, found: window.__game.state.found.map((f) => f.word) }));
  check('Enter spells the word and scores', after.score > 0 && after.found.includes(word), `${word} -> score ${after.score}`);
}

// A nonsense word is refused: pick three adjacent cells whose letters do
// NOT form a word in the book, then spell them.
const before = await page.evaluate(() => window.__game.state.score);
await page.keyboard.press('Backspace');
await page.waitForFunction(() => window.__game.state.selection.length === 0, null, { timeout: 10000 });
const junkCells = await page.evaluate(async () => {
  const { WORD_SET } = await import('/src/words.js');
  const s = window.__game.state;
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col <= 3; col += 1) {
      const cells = [row * 6 + col, row * 6 + col + 1, row * 6 + col + 2];
      if (cells.some((i) => Math.floor(i / 6) > 5 - s.tideRows)) continue;
      const word = cells.map((i) => s.letters[i]).join('').toLowerCase();
      if (!WORD_SET.has(word)) return cells;
    }
  }
  return null;
});
check('three adjacent cells spell a non-word', !!junkCells);
if (junkCells) {
  for (const cell of junkCells) {
    await page.mouse.click(96 + (cell % 6) * 92 + 42, 96 + Math.floor(cell / 6) * 92 + 42);
  }
  await page.waitForFunction(() => window.__game.state.selection.length === 3, null, { timeout: 10000 });
  const junk = await page.evaluate(() => window.__game.state.selection.map((i) => window.__game.state.letters[i]).join(''));
  // Let any older message expire first, so the one we read is this submit's.
  await page.waitForFunction(() => window.__game.state.message === '', null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.state.message !== '', null, { timeout: 10000 });
  const afterBad = await page.evaluate(() => ({ score: window.__game.state.score, message: window.__game.state.message }));
  check('nonsense word is refused, score unchanged', afterBad.score === before && /not in the wordbook/.test(afterBad.message), `"${junk}" -> score ${before} -> ${afterBad.score}, msg: ${afterBad.message}`);
}

// Pause and resume with P.
await page.keyboard.press('KeyP');
await page.waitForFunction(() => document.getElementById('status').textContent === 'Paused.', null, { timeout: 10000 });
check('P pauses the game', true);
await page.keyboard.press('KeyP');
await page.waitForFunction(() => document.getElementById('status').textContent === 'Playing.', null, { timeout: 10000 });
check('P resumes the game', true);

// SPELL button click path: clear the refused selection, select a word, click the button.
await page.keyboard.press('Backspace');
await page.waitForFunction(() => window.__game.state.selection.length === 0, null, { timeout: 10000 });
const path2 = await liveWordPath(3);
check('a 3+ letter word exists after the first spell', !!path2);
if (path2) {
  const word2 = await page.evaluate((p) => p.map((i) => window.__game.state.letters[i]).join(''), path2);
  await clickPath(path2);
  await page.mouse.click(700 + 24 + 100, 96 + 236 + 26); // SPELL button centre
  await page.waitForFunction((w) => window.__game.state.found.some((f) => f.word === w), word2, { timeout: 10000 });
  const found2 = await page.evaluate(() => window.__game.state.found.map((f) => f.word));
  check('SPELL button spells the word', found2.includes(word2), `${word2} in [${found2.join(',')}]`);
}

check('no page or console errors during play', errors.length === 0, errors.join(' | '));
await browser.close();
server.kill();
console.log(failures === 0 ? '\nALL BROWSER PLAY-TESTS PASSED' : `\n${failures} BROWSER PLAY-TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
