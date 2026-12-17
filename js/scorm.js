/**
 * ============================================================================
 * js/scorm.js — Integración SCORM 1.2 (Moodle) + Registro de Tiempo de Estudio
 * ============================================================================
 * Wrapper ligero y 100 % compatible con ejecución offline (`file://`), GitHub
 * Pages y paquetes SCORM 1.2 en Moodle / LMS equivalentes:
 *  - Detecta automáticamente `window.API` en la ventana actual, padres o `opener`.
 *  - Registra el tiempo real de uso/estudio activo (solo cuando la pestaña está
 *    visible) desglosado por modo (`learn`, `exam`, `explore`, `troubleshoot`,
 *    `psucalc`) en `localStorage` y lo envía a Moodle vía `cmi.core.session_time`
 *    y `cmi.suspend_data` para que el docente compruebe la dedicación real.
 *  - Envía la calificación del Modo Examen (`cmi.core.score.raw`, `min=0`,
 *    `max=10`) y `cmi.core.lesson_status` (`passed`/`failed`) al libro de notas
 *    de Moodle, válido para FPB, SMR y ASIR.
 *
 * API pública (`window.PCSim.SCORM`):
 *  - `init()`, `setActiveMode(mode)`, `getUsageStats()`, `resetUsageStats()`,
 *    `formatTimeHuman(sec)`, `formatScormTime(sec)`, `reportExamResult(report)`,
 *    `commitProgress(summaryObj)`, `finish()`, `isConnected()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const STORAGE_KEY = 'hwsim_usage_stats_v1';

  let api = null;
  let initialized = false;
  let finished = false;
  let activeMode = 'learn';
  let sessionSec = 0;
  let tickTimer = null;
  let commitCounter = 0;

  let stats = {
    totalSec: 0,
    sessions: 0,
    byMode: {
      learn: 0,
      exam: 0,
      explore: 0,
      troubleshoot: 0,
      psucalc: 0
    },
    lastActiveIso: null
  };

  /* --------------------------------------------------------------------------
   * Utilidades de formato y persistencia local
   * -------------------------------------------------------------------------- */

  function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
  }

  /** Formato SCORM 1.2 `HHHH:MM:SS` (ej. `00:14:32`). */
  function formatScormTime(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

  /** Formato legible para UI e informes docentes (ej. `1 h 12 min` o `14 min 20 s`). */
  function formatTimeHuman(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h} h ${pad2(m)} min`;
    if (m > 0) return `${m} min ${pad2(s)} s`;
    return `${s} s`;
  }

  function loadStats() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.totalSec === 'number') {
          stats.totalSec = Math.max(0, Math.floor(parsed.totalSec));
          stats.sessions = Math.max(0, Math.floor(parsed.sessions || 0));
          if (parsed.byMode && typeof parsed.byMode === 'object') {
            ['learn', 'exam', 'explore', 'troubleshoot', 'psucalc'].forEach((k) => {
              stats.byMode[k] = Math.max(0, Math.floor(parsed.byMode[k] || 0));
            });
          }
          stats.lastActiveIso = parsed.lastActiveIso || null;
        }
      }
    } catch (_) {
      // Sin acceso a localStorage (modo privado restringido)
    }
    stats.sessions += 1;
    stats.lastActiveIso = new Date().toISOString();
    saveStats();
  }

  function saveStats() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch (_) { /* noop */ }
  }

  /* --------------------------------------------------------------------------
   * Detección del objeto API SCORM 1.2 en Moodle / LMS
   * -------------------------------------------------------------------------- */

  function findApiInWindow(win) {
    let current = win;
    let tries = 0;
    while (current && tries < 7) {
      try {
        if (current.API && typeof current.API.LMSInitialize === 'function') {
          return current.API;
        }
        if (!current.parent || current.parent === current) break;
        current = current.parent;
      } catch (_) {
        break;
      }
      tries += 1;
    }
    return null;
  }

  function locateScormApi() {
    let found = findApiInWindow(global);
    if (!found && global.opener) {
      try {
        found = findApiInWindow(global.opener);
      } catch (_) { /* noop */ }
    }
    return found;
  }

  function safeSet(key, value) {
    if (!api || !initialized || finished) return false;
    try {
      api.LMSSetValue(key, String(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeGet(key) {
    if (!api || !initialized || finished) return '';
    try {
      return String(api.LMSGetValue(key) || '');
    } catch (_) {
      return '';
    }
  }

  function safeCommit() {
    if (!api || !initialized || finished) return false;
    try {
      api.LMSCommit('');
      return true;
    } catch (_) {
      return false;
    }
  }

  /** Sincroniza el tiempo acumulado y el desglose por modo con el LMS. */
  function syncUsageToLms() {
    if (!api || !initialized || finished) return;
    safeSet('cmi.core.session_time', formatScormTime(sessionSec));
    const suspendPayload = JSON.stringify({
      v: 1,
      totalSec: stats.totalSec,
      sessions: stats.sessions,
      byMode: stats.byMode
    });
    safeSet('cmi.suspend_data', suspendPayload.slice(0, 4000));
    safeCommit();
  }

  /* --------------------------------------------------------------------------
   * Contador de tiempo de estudio activo (solo pestaña visible)
   * -------------------------------------------------------------------------- */

  function startUsageTicker() {
    if (tickTimer) return;
    tickTimer = global.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      sessionSec += 1;
      stats.totalSec += 1;
      const modeKey = Object.prototype.hasOwnProperty.call(stats.byMode, activeMode)
        ? activeMode
        : 'learn';
      stats.byMode[modeKey] = (stats.byMode[modeKey] || 0) + 1;
      stats.lastActiveIso = new Date().toISOString();

      commitCounter += 1;
      if (commitCounter % 10 === 0) {
        saveStats();
      }
      if (commitCounter % 60 === 0) {
        syncUsageToLms();
      }
    }, 1000);
  }

  /* --------------------------------------------------------------------------
   * API pública `window.PCSim.SCORM`
   * -------------------------------------------------------------------------- */

  PCSim.SCORM = {
    /** Inicializa el seguimiento de tiempo y conecta con SCORM 1.2 si existe LMS. */
    init() {
      loadStats();
      api = locateScormApi();
      if (api) {
        try {
          const ok = String(api.LMSInitialize(''));
          if (ok === 'true' || ok === '1') {
            initialized = true;
            const status = safeGet('cmi.core.lesson_status');
            if (!status || status === 'not attempted') {
              safeSet('cmi.core.lesson_status', 'incomplete');
            }
            // Recuperar tiempo previo de suspend_data si el alumno cambia de equipo en Moodle
            const prevSuspend = safeGet('cmi.suspend_data');
            if (prevSuspend) {
              try {
                const parsed = JSON.parse(prevSuspend);
                if (parsed && typeof parsed.totalSec === 'number' && parsed.totalSec > stats.totalSec) {
                  stats.totalSec = parsed.totalSec;
                  if (parsed.byMode) {
                    ['learn', 'exam', 'explore', 'troubleshoot', 'psucalc'].forEach((k) => {
                      stats.byMode[k] = Math.max(stats.byMode[k] || 0, Math.floor(parsed.byMode[k] || 0));
                    });
                  }
                  saveStats();
                }
              } catch (_) { /* noop */ }
            }
            safeCommit();
          }
        } catch (_) {
          initialized = false;
        }
      }

      startUsageTicker();

      const onExit = () => {
        saveStats();
        this.finish();
      };
      global.addEventListener('beforeunload', onExit);
      global.addEventListener('pagehide', onExit);
      return initialized;
    },

    /** Indica si hay una sesión SCORM 1.2 activa en Moodle/LMS. */
    isConnected() {
      return !!(api && initialized && !finished);
    },

    /** Cambia el modo al que se imputan los segundos de estudio activo. */
    setActiveMode(mode) {
      if (Object.prototype.hasOwnProperty.call(stats.byMode, mode)) {
        activeMode = mode;
      }
    },

    /** Devuelve estadísticas de uso y tiempo de estudio (sesión + acumulado). */
    getUsageStats() {
      const studyPracticeSec =
        (stats.byMode.learn || 0) +
        (stats.byMode.explore || 0) +
        (stats.byMode.troubleshoot || 0) +
        (stats.byMode.psucalc || 0);
      return {
        totalSec: stats.totalSec,
        sessionSec,
        studyPracticeSec,
        sessions: stats.sessions,
        byMode: { ...stats.byMode },
        formattedTotal: formatTimeHuman(stats.totalSec),
        formattedSession: formatTimeHuman(sessionSec),
        formattedPractice: formatTimeHuman(studyPracticeSec),
        scormTime: formatScormTime(sessionSec),
        scormConnected: this.isConnected(),
        lastActiveIso: stats.lastActiveIso
      };
    },

    /** Reinicia únicamente los contadores locales de tiempo acumulado. */
    resetUsageStats() {
      stats.totalSec = 0;
      stats.sessions = 1;
      stats.byMode = { learn: 0, exam: 0, explore: 0, troubleshoot: 0, psucalc: 0 };
      sessionSec = 0;
      saveStats();
    },

    formatTimeHuman,
    formatScormTime,

    /**
     * Envía la calificación final del Modo Examen (FPB, SMR o ASIR) al libro de
     * calificaciones de Moodle junto con el tiempo de uso registrado.
     */
    reportExamResult(report) {
      saveStats();
      if (!api || !initialized || finished || !report) return false;
      const score = Math.max(0, Math.min(10, Number(report.score || 0)));
      const passed = score >= 5.0;
      safeSet('cmi.core.score.min', '0');
      safeSet('cmi.core.score.max', '10');
      safeSet('cmi.core.score.raw', score.toFixed(2));
      safeSet('cmi.core.lesson_status', passed ? 'passed' : 'failed');
      safeSet('cmi.core.session_time', formatScormTime(sessionSec));
      const usage = this.getUsageStats();
      const comment = [
        `Nivel: ${report.levelName || report.levelId}`,
        `Nota: ${score.toFixed(2)}/10 (${report.gradeLabel || ''})`,
        `Tiempo examen: ${report.durationText || ''}`,
        `Tiempo estudio acumulado: ${usage.formattedTotal}`,
        `Código: ${report.verificationCode || ''}`
      ].join(' | ');
      safeSet('cmi.comments', comment.slice(0, 4000));
      syncUsageToLms();
      return true;
    },

    /** Guarda hitos de progreso de estudio en SCORM sin sobrescribir un examen aprobado. */
    commitProgress(extra) {
      saveStats();
      if (!api || !initialized || finished) return false;
      if (extra && extra.location) {
        safeSet('cmi.core.lesson_location', String(extra.location).slice(0, 250));
      }
      syncUsageToLms();
      return true;
    },

    /** Cierra limpiamente la sesión SCORM 1.2 registrando el tiempo total de sesión. */
    finish() {
      if (!api || !initialized || finished) return;
      try {
        syncUsageToLms();
        safeSet('cmi.core.exit', 'suspend');
        api.LMSFinish('');
      } catch (_) { /* noop */ }
      finished = true;
    }
  };
})(window);
