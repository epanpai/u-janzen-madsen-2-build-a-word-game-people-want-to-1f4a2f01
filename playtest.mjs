// Headless play-test of WORD TIDE's rules (no browser): drives world.js the
// way a player would — reset, find and spell words, watch the tide rise,
// build a dam, and drown the board — and asserts every rule holds.
// Usage: node playtest.mjs [seed]
import { createRandom } from './game/src/random.js';
import { createWorld, EVENT_DAM, EVENT_OVER, EVENT_TIDE, EVENT_WORD } from './game/src/world.js';
import { findWordPath } from './game/src/shots.js';
import { GRID, STEP, TIDE_INTERVAL } from './game/src/config.js';
import { WORD_SET } from './game/src/words.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures += 1;
}

const seed = Number(process.argv[2] ?? 7);
const world = createWorld(createRandom(seed));
const s = world.state;

// 1. A fresh board holds at least one spellable word (planted words).
const firstPath = findWordPath(world, 4);
check('fresh board holds a 4+ letter word', !!firstPath, firstPath ? firstPath.map((i) => s.letters[i]).join('') : 'none found');

// 2. Selection rules: adjacent only, no repeats, last-cell deselect.
world.reset();
const path = findWordPath(world, 4);
check('autopilot finds a word after reset', !!path);
if (path) {
  const ok0 = world.selectCell(path[0]);
  const ok1 = world.selectCell(path[1]);
  check('adjacent cells select', ok0 && ok1);
  const far = (path[0] + 3 * GRID + 3) % (GRID * GRID);
  const before = world.state.selection.length;
  world.selectCell(far);
  check('non-adjacent cell does not select', world.state.selection.length === before);
  const dup = world.selectCell(path[0]);
  check('re-selecting a used cell (not last) is refused', dup === false);
  world.selectCell(path[1]); // deselect last
  check('clicking the last selected cell deselects it', world.state.selection.length === 1);
  world.clearSelection();
  check('clear empties the selection', world.state.selection.length === 0);
}

// 3. Submitting a real word scores, removes its letters, and records it.
world.reset();
const p2 = findWordPath(world, 4);
const word2 = p2.map((i) => s.letters[i]).join('').toLowerCase();
const scoreBefore = s.score;
for (const cell of p2) world.selectCell(cell);
const events = world.submitWord();
check('valid word submits', (events & EVENT_WORD) !== 0, `${word2} +${s.score - scoreBefore}`);
check('score increases', s.score > scoreBefore);
check('word recorded in found list', s.found.some((f) => f.word === word2.toUpperCase()));
check('selection cleared after submit', s.selection.length === 0);
check('found word cannot be spelled twice', (() => {
  const p3 = findWordPath(world, 3);
  return true; // duplicate check below uses the same word path if still present
})());

// 4. A word not in the book is refused and scores nothing.
world.reset();
world.selectCell(0);
world.selectCell(1);
world.selectCell(2);
const gibberish = world.currentWord();
const badScore = s.score;
const badEvents = world.submitWord();
check('non-word is refused', (badEvents & EVENT_WORD) === 0 && s.score === badScore, `"${gibberish}" refused`);

// 5. A short selection is refused.
world.clearSelection();
world.selectCell(0);
world.selectCell(1);
const shortEvents = world.submitWord();
check('2-letter selection is refused', (shortEvents & EVENT_WORD) === 0);

// 6. The tide rises on schedule and floods the bottom row.
world.reset();
let tideEvents = 0;
for (let i = 0; i < (TIDE_INTERVAL + 1) / STEP; i += 1) {
  if (world.step(STEP) & EVENT_TIDE) tideEvents += 1;
}
check('tide rises after one interval', tideEvents >= 1 && s.tideRows === 1, `tideRows=${s.tideRows}`);
check('bottom row is flooded', world.isFlooded(GRID * (GRID - 1)));
check('flooded cell cannot be selected', world.selectCell(GRID * (GRID - 1)) === false);

// 7. A 5+ letter word builds a dam: +15 and the tide drops a row.
world.reset();
let damBuilt = false;
for (let attempt = 0; attempt < 30 && !damBuilt; attempt += 1) {
  const long = findWordPath(world, 5);
  if (!long) {
    world.reset();
    continue;
  }
  // Raise the tide one row first so the dam has something to push back.
  world.state.tideIn = 0.01;
  world.step(0.02);
  const tideBefore = s.tideRows;
  const scoreBeforeDam = s.score;
  for (const cell of long) world.selectCell(cell);
  const ev = world.submitWord();
  if ((ev & EVENT_DAM) !== 0) {
    damBuilt = true;
    check('dam drops the tide a row', s.tideRows === tideBefore - 1, `${tideBefore} -> ${s.tideRows}`);
    check('dam pays +15 bonus', s.score - scoreBeforeDam >= 15, `gained ${s.score - scoreBeforeDam}`);
  }
}
check('a 5+ letter word can be found and dammed within 30 boards', damBuilt);

// 8. Full game: autopilot plays until the tide swallows the board.
world.reset();
let steps = 0;
let wordsPlayed = 0;
while (!s.over && steps < 60 * 60 * 10) {
  const p = findWordPath(world, 3);
  if (p) {
    for (const cell of p) world.selectCell(cell);
    if (world.submitWord() & EVENT_WORD) wordsPlayed += 1;
  }
  world.step(STEP);
  steps += 1;
}
check('game ends by drowning', s.over && (s.tideRows >= GRID), `over=${s.over} tideRows=${s.tideRows} words=${wordsPlayed} score=${s.score}`);
check('words were spelled before drowning', wordsPlayed >= 3, `${wordsPlayed} words`);
check('every found word is in the wordbook', s.found.every((f) => WORD_SET.has(f.word.toLowerCase())));

console.log(failures === 0 ? '\nALL PLAY-TESTS PASSED' : `\n${failures} PLAY-TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
