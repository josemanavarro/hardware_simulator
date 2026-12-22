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
    },
    /** Pulso cálido suave para aplicación térmica (80 °C) o pulso 12 V en Smartphone. */
    heat() {
      tone(210, 0.16, 'sine', 0.045, 0);
      tone(265, 0.18, 'triangle', 0.04, 0.09);
    },
    /** Acorde ascendente limpio al superar la Calibración Post-Reparación del Smartphone. */
    calibrationOk() {
      tone(523.25, 0.10, 'sine', 0.06, 0);
      tone(659.25, 0.10, 'sine', 0.06, 0.09);
      tone(783.99, 0.10, 'sine', 0.06, 0.18);
      tone(1046.5, 0.28, 'sine', 0.075, 0.27);
    },
    /**
     * Reproduce un patrón sintético de códigos de pitidos POST para el Modo Averías.
     * @param {'none'|'ok'|'ram_3long'|'vga_1long_2short'|'cpu_continuous'|'overheat_siren'} pattern
     */
    beepCode(pattern) {
      if (pattern === 'none') return;
      if (pattern === 'ok') {
        this.postBeep();
        return;
      }
      if (pattern === 'ram_3long') {
        tone(880, 0.42, 'square', 0.065, 0.06);
        tone(880, 0.42, 'square', 0.065, 0.62);
        tone(880, 0.42, 'square', 0.065, 1.18);
        return;
      }
      if (pattern === 'vga_1long_2short') {
        tone(950, 0.45, 'square', 0.065, 0.06);
        tone(950, 0.16, 'square', 0.065, 0.65);
        tone(950, 0.16, 'square', 0.065, 0.92);
        return;
      }
      if (pattern === 'cpu_continuous') {
        for (let i = 0; i < 5; i += 1) {
          tone(740, 0.14, 'square', 0.06, 0.06 + i * 0.22);
        }
        return;
      }
      if (pattern === 'overheat_siren') {
        tone(1100, 0.22, 'sawtooth', 0.055, 0.05);
        tone(760, 0.22, 'sawtooth', 0.055, 0.3);
        tone(1100, 0.22, 'sawtooth', 0.055, 0.55);
        tone(760, 0.22, 'sawtooth', 0.055, 0.8);
      }
    }
  };
})(window);
