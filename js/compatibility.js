/**
 * ============================================================================
 * js/compatibility.js — Reto de Compatibilidad Hardware (Actividad Didáctica)
 * ============================================================================
 * Módulo 100 % estático y offline que presenta 6 configuraciones realistas de
 * presupuesto/taller donde exactamente un componente es incompatible con el
 * resto del equipo (socket CPU/placa, DDR4 vs DDR5, potencia PSU insuficiente,
 * factor de forma caja/placa, protocolo M.2 SATA vs NVMe y anclaje/TDP cooler).
 *
 * El alumnado debe:
 *  1) Identificar cuál de los componentes del presupuesto produce el conflicto.
 *  2) Elegir el recambio compatible entre 3 opciones técnicas reales.
 *
 * API pública (`window.PCSim.Compatibility`):
 *  - `CASES`: array de los 6 retos técnicos.
 *  - `open()`: abre el modal `#compat-modal` e inicializa el reto.
 *  - `close()`: cierra `#compat-modal`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const CASES = [
    {
      id: 'compat_socket',
      title: 'Caso 1 · Incompatibilidad de Socket CPU / Placa Base',
      context: 'Un cliente trae este presupuesto para montar un equipo de oficina avanzada y edición. Detecta el componente incompatible y sustitúyelo:',
      parts: [
        { role: 'Placa Base', name: 'MSI MAG B760 Tomahawk WiFi (Socket LGA 1700 · DDR5)' },
        { role: 'Procesador', name: 'AMD Ryzen 5 7600X (Socket AM5 · 6 núcleos)', faulty: true },
        { role: 'Memoria RAM', name: 'Corsair Vengeance 32 GB (2×16) DDR5-6000' },
        { role: 'Fuente PSU', name: 'Seasonic Focus GX-750 (750W · 80+ Gold)' }
      ],
      question: '¿Qué procesador es compatible con esta placa base MSI B760 (LGA 1700)?',
      options: [
        { label: 'Intel Core i5-14600K (Socket LGA 1700)', ok: true },
        { label: 'AMD Ryzen 7 7800X3D (Socket AM5)', ok: false },
        { label: 'AMD Ryzen 5 5600X (Socket AM4)', ok: false }
      ],
      explain: 'Una placa base con chipset Intel B760 usa socket LGA 1700 y solo admite procesadores Intel Core de 12ª, 13ª y 14ª generación; nunca CPUs AMD AM4/AM5.'
    },
    {
      id: 'compat_ram',
      title: 'Caso 2 · Estándar de Memoria RAM (DDR4 vs DDR5)',
      context: 'Equipo destinado a aula de SMR para virtualización básica. Uno de los componentes no encajará físicamente en la placa base:',
      parts: [
        { role: 'Placa Base', name: 'ASUS TUF Gaming B650-PLUS WiFi (AM5 · 4× DIMM DDR5)' },
        { role: 'Procesador', name: 'AMD Ryzen 5 7600 (Socket AM5)' },
        { role: 'Memoria RAM', name: 'Kingston Fury Beast 32 GB (2×16) DDR4-3200 CL16', faulty: true },
        { role: 'Almacenamiento', name: 'WD Black SN850X 1 TB M.2 NVMe PCIe 4.0' }
      ],
      question: '¿Qué kit de memoria debes elegir para activar Dual Channel en esta placa B650?',
      options: [
        { label: 'Kit 32 GB (2×16) DDR5-6000 UDIMM (288 pines DDR5)', ok: true },
        { label: '1 módulo 32 GB DDR4-3600 SO-DIMM (portátil)', ok: false },
        { label: 'Kit 32 GB (2×16) DDR3-1600 UDIMM', ok: false }
      ],
      explain: 'La plataforma AM5 soporta exclusivamente memoria DDR5 UDIMM. La muesca física, el voltaje (1,1 V JEDEC) y el controlador de DDR5 son incompatibles con DDR4 y SO-DIMM.'
    },
    {
      id: 'compat_psu',
      title: 'Caso 3 · Potencia y Conectores de la Fuente (PSU)',
      context: 'Estación de trabajo para diseño 3D e IA local. Revisa si la alimentación es adecuada para los picos de consumo de la GPU:',
      parts: [
        { role: 'Procesador', name: 'Intel Core i7-14700K (TDP turbo hasta 253 W)' },
        { role: 'Tarjeta Gráfica', name: 'NVIDIA GeForce RTX 4070 Super (220 W · 12V-2x6 / 2×PCIe 8p)' },
        { role: 'Placa Base', name: 'Gigabyte Z790 AORUS Elite AX (ATX · DDR5)' },
        { role: 'Fuente PSU', name: 'Fuente genérica 450 W sin conector PCIe 8-pin', faulty: true }
      ],
      question: '¿Qué fuente de alimentación garantiza estabilidad, protecciones y conectores modernos?',
      options: [
        { label: 'Fuente 750 W / 850 W · 80 Plus Gold · ATX 3.1 (con 12V-2x6 y PCIe 6+2)', ok: true },
        { label: 'Fuente 400 W 80 Plus White usando adaptadores Molex a PCIe', ok: false },
        { label: 'Fuente SFX 300 W para equipos compactos de oficina', ok: false }
      ],
      explain: 'Un conjunto i7 + RTX 4070 Super requiere al menos 700–750 W reales de buena calidad (ATX 3.0/3.1) con conectores nativos PCIe / 12V-2x6; usar 450 W genérica provoca apagones o daños.'
    },
    {
      id: 'compat_formfactor',
      title: 'Caso 4 · Factor de Forma (Placa ATX vs Chasis)',
      context: 'El alumno ha elegido una torre muy compacta para ahorrar espacio en el escritorio, pero hay un problema físico de dimensiones:',
      parts: [
        { role: 'Placa Base', name: 'ASUS Prime Z790-P (Formato ATX · 305 × 244 mm)', faulty: true },
        { role: 'Caja / Torre', name: 'Chasis compacto Mini-ITX (admite placas hasta 170 × 170 mm)' },
        { role: 'Almacenamiento', name: 'Samsung 990 Pro 1 TB M.2 2280 NVMe' },
        { role: 'Memoria RAM', name: 'G.Skill Ripjaws S5 32 GB DDR5-6000' }
      ],
      question: 'Si el cliente quiere conservar esa caja Mini-ITX compacta, ¿qué placa base cabe realmente?',
      options: [
        { label: 'Placa base formato Mini-ITX (170 × 170 mm)', ok: true },
        { label: 'Placa base formato E-ATX (305 × 330 mm)', ok: false },
        { label: 'Placa base formato Micro-ATX (244 × 244 mm)', ok: false }
      ],
      explain: 'El factor de forma del chasis limita el tamaño máximo de la placa: una caja Mini-ITX (170×170 mm) no puede alojar placas Micro-ATX, ATX ni E-ATX.'
    },
    {
      id: 'compat_m2',
      title: 'Caso 5 · Ranura M.2 NVMe y Longitud Física',
      context: 'Un servidor pequeño de prácticas ASIR lleva una placa doméstica estándar con ranura M.2 2280 exclusiva PCIe NVMe:',
      parts: [
        { role: 'Placa Base', name: 'MSI B650M Mortar (M.2_1 solo PCIe NVMe · soporte 2260/2280)' },
        { role: 'SSD Principal', name: 'SSD M.2 2280 SATA III (B+M Key · protocolo SATA)', faulty: true },
        { role: 'Procesador', name: 'AMD Ryzen 7 7700 (AM5 · 65 W)' },
        { role: 'Fuente PSU', name: 'be quiet! Pure Power 12 M 650W (80+ Gold)' }
      ],
      question: '¿Qué unidad M.2 funcionará correctamente y aprovechará el bus PCIe de la ranura M.2_1?',
      options: [
        { label: 'SSD M.2 2280 NVMe PCIe 4.0 x4 (M-Key)', ok: true },
        { label: 'SSD M.2 22110 empresarial de 110 mm de largo', ok: false },
        { label: 'Disco duro mecánico 3.5" conectado directamente al M.2', ok: false }
      ],
      explain: 'En muchas placas modernas la ranura M.2 principal conectada a la CPU solo admite protocolo PCIe NVMe (no M.2 SATA) y una longitud máxima estándar de 80 mm (2280).'
    },
    {
      id: 'compat_cooler',
      title: 'Caso 6 · Refrigeración y Capacidad Térmica (TDP)',
      context: 'Equipo de alto rendimiento para compilar y virtualizar con varios contenedores simultáneos:',
      parts: [
        { role: 'Procesador', name: 'Intel Core i9-14900K (consumo bajo carga > 250 W)' },
        { role: 'Placa Base', name: 'ASUS ROG Strix Z790-F Gaming WiFi (LGA 1700)' },
        { role: 'Disipador CPU', name: 'Disipador básico de aluminio perfil bajo (TDP máx. 65 W · sin anclaje LGA 1700)', faulty: true },
        { role: 'Fuente PSU', name: 'Corsair RM1000e (1000 W · ATX 3.1 · 80+ Gold)' }
      ],
      question: '¿Qué solución de refrigeración es adecuada para evitar sobrecalentamiento (thermal throttling)?',
      options: [
        { label: 'Doble torre con heatpipes o Refrigeración Líquida AIO 280/360 mm compatible con LGA 1700', ok: true },
        { label: 'Dejar la CPU sin disipador y subir al 100 % el ventilador trasero', ok: false },
        { label: 'Disipador pasivo sin ventilador diseñado para CPUs de 35 W', ok: false }
      ],
      explain: 'La refrigeración debe ser compatible tanto mecánicamente (kit de anclaje LGA 1700 / AM5) como térmicamente (capacidad de disipación superior a los vatios reales de la CPU).'
    }
  ];

  const COMPAT_STORAGE_KEY = 'hwsim_compat_v1';

  function loadSolved() {
    try {
      const raw = global.localStorage.getItem(COMPAT_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch (_) { /* noop */ }
    return new Set();
  }

  function saveSolved(setObj) {
    try {
      global.localStorage.setItem(COMPAT_STORAGE_KEY, JSON.stringify(Array.from(setObj)));
    } catch (_) { /* noop */ }
  }

  let currentIdx = 0;
  let pickedPartIdx = null;
  let pickedOptionIdx = null;
  let solvedIds = loadSolved();
  let mistakes = 0;

  function render() {
    const body = document.getElementById('compat-body');
    if (!body) return;
    const c = CASES[currentIdx];
    const isSolved = solvedIds.has(c.id);
    const faultyIdx = c.parts.findIndex((p) => p.faulty);
    const allSolved = solvedIds.size === CASES.length;

    const tabsHtml = CASES.map((item, i) => {
      const done = solvedIds.has(item.id);
      return `<button type="button" class="compat-tab${i === currentIdx ? ' active' : ''}${done ? ' done' : ''}" data-compat-idx="${i}">
        ${done ? '✓ ' : ''}${i + 1}
      </button>`;
    }).join('');

    const partsHtml = c.parts.map((pt, i) => {
      const selected = pickedPartIdx === i;
      const showFault = isSolved && pt.faulty;
      const showWrongPick = selected && !pt.faulty;
      return `
        <button type="button" class="compat-part-btn${selected ? ' selected' : ''}${showFault ? ' is-faulty' : ''}${showWrongPick ? ' is-wrong' : ''}" data-part-idx="${i}"${isSolved ? ' disabled' : ''}>
          <span class="compat-part-role">${pt.role}</span>
          <strong>${pt.name}</strong>
          <span class="compat-part-tag">${showFault ? '⚠ Incompatible' : selected && pt.faulty ? '✓ Detectado' : 'Seleccionar'}</span>
        </button>
      `;
    }).join('');

    const showStep2 = pickedPartIdx === faultyIdx || isSolved;
    const optionsHtml = showStep2
      ? `
        <div class="compat-step2">
          <h4>Paso 2 · ${c.question}</h4>
          <div class="compat-options">
            ${c.options.map((opt, idx) => {
              const cls = isSolved && opt.ok ? ' ok' : (pickedOptionIdx === idx && !opt.ok ? ' wrong' : '');
              return `<button type="button" class="compat-opt-btn${cls}" data-opt-idx="${idx}"${isSolved ? ' disabled' : ''}>${opt.label}</button>`;
            }).join('')}
          </div>
        </div>
      `
      : '';

    let feedbackHtml = '';
    if (isSolved) {
      feedbackHtml = `<div class="compat-feedback ok"><strong>✓ ¡Correcto!</strong> ${c.explain}</div>`;
    } else if (pickedPartIdx !== null && pickedPartIdx !== faultyIdx) {
      feedbackHtml = `<div class="compat-feedback err"><strong>⚠ Ese componente es correcto.</strong> Revisa las especificaciones técnicas del resto de piezas del presupuesto (socket, DDR, potencia, formato o bus).</div>`;
    } else if (pickedOptionIdx !== null && !c.options[pickedOptionIdx]?.ok) {
      feedbackHtml = `<div class="compat-feedback err"><strong>⚠ Recambio incompatible.</strong> Comprueba de nuevo la especificación exacta que requiere este equipo.</div>`;
    }

    body.innerHTML = `
      <div class="compat-top-strip">
        <div class="compat-tabs">${tabsHtml}</div>
        <div class="compat-score">Resueltos: <strong>${solvedIds.size}/${CASES.length}</strong> · Errores: <strong>${mistakes}</strong></div>
      </div>

      ${allSolved ? `
        <div class="compat-complete-banner">
          <strong>🎉 ¡Reto de Compatibilidad superado (${CASES.length}/${CASES.length})!</strong>
          <span>Dominas la detección de sockets, generaciones RAM, potencia PSU, factores de forma, M.2 NVMe y refrigeración.</span>
        </div>
      ` : ''}

      <div class="compat-case-head">
        <h3>${c.title}</h3>
        <p>${c.context}</p>
      </div>

      <div class="compat-step1">
        <h4>Paso 1 · Haz clic en el componente incompatible del presupuesto:</h4>
        <div class="compat-parts-grid">${partsHtml}</div>
      </div>

      ${optionsHtml}
      ${feedbackHtml}

      <div class="compat-footer">
        <button type="button" id="compat-prev" class="os-btn-sec"${currentIdx === 0 ? ' disabled' : ''}>← Caso anterior</button>
        <button type="button" id="compat-reset" class="os-btn-sec">↺ Reiniciar reto</button>
        <button type="button" id="compat-next" class="os-btn-primary"${currentIdx === CASES.length - 1 ? ' disabled' : ''}>Siguiente caso →</button>
      </div>
    `;

    bindEvents(body, c, faultyIdx);
  }

  function bindEvents(body, c, faultyIdx) {
    body.querySelectorAll('[data-compat-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentIdx = Number(btn.dataset.compatIdx);
        pickedPartIdx = null;
        pickedOptionIdx = null;
        if (PCSim.Audio) PCSim.Audio.rotate();
        render();
      });
    });

    body.querySelectorAll('[data-part-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.partIdx);
        pickedPartIdx = idx;
        pickedOptionIdx = null;
        if (idx === faultyIdx) {
          if (PCSim.Audio) PCSim.Audio.snap();
        } else {
          mistakes += 1;
          if (PCSim.Audio) PCSim.Audio.error();
        }
        render();
      });
    });

    body.querySelectorAll('[data-opt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.optIdx);
        pickedOptionIdx = idx;
        if (c.options[idx] && c.options[idx].ok) {
          solvedIds.add(c.id);
          saveSolved(solvedIds);
          if (PCSim.Audio) PCSim.Audio.phaseComplete();
        } else {
          mistakes += 1;
          if (PCSim.Audio) PCSim.Audio.error();
        }
        render();
      });
    });

    const prev = body.querySelector('#compat-prev');
    const next = body.querySelector('#compat-next');
    const reset = body.querySelector('#compat-reset');
    if (prev) prev.addEventListener('click', () => { if (currentIdx > 0) { currentIdx -= 1; pickedPartIdx = null; pickedOptionIdx = null; render(); } });
    if (next) next.addEventListener('click', () => { if (currentIdx < CASES.length - 1) { currentIdx += 1; pickedPartIdx = null; pickedOptionIdx = null; render(); } });
    if (reset) reset.addEventListener('click', () => { currentIdx = 0; pickedPartIdx = null; pickedOptionIdx = null; solvedIds.clear(); saveSolved(solvedIds); mistakes = 0; render(); });
  }

  PCSim.Compatibility = {
    CASES,
    getSolvedCount() {
      return solvedIds.size;
    },
    open() {
      render();
      const modal = document.getElementById('compat-modal');
      if (modal) modal.classList.add('active');
    },
    close() {
      const modal = document.getElementById('compat-modal');
      if (modal) modal.classList.remove('active');
    }
  };
})(window);
