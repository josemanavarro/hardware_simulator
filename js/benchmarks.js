/**
 * ============================================================================
 * js/benchmarks.js — Monitor de Sensores, Temperaturas y Benchmarks (Solo Aprender)
 * ============================================================================
 * Laboratorio visual educativo accesible ÚNICAMENTE en Modo Aprender (nunca en
 * Modo Examen y sin añadir pasos obligatorios al montaje).
 * Incluye 3 comparativas interactivas con gráficos SVG:
 *  1. Memoria RAM: Dual Channel (A2/B2) vs Single Channel (ancho de banda y latencia),
 *     reflejando además las ranuras realmente instaladas en el montaje actual.
 *  2. Almacenamiento: SSD M.2 NVMe PCIe 4.0 vs SSD SATA 2.5" vs HDD mecánico
 *     (lectura secuencial MB/s y tiempo de arranque de SO-Linux).
 *  3. Sensores y Refrigeración: Disipador por aire vs Líquida AIO 240 mm +
 *     conmutador de flujo de aire óptimo/obstruido y curva térmica frente a 95 °C.
 *
 * API pública (`window.PCSim.Benchmarks`): `open(state)`, `close()`, `render()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  let ui = {
    tab: 'ram',        // 'ram' | 'storage' | 'thermal'
    cooler: 'air',     // 'air' | 'aio'
    badAirflow: false,
    ramSlots: []
  };

  function getThermalProfile(cooler, badAirflow) {
    const base = cooler === 'aio'
      ? { name: 'Refrigeración Líquida AIO 240 mm', idle: 31, load: 64, gpu: 63, noise: 34, curve: [31, 44, 53, 59, 62, 64, 64] }
      : { name: 'Disipador Torre por Aire (4 heatpipes)', idle: 35, load: 74, gpu: 67, noise: 38, curve: [35, 52, 63, 70, 73, 74, 74] };
    if (!badAirflow) return base;
    return {
      name: `${base.name} (Flujo obstruido)`,
      idle: base.idle + 9,
      load: Math.min(97, base.load + 21),
      gpu: Math.min(91, base.gpu + 16),
      noise: base.noise + 9,
      curve: base.curve.map((t, i) => Math.min(98, t + 9 + i * 2.2))
    };
  }

  function renderThermalSvg(prof) {
    // Coordenadas: X 48..480 (0s..180s), Y 160..20 (20°C..105°C)
    const mapX = (idx) => 48 + idx * 72;
    const mapY = (temp) => 160 - ((temp - 20) / 85) * 140;
    const pts = prof.curve.map((t, i) => `${mapX(i).toFixed(1)},${mapY(t).toFixed(1)}`).join(' ');
    const throttleY = mapY(95).toFixed(1);
    const strokeCol = prof.load >= 90 ? '#ef4444' : prof.load >= 76 ? '#f59e0b' : '#38bdf8';

    return `
      <svg viewBox="0 0 510 190" class="bench-svg" role="img" aria-label="Curva de temperatura CPU en prueba de estrés">
        <rect x="0" y="0" width="510" height="190" rx="8" fill="#0b1322" stroke="#1e293b"/>
        <!-- Rejilla horizontal -->
        ${[30, 50, 70, 90].map((t) => `
          <line x1="48" y1="${mapY(t).toFixed(1)}" x2="485" y2="${mapY(t).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3,4"/>
          <text x="40" y="${(mapY(t) + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="9" font-family="monospace">${t}°</text>
        `).join('')}

        <!-- Línea de Thermal Throttling 95 °C -->
        <line x1="48" y1="${throttleY}" x2="485" y2="${throttleY}" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="6,4"/>
        <text x="480" y="${(Number(throttleY) - 4).toFixed(1)}" text-anchor="end" fill="#fca5a5" font-size="8.5" font-weight="700">⚠ Límite Thermal Throttling (95 °C)</text>

        <!-- Curva temperatura -->
        <polyline points="${pts}" fill="none" stroke="${strokeCol}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        ${prof.curve.map((t, i) => `
          <circle cx="${mapX(i).toFixed(1)}" cy="${mapY(t).toFixed(1)}" r="4" fill="${strokeCol}" stroke="#0b1322" stroke-width="1.5"/>
          <text x="${mapX(i).toFixed(1)}" y="177" text-anchor="middle" fill="#64748b" font-size="8.5">${i * 30}s</text>
        `).join('')}
        <text x="${mapX(6).toFixed(1)}" y="${(mapY(prof.curve[6]) - 8).toFixed(1)}" text-anchor="end" fill="${strokeCol}" font-size="10.5" font-weight="700">${Math.round(prof.curve[6])} °C</text>
      </svg>
    `;
  }

  function renderRamTab() {
    const slots = ui.ramSlots || [];
    const isDual = slots.includes('A2') && slots.includes('B2');
    const hasTwo = slots.length >= 2;
    const statusBanner = isDual
      ? `<div class="bench-status ok">✓ Tu montaje actual usa <strong>Dual Channel (A2 + B2)</strong>: rendimiento de memoria al 100 %.</div>`
      : hasTwo
      ? `<div class="bench-status warn">⚠ Tu montaje actual tiene los módulos en <strong>${slots.join(' + ')} (Single Channel)</strong>: pierdes casi la mitad del ancho de banda.</div>`
      : `<div class="bench-status info">ℹ Monta los 2 módulos DDR5 en las ranuras <strong>A2 y B2</strong> durante la Fase 2 para activar Dual Channel.</div>`;

    return `
      ${statusBanner}
      <div class="bench-cards-grid">
        <div class="bench-card">
          <h4>Ancho de banda de memoria (GB/s · más es mejor)</h4>
          <div class="bench-bar-row">
            <span>Dual Channel (A2/B2 · 128 bits)</span>
            <div class="bench-track"><div class="bench-fill ok" style="width:96%">78,4 GB/s</div></div>
          </div>
          <div class="bench-bar-row">
            <span>Single Channel (A1/A2 · 64 bits)</span>
            <div class="bench-track"><div class="bench-fill warn" style="width:51%">41,2 GB/s</div></div>
          </div>
          <p class="bench-note">Colocar los 2 módulos en <strong>A2 y B2</strong> permite que el controlador de memoria de la CPU acceda a ambos canales en paralelo, duplicando el bus efectivo.</p>
        </div>

        <div class="bench-card">
          <h4>Latencia y rendimiento en aula / juegos</h4>
          <div class="bench-bar-row">
            <span>Latencia Dual Channel (menor es mejor)</span>
            <div class="bench-track"><div class="bench-fill ok" style="width:62%">62 ns</div></div>
          </div>
          <div class="bench-bar-row">
            <span>Latencia Single Channel</span>
            <div class="bench-track"><div class="bench-fill warn" style="width:78%">78 ns</div></div>
          </div>
          <div class="bench-kpi-mini">
            <div><span>Compilación / VMs</span><strong>+28 % más rápido</strong></div>
            <div><span>Mínimos 1 % FPS</span><strong>+34 % estabilidad</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderStorageTab() {
    return `
      <div class="bench-cards-grid">
        <div class="bench-card">
          <h4>Lectura secuencial (MB/s · más es mejor)</h4>
          <div class="bench-bar-row">
            <span>SSD M.2 NVMe PCIe 4.0 ×4</span>
            <div class="bench-track"><div class="bench-fill ok" style="width:98%">6.800 MB/s</div></div>
          </div>
          <div class="bench-bar-row">
            <span>SSD SATA 2.5" (6 Gb/s)</span>
            <div class="bench-track"><div class="bench-fill info" style="width:18%">540 MB/s</div></div>
          </div>
          <div class="bench-bar-row">
            <span>HDD Mecánico 3.5" 7200 RPM</span>
            <div class="bench-track"><div class="bench-fill warn" style="width:9%">160 MB/s</div></div>
          </div>
          <p class="bench-note">Un SSD NVMe se conecta directo a líneas <strong>PCIe</strong> de la CPU/chipset sin pasar por el cuello de botella SATA III (limitado a ~600 MB/s teóricos).</p>
        </div>

        <div class="bench-card">
          <h4>Tiempo de arranque de SO-Linux 24.04 (segundos · menos es mejor)</h4>
          <div class="bench-bar-row">
            <span>NVMe PCIe 4.0 (/dev/nvme0n1)</span>
            <div class="bench-track"><div class="bench-fill ok" style="width:18%">9 s</div></div>
          </div>
          <div class="bench-bar-row">
            <span>SSD SATA 2.5" (/dev/sda)</span>
            <div class="bench-track"><div class="bench-fill info" style="width:42%">22 s</div></div>
          </div>
          <div class="bench-bar-row">
            <span>HDD 3.5" mecánico</span>
            <div class="bench-track"><div class="bench-fill warn" style="width:96%">54 s</div></div>
          </div>
          <p class="bench-note">Por eso en Fase 9 (SO-Linux) el sistema operativo y la partición raíz <code>/</code> se instalan en <code>/dev/nvme0n1</code>, dejando el SATA para datos o copias.</p>
        </div>
      </div>
    `;
  }

  function renderThermalTab() {
    const prof = getThermalProfile(ui.cooler, ui.badAirflow);
    const throttling = prof.load >= 95;
    return `
      <div class="bench-thermal-controls">
        <div class="bench-seg">
          <button type="button" class="bench-seg-btn${ui.cooler === 'air' ? ' active' : ''}" data-bench-cooler="air">🌀 Disipador por Aire</button>
          <button type="button" class="bench-seg-btn${ui.cooler === 'aio' ? ' active' : ''}" data-bench-cooler="aio">💧 Líquida AIO 240 mm</button>
        </div>
        <label class="bench-toggle">
          <input type="checkbox" id="bench-chk-airflow"${ui.badAirflow ? ' checked' : ''} />
          <span>Simular flujo de aire obstruido (polvo / cables mal ordenados)</span>
        </label>
      </div>

      <div class="bench-thermal-grid">
        <div class="bench-card">
          <h4>Curva térmica CPU en carga sostenida (180 s)</h4>
          ${renderThermalSvg(prof)}
        </div>
        <div class="bench-card">
          <h4>Sensores en tiempo real (HWMonitor)</h4>
          <div class="bench-sensors">
            <div class="sensor-row"><span>CPU Reposo (Idle)</span><strong>${prof.idle} °C</strong></div>
            <div class="sensor-row"><span>CPU Carga 100 %</span><strong class="${prof.load >= 90 ? 'danger' : prof.load >= 75 ? 'warn' : 'ok'}">${prof.load} °C</strong></div>
            <div class="sensor-row"><span>GPU Carga 100 %</span><strong class="${prof.gpu >= 82 ? 'warn' : 'ok'}">${prof.gpu} °C</strong></div>
            <div class="sensor-row"><span>Nivel sonoro</span><strong>${prof.noise} dBA</strong></div>
            <div class="sensor-row"><span>Estado térmico</span><strong class="${throttling ? 'danger' : 'ok'}">${throttling ? '⚠ THERMAL THROTTLING' : '✓ Sin estrangulamiento'}</strong></div>
          </div>
          <p class="bench-note">${throttling
            ? 'Al superar 95 °C, la CPU reduce drásticamente su frecuencia (throttling) para no dañarse. Ordenar cables y limpiar filtros frontales baja 15–20 °C.'
            : 'La refrigeración líquida AIO ofrece ~10 °C menos en carga sostenida y menor ruido, pero un buen disipador de aire bien ventilado es muy fiable y sin riesgo de bomba.'}</p>
        </div>
      </div>
    `;
  }

  PCSim.Benchmarks = {
    open(state) {
      ui.ramSlots = (state && Array.isArray(state.installedRamSlots)) ? state.installedRamSlots.slice() : [];
      const modal = document.getElementById('bench-modal');
      if (!modal) return;
      this.render();
      modal.classList.add('active');
      if (PCSim.Audio) PCSim.Audio.rotate();
    },

    close() {
      const modal = document.getElementById('bench-modal');
      if (modal) modal.classList.remove('active');
    },

    render() {
      const body = document.getElementById('bench-body');
      if (!body) return;
      const content = ui.tab === 'ram'
        ? renderRamTab()
        : ui.tab === 'storage'
        ? renderStorageTab()
        : renderThermalTab();

      body.innerHTML = `
        <div class="bench-tabs" role="tablist">
          <button type="button" class="bench-tab-btn${ui.tab === 'ram' ? ' active' : ''}" data-bench-tab="ram">🧠 RAM: Dual vs Single Channel</button>
          <button type="button" class="bench-tab-btn${ui.tab === 'storage' ? ' active' : ''}" data-bench-tab="storage">💾 Almacenamiento: NVMe vs SATA vs HDD</button>
          <button type="button" class="bench-tab-btn${ui.tab === 'thermal' ? ' active' : ''}" data-bench-tab="thermal">🌡 Temperaturas: Aire vs AIO</button>
        </div>
        <div class="bench-content">${content}</div>
      `;

      body.querySelectorAll('[data-bench-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.tab = btn.dataset.benchTab;
          if (PCSim.Audio) PCSim.Audio.rotate();
          this.render();
        });
      });

      body.querySelectorAll('[data-bench-cooler]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.cooler = btn.dataset.benchCooler;
          if (PCSim.Audio) PCSim.Audio.rotate();
          this.render();
        });
      });

      const chkAir = body.querySelector('#bench-chk-airflow');
      if (chkAir) {
        chkAir.addEventListener('change', () => {
          ui.badAirflow = chkAir.checked;
          this.render();
        });
      }
    }
  };
})(window);
