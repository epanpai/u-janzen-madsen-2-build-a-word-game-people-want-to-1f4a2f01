// Tiny WebAudio synth: every sound is an oscillator, no audio files and no
// network. Created lazily on the first user gesture (browsers block audio
// before that) and silent when muted.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, duration, type, gain, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    } catch {
      // Audio is decoration: a failure never breaks the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    select() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    deselect() {
      tone(440, 0.06, 'triangle', 0.08);
    },
    good() {
      tone(523, 0.1, 'sine', 0.16);
      tone(659, 0.1, 'sine', 0.16, 0.08);
      tone(784, 0.16, 'sine', 0.16, 0.16);
    },
    bad() {
      tone(180, 0.16, 'sawtooth', 0.08);
      tone(140, 0.2, 'sawtooth', 0.08, 0.1);
    },
    dam() {
      tone(392, 0.12, 'triangle', 0.16);
      tone(523, 0.2, 'triangle', 0.16, 0.1);
    },
    tide() {
      tone(220, 0.3, 'sine', 0.1);
      tone(165, 0.4, 'sine', 0.1, 0.15);
    },
    over() {
      tone(392, 0.2, 'sine', 0.14);
      tone(330, 0.2, 'sine', 0.14, 0.18);
      tone(262, 0.4, 'sine', 0.14, 0.36);
    },
  };
}
