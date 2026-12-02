// WORD TIDE's world: pure game state, no DOM, no canvas. The board is a
// GRID x GRID row of letter cells; the tide floods rows from the bottom on a
// timer; a long word builds a dam and pushes the tide back. Every rule the
// player meets lives here, so the headless play-test drives the same code.
import {
  DAM_BONUS, DAM_MIN_LENGTH, GRID, LETTER_BAG, LETTER_VALUE, MAX_WORD,
  MIN_WORD, PLANTED_WORDS, TIDE_INTERVAL, lengthMultiplier,
} from './config.js';
import { WORDS, WORD_SET } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1;
export const EVENT_DAM = 2;
export const EVENT_TIDE = 4;
export const EVENT_OVER = 8;
export const EVENT_BAD = 16;

export function indexOf(row, col) {
  return row * GRID + col;
}

function rowOf(index) {
  return Math.floor(index / GRID);
}

function colOf(index) {
  return index % GRID;
}

function adjacent(a, b) {
  const dr = Math.abs(rowOf(a) - rowOf(b));
  const dc = Math.abs(colOf(a) - colOf(b));
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

function randomLetter(rng) {
  return LETTER_BAG[rng.int(LETTER_BAG.length)];
}

/**
 * Pick a random walk of `length` cells on the board that spells `word`,
 * avoiding cells already taken. Returns the path or null when no walk fits.
 */
function placeWordPath(word, taken, rng) {
  const length = word.length;
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const start = rng.int(GRID * GRID);
    if (taken.has(start)) continue;
    const path = [start];
    const used = new Set([start]);
    let ok = true;
    for (let step = 1; step < length; step += 1) {
      const last = path[path.length - 1];
      const neighbours = [];
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const r = rowOf(last) + dr;
          const c = colOf(last) + dc;
          if (r < 0 || r >= GRID || c < 0 || c >= GRID) continue;
          const cell = indexOf(r, c);
          if (!used.has(cell) && !taken.has(cell)) neighbours.push(cell);
        }
      }
      if (neighbours.length === 0) {
        ok = false;
        break;
      }
      const next = neighbours[rng.int(neighbours.length)];
      path.push(next);
      used.add(next);
    }
    if (ok) return path;
  }
  return null;
}

export function createWorld(rng) {
  const state = {
    letters: new Array(GRID * GRID).fill('A'),
    selection: [],
    found: [],
    foundSet: new Set(),
    score: 0,
    tideRows: 0,
    tideIn: TIDE_INTERVAL,
    time: 0,
    over: false,
    message: '',
    messageKind: '',
    messageUntil: 0,
    bestWord: '',
    bestScore: 0,
    longest: 0,
    dams: 0,
    rescued: 0,
    wordsPlayed: 0,
  };

  function say(text, kind) {
    state.message = text;
    state.messageKind = kind;
    state.messageUntil = state.time + 2.6;
  }

  function plantWords() {
    const taken = new Set();
    const pool = WORDS.filter((w) => w.length >= 4 && w.length <= 6);
    let planted = 0;
    for (let attempt = 0; attempt < 60 && planted < PLANTED_WORDS; attempt += 1) {
      const word = pool[rng.int(pool.length)];
      const path = placeWordPath(word, taken, rng);
      if (!path) continue;
      for (let i = 0; i < path.length; i += 1) {
        state.letters[path[i]] = word[i].toUpperCase();
        taken.add(path[i]);
      }
      planted += 1;
    }
    for (let i = 0; i < state.letters.length; i += 1) {
      if (!taken.has(i)) state.letters[i] = randomLetter(rng);
    }
  }

  function reset() {
    state.letters.fill('A');
    state.selection = [];
    state.found = [];
    state.foundSet = new Set();
    state.score = 0;
    state.tideRows = 0;
    state.tideIn = TIDE_INTERVAL;
    state.time = 0;
    state.over = false;
    state.message = '';
    state.messageKind = '';
    state.messageUntil = 0;
    state.bestWord = '';
    state.bestScore = 0;
    state.longest = 0;
    state.dams = 0;
    state.rescued = 0;
    state.wordsPlayed = 0;
    plantWords();
    say('Spell a word — click letters that touch!', 'info');
  }

  /** The lowest row still dry; its letters pay double (last chance). */
  function rescueRow() {
    return GRID - 1 - state.tideRows;
  }

  function isFlooded(index) {
    return rowOf(index) > rescueRow();
  }

  function currentWord() {
    return state.selection.map((i) => state.letters[i]).join('').toLowerCase();
  }

  function selectCell(index) {
    if (state.over) return false;
    if (isFlooded(index)) return false;
    const at = state.selection.indexOf(index);
    if (at >= 0) {
      // Clicking the last letter of the chain takes it back off.
      if (at === state.selection.length - 1) {
        state.selection.pop();
        return true;
      }
      return false;
    }
    if (state.selection.length === 0) {
      state.selection.push(index);
      return true;
    }
    const last = state.selection[state.selection.length - 1];
    if (!adjacent(last, index)) return false;
    state.selection.push(index);
    return true;
  }

  /** Letters above fall into the gaps a spelled word leaves, in each column. */
  function collapseColumn(col) {
    const top = rescueRow();
    const kept = [];
    for (let row = top; row >= 0; row -= 1) {
      const cell = indexOf(row, col);
      if (!state.selection.includes(cell)) kept.push(state.letters[cell]);
    }
    kept.reverse();
    const fresh = [];
    while (kept.length + fresh.length < top + 1) fresh.push(randomLetter(rng));
    const column = [...fresh, ...kept];
    for (let row = 0; row <= top; row += 1) {
      state.letters[indexOf(row, col)] = column[row];
    }
  }

  function submitWord() {
    if (state.over) return EVENT_NONE;
    const word = currentWord();
    if (word.length < MIN_WORD) {
      say(`Too short — words need ${MIN_WORD}+ letters.`, 'bad');
      return EVENT_BAD;
    }
    if (word.length > MAX_WORD) {
      say('Too long for the wordbook.', 'bad');
      return EVENT_BAD;
    }
    if (!WORD_SET.has(word)) {
      say(`"${word.toUpperCase()}" is not in the wordbook.`, 'bad');
      return EVENT_BAD;
    }
    if (state.foundSet.has(word)) {
      say(`"${word.toUpperCase()}" already found.`, 'bad');
      return EVENT_BAD;
    }
    const rescue = rescueRow();
    let base = 0;
    let rescuedLetters = 0;
    for (const cell of state.selection) {
      const value = LETTER_VALUE[state.letters[cell]] ?? 1;
      base += value;
      if (rowOf(cell) === rescue) {
        base += value;
        rescuedLetters += 1;
      }
    }
    const points = Math.round(base * lengthMultiplier(word.length));
    state.score += points;
    state.wordsPlayed += 1;
    state.rescued += rescuedLetters;
    if (points > state.bestScore) {
      state.bestScore = points;
      state.bestWord = word.toUpperCase();
    }
    if (word.length > state.longest) state.longest = word.length;
    state.found.push({ word: word.toUpperCase(), points });
    state.foundSet.add(word);
    const cols = new Set(state.selection.map(colOf));
    for (const col of cols) collapseColumn(col);
    state.selection = [];
    let events = EVENT_WORD;
    if (word.length >= DAM_MIN_LENGTH) {
      state.dams += 1;
      state.score += DAM_BONUS;
      if (state.tideRows > 0) state.tideRows -= 1;
      state.tideIn = TIDE_INTERVAL;
      say(`DAM! ${word.toUpperCase()} (+${points} +${DAM_BONUS}) pushes the tide back!`, 'good');
      events |= EVENT_DAM;
    } else {
      say(`${word.toUpperCase()} +${points}`, 'good');
    }
    return events;
  }

  function clearSelection() {
    state.selection = [];
  }

  /** Advance the clock; the tide rises when its timer runs out. */
  function step(dt) {
    if (state.over) return EVENT_NONE;
    state.time += dt;
    if (state.time > state.messageUntil) state.message = '';
    state.tideIn -= dt;
    if (state.tideIn > 0) return EVENT_NONE;
    state.tideIn += TIDE_INTERVAL;
    state.tideRows += 1;
    state.selection = state.selection.filter((i) => !isFlooded(i));
    if (state.tideRows >= GRID) {
      state.over = true;
      say('The tide took the board!', 'bad');
      return EVENT_TIDE | EVENT_OVER;
    }
    say('The tide rises… one row drowns!', 'warn');
    return EVENT_TIDE;
  }

  reset();

  return {
    state,
    reset,
    selectCell,
    submitWord,
    clearSelection,
    currentWord,
    isFlooded,
    rescueRow,
    step,
  };
}
