/**
 * ============================================================================
 * js/phone-calibration.js — Suite Visual de Test y Calibración (Fase 8)
 * ============================================================================
 * Banco interactivo y visual de verificación post-montaje del Smartphone Moderno.
 * Muestra un terminal encendido en vivo a la izquierda y el panel de pruebas +
 * telemetría a la derecha: al lanzar cada prueba, la pantalla del teléfono
 * ejecuta una animación técnica específica (barrido OLED 120 Hz + cuadrícula
 * táctil, anillo magnético Qi2 + BMS, malla facial IR 3D de 30.000 puntos,
 * visor triple cámara OIS + barrido láser LiDAR y termografía de cámara de
 * vapor + pulso háptico LRA con vibración + bus USB-C 10 Gbps).
 *
 * API pública (`window.PCSim.PhoneCalibration`):
 *  - `TESTS`, `createInitialState()`, `isComplete(calState)`,
 *    `applyAutoComplete(calState)`, `render(...)`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const TESTS = [
    {
      id: 'cal_display',
      short: 'OLED 120 Hz',
      title: 'Pantalla OLED LTPO 120 Hz y Táctil',
      sub: 'Barrido cromático RGB, negros puros OLED, respuesta táctil y refresco 1–120 Hz.',
      metric: '120 Hz · Delta-E 0,6 · Táctil 100%',
      icon: '🖥️',
      durationMs: 1150
    },
    {
      id: 'cal_battery',
      short: 'Batería + Qi2',
      title: 'Batería 14× 3IP, BMS y Carga Qi2',
      sub: 'Telemetría de celda (3,88 V), 100 % salud, bobina inductiva Qi2 25 W y USB-PD.',
      metric: '3,88 V · 100 % Salud · Qi2 25 W OK',
      icon: '🔋',
      durationMs: 1150
    },
    {
      id: 'cal_biometric',
      short: 'Biometría 3D',
      title: 'Escáner Biométrico 3D (IR + 30.000 pts)',
      sub: 'Proyección infrarroja de profundidad y enlace cifrado con el Enclave del SoC.',
      metric: 'Matriz IR 30.000 pts · Enlazado OK',
      icon: '👤',
      durationMs: 1200
    },
    {
      id: 'cal_cameras',
      short: '3× 48 MP + LiDAR',
      title: 'Triple Cámara 48 MP (OIS) + LiDAR',
      sub: 'Estabilización Sensor-Shift OIS, salto óptico 0,5×/1×/5× y mapa de profundidad ToF.',
      metric: '3× 48 MP · OIS ±0,02° · LiDAR OK',
      icon: '📷',
      durationMs: 1200
    },
    {
      id: 'cal_thermal_io',
      short: 'Térmica + Háptica',
      title: 'Cámara de Vapor, Háptico LRA y USB-C',
      sub: 'Disipación térmica en chasis unibody, impulso háptico <10 ms y enlace 10 Gbps.',
      metric: '29,4 °C · LRA 7,2 ms · USB 10 Gbps',
      icon: '🌡️',
      durationMs: 1200
    }
  ];

  function createInitialState() {
    return {
      completed: {},
      runningId: null,
      activePreviewId: 'cal_display'
    };
  }

  function isComplete(calState) {
    if (!calState || !calState.completed) return false;
    return TESTS.every((t) => !!calState.completed[t.id]);
  }

  function applyAutoComplete(calState) {
    if (!calState) return;
    calState.completed = calState.completed || {};
    calState.runningId = null;
    calState.activePreviewId = 'cal_thermal_io';
    TESTS.forEach((t) => { calState.completed[t.id] = true; });
  }

  /** Renderiza la pantalla interactiva animada del teléfono según el test activo/completado. */
  function buildLiveScreenHtml(previewId, isRunning, isDone, allDone) {
    if (allDone && !isRunning) {
      return `
        <div class="cal-live-scene scene-all-ok">
          <div class="cal-ok-orb">✓</div>
          <strong>TEST COMPLETADO</strong>
          <span>5 / 5 subsistemas calibrados</span>
          <div class="cal-mini-badges">
            <span>OLED 120Hz</span><span>Qi2 25W</span><span>IR 3D</span><span>OIS+LiDAR</span><span>29,4°C</span>
          </div>
        </div>
      `;
    }

    if (previewId === 'cal_display') {
      return `
        <div class="cal-live-scene scene-oled ${isRunning ? 'is-running' : ''} ${isDone ? 'is-done' : ''}">
          <div class="cal-oled-grid">
            ${Array.from({ length: 16 }).map((_, i) => `<span style="animation-delay:${i * 45}ms"></span>`).join('')}
          </div>
          <div class="cal-oled-scanbar"></div>
          <div class="cal-scene-hud">
            <span class="cal-scene-tag">OLED LTPO · 1–120 Hz</span>
            <strong>${isRunning ? 'Escaneando matriz táctil…' : isDone ? '✓ Delta-E 0,6 · 120 Hz OK' : 'Listo para test de panel'}</strong>
          </div>
        </div>
      `;
    }

    if (previewId === 'cal_battery') {
      return `
        <div class="cal-live-scene scene-battery ${isRunning ? 'is-running' : ''} ${isDone ? 'is-done' : ''}">
          <div class="cal-qi2-ring">
            <div class="cal-qi2-pulse"></div>
            <div class="cal-qi2-core">
              <span>⚡</span>
              <strong>${isRunning ? '25 W' : isDone ? '100%' : 'Qi2'}</strong>
            </div>
          </div>
          <div class="cal-batt-bars">
            <div><small>Tensión</small><strong>3,88 V</strong></div>
            <div><small>Ciclos</small><strong>0</strong></div>
            <div><small>BMS</small><strong>${isDone ? 'OK' : isRunning ? 'Sync…' : '—'}</strong></div>
          </div>
          <div class="cal-scene-hud">
            <span class="cal-scene-tag">BATERÍA 14× 3IP · QI2</span>
            <strong>${isRunning ? 'Midiendo bobina Qi2 y BMS…' : isDone ? '✓ Salud 100 % · Qi2 OK' : 'Listo para test energético'}</strong>
          </div>
        </div>
      `;
    }

    if (previewId === 'cal_biometric') {
      return `
        <div class="cal-live-scene scene-bio ${isRunning ? 'is-running' : ''} ${isDone ? 'is-done' : ''}">
          <div class="cal-face-frame">
            <svg viewBox="0 0 120 120" class="cal-face-svg">
              <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(56,189,248,0.35)" stroke-width="2" stroke-dasharray="6 5"/>
              <path d="M40 50 Q45 45 50 50 M70 50 Q75 45 80 50 M60 52 L60 68 M46 78 Q60 88 74 78" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
              <g class="cal-ir-dots" fill="#a78bfa">
                <circle cx="44" cy="40" r="1.8"/><circle cx="60" cy="36" r="1.8"/><circle cx="76" cy="40" r="1.8"/>
                <circle cx="36" cy="58" r="1.8"/><circle cx="52" cy="58" r="1.8"/><circle cx="68" cy="58" r="1.8"/><circle cx="84" cy="58" r="1.8"/>
                <circle cx="44" cy="74" r="1.8"/><circle cx="60" cy="76" r="1.8"/><circle cx="76" cy="74" r="1.8"/>
              </g>
            </svg>
            <div class="cal-ir-beam"></div>
          </div>
          <div class="cal-scene-hud">
            <span class="cal-scene-tag">MATRIZ IR · 30.000 PTS</span>
            <strong>${isRunning ? 'Calibrando profundidad IR…' : isDone ? '✓ Enclave 3D enlazado' : 'Listo para escáner 3D'}</strong>
          </div>
        </div>
      `;
    }

    if (previewId === 'cal_cameras') {
      return `
        <div class="cal-live-scene scene-cam ${isRunning ? 'is-running' : ''} ${isDone ? 'is-done' : ''}">
          <div class="cal-cam-viewfinder">
            <div class="cal-cam-reticle"></div>
            <div class="cal-lidar-sweep"></div>
            <div class="cal-cam-lenses">
              <span class="active">0.5×</span><span class="active">1× 48MP</span><span class="active">5× Tele</span>
            </div>
          </div>
          <div class="cal-scene-hud">
            <span class="cal-scene-tag">SENSOR-SHIFT OIS + LIDAR</span>
            <strong>${isRunning ? 'Alineando OIS y escáner ToF…' : isDone ? '✓ 3× 48 MP + LiDAR OK' : 'Listo para test óptico'}</strong>
          </div>
        </div>
      `;
    }

    return `
      <div class="cal-live-scene scene-thermal ${isRunning ? 'is-running' : ''} ${isDone ? 'is-done' : ''}">
        <div class="cal-thermal-body">
          <div class="cal-thermal-hotspot"></div>
          <div class="cal-thermal-flow"></div>
          <span class="cal-temp-readout">${isRunning ? '48→29°C' : isDone ? '29,4 °C' : 'SoC 3nm'}</span>
        </div>
        <div class="cal-haptic-wave">
          <svg viewBox="0 0 160 34" width="100%" height="26">
            <path d="M4 17 L30 17 L40 5 L50 29 L60 7 L70 27 L80 12 L90 22 L100 17 L156 17" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          </svg>
          <small>LRA &lt;10 ms · USB-C 10 Gbps</small>
        </div>
        <div class="cal-scene-hud">
          <span class="cal-scene-tag">VAPOR + HÁPTICA + USB-C</span>
          <strong>${isRunning ? 'Probando vapor y pulso LRA…' : isDone ? '✓ 29,4 °C · LRA + USB OK' : 'Listo para test térmico'}</strong>
        </div>
      </div>
    `;
  }

  function render(calState, opts, callbacks) {
    const layer = document.getElementById('calibration-layer');
    if (!layer) return;

    const completed = (calState && calState.completed) || {};
    const doneCount = TESTS.filter((t) => !!completed[t.id]).length;
    const pct = Math.round((doneCount / TESTS.length) * 100);
    const allDone = doneCount === TESTS.length;

    const previewId = (calState && (calState.runningId || calState.activePreviewId)) || TESTS[0].id;
    const isRunningAny = !!(calState && calState.runningId);
    const vibratePhone = calState && calState.runningId === 'cal_thermal_io';

    const cardsHtml = TESTS.map((t) => {
      const done = !!completed[t.id];
      const running = calState && calState.runningId === t.id;
      const selected = previewId === t.id;
      return `
        <div class="cal-test-card ${done ? 'done' : ''} ${running ? 'running' : ''} ${selected ? 'selected' : ''}" data-cal-select="${t.id}">
          <div class="cal-test-icon">${t.icon}</div>
          <div class="cal-test-body">
            <strong>${t.title}</strong>
            <span>${done ? t.metric : t.sub}</span>
          </div>
          <div class="cal-test-action">
            ${
              done
                ? '<span class="cal-ok-pill">✓ OK</span>'
                : `<button type="button" class="btn-cal-run" data-cal-id="${t.id}" ${isRunningAny ? 'disabled' : ''}>
                     ${running ? 'Probando…' : '▶ Probar'}
                   </button>`
            }
          </div>
        </div>
      `;
    }).join('');

    layer.innerHTML = `
      <div class="cal-visual-bench">
        <!-- Teléfono interactivo en directo -->
        <div class="cal-device-column">
          <div class="cal-live-phone ${vibratePhone ? 'haptic-shake' : ''}">
            <div class="cal-live-bezel">
              <div class="cal-dynamic-pill"></div>
              ${buildLiveScreenHtml(previewId, isRunningAny, !!completed[previewId], allDone)}
              <div class="cal-home-indicator"></div>
            </div>
          </div>
          <div class="cal-device-caption">
            Pantalla en directo · <strong>Smartphone Moderno</strong>
          </div>
        </div>

        <!-- Panel de diagnóstico y calibración -->
        <div class="cal-panel-column">
          <div class="cal-screen-header">
            <span class="cal-kicker">FASE 8 · TEST VISUAL Y CALIBRACIÓN POST-MONTAJE</span>
            <h3>Banco de Pruebas en Tiempo Real</h3>
            <p>Ejecuta las 5 verificaciones visuales sobre el dispositivo montado para validar todos los módulos antes de finalizar.</p>
            <div class="cal-progress-bar">
              <div class="cal-progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="cal-progress-meta">
              <span>Verificaciones superadas: <strong>${doneCount} / ${TESTS.length}</strong> (${pct}%)</span>
              <span>Nivel: <strong>${(opts && opts.levelLabel) || 'Práctica'}</strong></span>
            </div>
          </div>

          <div class="cal-tests-list">${cardsHtml}</div>

          <div class="cal-footer">
            <button type="button" id="btn-cal-finish" class="cal-finish-btn" ${allDone ? '' : 'disabled'}>
              ${allDone ? '✓ Finalizar práctica y ver resumen de taller' : 'Ejecuta las 5 pruebas visuales para finalizar'}
            </button>
          </div>
        </div>
      </div>
    `;

    layer.querySelectorAll('[data-cal-select]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-cal-run') || isRunningAny) return;
        calState.activePreviewId = card.dataset.calSelect;
        render(calState, opts, callbacks);
      });
    });

    layer.querySelectorAll('.btn-cal-run').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.calId;
        const testSpec = TESTS.find((x) => x.id === id);
        if (!id || !testSpec || calState.runningId || calState.completed[id]) return;
        calState.runningId = id;
        calState.activePreviewId = id;
        if (PCSim.Audio) PCSim.Audio.rotate();
        render(calState, opts, callbacks);
        setTimeout(() => {
          calState.runningId = null;
          calState.completed[id] = true;
          if (PCSim.Audio) PCSim.Audio.snap();
          render(calState, opts, callbacks);
          if (callbacks && callbacks.onProgress) callbacks.onProgress(calState);
        }, testSpec.durationMs || 1100);
      });
    });

    const finBtn = layer.querySelector('#btn-cal-finish');
    if (finBtn) {
      finBtn.addEventListener('click', () => {
        if (!isComplete(calState)) return;
        if (PCSim.Audio && PCSim.Audio.calibrationOk) PCSim.Audio.calibrationOk();
        if (callbacks && callbacks.onComplete) callbacks.onComplete();
      });
    }
  }

  PCSim.PhoneCalibration = {
    TESTS,
    createInitialState,
    isComplete,
    applyAutoComplete,
    render
  };
})(window);
