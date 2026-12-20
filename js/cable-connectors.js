/**
 * ============================================================================
 * js/cable-connectors.js — Catálogo y renderizados SVG detallados de conectores
 * ============================================================================
 * Proporciona tanto el paso intermedio de inspección y orientación de cables
 * (`#cable-align-modal`) como la guía eléctrica y de señales del Modo Aprender
 * (`#connectors-guide-modal` y `#learn-part-card`).
 *
 * Cada entrada de `CONNECTORS[stepId]` declara:
 *  - Metadatos de orientación (`initialAngle`, `correctAngle`, `stepDeg: 90`).
 *  - Guía mecánica (`keyFeature`, `errorHint`).
 *  - Ficha eléctrica y de señal (`electrical`: rol `power` | `data` | `mixed`,
 *    ubicación, pines, voltajes, nota de potencia, señales de datos y resumen).
 *  - Dos funciones puras de renderizado SVG calibradas en `viewBox="0 0 220 220"`
 *    centradas en `(110, 110)` con gradientes únicos por instancia (`nextUid()`):
 *      • `renderSocket()`: aspecto hiperdetallado del conector/puerto fijo del equipo.
 *      • `renderPlug()`: aspecto hiperdetallado del cabezal del cable (vista de acople).
 *
 * API pública (`window.PCSim.CableConnectors`):
 *  - `POWER_RAILS`: resumen didáctico de los 6 raíles de tensión ATX.
 *  - `has(stepId)`, `get(stepId)`, `listIds()`, `listAll()`.
 *
 * Orden de carga: tras `phases.js` y antes de `app.js`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  let svgUidCounter = 0;
  /** Prefijo único por invocación para evitar colisiones de IDs en `<defs>` SVG. */
  function nextUid() {
    svgUidCounter += 1;
    return `cc${svgUidCounter}_`;
  }

  /* --------------------------------------------------------------------------
   * Biblioteca de materiales, gradientes y fondos reutilizables (220x220)
   * -------------------------------------------------------------------------- */

  /** Genera `<defs>` compartidos con materiales realistas (oro, acero, ABS, PCB, vidrio). */
  function sharedDefs(p) {
    return `<defs>
      <linearGradient id="${p}pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#18222f"/>
        <stop offset="50%" stop-color="#111822"/>
        <stop offset="100%" stop-color="#0b1018"/>
      </linearGradient>
      <linearGradient id="${p}metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#64748b"/>
        <stop offset="28%" stop-color="#334155"/>
        <stop offset="52%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
      <linearGradient id="${p}chrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f1f5f9"/>
        <stop offset="30%" stop-color="#94a3b8"/>
        <stop offset="68%" stop-color="#cbd5e1"/>
        <stop offset="100%" stop-color="#475569"/>
      </linearGradient>
      <linearGradient id="${p}gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="35%" stop-color="#eab308"/>
        <stop offset="75%" stop-color="#ca8a04"/>
        <stop offset="100%" stop-color="#854d0e"/>
      </linearGradient>
      <linearGradient id="${p}brass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#fde047"/>
        <stop offset="45%" stop-color="#d97706"/>
        <stop offset="100%" stop-color="#78350f"/>
      </linearGradient>
      <linearGradient id="${p}plastic" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="18%" stop-color="#1e293b"/>
        <stop offset="82%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#070b12"/>
      </linearGradient>
      <linearGradient id="${p}rubber" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2b3441"/>
        <stop offset="45%" stop-color="#171d26"/>
        <stop offset="100%" stop-color="#0a0d12"/>
      </linearGradient>
      <linearGradient id="${p}blueabs" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3b82f6"/>
        <stop offset="30%" stop-color="#1d4ed8"/>
        <stop offset="100%" stop-color="#1e3a8a"/>
      </linearGradient>
      <linearGradient id="${p}redcbl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ef4444"/>
        <stop offset="50%" stop-color="#b91c1c"/>
        <stop offset="100%" stop-color="#7f1d1d"/>
      </linearGradient>
      <linearGradient id="${p}ivory" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="55%" stop-color="#cbd5e1"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </linearGradient>
      <linearGradient id="${p}clear" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="rgba(241,245,249,0.52)"/>
        <stop offset="40%" stop-color="rgba(148,163,184,0.16)"/>
        <stop offset="70%" stop-color="rgba(226,232,240,0.32)"/>
        <stop offset="100%" stop-color="rgba(15,23,42,0.45)"/>
      </linearGradient>
      <filter id="${p}sh" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#000000" flood-opacity="0.58"/>
      </filter>
    </defs>`;
  }

  /** Fondo realista de placa base PCB negro mate con pistas de cobre, vías y componentes SMD. */
  function pcbBackdrop(p, silkTop, silkBottom = '') {
    return `
      <rect x="6" y="6" width="208" height="208" rx="14" fill="url(#${p}pcb)" stroke="#334155" stroke-width="2"/>
      <rect x="11" y="11" width="198" height="198" rx="10" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
      <!-- Pistas de cobre y vías metalizadas -->
      <g stroke="#243449" stroke-width="1.4" fill="none" opacity="0.9">
        <path d="M 16 42 H 48 L 58 52 H 162 L 172 42 H 204"/>
        <path d="M 16 48 H 45 L 55 58 H 165 L 175 48 H 204"/>
        <path d="M 16 172 H 54 L 64 162 H 156 L 166 172 H 204"/>
        <path d="M 16 178 H 50 L 60 168 H 160 L 170 178 H 204"/>
        <path d="M 32 16 V 64 L 40 72 V 148 L 32 156 V 204"/>
        <path d="M 188 16 V 64 L 180 72 V 148 L 188 156 V 204"/>
      </g>
      <!-- Pads/vías doradas y componentes SMD -->
      <g>
        <circle cx="24" cy="24" r="5" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.8"/>
        <circle cx="24" cy="24" r="2" fill="#090d14"/>
        <circle cx="196" cy="24" r="5" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.8"/>
        <circle cx="196" cy="24" r="2" fill="#090d14"/>
        <circle cx="24" cy="196" r="5" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.8"/>
        <circle cx="24" cy="196" r="2" fill="#090d14"/>
        <circle cx="196" cy="196" r="5" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.8"/>
        <circle cx="196" cy="196" r="2" fill="#090d14"/>
        <!-- Resistencias / condensadores SMD decorativos -->
        <rect x="20" y="96" width="8" height="4" rx="0.8" fill="#a16207" stroke="#cbd5e1" stroke-width="0.7"/>
        <rect x="20" y="106" width="8" height="4" rx="0.8" fill="#1e293b" stroke="#cbd5e1" stroke-width="0.7"/>
        <rect x="192" y="96" width="8" height="4" rx="0.8" fill="#a16207" stroke="#cbd5e1" stroke-width="0.7"/>
        <rect x="192" y="106" width="8" height="4" rx="0.8" fill="#1e293b" stroke="#cbd5e1" stroke-width="0.7"/>
      </g>
      ${silkTop ? `<text x="110" y="26" text-anchor="middle" fill="#e2e8f0" font-family="Consolas, monospace" font-size="10.8" font-weight="700" letter-spacing="0.9">${silkTop}</text>` : ''}
      ${silkBottom ? `<text x="110" y="202" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="9.5" font-weight="700" letter-spacing="0.5">${silkBottom}</text>` : ''}
    `;
  }

  /** Fondo metálico cepillado para chapa I/O trasera, bracket de GPU o carcasa PSU/SSD. */
  function metalPanelBackdrop(p, labelTop, labelBottom = '', dark = false) {
    const innerFill = dark ? '#1a222d' : '#26303d';
    return `
      <rect x="6" y="6" width="208" height="208" rx="14" fill="url(#${p}metal)" stroke="#64748b" stroke-width="2"/>
      <rect x="14" y="14" width="192" height="192" rx="9" fill="${innerFill}" stroke="#475569" stroke-width="1.4"/>
      <!-- Líneas sutiles de aluminio cepillado -->
      <g stroke="rgba(255,255,255,0.05)" stroke-width="1">
        <line x1="18" y1="42" x2="202" y2="42"/>
        <line x1="18" y1="68" x2="202" y2="68"/>
        <line x1="18" y1="152" x2="202" y2="152"/>
        <line x1="18" y1="178" x2="202" y2="178"/>
      </g>
      <!-- Remaches / tornillos de esquina -->
      <g fill="#475569" stroke="#94a3b8" stroke-width="0.9">
        <circle cx="24" cy="24" r="3.4"/><circle cx="196" cy="24" r="3.4"/>
        <circle cx="24" cy="196" r="3.4"/><circle cx="196" cy="196" r="3.4"/>
      </g>
      ${labelTop ? `<text x="110" y="32" text-anchor="middle" fill="#f1f5f9" font-family="Consolas, monospace" font-size="10.8" font-weight="700" letter-spacing="0.7">${labelTop}</text>` : ''}
      ${labelBottom ? `<text x="110" y="198" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="9.5" font-weight="700" letter-spacing="0.4">${labelBottom}</text>` : ''}
    `;
  }

  /** Etiqueta discreta serigrafiada en la carcasa del cabezal. */
  function plugBadge(label, x = 110, y = 198, color = '#94a3b8') {
    return `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-family="Consolas, monospace" font-size="9.2" font-weight="800" letter-spacing="0.5">${label}</text>`;
  }

  /**
   * Cavidad Molex Mini-Fit Jr (ATX 24p, EPS 8p, PCIe 8p) con paredes biseladas,
   * sombra interior y pin macho dorado (zócalo) o terminal hembra de horquilla (cabezal).
   */
  function molexCell(p, x, y, size, shape, mode, isEmpty = false) {
    const ch = size * 0.34;
    const outerFill = isEmpty ? '#070b12' : mode === 'socket' ? '#0d131d' : '#182230';
    const wallStroke = isEmpty ? '#334155' : mode === 'socket' ? '#64748b' : '#94a3b8';

    let outer = '';
    let inner = '';
    const ins = Math.max(1.3, size * 0.13);
    const ix = x + ins;
    const iy = y + ins;
    const isz = size - ins * 2;
    const ich = isz * 0.34;

    if (shape === 'S') {
      outer = `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="1.6" fill="${outerFill}" stroke="${wallStroke}" stroke-width="1.25"/>`;
      inner = `<rect x="${ix}" y="${iy}" width="${isz}" height="${isz}" rx="1" fill="#05080f"/>`;
    } else {
      const pts = `${x},${y} ${x + size},${y} ${x + size},${y + size - ch} ${x + size - ch},${y + size} ${x + ch},${y + size} ${x},${y + size - ch}`;
      const ipts = `${ix},${iy} ${ix + isz},${iy} ${ix + isz},${iy + isz - ich} ${ix + isz - ich},${iy + isz} ${ix + ich},${iy + isz} ${ix},${iy + isz - ich}`;
      outer = `<polygon points="${pts}" fill="${outerFill}" stroke="${wallStroke}" stroke-width="1.25" stroke-linejoin="round"/>`;
      inner = `<polygon points="${ipts}" fill="#05080f" stroke="rgba(148,163,184,0.22)" stroke-width="0.6" stroke-linejoin="round"/>`;
    }

    if (isEmpty) {
      return outer + inner + `<line x1="${x + 2.5}" y1="${y + 2.5}" x2="${x + size - 2.5}" y2="${y + size - 2.5}" stroke="#475569" stroke-width="1"/>`;
    }

    const cx = x + size / 2;
    const cy = y + size / 2;
    if (mode === 'socket') {
      // Pin macho metálico biselado centrado en la cavidad del zócalo
      const pw = Math.max(3.2, size * 0.28);
      return outer + inner + `
        <rect x="${cx - pw / 2}" y="${cy - pw / 2}" width="${pw}" height="${pw}" rx="0.7" fill="url(#${p}gold)" stroke="#fef08a" stroke-width="0.6"/>
        <rect x="${cx - pw * 0.25}" y="${cy - pw * 0.25}" width="${pw * 0.5}" height="${pw * 0.5}" fill="#fffbeb" opacity="0.75"/>
      `;
    }

    // Terminal hembra metálico (dos láminas de contacto abrazando el hueco)
    const tw = Math.max(4.4, size * 0.42);
    return outer + inner + `
      <rect x="${cx - tw / 2}" y="${cy - tw / 2}" width="${tw}" height="${tw}" rx="1.1" fill="#090d14" stroke="url(#${p}gold)" stroke-width="1.25"/>
      <line x1="${cx - tw * 0.34}" y1="${cy}" x2="${cx + tw * 0.34}" y2="${cy}" stroke="#fde047" stroke-width="0.8" opacity="0.8"/>
    `;
  }

  /* --------------------------------------------------------------------------
   * Renderizadores detallados de los 14 conectores y cabezales
   * -------------------------------------------------------------------------- */

  /** 1. ATX 24 pines (20+4) — vertical, clip lateral DERECHO. */
  const ATX24_LEFT = ['S', 'D', 'D', 'S', 'D', 'S', 'D', 'D', 'S', 'S', 'D', 'D'];
  const ATX24_RIGHT = ['D', 'S', 'S', 'D', 'S', 'D', 'S', 'S', 'D', 'D', 'S', 'S'];

  function renderAtx24Socket() {
    const p = nextUid();
    const x0 = 90;
    const y0 = 36;
    const sz = 11.2;
    const gap = 1.6;
    let cells = '';
    for (let r = 0; r < 12; r++) {
      const cy = y0 + r * (sz + gap);
      cells += molexCell(p, x0 + 4, cy, sz, ATX24_LEFT[r], 'socket', false);
      cells += molexCell(p, x0 + 4 + sz + gap, cy, sz, ATX24_RIGHT[r], 'socket', r === 7);
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, 'ATX_24P', '24-PIN MAIN PWR')}
      <g filter="url(#${p}sh)">
        <!-- Saliente de enganche derecho moldeado con rampa -->
        <rect x="123" y="92" width="14" height="40" rx="2.8" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="1.5"/>
        <polygon points="124,99 135,104 135,120 124,125" fill="url(#${p}chrome)"/>
        <line x1="126" y1="112" x2="134" y2="112" stroke="#1e293b" stroke-width="1.2"/>
        <!-- Carcasa exterior biselada del zócalo 24p -->
        <rect x="86" y="31" width="40" height="160" rx="5" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2"/>
        <rect x="89" y="34" width="34" height="154" rx="3" fill="#0a0f18" stroke="#334155" stroke-width="1"/>
        ${cells}
      </g>
      <!-- Marcas de pin 1 y pin 24 en serigrafía -->
      <polygon points="78,39 83,42 78,45" fill="#facc15"/>
      <text x="72" y="45" text-anchor="end" fill="#cbd5e1" font-family="Consolas, monospace" font-size="8.5" font-weight="700">1</text>
      <text x="72" y="185" text-anchor="end" fill="#94a3b8" font-family="Consolas, monospace" font-size="8.5" font-weight="700">12</text>
    </svg>`;
  }

  function renderAtx24Plug() {
    const p = nextUid();
    const x0 = 90;
    const y0 = 36;
    const sz = 11.2;
    const gap = 1.6;
    let cells = '';
    for (let r = 0; r < 12; r++) {
      const cy = y0 + r * (sz + gap);
      cells += molexCell(p, x0 + 4, cy, sz, ATX24_LEFT[r], 'plug', false);
      cells += molexCell(p, x0 + 4 + sz + gap, cy, sz, ATX24_RIGHT[r], 'plug', r === 7);
    }
    // Hilos mallados saliendo ligeramente detrás del cabezal (colores discretos de referencia ATX)
    const wireColors = ['#f97316', '#f97316', '#1e293b', '#ef4444', '#1e293b', '#ef4444', '#64748b', '#a855f7', '#eab308', '#eab308', '#f97316', '#ef4444'];
    let wires = '';
    for (let r = 0; r < 12; r++) {
      const wy = y0 + 5 + r * (sz + gap);
      wires += `<rect x="78" y="${wy - 2.4}" width="10" height="4.8" rx="2" fill="${wireColors[r]}" opacity="0.82"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Hilos mallados saliendo por el lateral trasero -->
        ${wires}
        <!-- Palanca / clip de seguridad lateral DERECHO con estrías de pulgar -->
        <path d="M 124 88 H 143 C 147 88 150 92 150 97 V 127 C 150 132 147 136 143 136 H 124 Z" fill="url(#${p}plastic)" stroke="#38bdf8" stroke-width="1.8"/>
        <rect x="130" y="96" width="13" height="32" rx="2.5" fill="url(#${p}blueabs)" stroke="#93c5fd" stroke-width="1"/>
        <g stroke="#e0f2fe" stroke-width="1.1" opacity="0.85">
          <line x1="133" y1="103" x2="140" y2="103"/>
          <line x1="133" y1="109" x2="140" y2="109"/>
          <line x1="133" y1="115" x2="140" y2="115"/>
          <line x1="133" y1="121" x2="140" y2="121"/>
        </g>
        <!-- Carcasa cabezal 20+4 con relieve -->
        <rect x="86" y="31" width="40" height="160" rx="5" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="2"/>
        <!-- Muesca real de división 20 + 4 pines -->
        <rect x="85" y="161" width="42" height="3.2" fill="#070b12"/>
        <line x1="86" y1="162.6" x2="126" y2="162.6" stroke="#38bdf8" stroke-width="1.3" stroke-dasharray="3 2"/>
        ${cells}
      </g>
      <text x="64" y="112" text-anchor="middle" fill="#cbd5e1" font-family="Consolas, monospace" font-size="9.2" font-weight="800" transform="rotate(-90 64 112)">ATX 20+4 PIN</text>
    </svg>`;
  }

  /** 2. CPU EPS 8 pines (4+4) — horizontal, pestaña ARRIBA. */
  const EPS_TOP = ['D', 'S', 'S', 'D'];
  const EPS_BOT = ['S', 'D', 'D', 'S'];

  function renderEps8Socket() {
    const p = nextUid();
    const x0 = 64;
    const y0 = 90;
    const sz = 20;
    const gap = 3;
    let cells = '';
    for (let c = 0; c < 4; c++) {
      const cx = x0 + c * (sz + gap);
      cells += molexCell(p, cx, y0, sz, EPS_TOP[c], 'socket');
      cells += molexCell(p, cx, y0 + sz + gap, sz, EPS_BOT[c], 'socket');
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, 'CPU_PWR1', 'EPS12V 8-PIN (+12V)')}
      <g filter="url(#${p}sh)">
        <!-- Saliente de enganche superior metálico/plástico -->
        <rect x="88" y="69" width="44" height="14" rx="3" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="1.6"/>
        <rect x="95" y="73" width="30" height="6" rx="1.5" fill="url(#${p}chrome)"/>
        <!-- Cuerpo moldeado del zócalo EPS -->
        <rect x="55" y="81" width="110" height="61" rx="6" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2.2"/>
        <rect x="59" y="85" width="102" height="53" rx="3.5" fill="#090e17" stroke="#334155" stroke-width="1"/>
        ${cells}
      </g>
    </svg>`;
  }

  function renderEps8Plug() {
    const p = nextUid();
    const x0 = 64;
    const y0 = 90;
    const sz = 20;
    const gap = 3;
    let cells = '';
    for (let c = 0; c < 4; c++) {
      const cx = x0 + c * (sz + gap);
      cells += molexCell(p, cx, y0, sz, EPS_TOP[c], 'plug');
      cells += molexCell(p, cx, y0 + sz + gap, sz, EPS_BOT[c], 'plug');
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Mazo de hilos amarillo (+12V) y negro (GND) asomando detrás -->
        <g opacity="0.88">
          <rect x="68" y="140" width="10" height="14" rx="3" fill="#eab308"/>
          <rect x="82" y="140" width="10" height="14" rx="3" fill="#1e293b" stroke="#475569" stroke-width="0.8"/>
          <rect x="96" y="140" width="10" height="14" rx="3" fill="#eab308"/>
          <rect x="114" y="140" width="10" height="14" rx="3" fill="#1e293b" stroke="#475569" stroke-width="0.8"/>
          <rect x="128" y="140" width="10" height="14" rx="3" fill="#eab308"/>
          <rect x="142" y="140" width="10" height="14" rx="3" fill="#1e293b" stroke="#475569" stroke-width="0.8"/>
        </g>
        <!-- Clip doble superior (4+4) con estrías antideslizantes -->
        <path d="M 85 82 V 62 C 85 57 89 55 94 55 H 126 C 131 55 135 57 135 62 V 82 Z" fill="url(#${p}plastic)" stroke="#f59e0b" stroke-width="1.8"/>
        <rect x="94" y="62" width="32" height="13" rx="2.5" fill="url(#${p}gold)"/>
        <g stroke="#78350f" stroke-width="1.1">
          <line x1="100" y1="65" x2="100" y2="72"/>
          <line x1="106" y1="65" x2="106" y2="72"/>
          <line x1="114" y1="65" x2="114" y2="72"/>
          <line x1="120" y1="65" x2="120" y2="72"/>
        </g>
        <!-- Carcasa 4+4 pines -->
        <rect x="55" y="81" width="110" height="61" rx="6" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="2.2"/>
        <!-- Costura central 4 + 4 -->
        <rect x="108.5" y="80" width="3" height="63" fill="#070b12"/>
        <line x1="110" y1="56" x2="110" y2="142" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 2"/>
        ${cells}
      </g>
      ${plugBadge('CPU · EPS 4+4', 110, 174, '#fcd34d')}
    </svg>`;
  }

  /** 3. GPU PCIe 8 pines (6+2) — horizontal, pestaña ARRIBA desplazada sobre bloque de 6p. */
  const PCIE_TOP = ['S', 'D', 'D', 'D'];
  const PCIE_BOT = ['D', 'D', 'S', 'D'];

  function renderPcie8Socket() {
    const p = nextUid();
    const x0 = 64;
    const y0 = 90;
    const sz = 20;
    const gap = 3;
    let cells = '';
    for (let c = 0; c < 4; c++) {
      const cx = x0 + c * (sz + gap);
      cells += molexCell(p, cx, y0, sz, PCIE_TOP[c], 'socket');
      cells += molexCell(p, cx, y0 + sz + gap, sz, PCIE_BOT[c], 'socket');
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'GPU · PCIe 8-PIN', 'AUX +12V · 150W', true)}
      <!-- Aletas de disipación visibles tras el zócalo de la GPU -->
      <g stroke="#334155" stroke-width="2" opacity="0.55">
        <line x1="28" y1="56" x2="192" y2="56"/>
        <line x1="28" y1="62" x2="192" y2="62"/>
        <line x1="28" y1="162" x2="192" y2="162"/>
        <line x1="28" y1="168" x2="192" y2="168"/>
      </g>
      <g filter="url(#${p}sh)">
        <!-- Saliente superior sobre bloque principal de 6 pines -->
        <rect x="75" y="69" width="44" height="14" rx="3" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="1.6"/>
        <rect x="82" y="73" width="30" height="6" rx="1.5" fill="url(#${p}chrome)"/>
        <!-- Zócalo GPU -->
        <rect x="55" y="81" width="110" height="61" rx="6" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2.2"/>
        <rect x="59" y="85" width="102" height="53" rx="3.5" fill="#090e17" stroke="#334155" stroke-width="1"/>
        ${cells}
      </g>
    </svg>`;
  }

  function renderPcie8Plug() {
    const p = nextUid();
    const x0 = 64;
    const y0 = 90;
    const sz = 20;
    const gap = 3;
    let cells = '';
    for (let c = 0; c < 4; c++) {
      const cx = x0 + c * (sz + gap);
      cells += molexCell(p, cx, y0, sz, PCIE_TOP[c], 'plug');
      cells += molexCell(p, cx, y0 + sz + gap, sz, PCIE_BOT[c], 'plug');
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Cables mallados negros/azules saliendo por detrás -->
        <g opacity="0.88">
          <rect x="68" y="140" width="10" height="14" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="0.9"/>
          <rect x="82" y="140" width="10" height="14" rx="3" fill="#0f172a" stroke="#475569" stroke-width="0.9"/>
          <rect x="96" y="140" width="10" height="14" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="0.9"/>
          <rect x="114" y="140" width="10" height="14" rx="3" fill="#0f172a" stroke="#475569" stroke-width="0.9"/>
          <rect x="139" y="140" width="11" height="14" rx="3" fill="#0284c7" stroke="#93c5fd" stroke-width="0.9"/>
        </g>
        <!-- Clip superior desplazado sobre los 6 pines -->
        <path d="M 73 82 V 62 C 73 57 77 55 82 55 H 112 C 117 55 121 57 121 62 V 82 Z" fill="url(#${p}plastic)" stroke="#38bdf8" stroke-width="1.8"/>
        <rect x="82" y="62" width="30" height="13" rx="2.5" fill="url(#${p}blueabs)"/>
        <g stroke="#e0f2fe" stroke-width="1.1">
          <line x1="88" y1="65" x2="88" y2="72"/>
          <line x1="94" y1="65" x2="94" y2="72"/>
          <line x1="100" y1="65" x2="100" y2="72"/>
          <line x1="106" y1="65" x2="106" y2="72"/>
        </g>
        <!-- Carcasa 6+2 -->
        <rect x="55" y="81" width="110" height="61" rx="6" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="2.2"/>
        <!-- División visible 6 + 2 -->
        <rect x="131.5" y="80" width="3" height="63" fill="#070b12"/>
        <line x1="133" y1="80" x2="133" y2="143" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>
        ${cells}
      </g>
      ${plugBadge('GPU · PCIe 6+2', 110, 174, '#7dd3fc')}
    </svg>`;
  }

  /** 4. Alimentación SATA (15 pines agrupados en 3x5 con muesca en L a la izquierda). */
  function renderSataPowerSocket() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 15; i++) {
      const px = 54 + i * 7.8;
      // Pines de precarga ligeramente más largos en estándar SATA (pines 4, 7, 10, 13)
      const h = (i % 3 === 0) ? 9.5 : 8;
      pins += `<rect x="${px}" y="105" width="4.4" height="${h}" rx="0.8" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'SSD 2.5" · SATA PWR', '15-PIN POWER (L-KEY)', true)}
      <g filter="url(#${p}sh)">
        <!-- Cavidad del conector en el borde del SSD -->
        <rect x="24" y="84" width="172" height="52" rx="6" fill="#070b12" stroke="#64748b" stroke-width="2.2"/>
        <rect x="28" y="88" width="164" height="44" rx="4" fill="#0b111b" stroke="#334155" stroke-width="1.2"/>
        <!-- Lengüeta plástica moldeada en L (brazo vertical a la IZQUIERDA hacia abajo) -->
        <path d="M 38 97 H 180 V 117 H 50 V 128 H 38 Z" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="40" y1="99" x2="178" y2="99" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderSataPowerPlug() {
    const p = nextUid();
    let contacts = '';
    for (let i = 0; i < 15; i++) {
      const px = 54 + i * 7.8;
      contacts += `<rect x="${px}" y="106" width="4.4" height="5.5" rx="0.6" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Cinta plana de 5 hilos (+3.3V naranja, GND, +5V rojo, GND, +12V amarillo) saliendo arriba -->
        <g opacity="0.88">
          <rect x="52" y="70" width="18" height="14" rx="2.5" fill="#f97316"/>
          <rect x="74" y="70" width="18" height="14" rx="2.5" fill="#1e293b" stroke="#475569" stroke-width="0.9"/>
          <rect x="96" y="70" width="18" height="14" rx="2.5" fill="#ef4444"/>
          <rect x="118" y="70" width="18" height="14" rx="2.5" fill="#1e293b" stroke="#475569" stroke-width="0.9"/>
          <rect x="140" y="70" width="18" height="14" rx="2.5" fill="#eab308"/>
        </g>
        <!-- Carcasa exterior plana SATA Power con estrías laterales -->
        <rect x="20" y="81" width="180" height="58" rx="7" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="2.2"/>
        <rect x="25" y="85" width="170" height="5" rx="2" fill="#334155"/>
        <!-- Ranura hembra profunda en forma de L (brazo vertical IZQUIERDA hacia abajo) -->
        <path d="M 36 96 H 182 V 118 H 50 V 131 H 36 Z" fill="#04070d" stroke="#f59e0b" stroke-width="1.9" stroke-linejoin="round"/>
        ${contacts}
      </g>
      ${plugBadge('SATA POWER · 15 PIN', 110, 162, '#fbbf24')}
    </svg>`;
  }

  /** 5. Datos SATA III (7 pines en L + clip metálico de retención en el cable). */
  function renderSataDataSocket() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 7; i++) {
      const px = 78 + i * 10.2;
      pins += `<rect x="${px}" y="105" width="5.2" height="9" rx="0.8" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, 'SATA6G_1', 'SATA III 7-PIN DATA')}
      <g filter="url(#${p}sh)">
        <!-- Receptáculo SATA negro con paredes gruesas -->
        <rect x="50" y="82" width="120" height="56" rx="6" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2.2"/>
        <rect x="56" y="88" width="108" height="44" rx="3.5" fill="#060a12" stroke="#334155" stroke-width="1.2"/>
        <!-- Lengüeta interna en L (brazo vertical a la IZQUIERDA hacia abajo) -->
        <path d="M 65 98 H 154 V 116 H 76 V 127 H 65 Z" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="67" y1="100" x2="152" y2="100" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderSataDataPlug() {
    const p = nextUid();
    let contacts = '';
    for (let i = 0; i < 7; i++) {
      const px = 78 + i * 10.2;
      contacts += `<rect x="${px}" y="106" width="5.2" height="5.5" rx="0.6" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Cable plano rojo SATA saliendo por abajo -->
        <rect x="84" y="138" width="52" height="18" rx="4" fill="url(#${p}redcbl)" stroke="#fca5a5" stroke-width="1"/>
        <line x1="94" y1="142" x2="94" y2="154" stroke="rgba(0,0,0,0.35)" stroke-width="1.4"/>
        <line x1="126" y1="142" x2="126" y2="154" stroke="rgba(0,0,0,0.35)" stroke-width="1.4"/>
        <!-- Clip metálico cepillado superior -->
        <rect x="88" y="70" width="44" height="14" rx="2.5" fill="url(#${p}chrome)" stroke="#475569" stroke-width="1.4"/>
        <rect x="97" y="73" width="26" height="6" rx="1.2" fill="#334155"/>
        <!-- Cuerpo cabezal SATA negro con perfil rojo -->
        <rect x="48" y="81" width="124" height="58" rx="6.5" fill="url(#${p}plastic)" stroke="#ef4444" stroke-width="2.2"/>
        <!-- Ranura hembra profunda en L (brazo vertical a la IZQUIERDA hacia abajo) -->
        <path d="M 63 96 H 156 V 117 H 76 V 129 H 63 Z" fill="#04070d" stroke="#f87171" stroke-width="1.9" stroke-linejoin="round"/>
        ${contacts}
      </g>
      ${plugBadge('SATA III · 7 PIN', 110, 174, '#fca5a5')}
    </svg>`;
  }

  /** 6 & 7. Cabezal ventilador 4 pines PWM (CPU_FAN / SYS_FAN) — pestaña guía arriba cubriendo pines 1–3. */
  function renderFan4Socket(silkLabel) {
    const p = nextUid();
    let pins = '';
    const labels = ['1:GND', '2:+12V', '3:RPM', '4:PWM'];
    for (let i = 0; i < 4; i++) {
      const cx = 68 + i * 28;
      pins += `
        <!-- Base de soldadura + poste metálico cuadrado biselado -->
        <rect x="${cx - 6.5}" y="109" width="13" height="13" rx="2" fill="#090e17" stroke="#475569" stroke-width="1"/>
        <rect x="${cx - 4.2}" y="111.3" width="8.4" height="8.4" rx="1.2" fill="url(#${p}gold)" stroke="#fef08a" stroke-width="0.9"/>
        <rect x="${cx - 1.8}" y="113.7" width="3.6" height="3.6" fill="#fffbeb" opacity="0.8"/>
        <text x="${cx}" y="143" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="7.5" font-weight="700">${labels[i]}</text>
      `;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, silkLabel, 'PWM 4-PIN HEADER')}
      <g filter="url(#${p}sh)">
        <!-- Base moldeada blanca/marfil del cabezal PWM -->
        <rect x="44" y="84" width="132" height="46" rx="5.5" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2"/>
        <!-- Pestaña vertical de plástico guía (cubre pines 1, 2 y 3; pin 4 libre) -->
        <rect x="54" y="76" width="85" height="19" rx="3" fill="url(#${p}ivory)" stroke="#94a3b8" stroke-width="1.6"/>
        <rect x="60" y="80" width="73" height="5" rx="1.5" fill="#ffffff" opacity="0.65"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderFan4Plug(badgeText) {
    const p = nextUid();
    let holes = '';
    const wireCols = ['#1e293b', '#eab308', '#22c55e', '#3b82f6'];
    for (let i = 0; i < 4; i++) {
      const cx = 68 + i * 28;
      holes += `
        <!-- Hilo individual saliendo por detrás -->
        <rect x="${cx - 4}" y="132" width="8" height="16" rx="3" fill="${wireCols[i]}" stroke="#475569" stroke-width="0.7"/>
        <!-- Cavidad hembra con contacto metálico interno -->
        <rect x="${cx - 8.5}" y="104" width="17" height="18" rx="2.2" fill="#060a12" stroke="#94a3b8" stroke-width="1.5"/>
        <rect x="${cx - 4.2}" y="108.5" width="8.4" height="8.4" rx="1.2" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.4"/>
      `;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Dos rieles guía superiores que abrazan la pestaña de pines 1-3 (desplazados a la izq.) -->
        <rect x="52" y="76" width="11" height="22" rx="2.2" fill="url(#${p}plastic)" stroke="#38bdf8" stroke-width="1.6"/>
        <rect x="131" y="76" width="11" height="22" rx="2.2" fill="url(#${p}plastic)" stroke="#38bdf8" stroke-width="1.6"/>
        <rect x="63" y="87" width="68" height="10" fill="#090e17" stroke="#334155" stroke-width="1"/>
        <!-- Carcasa hembra negra 4 pines con bisel -->
        <rect x="46" y="95" width="128" height="39" rx="5" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="2.2"/>
        ${holes}
      </g>
      ${plugBadge(badgeText, 110, 168, '#7dd3fc')}
    </svg>`;
  }

  /** 8. Panel Frontal USB 3.0 interno (19 pines: muesca central ARRIBA + pin 20 ciego abajo-derecha). */
  function renderUsb3Socket() {
    const p = nextUid();
    let pins = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 10; c++) {
        const isKey = r === 1 && c === 9;
        const cx = 48 + c * 13.8;
        const cy = 100 + r * 20;
        if (isKey) {
          pins += `<rect x="${cx - 4.5}" y="${cy - 4.5}" width="9" height="9" rx="1.5" fill="#0f172a" stroke="#64748b" stroke-width="1" stroke-dasharray="2 1.5"/>`;
          pins += `<text x="${cx}" y="${cy + 3}" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="8" font-weight="900">✕</text>`;
        } else {
          pins += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="url(#${p}gold)" stroke="#fef08a" stroke-width="0.8"/>`;
          pins += `<circle cx="${cx - 0.8}" cy="${cy - 0.8}" r="1" fill="#fffbeb"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, 'USB3_19P', 'INTERNAL USB 3.2 GEN1')}
      <g filter="url(#${p}sh)">
        <!-- Receptáculo azul moldeado con muesca superior centrada -->
        <path d="M 30 79 H 93 V 89 H 127 V 79 H 190 V 141 H 30 Z" fill="url(#${p}blueabs)" stroke="#60a5fa" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="37" y="88" width="146" height="46" rx="3.5" fill="#071124" stroke="#1e40af" stroke-width="1.4"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderUsb3Plug() {
    const p = nextUid();
    let holes = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 10; c++) {
        const isKey = r === 1 && c === 9;
        const cx = 48 + c * 13.8;
        const cy = 100 + r * 20;
        if (isKey) {
          holes += `<rect x="${cx - 4.6}" y="${cy - 4.6}" width="9.2" height="9.2" rx="1.6" fill="#2563eb" stroke="#bfdbfe" stroke-width="1.3"/>`;
          holes += `<line x1="${cx - 3}" y1="${cy - 3}" x2="${cx + 3}" y2="${cy + 3}" stroke="#ffffff" stroke-width="1.2"/>`;
        } else {
          holes += `<circle cx="${cx}" cy="${cy}" r="3.9" fill="#040812" stroke="#93c5fd" stroke-width="1.15"/>`;
          holes += `<circle cx="${cx}" cy="${cy}" r="1.4" fill="#facc15" opacity="0.7"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Manguera gruesa azul USB 3.0 con cuello protector detrás -->
        <rect x="86" y="138" width="48" height="18" rx="5" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.3"/>
        <line x1="94" y1="145" x2="126" y2="145" stroke="#93c5fd" stroke-width="1.2" opacity="0.6"/>
        <line x1="94" y1="150" x2="126" y2="150" stroke="#93c5fd" stroke-width="1.2" opacity="0.6"/>
        <!-- Pestaña guía central saliente ARRIBA -->
        <rect x="95" y="72" width="30" height="14" rx="2.5" fill="url(#${p}blueabs)" stroke="#bfdbfe" stroke-width="1.8"/>
        <!-- Carcasa azul USB 3.0 19-pin -->
        <rect x="32" y="82" width="156" height="56" rx="6" fill="url(#${p}blueabs)" stroke="#93c5fd" stroke-width="2.2"/>
        <rect x="38" y="88" width="144" height="44" rx="3.5" fill="#0f2557" stroke="#3b82f6" stroke-width="1.2"/>
        ${holes}
      </g>
      ${plugBadge('USB 3.0 · 19 PIN', 110, 174, '#93c5fd')}
    </svg>`;
  }

  /** 9 & 10. Bloques 2×5 pines (HD_AUDIO pin 8 KEY · F_PANEL pin 10 KEY). */
  function renderPinBlockSocket(silkLabel, bottomHint, missingRow, missingCol, accentColor) {
    const p = nextUid();
    let pins = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        const cx = 62 + c * 24;
        const cy = 96 + r * 28;
        const isKey = r === missingRow && c === missingCol;
        if (isKey) {
          pins += `
            <rect x="${cx - 7.5}" y="${cy - 7.5}" width="15" height="15" rx="2.5" fill="#090e17" stroke="#64748b" stroke-width="1.2" stroke-dasharray="2.5 2"/>
            <text x="${cx}" y="${cy + 3.2}" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="8.2" font-weight="900">KEY</text>
          `;
        } else {
          pins += `
            <rect x="${cx - 6.8}" y="${cy - 6.8}" width="13.6" height="13.6" rx="2" fill="#090e17" stroke="#334155" stroke-width="1"/>
            <rect x="${cx - 4.4}" y="${cy - 4.4}" width="8.8" height="8.8" rx="1.4" fill="url(#${p}gold)" stroke="#fef08a" stroke-width="0.9"/>
            <rect x="${cx - 1.6}" y="${cy - 1.6}" width="3.2" height="3.2" fill="#fffbeb" opacity="0.8"/>
          `;
        }
      }
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${pcbBackdrop(p, silkLabel, bottomHint)}
      <g filter="url(#${p}sh)">
        <!-- Marco serigrafiado + base de cabezal de pines -->
        <rect x="42" y="75" width="136" height="70" rx="6" fill="url(#${p}plastic)" stroke="${accentColor}" stroke-width="2.2"/>
        <rect x="47" y="80" width="126" height="60" rx="3.5" fill="#0a0f18" stroke="#334155" stroke-width="1"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderPinBlockPlug(badgeText, missingRow, missingCol, accentColor, wirePalette) {
    const p = nextUid();
    let holes = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        const cx = 62 + c * 24;
        const cy = 96 + r * 28;
        const isKey = r === missingRow && c === missingCol;
        if (isKey) {
          holes += `
            <rect x="${cx - 8.2}" y="${cy - 8.2}" width="16.4" height="16.4" rx="2.5" fill="${accentColor}" opacity="0.32" stroke="${accentColor}" stroke-width="1.6"/>
            <line x1="${cx - 5}" y1="${cy - 5}" x2="${cx + 5}" y2="${cy + 5}" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/>
            <line x1="${cx + 5}" y1="${cy - 5}" x2="${cx - 5}" y2="${cy + 5}" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/>
          `;
        } else {
          holes += `
            <rect x="${cx - 8}" y="${cy - 8}" width="16" height="16" rx="2.2" fill="#04070d" stroke="#94a3b8" stroke-width="1.4"/>
            <rect x="${cx - 3.6}" y="${cy - 3.6}" width="7.2" height="7.2" rx="1" fill="#1e293b" stroke="url(#${p}gold)" stroke-width="1.2"/>
          `;
        }
      }
    }
    const wires = (wirePalette || ['#334155', '#22c55e', '#1e293b', '#ef4444', '#3b82f6'])
      .map((col, idx) => `<rect x="${56 + idx * 24}" y="144" width="11" height="14" rx="3" fill="${col}" stroke="#475569" stroke-width="0.7"/>`)
      .join('');
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        ${wires}
        <!-- Carcasa cabezal hembra con estrías laterales de agarre -->
        <rect x="42" y="75" width="136" height="70" rx="6" fill="url(#${p}plastic)" stroke="${accentColor}" stroke-width="2.2"/>
        <line x1="46" y1="88" x2="46" y2="132" stroke="rgba(255,255,255,0.2)" stroke-width="1.4"/>
        <line x1="174" y1="88" x2="174" y2="132" stroke="rgba(255,255,255,0.2)" stroke-width="1.4"/>
        ${holes}
      </g>
      ${plugBadge(badgeText, 110, 174, accentColor)}
    </svg>`;
  }

  /** 11. DisplayPort (esquina inferior derecha biselada + ganchos superiores + botón pulsador). */
  function renderDisplayPortSocket() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 10; i++) {
      const px = 54 + i * 11.4;
      pins += `<rect x="${px}" y="105" width="5.5" height="3.8" rx="0.5" fill="url(#${p}gold)"/>`;
      pins += `<rect x="${px}" y="114.5" width="5.5" height="3.8" rx="0.5" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'GPU · DISPLAYPORT', 'DP 1.4 / 2.1 · 20-PIN')}
      <g filter="url(#${p}sh)">
        <!-- Rejilla de ventilación del bracket GPU decorativa arriba/abajo -->
        <g fill="#0f172a" stroke="#475569" stroke-width="0.9">
          <rect x="34" y="48" width="26" height="12" rx="3"/><rect x="68" y="48" width="26" height="12" rx="3"/>
          <rect x="126" y="48" width="26" height="12" rx="3"/><rect x="160" y="48" width="26" height="12" rx="3"/>
        </g>
        <!-- Blindaje exterior metálico DisplayPort (esquina inf. der. biselada) -->
        <path d="M 34 86 H 186 V 121 L 166 141 H 34 Z" fill="url(#${p}chrome)" stroke="#475569" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 40 92 H 180 V 118 L 163 135 H 40 Z" fill="#06090f" stroke="#94a3b8" stroke-width="1.6" stroke-linejoin="round"/>
        <!-- Muescas superiores donde enganchan los pestillos DP -->
        <rect x="64" y="88" width="17" height="5" rx="1" fill="#1e293b"/>
        <rect x="139" y="88" width="17" height="5" rx="1" fill="#1e293b"/>
        <!-- Lengüeta interior con los 20 pines -->
        <rect x="48" y="103" width="122" height="17" rx="2.5" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="1.2"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderDisplayPortPlug() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 10; i++) {
      const px = 54 + i * 11.4;
      pins += `<rect x="${px}" y="106" width="5.5" height="3.2" rx="0.5" fill="url(#${p}gold)"/>`;
      pins += `<rect x="${px}" y="114.5" width="5.5" height="3.2" rx="0.5" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Funda ergonómica moldeada del cabezal DisplayPort -->
        <rect x="22" y="68" width="176" height="86" rx="12" fill="url(#${p}rubber)" stroke="#64748b" stroke-width="2"/>
        <!-- Botón pulsador superior de liberación de pestillos -->
        <rect x="86" y="64" width="48" height="12" rx="3" fill="#334155" stroke="#38bdf8" stroke-width="1.4"/>
        <line x1="94" y1="68" x2="126" y2="68" stroke="#7dd3fc" stroke-width="1.2"/>
        <line x1="94" y1="72" x2="126" y2="72" stroke="#7dd3fc" stroke-width="1.2"/>
        <!-- Ganchos metálicos de bloqueo superiores -->
        <rect x="64" y="81" width="17" height="8" rx="1.5" fill="url(#${p}chrome)" stroke="#38bdf8" stroke-width="1.2"/>
        <rect x="139" y="81" width="17" height="8" rx="1.5" fill="url(#${p}chrome)" stroke="#38bdf8" stroke-width="1.2"/>
        <!-- Blindaje metálico macho DP con chaflán inferior derecho -->
        <path d="M 36 88 H 184 V 120 L 166 138 H 36 Z" fill="url(#${p}chrome)" stroke="#334155" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M 41 93 H 179 V 117 L 163 133 H 41 Z" fill="#060a11" stroke="#475569" stroke-width="1.2" stroke-linejoin="round"/>
        <rect x="48" y="104" width="122" height="15" rx="2" fill="#111827" stroke="#475569" stroke-width="1.1"/>
        ${pins}
      </g>
      ${plugBadge('DISPLAYPORT (DP)', 110, 174, '#7dd3fc')}
    </svg>`;
  }

  /** 12. USB-A (puerto con lengüeta sólida azul ARRIBA; cabezal macho con bloque sólido ABAJO). */
  function renderUsbASocket() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 4; i++) {
      const px = 64 + i * 27;
      pins += `<rect x="${px}" y="105" width="10.5" height="5" rx="1" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'PANEL I/O · USB-A', 'USB 3.2 GEN1 (+5V)')}
      <g filter="url(#${p}sh)">
        <!-- Blindaje metálico exterior con pestañas de masa -->
        <rect x="34" y="80" width="152" height="62" rx="6" fill="url(#${p}chrome)" stroke="#475569" stroke-width="1.8"/>
        <rect x="41" y="87" width="138" height="48" rx="3" fill="#04070d" stroke="#64748b" stroke-width="1.4"/>
        <!-- Muescas laterales de resorte metálico -->
        <rect x="66" y="83" width="16" height="4" rx="1" fill="#334155"/>
        <rect x="138" y="83" width="16" height="4" rx="1" fill="#334155"/>
        <!-- Lengüeta sólida plástica azul USB 3.0 en la MITAD SUPERIOR -->
        <rect x="47" y="92" width="126" height="17" rx="2.2" fill="url(#${p}blueabs)" stroke="#93c5fd" stroke-width="1.4"/>
        <line x1="50" y1="95" x2="170" y2="95" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/>
        ${pins}
        <!-- Cavidad inferior vacía con sombreado de profundidad -->
        <rect x="47" y="114" width="126" height="16" rx="2" fill="#09101c" stroke="#1e293b" stroke-width="1" stroke-dasharray="4 3"/>
      </g>
    </svg>`;
  }

  function renderUsbAPlug() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 4; i++) {
      const px = 64 + i * 27;
      pins += `<rect x="${px}" y="111" width="10.5" height="5" rx="1" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Funda moldeada con estrías de agarre -->
        <rect x="24" y="66" width="172" height="90" rx="11" fill="url(#${p}rubber)" stroke="#64748b" stroke-width="2"/>
        <!-- Símbolo tridente USB grabado en la cara superior -->
        <g stroke="#94a3b8" stroke-width="1.4" fill="#94a3b8" stroke-linecap="round">
          <line x1="94" y1="74" x2="124" y2="74"/>
          <circle cx="94" cy="74" r="2"/>
          <polygon points="124,71.5 129,74 124,76.5"/>
          <path d="M 103 74 L 108 70 H 114" fill="none"/>
          <circle cx="115" cy="70" r="1.4"/>
          <path d="M 106 74 L 111 78 H 116" fill="none"/>
          <rect x="116" y="76.7" width="2.6" height="2.6"/>
        </g>
        <!-- Blindaje metálico macho con las 2 ventanas cuadradas características -->
        <rect x="36" y="82" width="148" height="58" rx="4.5" fill="url(#${p}chrome)" stroke="#334155" stroke-width="1.8"/>
        <rect x="42" y="88" width="136" height="46" rx="2.5" fill="#04070d"/>
        <!-- Mitad superior HUECA (encaja sobre la lengüeta del puerto) -->
        <rect x="47" y="92" width="126" height="16" rx="2" fill="#09101c" stroke="#1e293b" stroke-width="1" stroke-dasharray="4 3"/>
        <!-- Bloque aislante sólido en la MITAD INFERIOR -->
        <rect x="47" y="113" width="126" height="17" rx="2.2" fill="url(#${p}blueabs)" stroke="#bfdbfe" stroke-width="1.4"/>
        ${pins}
      </g>
      ${plugBadge('USB-A MACHO', 110, 174, '#93c5fd')}
    </svg>`;
  }

  /** 13. Ethernet RJ-45 (LEDs de enlace, 8 láminas doradas arriba, pestaña clip abajo, hilos T568B en transparente). */
  function renderRj45Socket() {
    const p = nextUid();
    let pins = '';
    for (let i = 0; i < 8; i++) {
      const px = 76 + i * 9;
      pins += `<rect x="${px}" y="79" width="4.2" height="20" rx="1" fill="url(#${p}gold)"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'LAN · ETHERNET RJ-45', '1GbE / 2.5GbE 8P8C')}
      <g filter="url(#${p}sh)">
        <!-- Blindaje metálico del puerto LAN -->
        <rect x="46" y="58" width="128" height="108" rx="7" fill="url(#${p}chrome)" stroke="#475569" stroke-width="1.8"/>
        <rect x="52" y="64" width="116" height="96" rx="4" fill="#1e293b"/>
        <!-- LEDs de enlace (verde) y actividad (ámbar) -->
        <rect x="56" y="66" width="18" height="9" rx="2" fill="#16a34a" stroke="#86efac" stroke-width="1.1"/>
        <rect x="146" y="66" width="18" height="9" rx="2" fill="#f59e0b" stroke="#fde68a" stroke-width="1.1"/>
        <!-- Cavidad escalonada RJ-45 (rebaje para pestaña ABAJO) -->
        <path d="M 60 79 H 160 V 134 H 134 V 147 H 124 V 156 H 96 V 147 H 86 V 134 H 60 Z" fill="#05080f" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round"/>
        ${pins}
      </g>
    </svg>`;
  }

  function renderRj45Plug() {
    const p = nextUid();
    let blades = '';
    for (let i = 0; i < 8; i++) {
      const px = 76 + i * 9;
      blades += `<rect x="${px}" y="78" width="4.4" height="20" rx="1" fill="url(#${p}gold)" stroke="#854d0e" stroke-width="0.6"/>`;
    }
    // Código real de pares trenzados T568B (1..8)
    const t568b = ['#fed7aa', '#f97316', '#bbf7d0', '#2563eb', '#bfdbfe', '#16a34a', '#d6b49c', '#78350f'];
    let wires = '';
    for (let i = 0; i < 8; i++) {
      const wx = 75 + i * 9;
      wires += `<rect x="${wx}" y="98" width="6.2" height="32" rx="2" fill="${t568b[i]}" stroke="rgba(0,0,0,0.28)" stroke-width="0.6"/>`;
    }
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Capuchón / bota azul de alivio de tensión detrás -->
        <rect x="74" y="62" width="72" height="16" rx="6" fill="url(#${p}blueabs)" stroke="#93c5fd" stroke-width="1.3"/>
        <!-- Hilos T568B visibles dentro del cabezal de policarbonato -->
        ${wires}
        <!-- Barra plástica de crimpado interior -->
        <rect x="68" y="114" width="84" height="7" rx="2" fill="rgba(226,232,240,0.38)" stroke="#94a3b8" stroke-width="0.8"/>
        <!-- Carcasa transparente 8P8C con reflejo especular -->
        <rect x="61" y="75" width="98" height="60" rx="5.5" fill="url(#${p}clear)" stroke="#e2e8f0" stroke-width="2.2"/>
        <line x1="66" y1="81" x2="154" y2="81" stroke="rgba(255,255,255,0.45)" stroke-width="1.4"/>
        <!-- 8 cuchillas doradas en la parte SUPERIOR -->
        ${blades}
        <!-- Pestaña flexible de bloqueo en la parte INFERIOR -->
        <path d="M 86 135 H 134 V 147 H 124 V 158 H 96 V 147 H 86 Z" fill="url(#${p}clear)" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>
        <rect x="99" y="143" width="22" height="10" rx="2" fill="#38bdf8" opacity="0.65"/>
      </g>
      ${plugBadge('RJ-45 · T568B', 110, 178, '#7dd3fc')}
    </svg>`;
  }

  /** 14. Alimentación AC IEC C14 (PSU) y IEC C13 (cable) — trapecio con chaflanes y Tierra (⏚) ARRIBA. */
  function renderIecC14Socket() {
    const p = nextUid();
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      ${metalPanelBackdrop(p, 'PSU · TOMA IEC C14', '230V AC ~ 50Hz', true)}
      <g filter="url(#${p}sh)">
        <!-- Brida plástica con 2 tornillos laterales de fijación al chasis PSU -->
        <rect x="30" y="68" width="160" height="88" rx="9" fill="url(#${p}plastic)" stroke="#64748b" stroke-width="2"/>
        <circle cx="42" cy="112" r="5" fill="url(#${p}chrome)" stroke="#334155" stroke-width="1"/>
        <line x1="39" y1="112" x2="45" y2="112" stroke="#1e293b" stroke-width="1.4"/>
        <circle cx="178" cy="112" r="5" fill="url(#${p}chrome)" stroke="#334155" stroke-width="1"/>
        <line x1="175" y1="112" x2="181" y2="112" stroke="#1e293b" stroke-width="1.4"/>
        <!-- Cavidad trapezoidal profunda IEC C14 (chaflanes arriba) -->
        <path d="M 76 79 H 144 L 164 99 V 144 H 56 V 99 Z" fill="#04070d" stroke="#94a3b8" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M 79 84 H 141 L 158 101 V 139 H 62 V 101 Z" fill="#0a0f18" stroke="#334155" stroke-width="1.2" stroke-linejoin="round"/>
        <!-- 3 clavijas planas de latón macizo (Tierra arriba-centro, N izq, L der) -->
        <rect x="104.5" y="90" width="11" height="23" rx="1.6" fill="url(#${p}brass)" stroke="#fef08a" stroke-width="1"/>
        <rect x="73.5" y="109" width="11" height="23" rx="1.6" fill="url(#${p}brass)" stroke="#fef08a" stroke-width="1"/>
        <rect x="135.5" y="109" width="11" height="23" rx="1.6" fill="url(#${p}brass)" stroke="#fef08a" stroke-width="1"/>
        <!-- Grabados discretos de seguridad (⏚ / N / L) -->
        <text x="110" y="128" text-anchor="middle" fill="#64748b" font-family="Consolas, monospace" font-size="9" font-weight="800">⏚</text>
      </g>
    </svg>`;
  }

  function renderIecC13Plug() {
    const p = nextUid();
    return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
      ${sharedDefs(p)}
      <g filter="url(#${p}sh)">
        <!-- Reborde ergonómico de goma moldeada IEC C13 -->
        <path d="M 62 66 H 158 L 180 91 V 154 H 40 V 91 Z" fill="url(#${p}rubber)" stroke="#64748b" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Frente biselado trapezoidal (chaflanes arriba) -->
        <path d="M 70 75 H 150 L 170 96 V 146 H 50 V 96 Z" fill="url(#${p}plastic)" stroke="#cbd5e1" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M 76 82 H 144 L 161 99 V 139 H 59 V 99 Z" fill="#0f172a" stroke="#475569" stroke-width="1.3" stroke-linejoin="round"/>
        <!-- 3 ranuras hembra con láminas de cobre/latón visibles en el interior -->
        <rect x="103.5" y="88" width="13" height="25" rx="2" fill="#04070d" stroke="#facc15" stroke-width="1.5"/>
        <rect x="106.5" y="92" width="2.2" height="17" fill="#eab308" opacity="0.75"/>
        <rect x="111.3" y="92" width="2.2" height="17" fill="#eab308" opacity="0.75"/>

        <rect x="72.5" y="107" width="13" height="25" rx="2" fill="#04070d" stroke="#facc15" stroke-width="1.5"/>
        <rect x="75.5" y="111" width="2.2" height="17" fill="#eab308" opacity="0.75"/>
        <rect x="80.3" y="111" width="2.2" height="17" fill="#eab308" opacity="0.75"/>

        <rect x="134.5" y="107" width="13" height="25" rx="2" fill="#04070d" stroke="#facc15" stroke-width="1.5"/>
        <rect x="137.5" y="111" width="2.2" height="17" fill="#eab308" opacity="0.75"/>
        <rect x="142.3" y="111" width="2.2" height="17" fill="#eab308" opacity="0.75"/>
      </g>
      ${plugBadge('IEC C13 · 10A 250V~', 110, 174, '#fcd34d')}
    </svg>`;
  }

  /* --------------------------------------------------------------------------
   * Catálogo maestro indexado por `step.id` (14 cables totales)
   * -------------------------------------------------------------------------- */
  const CONNECTORS = {
    cpu_fan_cable: {
      stepId: 'cpu_fan_cable',
      title: 'Cable Ventilador CPU (CPU_FAN 4-pin PWM)',
      socketTitle: 'Cabezal CPU_FAN (Placa base)',
      plugTitle: 'Cabezal hembra 4-pin PWM',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea los dos rieles guía del cabezal con la pestaña blanca que cubre los pines 1–3.',
      errorHint: 'Los rieles del conector PWM deben quedar en el mismo lado que la pestaña guía (pines 1–3).',
      electrical: {
        role: 'mixed',
        roleLabel: 'Mixto (Energía + Control)',
        location: 'Placa base (junto a la CPU)',
        pins: '4 pines PWM',
        voltages: ['+12 V', 'GND'],
        voltageNote: '+12 V fijos para el motor del ventilador',
        dataSignals: 'Tacómetro (lectura RPM) + señal PWM (+5 V) de regulación de velocidad',
        summary: 'Combina alimentación de +12 V para el ventilador con información de revoluciones y control térmico desde la UEFI.'
      },
      renderSocket: () => renderFan4Socket('CPU_FAN1 (4-PIN)'),
      renderPlug: () => renderFan4Plug('CPU_FAN · 4-PIN PWM')
    },

    cable_atx24: {
      stepId: 'cable_atx24',
      title: 'Alimentación Principal ATX 24 pines (20+4)',
      socketTitle: 'Zócalo ATX 24-pin (Placa base)',
      plugTitle: 'Cabezal ATX 20+4 pines',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Haz coincidir el clip lateral de seguridad con el saliente derecho del zócalo y las cavidades cuadradas/biseladas.',
      errorHint: 'Comprueba en qué lado está la pestaña de anclaje del zócalo ATX y la forma cuadrada/biselada de los pines.',
      electrical: {
        role: 'power',
        roleLabel: 'Alimentación principal',
        location: 'Placa base (borde derecho)',
        pins: '24 pines (20+4)',
        voltages: ['+12 V', '+5 V', '+3,3 V', '+5 VSB', '−12 V', 'GND'],
        voltageNote: 'Todos los raíles DC principales + standby (+5 VSB)',
        dataSignals: 'Sin bus de datos (solo líneas de control PS_ON# y PWR_OK)',
        summary: 'Suministra las tensiones continuas estabilizadas a la placa base, chipset, memoria RAM, M.2 y ranuras de expansión.'
      },
      renderSocket: renderAtx24Socket,
      renderPlug: renderAtx24Plug
    },

    cable_eps8: {
      stepId: 'cable_eps8',
      title: 'Alimentación CPU (EPS 8 pines / 4+4)',
      socketTitle: 'Zócalo CPU_PWR1 (Placa base)',
      plugTitle: 'Cabezal EPS 4+4 pines',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Orienta el clip de retención hacia el saliente superior del zócalo CPU_PWR y verifica las cavidades cuadradas y biseladas.',
      errorHint: 'El clip de seguridad del cable EPS 4+4 debe alinearse con el saliente de enganche del zócalo.',
      electrical: {
        role: 'power',
        roleLabel: 'Alimentación exclusiva CPU',
        location: 'Placa base (esquina superior izq.)',
        pins: '8 pines (4+4)',
        voltages: ['+12 V', 'GND'],
        voltageNote: '4 pines de +12 V y 4 de masa (hasta ~300 W)',
        dataSignals: 'Solo energía (sin líneas de información)',
        summary: 'Alimenta la etapa VRM de la placa base, que transforma los +12 V en el voltaje exacto del procesador (~1,0–1,35 V).'
      },
      renderSocket: renderEps8Socket,
      renderPlug: renderEps8Plug
    },

    cable_pcie8: {
      stepId: 'cable_pcie8',
      title: 'Alimentación Tarjeta Gráfica (PCIe 6+2)',
      socketTitle: 'Conector PCIe 8-pin (GPU)',
      plugTitle: 'Cabezal PCIe 6+2 pines',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea el clip superior del bloque de 6 pines con el saliente de la GPU y observa el bloque auxiliar de +2 pines a la derecha.',
      errorHint: 'El clip del conector PCIe 6+2 debe coincidir con la muesca superior de la tarjeta gráfica.',
      electrical: {
        role: 'power',
        roleLabel: 'Alimentación auxiliar GPU',
        location: 'Tarjeta gráfica dedicada (GPU)',
        pins: '8 pines (6+2)',
        voltages: ['+12 V', 'GND'],
        voltageNote: 'Hasta 150 W a +12 V (+ 75 W desde la ranura PCIe)',
        dataSignals: 'Solo energía + 2 pines Sense (detección de 6 u 8 pines)',
        summary: 'Entrega corriente auxiliar de +12 V directa desde la fuente a la GPU. Su patillaje es distinto al EPS de CPU.'
      },
      renderSocket: renderPcie8Socket,
      renderPlug: renderPcie8Plug
    },

    cable_sata_pwr: {
      stepId: 'cable_sata_pwr',
      title: 'Alimentación SATA (15 pines en L)',
      socketTitle: 'Conector SATA Power (SSD 2.5")',
      plugTitle: 'Cabezal SATA 15 pines',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Haz coincidir la muesca en forma de L del cabezal con la lengüeta en L del disco SSD.',
      errorHint: 'La muesca en forma de L impide conectarlo invertido: alinea el tramo vertical de la L en el mismo lado.',
      electrical: {
        role: 'power',
        roleLabel: 'Alimentación almacenamiento',
        location: 'SSD 2.5" / HDD 3.5" SATA',
        pins: '15 pines (forma en L)',
        voltages: ['+3,3 V', '+5 V', '+12 V', 'GND'],
        voltageNote: 'SSD 2.5" usa +5 V; HDD 3.5" añade +12 V para el motor',
        dataSignals: 'Solo alimentación (los datos van por el cable SATA de 7 pines)',
        summary: 'Alimenta unidades de almacenamiento SATA y accesorios internos mediante 3 raíles continuos y masas.'
      },
      renderSocket: renderSataPowerSocket,
      renderPlug: renderSataPowerPlug
    },

    cable_sata_data: {
      stepId: 'cable_sata_data',
      title: 'Cable de Datos SATA (7 pines en L)',
      socketTitle: 'Puerto SATA6G_1 (Placa base)',
      plugTitle: 'Cabezal SATA Datos 7 pines',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Orienta la ranura interior en forma de L igual que la lengüeta del puerto SATA6G_1 (clip metálico arriba).',
      errorHint: 'Observa la orientación de la forma en L del puerto SATA antes de intentar enchufarlo.',
      electrical: {
        role: 'data',
        roleLabel: 'Información / Datos',
        location: 'Placa base (SATA6G) ↔ SSD/HDD',
        pins: '7 pines (forma en L)',
        voltages: [],
        voltageNote: 'Sin alimentación (solo señal diferencial ~0,5 V)',
        dataSignals: 'Bus serie SATA III hasta 6 Gbps (pares Tx+/Tx−, Rx+/Rx− y 3 masas)',
        summary: 'Transporta únicamente información digital entre la placa base y el disco SSD/HDD; requiere cable SATA Power aparte.'
      },
      renderSocket: renderSataDataSocket,
      renderPlug: renderSataDataPlug
    },

    cable_sys_fan: {
      stepId: 'cable_sys_fan',
      title: 'Ventilador de Caja (SYS_FAN 4-pin)',
      socketTitle: 'Cabezal SYS_FAN1 (Placa base)',
      plugTitle: 'Cabezal hembra ventilador caja',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Coloca los rieles guía del conector sobre la pestaña plástica del cabezal SYS_FAN (pines 1–3).',
      errorHint: 'Los rieles guía del cabezal del ventilador deben abrazar la pestaña plástica del conector.',
      electrical: {
        role: 'mixed',
        roleLabel: 'Mixto (Energía + Control)',
        location: 'Placa base (cabezal SYS_FAN)',
        pins: '4 pines PWM (compatible 3-pin)',
        voltages: ['+12 V', 'GND'],
        voltageNote: '+12 V (o tensión regulada DC en ventiladores de 3 pines)',
        dataSignals: 'Tacómetro (RPM) + señal PWM (+5 V) de curva térmica',
        summary: 'Alimenta el ventilador de extracción de la torre e informa a la placa de sus revoluciones para regular el flujo de aire.'
      },
      renderSocket: () => renderFan4Socket('SYS_FAN1 (4-PIN)'),
      renderPlug: () => renderFan4Plug('SYS_FAN · 4-PIN')
    },

    cable_usb3: {
      stepId: 'cable_usb3',
      title: 'Panel Frontal USB 3.0 Interno (19 pines)',
      socketTitle: 'Receptáculo USB3_19P (Placa base)',
      plugTitle: 'Cabezal azul USB 3.0 (19 pines)',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la pestaña central superior con la ranura del zócalo y comprueba que el hueco ciego coincide con el pin 20 ausente.',
      errorHint: 'La pestaña central y el hueco ciego (pin 20) deben coincidir exactamente o podrías doblar pines muy delicados.',
      electrical: {
        role: 'mixed',
        roleLabel: 'Mixto (Energía + Datos)',
        location: 'Placa base ↔ USB frontales caja',
        pins: '19 pines (pin 20 ciego KEY)',
        voltages: ['+5 V (VBUS)', 'GND'],
        voltageNote: '+5 V (hasta 900 mA por cada puerto USB 3.0 frontal)',
        dataSignals: '2 puertos USB 3.2 Gen 1 (5 Gbps SuperSpeed Tx/Rx + pares USB 2.0)',
        summary: 'Transporta tanto alimentación de +5 V para periféricos como líneas de datos de alta velocidad hacia el frontal de la torre.'
      },
      renderSocket: renderUsb3Socket,
      renderPlug: renderUsb3Plug
    },

    cable_hd_audio: {
      stepId: 'cable_hd_audio',
      title: 'Panel Frontal Audio (HD_AUDIO 9 pines)',
      socketTitle: 'Cabezal HD_AUDIO (Placa base)',
      plugTitle: 'Cabezal HD_AUDIO (hueco 8 ciego)',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Haz coincidir el hueco taponado (KEY) del cabezal con la posición sin pin (pin 8) de la placa base.',
      errorHint: 'Busca el pin ausente (KEY) en el cabezal HD_AUDIO y alinea el hueco taponado exactamente sobre él.',
      electrical: {
        role: 'data',
        roleLabel: 'Información / Audio',
        location: 'Placa base (inf. izq.) ↔ Jacks frontales',
        pins: '9 pines (pin 8 ciego KEY)',
        voltages: [],
        voltageNote: 'Sin raíl de potencia (señal analógica de audio y bias de micrófono)',
        dataSignals: 'Salida estéreo auriculares (L/R), entrada micrófono y detección Jack Sense',
        summary: 'Conecta el códec de sonido integrado con los conectores frontales de auriculares y micrófono mediante señales de audio.'
      },
      renderSocket: () => renderPinBlockSocket('HD_AUDIO', 'AUDIO 9-PIN', 1, 3, '#22c55e'),
      renderPlug: () => renderPinBlockPlug('HD_AUDIO · 9-PIN', 1, 3, '#4ade80', ['#1e293b', '#22c55e', '#f472b6', '#64748b', '#1e293b'])
    },

    cable_fpanel: {
      stepId: 'cable_fpanel',
      title: 'Panel Frontal Bloque Único (F_PANEL / JFP1)',
      socketTitle: 'Cabezal JFP1 / F_PANEL (Placa base)',
      plugTitle: 'Bloque F_PANEL (hueco 10 ciego)',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la esquina con hueco taponado (KEY) del bloque con el pin 10 ausente en la esquina inferior derecha de JFP1.',
      errorHint: 'Observa qué esquina del cabezal JFP1 carece de pin (pin 10 KEY) y orienta el bloque igual.',
      electrical: {
        role: 'mixed',
        roleLabel: 'Mixto (Control + LEDs)',
        location: 'Placa base (inf. der. JFP1) ↔ Botones caja',
        pins: '9 pines (pin 10 ciego KEY)',
        voltages: ['+3,3 V / +5 V (LEDs)', 'GND'],
        voltageNote: 'Pequeña tensión con polaridad (+/−) para los diodos LED',
        dataSignals: 'Señales de cierre de contacto (PWR_SW encendido, RST_SW reinicio) e indicadores',
        summary: 'Reúne los pulsadores de encendido/reset (sin polaridad) y los LEDs de estado y actividad de disco (con polaridad +/−).'
      },
      renderSocket: () => renderPinBlockSocket('JFP1 / F_PANEL', 'FRONT PANEL 9+1', 1, 4, '#38bdf8'),
      renderPlug: () => renderPinBlockPlug('F_PANEL · BLOQUE 9+1', 1, 4, '#38bdf8', ['#22c55e', '#ef4444', '#f59e0b', '#3b82f6', '#475569'])
    },

    ext_display: {
      stepId: 'ext_display',
      title: 'Cable de Vídeo DisplayPort (GPU)',
      socketTitle: 'Puerto DisplayPort (Tarjeta Gráfica)',
      plugTitle: 'Cabezal DisplayPort (DP)',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la esquina inferior derecha biselada del conector DisplayPort y los dos ganchos superiores de retención.',
      errorHint: 'DisplayPort tiene una única esquina biselada (asimétrica): gíralo hasta que coincida con el puerto de la GPU.',
      electrical: {
        role: 'data',
        roleLabel: 'Información / Vídeo y Audio',
        location: 'Panel trasero (Tarjeta Gráfica dedicada)',
        pins: '20 pines (esquina biselada)',
        voltages: [],
        voltageNote: 'Solo señal digital (no alimenta el monitor; +3,3 V auxiliar solo para adaptadores)',
        dataSignals: '4 carriles de vídeo digital de alta resolución + audio + canal bidireccional AUX',
        summary: 'Transmite paquetes digitales de imagen y sonido de gran ancho de banda desde la GPU dedicada hasta el monitor.'
      },
      renderSocket: renderDisplayPortSocket,
      renderPlug: renderDisplayPortPlug
    },

    ext_usb: {
      stepId: 'ext_usb',
      title: 'Periféricos USB-A (Teclado / Ratón)',
      socketTitle: 'Puerto USB-A (Panel trasero I/O)',
      plugTitle: 'Cabezal macho USB-A',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'El bloque sólido del conector macho debe encajar en el espacio libre del puerto (si la lengüeta del puerto está arriba, el bloque del cable va abajo).',
      errorHint: '¡Chocan las dos lengüetas! El bloque sólido del cabezal USB-A debe enfrentarse al espacio vacío del puerto.',
      electrical: {
        role: 'mixed',
        roleLabel: 'Mixto (Energía + Datos)',
        location: 'Panel trasero I/O (Placa base)',
        pins: '4 pines (USB 2.0) / 9 pines (USB 3.x)',
        voltages: ['+5 V (VBUS)', 'GND'],
        voltageNote: '+5 V (500 mA en USB 2.0 · 900 mA en USB 3.x)',
        dataSignals: 'Datos bidireccionales D+/D− (+ pares SuperSpeed Tx/Rx en USB 3.x)',
        summary: 'Alimenta directamente periféricos (teclado, ratón, memorias USB) mientras intercambia datos en serie con la placa base.'
      },
      renderSocket: renderUsbASocket,
      renderPlug: renderUsbAPlug
    },

    ext_ethernet: {
      stepId: 'ext_ethernet',
      title: 'Cable de Red Ethernet (RJ-45)',
      socketTitle: 'Puerto LAN RJ-45 (Panel trasero)',
      plugTitle: 'Cabezal Ethernet 8P8C (RJ-45)',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Orienta la pestaña flexible de bloqueo hacia el rebaje inferior del puerto RJ-45 y los 8 contactos dorados hacia arriba.',
      errorHint: 'La pestaña flexible del conector RJ-45 debe coincidir con el rebaje inferior del puerto LAN.',
      electrical: {
        role: 'data',
        roleLabel: 'Información / Red LAN',
        location: 'Panel trasero I/O (Puerto LAN)',
        pins: '8 contactos (8P8C)',
        voltages: [],
        voltageNote: 'Sin alimentación en PC doméstico (solo señal diferencial de red)',
        dataSignals: '4 pares trenzados bidireccionales Ethernet (1 Gbps / 2,5 Gbps)',
        summary: 'Transmite exclusivamente tramas de datos de red local entre la interfaz LAN de la placa base y el router o switch.'
      },
      renderSocket: renderRj45Socket,
      renderPlug: renderRj45Plug
    },

    ext_power: {
      stepId: 'ext_power',
      title: 'Cable de Alimentación AC (IEC C13 → C14)',
      socketTitle: 'Toma AC IEC C14 (Fuente PSU)',
      plugTitle: 'Cabezal hembra IEC C13',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la forma trapezoidal (dos esquinas superiores biseladas) y la ranura superior central de Toma de Tierra.',
      errorHint: 'El conector IEC C13 tiene forma trapezoidal con los dos chaflanes y la toma de tierra en la parte superior.',
      electrical: {
        role: 'power',
        roleLabel: 'Acometida Eléctrica AC',
        location: 'Parte trasera (Fuente PSU)',
        pins: '3 polos (Fase L, Neutro N, Tierra ⏚)',
        voltages: ['230 V AC (50 Hz)', 'Tierra ⏚'],
        voltageNote: 'Corriente alterna de red doméstica (alta tensión: conectar siempre el último)',
        dataSignals: 'Solo alimentación eléctrica de entrada',
        summary: 'Suministra 230 V AC desde el enchufe de pared hasta la fuente de alimentación, que los convierte en +12 V, +5 V y +3,3 V DC.'
      },
      renderSocket: renderIecC14Socket,
      renderPlug: renderIecC13Plug
    },

    /* ===== CONECTORES ESPECÍFICOS DEL SERVIDOR RACK 2U ===== */
    srv_cable_sas: {
      stepId: 'srv_cable_sas',
      serverOnly: true,
      title: 'Cable Mini-SAS HD (SFF-8643) · RAID ↔ Backplane',
      socketTitle: 'Puerto Mini-SAS HD (Backplane frontal)',
      plugTitle: 'Cabezal Mini-SAS HD con lengüeta azul',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la lengüeta azul de retención y el rebaje superior del cabezal Mini-SAS HD con la muesca superior del zócalo metálico.',
      errorHint: 'Gira el cabezal Mini-SAS HD hasta que la pestaña azul de cierre coincida con la muesca superior del receptáculo.',
      electrical: {
        role: 'data',
        roleLabel: 'Solo Información (4 canales SAS 12 Gb/s)',
        location: 'Controladora RAID → Backplane Hot-Swap',
        pins: '36 pines alta densidad (SFF-8643)',
        voltages: [],
        voltageNote: 'Solo señalización diferencial LVDS (la potencia de los discos llega por el PDB al backplane)',
        dataSignals: '4 enlaces SAS/SATA 12 Gb/s (48 Gb/s agregados) + señales SGPIO de LEDs de fallo',
        summary: 'Transporta los datos de los 4 discos hot-swap entre el backplane frontal y la controladora Hardware RAID.'
      },
      renderSocket() {
        const p = nextUid();
        let contacts = '';
        for (let i = 0; i < 9; i++) {
          contacts += `<rect x="${60 + i * 11}" y="102" width="6" height="4" rx="1" fill="url(#${p}gold)"/>`;
          contacts += `<rect x="${60 + i * 11}" y="114" width="6" height="4" rx="1" fill="url(#${p}gold)"/>`;
        }
        return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
          ${sharedDefs(p)}
          ${pcbBackdrop(p, 'BACKPLANE · SFF-8643', 'MINI-SAS HD 4×12Gb/s')}
          <g filter="url(#${p}sh)">
            <rect x="40" y="76" width="140" height="68" rx="6" fill="url(#${p}chrome)" stroke="#334155" stroke-width="2"/>
            <!-- Rebaje superior para pestaña de bloqueo -->
            <rect x="88" y="72" width="44" height="10" rx="2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
            <rect x="48" y="88" width="124" height="44" rx="3" fill="#070c16" stroke="#64748b" stroke-width="1.4"/>
            <rect x="54" y="107" width="112" height="6" rx="1.5" fill="#1e293b"/>
            ${contacts}
          </g>
        </svg>`;
      },
      renderPlug() {
        const p = nextUid();
        let contacts = '';
        for (let i = 0; i < 9; i++) {
          contacts += `<rect x="${60 + i * 11}" y="101" width="6" height="4.5" rx="1" fill="url(#${p}gold)"/>`;
          contacts += `<rect x="${60 + i * 11}" y="114" width="6" height="4.5" rx="1" fill="url(#${p}gold)"/>`;
        }
        return `<svg viewBox="0 0 220 220" class="cc-svg" aria-hidden="true">
          ${sharedDefs(p)}
          <g filter="url(#${p}sh)">
            <!-- Lengüeta azul superior de bloqueo y extracción -->
            <rect x="88" y="64" width="44" height="18" rx="4" fill="url(#${p}blueabs)" stroke="#93c5fd" stroke-width="1.6"/>
            <line x1="96" y1="71" x2="124" y2="71" stroke="#dbeafe" stroke-width="1.5"/>
            <rect x="44" y="80" width="132" height="62" rx="5" fill="url(#${p}chrome)" stroke="#334155" stroke-width="2"/>
            <rect x="52" y="90" width="116" height="42" rx="3" fill="#070c16"/>
            ${contacts}
          </g>
          ${plugBadge('MINI-SAS HD · SFF-8643', 110, 174, '#7dd3fc')}
        </svg>`;
      }
    },

    srv_cable_pdb: {
      stepId: 'srv_cable_pdb',
      serverOnly: true,
      title: 'Mazo de Alimentación PDB → Placa SSI-EEB',
      socketTitle: 'Conector ATX/SSI 24 pines (Placa Servidor)',
      plugTitle: 'Cabezal de potencia PDB 24p + 2×EPS',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea el clip lateral de retención del cabezal de potencia con la pestaña derecha del zócalo de 24 pines.',
      errorHint: 'Comprueba la posición de la pestaña lateral de sujeción antes de presionar el conector PDB.',
      electrical: {
        role: 'power',
        roleLabel: 'Alimentación Redundante PDB (1+1)',
        location: 'Placa distribuidora PDB → Placa SSI-EEB y Backplane',
        pins: '24 pines + 2×8 pines EPS + potencia backplane',
        voltages: ['+12 V (Alta corriente)', '+5 V', '+3,3 V', '+5 VSB', 'GND'],
        voltageNote: 'Alimentado simultáneamente por las dos fuentes CRPS redundantes',
        dataSignals: 'Señales PMBus (telemetría de consumo y estado PSU hacia BMC) + PS_ON#',
        summary: 'Distribuye la energía regulada de las fuentes redundantes 1+1 hacia ambos procesadores, la placa base y el backplane hot-swap.'
      },
      renderSocket: renderAtx24Socket,
      renderPlug: renderAtx24Plug
    },

    srv_ext_bmc: {
      stepId: 'srv_ext_bmc',
      serverOnly: true,
      title: 'Cable Gestión Remota BMC / IPMI (RJ-45)',
      socketTitle: 'Puerto dedicado BMC / IPMI (Out-of-Band)',
      plugTitle: 'Cabezal Ethernet RJ-45 (VLAN Gestión)',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Orienta la pestaña flexible inferior del RJ-45 hacia el rebaje inferior del puerto dedicado BMC.',
      errorHint: 'La pestaña del conector RJ-45 debe mirar hacia abajo para encajar en el puerto dedicado BMC/IPMI.',
      electrical: {
        role: 'data',
        roleLabel: 'Gestión Fuera de Banda (OOB · IPMI/Redfish)',
        location: 'Panel trasero 2U (Puerto BMC con marco azul/rojo)',
        pins: '8 contactos (8P8C · 100/1000 Mbps)',
        voltages: [],
        voltageNote: 'El controlador BMC permanece alimentado por +5 VSB incluso con el servidor apagado',
        dataSignals: 'Consola KVM remota, sensores térmicos, encendido/apagado IPMI y montaje ISO virtual',
        summary: 'Permite administrar el servidor por red aunque el sistema operativo esté bloqueado o el equipo apagado.'
      },
      renderSocket: renderRj45Socket,
      renderPlug: renderRj45Plug
    },

    srv_ext_lan: {
      stepId: 'srv_ext_lan',
      serverOnly: true,
      title: 'Doble Enlace Red Producción (LAN 1 + LAN 2)',
      socketTitle: 'Puertos Ethernet LAN 1/2 (Teaming/Bonding)',
      plugTitle: 'Cabezal Ethernet RJ-45 Cat6a',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Orienta la pestaña flexible de bloqueo hacia abajo y los 8 contactos dorados hacia arriba.',
      errorHint: 'La pestaña flexible del conector RJ-45 debe encajar en el rebaje inferior del puerto LAN.',
      electrical: {
        role: 'data',
        roleLabel: 'Red de Producción Redundante (LACP)',
        location: 'Panel trasero 2U (Puertos LAN 1 y LAN 2)',
        pins: '8 contactos (8P8C · Cat6a)',
        voltages: [],
        voltageNote: 'Solo señal diferencial Ethernet de alta velocidad',
        dataSignals: 'Agregación de enlaces LACP 802.3ad / Bonding (tolerancia a fallos de cable o switch)',
        summary: 'Proporciona conectividad redundante al servidor para servicios de red, virtualización y tráfico de usuarios.'
      },
      renderSocket: renderRj45Socket,
      renderPlug: renderRj45Plug
    },

    srv_ext_ac_a: {
      stepId: 'srv_ext_ac_a',
      serverOnly: true,
      title: 'Cable AC IEC C13 — Rama PDU A (PSU 1)',
      socketTitle: 'Toma IEC C14 — Módulo PSU 1 (PDU A)',
      plugTitle: 'Cabezal hembra IEC C13 (PDU A)',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea los dos chaflanes superiores y la ranura central de Toma de Tierra (⏚) arriba.',
      errorHint: 'El conector IEC C13 es trapezoidal: la toma de tierra y los biseles van en la parte superior.',
      electrical: {
        role: 'power',
        roleLabel: 'Acometida Eléctrica CPD · PDU A',
        location: 'Trasera 2U — Fuente Redundante #1',
        pins: '3 polos (Fase L, Neutro N, Tierra ⏚)',
        voltages: ['230 V AC (50 Hz)', 'Tierra ⏚'],
        voltageNote: 'Conectado a la regleta PDU A (SAI principal del armario rack)',
        dataSignals: 'Solo alimentación eléctrica de entrada',
        summary: 'Alimenta la primera fuente redundante del servidor desde la rama eléctrica A.'
      },
      renderSocket: renderIecC14Socket,
      renderPlug: renderIecC13Plug
    },

    srv_ext_ac_b: {
      stepId: 'srv_ext_ac_b',
      serverOnly: true,
      title: 'Cable AC IEC C13 — Rama PDU B (PSU 2)',
      socketTitle: 'Toma IEC C14 — Módulo PSU 2 (PDU B)',
      plugTitle: 'Cabezal hembra IEC C13 (PDU B)',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la forma trapezoidal con los chaflanes y la ranura de Tierra (⏚) arriba.',
      errorHint: 'Gira el cabezal IEC C13 hasta situar los dos chaflanes y el polo de tierra en la parte superior.',
      electrical: {
        role: 'power',
        roleLabel: 'Acometida Eléctrica CPD · PDU B (Redundante)',
        location: 'Trasera 2U — Fuente Redundante #2',
        pins: '3 polos (Fase L, Neutro N, Tierra ⏚)',
        voltages: ['230 V AC (50 Hz)', 'Tierra ⏚'],
        voltageNote: 'Conectado a una segunda regleta PDU B independiente (redundancia real 1+1)',
        dataSignals: 'Solo alimentación eléctrica de entrada',
        summary: 'Garantiza continuidad de servicio incluso si falla la PDU A o se realiza mantenimiento en la línea principal.'
      },
      renderSocket: renderIecC14Socket,
      renderPlug: renderIecC13Plug
    }
  };

  /** Resumen didáctico de los raíles de tensión manejados en un PC ATX moderno. */
  const POWER_RAILS = [
    { rail: '230 V AC', tone: 'ac', use: 'Entrada de red alterna (cable IEC C13 → PSU). Se transforma en continua dentro de la fuente.' },
    { rail: '+12 V DC', tone: 'v12', use: 'Raíl de mayor potencia: CPU (EPS 8p), GPU (PCIe 8p), motores de ventiladores y HDD 3.5".' },
    { rail: '+5 V DC', tone: 'v5', use: 'Puertos USB (VBUS), electrónica de discos SSD/HDD SATA, periféricos y lógica de placa.' },
    { rail: '+3,3 V DC', tone: 'v33', use: 'Chipset, ranuras PCIe/M.2, memoria y lógica digital de bajo consumo (ATX 24p y SATA).' },
    { rail: '+5 VSB', tone: 'vsb', use: 'Tensión de espera (Standby): activa con el PC apagado para el botón Power y Wake-on-LAN.' },
    { rail: 'GND (0 V)', tone: 'gnd', use: 'Referencia común de masa (retorno de corriente) presente en todos los conectores eléctricos.' }
  ];

  PCSim.CableConnectors = {
    POWER_RAILS,
    has(stepId) {
      return Object.prototype.hasOwnProperty.call(CONNECTORS, stepId);
    },
    get(stepId) {
      return CONNECTORS[stepId] || null;
    },
    listIds(includeServer) {
      return Object.keys(CONNECTORS).filter((k) => includeServer || !CONNECTORS[k].serverOnly);
    },
    listAll(includeServer) {
      return Object.values(CONNECTORS).filter((c) => includeServer || !c.serverOnly);
    }
  };
})(window);
