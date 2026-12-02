// The screenshot scenes behind ?shot=start|play|flood|end. Each one plays the
// real rules forward from a fresh world, steered by a small autopilot that
// searches the board for a word in the wordbook (depth-first, pruned by the
// prefix set) and spells it through the world's own select/submit calls, so
// every frame is what a short game really looks like and the same seed always
// gives the same frame.
import { GRID, STEP, TIDE_INTERVAL } from './config.js';
import { PREFIXES, WORD_SET } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function neighboursOf(index) {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= GRID || c < 0 || c >= GRID) continue;
      out.push(r * GRID + c);
    }
  }
  return out;
}

/**
 * Find a spellable word on the board: a path of adjacent dry cells whose
 * letters form a word in the book. Prefers longer words; returns the path
 * (cell indices) or null.
 */
export function findWordPath(world, minLength = 3) {
  const { state } = world;
  let best = null;
  const used = new Set();
  function dfs(index, path, word) {
    if (word.length >= minLength && WORD_SET.has(word)) {
      if (!best || word.length > best.word.length) best = { path: [...path], word };
    }
    if (word.length >= 6) return;
    for (const next of neighboursOf(index)) {
      if (used.has(next) || world.isFlooded(next)) continue;
      const nextWord = word + state.letters[next].toLowerCase();
      if (!PREFIXES.has(nextWord)) continue;
      used.add(next);
      path.push(next);
      dfs(next, path, nextWord);
      path.pop();
      used.delete(next);
    }
  }
  for (let index = 0; index < GRID * GRID; index += 1) {
    if (world.isFlooded(index)) continue;
    const word = state.letters[index].toLowerCase();
    if (!PREFIXES.has(word)) continue;
    used.add(index);
    dfs(index, [index], word);
    used.delete(index);
  }
  return best ? best.path : null;
}

/** Spell the path through the world's real selection + submit calls. */
function spellPath(world, path) {
  for (const cell of path) world.selectCell(cell);
  return world.submitWord();
}

/** Play `count` words with the autopilot, letting the tide rise between them. */
function autopilotPlay(world, count) {
  let played = 0;
  let guard = 0;
  while (played < count && guard < 40 && !world.state.over) {
    guard += 1;
    const path = findWordPath(world, 3);
    if (!path) break;
    spellPath(world, path);
    played += 1;
    // Let a little tide time pass between words.
    for (let i = 0; i < 4 / STEP; i += 1) {
      if (world.step(STEP) & EVENT_OVER) break;
    }
  }
  return played;
}

function advanceTide(world, rows) {
  for (let i = 0; i < rows; i += 1) {
    world.state.tideIn = 0.01;
    if (world.step(0.02) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Scenes: start (title), play (mid-game, a word
 * half-spelled), flood (late game, tide high, a dam just built), end (game
 * over with a real score).
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'flood' && name !== 'end') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    autopilotPlay(world, 2);
    // Leave one more word half-selected, so the shot shows the selection.
    const path = findWordPath(world, 4);
    if (path) {
      for (let i = 0; i < path.length - 1; i += 1) world.selectCell(path[i]);
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'flood') {
    autopilotPlay(world, 5);
    advanceTide(world, 3);
    // A long word now builds a dam on camera.
    const path = findWordPath(world, 5);
    if (path) spellPath(world, path);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play a little, then let the tide swallow the board.
  autopilotPlay(world, 4);
  advanceTide(world, GRID);
  return { screen: SCREEN_OVER, best: world.state.score };
}
