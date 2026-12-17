/**
 * ============================================================================
 * js/psu-calc.js — Modo Independiente: Calculadora de Potencia PSU, 80 Plus y SAI
 * ============================================================================
 * Herramienta interactiva de dimensionado eléctrico para taller FP (FPB/SMR/ASIR):
 *  - Configurador de componentes reales con desglose por raíles (`+12 V` vs `+5 V / +3,3 V`).
 *  - Margen de picos transitorios ATX 3.1 y recomendación comercial de PSU.
 *  - Simulador de eficiencia 80 Plus (Standard / Bronze / Gold / Platinum): consumo
 *    real en enchufe (AC), calor disipado (W) y coste eléctrico anual estimado (€/año).
 *  - Calculadora de SAI / UPS (`W → VA` según factor de potencia `cos φ`), autonomía
 *    estimada en minutos y recomendación sobre onda senoidal pura + PFC Activo.
 *
 * API pública (`window.PCSim.PsuCalc`):
 *  - `PRESETS`, `createInitialState()`, `applyPreset(state, id)`,
 *    `compute(cfg)`, `render(state, callbacks)`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const CPUS = [
    { id: 'cpu_65', label: 'Gama entrada (i3 / Ryzen 5 65 W)', w12: 65 },
    { id: 'cpu_105', label: 'Gama media (i5 / Ryzen 5X 105 W)', w12: 105 },
    { id: 'cpu_145', label: 'Gama media-alta (i7 / Ryzen 7 145 W)', w12: 145 },
    { id: 'cpu_253', label: 'Alto rendimiento (i9 / Ryzen 9 253 W)', w12: 253 }
  ];

  const GPUS = [
    { id: 'gpu_0', label: 'Gráfica integrada (iGPU · 0 W extra)', w12: 0 },
    { id: 'gpu_135', label: 'Gama media (RTX 4060 / RX 7600 · 135 W)', w12: 135 },
    { id: 'gpu_220', label: 'Gama media-alta (RTX 4070 / RX 7800 XT · 220 W)', w12: 220 },
    { id: 'gpu_320', label: 'Gama alta (RTX 4080 / RX 7900 XTX · 320 W)', w12: 320 },
    { id: 'gpu_450', label: 'Estación / Tope (RTX 4090 / 5090 · 450 W)', w12: 450 }
  ];

  const CERT_80PLUS = [
    { id: 'white', label: '80 Plus Standard', eff: 0.80, badge: '80%', color: '#94a3b8' },
    { id: 'bronze', label: '80 Plus Bronze', eff: 0.85, badge: '85%', color: '#d97706' },
    { id: 'gold', label: '80 Plus Gold', eff: 0.90, badge: '90%', color: '#eab308' },
    { id: 'platinum', label: '80 Plus Platinum', eff: 0.92, badge: '92%', color: '#38bdf8' }
  ];

  const PRESETS = [
    {
      id: 'office_fpb',
      title: 'Oficina / Aula FPB',
      shortTitle: 'PC Oficina FPB',
      desc: 'Equipo ofimático silencioso con iGPU y 1 SSD NVMe.',
      cfg: { cpu: 'cpu_65', gpu: 'gpu_0', ramCount: 2, nvmeCount: 1, sataCount: 0, cooler: 'air', fanCount: 2, cert: 'bronze', pf: 0.6, includeMonitor: true, hoursPerDay: 6, priceKwh: 0.18 }
    },
    {
      id: 'gaming_smr',
      title: 'PC Taller / Gaming SMR',
      shortTitle: 'PC Gaming SMR',
      desc: 'Configuración equilibrada como el equipo del simulador.',
      cfg: { cpu: 'cpu_145', gpu: 'gpu_220', ramCount: 2, nvmeCount: 1, sataCount: 1, cooler: 'air', fanCount: 4, cert: 'gold', pf: 0.7, includeMonitor: true, hoursPerDay: 5, priceKwh: 0.18 }
    },
    {
      id: 'server_asir',
      title: 'Servidor / Virtualización ASIR',
      shortTitle: 'Servidor ASIR',
      desc: 'Alto rendimiento 24/7 con 4× RAM, RAID SATA + NVMe y SAI online.',
      cfg: { cpu: 'cpu_253', gpu: 'gpu_320', ramCount: 4, nvmeCount: 2, sataCount: 2, cooler: 'aio', fanCount: 6, cert: 'platinum', pf: 0.9, includeMonitor: true, hoursPerDay: 14, priceKwh: 0.18 }
    }
  ];

  const PSU_TIERS = [450, 550, 650, 750, 850, 1000, 1200, 1600];
  const SAI_TIERS = [
    { va: 650, batteriesWh: 108 },
    { va: 850, batteriesWh: 108 },
    { va: 1000, batteriesWh: 216 },
    { va: 1500, batteriesWh: 216 },
    { va: 2000, batteriesWh: 324 },
    { va: 3000, batteriesWh: 432 }
  ];

  function createInitialState() {
    return {
      activePresetId: 'gaming_smr',
      ...PRESETS[1].cfg
    };
  }

  function compute(cfg) {
    const cpu = CPUS.find((c) => c.id === cfg.cpu) || CPUS[1];
    const gpu = GPUS.find((g) => g.id === cfg.gpu) || GPUS[1];
    const cert = CERT_80PLUS.find((c) => c.id === cfg.cert) || CERT_80PLUS[2];

    const mobo12 = 22;
    const mobo533 = 20;
    const ramW = (Number(cfg.ramCount) || 2) * 4;
    const nvmeW = (Number(cfg.nvmeCount) || 1) * 6;
    const sata12 = (Number(cfg.sataCount) || 0) * 5;
    const sata5 = (Number(cfg.sataCount) || 0) * 3;
    const cooler12 = cfg.cooler === 'aio' ? 18 : 6;
    const fans12 = (Number(cfg.fanCount) || 3) * 3;
    const usb5 = 12;

    const rail12W = Math.round(cpu.w12 + gpu.w12 + mobo12 + sata12 + cooler12 + fans12);
    const rail533W = Math.round(mobo533 + ramW + nvmeW + sata5 + usb5);
    const totalDcW = rail12W + rail533W;
    const amps12V = +(rail12W / 12).toFixed(1);

    // Margen de seguridad 35% para picos transitorios ATX 3.1 y eficiencia óptima (~50–70% carga)
    const rawRecW = Math.ceil(totalDcW * 1.38);
    const recommendedPsuW = PSU_TIERS.find((t) => t >= rawRecW) || 1600;
    const loadPct = Math.round((totalDcW / recommendedPsuW) * 100);

    // Consumo real AC en enchufe (70% de carga media típica ponderada para coste anual, 100% para pico)
    const peakWallW = Math.round(totalDcW / cert.eff);
    const heatWastedW = peakWallW - totalDcW;
    const avgLoadWallW = Math.round((totalDcW * 0.55) / cert.eff);
    const kwhYear = (avgLoadWallW * (Number(cfg.hoursPerDay) || 5) * 365) / 1000;
    const costYearEur = kwhYear * (Number(cfg.priceKwh) || 0.18);

    // Cálculo SAI / UPS
    const monitorW = cfg.includeMonitor ? 38 : 0;
    const saiLoadW = peakWallW + monitorW;
    const pf = Math.max(0.5, Math.min(1.0, Number(cfg.pf) || 0.7));
    const requiredVa = Math.ceil((saiLoadW / pf) * 1.2);
    const saiTier = SAI_TIERS.find((s) => s.va >= requiredVa) || SAI_TIERS[SAI_TIERS.length - 1];
    // Autonomía aproximada (factor rendimiento inversor 0.82 y descarga real útil 0.75)
    const runtimeMin = Math.max(3, Math.round(((saiTier.batteriesWh * 0.82 * 0.75) / Math.max(40, saiLoadW * 0.75)) * 60));

    return {
      rail12W,
      rail533W,
      totalDcW,
      amps12V,
      recommendedPsuW,
      loadPct,
      cert,
      peakWallW,
      heatWastedW,
      kwhYear: Math.round(kwhYear),
      costYearEur: costYearEur.toFixed(2).replace('.', ','),
      monitorW,
      saiLoadW,
      pf,
      requiredVa,
      saiTier,
      runtimeMin
    };
  }

  PCSim.PsuCalc = {
    PRESETS,
    CPUS,
    GPUS,
    CERT_80PLUS,
    createInitialState,
    compute,

    applyPreset(state, presetId) {
      const p = PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      state.psucalc = { activePresetId: p.id, ...p.cfg };
    },

    render(state, callbacks) {
      const layer = document.getElementById('psucalc-layer');
      if (!layer) return;
      if (!state.psucalc) state.psucalc = createInitialState();
      const cfg = state.psucalc;
      const res = compute(cfg);
      const pct12 = Math.round((res.rail12W / Math.max(1, res.totalDcW)) * 100);
      const pct533 = 100 - pct12;

      layer.classList.remove('hidden');
      layer.innerHTML = `
        <div class="psu-shell">
          <div class="psu-header">
            <div>
              <span class="ts-case-pill">TALLER ELÉCTRICO · ATX 3.1 / 80 PLUS / SAI</span>
              <h2>Calculadora de Potencia PSU, Eficiencia y SAI (UPS)</h2>
            </div>
            <div class="psu-presets">
              ${PRESETS.map((p) => `
                <button type="button" class="psu-preset-btn${cfg.activePresetId === p.id ? ' active' : ''}" data-psu-preset="${p.id}" title="${p.desc}">
                  ${p.shortTitle}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="psu-grid">
            <!-- Panel izquierdo: Configurador de Hardware -->
            <div class="psu-config-card">
              <h3>1. Componentes del equipo</h3>
              <div class="psu-form">
                <label class="psu-field">
                  <span>Procesador (CPU · raíl +12 V)</span>
                  <select id="psu-sel-cpu">
                    ${CPUS.map((c) => `<option value="${c.id}"${cfg.cpu === c.id ? ' selected' : ''}>${c.label}</option>`).join('')}
                  </select>
                </label>

                <label class="psu-field">
                  <span>Tarjeta gráfica (GPU · raíl +12 V)</span>
                  <select id="psu-sel-gpu">
                    ${GPUS.map((g) => `<option value="${g.id}"${cfg.gpu === g.id ? ' selected' : ''}>${g.label}</option>`).join('')}
                  </select>
                </label>

                <div class="psu-row-3">
                  <label class="psu-field">
                    <span>Módulos RAM</span>
                    <select id="psu-sel-ram">
                      ${[1, 2, 4].map((n) => `<option value="${n}"${Number(cfg.ramCount) === n ? ' selected' : ''}>${n}× DDR5</option>`).join('')}
                    </select>
                  </label>
                  <label class="psu-field">
                    <span>SSD NVMe M.2</span>
                    <select id="psu-sel-nvme">
                      ${[0, 1, 2, 3].map((n) => `<option value="${n}"${Number(cfg.nvmeCount) === n ? ' selected' : ''}>${n} unid.</option>`).join('')}
                    </select>
                  </label>
                  <label class="psu-field">
                    <span>Discos SATA</span>
                    <select id="psu-sel-sata">
                      ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}"${Number(cfg.sataCount) === n ? ' selected' : ''}>${n} unid.</option>`).join('')}
                    </select>
                  </label>
                </div>

                <div class="psu-row-2">
                  <label class="psu-field">
                    <span>Refrigeración CPU</span>
                    <select id="psu-sel-cooler">
                      <option value="air"${cfg.cooler === 'air' ? ' selected' : ''}>Disipador por aire (6 W)</option>
                      <option value="aio"${cfg.cooler === 'aio' ? ' selected' : ''}>Líquida AIO 240/360 (18 W)</option>
                    </select>
                  </label>
                  <label class="psu-field">
                    <span>Ventiladores torre: <strong>${cfg.fanCount}</strong></span>
                    <input type="range" id="psu-rng-fans" min="1" max="6" value="${cfg.fanCount}" />
                  </label>
                </div>

                <h3>2. Certificación 80 Plus y Uso</h3>
                <div class="psu-cert-pills">
                  ${CERT_80PLUS.map((c) => `
                    <button type="button" class="psu-cert-btn${cfg.cert === c.id ? ' active' : ''}" data-psu-cert="${c.id}">
                      <strong>${c.label.replace('80 Plus ', '')}</strong>
                      <span>${c.badge}</span>
                    </button>
                  `).join('')}
                </div>

                <div class="psu-row-3">
                  <label class="psu-field">
                    <span>Factor potencia SAI (cos φ)</span>
                    <select id="psu-sel-pf">
                      <option value="0.6"${Number(cfg.pf) === 0.6 ? ' selected' : ''}>0,6 (Doméstico)</option>
                      <option value="0.7"${Number(cfg.pf) === 0.7 ? ' selected' : ''}>0,7 (Oficina)</option>
                      <option value="0.8"${Number(cfg.pf) === 0.8 ? ' selected' : ''}>0,8 (Profesional)</option>
                      <option value="0.9"${Number(cfg.pf) === 0.9 ? ' selected' : ''}>0,9 (Online ASIR)</option>
                    </select>
                  </label>
                  <label class="psu-field">
                    <span>Horas/día</span>
                    <input type="number" id="psu-in-hours" min="1" max="24" value="${cfg.hoursPerDay}" />
                  </label>
                  <label class="psu-field">
                    <span>Tarifa €/kWh</span>
                    <input type="number" id="psu-in-price" min="0.05" max="1" step="0.01" value="${cfg.priceKwh}" />
                  </label>
                </div>

                <label class="psu-check">
                  <input type="checkbox" id="psu-chk-mon"${cfg.includeMonitor ? ' checked' : ''} />
                  <span>Conectar también el monitor LED (+38 W) a las tomas con batería del SAI</span>
                </label>
              </div>
            </div>

            <!-- Panel derecho: Resultados PSU + 80 Plus + SAI -->
            <div class="psu-results-col">
              <div class="psu-kpi-row">
                <div class="psu-kpi primary">
                  <span>PSU RECOMENDADA (ATX 3.1)</span>
                  <strong>${res.recommendedPsuW} W</strong>
                  <small>Carga pico: ${res.totalDcW} W (${res.loadPct}% de la fuente)</small>
                </div>
                <div class="psu-kpi accent">
                  <span>SAI / UPS RECOMENDADO</span>
                  <strong>${res.saiTier.va} VA</strong>
                  <small>Mínimo ${res.requiredVa} VA · Autonomía ~${res.runtimeMin} min</small>
                </div>
              </div>

              <!-- Desglose por raíles -->
              <div class="psu-card-box">
                <div class="psu-box-head">
                  <strong>Desglose de potencia DC por raíles</strong>
                  <span>Intensidad en +12 V: <strong>${res.amps12V} A</strong></span>
                </div>
                <div class="psu-rail-bar" role="img" aria-label="Raíl +12 V ${pct12}% y raíles +5V/+3,3V ${pct533}%">
                  <div class="psu-rail-12" style="width:${pct12}%">+12 V · ${res.rail12W} W (${pct12}%)</div>
                  <div class="psu-rail-533" style="width:${pct533}%">+5V/+3,3V · ${res.rail533W} W</div>
                </div>
                <p class="psu-mini-note">En PCs modernos, más del 80 % de la potencia recae sobre el raíl <strong>+12 V</strong> (CPU y GPU). Comprueba siempre en la etiqueta de la PSU los amperios reales en +12 V.</p>
              </div>

              <!-- Eficiencia 80 Plus -->
              <div class="psu-card-box">
                <div class="psu-box-head">
                  <strong>Eficiencia ${res.cert.label} (${res.cert.badge})</strong>
                  <span>Coste anual aprox.: <strong>${res.costYearEur} €/año</strong> (${res.kwhYear} kWh)</span>
                </div>
                <div class="psu-eff-grid">
                  <div><span>Potencia útil PC (DC)</span><strong>${res.totalDcW} W</strong></div>
                  <div><span>Consumo enchufe (AC)</span><strong>${res.peakWallW} W</strong></div>
                  <div><span>Calor desperdiciado</span><strong class="warn">${res.heatWastedW} W</strong></div>
                </div>
              </div>

              <!-- Nota didáctica SAI -->
              <div class="psu-card-box sai-tip-box">
                <div class="sai-tip-layout">
                  <img src="assets/parts/ups_sai.png" alt="Unidad SAI / UPS interactiva" class="sai-thumb" draggable="false" />
                  <div>
                    <strong>🔋 Dimensionado del SAI: <code>VA = W / cos φ</code></strong>
                    <p>
                      Carga protegida: <strong>${res.saiLoadW} W</strong> (${res.peakWallW} W PC AC${res.monitorW ? ` + ${res.monitorW} W monitor` : ''}).
                      Con factor de potencia <code>${res.pf}</code> y margen de seguridad del 20 %, necesitas al menos <strong>${res.requiredVa} VA</strong> → elige un SAI de <strong>${res.saiTier.va} VA</strong>.
                      Para fuentes con <strong>PFC Activo</strong>, prioriza SAIs de <em>onda senoidal pura</em> (especialmente en servidores ASIR).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      const notify = () => {
        if (callbacks && callbacks.onPsuCalcChanged) callbacks.onPsuCalcChanged();
      };

      layer.querySelectorAll('[data-psu-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.applyPreset(state, btn.dataset.psuPreset);
          if (PCSim.Audio) PCSim.Audio.rotate();
          notify();
        });
      });

      const bindSel = (id, key, asNum = false) => {
        const el = layer.querySelector(`#${id}`);
        if (!el) return;
        el.addEventListener('change', () => {
          cfg.activePresetId = 'custom';
          cfg[key] = asNum ? Number(el.value) : el.value;
          notify();
        });
      };
      bindSel('psu-sel-cpu', 'cpu', false);
      bindSel('psu-sel-gpu', 'gpu', false);
      bindSel('psu-sel-ram', 'ramCount', true);
      bindSel('psu-sel-nvme', 'nvmeCount', true);
      bindSel('psu-sel-sata', 'sataCount', true);
      bindSel('psu-sel-cooler', 'cooler', false);
      bindSel('psu-sel-pf', 'pf', true);

      const fanRng = layer.querySelector('#psu-rng-fans');
      if (fanRng) {
        fanRng.addEventListener('change', () => {
          cfg.activePresetId = 'custom';
          cfg.fanCount = Number(fanRng.value);
          notify();
        });
      }

      layer.querySelectorAll('[data-psu-cert]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cfg.activePresetId = 'custom';
          cfg.cert = btn.dataset.psuCert;
          if (PCSim.Audio) PCSim.Audio.rotate();
          notify();
        });
      });

      const hrsIn = layer.querySelector('#psu-in-hours');
      if (hrsIn) {
        hrsIn.addEventListener('change', () => {
          cfg.hoursPerDay = Math.max(1, Math.min(24, Number(hrsIn.value) || 5));
          notify();
        });
      }
      const priceIn = layer.querySelector('#psu-in-price');
      if (priceIn) {
        priceIn.addEventListener('change', () => {
          cfg.priceKwh = Math.max(0.05, Math.min(1, Number(priceIn.value) || 0.18));
          notify();
        });
      }
      const monChk = layer.querySelector('#psu-chk-mon');
      if (monChk) {
        monChk.addEventListener('change', () => {
          cfg.includeMonitor = monChk.checked;
          notify();
        });
      }
    }
  };
})(window);
