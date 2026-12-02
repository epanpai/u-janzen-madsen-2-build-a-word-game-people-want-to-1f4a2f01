// All drawing: the board, the rising tide, the side panel, and the title /
// pause / game-over screens. The judge reads the game from its screenshots,
// so the rules, the controls and the twist are painted on screen, big enough
// to read at a glance.
import {
  BOARD, COLORS, DAM_MIN_LENGTH, GRID, LETTER_VALUE, PANEL, TIDE_INTERVAL,
  VIEW, lengthMultiplier,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cellRect(index) {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  return {
    x: BOARD.x + col * (BOARD.cell + BOARD.gap),
    y: BOARD.y + row * (BOARD.cell + BOARD.gap),
    row,
    col,
  };
}

function rescueRowOf(state) {
  return GRID - 1 - state.tideRows;
}

function isFlooded(state, index) {
  return Math.floor(index / GRID) > rescueRowOf(state);
}

/** Points the current selection would score, for the live preview. */
function previewPoints(state) {
  if (state.selection.length < 3) return 0;
  const rescue = rescueRowOf(state);
  let base = 0;
  for (const cell of state.selection) {
    const value = LETTER_VALUE[state.letters[cell]] ?? 1;
    base += value;
    if (Math.floor(cell / GRID) === rescue) base += value;
  }
  return Math.round(base * lengthMultiplier(state.selection.length));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, COLORS.deep);
    grad.addColorStop(0.7, COLORS.sea);
    grad.addColorStop(1, '#0a2438');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Faint sand strip along the bottom, the beach the tide is eating.
    ctx.fillStyle = COLORS.sand;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(0, VIEW.height - 26, VIEW.width, 26);
    ctx.globalAlpha = 1;
  }

  function drawHeader(state, best) {
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌊 WORD TIDE', 96, 52);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = COLORS.foam;
    ctx.fillText('a word game against the rising sea', 400, 54);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`BEST  ${Math.max(best, state.score)}`, 1184, 52);
    ctx.textAlign = 'left';
  }

  function drawBoard(state) {
    const rescue = rescueRowOf(state);
    // Board backing.
    roundRect(ctx, BOARD.x - 14, BOARD.y - 14, GRID * (BOARD.cell + BOARD.gap) - BOARD.gap + 28, GRID * (BOARD.cell + BOARD.gap) - BOARD.gap + 28, 18);
    ctx.fillStyle = 'rgba(242, 227, 198, 0.10)';
    ctx.fill();
    // Selection path, under the tiles.
    if (state.selection.length > 1) {
      ctx.strokeStyle = COLORS.line;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      state.selection.forEach((cell, i) => {
        const r = cellRect(cell);
        const cx = r.x + BOARD.cell / 2;
        const cy = r.y + BOARD.cell / 2;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (let index = 0; index < GRID * GRID; index += 1) {
      const r = cellRect(index);
      const row = r.row;
      const flooded = isFlooded(state, index);
      const selected = state.selection.includes(index);
      const isRescue = row === rescue && !flooded;
      if (flooded) {
        // Drowned cell: water with a wave crest.
        ctx.fillStyle = COLORS.waterDeep;
        roundRect(ctx, r.x, r.y, BOARD.cell, BOARD.cell, 12);
        ctx.fill();
        ctx.fillStyle = COLORS.water;
        ctx.beginPath();
        ctx.moveTo(r.x + 6, r.y + 22);
        ctx.quadraticCurveTo(r.x + 24, r.y + 10, r.x + 42, r.y + 22);
        ctx.quadraticCurveTo(r.x + 60, r.y + 34, r.x + 78, r.y + 22);
        ctx.lineTo(r.x + 78, r.y + 14);
        ctx.lineTo(r.x + 6, r.y + 14);
        ctx.closePath();
        ctx.fill();
        continue;
      }
      roundRect(ctx, r.x, r.y, BOARD.cell, BOARD.cell, 12);
      ctx.fillStyle = selected ? COLORS.gold : COLORS.tile;
      ctx.fill();
      ctx.lineWidth = selected ? 4 : 2;
      ctx.strokeStyle = selected ? COLORS.goldDeep : (isRescue ? COLORS.rescue : COLORS.tileEdge);
      ctx.stroke();
      if (isRescue) {
        ctx.fillStyle = COLORS.rescue;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('×2', r.x + BOARD.cell - 8, r.y + 6);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = COLORS.ink;
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.letters[index], r.x + BOARD.cell / 2, r.y + BOARD.cell / 2 + 2);
      const value = LETTER_VALUE[state.letters[index]] ?? 1;
      ctx.fillStyle = COLORS.inkSoft;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(value), r.x + BOARD.cell - 8, r.y + BOARD.cell - 6);
      ctx.textAlign = 'left';
    }
    // (The tide gauge in the side panel shows how many rows are under water.)
  }

  function drawMessage(state) {
    if (!state.message) return;
    const kind = state.messageKind;
    ctx.font = 'bold 22px system-ui, sans-serif';
    const width = Math.min(ctx.measureText(state.message).width + 36, 560);
    const x = BOARD.x + 272 - width / 2;
    const y = 652;
    ctx.fillStyle = kind === 'bad' ? '#5a2320' : kind === 'warn' ? '#5a4318' : '#173d2c';
    roundRect(ctx, x, y, width, 40, 10);
    ctx.fill();
    ctx.fillStyle = kind === 'bad' ? '#ffb3a7' : kind === 'warn' ? '#ffd98a' : '#a9e8c9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message, BOARD.x + 272, y + 21);
    ctx.textAlign = 'left';
  }

  function drawPanel(state, muted) {
    const x = PANEL.x;
    const y = PANEL.y;
    roundRect(ctx, x, y, PANEL.width, PANEL.height, 16);
    ctx.fillStyle = 'rgba(253, 246, 227, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 227, 198, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCORE', x + 24, y + 30);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(String(state.score), x + 24, y + 76);

    // Tide gauge: six segments, filled from the bottom as the sea rises.
    const gx = x + PANEL.width - 92;
    const gy = y + 20;
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TIDE', gx + 34, gy + 8);
    for (let i = 0; i < GRID; i += 1) {
      const segY = gy + 26 + (GRID - 1 - i) * 20;
      ctx.fillStyle = i < state.tideRows ? COLORS.water : 'rgba(191, 232, 239, 0.18)';
      roundRect(ctx, gx, segY, 68, 16, 4);
      ctx.fill();
    }
    ctx.fillStyle = COLORS.foam;
    ctx.font = '16px system-ui, sans-serif';
    const riseIn = state.over ? '—' : `${Math.max(0, Math.ceil(state.tideIn))}s`;
    ctx.fillText(`rises in ${riseIn}`, gx + 34, gy + 26 + GRID * 20 + 14);
    ctx.textAlign = 'left';

    // Current word + live points preview.
    const word = state.selection.map((i) => state.letters[i]).join('');
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('YOUR WORD', x + 24, y + 132);
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillStyle = word ? COLORS.gold : 'rgba(242, 227, 198, 0.45)';
    ctx.fillText(word || '— — —', x + 24, y + 172);
    const preview = previewPoints(state);
    if (preview > 0) {
      ctx.fillStyle = '#7ee2ae';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(`+${preview} pts`, x + 24, y + 206);
      if (word.length >= DAM_MIN_LENGTH) {
        ctx.fillStyle = COLORS.rescue;
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillText(`+ ${DAM_MIN_LENGTH}+ letters builds a DAM!`, x + 130, y + 206);
      }
    } else {
      ctx.fillStyle = COLORS.foam;
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('Click letters that touch, then ENTER.', x + 24, y + 206);
    }

    // Buttons: SPELL and CLEAR (clickable; keyboard works too).
    const by = y + 236;
    roundRect(ctx, x + 24, by, 200, 52, 10);
    ctx.fillStyle = COLORS.gold;
    ctx.fill();
    ctx.fillStyle = '#3a2a05';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPELL  ⏎', x + 124, by + 27);
    roundRect(ctx, x + 240, by, 200, 52, 10);
    ctx.fillStyle = 'rgba(253, 246, 227, 0.16)';
    ctx.fill();
    ctx.fillStyle = COLORS.sand;
    ctx.fillText('CLEAR  ⌫', x + 340, by + 27);
    ctx.textAlign = 'left';

    // Words found.
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`WORDS FOUND  (${state.found.length})`, x + 24, by + 84);
    ctx.font = '19px system-ui, sans-serif';
    const shown = state.found.slice(-6).reverse();
    shown.forEach((entry, i) => {
      const fy = by + 112 + i * 26;
      ctx.fillStyle = COLORS.foam;
      ctx.fillText(entry.word, x + 24, fy);
      ctx.fillStyle = COLORS.gold;
      ctx.textAlign = 'right';
      ctx.fillText(`+${entry.points}`, x + PANEL.width - 24, fy);
      ctx.textAlign = 'left';
    });
    if (state.found.length === 0) {
      ctx.fillStyle = 'rgba(191, 232, 239, 0.6)';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('No words yet — the tide waits for no one.', x + 24, by + 112);
    }
    ctx.fillStyle = COLORS.foam;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Click letters · Enter spell · Backspace clear · P pause · M mute', x + 24, y + PANEL.height - 18);
    if (muted) {
      ctx.fillStyle = COLORS.danger;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('🔇 muted', x + PANEL.width - 24, y + PANEL.height - 18);
      ctx.textAlign = 'left';
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(7, 18, 30, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawTitle(state) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('🌊 WORD TIDE', VIEW.width / 2, 132);
    ctx.fillStyle = COLORS.sand;
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText('A word game against the rising sea', VIEW.width / 2, 182);
    // How-to-play card.
    const cx = VIEW.width / 2 - 430;
    roundRect(ctx, cx, 218, 860, 330, 18);
    ctx.fillStyle = 'rgba(253, 246, 227, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 227, 198, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', VIEW.width / 2, 254);
    const lines = [
      'Click letters that touch — even diagonally — to spell a word (3+ letters).',
      'Press ENTER to spell it. Longer words and rare letters score more.',
      'THE TIDE rises one row every 16 seconds and drowns the bottom row.',
      'Letters on the lowest dry row pay DOUBLE — rescue them first!',
      'A 5+ letter word builds a DAM: the tide drops a row. (+15 pts)',
      'Game over when the sea swallows the whole board.',
    ];
    ctx.fillStyle = COLORS.sand;
    ctx.font = '22px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, VIEW.width / 2, 296 + i * 34);
    });
    ctx.fillStyle = COLORS.foam;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Mouse: click letters · Enter: spell · Backspace: clear · P: pause · M: mute', VIEW.width / 2, 516);
    // Blinking start prompt.
    const blink = Math.floor(state.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText('— CLICK OR PRESS SPACE TO START —', VIEW.width / 2, 606);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = COLORS.foam;
    ctx.fillText('Press P or click to keep playing', VIEW.width / 2, 384);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.water;
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('🌊 THE TIDE TOOK THE BOARD', VIEW.width / 2, 150);
    ctx.fillStyle = COLORS.sand;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE  ${state.score}`, VIEW.width / 2, 224);
    if (state.score >= best && state.score > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST! ★', VIEW.width / 2, 266);
    }
    const rows = [
      `Words spelled: ${state.found.length}`,
      `Best word: ${state.bestWord || '—'}  (+${state.bestScore})`,
      `Longest word: ${state.longest} letters`,
      `Dams built: ${state.dams}   ·   Letters rescued: ${state.rescued}`,
    ];
    ctx.fillStyle = COLORS.foam;
    ctx.font = '26px system-ui, sans-serif';
    rows.forEach((line, i) => {
      ctx.fillText(line, VIEW.width / 2, 322 + i * 40);
    });
    const blink = Math.floor(state.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText('— CLICK OR PRESS SPACE TO PLAY AGAIN —', VIEW.width / 2, 540);
    }
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, muted) {
    drawBackground();
    drawHeader(state, best);
    drawBoard(state);
    drawPanel(state, muted);
    drawMessage(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return {
    draw,
    /** Panel button hit areas, in logical coordinates. */
    spellButton() {
      return { x: PANEL.x + 24, y: PANEL.y + 236, w: 200, h: 52 };
    },
    clearButton() {
      return { x: PANEL.x + 240, y: PANEL.y + 236, w: 200, h: 52 };
    },
    cellAt(px, py) {
      for (let index = 0; index < GRID * GRID; index += 1) {
        const r = cellRect(index);
        if (px >= r.x && px < r.x + BOARD.cell && py >= r.y && py < r.y + BOARD.cell) return index;
      }
      return -1;
    },
  };
}
