/* Sintetizador Web Audio ligero para feedback táctil de montaje */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  PCSim.Audio = {
    setEnabled(val) {
      enabled = !!val;
    },
    isEnabled() {
      return enabled;
    },
    rotate() {
      tone(520, 0.055, 'triangle', 0.05);
    },
    snap() {
      tone(320, 0.07, 'square', 0.05, 0);
      tone(640, 0.09, 'triangle', 0.07, 0.055);
    },
    screw() {
      tone(220, 0.05, 'sawtooth', 0.035, 0);
      tone(280, 0.05, 'sawtooth', 0.035, 0.07);
      tone(360, 0.06, 'triangle', 0.045, 0.14);
    },
    error() {
      tone(190, 0.14, 'sawtooth', 0.06, 0);
      tone(145, 0.18, 'sawtooth', 0.06, 0.11);
    },
    phaseComplete() {
      tone(523.25, 0.11, 'triangle', 0.07, 0);
      tone(659.25, 0.11, 'triangle', 0.07, 0.1);
      tone(783.99, 0.22, 'triangle', 0.08, 0.2);
    },
    postBeep() {
      // Clásico pitido corto POST OK (1000 Hz)
      tone(1000, 0.18, 'square', 0.06, 0.05);
    }
  };
})(window);
