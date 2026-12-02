// Mouse and keyboard: one job, turn gestures into actions the game loop reads.
// Clicks on the board select letters; Enter/Space spells the word; Backspace
// or Escape clears the selection; P pauses; M mutes.
export const ACTION_CONFIRM = 1;
export const ACTION_CLEAR = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  let actions = 0;
  const clicks = [];
  let clickCount = 0;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    clicks.push(toLogical(event));
    clickCount += 1;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'Backspace' || event.code === 'Escape') {
      actions |= ACTION_CLEAR;
      event.preventDefault();
    } else if (event.code === 'KeyP') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      const taken = clicks.splice(0, clicks.length);
      return taken;
    },
    clickCount() {
      return clickCount;
    },
  };
}
