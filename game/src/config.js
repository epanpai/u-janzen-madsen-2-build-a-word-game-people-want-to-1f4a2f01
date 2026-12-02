// WORD TIDE — tuning, palette and letter values. One job: the numbers and
// colours the rest of the game reads, so a balance change lands here only.
export const GRID = 6; // the board is GRID x GRID letters
export const STEP = 1 / 60;
export const BEST_KEY = 'wordtide-best';

/** Seconds between one row of tide and the next. */
export const TIDE_INTERVAL = 16;
/** A word this long or longer builds a dam and pushes the tide back a row. */
export const DAM_MIN_LENGTH = 5;
/** Bonus points for building a dam. */
export const DAM_BONUS = 15;
/** Shortest word the wordbook accepts. */
export const MIN_WORD = 3;
/** Longest word the wordbook holds. */
export const MAX_WORD = 8;

/** Letter values, Scrabble-like: common letters are cheap, rare ones pay. */
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Score multiplier by word length. */
export function lengthMultiplier(length) {
  if (length <= 3) return 1;
  if (length === 4) return 1.5;
  if (length === 5) return 2;
  if (length === 6) return 2.5;
  if (length === 7) return 3;
  return 3.5;
}

/**
 * Weighted letter bag for random fills: vowels come up often enough that a
 * board stays spellable, rare letters stay rare.
 */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDEEEEEEEEEEEEFFGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

/** How many words are planted as paths on a fresh board, so it always holds a word. */
export const PLANTED_WORDS = 3;

/** Canvas logical size (the page scales it to the window). */
export const VIEW = { width: 1280, height: 720 };

/** Board geometry, in logical pixels. */
export const BOARD = { x: 96, y: 96, cell: 84, gap: 8 };

/** Side panel geometry, in logical pixels. */
export const PANEL = { x: 700, y: 96, width: 484, height: 528 };

export const COLORS = {
  deep: '#0b1e33',
  sea: '#0e2f4d',
  sand: '#f2e3c6',
  sandDark: '#d9c49a',
  foam: '#bfe8ef',
  water: '#1d7fb8',
  waterDeep: '#14608f',
  tile: '#fdf6e3',
  tileEdge: '#cbb98a',
  ink: '#22303c',
  inkSoft: '#5a6b78',
  gold: '#f5b942',
  goldDeep: '#c98a1b',
  danger: '#e4572e',
  good: '#2e9e6b',
  rescue: '#17b6a4',
  line: '#f5b942',
};
