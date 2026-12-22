/**
 * ============================================================================
 * js/app.js — Controlador principal y estado global del Simulador
 * ============================================================================
 * Orquesta toda la aplicación siguiendo un flujo unidireccional simple:
 *   Evento DOM / Callback de módulo -> Mutación de `state` -> `renderAll()`
 *
 * Modos de ejecución (`state.mode`):
 *  - `'learn'`       : Montaje guiado en 9 fases con pistas, instrucciones, salto
 *                      de fase, Benchmarks, Glosario/Test 50 preguntas, Progreso,
 *                      fichas ampliadas (`learn-details.js`) y Visor 3D.
 *  - `'exam'`        : Evaluación cronometrada sin salto de fase ni instrucciones,
 *                      navegación secuencial estricta (`maxReachedPhaseIndex`),
 *                      registro de errores/pistas por `stepId`, envío SCORM 1.2
 *                      y generación de PDF/CSV oficial (`curriculum-andalucia.js` + `pdf-report.js`).
 *  - `'explore'`     : Banco de estudio libre con 12 fichas, hotspots y mini-tests (`explore.js`).
 *  - `'troubleshoot'`: Taller independiente de 7 averías con pitidos POST y LEDs (`troubleshoot.js`).
 *  - `'psucalc'`     : Calculadora independiente de potencia PSU, 80 Plus y SAI (`psu-calc.js`).
 *
 * Dependencias previas obligatorias en `window.PCSim`:
 *  `SCORM`, `LEVELS`, `VIEWS`, `Curriculum`, `Audio`, `PHASES`, `RAM_SLOTS`,
 *  `CableConnectors`, `LEARN_DETAILS`, `Viewer3D`, `UEFI`, `OSInstaller`,
 *  `Compatibility`, `Explore`, `Troubleshoot`, `PsuCalc`, `Benchmarks`,
 *  `StudyHub`, `PdfReport`, `Stage`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /**
   * Estado único de la sesión (fuente de verdad en memoria; sin persistencia en localStorage).
   */
  const state = {
    mode: 'learn',        // 'learn' | 'exam' | 'explore' | 'troubleshoot' | 'psucalc'
    equipmentId: 'pc',    // 'pc' (PC Sobremesa ATX) | 'server' (Servidor Rack 2U) | 'phone' (Smartphone Moderno)
    levelId: 'smr',       // 'fpb' | 'smr' | 'asir' (clave de PCSim.LEVELS)
    currentPhaseIndex: 0, // Índice activo en getActivePhases()
    maxReachedPhaseIndex: 0, // Bloquea saltos hacia adelante en Modo Examen
    currentView: 'case_interior', // Clave de PCSim.VIEWS
    completedSteps: new Set(),    // IDs de pasos completados (step.id)
    installedRamSlots: [],        // Ranuras ocupadas en Fase 2 (ej. ['A2', 'B2'])
    selectedPartId: null,         // Pieza seleccionada actualmente en la alfombrilla
    inspectedPartId: null,        // Pieza cuya ficha didáctica está abierta en Modo Aprender
    justInstalledStepId: null,    // Dispara animaciones temporales (tornillos, CPU, cables)
    justInstalledTimer: null,
    showInstructions: false,      // Alterna checklist vs pasos detallados en el acordeón
    hintStepId: null,             // Paso actualmente resaltado por el botón "Pista"
    psuSwitchOn: false,           // Interruptor trasero 0/I de la fuente (Fase 7)
    mistakes: 0,                  // Contador global de incidencias técnicas
    hintsUsed: 0,                 // Contador global de pistas solicitadas
    startTime: null,              // Timestamp ms del inicio de la práctica/examen
    pendingAlign: null,           // Estado activo de la ruleta: { step, extra, angle }
    pendingCableAlign: null,      // Estado activo del modal de cabezal/conector: { step, extra, spec, angle, connecting }
    fpanelState: null,            // Estado activo del modal zoom F_PANEL (SMR/ASIR)
    uefi: null,                   // Estado interactivo de la Fase 8 (creado por PCSim.UEFI)
    os: null,                     // Estado interactivo de la Fase 9 (creado por PCSim.OSInstaller)
    calibration: null,            // Estado interactivo de la Fase 8 Smartphone (PCSim.PhoneCalibration)
    explore: null,                // Estado interactivo del Modo EXPLORAR (PCSim.Explore)
    troubleshoot: null,           // Estado interactivo del Modo AVERÍAS (PCSim.Troubleshoot)
    psucalc: null,                // Estado interactivo del Modo CALC. PSU/SAI (PCSim.PsuCalc)
    exam: {
      studentName: '',
      studentGroup: '',
      modalLevel: 'smr',          // Nivel preseleccionado en el modal de inicio de examen
      modalEquipment: 'pc',       // Equipo preseleccionado en el modal de inicio de examen
      seed: null,                 // Semilla aleatoria de variaciones por intento
      overrides: null,            // { angleOffsets, uefiBootOrder, asirTargetSubnet }
      mistakesLog: [],            // [{ time, phaseNum, phaseId, stepId, componentLabel, message }]
      hintsLog: [],               // [{ time, phaseNum, phaseId, stepId, componentLabel }]
      phaseMistakes: {},          // { [phaseId]: number }
      timerId: null,              // Intervalo de 1 s del cronómetro de examen
      elapsedSec: 0,
      lastReport: null            // Último informe compilado listo para descargar en PDF/CSV
    },
    boardMode: false,             // Modo Pizarra Digital / Proyector (alto contraste)
    colorblindMode: false,        // Modo accesible daltonismo (tramas y símbolos)
    showAirflow: false,           // Animación didáctica de flujo de aire térmico (solo Modo Aprender)
    toastTimer: null
  };

  const LEARN_STORAGE_KEY = 'hwsim_learn_session_v1';
  const BOARD_STORAGE_KEY = 'hwsim_board_mode';
  const COLORBLIND_STORAGE_KEY = 'hwsim_colorblind_mode';

  /* ============== PERSISTENCIA MODO APRENDER, MODO PIZARRA Y ALEATORIEDAD EXAMEN ============== */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Genera variaciones aleatorias por intento de Examen (ángulos, orden inicial Boot UEFI y subred ASIR). */
  function createExamOverrides(seed) {
    const rng = mulberry32(seed);
    const angleOffsets = {};

    getActivePhases().forEach((p) => {
      p.steps.forEach((s) => {
        if (s.align) {
          const stepDeg = s.align.stepDeg || 90;
          const choices = [];
          for (let a = 0; a < 360; a += stepDeg) {
            if (a !== s.align.correctAngle) choices.push(a);
          }
          if (choices.length > 0) {
            angleOffsets[s.id] = choices[Math.floor(rng() * choices.length)];
          }
        }
      });
    });

    if (PCSim.CableConnectors) {
      PCSim.CableConnectors.listAll(true).forEach((c) => {
        const choices = [90, 180, 270].filter((a) => a !== c.correctAngle);
        angleOffsets[c.stepId] = choices[Math.floor(rng() * choices.length)];
      });
    }

    const baseBoot = (PCSim.UEFI && PCSim.UEFI.DEFAULT_BOOT_ORDER)
      ? PCSim.UEFI.DEFAULT_BOOT_ORDER.map((d) => ({ ...d }))
      : [];
    for (let i = baseBoot.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [baseBoot[i], baseBoot[j]] = [baseBoot[j], baseBoot[i]];
    }
    // Garantizar que el USB nunca empiece en 1ª posición en Examen
    if (baseBoot.length > 1 && baseBoot[0].id === 'usb') {
      const swapIdx = 1 + Math.floor(rng() * (baseBoot.length - 1));
      [baseBoot[0], baseBoot[swapIdx]] = [baseBoot[swapIdx], baseBoot[0]];
    }

    const subnets = (PCSim.OSInstaller && PCSim.OSInstaller.ASIR_EXAM_SUBNETS) || [];
    const asirTargetSubnet = subnets.length > 0
      ? { ...subnets[Math.floor(rng() * subnets.length)] }
      : null;

    return { angleOffsets, uefiBootOrder: baseBoot, asirTargetSubnet };
  }

  function saveLearnSession() {
    if (state.mode !== 'learn') return;
    if (state.completedSteps.size === 0 || state.completedSteps.size >= getAllStepsCount()) return;
    try {
      const payload = {
        version: 1,
        savedAt: new Date().toISOString(),
        equipmentId: state.equipmentId,
        levelId: state.levelId,
        currentPhaseIndex: state.currentPhaseIndex,
        completedSteps: Array.from(state.completedSteps),
        installedRamSlots: state.installedRamSlots.slice(),
        psuSwitchOn: !!state.psuSwitchOn,
        mistakes: state.mistakes,
        hintsUsed: state.hintsUsed,
        uefi: state.uefi,
        os: state.os,
        calibration: state.calibration
      };
      global.localStorage.setItem(LEARN_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignorar si el navegador bloquea localStorage en modo privado/file://
    }
  }

  function loadLearnSession() {
    try {
      const raw = global.localStorage.getItem(LEARN_STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || !Array.isArray(data.completedSteps) || data.completedSteps.length === 0) {
        return null;
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  function clearLearnSession() {
    try {
      global.localStorage.removeItem(LEARN_STORAGE_KEY);
    } catch (_) { /* noop */ }
    renderResumeBanner();
  }

  function renderResumeBanner() {
    const banner = document.getElementById('resume-session-banner');
    const meta = document.getElementById('resume-session-meta');
    if (!banner || !meta) return;
    const saved = loadLearnSession();
    if (!saved) {
      banner.classList.add('hidden');
      return;
    }
    const savedEq = (saved.equipmentId && PCSim.EQUIPMENTS[saved.equipmentId]) ? saved.equipmentId : 'pc';
    const eqInfo = PCSim.EQUIPMENTS[savedEq];
    const savedPhases = PCSim.getPhases(savedEq);
    const totalSavedSteps = savedPhases.reduce((acc, p) => acc + p.steps.length, 0);
    const lvl = (PCSim.LEVELS[saved.levelId] && PCSim.LEVELS[saved.levelId].shortName) || saved.levelId;
    const pct = Math.min(99, Math.round((saved.completedSteps.length / totalSavedSteps) * 100));
    const phaseNum = (saved.currentPhaseIndex || 0) + 1;
    meta.textContent = `${eqInfo.icon} ${eqInfo.shortName} · ${lvl} · Fase ${phaseNum}/${savedPhases.length} · ${pct}% completado`;
    banner.classList.remove('hidden');
  }

  function resumeLearnSession() {
    const saved = loadLearnSession();
    if (!saved) return;
    state.mode = 'learn';
    stopExamTimer();
    state.equipmentId = (saved.equipmentId && PCSim.EQUIPMENTS[saved.equipmentId]) ? saved.equipmentId : 'pc';
    state.levelId = PCSim.LEVELS[saved.levelId] ? saved.levelId : 'smr';
    const phases = getActivePhases();
    state.currentPhaseIndex = Math.max(0, Math.min(phases.length - 1, saved.currentPhaseIndex || 0));
    state.maxReachedPhaseIndex = state.currentPhaseIndex;
    state.completedSteps = new Set(saved.completedSteps || []);
    state.installedRamSlots = Array.isArray(saved.installedRamSlots) ? saved.installedRamSlots.slice() : [];
    state.psuSwitchOn = !!saved.psuSwitchOn;
    state.mistakes = Number(saved.mistakes || 0);
    state.hintsUsed = Number(saved.hintsUsed || 0);
    state.startTime = Date.now();
    state.uefi = Object.assign(PCSim.UEFI.createInitialState(state.levelId, null, state.equipmentId), saved.uefi || {});
    state.os = Object.assign(PCSim.OSInstaller.createInitialState(state.levelId, null, state.equipmentId), saved.os || {});
    if (PCSim.PhoneCalibration) {
      state.calibration = Object.assign(PCSim.PhoneCalibration.createInitialState(), saved.calibration || {});
      state.calibration.runningId = null;
    }
    if (state.os.installing) state.os.installing = false;
    state.selectedPartId = null;
    state.inspectedPartId = null;
    state.hintStepId = null;
    state.currentView = computeActiveView();
    document.getElementById('difficulty-modal').classList.remove('active');
    renderAll();
    showToast('success', `Práctica reanudada (${getEquipment().shortName} · ${getLevel().shortName}) en Fase ${state.currentPhaseIndex + 1}.`, 3800);
  }

  function setBoardMode(enabled) {
    state.boardMode = !!enabled;
    document.body.classList.toggle('board-mode', state.boardMode);
    const btn = document.getElementById('btn-board-mode');
    if (btn) {
      btn.classList.toggle('active', state.boardMode);
      btn.setAttribute('aria-pressed', String(state.boardMode));
      btn.textContent = state.boardMode ? '📺 Pizarra ON' : '📺 Pizarra';
    }
    try {
      global.localStorage.setItem(BOARD_STORAGE_KEY, state.boardMode ? '1' : '0');
    } catch (_) { /* noop */ }
  }

  function setColorblindMode(enabled) {
    state.colorblindMode = !!enabled;
    document.body.classList.toggle('colorblind-mode', state.colorblindMode);
    const btn = document.getElementById('btn-colorblind-mode');
    if (btn) {
      btn.classList.toggle('active', state.colorblindMode);
      btn.setAttribute('aria-pressed', String(state.colorblindMode));
      btn.textContent = state.colorblindMode ? '👁 Daltonismo ON' : '👁 Daltonismo';
    }
    try {
      global.localStorage.setItem(COLORBLIND_STORAGE_KEY, state.colorblindMode ? '1' : '0');
    } catch (_) { /* noop */ }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) { /* noop */ }
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  /* ============== UTILIDADES ============== */
  function getEquipment() {
    return (PCSim.EQUIPMENTS && PCSim.EQUIPMENTS[state.equipmentId]) || PCSim.EQUIPMENTS.pc;
  }

  function getActivePhases() {
    return PCSim.getPhases ? PCSim.getPhases(state.equipmentId) : PCSim.PHASES;
  }

  function getActiveRamSlots() {
    return PCSim.getRamSlots ? PCSim.getRamSlots(state.equipmentId) : PCSim.RAM_SLOTS;
  }

  function getLevel() {
    return PCSim.LEVELS[state.levelId];
  }

  function getCurrentPhase() {
    const phases = getActivePhases();
    return phases[state.currentPhaseIndex] || phases[0];
  }

  function getAllStepsCount() {
    return getActivePhases().reduce((acc, p) => acc + p.steps.length, 0);
  }

  function isStepUnlocked(step) {
    return (step.requires || []).every((reqId) => state.completedSteps.has(reqId));
  }

  function isPhaseComplete(phase) {
    return phase.steps.every((s) => state.completedSteps.has(s.id));
  }

  /** Calcula la vista de escenario correspondiente a la fase activa (PC Fase 7, Servidor Fase 5 y Smartphone con subView). */
  function computeActiveView() {
    const phase = getCurrentPhase();
    if (phase.id === 'external') {
      return state.completedSteps.has('panel_screws') ? 'case_rear' : 'case_interior';
    }
    if (phase.id === 'srv_cpd') {
      return state.completedSteps.has('srv_top_cover') ? 'server_io' : 'server_chassis';
    }
    if (state.equipmentId === 'phone') {
      for (const s of phase.steps) {
        if (!state.completedSteps.has(s.id)) {
          return s.subView || phase.view;
        }
      }
      const last = phase.steps[phase.steps.length - 1];
      return (last && last.subView) || phase.view;
    }
    return phase.view;
  }

  function showToast(type, message, duration = 4200) {
    const toast = document.getElementById('feedback-toast');
    const icon = document.getElementById('toast-icon');
    const text = document.getElementById('toast-text');

    toast.className = `feedback-toast ${type}`;
    icon.textContent = type === 'success' ? '✓' : type === 'error' ? '⚠' : 'ℹ';
    text.textContent = message;

    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, duration);
  }

  function formatDuration(totalSec) {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function getElapsedSeconds() {
    if (!state.startTime) return 0;
    return Math.max(0, Math.round((Date.now() - state.startTime) / 1000));
  }

  function startExamTimer() {
    stopExamTimer();
    const timerEl = document.getElementById('exam-timer-text');
    timerEl.textContent = '00:00';
    state.exam.timerId = setInterval(() => {
      state.exam.elapsedSec = getElapsedSeconds();
      timerEl.textContent = formatDuration(state.exam.elapsedSec);
    }, 1000);
  }

  function stopExamTimer() {
    if (state.exam.timerId) {
      clearInterval(state.exam.timerId);
      state.exam.timerId = null;
    }
  }

  function logExamMistake(msg, stepId = null) {
    if (state.mode !== 'exam') return;
    const phase = getCurrentPhase();
    const resolvedStepId = stepId || state.selectedPartId || null;
    const stepObj = resolvedStepId ? findStepById(resolvedStepId) : null;
    state.exam.phaseMistakes[phase.id] = (state.exam.phaseMistakes[phase.id] || 0) + 1;
    state.exam.mistakesLog.push({
      time: formatDuration(getElapsedSeconds()),
      phaseNum: phase.number,
      phaseId: phase.id,
      stepId: resolvedStepId,
      componentLabel: stepObj ? stepObj.shortLabel : phase.title,
      message: msg
    });
  }

  function logExamHint(stepId, label) {
    if (state.mode !== 'exam') return;
    const phase = getCurrentPhase();
    state.exam.hintsLog.push({
      time: formatDuration(getElapsedSeconds()),
      phaseNum: phase.number,
      phaseId: phase.id,
      stepId: stepId || null,
      componentLabel: label || phase.title
    });
  }

  /** Registra una incidencia técnica (contador global, log de examen por stepId, sonido y toast). */
  function recordMistake(msg, stepId = null) {
    state.mistakes += 1;
    logExamMistake(msg, stepId);
    document.getElementById('mistakes-count').textContent = String(state.mistakes);
    PCSim.Audio.error();
    showToast('error', msg, 5400);
  }

  /** Sincroniza la barra superior (progreso, cronómetro, pistas, incidencias y etiquetas de modo). */
  function updateGlobalMetrics() {
    const isExam = state.mode === 'exam';
    const isExplore = state.mode === 'explore';
    const isTroubleshoot = state.mode === 'troubleshoot';
    const isPsuCalc = state.mode === 'psucalc';
    const isLearn = state.mode === 'learn';
    const isStandalone = isExplore || isTroubleshoot || isPsuCalc;

    if (PCSim.SCORM) PCSim.SCORM.setActiveMode(state.mode);

    let pct = 0;
    let progressLabel = '0%';
    if (isExplore && state.explore) {
      pct = Math.round((state.explore.visitedIds.size / PCSim.Explore.ITEMS.length) * 100);
      progressLabel = `${state.explore.visitedIds.size}/${PCSim.Explore.ITEMS.length}`;
    } else if (isTroubleshoot && state.troubleshoot && PCSim.Troubleshoot) {
      pct = Math.round((state.troubleshoot.solvedIds.size / PCSim.Troubleshoot.CASES.length) * 100);
      progressLabel = `${state.troubleshoot.solvedIds.size}/${PCSim.Troubleshoot.CASES.length}`;
    } else if (isPsuCalc) {
      pct = 100;
      progressLabel = 'Taller';
    } else {
      const total = getAllStepsCount();
      pct = Math.round((state.completedSteps.size / total) * 100);
      progressLabel = `${pct}%`;
    }

    document.getElementById('global-progress-fill').style.width = `${pct}%`;
    document.getElementById('global-progress-text').textContent = progressLabel;
    document.getElementById('mistakes-count').textContent = String(state.mistakes);

    const lvlBtn = document.getElementById('btn-change-level');
    lvlBtn.dataset.level = state.levelId;
    document.getElementById('current-level-label').textContent = getLevel().shortName;

    const eq = getEquipment();
    const eqLbl = document.getElementById('current-equipment-label');
    if (eqLbl) eqLbl.textContent = `${eq.icon} ${eq.shortName}`;
    const barTitle = document.getElementById('top-bar-title');
    if (barTitle) {
      barTitle.textContent = state.equipmentId === 'phone'
        ? 'Simulador Smartphone Moderno'
        : state.equipmentId === 'server'
        ? 'Simulador Servidor Rack 2U'
        : 'Simulador de Montaje PC';
    }
    const isPhone = state.equipmentId === 'phone';

    const shell = document.getElementById('app-shell');
    shell.classList.toggle('exam-mode', isExam);
    shell.classList.toggle('explore-mode', isExplore);
    shell.classList.toggle('troubleshoot-mode', isTroubleshoot);
    shell.classList.toggle('psucalc-mode', isPsuCalc);

    // Estado activo en los 5 botones del panel lateral
    const btnMap = {
      'btn-mode-learn': isLearn,
      'btn-mode-test': isExam,
      'btn-mode-explore': isExplore,
      'btn-mode-troubleshoot': isTroubleshoot,
      'btn-mode-psucalc': isPsuCalc
    };
    Object.entries(btnMap).forEach(([id, active]) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', active);
    });

    document.getElementById('exam-timer-chip').classList.toggle('hidden', !isExam);
    const hintsChip = document.getElementById('exam-hints-chip');
    if (hintsChip) {
      hintsChip.classList.toggle('hidden', !isExam);
      document.getElementById('exam-hints-count').textContent = String(state.hintsUsed);
    }

    const guideBtn = document.getElementById('btn-connectors-guide');
    if (guideBtn) {
      guideBtn.classList.toggle('hidden', !isLearn);
      guideBtn.textContent = isPhone ? '🔌 FPC y Puntas' : '⚡ Conectores y voltajes';
      guideBtn.title = isPhone
        ? 'Ver guía de puntas de precisión (P2, Y000, 3IP, #000) y conectores FPC'
        : 'Ver guía completa de conectores, voltajes y señales de información';
    }
    const benchBtn = document.getElementById('btn-benchmarks');
    if (benchBtn) benchBtn.classList.toggle('hidden', !isLearn || isPhone);
    const studyBtn = document.getElementById('btn-study-hub');
    if (studyBtn) studyBtn.classList.toggle('hidden', !isLearn || isPhone);
    const compatBtn = document.getElementById('btn-compat-challenge');
    if (compatBtn) compatBtn.classList.toggle('hidden', isExam || isTroubleshoot || isPsuCalc || isPhone);
    const airflowBtn = document.getElementById('btn-airflow');
    if (airflowBtn) {
      const showAirBtn = isLearn && (state.currentView === 'case_interior' || state.currentView === 'server_chassis' || state.currentView === 'phone_open');
      airflowBtn.classList.toggle('hidden', !showAirBtn);
      airflowBtn.classList.toggle('active', !!state.showAirflow);
      airflowBtn.setAttribute('aria-pressed', String(!!state.showAirflow));
      airflowBtn.textContent = isPhone ? '🌡 Mapa térmico' : '🌬 Flujo aire';
      airflowBtn.title = isPhone
        ? 'Mostrar u ocultar el mapa térmico de la cámara de vapor de cobre'
        : 'Mostrar u ocultar animación de flujo de aire frío/caliente en la torre';
    }
    // En Modo Examen el botón Pista SÍ está disponible (registrando penalización en el criterio correspondiente)
    const hintBtn = document.getElementById('btn-hint');
    hintBtn.classList.toggle('hidden', isStandalone);
    hintBtn.textContent = isExam ? '💡 Pista (−pts)' : '💡 Pista';
    hintBtn.title = isExam
      ? 'Solicitar pista (penaliza la nota del criterio de evaluación asociado)'
      : 'Mostrar pista del siguiente paso';
    document.getElementById('btn-skip-phase').classList.toggle('hidden', isExam || isStandalone);

    document.getElementById('tag-mode-learn').textContent = isLearn ? 'Activo' : 'Montar';
    document.getElementById('tag-mode-test').textContent = isExam ? 'En curso' : 'PDF Moodle';
    document.getElementById('tag-mode-explore').textContent = isExplore ? 'Activo' : `${PCSim.Explore.ITEMS.length} fichas`;
    const tsTag = document.getElementById('tag-mode-troubleshoot');
    if (tsTag && PCSim.Troubleshoot) {
      const prog = PCSim.Troubleshoot.getProgress();
      tsTag.textContent = isTroubleshoot ? 'Activo' : `${prog.solved}/${prog.total} casos`;
    }
    const psuTag = document.getElementById('tag-mode-psucalc');
    if (psuTag) psuTag.textContent = isPsuCalc ? 'Activo' : '80 Plus';

    document.getElementById('mat-tab-title').textContent = isExplore
      ? 'CATÁLOGO DE COMPONENTES'
      : isTroubleshoot
      ? 'CASOS DE AVERÍAS EN TALLER'
      : isPsuCalc
      ? 'PERFILES RÁPIDOS DE EQUIPOS'
      : isPhone
      ? 'BANDEJA MAGNÉTICA ESD'
      : 'ALFOMBRILLA ANTIESTÁTICA';
  }

  /* ============== RENDERIZADO DEL ACORDEÓN ESTILO CISCO ============== */
  function renderSidebar() {
    const container = document.getElementById('accordion-container');
    container.innerHTML = '';

    if (state.mode === 'explore') {
      const curFilter = (state.explore && state.explore.platformFilter) || 'all';
      const filterBar = document.createElement('div');
      filterBar.className = 'explore-platform-filter';
      const pcCnt = PCSim.Explore.getFilteredItems('pc').length;
      const srvCnt = PCSim.Explore.getFilteredItems('server').length;
      const phCnt = PCSim.Explore.getFilteredItems('phone').length;
      [
        { id: 'all', lbl: `Todas (${PCSim.Explore.ITEMS.length})` },
        { id: 'pc', lbl: `🖥️ PC (${pcCnt})` },
        { id: 'server', lbl: `🗄️ 2U (${srvCnt})` },
        { id: 'phone', lbl: `📱 Móvil (${phCnt})` }
      ].forEach((f) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `exp-plat-btn${curFilter === f.id ? ' active' : ''}`;
        b.textContent = f.lbl;
        b.addEventListener('click', () => {
          state.explore.platformFilter = f.id;
          const visible = PCSim.Explore.getFilteredItems(f.id);
          if (visible.length && !visible.some((x) => x.id === state.explore.selectedItemId)) {
            selectExploreItem(visible[0].id);
          } else {
            PCSim.Audio.rotate();
            renderAll();
          }
        });
        filterBar.appendChild(b);
      });
      container.appendChild(filterBar);

      const list = document.createElement('div');
      list.className = 'explore-sidebar-list';
      PCSim.Explore.getFilteredItems(curFilter).forEach((item) => {
        const isActive = state.explore.selectedItemId === item.id;
        const isVisited = state.explore.visitedIds.has(item.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `exp-nav-btn${isActive ? ' active' : ''}${isVisited ? ' visited' : ''}`;
        btn.innerHTML = `
          <span>${item.shortTitle}</span>
          <span class="exp-nav-cat">${isVisited ? '✓ ' : ''}${item.category}</span>
        `;
        btn.addEventListener('click', () => selectExploreItem(item.id));
        list.appendChild(btn);
      });
      container.appendChild(list);
      return;
    }

    if (state.mode === 'troubleshoot' && PCSim.Troubleshoot) {
      if (!state.troubleshoot) state.troubleshoot = PCSim.Troubleshoot.createInitialState();
      const list = document.createElement('div');
      list.className = 'explore-sidebar-list';
      PCSim.Troubleshoot.CASES.forEach((c) => {
        const isActive = state.troubleshoot.selectedCaseId === c.id;
        const isSolved = state.troubleshoot.solvedIds.has(c.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `exp-nav-btn${isActive ? ' active' : ''}${isSolved ? ' visited' : ''}`;
        btn.innerHTML = `
          <span>${c.code} · ${c.shortTitle}</span>
          <span class="exp-nav-cat">${isSolved ? '✓ ' : ''}${c.level}</span>
        `;
        btn.addEventListener('click', () => {
          PCSim.Troubleshoot.selectCase(state, c.id);
          PCSim.Audio.rotate();
          renderAll();
        });
        list.appendChild(btn);
      });
      container.appendChild(list);
      return;
    }

    if (state.mode === 'psucalc' && PCSim.PsuCalc) {
      if (!state.psucalc) state.psucalc = PCSim.PsuCalc.createInitialState();
      const list = document.createElement('div');
      list.className = 'explore-sidebar-list';
      PCSim.PsuCalc.PRESETS.forEach((p) => {
        const isActive = state.psucalc.activePresetId === p.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `exp-nav-btn${isActive ? ' active' : ''}`;
        btn.innerHTML = `
          <span>${p.shortTitle}</span>
          <span class="exp-nav-cat">Preset</span>
        `;
        btn.addEventListener('click', () => {
          PCSim.PsuCalc.applyPreset(state, p.id);
          PCSim.Audio.rotate();
          renderAll();
        });
        list.appendChild(btn);
      });
      const note = document.createElement('div');
      note.className = 'psu-sidebar-note';
      note.innerHTML = '<strong>Fórmulas rápidas</strong><span>P<sub>AC</sub> = P<sub>DC</sub> / η (80 Plus)</span><span>S (VA) = P<sub>AC</sub> / cos φ</span><span>I<sub>+12V</sub> = P<sub>+12V</sub> / 12 V</span>';
      list.appendChild(note);
      container.appendChild(list);
      return;
    }

    getActivePhases().forEach((phase, idx) => {
      const active = idx === state.currentPhaseIndex;
      const completed = isPhaseComplete(phase);
      const doneInPhase = phase.steps.filter((s) => state.completedSteps.has(s.id)).length;
      const isLockedExamPhase = state.mode === 'exam' && idx > state.maxReachedPhaseIndex;

      const item = document.createElement('div');
      item.className = `acc-item${active ? ' active' : ''}${completed ? ' completed' : ''}${isLockedExamPhase ? ' locked-phase' : ''}`;

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'acc-trigger';
      trigger.innerHTML = `
        <span>${phase.title}</span>
        <span class="acc-badge">${completed ? '✓' : isLockedExamPhase ? '🔒' : `${doneInPhase}/${phase.steps.length}`}</span>
      `;
      trigger.addEventListener('click', () => {
        if (isLockedExamPhase) {
          showToast('info', 'En Modo Examen debes completar las fases en orden secuencial.');
          return;
        }
        switchPhase(idx);
      });
      item.appendChild(trigger);

      if (active) {
        const body = document.createElement('div');
        body.className = 'acc-body';

        const scroll = document.createElement('div');
        scroll.className = 'acc-scroll';

        const showInst = state.mode !== 'exam' && state.showInstructions;

        if (!showInst) {
          const p = document.createElement('p');
          p.textContent = state.mode === 'exam'
            ? `Evaluación de ${phase.title.toLowerCase()} · Normativa Andalucía (${PCSim.Curriculum.get(state.levelId).moduleShort}).`
            : phase.summary;
          scroll.appendChild(p);

          const ul = document.createElement('ul');
          ul.className = 'acc-checklist';
          phase.steps.forEach((step) => {
            const li = document.createElement('li');
            const isDone = state.completedSteps.has(step.id);
            const isCurr = state.selectedPartId === step.id;
            li.className = isDone ? 'done' : isCurr ? 'current' : '';
            li.innerHTML = `<span class="step-icon">${isDone ? '✓' : isCurr ? '▶' : '○'}</span><span>${step.label}</span>`;
            ul.appendChild(li);
          });
          scroll.appendChild(ul);
        } else {
          const titleP = document.createElement('p');
          titleP.innerHTML = `<strong>Instrucciones paso a paso:</strong>`;
          scroll.appendChild(titleP);

          const ol = document.createElement('ol');
          ol.style.paddingLeft = '18px';
          ol.style.margin = '0';
          ol.style.display = 'flex';
          ol.style.flexDirection = 'column';
          ol.style.gap = '6px';
          phase.instructions.forEach((line) => {
            const li = document.createElement('li');
            li.textContent = line;
            ol.appendChild(li);
          });
          scroll.appendChild(ol);
        }

        body.appendChild(scroll);

        if (state.mode !== 'exam') {
          const toggleLbl = document.createElement('label');
          toggleLbl.className = 'acc-footer-toggle';
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = state.showInstructions;
          chk.addEventListener('change', () => {
            state.showInstructions = chk.checked;
            renderSidebar();
          });
          toggleLbl.appendChild(chk);
          toggleLbl.appendChild(document.createTextNode('Mostrar instrucciones'));
          body.appendChild(toggleLbl);
        }
        item.appendChild(body);
      }

      container.appendChild(item);
    });
  }

  /* ============== RENDERIZADO DE LA ALFOMBRILLA ANTIESTÁTICA ============== */
  function renderMat() {
    const tray = document.getElementById('mat-tray');
    tray.innerHTML = '';

    if (state.mode === 'explore') {
      const curFilter = (state.explore && state.explore.platformFilter) || 'all';
      PCSim.Explore.getFilteredItems(curFilter).forEach((item) => {
        const selected = state.explore.selectedItemId === item.id;
        const visited = state.explore.visitedIds.has(item.id);
        const card = document.createElement('div');
        card.className = `part-card${selected ? ' selected' : ''}`;
        card.style.cursor = 'pointer';
        card.title = `Explorar ${item.title}`;

        const thumbHtml = item.thumb
          ? `<img src="${item.thumb}" alt="${item.shortTitle}" />`
          : item.svgThumb || '';
        const badgeHtml = visited
          ? `<span class="part-card-badge" style="background:#16a34a;color:#fff">✓</span>`
          : '';

        card.innerHTML = `
          ${badgeHtml}
          <div class="part-card-thumb">${thumbHtml}</div>
          <div class="part-card-label">${item.shortTitle}</div>
        `;
        card.addEventListener('click', () => selectExploreItem(item.id));
        tray.appendChild(card);
      });
      updateStageHintBar();
      return;
    }

    if (state.mode === 'troubleshoot' && PCSim.Troubleshoot) {
      if (!state.troubleshoot) state.troubleshoot = PCSim.Troubleshoot.createInitialState();
      PCSim.Troubleshoot.CASES.forEach((c) => {
        const selected = state.troubleshoot.selectedCaseId === c.id;
        const solved = state.troubleshoot.solvedIds.has(c.id);
        const card = document.createElement('div');
        card.className = `part-card${selected ? ' selected' : ''}`;
        card.style.cursor = 'pointer';
        card.title = `${c.code}: ${c.title}`;
        card.innerHTML = `
          ${solved ? '<span class="part-card-badge" style="background:#16a34a;color:#fff">✓</span>' : ''}
          <div class="part-card-thumb" style="font-size:20px;font-weight:800;color:#7dd3fc">${c.code}</div>
          <div class="part-card-label">${c.shortTitle}</div>
        `;
        card.addEventListener('click', () => {
          PCSim.Troubleshoot.selectCase(state, c.id);
          PCSim.Audio.rotate();
          renderAll();
        });
        tray.appendChild(card);
      });
      updateStageHintBar();
      return;
    }

    if (state.mode === 'psucalc' && PCSim.PsuCalc) {
      if (!state.psucalc) state.psucalc = PCSim.PsuCalc.createInitialState();
      const presetImg = {
        office_fpb: 'assets/parts/psu.png',
        gaming_smr: 'assets/parts/gpu.png',
        server_asir: 'assets/parts/ups_sai.png'
      };
      PCSim.PsuCalc.PRESETS.forEach((p) => {
        const selected = state.psucalc.activePresetId === p.id;
        const card = document.createElement('div');
        card.className = `part-card${selected ? ' selected' : ''}`;
        card.style.cursor = 'pointer';
        card.title = p.desc;
        card.innerHTML = `
          <div class="part-card-thumb"><img src="${presetImg[p.id] || 'assets/parts/psu.png'}" alt="${p.shortTitle}" /></div>
          <div class="part-card-label">${p.shortTitle}</div>
        `;
        card.addEventListener('click', () => {
          PCSim.PsuCalc.applyPreset(state, p.id);
          PCSim.Audio.rotate();
          renderAll();
        });
        tray.appendChild(card);
      });
      updateStageHintBar();
      return;
    }

    const phase = getCurrentPhase();

    phase.steps.forEach((step) => {
      const installed = state.completedSteps.has(step.id);
      const unlocked = !installed && isStepUnlocked(step);
      const selected = state.selectedPartId === step.id;

      const card = document.createElement('div');
      card.className = `part-card${installed ? ' installed' : ''}${!installed && !unlocked ? ' locked' : ''}${selected ? ' selected' : ''}`;
      card.draggable = unlocked && !phase.isUefiPhase && !phase.isOsPhase;
      card.dataset.partId = step.id;

      if (!installed && !unlocked) {
        const missingNames = step.requires
          .filter((r) => !state.completedSteps.has(r))
          .map((r) => findStepById(r)?.shortLabel || r);
        card.title = `Completa primero: ${missingNames.join(', ')}`;
      } else if (installed) {
        card.title = `${step.label} (Completado)`;
      } else if (phase.isUefiPhase) {
        card.title = `Abrir ${step.label} en UEFI`;
      } else if (phase.isOsPhase) {
        card.title = `Ir a ${step.label} en SO-Linux`;
      } else {
        card.title = `Arrastra o haz clic en ${step.label}`;
      }

      const thumbHtml = step.img
        ? `<img src="${step.img}" alt="${step.shortLabel}" />`
        : step.svgIcon || '';

      const badgeHtml = installed
        ? `<span class="part-card-badge">✓</span>`
        : !unlocked
        ? `<span class="part-card-badge">🔒</span>`
        : '';

      const detail = PCSim.LEARN_DETAILS && PCSim.LEARN_DETAILS[step.id];
      const badge3dHtml = state.mode === 'learn' && detail && detail.viewer3d
        ? `<span class="part-card-3d-pill" title="Disponible vista 3D 360°">3D</span>`
        : '';

      card.innerHTML = `
        ${badge3dHtml}
        ${badgeHtml}
        <div class="part-card-thumb">${thumbHtml}</div>
        <div class="part-card-label">${step.shortLabel}</div>
      `;

      if (phase.isUefiPhase) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          if (step.uefiTab) {
            state.uefi.activeTab = step.uefiTab;
            PCSim.Audio.rotate();
            renderAll();
          } else if (step.uefiAction === 'save') {
            handleUefiSaveAndExit();
          }
        });
      } else if (phase.isOsPhase) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          if (state.os && !state.os.installing && step.osStep) {
            if (step.osStep === 'terminal' && !state.os.installDone) {
              showToast('info', 'Instala primero SO-Linux en el paso 6 para arrancar GRUB y abrir la terminal.');
              return;
            }
            state.os.activeStep = (step.osStep === 'terminal' && !state.os.grubBooted) ? 'grub' : step.osStep;
            PCSim.Audio.rotate();
            renderAll();
          }
        });
      } else if (step.calibrationStep && unlocked) {
        card.draggable = false;
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          state.currentView = 'calibration_suite';
          PCSim.Audio.rotate();
          renderAll();
        });
      } else if (unlocked) {
        card.addEventListener('click', () => selectPart(step.id));
        card.addEventListener('dragstart', (e) => {
          selectPart(step.id, true);
          e.dataTransfer.setData('text/plain', step.id);
          e.dataTransfer.effectAllowed = 'move';
        });
      } else if (installed && state.mode === 'learn') {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          state.inspectedPartId = step.id;
          renderLearnPartCard();
        });
      } else if (!installed) {
        card.addEventListener('click', () => {
          if (state.mode === 'learn') {
            state.inspectedPartId = step.id;
            renderLearnPartCard();
          }
          const reqName = step.requires
            .filter((r) => !state.completedSteps.has(r))
            .map((r) => findStepById(r)?.label || r)
            .join(', ');
          showToast('info', `Antes de usar "${step.shortLabel}" debes completar: ${reqName}.`);
        });
      }

      tray.appendChild(card);
    });

    updateStageHintBar();
  }

  function updateStageHintBar() {
    const hintEl = document.getElementById('stage-step-hint');
    const matText = document.getElementById('mat-status-text');

    if (state.mode === 'explore') {
      const item = PCSim.Explore.ITEMS.find((i) => i.id === state.explore.selectedItemId);
      hintEl.textContent = `Explorando: ${item ? item.title : 'Componentes'} (${state.explore.visitedIds.size}/${PCSim.Explore.ITEMS.length} revisados)`;
      matText.textContent = 'Haz clic en cualquier componente para estudiar sus partes y hacer su mini-test';
      return;
    }

    if (state.mode === 'troubleshoot' && PCSim.Troubleshoot) {
      const c = PCSim.Troubleshoot.CASES.find((x) => x.id === state.troubleshoot?.selectedCaseId);
      const solved = state.troubleshoot ? state.troubleshoot.solvedIds.size : 0;
      hintEl.textContent = `Taller de Averías: ${c ? c.code + ' · ' + c.shortTitle : ''} (${solved}/${PCSim.Troubleshoot.CASES.length} resueltas)`;
      matText.textContent = 'Enciende el PC, escucha los pitidos POST, revisa los 4 LEDs EZ-Debug e inspecciona cada zona';
      return;
    }

    if (state.mode === 'psucalc') {
      hintEl.textContent = 'Calculadora eléctrica: ajusta componentes, certificación 80 Plus y factor de potencia del SAI';
      matText.textContent = 'Carga un perfil rápido (Oficina FPB / Gaming SMR / Servidor ASIR) o personaliza los componentes arriba';
      return;
    }

    const phase = getCurrentPhase();
    const totalPhases = getActivePhases().length;

    if (phase.isUefiPhase) {
      const doneCount = ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization']
        .filter((id) => state.completedSteps.has(id)).length;
      hintEl.textContent = doneCount === 4
        ? 'UEFI lista · Pulsa F10 para guardar y arrancar el instalador SO-Linux'
        : `Fase ${phase.number}/${totalPhases} · Configura los 4 apartados ${state.equipmentId === 'server' ? 'UEFI / RAID / BMC' : 'UEFI'} (${doneCount}/4)`;
      matText.textContent = 'Accesos rápidos a las pestañas UEFI (o pulsa F10 al terminar)';
      return;
    }

    if (phase.isOsPhase) {
      const doneCount = ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account']
        .filter((id) => state.completedSteps.has(id)).length;
      if (state.completedSteps.has('os_verify')) {
        hintEl.textContent = 'Verificación en terminal completa · Pulsa "Finalizar y ver informe"';
      } else if (state.os && state.os.installDone) {
        hintEl.textContent = state.os.grubBooted
          ? 'SO-Linux arrancado · Ejecuta los comandos de verificación en la terminal'
          : 'SO-Linux instalado · Reinicia al gestor GRUB UEFI para verificar el sistema';
      } else if (doneCount === 5) {
        hintEl.textContent = 'Asistente completo (5/5) · Pulsa "Instalar SO-Linux ahora"';
      } else {
        hintEl.textContent = `Fase ${phase.number}/${totalPhases} · Completa el asistente SO-Linux (${doneCount}/5)`;
      }
      matText.textContent = state.equipmentId === 'server'
        ? 'Accesos rápidos a cada paso de SO-Linux Server 24.04 LTS'
        : 'Accesos rápidos a cada paso del instalador SO-Linux 24.04 LTS';
      return;
    }

    if (isPhaseComplete(phase)) {
      if (phase.id === 'external') {
        hintEl.textContent = state.psuSwitchOn
          ? 'Fuente en I · Pulsa "Encender PC" para entrar en UEFI'
          : 'Activa el interruptor PSU (0 → I) y enciende el PC';
      } else if (phase.id === 'srv_cpd') {
        hintEl.textContent = 'Acometida CPD lista · Pulsa "Encender Servidor 2U" para entrar en UEFI / RAID / BMC';
      } else {
        hintEl.textContent = '¡Fase completada! Avanzando a la siguiente fase...';
      }
      matText.textContent = 'Todos los componentes de esta fase han sido instalados';
      return;
    }

    if (state.selectedPartId) {
      const step = phase.steps.find((s) => s.id === state.selectedPartId);
      if (step) {
        if (step.directAction) {
          hintEl.textContent = `Pulsa directamente el botón «⏻ Apagar» en la parte inferior de la pantalla`;
          matText.textContent = `Acción directa sobre la pantalla del Smartphone Moderno`;
        } else if (step.dragPhoneToHeat) {
          hintEl.textContent = `Arrastra o haz clic para mover el teléfono a la Cama Caliente 80 °C (derecha)`;
          matText.textContent = `Coloca el teléfono en la Cama Caliente 80 °C para ablandar el adhesivo`;
        } else if (step.actionType === 'extract') {
          hintEl.textContent = `Arrastra «${step.extractLabel || step.shortLabel}» hacia la Bandeja ESD de la derecha`;
          matText.textContent = `Desmontaje: mueve la pieza desde el chasis hasta la Bandeja ESD lateral`;
        } else {
          hintEl.textContent = `Seleccionado: ${step.label} — Haz clic en su destino`;
          matText.textContent = `Pieza activa: ${step.label} (o arrastra directamente al escenario)`;
        }
        return;
      }
    }

    if (state.equipmentId === 'phone') {
      const nextUnlock = phase.steps.find((s) => !state.completedSteps.has(s.id) && isStepUnlocked(s));
      if (nextUnlock && nextUnlock.directAction) {
        hintEl.textContent = `Fase ${phase.number}/${totalPhases} · Pulsa el botón «⏻ Apagar» en la parte inferior de la pantalla`;
        matText.textContent = `Paso inicial ESD: apaga el teléfono directamente desde su pantalla`;
        return;
      }
      if (nextUnlock && nextUnlock.dragPhoneToHeat) {
        hintEl.textContent = `Fase ${phase.number}/${totalPhases} · Arrastra el teléfono a la Cama Caliente 80 °C (derecha)`;
        matText.textContent = `Puedes arrastrar el teléfono directamente desde el centro hacia la Cama Caliente`;
        return;
      }
      if (nextUnlock && nextUnlock.actionType === 'extract') {
        hintEl.textContent = `Fase ${phase.number}/${totalPhases} · Mueve «${nextUnlock.extractLabel || nextUnlock.shortLabel}» a la Bandeja ESD (derecha)`;
        matText.textContent = `Desmontaje directo: agarra la pieza en el chasis y suéltala en la Bandeja ESD`;
        return;
      }
    }

    hintEl.textContent = `Fase ${phase.number}/${totalPhases} · Elige un componente de la alfombrilla`;
    matText.textContent = 'Arrastra un componente al equipo o haz clic para seleccionarlo';
  }

  function findStepById(id) {
    for (const p of getActivePhases()) {
      const found = p.steps.find((s) => s.id === id);
      if (found) return found;
    }
    return null;
  }

  /** Devuelve la clase CSS cromática para cada píldora de voltaje. */
  function getVoltageChipClass(voltStr) {
    const s = String(voltStr || '').toUpperCase();
    if (s.includes('230') || s.includes('AC')) return 'v-ac';
    if (s.includes('VSB')) return 'v-vsb';
    if (s.includes('12')) return 'v-12';
    if (s.includes('3,3') || s.includes('3.3')) return 'v-33';
    if (s.includes('5')) return 'v-5';
    return 'v-gnd';
  }

  /** Genera las píldoras HTML de voltajes (o etiqueta de solo señal si no lleva potencia). */
  function renderVoltageChipsHtml(elec) {
    if (!elec || !elec.voltages || elec.voltages.length === 0) {
      return '<span class="volt-chip v-signal">⇄ Solo señal (sin potencia)</span>';
    }
    return elec.voltages
      .map((v) => `<span class="volt-chip ${getVoltageChipClass(v)}">${v}</span>`)
      .join('');
  }

  /** Genera la etiqueta de clasificación del cable (Alimentación / Información / Mixto). */
  function getRoleBadgeText(elec) {
    if (!elec) return '';
    const icon = elec.role === 'power' ? '⚡' : elec.role === 'data' ? '⇄' : '⚡⇄';
    return `${icon} ${elec.roleLabel}`;
  }

  /**
   * Muestra u oculta la tarjeta didáctica flotante (`#learn-part-card`) en Modo Aprender
   * con explicación técnica, ficha eléctrica/señal para cables, ejemplos modernos y botón 3D.
   */
  function renderLearnPartCard() {
    const card = document.getElementById('learn-part-card');
    if (!card) return;
    if (state.mode !== 'learn' || state.currentView === 'uefi_setup' || state.currentView === 'os_install' || state.currentView === 'calibration_suite' || !state.inspectedPartId) {
      card.classList.add('hidden');
      return;
    }
    const step = findStepById(state.inspectedPartId);
    const detail = PCSim.LEARN_DETAILS && PCSim.LEARN_DETAILS[state.inspectedPartId];
    if (!step || !detail) {
      card.classList.add('hidden');
      return;
    }

    document.getElementById('lpc-category').textContent = detail.category;
    document.getElementById('lpc-title').textContent = step.label;
    document.getElementById('lpc-desc').textContent = detail.description;

    const elecBox = document.getElementById('lpc-electrical');
    const connSpec = PCSim.CableConnectors && PCSim.CableConnectors.get(step.id);
    const phoneFpc = step.connectorId && PCSim.PHONE_CONNECTORS && PCSim.PHONE_CONNECTORS.get(step.connectorId);
    const guideBtnLpc = document.getElementById('btn-lpc-open-guide');
    if (elecBox && connSpec && connSpec.electrical) {
      const elec = connSpec.electrical;
      const roleEl = document.getElementById('lpc-elec-role');
      roleEl.className = `elec-role-badge role-${elec.role}`;
      roleEl.textContent = getRoleBadgeText(elec);
      document.getElementById('lpc-elec-pins').textContent = elec.pins;
      document.getElementById('lpc-elec-voltages').innerHTML = renderVoltageChipsHtml(elec);
      document.getElementById('lpc-elec-data').textContent = elec.dataSignals;
      if (guideBtnLpc) guideBtnLpc.textContent = '⚡ Ver tabla de todos los conectores y voltajes';
      elecBox.classList.remove('hidden');
    } else if (elecBox && phoneFpc) {
      const roleEl = document.getElementById('lpc-elec-role');
      roleEl.className = 'elec-role-badge role-mixed';
      roleEl.textContent = `🔌 ${phoneFpc.role}`;
      document.getElementById('lpc-elec-pins').textContent = `${phoneFpc.pins * 2} contactos FPC`;
      document.getElementById('lpc-elec-voltages').innerHTML = `<span class="volt-chip v-5">${phoneFpc.voltage}</span>`;
      document.getElementById('lpc-elec-data').textContent = phoneFpc.keyFeature;
      if (guideBtnLpc) guideBtnLpc.textContent = '🔌 Ver guía de puntas y conectores FPC';
      elecBox.classList.remove('hidden');
    } else if (elecBox) {
      elecBox.classList.add('hidden');
    }

    const exList = document.getElementById('lpc-examples-list');
    exList.innerHTML = (detail.examples || [])
      .map((ex) => `<span class="lpc-ex-chip">${ex}</span>`)
      .join('');

    const row3d = document.getElementById('lpc-3d-row');
    const has3d = !!(detail.viewer3d && PCSim.Viewer3D && PCSim.Viewer3D.hasModel(detail.viewer3d));
    row3d.classList.toggle('hidden', !has3d);
    if (has3d) {
      document.getElementById('btn-open-3d').dataset.modelId = detail.viewer3d;
    }

    card.classList.remove('hidden');
  }

  /**
   * Abre la guía completa de conectores, voltajes y señales de información (solo Modo Aprender).
   */
  function openConnectorsGuideModal(initialFilter = 'all') {
    const titleEl = document.getElementById('cguide-title');
    const railsBox = document.querySelector('#connectors-guide-modal .cguide-rails-box');
    const toolbar = document.querySelector('#connectors-guide-modal .cguide-toolbar');
    const grid = document.getElementById('cguide-grid');
    const phoneBody = document.getElementById('cguide-phone-body');

    if (state.equipmentId === 'phone' && PCSim.PHONE_CONNECTORS && phoneBody) {
      if (titleEl) titleEl.textContent = 'Guía de Puntas de Precisión y Conectores FPC (Smartphone Moderno)';
      if (railsBox) railsBox.classList.add('hidden');
      if (toolbar) toolbar.classList.add('hidden');
      if (grid) grid.classList.add('hidden');
      phoneBody.innerHTML = PCSim.PHONE_CONNECTORS.renderGuideHtml();
      phoneBody.classList.remove('hidden');
      document.getElementById('connectors-guide-modal').classList.add('active');
      return;
    }

    if (titleEl) titleEl.textContent = 'Guía de Conectores, Voltajes e Información';
    if (railsBox) railsBox.classList.remove('hidden');
    if (toolbar) toolbar.classList.remove('hidden');
    if (grid) grid.classList.remove('hidden');
    if (phoneBody) { phoneBody.classList.add('hidden'); phoneBody.innerHTML = ''; }

    if (!PCSim.CableConnectors) return;

    // 1. Renderizar resumen de raíles ATX
    const railsGrid = document.getElementById('cguide-rails-grid');
    if (railsGrid) {
      railsGrid.innerHTML = (PCSim.CableConnectors.POWER_RAILS || [])
        .map((r) => `
          <div class="cguide-rail-item">
            <span class="volt-chip ${getVoltageChipClass(r.rail)}">${r.rail}</span>
            <p>${r.use}</p>
          </div>
        `)
        .join('');
    }

    // 2. Actualizar contadores en botones de filtro
    const all = PCSim.CableConnectors.listAll();
    const counts = {
      all: all.length,
      power: all.filter((c) => c.electrical && c.electrical.role === 'power').length,
      data: all.filter((c) => c.electrical && c.electrical.role === 'data').length,
      mixed: all.filter((c) => c.electrical && c.electrical.role === 'mixed').length
    };
    document.querySelectorAll('#cguide-filters .cguide-filter-btn').forEach((btn) => {
      const f = btn.dataset.filter;
      btn.classList.toggle('active', f === initialFilter);
      if (f === 'all') btn.textContent = `Todos (${counts.all})`;
      else if (f === 'power') btn.textContent = `⚡ Alimentación (${counts.power})`;
      else if (f === 'data') btn.textContent = `⇄ Solo información (${counts.data})`;
      else if (f === 'mixed') btn.textContent = `⚡⇄ Mixtos: energía + información (${counts.mixed})`;
    });

    renderConnectorsGuideGrid(initialFilter);
    document.getElementById('connectors-guide-modal').classList.add('active');
  }

  function renderConnectorsGuideGrid(filter = 'all') {
    const grid = document.getElementById('cguide-grid');
    if (!grid || !PCSim.CableConnectors) return;

    const items = PCSim.CableConnectors.listAll().filter((c) => {
      if (filter === 'all') return true;
      return c.electrical && c.electrical.role === filter;
    });

    grid.innerHTML = items
      .map((c) => {
        const elec = c.electrical || {};
        return `
          <article class="cguide-item role-${elec.role || 'data'}">
            <div class="cguide-item-head">
              <div>
                <span class="elec-role-badge role-${elec.role || 'data'}">${getRoleBadgeText(elec)}</span>
                <h3>${c.title}</h3>
                <div class="cguide-item-loc">${elec.location || ''} · <code>${elec.pins || ''}</code></div>
              </div>
            </div>

            <div class="cguide-thumbs">
              <div class="cguide-thumb-box">
                <span>Conector equipo</span>
                <div class="cguide-thumb-svg">${c.renderSocket()}</div>
              </div>
              <div class="cguide-thumb-box">
                <span>Cabezal cable</span>
                <div class="cguide-thumb-svg">${c.renderPlug()}</div>
              </div>
            </div>

            <div class="cguide-specs">
              <div class="cguide-spec-block">
                <span class="cguide-spec-label">Voltajes que maneja</span>
                <div class="elec-volt-list">${renderVoltageChipsHtml(elec)}</div>
                <span>${elec.voltageNote || ''}</span>
              </div>
              <div class="cguide-spec-block">
                <span class="cguide-spec-label">Información / Señales</span>
                <span>${elec.dataSignals || ''}</span>
              </div>
            </div>

            <p class="cguide-item-summary">${elec.summary || ''}</p>
          </article>
        `;
      })
      .join('');
  }

  function selectPart(partId, fromDrag = false) {
    closeAlignWidget();
    closeCableAlignModal();
    const deselecting = state.selectedPartId === partId && !fromDrag;
    state.selectedPartId = deselecting ? null : partId;
    if (state.mode === 'learn') {
      state.inspectedPartId = deselecting ? null : partId;
    }
    renderAll();
  }

  /* ============== INTERACCIÓN CON EL ESCENARIO ============== */
  /**
   * Núcleo de validación del simulador al hacer clic o soltar un componente sobre un destino.
   * Orden de comprobaciones:
   *  1) Trampa didáctica HDMI placa vs GPU (Fase 7).
   *  2) Validación de ranura RAM y Dual Channel A2/B2 (Fase 2).
   *  3) Coincidencia del destino con el componente seleccionado.
   *  4) Orden obligatorio Chapa I/O antes de Placa Base (Fase 3 en SMR/ASIR).
   *  5) Orden de seguridad eléctrica: cable AC al final (Fase 7 en ASIR).
   *  6) Desvío a modal zoom `F_PANEL` (Fase 6 en SMR/ASIR).
   *  7) Desvío a modal de inspección y orientación de cabezal/conector para cables (`PCSim.CableConnectors`).
   *  8) Desvío a ruleta de rotación si el paso define `step.align`.
   */
  function handleTargetInteract(partId, info) {
    const phase = getCurrentPhase();
    const step = phase.steps.find((s) => s.id === partId);
    if (!step || state.completedSteps.has(step.id)) return;
    if (!isStepUnlocked(step)) return;

    const level = getLevel();

    // 1. Validación trampa HDMI de placa base en Fase 7
    if (info.isTrap && step.id === 'ext_display') {
      if (level.requireGpuVideo) {
        recordMistake('¡Error típico de montaje! Este equipo tiene tarjeta gráfica dedicada (GPU). Conecta el cable DisplayPort a las salidas inferiores de la GPU, no al HDMI integrado de la placa base.', 'ext_display');
        return;
      } else {
        showToast('info', 'Consejo: al tener tarjeta gráfica dedicada, el monitor debe conectarse a la GPU (ranuras inferiores), no a la placa base. ¡Inténtalo abajo!', 5200);
        return;
      }
    }

    // 2. Validación de ranura RAM (PC ATX Dual Channel / Servidor Rack 2U NUMA equilibrado)
    if (step.ramSlotStep) {
      if (!info.ramSlot) {
        recordMistake(`La ${step.shortLabel} debe insertarse en una de las ranuras DIMM DDR5 verticales.`, step.id);
        return;
      }
      const chosenSlot = getActiveRamSlots().find((s) => s.id === info.ramSlot);
      if (level.requireDualChannel && !chosenSlot.dualRecommended) {
        const msgRam = state.equipmentId === 'server'
          ? `En nivel ${level.shortName} debes equilibrar la memoria ECC entre ambos sockets: instala los 2 módulos en las ranuras azules A1 (CPU1) y C1 (CPU2) (has intentado ${chosenSlot.id}).`
          : `En nivel ${level.shortName} es obligatorio activar Dual Channel: instala los 2 módulos en las ranuras grises A2 y B2 (has intentado ${chosenSlot.id}).`;
        recordMistake(msgRam, step.id);
        return;
      }
      // Si requiere orientación, abrir ruleta
      if (step.align) {
        openAlignWidget(step, { ramSlot: chosenSlot.id });
      } else {
        completeStep(step, { ramSlot: chosenSlot.id });
      }
      return;
    }

    // 3. Validar que haya hecho clic en el destino correcto del componente
    if (info.targetStepId !== step.id) {
      recordMistake(`Ubicación incorrecta para "${step.shortLabel}". Revisa los conectores o consulta "Mostrar instrucciones".`, step.id);
      return;
    }

    // 4. Validación especial Fase 3: Chapa I/O Shield antes de instalar la placa base
    if (step.id === 'mobo_install' && !state.completedSteps.has('io_shield')) {
      if (level.requireIoShieldFirst) {
        recordMistake('¡Clásico fallo de taller! Debes encajar primero la Chapa Trasera (I/O Shield) en el chasis antes de colocar la placa base, o no podrás ponerla después.', 'io_shield');
        return;
      } else {
        showToast('info', 'Recomendación: coloca primero la Chapa I/O trasera antes de la placa base.', 4200);
      }
    }

    // 5. Validación especial Fase externa (ASIR): Cables de corriente AC al final
    if (step.id === 'ext_power' && level.requirePowerOrder) {
      const othersDone = ['ext_display', 'ext_usb', 'ext_ethernet'].every((id) => state.completedSteps.has(id));
      if (!othersDone) {
        recordMistake('Norma de seguridad eléctrica (ASIR): conecta primero todos los periféricos externos (Monitor, USB y Ethernet) y deja el cable de alimentación AC para el último paso.', 'ext_power');
        return;
      }
    }
    if ((step.id === 'srv_ext_ac_a' || step.id === 'srv_ext_ac_b') && level.requirePowerOrder) {
      const othersDone = ['srv_ext_bmc', 'srv_ext_lan'].every((id) => state.completedSteps.has(id));
      if (!othersDone) {
        recordMistake('Norma de seguridad eléctrica CPD (ASIR): conecta primero la gestión BMC/IPMI y los enlaces LAN antes de enchufar las acometidas AC (PDU A y PDU B).', step.id);
        return;
      }
    }

    // 5b. Reglas de seguridad específicas del Smartphone Moderno (orden ESD batería y sello IP68)
    if (step.safetyRequires && step.safetyRequires.some((reqId) => !state.completedSteps.has(reqId))) {
      if (level.strictBatterySafety) {
        recordMistake(step.safetyError || 'Protocolo ESD obligatorio: desconecta primero la batería y reconéctala siempre en último lugar.', step.id);
        return;
      } else {
        showToast('info', 'Consejo ESD: en un taller real desconecta primero la batería y reconéctala siempre al final.', 4200);
      }
    }
    if (step.sealRequires && step.sealRequires.some((reqId) => !state.completedSteps.has(reqId))) {
      if (level.strictAdhesiveSeal) {
        recordMistake(step.sealError || 'Coloca primero el nuevo marco adhesivo IP68 antes de acoplar y cerrar la pantalla.', step.id);
        return;
      } else {
        showToast('info', 'Consejo IP68: sustituye siempre la junta perimetral adhesiva antes de cerrar la pantalla.', 4200);
      }
    }

    // 6. Caso especial Fase 6: Modal zoom F_PANEL en SMR y ASIR
    if (step.fpanelStep && level.fpanelMode !== 'block') {
      openFPanelModal(step);
      return;
    }

    // 7. Paso intermedio de cables (PC ATX o conectores FPC de Smartphone)
    if ((PCSim.CableConnectors && PCSim.CableConnectors.has(step.id)) || (step.connectorId && PCSim.PHONE_CONNECTORS && PCSim.PHONE_CONNECTORS.get(step.connectorId))) {
      openCableAlignModal(step, info);
      return;
    }

    // 8. Si requiere ruleta de alineación/rotación estilo Cisco
    if (step.align) {
      openAlignWidget(step, info);
      return;
    }

    completeStep(step, info);
  }

  /* ============== RULETA DE ROTACIÓN ESTILO CISCO ============== */
  function openAlignWidget(step, extra) {
    const examAngle = state.mode === 'exam' && state.exam.overrides && state.exam.overrides.angleOffsets
      ? state.exam.overrides.angleOffsets[step.id]
      : undefined;
    state.pendingAlign = {
      step,
      extra,
      angle: typeof examAngle === 'number' ? examAngle : step.align.initialAngle
    };

    const widget = document.getElementById('align-widget');
    document.getElementById('align-part-name').textContent = step.label;
    document.getElementById('align-preview-img').src = step.img;
    document.getElementById('align-target-marker').textContent = step.align.markerText;
    document.getElementById('align-caption').textContent = step.align.caption;

    widget.classList.remove('hidden');
    updateAlignVisual();
  }

  function closeAlignWidget() {
    state.pendingAlign = null;
    document.getElementById('align-widget').classList.add('hidden');
  }

  function rotateAlign(deltaDir) {
    if (!state.pendingAlign) return;
    const stepDeg = state.pendingAlign.step.align.stepDeg || 90;
    state.pendingAlign.angle = (state.pendingAlign.angle + deltaDir * stepDeg + 360) % 360;
    PCSim.Audio.rotate();
    updateAlignVisual();
  }

  function updateAlignVisual() {
    if (!state.pendingAlign) return;
    const { step, angle } = state.pendingAlign;
    const isCorrect = angle === step.align.correctAngle;
    const showCue = state.mode !== 'exam' && getLevel().showAlignCue;

    const wrap = document.getElementById('align-preview-wrap');
    const ring = document.getElementById('align-ref-ring');
    const angleLbl = document.getElementById('align-angle-label');
    const pill = document.getElementById('align-status-pill');

    wrap.style.transform = `rotate(${angle}deg)`;
    angleLbl.textContent = `Rotación: ${angle}°`;

    if (showCue && isCorrect) {
      ring.classList.add('aligned-ok');
      pill.textContent = '✓ Alineado';
      pill.className = 'align-status-pill ok';
    } else {
      ring.classList.remove('aligned-ok');
      pill.textContent = showCue ? 'Gira para alinear' : 'Comprueba las marcas';
      pill.className = 'align-status-pill';
    }
  }

  function confirmAlignInstall() {
    if (!state.pendingAlign) return;
    const { step, extra, angle } = state.pendingAlign;
    if (angle !== step.align.correctAngle) {
      recordMistake(`Orientación incorrecta (${angle}°). ${step.align.caption} Nunca fuerces un componente si las muescas o marcas no coinciden.`, step.id);
      return;
    }
    closeAlignWidget();
    completeStep(step, extra);
  }

  /* ============== MODAL DE INSPECCIÓN Y ORIENTACIÓN DE CABLES ============== */
  /**
   * Abre el paso intermedio para cables tras localizar su conector en el escenario.
   * Muestra el renderizado del conector fijo del equipo junto al cabezal girable
   * del cable (`PCSim.CableConnectors`) para que el alumno lo oriente antes de encajarlo.
   */
  function openCableAlignModal(step, extra) {
    const spec = (PCSim.CableConnectors && PCSim.CableConnectors.get(step.id))
      || (step.connectorId && PCSim.PHONE_CONNECTORS && PCSim.PHONE_CONNECTORS.get(step.connectorId));
    if (!spec) {
      completeStep(step, extra);
      return;
    }

    closeAlignWidget();
    const examAngle = state.mode === 'exam' && state.exam.overrides && state.exam.overrides.angleOffsets
      ? state.exam.overrides.angleOffsets[step.id]
      : undefined;
    state.pendingCableAlign = {
      step,
      extra,
      spec,
      angle: typeof examAngle === 'number' ? examAngle : spec.initialAngle,
      connecting: false
    };

    document.getElementById('cable-align-title').textContent = spec.title;
    document.getElementById('cable-socket-title').textContent = spec.socketTitle;
    document.getElementById('cable-plug-title').textContent = spec.plugTitle;
    document.getElementById('cable-socket-render').innerHTML = spec.renderSocket();
    document.getElementById('cable-plug-rotor').innerHTML = spec.renderPlug();

    const guideEl = document.getElementById('cable-align-guide');
    const elecBar = document.getElementById('cable-align-electrical');
    if (state.mode === 'exam') {
      guideEl.textContent = 'Modo Examen: inspecciona la forma, pestañas, muescas o pines ciegos del conector del equipo y gira el cabezal del cable hasta que coincidan exactamente.';
      if (elecBar) elecBar.classList.add('hidden');
    } else {
      guideEl.textContent = `Guía mecánica: ${spec.keyFeature}`;
      if (elecBar && spec.electrical) {
        const elec = spec.electrical;
        elecBar.innerHTML = `
          <div class="cae-left">
            <span class="elec-role-badge role-${elec.role}">${getRoleBadgeText(elec)}</span>
            <div class="elec-volt-list">${renderVoltageChipsHtml(elec)}</div>
          </div>
          <div class="cae-right">
            <div class="cae-line"><strong>Tensión / Potencia:</strong> ${elec.voltageNote}</div>
            <div class="cae-line"><strong>Información / Señales:</strong> ${elec.dataSignals}</div>
          </div>
        `;
        elecBar.classList.remove('hidden');
      } else if (elecBar && spec.voltage) {
        elecBar.innerHTML = `
          <div class="cae-left">
            <span class="elec-role-badge role-mixed">🔌 ${spec.role || 'Conector FPC'}</span>
            <div class="elec-volt-list"><span class="volt-chip v-5">${spec.voltage}</span></div>
          </div>
          <div class="cae-right">
            <div class="cae-line"><strong>Bus móvil FPC:</strong> Alinea el triángulo ▲ PIN 1 antes de presionar suavemente en plano.</div>
          </div>
        `;
        elecBar.classList.remove('hidden');
      } else if (elecBar) {
        elecBar.classList.add('hidden');
      }
    }

    const fb = document.getElementById('cable-align-feedback');
    fb.className = 'cable-align-feedback hidden';
    fb.textContent = '';

    const wb = document.getElementById('cable-align-workbench');
    wb.classList.remove('snap-success', 'shake-error');

    updateCableAlignVisual();
    document.getElementById('cable-align-modal').classList.add('active');
  }

  function closeCableAlignModal() {
    state.pendingCableAlign = null;
    const modal = document.getElementById('cable-align-modal');
    if (modal) modal.classList.remove('active');
  }

  function rotateCableAlign(deltaDir) {
    const pending = state.pendingCableAlign;
    if (!pending || pending.connecting) return;
    const stepDeg = pending.spec.stepDeg || 90;
    pending.angle = (pending.angle + deltaDir * stepDeg + 360) % 360;
    PCSim.Audio.rotate();
    const fb = document.getElementById('cable-align-feedback');
    if (fb && !fb.classList.contains('hidden')) {
      fb.classList.add('hidden');
    }
    updateCableAlignVisual();
  }

  function updateCableAlignVisual() {
    const pending = state.pendingCableAlign;
    if (!pending) return;
    const { spec, angle } = pending;
    const isCorrect = angle === spec.correctAngle;
    const showCue = state.mode !== 'exam' && getLevel().showAlignCue;

    const rotor = document.getElementById('cable-plug-rotor');
    const ring = document.getElementById('cable-plug-ring');
    const bridge = document.getElementById('cable-align-bridge');
    const bridgeLbl = document.getElementById('cable-bridge-label');
    const angleLbl = document.getElementById('cable-angle-label');
    const pill = document.getElementById('cable-status-pill');

    rotor.style.transform = `rotate(${angle}deg)`;
    angleLbl.textContent = `Rotación: ${angle}°`;

    if (showCue && isCorrect) {
      ring.classList.add('aligned-ok');
      bridge.classList.add('aligned-ok');
      bridgeLbl.textContent = '✓ Alineado';
      pill.textContent = '✓ Orientación correcta';
      pill.className = 'align-status-pill ok';
    } else {
      ring.classList.remove('aligned-ok');
      bridge.classList.remove('aligned-ok');
      bridgeLbl.textContent = 'Alinea y acopla';
      pill.textContent = showCue ? 'Gira para alinear' : 'Comprueba muescas y pines';
      pill.className = 'align-status-pill';
    }
  }

  function confirmCableAlignConnect() {
    const pending = state.pendingCableAlign;
    if (!pending || pending.connecting) return;
    const { step, extra, spec, angle } = pending;
    const wb = document.getElementById('cable-align-workbench');
    const fb = document.getElementById('cable-align-feedback');

    if (angle !== spec.correctAngle) {
      wb.classList.remove('shake-error');
      void wb.offsetWidth; // Reinicia la animación de rechazo mecánico
      wb.classList.add('shake-error');
      const errMsg = `Orientación incorrecta (${angle}°). ${spec.errorHint} Nunca fuerces un conector si las guías no coinciden.`;
      fb.className = 'cable-align-feedback err';
      fb.textContent = `⚠ ${errMsg}`;
      recordMistake(errMsg, step.id);
      return;
    }

    pending.connecting = true;
    wb.classList.remove('shake-error');
    wb.classList.add('snap-success');
    document.getElementById('cable-plug-ring').classList.add('aligned-ok');
    document.getElementById('cable-align-bridge').classList.add('aligned-ok');
    document.getElementById('cable-bridge-label').textContent = '✓ Encajado';
    fb.className = 'cable-align-feedback ok';
    fb.textContent = '✓ Cabezal orientado correctamente. Encajando cable en el conector...';
    PCSim.Audio.snap();

    setTimeout(() => {
      if (state.pendingCableAlign !== pending) return;
      closeCableAlignModal();
      completeStep(step, { ...(extra || {}), silentSnap: true });
    }, 420);
  }

  /* ============== COMPLETAR UN PASO ============== */
  /**
   * Marca un paso como completado, activa la animación temporal (`justInstalledStepId`),
   * reproduce el efecto sonoro adecuado, actualiza la vista y avanza automáticamente
   * de fase (1..6) cuando todos sus pasos están completos.
   */
  function completeStep(step, extra = {}) {
    state.completedSteps.add(step.id);
    if (extra.ramSlot) {
      state.installedRamSlots.push(extra.ramSlot);
    }
    state.selectedPartId = null;
    state.inspectedPartId = null;
    state.hintStepId = null;
    state.justInstalledStepId = step.id;
    clearTimeout(state.justInstalledTimer);
    state.justInstalledTimer = setTimeout(() => {
      state.justInstalledStepId = null;
      if (state.equipmentId === 'phone' && state.mode === 'learn') {
        renderAll();
      }
    }, 1650);

    if (step.sound === 'screw') {
      PCSim.Audio.screw();
    } else if (step.sound === 'heat' && PCSim.Audio.heat) {
      PCSim.Audio.heat();
    } else if (step.id === 'cpu_chip') {
      PCSim.Audio.snap();
      setTimeout(() => PCSim.Audio.snap(), 1100); // Clic adicional al cerrar la palanca del socket
    } else if (!extra.silentSnap) {
      PCSim.Audio.snap();
    }

    let msg = step.successMsg;
    if (step.ramSlotStep && !getLevel().requireDualChannel && state.installedRamSlots.length === 2) {
      const isDual = state.installedRamSlots.includes('A2') && state.installedRamSlots.includes('B2');
      if (!isDual) {
        msg = 'Módulos instalados (Single Channel). Consejo técnico: para activar Dual Channel se recomienda usar las ranuras grises A2 y B2.';
      } else {
        msg = '¡Excelente! Ambos módulos DDR5 instalados en A2 y B2 activando Dual Channel.';
      }
    }

    showToast('success', msg, 4200);

    // Actualizar vista (en Smartphone, dar margen para ver la animación de ventosa 3D, cierre P2 o sellado trasero)
    const nextView = computeActiveView();
    if (state.equipmentId === 'phone' && nextView !== state.currentView && (step.id === 'open_suction' || step.id === 'mnt_close_pentalobe' || step.id === 'mnt_rear_qi2_seal')) {
      const animDelay = step.id === 'open_suction' ? 1450 : 1000;
      renderAll();
      setTimeout(() => {
        if (state.equipmentId === 'phone') {
          state.currentView = computeActiveView();
          renderAll();
        }
      }, animDelay);
      return;
    }

    state.currentView = nextView;
    renderAll();

    // Si la fase actual (1..6) se ha completado, avanzar automáticamente tras una pausa breve
    // (damos un pelín más de margen tras tornillos para disfrutar la animación completa)
    const phase = getCurrentPhase();
    const phases = getActivePhases();
    if (isPhaseComplete(phase) && phase.id !== 'external' && phase.id !== 'srv_cpd' && state.currentPhaseIndex < phases.length - 1) {
      PCSim.Audio.phaseComplete();
      const finishedIdx = state.currentPhaseIndex;
      const delayMs = step.sound === 'screw' ? 1550 : 1200;
      setTimeout(() => {
        if (state.currentPhaseIndex === finishedIdx) {
          switchPhase(finishedIdx + 1);
          showToast('info', `Fase ${finishedIdx + 1} completada. Comenzando: ${phases[finishedIdx + 1].title}`, 3800);
        }
      }, delayMs);
    }
  }

  /* ============== MODAL ZOOM F_PANEL (SMR y ASIR) ============== */
  function openFPanelModal(step) {
    const mode = getLevel().fpanelMode; // 'pairs' (SMR) o 'pins' (ASIR)
    const modal = document.getElementById('fpanel-modal');
    const sub = document.getElementById('fpanel-subtitle');

    if (mode === 'pairs') {
      sub.textContent = 'Nivel SMR: selecciona cada conector doble y ubícalo en su par de pines correspondiente según la serigrafía.';
      state.fpanelState = {
        step,
        mode,
        selectedCable: 'PWR_LED',
        connected: new Set(),
        cables: [
          { id: 'PWR_LED', label: 'PWR_LED (+/−)', targetSlot: 'top-left' },
          { id: 'PWR_SW', label: 'PWR_SW (Botón Power)', targetSlot: 'top-right' },
          { id: 'HDD_LED', label: 'HDD_LED (+/−)', targetSlot: 'bot-left' },
          { id: 'RST_SW', label: 'RST_SW (Reset)', targetSlot: 'bot-right' }
        ]
      };
    } else {
      sub.textContent = 'Nivel ASIR: conecta pin a pin respetando estrictamente la polaridad (+ / −) de los LEDs y los pares de los pulsadores.';
      state.fpanelState = {
        step,
        mode,
        selectedCable: 'PWR_LED+',
        connected: new Set(),
        cables: [
          { id: 'PWR_LED+', label: 'PWR_LED +', acceptPins: [1] },
          { id: 'PWR_LED-', label: 'PWR_LED −', acceptPins: [3] },
          { id: 'PWR_SW', label: 'PWR_SW (2p)', acceptPins: [5, 7], isPair: true },
          { id: 'HDD_LED+', label: 'HDD_LED +', acceptPins: [2] },
          { id: 'HDD_LED-', label: 'HDD_LED −', acceptPins: [4] },
          { id: 'RST_SW', label: 'RST_SW (2p)', acceptPins: [6, 8], isPair: true }
        ]
      };
    }

    renderFPanelModal();
    modal.classList.add('active');
  }

  function renderFPanelModal() {
    const fp = state.fpanelState;
    if (!fp) return;
    const grid = document.getElementById('fpanel-pins-grid');
    const list = document.getElementById('fpanel-cable-list');
    grid.innerHTML = '';
    list.innerHTML = '';

    if (fp.mode === 'pairs') {
      const cells = [
        { slot: 'top-left', label: 'Pines 1–3', span: true },
        { slot: 'top-right', label: 'Pines 5–7', span: true },
        { slot: 'nc', label: 'Pin 9', empty: true },
        { slot: 'bot-left', label: 'Pines 2–4', span: true },
        { slot: 'bot-right', label: 'Pines 6–8', span: true },
        { slot: 'key', label: 'Sin pin', empty: true }
      ];
      cells.forEach((c) => {
        const div = document.createElement('div');
        const matchedCable = fp.cables.find((cb) => cb.targetSlot === c.slot && fp.connected.has(cb.id));
        div.className = `fpin-cell${c.span ? ' pair-span' : ''}${c.empty ? ' key-empty' : ''}${matchedCable ? ' connected' : ''}`;
        if (matchedCable) {
          div.textContent = `${matchedCable.id} ✓`;
        } else if (c.empty) {
          div.textContent = c.label;
        } else {
          div.innerHTML = `<div style="display:flex;gap:18px"><span class="gold-pin"></span><span class="gold-pin"></span></div>`;
          div.addEventListener('click', () => handleFPanelClickPair(c.slot));
        }
        grid.appendChild(div);
      });
    } else {
      // 10 posiciones (Fila 1: 1,3,5,7,9 | Fila 2: 2,4,6,8,10-KEY)
      const pinOrder = [1, 3, 5, 7, 9, 2, 4, 6, 8, 10];
      pinOrder.forEach((pinNum) => {
        const div = document.createElement('div');
        const isEmpty = pinNum === 9 || pinNum === 10;
        const matched = fp.cables.find((cb) => fp.connected.has(cb.id) && cb.acceptPins.includes(pinNum));
        div.className = `fpin-cell${isEmpty ? ' key-empty' : ''}${matched ? ' connected' : ''}`;
        if (matched) {
          div.textContent = matched.id;
        } else if (isEmpty) {
          div.textContent = pinNum === 10 ? 'KEY' : 'NC';
        } else {
          div.innerHTML = `<span class="gold-pin"></span>`;
          div.addEventListener('click', () => handleFPanelClickPin(pinNum));
        }
        grid.appendChild(div);
      });
    }

    fp.cables.forEach((cb) => {
      const done = fp.connected.has(cb.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fcable-btn${fp.selectedCable === cb.id ? ' selected' : ''}${done ? ' done' : ''}`;
      btn.textContent = done ? `${cb.label} ✓` : cb.label;
      if (!done) {
        btn.addEventListener('click', () => {
          fp.selectedCable = cb.id;
          renderFPanelModal();
        });
      }
      list.appendChild(btn);
    });
  }

  function setFPanelFeedback(cls, text) {
    const fb = document.getElementById('fpanel-feedback');
    fb.className = `fpanel-feedback ${cls}`;
    fb.textContent = text;
  }

  function advanceFPanelSelection() {
    const fp = state.fpanelState;
    const next = fp.cables.find((cb) => !fp.connected.has(cb.id));
    if (!next) {
      setTimeout(() => {
        document.getElementById('fpanel-modal').classList.remove('active');
        const step = fp.step;
        state.fpanelState = null;
        completeStep(step);
      }, 450);
    } else {
      fp.selectedCable = next.id;
    }
    renderFPanelModal();
  }

  function handleFPanelClickPair(slot) {
    const fp = state.fpanelState;
    const cable = fp.cables.find((c) => c.id === fp.selectedCable);
    if (!cable) return;
    if (cable.targetSlot === slot) {
      fp.connected.add(cable.id);
      PCSim.Audio.snap();
      setFPanelFeedback('ok', `✓ ${cable.label} conectado correctamente.`);
      advanceFPanelSelection();
    } else {
      state.mistakes += 1;
      logExamMistake(`F_PANEL: posición incorrecta para ${cable.label}.`, 'cable_fpanel');
      document.getElementById('mistakes-count').textContent = String(state.mistakes);
      PCSim.Audio.error();
      setFPanelFeedback('err', `Posición incorrecta para ${cable.label}. Consulta la serigrafía superior e inferior del cabezal JFP1.`);
    }
  }

  function handleFPanelClickPin(pinNum) {
    const fp = state.fpanelState;
    const cable = fp.cables.find((c) => c.id === fp.selectedCable);
    if (!cable) return;
    if (cable.acceptPins.includes(pinNum)) {
      fp.connected.add(cable.id);
      PCSim.Audio.snap();
      setFPanelFeedback('ok', `✓ ${cable.label} conectado en su posición exacta.`);
      advanceFPanelSelection();
    } else {
      state.mistakes += 1;
      logExamMistake(`F_PANEL (ASIR): pin ${pinNum} incorrecto para ${cable.label}.`, 'cable_fpanel');
      document.getElementById('mistakes-count').textContent = String(state.mistakes);
      PCSim.Audio.error();
      const extraHint = cable.id.includes('LED')
        ? ' Recuerda que los LEDs son diodos y requieren polaridad correcta (+ y −).'
        : '';
      setFPanelFeedback('err', `Pin ${pinNum} incorrecto para ${cable.label}.${extraHint}`);
    }
  }

  /* ============== FASE 7: ENCENDIDO → FASE 8 UEFI / BIOS ============== */
  function handleTogglePsuSwitch() {
    state.psuSwitchOn = !state.psuSwitchOn;
    PCSim.Audio.snap();
    if (state.psuSwitchOn) {
      showToast('success', 'Interruptor de la fuente en posición I (encendido). Ya puedes pulsar "Encender PC".');
    } else {
      showToast('info', 'Interruptor de la fuente en posición 0 (apagado).');
    }
    renderAll();
  }

  function handlePowerOnPc() {
    if (state.equipmentId !== 'server' && !state.psuSwitchOn) {
      recordMistake('¡El equipo no arranca! Comprueba el interruptor trasero I/O de la fuente de alimentación (está en posición 0).', 'power_on');
      return;
    }

    PCSim.Audio.postBeep();
    const uefiIdx = getActivePhases().findIndex((p) => p.id === 'uefi');
    showToast(
      'success',
      state.equipmentId === 'server'
        ? 'POST OK ✓ — Entrando en UEFI / Controladora RAID / BMC del Servidor Rack 2U (Fase 6)...'
        : 'POST OK ✓ — Entrando en la utilidad de configuración UEFI / BIOS (Fase 8)...',
      3800
    );
    setTimeout(() => {
      switchPhase(uefiIdx);
    }, 650);
  }

  /**
   * Sincroniza el estado de los 4 pasos de la Fase 8 en `state.completedSteps`
   * cada vez que el usuario modifica un ajuste dentro de la interfaz UEFI.
   */
  function syncUefiSteps(toastMsg) {
    const res = PCSim.UEFI.evaluateCriteria(state.uefi, state.levelId);
    const map = [
      ['uefi_datetime', res.datetimeOk],
      ['uefi_boot', res.bootOk],
      ['uefi_security', res.securityOk],
      ['uefi_virtualization', res.virtOk]
    ];
    let newlyDone = null;
    map.forEach(([id, ok]) => {
      if (ok) {
        if (!state.completedSteps.has(id)) newlyDone = id;
        state.completedSteps.add(id);
      } else {
        state.completedSteps.delete(id);
        state.completedSteps.delete('uefi_save');
      }
    });

    if (toastMsg) {
      showToast('success', toastMsg, 3600);
    } else if (newlyDone) {
      const labels = {
        uefi_datetime: 'Fecha y hora sincronizadas correctamente.',
        uefi_boot: 'Secuencia de arranque configurada correctamente.',
        uefi_security: 'Parámetros de seguridad UEFI completados.',
        uefi_virtualization: 'Virtualización por hardware habilitada correctamente.'
      };
      showToast('success', labels[newlyDone] || 'Ajuste UEFI completado.', 3400);
    }
    state.hintStepId = null;
    renderAll();
  }

  /** Valida todos los criterios UEFI del nivel al pulsar F10 y abre el resumen POST final. */
  function handleUefiSaveAndExit() {
    const cfg = getLevel().uefi;
    const res = PCSim.UEFI.evaluateCriteria(state.uefi, state.levelId);
    const missing = [];

    if (!res.datetimeOk) {
      missing.push('Main: sincronizar Fecha y Hora actuales');
    }
    if (!res.bootOk) {
      const bootParts = ['1º UEFI USB'];
      if (cfg.requireBootSecondNvme) bootParts.push('2º NVMe M.2');
      if (cfg.requireCsmDisabled && !res.details.csmOk) bootParts.push('desactivar CSM/Legacy');
      if (state.uefi.isServer && !res.details.raidOk) bootParts.push('elegir RAID 5 o RAID 10');
      missing.push(`Boot: ${bootParts.join(', ')}`);
    }
    if (!res.securityOk) {
      const secParts = [];
      if (!res.details.secureBootOk) secParts.push('activar Secure Boot');
      if (cfg.requireTpm && !res.details.tpmOk) secParts.push('activar TPM 2.0');
      if (cfg.requireAdminPass && !res.details.passOk) secParts.push('definir Administrator Password');
      if (state.uefi.isServer && !res.details.bmcOk) secParts.push('configurar IP privada BMC/IPMI');
      missing.push(`Security: ${secParts.join(', ')}`);
    }
    if (!res.virtOk) {
      const virtParts = [];
      if (!res.details.virtCpuOk) virtParts.push('activar Intel VT-x / AMD-V');
      if (cfg.requireIommu && !res.details.iommuOk) virtParts.push('activar VT-d / IOMMU');
      missing.push(`Advanced: ${virtParts.join(', ')}`);
    }

    if (missing.length > 0) {
      const firstStepMissing = !res.datetimeOk ? 'uefi_datetime'
        : !res.bootOk ? 'uefi_boot'
        : !res.securityOk ? 'uefi_security'
        : !res.virtOk ? 'uefi_virtualization'
        : 'uefi_save';
      recordMistake(`Configuración UEFI incompleta. Falta → ${missing.join(' | ')}`, firstStepMissing);
      return;
    }

    state.completedSteps.add('uefi_save');
    PCSim.Audio.phaseComplete();
    renderAll();

    const phases = getActivePhases();
    const osIdx = phases.findIndex((p) => p.id === 'os_install');
    if (osIdx >= 0) {
      showToast(
        'success',
        state.equipmentId === 'server'
          ? 'UEFI / RAID / BMC guardados ✓ — Arrancando instalador de SO-Linux Server (Fase 7)...'
          : 'UEFI guardada ✓ — Reiniciando desde USB: Instalador de SO-Linux (Fase 9)...',
        4000
      );
      setTimeout(() => {
        if (state.currentPhaseIndex === getActivePhases().findIndex((p) => p.id === 'uefi')) {
          switchPhase(osIdx);
        }
      }, 750);
    } else {
      showPostSummaryModal();
    }
  }

  /**
   * Sincroniza los 6 pasos de la Fase 9 (SO-Linux) en `state.completedSteps`
   * cada vez que el alumno aplica o modifica un paso del asistente.
   */
  function syncOsSteps(toastMsg) {
    if (!state.os || !PCSim.OSInstaller) return;
    const res = PCSim.OSInstaller.evaluateCriteria(state.os, state.levelId);
    const map = [
      ['os_locale', res.localeOk],
      ['os_network', res.networkOk],
      ['os_software', res.softwareOk],
      ['os_partitions', res.partitionsOk],
      ['os_account', res.accountOk],
      ['os_install', res.installOk],
      ['os_verify', res.verifyOk]
    ];
    map.forEach(([id, ok]) => {
      if (ok) state.completedSteps.add(id);
      else state.completedSteps.delete(id);
    });
    if (toastMsg) {
      showToast('success', toastMsg, 3800);
    }
    state.hintStepId = null;
    renderAll();
  }

  /** Completa la Fase 9 tras la verificación en terminal de SO-Linux y abre el resumen POST / boletín PDF. */
  function handleOsComplete() {
    state.completedSteps.add('os_install');
    state.completedSteps.add('os_verify');
    if (state.mode === 'learn') clearLearnSession();
    PCSim.Audio.postBeep();
    renderAll();
    showPostSummaryModal();
  }

  /** Completa la Fase 8 del Smartphone tras superar los 5 tests de calibración y abre el resumen de taller. */
  function handleCalibrationComplete() {
    state.completedSteps.add('post_calibration_run');
    if (state.mode === 'learn') clearLearnSession();
    renderAll();
    showPostSummaryModal();
  }

  function computeExamGrade(score) {
    if (score >= 9.0) return 'Sobresaliente';
    if (score >= 7.0) return 'Notable';
    if (score >= 6.0) return 'Bien';
    if (score >= 5.0) return 'Suficiente';
    return 'Insuficiente';
  }

  /**
   * Compila el objeto de informe completo del Modo Examen (calificación por CE BOJA,
   * verificaciones técnicas hardware/UEFI, logs de errores/pistas y código `HWSIM-...`)
   * consumido tanto por el modal POST como por `PCSim.PdfReport.download()`.
   */
  function buildExamReport(elapsedSec) {
    const evalData = PCSim.Curriculum.evaluate(
      state.levelId,
      elapsedSec,
      state.exam.mistakesLog,
      state.exam.hintsLog
    );
    const curr = evalData.curriculum;
    const score = evalData.finalScore;
    const gradeLabel = computeExamGrade(score);
    const now = new Date();
    const completedAtDisplay = now.toLocaleString('es-ES', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
    const isDual = state.installedRamSlots.includes('A2') && state.installedRamSlots.includes('B2');
    const bootSummary = `${state.uefi.bootOrder[0]?.tag || 'USB'} -> ${state.uefi.bootOrder[1]?.tag || 'NVMe'}${!state.uefi.csmEnabled ? ' (UEFI puro)' : ''}`;
    const secSummary = [
      state.uefi.secureBoot ? 'Secure Boot ON' : 'Secure Boot OFF',
      state.uefi.tpmEnabled ? 'TPM 2.0 ON' : '',
      state.uefi.adminPassSet ? 'Clave Admin OK' : ''
    ].filter(Boolean).join(', ');
    const virtSummary = state.uefi.virtIommu ? 'VT-x/AMD-V + VT-d/IOMMU ON' : 'VT-x/AMD-V ON';

    const report = {
      studentName: state.exam.studentName || 'Alumno/a',
      studentGroup: state.exam.studentGroup || '',
      equipmentId: state.equipmentId,
      equipmentName: getEquipment().name,
      levelId: state.levelId,
      levelName: curr.levelName,
      moduleCode: curr.moduleCode,
      moduleName: curr.moduleName,
      moduleShort: curr.moduleShort,
      regulation: curr.regulation,
      scoring: curr.scoring,
      timePenalty: evalData.timePenalty,
      overtimeSec: evalData.overtimeSec,
      criteriaResults: evalData.criteriaResults,
      score,
      gradeLabel,
      mistakes: state.mistakes,
      hintsUsed: state.hintsUsed,
      durationText: formatDuration(elapsedSec),
      studyTimeText: PCSim.SCORM ? PCSim.SCORM.getUsageStats().formattedTotal : '',
      completedAtIso: now.toISOString(),
      completedAtDisplay,
      phasesSummary: getActivePhases().map((p) => ({
        id: p.id,
        title: p.title,
        mistakes: state.exam.phaseMistakes[p.id] || 0
      })),
      techChecks: {
        ram: state.equipmentId === 'server'
          ? (state.installedRamSlots.includes('A1') && state.installedRamSlots.includes('C1')
              ? '64 GB DDR5 ECC RDIMM (NUMA Equilibrado A1/C1)'
              : `64 GB DDR5 ECC (${state.installedRamSlots.join('/') || 'Auto'})`)
          : (isDual ? '32 GB DDR5 (Dual Channel A2/B2 - Óptimo)' : `32 GB DDR5 (Single Channel ${state.installedRamSlots.join('/') || 'Auto'})`),
        uefiClock: `${state.uefi.dateValue} ${state.uefi.timeValue} (Sincronizado)`,
        uefiBoot: state.uefi.isServer ? `${bootSummary} · ${(state.uefi.raidLevel || 'RAID').toUpperCase()}` : bootSummary,
        uefiSecurity: state.uefi.isServer ? `${secSummary} · BMC ${state.uefi.bmcIp || 'OK'}` : secSummary,
        uefiVirt: virtSummary,
        osSummary: PCSim.OSInstaller ? PCSim.OSInstaller.buildSummaryText(state.os, state.levelId) : 'SO-Linux 24.04 LTS'
      },
      mistakesLog: state.exam.mistakesLog.slice(),
      hintsLog: state.exam.hintsLog.slice()
    };

    report.verificationCode = PCSim.PdfReport.computeVerificationCode(report);
    return report;
  }

  /** Muestra el modal final de arranque POST/BIOS (resumen libre o boletín oficial en Examen). */
  function showPostSummaryModal() {
    stopExamTimer();
    const elapsedSec = Math.max(1, getElapsedSeconds());
    const durationText = formatDuration(elapsedSec);

    const isServer = state.equipmentId === 'server';
    const isPhone = state.equipmentId === 'phone';
    const isDual = isServer
      ? (state.installedRamSlots.includes('A1') && state.installedRamSlots.includes('C1'))
      : (state.installedRamSlots.includes('A2') && state.installedRamSlots.includes('B2'));

    const hwList = document.getElementById('bios-hw-list');
    const bootSummary = `${state.uefi.bootOrder[0]?.tag || 'USB'} → ${state.uefi.bootOrder[1]?.tag || 'NVMe'}`;
    const virtSummary = state.uefi.virtIommu ? 'VT-x/AMD-V + IOMMU ON' : 'VT-x/AMD-V ON';
    const secSummary = state.uefi.adminPassSet ? 'Secure Boot + Clave Admin' : 'Secure Boot ON';
    const osSummaryTxt = PCSim.OSInstaller ? PCSim.OSInstaller.buildSummaryText(state.os, state.levelId) : 'SO-Linux 24.04 LTS';

    const hwHeading = document.getElementById('bios-hw-heading');
    if (hwHeading) {
      hwHeading.textContent = isPhone ? 'Hardware y calibración verificados' : 'Hardware y UEFI detectados';
    }
    if (hwList) {
      if (isPhone) {
        hwList.innerHTML = `
          <li><strong>Pantalla OLED LTPO 6,3":</strong> Táctil 120 Hz, color ambiental y brillo automático — OK</li>
          <li><strong>Batería en Bandeja 14× 3IP:</strong> Salud 100 % · 0 ciclos · Carga USB-PD y Qi2 — OK</li>
          <li><strong>Cámara de Vapor de Cobre:</strong> Temperatura en reposo 29,4 °C — Disipación óptima</li>
          <li><strong>Placa Lógica + Biometría 3D:</strong> SoC 3 nm · Escáner IR y proyector de puntos — Calibrado</li>
          <li><strong>Triple Cámara 48 MP + LiDAR:</strong> Estabilización Sensor-Shift OIS y enfoque — Verificado</li>
          <li><strong>Estanqueidad IP68 y Cierre P2:</strong> Marco adhesivo nuevo y 2× Pentalobe P2 fijados</li>
        `;
      } else if (isServer) {
        const raidTxt = (state.uefi.raidLevel || 'raid10').toUpperCase();
        hwList.innerHTML = `
          <li><strong>CPU Dual-Socket:</strong> 2× Xeon/EPYC 24-Core (48C/96T) — Túnel 2U: 38 °C</li>
          <li id="bios-ram-line"><strong>Memoria ECC:</strong> 64 GB DDR5 ECC RDIMM (${isDual ? 'NUMA Equilibrado A1/C1 — Óptimo' : 'Sin equilibrar'})</li>
          <li><strong>NVMe + RAID:</strong> M.2 Boot 1 TB + Array Hot-Swap 4×2 TB (${raidTxt}) — OK</li>
          <li><strong>Red / Gestión:</strong> Dual 10GbE SFP+ · LAN 1+2 Bonding · BMC/IPMI ${state.uefi.bmcIp || '10.10.0.50'}</li>
          <li><strong>Energía 1+1:</strong> 2× PSU CRPS 800 W 80+ Platinum (PDU A + PDU B) — Redundante OK</li>
          <li id="bios-uefi-line"><strong>UEFI/BMC:</strong> ${state.uefi.dateValue} ${state.uefi.timeValue} · Boot ${bootSummary} · ${secSummary} · ${virtSummary}</li>
          <li id="bios-os-line"><strong>Sistema Operativo:</strong> ${osSummaryTxt}</li>
        `;
      } else {
        hwList.innerHTML = `
          <li><strong>CPU:</strong> Desktop Processor 8-Core @ 4.6 GHz — Temp: 34 °C</li>
          <li id="bios-ram-line">${isDual ? '<strong>Memoria:</strong> 32 GB DDR5-6000 (Dual Channel A2/B2) — Óptimo' : `<strong>Memoria:</strong> 32 GB DDR5 (Single Channel ${state.installedRamSlots.join('/') || 'Auto'}) — Mejorable`}</li>
          <li><strong>NVMe M.2_1:</strong> SSD M.2 PCIe 4.0 1 TB — OK</li>
          <li><strong>SATA6G_1:</strong> SSD SATA 2.5" 500 GB — OK</li>
          <li><strong>PCIe x16:</strong> GPU Dedicada — Salida DisplayPort activa</li>
          <li id="bios-uefi-line"><strong>UEFI/BIOS:</strong> ${state.uefi.dateValue} ${state.uefi.timeValue} · Boot ${bootSummary} · ${secSummary} · ${virtSummary}</li>
          <li id="bios-os-line"><strong>Sistema Operativo:</strong> ${osSummaryTxt}</li>
        `;
      }
    }

    const isExam = state.mode === 'exam';
    document.getElementById('summary-mode').textContent = isExam
      ? `Modo Examen (${getEquipment().shortName})`
      : `Aprender (${getEquipment().shortName})`;
    document.getElementById('summary-level').textContent = getLevel().name;
    document.getElementById('summary-time').textContent = durationText;
    document.getElementById('summary-mistakes').textContent = String(state.mistakes);
    document.getElementById('summary-hints').textContent = String(state.hintsUsed);
    document.getElementById('summary-hints-row').classList.remove('hidden');

    const banner = document.getElementById('exam-result-banner');
    const criteriaBox = document.getElementById('exam-criteria-box');
    const pdfBtn = document.getElementById('btn-download-pdf');
    const csvBtn = document.getElementById('btn-download-csv');
    const copyBtn = document.getElementById('btn-copy-summary');
    const tryExamBtn = document.getElementById('btn-post-try-exam');
    const topbarTitle = document.getElementById('bios-topbar-title');
    const postTitle = document.getElementById('post-title');
    const gradeEl = document.getElementById('summary-grade');

    if (isExam) {
      const report = buildExamReport(elapsedSec);
      state.exam.lastReport = report;
      if (PCSim.SCORM) PCSim.SCORM.reportExamResult(report);
      const passed = report.score >= 5.0;

      topbarTitle.textContent = `HARDWARE SIMULATOR — MÓD. ${report.moduleCode} · INFORME MOODLE (ANDALUCÍA)`;
      postTitle.textContent = passed
        ? '¡Examen completado! Evaluación por Criterios de Evaluación lista'
        : 'Examen finalizado — Descarga tu informe PDF para revisión';

      document.getElementById('exam-res-name').textContent = report.studentName;
      document.getElementById('exam-res-meta').textContent =
        `${report.studentGroup ? report.studentGroup + ' · ' : ''}Módulo ${report.moduleCode}: ${report.moduleName}`;
      document.getElementById('exam-res-reg').textContent = `${report.regulation} · ${report.completedAtDisplay}`;
      document.getElementById('exam-res-code').textContent = report.verificationCode;

      const scoreEl = document.getElementById('exam-res-score');
      scoreEl.textContent = `${report.score.toFixed(2).replace('.', ',')} / 10`;
      scoreEl.classList.toggle('fail', !passed);

      const badgeEl = document.getElementById('exam-res-grade');
      badgeEl.textContent = report.gradeLabel.toUpperCase();
      badgeEl.classList.toggle('fail', !passed);

      const tbody = document.getElementById('exam-criteria-tbody');
      tbody.innerHTML = report.criteriaResults
        .map((c) => {
          const ok = c.score >= 5.0;
          return `<tr>
            <td><strong>${c.code}</strong></td>
            <td>${c.title}</td>
            <td class="num">${c.weight}%</td>
            <td class="num">${c.errors}</td>
            <td class="num">${c.hints}</td>
            <td class="num"><strong class="${ok ? 'ce-ok' : 'ce-fail'}">${c.score.toFixed(2).replace('.', ',')}</strong></td>
          </tr>`;
        })
        .join('');

      const timeNoteEl = document.getElementById('exam-time-note');
      const targetMin = Math.round(report.scoring.targetSeconds / 60);
      timeNoteEl.textContent = report.timePenalty > 0
        ? `Tiempo: ${report.durationText} (supera objetivo de ${targetMin} min → ajuste −${report.timePenalty.toFixed(2).replace('.', ',')} pts por criterio). Errores: −${report.scoring.errorPenalty.toFixed(2).replace('.', ',')} · Pistas: −${report.scoring.hintPenalty.toFixed(2).replace('.', ',')}.`
        : `Tiempo: ${report.durationText} (dentro del objetivo de ${targetMin} min → sin penalización de tiempo). Errores: −${report.scoring.errorPenalty.toFixed(2).replace('.', ',')} · Pistas: −${report.scoring.hintPenalty.toFixed(2).replace('.', ',')}.`;

      gradeEl.textContent = `${report.score.toFixed(2).replace('.', ',')} / 10 (${report.gradeLabel})`;
      banner.classList.remove('hidden');
      criteriaBox.classList.remove('hidden');
      pdfBtn.classList.remove('hidden');
      if (csvBtn) csvBtn.classList.remove('hidden');
      if (copyBtn) copyBtn.classList.remove('hidden');
      tryExamBtn.classList.add('hidden');
    } else {
      state.exam.lastReport = null;
      topbarTitle.textContent = isPhone
        ? 'Hardware Simulator · Smartphone Moderno — CALIBRACIÓN OK ✓'
        : 'Hardware Simulator UEFI BIOS — POST OK ✓';
      postTitle.textContent = isPhone
        ? '¡Práctica completada! Smartphone Moderno montado y calibrado'
        : '¡Arranque correcto! Equipo montado y verificado';

      if (state.mistakes === 0 && state.hintsUsed === 0) {
        gradeEl.textContent = isPhone
          ? 'Sobresaliente (Protocolo ESD, montaje y calibración impecables)'
          : 'Sobresaliente (Montaje, UEFI y SO-Linux impecables)';
      } else if (state.mistakes <= 3) {
        gradeEl.textContent = 'Notable (Buen dominio técnico)';
      } else {
        gradeEl.textContent = 'Apto (Conviene repasar errores)';
      }
      banner.classList.add('hidden');
      criteriaBox.classList.add('hidden');
      pdfBtn.classList.add('hidden');
      if (csvBtn) csvBtn.classList.add('hidden');
      if (copyBtn) copyBtn.classList.add('hidden');
      // El equipo Smartphone Moderno es solo práctica y exploración (no entra en el examen)
      tryExamBtn.classList.toggle('hidden', isPhone);
    }

    document.getElementById('post-modal').classList.add('active');
  }

  /* ============== NAVEGACIÓN DE FASES, PISTA Y SALTAR FASE ============== */
  function switchPhase(idx) {
    closeAlignWidget();
    closeCableAlignModal();
    state.currentPhaseIndex = idx;
    if (idx > state.maxReachedPhaseIndex) {
      state.maxReachedPhaseIndex = idx;
    }
    state.selectedPartId = null;
    state.inspectedPartId = null;
    state.hintStepId = null;
    state.currentView = computeActiveView();
    renderAll();
  }

  function updateExamModalCurriculumPreview(levelId) {
    const infoEl = document.getElementById('exam-curriculum-info');
    if (!infoEl || !PCSim.Curriculum) return;
    const curr = PCSim.Curriculum.get(levelId);
    const sc = curr.scoring;
    const targetMin = Math.round(sc.targetSeconds / 60);
    infoEl.innerHTML = `
      <strong>Módulo ${curr.moduleCode} — ${curr.moduleName}</strong>
      <div class="exam-curr-reg">${curr.regulation}</div>
      <div class="exam-curr-formula">
        Evaluación por <strong>${curr.criteria.length} criterios de evaluación</strong> ·
        Tiempo objetivo: <strong>${targetMin} min</strong> ·
        Error: <strong>−${sc.errorPenalty.toFixed(2).replace('.', ',')}</strong> ·
        Pista: <strong>−${sc.hintPenalty.toFixed(2).replace('.', ',')}</strong>
      </div>
    `;
  }

  function openExamStartModal() {
    state.exam.modalLevel = state.levelId;
    const comingFromPhone = state.equipmentId === 'phone';
    state.exam.modalEquipment = comingFromPhone ? 'pc' : state.equipmentId;
    const phoneNotice = document.getElementById('exam-phone-notice');
    if (phoneNotice) phoneNotice.classList.toggle('hidden', !comingFromPhone);
    document.querySelectorAll('#exam-level-pills .exam-lvl-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.examLevel === state.exam.modalLevel);
    });
    document.querySelectorAll('#exam-equipment-pills .exam-lvl-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.examEquipment === state.exam.modalEquipment);
    });
    updateExamModalCurriculumPreview(state.exam.modalLevel);
    document.getElementById('exam-start-modal').classList.add('active');
    setTimeout(() => document.getElementById('exam-student-name').focus(), 60);
  }

  function startExamSession(studentName, studentGroup, levelId, equipmentId) {
    state.mode = 'exam';
    state.levelId = levelId;
    // El equipo Smartphone Moderno nunca entra en examen: limitar a PC ATX o Servidor Rack 2U
    if (equipmentId && PCSim.EQUIPMENTS[equipmentId] && PCSim.EQUIPMENTS[equipmentId].allowExam !== false) {
      state.equipmentId = equipmentId;
    } else if (state.equipmentId === 'phone') {
      state.equipmentId = 'pc';
    }
    state.exam.studentName = studentName.trim();
    state.exam.studentGroup = studentGroup.trim();
    state.exam.seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    state.exam.overrides = createExamOverrides(state.exam.seed);
    state.exam.mistakesLog = [];
    state.exam.hintsLog = [];
    state.exam.phaseMistakes = {};
    state.exam.elapsedSec = 0;
    state.exam.lastReport = null;
    state.showInstructions = false;

    document.getElementById('exam-start-modal').classList.remove('active');
    document.getElementById('difficulty-modal').classList.remove('active');
    resetSimulation(false, true);
    startExamTimer();
    showToast('info', `Examen iniciado (${getLevel().shortName}) para ${state.exam.studentName}. ¡Mucha suerte!`, 4600);
  }

  function skipCurrentPhase() {
    const phase = getCurrentPhase();
    if (phase.isUefiPhase) {
      PCSim.UEFI.applyAutoComplete(state.uefi, state.levelId);
      phase.steps.forEach((s) => state.completedSteps.add(s.id));
      PCSim.Audio.phaseComplete();
      const osIdx = getActivePhases().findIndex((p) => p.id === 'os_install');
      if (osIdx >= 0) {
        switchPhase(osIdx);
        showToast('info', `UEFI completada automáticamente. Comenzando ${getActivePhases()[osIdx].title}.`);
      } else {
        renderAll();
        showPostSummaryModal();
      }
      return;
    }

    if (phase.isOsPhase) {
      PCSim.OSInstaller.applyAutoComplete(state.os, state.levelId);
      phase.steps.forEach((s) => state.completedSteps.add(s.id));
      PCSim.Audio.phaseComplete();
      renderAll();
      showPostSummaryModal();
      return;
    }

    if (phase.id === 'phone_seal_calibration') {
      if (PCSim.PhoneCalibration && state.calibration) {
        PCSim.PhoneCalibration.applyAutoComplete(state.calibration);
      }
      phase.steps.forEach((s) => state.completedSteps.add(s.id));
      state.selectedPartId = null;
      state.hintStepId = null;
      closeAlignWidget();
      closeCableAlignModal();
      if (PCSim.Audio && PCSim.Audio.calibrationOk) PCSim.Audio.calibrationOk();
      else PCSim.Audio.phaseComplete();
      state.currentView = computeActiveView();
      renderAll();
      showPostSummaryModal();
      return;
    }

    const prefSlots = state.equipmentId === 'server' ? ['A1', 'C1'] : ['A2', 'B2'];
    phase.steps.forEach((step) => {
      state.completedSteps.add(step.id);
      if (step.ramSlotStep) {
        if (!state.installedRamSlots.includes(prefSlots[0])) state.installedRamSlots.push(prefSlots[0]);
        else if (!state.installedRamSlots.includes(prefSlots[1])) state.installedRamSlots.push(prefSlots[1]);
      }
    });
    state.selectedPartId = null;
    state.hintStepId = null;
    closeAlignWidget();
    closeCableAlignModal();
    PCSim.Audio.phaseComplete();

    if (phase.id === 'external') {
      state.currentView = computeActiveView();
      renderAll();
      showToast('info', 'Cables externos listos. Activa el interruptor PSU (0 → I) y pulsa Encender PC para entrar en UEFI.');
    } else if (phase.id === 'srv_cpd') {
      state.currentView = computeActiveView();
      renderAll();
      showToast('info', 'Cableado CPD listo. Pulsa "Encender Servidor 2U" para entrar en UEFI / RAID / BMC.');
    } else if (state.currentPhaseIndex < getActivePhases().length - 1) {
      switchPhase(state.currentPhaseIndex + 1);
      showToast('info', `Fase "${phase.title}" completada automáticamente.`);
    }
  }

  /**
   * Muestra una pista contextual para el siguiente paso desbloqueado de la fase activa.
   * En Modo Examen registra la solicitud en `state.exam.hintsLog` para descontar
   * puntuación únicamente del Criterio de Evaluación asociado a ese `stepId`.
   */
  function triggerHint() {
    const phase = getCurrentPhase();
    const nextStep = phase.steps.find((s) => !state.completedSteps.has(s.id) && isStepUnlocked(s));

    if (phase.isUefiPhase) {
      state.hintsUsed += 1;
      if (!nextStep || nextStep.id === 'uefi_save') {
        logExamHint('uefi_save', 'Guardar F10');
        state.hintStepId = 'uefi_save';
        renderAll();
        showToast('info', '💡 Pista: todos los parámetros UEFI están listos. Pulsa "F10 · Guardar cambios y salir".', 5000);
        return;
      }
      logExamHint(nextStep.id, nextStep.shortLabel);
      state.hintStepId = nextStep.id;
      if (nextStep.uefiTab) state.uefi.activeTab = nextStep.uefiTab;
      renderAll();
      const cfg = getLevel().uefi;
      const hintsMap = {
        uefi_datetime: '💡 Pista (Main): introduce la fecha y hora actuales de hoy y pulsa "Aplicar fecha y hora".',
        uefi_boot: cfg.requireCsmDisabled
          ? '💡 Pista (Boot): pon 1º UEFI USB, 2º NVMe M.2 y cambia CSM/Legacy a Disabled.'
          : cfg.requireBootSecondNvme
          ? '💡 Pista (Boot): usa ▲/▼ para colocar 1º UEFI USB y 2º NVMe M.2.'
          : '💡 Pista (Boot): usa ▲ para subir UEFI USB a la 1ª posición.',
        uefi_security: cfg.requireAdminPass
          ? `💡 Pista (Security): activa Secure Boot${cfg.requireTpm ? ' y TPM 2.0' : ''}, y guarda una Contraseña de Administrador.`
          : '💡 Pista (Security): cambia Secure Boot a Enabled.',
        uefi_virtualization: cfg.requireIommu
          ? '💡 Pista (Advanced): activa tanto Intel VT-x/AMD-V como VT-d/IOMMU.'
          : '💡 Pista (Advanced): cambia Intel VT-x / AMD-V (SVM Mode) a Enabled.'
      };
      showToast('info', hintsMap[nextStep.id] || 'Revisa los ajustes de la pestaña activa.', 5600);
      return;
    }

    if (phase.isOsPhase) {
      state.hintsUsed += 1;
      const cfg = getLevel().os;
      if (!nextStep || nextStep.id === 'os_verify') {
        logExamHint('os_verify', 'Verificación Terminal');
        state.hintStepId = 'os_verify';
        if (state.os.installDone) {
          state.os.activeStep = state.os.grubBooted ? 'terminal' : 'grub';
        }
        renderAll();
        const cmdsTxt = (cfg.verifyCommands || ['lsblk', 'ip a']).join(', ');
        showToast('info', state.os.grubBooted
          ? `💡 Pista (Terminal): ejecuta los comandos requeridos: ${cmdsTxt}.`
          : '💡 Pista (GRUB): arranca SO-Linux 24.04 LTS desde GRUB y ejecuta los comandos de verificación.', 5600);
        return;
      }
      if (nextStep.id === 'os_install') {
        logExamHint('os_install', 'Instalar SO-Linux');
        state.hintStepId = 'os_install';
        state.os.activeStep = 'summary';
        renderAll();
        showToast('info', '💡 Pista: todos los pasos están listos. Pulsa "Instalar SO-Linux ahora →".', 5200);
        return;
      }
      logExamHint(nextStep.id, nextStep.shortLabel);
      state.hintStepId = nextStep.id;
      if (nextStep.osStep) state.os.activeStep = nextStep.osStep;
      renderAll();
      const osHints = {
        os_locale: '💡 Pista (Idioma): elige Español (España), teclado Español (ES) y zona horaria Europe/Madrid.',
        os_network: cfg.requireStaticIp
          ? (state.os.targetSubnet
              ? `💡 Pista (Red ASIR): activa Manual (IPv4 estática) dentro de la red asignada ${state.os.targetSubnet.net}/${state.os.targetSubnet.cidr} con puerta de enlace en la misma subred y DNS.`
              : '💡 Pista (Red ASIR): activa Manual (IPv4 estática) e introduce IP, /24, puerta de enlace en la misma subred y DNS (ej. 192.168.1.50 / 24 / 192.168.1.1 / 1.1.1.1).')
          : '💡 Pista (Red): deja activa la interfaz enp3s0 en DHCP (o introduce una IPv4 estática válida) y pulsa Aplicar.',
        os_software: cfg.requireSshServer
          ? '💡 Pista (Software ASIR): marca Actualizaciones/controladores, Servidor OpenSSH y al menos una herramienta técnica (Red o KVM).'
          : '💡 Pista (Software): selecciona Escritorio completo (o Ofimática) y marca Actualizaciones/controladores.',
        os_partitions: cfg.allowGuidedPartition
          ? '💡 Pista (Particiones FPB): en modo guiado selecciona el disco rápido /dev/nvme0n1 (SSD M.2 NVMe 1 TB).'
          : cfg.requireSeparateHome
          ? `💡 Pista (Particiones ASIR): modo manual GPT con /boot/efi (FAT32 ≥ ${cfg.minEfiMb} MB), / (ext4 ≥ ${cfg.minRootGb} GB), /home (ext4 ≥ ${cfg.minHomeGb} GB), swap (≥ ${cfg.minSwapGb} GB) y activar LVM o cifrado LUKS.`
          : `💡 Pista (Particiones SMR): modo manual GPT sobre /dev/nvme0n1 con /boot/efi (FAT32 ≥ ${cfg.minEfiMb} MB), / (ext4 ≥ ${cfg.minRootGb} GB) y swap (≥ ${cfg.minSwapGb} GB).`,
        os_account: cfg.requireStrongUserPass
          ? `💡 Pista (Cuenta ASIR): usuario en minúsculas, hostname sin espacios, contraseña ≥ ${cfg.minUserPassLen} caracteres con letras y números, y exigir contraseña al iniciar sesión.`
          : `💡 Pista (Cuenta): introduce tu nombre, hostname sin espacios, usuario en minúsculas y contraseña de al menos ${cfg.minUserPassLen} caracteres.`
      };
      showToast('info', osHints[nextStep.id] || 'Completa el paso activo del asistente SO-Linux.', 5800);
      return;
    }

    if (state.currentView === 'calibration_suite') {
      state.hintsUsed += 1;
      renderAll();
      showToast('info', '💡 Pista (Calibración): ejecuta los 5 tests del Asistente de Calibración Post-Reparación y pulsa Finalizar.', 5000);
      return;
    }

    if (!nextStep) {
      if (phase.id === 'external' && isPhaseComplete(phase)) {
        state.hintsUsed += 1;
        logExamHint('power_on', 'Encendido PSU/POST');
        renderAll();
        showToast('info', state.psuSwitchOn ? 'Pista: pulsa el botón verde "Encender PC (Entrar en UEFI)".' : 'Pista: haz clic primero en el botón azul "Activar interruptor PSU (0 → I)".');
      } else if (phase.id === 'srv_cpd' && isPhaseComplete(phase)) {
        state.hintsUsed += 1;
        logExamHint('power_on', 'Encendido Servidor 2U');
        renderAll();
        showToast('info', 'Pista: pulsa el botón "Encender Servidor 2U (UEFI / RAID / BMC)" en la parte superior derecha.');
      }
      return;
    }

    state.hintsUsed += 1;
    logExamHint(nextStep.id, nextStep.shortLabel);
    state.selectedPartId = nextStep.id;
    state.hintStepId = nextStep.id;
    renderAll();

    const targetDesc = nextStep.ramSlotStep
      ? (state.equipmentId === 'server'
          ? 'en una ranura azul DDR5 ECC (A1 en CPU1 o C1 en CPU2 para equilibrio NUMA)'
          : 'en una ranura gris DDR5 (A2 o B2 para Dual Channel)')
      : `en "${nextStep.target.label}"`;
    showToast('info', `💡 Pista: selecciona "${nextStep.label}" y colócalo ${targetDesc}.`, 5000);
  }

  function resetSimulation(openDifficultyModal = false, keepMode = false) {
    closeAlignWidget();
    closeCableAlignModal();
    stopExamTimer();
    if (!keepMode && openDifficultyModal) {
      state.mode = 'learn';
    }
    state.currentPhaseIndex = 0;
    state.maxReachedPhaseIndex = 0;
    state.completedSteps.clear();
    state.installedRamSlots = [];
    state.currentView = computeActiveView();
    state.selectedPartId = null;
    state.hintStepId = null;
    state.psuSwitchOn = false;
    state.showAirflow = false;
    state.mistakes = 0;
    state.hintsUsed = 0;
    state.startTime = Date.now();
    const examOv = state.mode === 'exam' ? state.exam.overrides : null;
    state.uefi = PCSim.UEFI.createInitialState(state.levelId, examOv, state.equipmentId);
    state.os = PCSim.OSInstaller.createInitialState(state.levelId, examOv, state.equipmentId);
    if (PCSim.PhoneCalibration) state.calibration = PCSim.PhoneCalibration.createInitialState();
    state.exam.mistakesLog = [];
    state.exam.hintsLog = [];
    state.exam.phaseMistakes = {};
    state.exam.lastReport = null;
    document.getElementById('post-modal').classList.remove('active');
    document.getElementById('fpanel-modal').classList.remove('active');
    const cgModal = document.getElementById('connectors-guide-modal');
    if (cgModal) cgModal.classList.remove('active');
    const cpModal = document.getElementById('compat-modal');
    if (cpModal) cpModal.classList.remove('active');

    if (state.mode === 'exam' && !openDifficultyModal) {
      startExamTimer();
    }

    if (openDifficultyModal) {
      renderResumeBanner();
      syncWelcomeLevelUI();
      document.getElementById('difficulty-modal').classList.add('active');
    }
    renderAll();
  }

  function openExploreMode() {
    closeAlignWidget();
    closeCableAlignModal();
    stopExamTimer();
    state.mode = 'explore';
    if (!state.explore) state.explore = PCSim.Explore.createInitialState();
    if (state.equipmentId === 'phone') {
      state.explore.platformFilter = 'phone';
      const phoneItems = PCSim.Explore.getFilteredItems('phone');
      if (phoneItems.length && !phoneItems.some((x) => x.id === state.explore.selectedItemId)) {
        state.explore.selectedItemId = phoneItems[0].id;
        state.explore.selectedHotspotNum = phoneItems[0].hotspots[0] ? phoneItems[0].hotspots[0].num : 1;
        state.explore.visitedIds.add(phoneItems[0].id);
      }
    }
    ['difficulty-modal', 'exam-start-modal', 'post-modal', 'connectors-guide-modal', 'compat-modal', 'bench-modal', 'study-modal'].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.classList.remove('active');
    });
    renderAll();
    showToast('info', 'Modo Explorar activo: haz clic en los puntos numerados y responde las preguntas rápidas.', 4200);
  }

  function openTroubleshootMode() {
    closeAlignWidget();
    closeCableAlignModal();
    stopExamTimer();
    state.mode = 'troubleshoot';
    if (!state.troubleshoot && PCSim.Troubleshoot) state.troubleshoot = PCSim.Troubleshoot.createInitialState();
    ['difficulty-modal', 'exam-start-modal', 'post-modal', 'connectors-guide-modal', 'compat-modal', 'bench-modal', 'study-modal'].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.classList.remove('active');
    });
    renderAll();
    showToast('info', 'Modo Averías activo: enciende el PC, interpreta pitidos POST/LEDs e inspecciona el equipo.', 4200);
  }

  function openPsuCalcMode() {
    closeAlignWidget();
    closeCableAlignModal();
    stopExamTimer();
    state.mode = 'psucalc';
    if (!state.psucalc && PCSim.PsuCalc) state.psucalc = PCSim.PsuCalc.createInitialState();
    ['difficulty-modal', 'exam-start-modal', 'post-modal', 'connectors-guide-modal', 'compat-modal', 'bench-modal', 'study-modal'].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.classList.remove('active');
    });
    renderAll();
    showToast('info', 'Calculadora PSU/SAI activa: analiza raíles +12 V, certificación 80 Plus y autonomía de SAI.', 4200);
  }

  function selectExploreItem(itemId) {
    const item = PCSim.Explore.ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    state.explore.selectedItemId = item.id;
    state.explore.selectedHotspotNum = item.hotspots[0] ? item.hotspots[0].num : 1;
    state.explore.visitedIds.add(item.id);
    state.explore.rotationDeg = 0;
    state.explore.zoomed = false;
    PCSim.Audio.rotate();
    renderAll();
  }

  /**
   * Punto único de re-renderizado global: actualiza barra superior, acordeón lateral,
   * alfombrilla antiestática, tarjeta didáctica y el escenario central (Stage / UEFI / Explorar).
   */
  function renderAll() {
    updateGlobalMetrics();
    renderSidebar();
    renderMat();
    renderLearnPartCard();
    PCSim.Stage.render(state, {
      onTargetInteract: handleTargetInteract,
      onSelectPhoneDirect: (stepId, isDrag) => {
        if (isDrag) {
          // Durante dragstart sobre el escenario, NO destruir hotspotLayer para no cancelar el drag HTML5
          state.selectedPartId = stepId;
          if (state.mode === 'learn') {
            state.inspectedPartId = stepId;
            renderLearnPartCard();
          }
          const tgt = document.querySelector(`#hotspot-layer [data-step-target="${stepId}"]`);
          if (tgt) tgt.classList.add('guide-full', 'hint-flash');
          return;
        }
        selectPart(stepId, false);
      },
      onTogglePsuSwitch: handleTogglePsuSwitch,
      onPowerOnPc: handlePowerOnPc,
      onUefiChanged: () => renderAll(),
      onUefiStepSync: (msg) => syncUefiSteps(msg),
      onUefiError: (msg, stepId) => recordMistake(msg, stepId),
      onUefiSaveAndExit: () => handleUefiSaveAndExit(),
      onOsChanged: () => renderAll(),
      onOsStepSync: (msg) => syncOsSteps(msg),
      onOsError: (msg, stepId) => recordMistake(msg, stepId),
      onOsComplete: () => handleOsComplete(),
      onCalibrationProgress: () => saveLearnSession(),
      onCalibrationComplete: () => handleCalibrationComplete(),
      onExploreChanged: () => renderAll(),
      onTroubleshootChanged: () => renderAll(),
      onPsuCalcChanged: () => renderAll()
    });
    saveLearnSession();
  }

  /** Sincroniza el selector de equipo + nivel, el desplegable de detalles y las etiquetas del lanzador inicial. */
  function syncWelcomeLevelUI() {
    const lvl = getLevel();
    const eq = getEquipment();

    document.querySelectorAll('#equipment-selector .equipment-card').forEach((c) => {
      const isSelected = c.dataset.equipment === state.equipmentId;
      c.classList.toggle('selected', isSelected);
      c.setAttribute('aria-pressed', String(isSelected));
    });

    const levelCards = document.querySelectorAll('#level-selector .level-card');
    levelCards.forEach((c) => {
      const isSelected = c.dataset.level === state.levelId;
      c.classList.toggle('selected', isSelected);
      c.setAttribute('aria-pressed', String(isSelected));
    });

    const detailsName = document.getElementById('level-details-name');
    if (detailsName) detailsName.textContent = lvl.shortName || lvl.name;

    document.querySelectorAll('#level-details-accordion .level-detail-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.dataset.levelDetail === state.levelId);
    });

    const learnTitle = document.getElementById('welcome-learn-title');
    if (learnTitle) {
      learnTitle.textContent = state.equipmentId === 'phone'
        ? 'Montar Smartphone Moderno'
        : state.equipmentId === 'server'
        ? 'Montar Servidor 2U'
        : 'Montar y Aprender';
    }
    const learnSub = document.getElementById('welcome-learn-sub');
    if (learnSub) learnSub.textContent = eq.learnSub;
    const examSub = document.getElementById('welcome-exam-sub');
    if (examSub) examSub.textContent = eq.examSub;

    const examAllowed = eq.allowExam !== false;
    const examTile = document.getElementById('btn-welcome-exam');
    if (examTile) {
      examTile.classList.toggle('exam-disabled', !examAllowed);
      examTile.setAttribute('aria-disabled', String(!examAllowed));
      const cta = examTile.querySelector('.tile-cta');
      if (cta) cta.textContent = examAllowed ? 'Iniciar examen →' : 'Solo PC ATX y Servidor 2U';
    }

    ['welcome-learn-level-chip', 'welcome-exam-level-chip'].forEach((chipId) => {
      const chip = document.getElementById(chipId);
      if (!chip) return;
      if (chipId === 'welcome-exam-level-chip' && !examAllowed) {
        chip.textContent = 'No evaluable en examen';
      } else {
        chip.textContent = `${eq.shortName} · ${lvl.shortName || lvl.name}`;
      }
      chip.classList.remove('fpb', 'smr', 'asir');
      chip.classList.add(state.levelId);
    });
  }

  /* ============== INICIALIZACIÓN Y EVENTOS ============== */
  function initEvents() {
    // Selector de equipo inicial (PC ATX / Servidor Rack 2U)
    document.querySelectorAll('#equipment-selector .equipment-card').forEach((card) => {
      card.addEventListener('click', () => {
        const nextEq = card.dataset.equipment;
        if (nextEq && nextEq !== state.equipmentId) {
          state.equipmentId = nextEq;
          resetSimulation(false, true);
        }
        syncWelcomeLevelUI();
      });
    });

    // Selector compacto de dificultad inicial + sincronización del desplegable y etiquetas
    const levelCards = document.querySelectorAll('#level-selector .level-card');
    levelCards.forEach((card) => {
      card.addEventListener('click', () => {
        state.levelId = card.dataset.level;
        syncWelcomeLevelUI();
      });
    });

    document.getElementById('btn-start-sim').addEventListener('click', () => {
      state.mode = 'learn';
      stopExamTimer();
      document.getElementById('difficulty-modal').classList.remove('active');
      if (!state.startTime) state.startTime = Date.now();
      const phases = getActivePhases();
      if (state.currentPhaseIndex >= phases.length) state.currentPhaseIndex = 0;
      state.currentView = computeActiveView();
      state.uefi = PCSim.UEFI.createInitialState(state.levelId, null, state.equipmentId);
      state.os = PCSim.OSInstaller.createInitialState(state.levelId, null, state.equipmentId);
      ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization', 'uefi_save', 'os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account', 'os_install', 'os_verify'].forEach((id) => state.completedSteps.delete(id));
      renderAll();
      showToast('info', `Modo Aprender (${getEquipment().name} · ${getLevel().shortName}) activado. Empieza por ${phases[0].title}.`);
    });

    document.getElementById('btn-welcome-compat').addEventListener('click', () => {
      if (PCSim.Compatibility) PCSim.Compatibility.open();
    });

    document.getElementById('btn-welcome-explore').addEventListener('click', () => {
      openExploreMode();
    });

    const btnWelcomeTroubleshoot = document.getElementById('btn-welcome-troubleshoot');
    if (btnWelcomeTroubleshoot) {
      btnWelcomeTroubleshoot.addEventListener('click', () => {
        openTroubleshootMode();
      });
    }

    const btnWelcomePsuCalc = document.getElementById('btn-welcome-psucalc');
    if (btnWelcomePsuCalc) {
      btnWelcomePsuCalc.addEventListener('click', () => {
        openPsuCalcMode();
      });
    }

    document.getElementById('btn-welcome-exam').addEventListener('click', () => {
      if (getEquipment().allowExam === false) {
        showToast('info', 'El Smartphone Moderno es solo de práctica y exploración. Selecciona PC Sobremesa ATX o Servidor Rack 2U para hacer el examen.', 5200);
        return;
      }
      document.getElementById('difficulty-modal').classList.remove('active');
      openExamStartModal();
    });

    // Reanudar / descartar sesión guardada en Modo Aprender (Sprint 1)
    document.getElementById('btn-resume-session').addEventListener('click', () => {
      resumeLearnSession();
    });
    document.getElementById('btn-discard-session').addEventListener('click', () => {
      clearLearnSession();
      showToast('info', 'Sesión anterior descartada.');
    });

    // Modo Pizarra Digital / Proyector (Sprint 1) y Modo Daltonismo (Sprint 9)
    document.getElementById('btn-board-mode').addEventListener('click', () => {
      setBoardMode(!state.boardMode);
      showToast('info', state.boardMode ? 'Modo Pizarra Digital activado (mayor tamaño y contraste).' : 'Modo Pizarra Digital desactivado.');
    });
    const cbBtn = document.getElementById('btn-colorblind-mode');
    if (cbBtn) {
      cbBtn.addEventListener('click', () => {
        setColorblindMode(!state.colorblindMode);
        showToast('info', state.colorblindMode ? 'Modo Daltonismo activado: tramas y símbolos añadidos a voltajes, particiones y estados.' : 'Modo Daltonismo desactivado.');
      });
    }

    // Ficha imprimible de Conectores y Voltajes (Sprint 1)
    document.getElementById('btn-print-connectors').addEventListener('click', () => {
      document.body.classList.add('printing-connectors-guide');
      const cleanup = () => {
        document.body.classList.remove('printing-connectors-guide');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(() => window.print(), 60);
      setTimeout(cleanup, 4000);
    });

    // Botones de la barra superior (cambiar equipo o nivel)
    const openSwitcher = () => {
      if (state.mode === 'exam') {
        openExamStartModal();
        return;
      }
      renderResumeBanner();
      syncWelcomeLevelUI();
      document.getElementById('difficulty-modal').classList.add('active');
    };
    const eqBtn = document.getElementById('btn-change-equipment');
    if (eqBtn) eqBtn.addEventListener('click', openSwitcher);
    document.getElementById('btn-change-level').addEventListener('click', openSwitcher);

    document.getElementById('btn-sound').addEventListener('click', (e) => {
      const next = !PCSim.Audio.isEnabled();
      PCSim.Audio.setEnabled(next);
      e.currentTarget.textContent = next ? '🔊' : '🔇';
      e.currentTarget.setAttribute('aria-pressed', String(next));
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      if (state.mode === 'learn') clearLearnSession();
      resetSimulation(false);
      showToast('info', 'Montaje reiniciado desde la Fase 1.');
    });

    document.getElementById('btn-help').addEventListener('click', () => {
      document.getElementById('help-modal').classList.add('active');
    });

    // Botones HUD del escenario
    document.getElementById('btn-compat-challenge').addEventListener('click', () => {
      if (PCSim.Compatibility) PCSim.Compatibility.open();
    });
    const benchBtn = document.getElementById('btn-benchmarks');
    if (benchBtn) {
      benchBtn.addEventListener('click', () => {
        if (state.mode === 'learn' && PCSim.Benchmarks) PCSim.Benchmarks.open(state);
      });
    }
    const studyBtn = document.getElementById('btn-study-hub');
    if (studyBtn) {
      studyBtn.addEventListener('click', () => {
        if (state.mode === 'learn' && PCSim.StudyHub) PCSim.StudyHub.open(state);
      });
    }
    document.getElementById('btn-airflow').addEventListener('click', () => {
      state.showAirflow = !state.showAirflow;
      PCSim.Audio.rotate();
      renderAll();
      if (state.showAirflow) {
        const msg = state.equipmentId === 'phone'
          ? 'Mapa térmico activo: el SoC de 3 nm (74 °C) evapora fluido en la cámara de vapor de cobre hacia el chasis de aluminio (38 °C).'
          : 'Flujo térmico activo: aire frío entra por el frontal/PSU (azul) y sale caliente por atrás/arriba (rojo).';
        showToast('info', msg, 4400);
      }
    });
    document.getElementById('btn-connectors-guide').addEventListener('click', () => openConnectorsGuideModal('all'));
    document.getElementById('btn-hint').addEventListener('click', triggerHint);
    document.getElementById('btn-skip-phase').addEventListener('click', skipCurrentPhase);

    // Acceso y filtros de la Guía de Conectores y Voltajes (Modo Aprender)
    document.getElementById('btn-lpc-open-guide').addEventListener('click', () => openConnectorsGuideModal('all'));
    document.querySelectorAll('#cguide-filters .cguide-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#cguide-filters .cguide-filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderConnectorsGuideGrid(btn.dataset.filter || 'all');
      });
    });

    // Controles de la ruleta de alineación
    document.getElementById('btn-rotate-left').addEventListener('click', () => rotateAlign(-1));
    document.getElementById('btn-rotate-right').addEventListener('click', () => rotateAlign(1));
    document.getElementById('btn-align-install').addEventListener('click', confirmAlignInstall);
    document.getElementById('btn-align-cancel').addEventListener('click', closeAlignWidget);

    // Controles del modal de orientación de cabezal y conector de cables
    document.getElementById('btn-cable-rot-left').addEventListener('click', () => rotateCableAlign(-1));
    document.getElementById('btn-cable-rot-right').addEventListener('click', () => rotateCableAlign(1));
    document.getElementById('btn-cable-connect').addEventListener('click', confirmCableAlignConnect);
    document.getElementById('btn-cable-align-cancel').addEventListener('click', closeCableAlignModal);

    // Tarjeta didáctica del Modo Aprender y Visor 3D
    document.getElementById('btn-lpc-close').addEventListener('click', () => {
      state.inspectedPartId = null;
      renderLearnPartCard();
    });

    document.getElementById('btn-open-3d').addEventListener('click', (e) => {
      const modelId = e.currentTarget.dataset.modelId;
      const detail = PCSim.LEARN_DETAILS && PCSim.LEARN_DETAILS[state.inspectedPartId];
      if (modelId && PCSim.Viewer3D) {
        PCSim.Viewer3D.open(modelId, detail);
      }
    });

    document.getElementById('btn-close-viewer3d').addEventListener('click', () => {
      if (PCSim.Viewer3D) PCSim.Viewer3D.close();
    });

    // Atajos de teclado para la ruleta, Visor 3D, guía de conectores, compatibilidad y tecla F10 en UEFI
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('study-modal')?.classList.contains('active')) {
        if (PCSim.StudyHub) PCSim.StudyHub.close();
        return;
      }
      if (e.key === 'Escape' && document.getElementById('bench-modal')?.classList.contains('active')) {
        if (PCSim.Benchmarks) PCSim.Benchmarks.close();
        return;
      }
      if (e.key === 'Escape' && document.getElementById('compat-modal').classList.contains('active')) {
        if (PCSim.Compatibility) PCSim.Compatibility.close();
        return;
      }
      if (e.key === 'Escape' && document.getElementById('connectors-guide-modal').classList.contains('active')) {
        document.getElementById('connectors-guide-modal').classList.remove('active');
        return;
      }
      if (e.key === 'Escape' && document.getElementById('viewer3d-modal').classList.contains('active')) {
        if (PCSim.Viewer3D) PCSim.Viewer3D.close();
        return;
      }
      if (state.currentView === 'uefi_setup' && e.key === 'F10') {
        e.preventDefault();
        handleUefiSaveAndExit();
        return;
      }
      if (state.pendingCableAlign) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); rotateCableAlign(-1); }
        else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'r') { e.preventDefault(); rotateCableAlign(1); }
        else if (e.key === 'Enter') { e.preventDefault(); confirmCableAlignConnect(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeCableAlignModal(); }
        return;
      }
      if (!state.pendingAlign) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); rotateAlign(-1); }
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'r') { e.preventDefault(); rotateAlign(1); }
      else if (e.key === 'Enter') { e.preventDefault(); confirmAlignInstall(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeAlignWidget(); }
    });

    // Navegación del carrusel de la alfombrilla
    const tray = document.getElementById('mat-tray');
    document.getElementById('btn-mat-prev').addEventListener('click', () => tray.scrollBy({ left: -240, behavior: 'smooth' }));
    document.getElementById('btn-mat-next').addEventListener('click', () => tray.scrollBy({ left: 240, behavior: 'smooth' }));

    // Modos del panel izquierdo: APRENDER / EXAMEN / EXPLORAR
    document.getElementById('btn-mode-learn').addEventListener('click', () => {
      if (state.mode === 'learn') return;
      state.mode = 'learn';
      resetSimulation(false, true);
      showToast('info', 'Has vuelto al Modo Aprender (con pistas e instrucciones).');
    });

    document.getElementById('btn-mode-test').addEventListener('click', () => {
      openExamStartModal();
    });

    // Selector de equipo y nivel dentro del modal de examen
    const examEqBtns = document.querySelectorAll('#exam-equipment-pills .exam-lvl-btn');
    examEqBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        examEqBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.exam.modalEquipment = btn.dataset.examEquipment;
      });
    });

    const examLvlBtns = document.querySelectorAll('#exam-level-pills .exam-lvl-btn');
    examLvlBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        examLvlBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.exam.modalLevel = btn.dataset.examLevel;
        updateExamModalCurriculumPreview(state.exam.modalLevel);
      });
    });

    document.getElementById('exam-start-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('exam-student-name').value.trim();
      const group = document.getElementById('exam-student-group').value.trim();
      if (!name) return;
      startExamSession(name, group, state.exam.modalLevel, state.exam.modalEquipment);
    });

    document.getElementById('btn-mode-explore').addEventListener('click', () => {
      openExploreMode();
    });

    const tsModeBtn = document.getElementById('btn-mode-troubleshoot');
    if (tsModeBtn) {
      tsModeBtn.addEventListener('click', () => openTroubleshootMode());
    }
    const psuModeBtn = document.getElementById('btn-mode-psucalc');
    if (psuModeBtn) {
      psuModeBtn.addEventListener('click', () => openPsuCalcMode());
    }

    // Cierre de modales genéricos
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.closeModal;
        document.getElementById(id).classList.remove('active');
      });
    });

    // Botones del modal POST final
    document.getElementById('btn-post-replay').addEventListener('click', () => {
      resetSimulation(false, true);
      showToast('info', state.mode === 'exam' ? 'Examen reiniciado desde la Fase 1.' : 'Montaje reiniciado desde la Fase 1.');
    });
    document.getElementById('btn-post-level').addEventListener('click', () => resetSimulation(true, false));
    document.getElementById('btn-post-try-exam').addEventListener('click', () => {
      document.getElementById('post-modal').classList.remove('active');
      openExamStartModal();
    });
    document.getElementById('btn-download-pdf').addEventListener('click', () => {
      if (!state.exam.lastReport) return;
      const filename = PCSim.PdfReport.download(state.exam.lastReport);
      showToast('success', `Informe PDF descargado: ${filename} (listo para subir a Moodle).`, 5200);
    });
    document.getElementById('btn-download-csv').addEventListener('click', () => {
      if (!state.exam.lastReport) return;
      const filename = PCSim.PdfReport.downloadCsv(state.exam.lastReport);
      showToast('success', `CSV de Criterios descargado: ${filename} (compatible con Excel / Séneca / verificador.html).`, 5200);
    });
    document.getElementById('btn-copy-summary').addEventListener('click', () => {
      if (!state.exam.lastReport) return;
      const txt = PCSim.PdfReport.buildClipboardSummary(state.exam.lastReport);
      copyTextToClipboard(txt).then(() => {
        showToast('success', 'Resumen de Criterios y token HWSIM copiados al portapapeles.', 4200);
      });
    });
  }

  /** Arranca la aplicación una vez cargado el DOM inicializando UEFI, SO-Linux, Explorar, Pizarra y listeners. */
  document.addEventListener('DOMContentLoaded', () => {
    if (PCSim.SCORM) PCSim.SCORM.init();
    state.uefi = PCSim.UEFI.createInitialState(state.levelId, null, state.equipmentId);
    state.os = PCSim.OSInstaller.createInitialState(state.levelId, null, state.equipmentId);
    if (PCSim.PhoneCalibration) state.calibration = PCSim.PhoneCalibration.createInitialState();
    state.explore = PCSim.Explore.createInitialState();
    if (PCSim.Troubleshoot) state.troubleshoot = PCSim.Troubleshoot.createInitialState();
    if (PCSim.PsuCalc) state.psucalc = PCSim.PsuCalc.createInitialState();
    try {
      if (global.localStorage.getItem(BOARD_STORAGE_KEY) === '1') setBoardMode(true);
      if (global.localStorage.getItem(COLORBLIND_STORAGE_KEY) === '1') setColorblindMode(true);
    } catch (_) { /* noop */ }
    initEvents();
    syncWelcomeLevelUI();
    renderResumeBanner();
    renderAll();
  });
})(window);
