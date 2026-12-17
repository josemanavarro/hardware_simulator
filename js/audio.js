/**
 * ============================================================================
 * js/audio.js — Sintetizador ligero de efectos sonoros (Web Audio API)
 * ============================================================================
 * Genera sonidos procedimentales (sin ficheros MP3/WAV) para ofrecer feedback
 * táctil inmediato al rotar piezas, encajar conectores, atornillar, cometer un
 * error, completar una fase o superar el arranque POST.
 *
 * API pública (`window.PCSim.Audio`):
 *  - `setEnabled(val)` / `isEnabled()`: activa o silencia el sintetizador.
 *  - `rotate()`, `snap()`, `screw()`, `error()`, `phaseComplete()`, `postBeep()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  let ctx = null;
  let enabled = true;

  /**
   * Inicializa de forma diferida el `AudioContext` (los navegadores exigen una
   * interacción previa del usuario para desbloquear el audio) y lo reanuda si
   * está en estado `suspended`.
   */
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

  /**
   * Reproduce un tono sintético con envolvente exponencial de ataque/caída suave
   * para evitar clics audibles en el altavoz.
   * @param {number} freq - Frecuencia en Hz.
   * @param {number} duration - Duración total en segundos.
   * @param {OscillatorType} [type='sine'] - Forma de onda ('sine', 'square', 'triangle', 'sawtooth').
   * @param {number} [gainPeak=0.08] - Ganancia pico (0..1).
   * @param {number} [delay=0] - Retardo inicial en segundos respecto a `ctx.currentTime`.
   */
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

  /** API pública de efectos sonoros consumida por `app.js`, `uefi.js` y `explore.js`. */
  PCSim.Audio = {
    /** Activa o silencia globalmente el audio. */
    setEnabled(val) {
      enabled = !!val;
    },
    /** Indica si el sonido está habilitado. */
    isEnabled() {
      return enabled;
    },
    /** Clic corto al rotar piezas o cambiar de pestaña/ficha. */
    rotate() {
      tone(520, 0.055, 'triangle', 0.05);
    },
    /** Doble tono ascendente de encaje mecánico / confirmación correcta. */
    snap() {
      tone(320, 0.07, 'square', 0.05, 0);
      tone(640, 0.09, 'triangle', 0.07, 0.055);
    },
    /** Secuencia rápida de 3 pulsos simulando atornillado. */
    screw() {
      tone(220, 0.05, 'sawtooth', 0.035, 0);
      tone(280, 0.05, 'sawtooth', 0.035, 0.07);
      tone(360, 0.06, 'triangle', 0.045, 0.14);
    },
    /** Doble tono descendente para errores de colocación o validación. */
    error() {
      tone(190, 0.14, 'sawtooth', 0.06, 0);
      tone(145, 0.18, 'sawtooth', 0.06, 0.11);
    },
    /** Arpegio C5-E5-G5 al completar una fase del simulador. */
    phaseComplete() {
      tone(523.25, 0.11, 'triangle', 0.07, 0);
      tone(659.25, 0.11, 'triangle', 0.07, 0.1);
      tone(783.99, 0.22, 'triangle', 0.08, 0.2);
    },
    /** Clásico pitido corto POST OK (1000 Hz) al arrancar el equipo. */
    postBeep() {
      tone(1000, 0.18, 'square', 0.06, 0.05);
    }
  };
})(window);
