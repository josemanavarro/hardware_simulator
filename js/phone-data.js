/**
 * ============================================================================
 * js/phone-data.js — Datos integrales del equipo Smartphone Moderno
 * ============================================================================
 * Encapsula en `window.PCSim` todo el catálogo declarativo del Smartphone Moderno
 * (práctica formativa y exploración, excluido del Modo Examen BOJA):
 *  - `PCSim.PHONE_SCREW_BITS`: puntas de precisión (P2, Y000, 3IP, PH000).
 *  - `PCSim.PHONE_TOOL_ICONS`: miniaturas SVG para la bandeja ESD.
 *  - `PCSim.PHONE_PHASES`: 8 fases · 31 pasos ordenados de forma realista:
 *      · Fases 1–4: DESMONTAJE completo pieza a pieza (apagado en pantalla,
 *        cama caliente 80 °C, ventosa 3D, extracción directa de OLED, cámaras,
 *        biometría, placa lógica, bloque inferior, cámara de vapor, batería
 *        14× 3IP + pulso 12 V y retirada de tapa trasera revelando bobina Qi2).
 *      · Fases 5–7: MONTAJE completo pieza a pieza en orden inverso real.
 *      · Fase 8: TEST VISUAL Y CALIBRACIÓN Post-Reparación interactivo.
 *  - `PCSim.PHONE_CONNECTORS`: 6 buses FPC placa-a-cable con SVG cara a cara.
 *  - `PCSim.PHONE_LEARN_DETAILS`: fichas didácticas contextuales (sin 3D en
 *    el paso de apagado `prep_poweroff`).
 *  - `PCSim.PHONE_EXPLORE_ITEMS`: 12 fichas interactivas para el Modo Explorar.
 *
 * Orden de carga: tras `phases.js` y `learn-details.js`, antes de `explore.js`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /** Catálogo de puntas de destornillador de precisión para smartphones modernos. */
  PCSim.PHONE_SCREW_BITS = {
    P2: {
      code: 'P2',
      name: 'Pentalobe P2 (0,8 mm)',
      color: '#0284c7',
      usage: '2 tornillos externos de seguridad junto al puerto USB-C inferior.'
    },
    Y000: {
      code: 'Y000',
      name: 'Tri-Point Y000 (0,6 mm)',
      color: '#7c3aed',
      usage: 'Chapas blindadas de conectores FPC (pantalla, batería, cámaras y Qi2).'
    },
    '3IP': {
      code: '3IP',
      name: 'Torx Plus 3IP',
      color: '#d97706',
      usage: '14 micro-tornillos perimetrales de la bandeja estructural de batería.'
    },
    PH000: {
      code: 'PH000',
      name: 'Phillips #000 / Separador',
      color: '#059669',
      usage: 'Anclajes de placa lógica, cámara de vapor, motor háptico, altavoz y USB-C.'
    }
  };

  /** Iconos SVG vectoriales para herramientas, tornillería y calibración móvil. */
  const TOOL_ICONS = {
    esd_poweroff: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <rect x="14" y="8" width="36" height="26" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
      <rect x="19" y="15" width="9" height="12" rx="2" fill="#22c55e"/>
      <rect x="30" y="15" width="14" height="12" rx="2" fill="rgba(255,255,255,0.12)" stroke="#475569" stroke-width="1"/>
      <rect x="50" y="17" width="3" height="8" rx="1" fill="#38bdf8"/>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#0f172a" text-anchor="middle">&lt;25% · OFF</text>
    </svg>`,
    pentalobe_p2: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <circle cx="32" cy="19" r="13" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/>
      <polygon points="32,10 34.8,15.5 40.8,16.4 36.4,20.6 37.5,26.6 32,23.8 26.5,26.6 27.6,20.6 23.2,16.4 29.2,15.5" fill="#0284c7"/>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#0369a1" text-anchor="middle">PENTALOBE P2</text>
    </svg>`,
    heat_pad: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <rect x="9" y="11" width="46" height="23" rx="6" fill="#fff7ed" stroke="#f97316" stroke-width="2"/>
      <path d="M21 28 C19 23, 23 20, 21 16 M32 28 C30 23, 34 20, 32 16 M43 28 C41 23, 45 20, 43 16" stroke="#ea580c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <text x="32" y="44" font-size="7.0" font-weight="800" fill="#c2410c" text-anchor="middle">CAMA 80 °C</text>
    </svg>`,
    suction_picks: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M14 30 C14 17, 36 17, 36 30 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.8"/>
      <rect x="23" y="11" width="4" height="10" rx="1.5" fill="#0284c7"/>
      <circle cx="25" cy="9" r="5" fill="none" stroke="#0284c7" stroke-width="2.2"/>
      <polygon points="41,14 55,22 45,32" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="32" y="44" font-size="7.0" font-weight="800" fill="#0369a1" text-anchor="middle">VENTOSA 3D</text>
    </svg>`,
    tripoint_y000: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <circle cx="32" cy="19" r="13" fill="#f3e8ff" stroke="#7c3aed" stroke-width="2.2"/>
      <path d="M32 19 L32 10 M32 19 L40 24 M32 19 L24 24" stroke="#7c3aed" stroke-width="3.2" stroke-linecap="round"/>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#6d28d9" text-anchor="middle">TRI-POINT Y000</text>
    </svg>`,
    torx_3ip: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <circle cx="32" cy="19" r="13" fill="#fef3c7" stroke="#d97706" stroke-width="2.2"/>
      <polygon points="32,10 35,14 40,14 37.5,19 40,24 35,24 32,28 29,24 24,24 26.5,19 24,14 29,14" fill="#d97706"/>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#b45309" text-anchor="middle">14× TORX 3IP</text>
    </svg>`,
    phillips_000: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <circle cx="32" cy="19" r="13" fill="#d1fae5" stroke="#059669" stroke-width="2.2"/>
      <path d="M32 11 V27 M24 19 H40" stroke="#059669" stroke-width="3.2" stroke-linecap="round"/>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#047857" text-anchor="middle">PHILLIPS #000</text>
    </svg>`,
    spudger_bat: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <rect x="12" y="13" width="22" height="14" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="1.8"/>
      <path d="M23 16 L19 21 H23 L21 25 L27 19 H23 Z" fill="#facc15"/>
      <path d="M36 27 L52 11" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
      <path d="M35 28 L39 24" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
      <text x="32" y="44" font-size="7.1" font-weight="800" fill="#b45309" text-anchor="middle">FLEX BATERÍA</text>
    </svg>`,
    flex_fpc: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M10 31 C16 18, 26 17, 36 18" stroke="#1e293b" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect x="33" y="11" width="22" height="15" rx="2.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
      <g fill="#facc15">
        <rect x="36" y="14" width="2.2" height="9"/><rect x="40" y="14" width="2.2" height="9"/>
        <rect x="44" y="14" width="2.2" height="9"/><rect x="48" y="14" width="2.2" height="9"/>
      </g>
      <text x="32" y="44" font-size="7.2" font-weight="800" fill="#0f172a" text-anchor="middle">CONECTOR FPC</text>
    </svg>`,
    electro_12v: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <rect x="12" y="9" width="40" height="24" rx="5" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
      <path d="M21 21 H29 M25 17 V25" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M36 21 H44" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
      <text x="32" y="44" font-size="7.1" font-weight="800" fill="#1d4ed8" text-anchor="middle">PULSO 12V ADH.</text>
    </svg>`,
    ip68_seal: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <rect x="19" y="6" width="26" height="30" rx="5" fill="none" stroke="#0ea5e9" stroke-width="3" stroke-dasharray="4 2"/>
      <rect x="23" y="10" width="18" height="22" rx="3" fill="rgba(14,165,233,0.12)"/>
      <text x="32" y="45" font-size="7.1" font-weight="800" fill="#0369a1" text-anchor="middle">JUNTA IP68</text>
    </svg>`,
    calib_tool: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <circle cx="32" cy="19" r="13" fill="#ecfdf5" stroke="#10b981" stroke-width="2.2"/>
      <path d="M25 19 L30 24 L39 14" fill="none" stroke="#059669" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="32" y="44" font-size="7.1" font-weight="800" fill="#047857" text-anchor="middle">TEST VISUAL</text>
    </svg>`
  };
  PCSim.PHONE_TOOL_ICONS = TOOL_ICONS;

  /* ================= CONECTORES FPC (INSPECCIÓN CARA A CARA Y GUÍA) ================= */
  function buildFpcSocketSvg(pins, accent, label) {
    const count = Math.min(12, Math.max(4, pins));
    let pads = '';
    const startX = 56;
    const span = 128;
    const step = span / count;
    for (let i = 0; i < count; i++) {
      const px = startX + i * step + 2;
      pads += `<rect x="${px.toFixed(1)}" y="46" width="${Math.max(4, step - 4).toFixed(1)}" height="14" rx="1.2" fill="#facc15" stroke="#854d0e" stroke-width="0.6"/>`;
      pads += `<rect x="${px.toFixed(1)}" y="74" width="${Math.max(4, step - 4).toFixed(1)}" height="14" rx="1.2" fill="#facc15" stroke="#854d0e" stroke-width="0.6"/>`;
    }
    return `<svg viewBox="0 0 240 134" class="fpc-svg">
      <rect x="8" y="8" width="224" height="118" rx="14" fill="#18202c" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
      <g stroke="rgba(148,163,184,0.18)" stroke-width="1">
        <line x1="20" y1="30" x2="220" y2="30"/><line x1="20" y1="104" x2="220" y2="104"/>
      </g>
      <rect x="44" y="38" width="152" height="58" rx="8" fill="#0f172a" stroke="${accent}" stroke-width="2.2"/>
      <rect x="52" y="44" width="136" height="46" rx="4" fill="#1e293b"/>
      <rect x="64" y="61" width="112" height="12" rx="3" fill="#0b111b" stroke="#475569" stroke-width="1"/>
      ${pads}
      <polygon points="120,26 112,38 128,38" fill="${accent}"/>
      <circle cx="30" cy="67" r="4.5" fill="#94a3b8" stroke="#475569"/>
      <circle cx="210" cy="67" r="4.5" fill="#94a3b8" stroke="#475569"/>
      <text x="120" y="120" fill="#cbd5e1" font-family="monospace" font-size="9.5" font-weight="700" text-anchor="middle">${label} · MUESCA PIN 1</text>
    </svg>`;
  }

  function buildFpcPlugSvg(pins, accent, label) {
    const count = Math.min(12, Math.max(4, pins));
    let pads = '';
    const startX = 58;
    const span = 124;
    const step = span / count;
    for (let i = 0; i < count; i++) {
      const px = startX + i * step + 2;
      pads += `<rect x="${px.toFixed(1)}" y="50" width="${Math.max(3.5, step - 4).toFixed(1)}" height="11" rx="1" fill="#fde047"/>`;
      pads += `<rect x="${px.toFixed(1)}" y="73" width="${Math.max(3.5, step - 4).toFixed(1)}" height="11" rx="1" fill="#fde047"/>`;
    }
    return `<svg viewBox="0 0 240 134" class="fpc-svg">
      <path d="M84,96 L84,132 L156,132 L156,96 Z" fill="#1e293b" stroke="#334155" stroke-width="1.5"/>
      <path d="M96,98 V130 M108,98 V130 M120,98 V130 M132,98 V130 M144,98 V130" stroke="#b45309" stroke-width="1.6" opacity="0.75"/>
      <rect x="46" y="38" width="148" height="58" rx="8" fill="#111827" stroke="${accent}" stroke-width="2.4"/>
      <rect x="54" y="46" width="132" height="42" rx="4" fill="#1f2937"/>
      <rect x="66" y="62" width="108" height="10" rx="2.5" fill="#d97706" opacity="0.45"/>
      ${pads}
      <polygon points="120,24 111,36 129,36" fill="${accent}"/>
      <text x="120" y="18" fill="${accent}" font-family="monospace" font-size="9.5" font-weight="800" text-anchor="middle">▲ PIN 1 · ${label}</text>
    </svg>`;
  }

  const FPC_MAP = {
    fpc_qi2: {
      id: 'fpc_qi2',
      title: 'Conector Flex Carga Inalámbrica Qi2',
      socketTitle: 'Zócalo Qi2 / NFC en chasis',
      plugTitle: 'Cabezal Flex Bobina Qi2',
      pins: 8,
      role: 'Energía + NFC',
      voltage: '5 V – 15 V Inductivo · Bus I²C',
      accent: '#f59e0b',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea la marca triangular superior (Pin 1) del flex de la bobina Qi2 con la muesca superior del zócalo. Presiona suavemente con espátula plástica hasta notar el clic.',
      errorHint: 'La marca ▲ PIN 1 del cabezal flex Qi2 no coincide con la muesca superior del zócalo. Gira el conector antes de presionar.',
      renderSocket: () => buildFpcSocketSvg(8, '#f59e0b', 'J_QI2_16P'),
      renderPlug: () => buildFpcPlugSvg(8, '#f59e0b', 'QI2 / NFC')
    },
    fpc_biometric: {
      id: 'fpc_biometric',
      title: 'Bus FPC Módulo Biométrico 3D + Coaxial RF',
      socketTitle: 'Zócalo Biométrico en Placa Lógica',
      plugTitle: 'Flex Sensor IR + Proyector de Puntos',
      pins: 10,
      role: 'Datos cifrados + Óptica IR',
      voltage: '1,8 V / 3,3 V · Enlace seguro Enclave',
      accent: '#8b5cf6',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'El módulo biométrico 3D es muy sensible a la estática y a los pines doblados. Alinea el marcador Pin 1 arriba antes de encajar el cabezal plano.',
      errorHint: 'El bus FPC biométrico está girado. Alinea ▲ PIN 1 con la muesca superior del zócalo.',
      renderSocket: () => buildFpcSocketSvg(10, '#8b5cf6', 'J_BIO3D_24P'),
      renderPlug: () => buildFpcPlugSvg(10, '#8b5cf6', 'BIO 3D')
    },
    fpc_camera: {
      id: 'fpc_camera',
      title: 'Triple Bus MIPI-CSI (Cámaras 48 MP + LiDAR)',
      socketTitle: 'Banco de Zócalos MIPI en Placa Lógica',
      plugTitle: 'Cabezales Flex Bloque Triple Cámara',
      pins: 12,
      role: 'Datos alta velocidad MIPI-CSI',
      voltage: '1,2 V / 2,8 V · Bus OIS + LiDAR',
      accent: '#0ea5e9',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Alinea el triángulo indicador del bus óptico con la muesca del zócalo MIPI. Nunca fuerces el encaje en ángulo: debe entrar paralelo a la placa.',
      errorHint: 'Los conectores FPC de cámara no están alineados con la muesca Pin 1 del banco MIPI.',
      renderSocket: () => buildFpcSocketSvg(12, '#0ea5e9', 'J_CAM48_MIPI'),
      renderPlug: () => buildFpcPlugSvg(12, '#0ea5e9', 'CAM 48MP')
    },
    fpc_usbc: {
      id: 'fpc_usbc',
      title: 'Conector Flex Inferior (USB-C 10 Gbps + Háptico + Altavoz)',
      socketTitle: 'Zócalo Inferior en Placa Lógica',
      plugTitle: 'Flex Puerto USB-C y Audio',
      pins: 10,
      role: 'Carga PD + Datos USB 3 + Audio',
      voltage: '5 V – 20 V USB-PD · Líneas D+/D−/TX/RX',
      accent: '#10b981',
      initialAngle: 180,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Verifica la orientación de Pin 1 del flex inferior. Este bus agrupa la entrada USB-PD, micrófono primario, altavoz y señal del actuador háptico.',
      errorHint: 'El cabezal flex inferior está mal orientado respecto a la muesca Pin 1.',
      renderSocket: () => buildFpcSocketSvg(10, '#10b981', 'J_USBC_LOWER'),
      renderPlug: () => buildFpcPlugSvg(10, '#10b981', 'USB-C / HAPTIC')
    },
    fpc_display: {
      id: 'fpc_display',
      title: 'Bus FPC Pantalla OLED LTPO 120 Hz + Táctil',
      socketTitle: 'Zócalo OLED / Táctil en Placa Lógica',
      plugTitle: 'Flex Pantalla OLED LTPO',
      pins: 12,
      role: 'Vídeo MIPI-DSI + Digitalizador 120 Hz',
      voltage: '1,8 V / 4,6 V OLED · EEPROM calibración',
      accent: '#0284c7',
      initialAngle: 90,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Acopla la pantalla OLED ANTES de conectar la batería para evitar picos en el circuito driver OLED.',
      errorHint: 'El flex de la pantalla OLED no coincide con la muesca superior Pin 1.',
      renderSocket: () => buildFpcSocketSvg(12, '#0284c7', 'J_OLED_LTPO'),
      renderPlug: () => buildFpcPlugSvg(12, '#0284c7', 'OLED 120Hz')
    },
    fpc_battery: {
      id: 'fpc_battery',
      title: 'Conector de Potencia Batería Li-Ion (Último en conectar)',
      socketTitle: 'Zócalo de Batería en Placa Lógica',
      plugTitle: 'Flex Batería Bandeja 3IP',
      pins: 6,
      role: 'Alimentación principal + BMS',
      voltage: '3,88 V nominal (4,48 V máx.) · Bus I²C',
      accent: '#ef4444',
      initialAngle: 270,
      correctAngle: 0,
      stepDeg: 90,
      keyFeature: 'Regla de oro ESD: la batería es el ÚLTIMO conector en acoplarse al cerrar el terminal, tras comprobar que todos los demás flex están en su sitio.',
      errorHint: 'El conector de alimentación de la batería está girado respecto a la muesca Pin 1.',
      renderSocket: () => buildFpcSocketSvg(6, '#ef4444', 'J_BATT_MAIN'),
      renderPlug: () => buildFpcPlugSvg(6, '#ef4444', 'BATT 3.88V')
    }
  };

  PCSim.PHONE_CONNECTORS = {
    MAP: FPC_MAP,
    get(id) {
      return FPC_MAP[id] || null;
    },
    listAll() {
      return Object.values(FPC_MAP);
    },
    renderGuideHtml() {
      const bitsHtml = Object.values(PCSim.PHONE_SCREW_BITS).map((b) => `
        <div class="sguide-bit-card">
          <div class="sguide-bit-badge" style="background:${b.color}18;color:${b.color};border-color:${b.color}44">${b.code}</div>
          <div>
            <strong>${b.name}</strong>
            <p>${b.usage}</p>
          </div>
        </div>
      `).join('');

      const connsHtml = Object.values(FPC_MAP).map((c) => `
        <div class="sguide-conn-card">
          <div class="sguide-conn-head">
            <strong>${c.title}</strong>
            <span class="sguide-role-pill" style="background:${c.accent}18;color:${c.accent}">${c.role}</span>
          </div>
          <div class="sguide-conn-svg">${c.renderSocket()}</div>
          <div class="sguide-conn-meta">
            <span><strong>Tensión / Bus:</strong> ${c.voltage}</span>
            <p>${c.keyFeature}</p>
          </div>
        </div>
      `).join('');

      return `
        <section class="sguide-section">
          <h3>🔩 Puntas de destornillador de precisión (Smartphone Moderno)</h3>
          <div class="sguide-bits-grid">${bitsHtml}</div>
        </section>
        <section class="sguide-section">
          <h3>⚡ Protocolo ESD, adhesivo electro-despegable (12 V) y estanqueidad IP68</h3>
          <div class="sguide-protocol-grid">
            <div class="sguide-proto-item">
              <strong>1. Descarga &lt;25 % y orden ESD</strong>
              <p>Descarga la batería por debajo del 25 % antes de abrir. Desconecta el flex de batería <strong>primero</strong> y reconéctalo <strong>el último</strong>.</p>
            </div>
            <div class="sguide-proto-item">
              <strong>2. Desmontaje ordenado y pulso 12 V</strong>
              <p>Retira módulos superiores antes de extraer los 14× Torx Plus 3IP y aplicar el pulso seguro de 12 V CC para despegar la batería.</p>
            </div>
            <div class="sguide-proto-item">
              <strong>3. Montaje, sellado IP68 y test visual</strong>
              <p>Ensambla en orden inverso, coloca una junta IP68 nueva y supera el test visual de pantalla, Qi2, biometría, cámaras y térmica.</p>
            </div>
          </div>
        </section>
        <section class="sguide-section">
          <h3>🔌 Mapa de conectores FPC placa-a-cable</h3>
          <div class="sguide-conns-grid">${connsHtml}</div>
        </section>
      `;
    }
  };

  /* ============================================================================
   * 8 FASES · 31 PASOS (DESMONTAJE PIEZA A PIEZA → MONTAJE → TEST VISUAL)
   * ============================================================================ */
  PCSim.PHONE_PHASES = [
    /* ---------------- FASE 1: DESMONTAJE · APERTURA FRONTAL ---------------- */
    {
      id: 'phone_dis_opening',
      number: 1,
      title: '1. DESMONTAJE · APERTURA FRONTAL',
      view: 'phone_closed',
      summary: 'Comenzamos el desmontaje completo aplicando el protocolo ESD: apagar el terminal (<25 %), retirar tornillos P2, calentar en cama térmica a 80 °C, abrir con ventosa 3D, desconectar la batería primero y retirar la pantalla OLED.',
      instructions: [
        'Pulsa directamente el botón «⏻ Apagar (<25 %)» en la parte inferior de la pantalla del teléfono.',
        'Retira los 2 tornillos de seguridad inferiores junto al puerto USB-C con punta Pentalobe P2.',
        'Arrastra (o haz clic para mover) el teléfono sobre la cama caliente a 80 °C para ablandar el adhesivo IP68.',
        'Aplica la ventosa 3D y las púas de apertura para levantar la pantalla OLED en bisagra lateral.',
        'Ya con el chasis abierto, desconecta PRIMERO el flex de la batería con espátula ESD.',
        'Mueve directamente la pantalla OLED abierta desde el lateral izquierdo hacia la bandeja ESD de piezas desmontadas.'
      ],
      steps: [
        {
          id: 'prep_poweroff',
          label: 'Apagar terminal en pantalla (<25 % ESD)',
          shortLabel: 'Apagar <25 %',
          svgIcon: TOOL_ICONS.esd_poweroff,
          directAction: true,
          requires: [],
          target: { x: 41.2, y: 74.2, w: 17.6, h: 10.6, label: '⏻ Pulsar Apagar' },
          successMsg: 'Terminal apagado con batería al 18 % (<25 %). Protocolo térmico y ESD listo.'
        },
        {
          id: 'open_pentalobe',
          label: 'Retirar 2× tornillos Pentalobe P2',
          shortLabel: 'Retirar P2',
          svgIcon: TOOL_ICONS.pentalobe_p2,
          screwBit: 'P2',
          sound: 'screw',
          requires: ['prep_poweroff'],
          target: { x: 45.2, y: 86.2, w: 9.6, h: 6.2, label: '2× Pentalobe P2 inferiores' },
          successMsg: 'Retirados los 2 tornillos de seguridad Pentalobe P2 junto al puerto USB-C.'
        },
        {
          id: 'open_heat',
          label: 'Mover teléfono a la cama caliente (80 °C)',
          shortLabel: 'Cama 80 °C',
          svgIcon: TOOL_ICONS.heat_pad,
          sound: 'heat',
          dragPhoneToHeat: true,
          requires: ['open_pentalobe'],
          target: { x: 67.0, y: 14.0, w: 26.5, h: 72.0, label: 'Cama caliente 80 °C' },
          successMsg: 'Teléfono calentado en la plancha térmica a 80 °C: el sello perimetral IP68 ya está blando.'
        },
        {
          id: 'open_suction',
          label: 'Abrir pantalla con Ventosa 3D y púas',
          shortLabel: 'Ventosa 3D',
          svgIcon: TOOL_ICONS.suction_picks,
          requires: ['open_heat'],
          target: { x: 40.5, y: 54.0, w: 19.0, h: 31.0, label: 'Aplicar Ventosa 3D' },
          successMsg: 'Ventosa 3D y púas liberan el marco: pantalla OLED abierta en bisagra lateral.'
        },
        {
          id: 'open_battery_disconnect',
          label: 'Desconectar flex batería (Regla de oro ESD)',
          shortLabel: 'Desconectar Bat.',
          svgIcon: TOOL_ICONS.spudger_bat,
          subView: 'phone_open',
          requires: ['open_suction'],
          target: { x: 49.0, y: 31.0, w: 9.5, h: 11.5, label: 'Conector batería (1º)' },
          successMsg: '¡Correcto! Batería desconectada en primer lugar con espátula plástica ESD.'
        },
        {
          id: 'open_display_remove',
          label: 'Mover pantalla OLED a la bandeja ESD',
          shortLabel: 'Retirar OLED',
          img: 'assets/parts/phone/display_oled.png',
          subView: 'phone_open',
          actionType: 'extract',
          extractBox: { x: 17.5, y: 10.6, w: 21.8, h: 78.0 },
          extractImg: 'assets/parts/phone/oled_back.png',
          extractLabel: 'Pantalla OLED LTPO',
          requires: ['open_suction'],
          safetyRequires: ['open_battery_disconnect'],
          safetyError: '¡Peligro de cortocircuito! Debes desconectar PRIMERO el flex de la batería antes de retirar la pantalla OLED.',
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar OLED en Bandeja ESD' },
          successMsg: 'Pantalla OLED LTPO desconectada y depositada de forma segura en la bandeja ESD.'
        }
      ]
    },

    /* -------- FASE 2: DESMONTAJE · CÁMARAS, PLACA LÓGICA E INFERIOR -------- */
    {
      id: 'phone_dis_modules',
      number: 2,
      title: '2. DESMONTAJE · CÁMARAS, PLACA E INFERIOR',
      view: 'phone_open',
      summary: 'Con la pantalla retirada y sin corriente, desmontamos pieza a pieza los módulos internos superiores e inferiores moviéndolos hacia la bandeja ESD antes de liberar la cámara de vapor y la batería.',
      instructions: [
        'Mueve el bloque Triple Cámara 48 MP + LiDAR fuera del chasis hacia la bandeja ESD (soltando Y000 y los 3 flex MIPI).',
        'Extrae el Módulo Biométrico Frontal 3D (IR + proyector) moviéndolo hacia la bandeja ESD.',
        'Retira la Placa Lógica Apilada (SoC 3 nm) desplazándola fuera del tercio superior hacia la bandeja ESD.',
        'Extrae el bloque inferior (Motor Háptico LRA, Altavoz y Puerto USB-C modular) hacia la bandeja ESD.'
      ],
      steps: [
        {
          id: 'dis_camera_triple',
          label: 'Extraer Triple Cámara 48 MP + LiDAR',
          shortLabel: 'Sacar Cámaras',
          img: 'assets/parts/phone/camera_triple.png',
          actionType: 'extract',
          extractBox: { x: 50.6, y: 12.2, w: 9.2, h: 19.2 },
          extractImg: 'assets/parts/phone/camera_triple.png',
          extractLabel: 'Triple Cámara 48 MP',
          screwBit: 'Y000',
          requires: [],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Triple Cámara en Bandeja' },
          successMsg: 'Chapa Y000 y 3× flex MIPI liberados: bloque Triple Cámara 48 MP + LiDAR retirado a la bandeja ESD.'
        },
        {
          id: 'dis_biometric',
          label: 'Extraer Módulo Biométrico Frontal 3D',
          shortLabel: 'Sacar Biometría',
          img: 'assets/parts/phone/biometric_front.png',
          actionType: 'extract',
          extractBox: { x: 46.0, y: 11.2, w: 7.6, h: 7.4 },
          extractImg: 'assets/parts/phone/biometric_front.png',
          extractLabel: 'Biometría 3D IR',
          requires: ['dis_camera_triple'],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Biometría 3D en Bandeja' },
          successMsg: 'Módulo Biométrico 3D retirado sujetándolo por el bastidor metálico sin tocar las lentes IR.'
        },
        {
          id: 'dis_logic_board',
          label: 'Extraer Placa Lógica Apilada (SoC 3 nm)',
          shortLabel: 'Sacar Placa',
          img: 'assets/parts/phone/logic_board.png',
          actionType: 'extract',
          extractBox: { x: 40.2, y: 12.2, w: 11.4, h: 19.6 },
          extractImg: 'assets/parts/phone/logic_board.png',
          extractLabel: 'Placa Lógica 3 nm',
          screwBit: 'PH000',
          requires: ['dis_biometric'],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Placa Lógica en Bandeja' },
          successMsg: 'Separadores #000 retirados y Placa Lógica Apilada (SoC 3 nm) extraída limpiamente.'
        },
        {
          id: 'dis_lower_modules',
          label: 'Extraer USB-C, Motor Háptico y Altavoz',
          shortLabel: 'Sacar Bloque Inf.',
          img: 'assets/parts/phone/usbc_speaker.png',
          actionType: 'extract',
          extractBox: { x: 40.4, y: 76.5, w: 19.6, h: 12.5 },
          extractImg: 'assets/parts/phone/usbc_speaker.png',
          extractLabel: 'USB-C + Háptico + Altavoz',
          screwBit: 'PH000',
          requires: ['dis_logic_board'],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Bloque Inferior en Bandeja' },
          successMsg: 'Bloque inferior completo (puerto USB-C modular, actuador háptico LRA y altavoz) desmontado.'
        }
      ]
    },

    /* ------ FASE 3: DESMONTAJE · CÁMARA DE VAPOR Y BATERÍA (14× 3IP) ------ */
    {
      id: 'phone_dis_battery',
      number: 3,
      title: '3. DESMONTAJE · TÉRMICA Y BATERÍA (14× 3IP)',
      view: 'phone_open',
      summary: 'Despejado el chasis, retiramos ahora la cámara de vapor de cobre y extraemos la batería en su secuencia real: retirar los 14 tornillos Torx Plus 3IP → aplicar pulso 12 V para despegar el adhesivo → retirar la bandeja metálica.',
      instructions: [
        'Mueve la Cámara de Vapor de Cobre (y su pad térmico) hacia la bandeja ESD.',
        'Usa la punta Torx Plus 3IP para extraer los 14 micro-tornillos perimetrales de la bandeja de batería.',
        'Aplica el pulso controlado de 12 V CC sobre la cavidad para debilitar el adhesivo electro-despegable.',
        'Mueve la Batería Li-Ion en bandeja metálica hacia la bandeja ESD dejando el chasis unibody vacío.'
      ],
      steps: [
        {
          id: 'dis_vapor_chamber',
          label: 'Extraer Cámara de Vapor de Cobre + Pad',
          shortLabel: 'Sacar Vapor',
          img: 'assets/parts/phone/vapor_chamber.png?v=2',
          actionType: 'extract',
          extractBox: { x: 53.0, y: 31.2, w: 6.7, h: 45.0 },
          extractImg: 'assets/parts/phone/vapor_chamber.png?v=2',
          extractLabel: 'Cámara de Vapor',
          screwBit: 'PH000',
          requires: [],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Cámara de Vapor en Bandeja' },
          successMsg: 'Cámara de Vapor de Cobre y pad térmico retirados sin doblar la lámina sellada al vacío.'
        },
        {
          id: 'dis_bat_screws_3ip',
          label: 'Extraer 14× tornillos Torx Plus (3IP)',
          shortLabel: 'Quitar 14× 3IP',
          svgIcon: TOOL_ICONS.torx_3ip,
          screwBit: '3IP',
          sound: 'screw',
          requires: ['dis_vapor_chamber'],
          target: { x: 40.4, y: 31.5, w: 14.0, h: 45.0, label: 'Retirar 14× Torx 3IP' },
          successMsg: 'Los 14 micro-tornillos Torx Plus 3IP de la bandeja metálica han sido extraídos.'
        },
        {
          id: 'dis_bat_electro_12v',
          label: 'Aplicar pulso 12 V (despegar adhesivo)',
          shortLabel: 'Pulso 12 V',
          svgIcon: TOOL_ICONS.electro_12v,
          sound: 'heat',
          requires: ['dis_bat_screws_3ip'],
          target: { x: 40.6, y: 31.8, w: 13.4, h: 44.2, label: 'Aplicar 12 V CC a batería' },
          successMsg: 'Pulso de 12 V CC aplicado: el adhesivo electro-despegable se ha liberado sin apalancar la celda.'
        },
        {
          id: 'dis_bat_tray_remove',
          label: 'Extraer Batería en bandeja metálica',
          shortLabel: 'Sacar Batería',
          img: 'assets/parts/phone/battery_tray.png',
          actionType: 'extract',
          extractBox: { x: 40.3, y: 31.2, w: 13.8, h: 45.2 },
          extractImg: 'assets/parts/phone/battery_tray.png',
          extractLabel: 'Batería Bandeja 3IP',
          requires: ['dis_bat_electro_12v'],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Batería en Bandeja ESD' },
          successMsg: 'Batería Li-Ion en bandeja extraída con seguridad. ¡El chasis unibody interior está completamente vacío!'
        }
      ]
    },

    /* ------ FASE 4: DESMONTAJE · TAPA TRASERA DE VIDRIO Y ACCESO QI2 ------ */
    {
      id: 'phone_dis_rear',
      number: 4,
      title: '4. DESMONTAJE · TAPA TRASERA Y QI2',
      view: 'phone_rear',
      summary: 'Volteamos el terminal para el servicio trasero: calentamos la ventana de vidrio templado en la cama térmica y retiramos la tapa trasera dejando al descubierto la bobina magnética Qi2 y su conector FPC.',
      instructions: [
        'Mueve el teléfono boca abajo a la cama caliente (80 °C) para ablandar el adhesivo de la ventana trasera.',
        'Retira la tapa trasera de vidrio templado moviéndola hacia la bandeja ESD para dejar visible la bobina Qi2.',
        'Retira la chapa Tri-Point Y000 y desconecta el flex FPC de la bobina de carga inalámbrica Qi2.'
      ],
      steps: [
        {
          id: 'dis_rear_heat',
          label: 'Calentar trasera en cama térmica (80 °C)',
          shortLabel: 'Cama 80 °C',
          svgIcon: TOOL_ICONS.heat_pad,
          sound: 'heat',
          dragPhoneToHeat: true,
          requires: [],
          target: { x: 67.0, y: 14.0, w: 26.5, h: 72.0, label: 'Cama caliente 80 °C (Trasera)' },
          successMsg: 'Adhesivo de la ventana trasera de vidrio reblandecido a 80 °C.'
        },
        {
          id: 'dis_rear_glass_lift',
          label: 'Retirar tapa trasera de vidrio (revela Qi2)',
          shortLabel: 'Retirar Tapa',
          img: 'assets/parts/phone/rear_glass_qi2.png',
          actionType: 'extract',
          extractBox: { x: 40.3, y: 35.2, w: 19.4, h: 53.3 },
          extractImg: 'assets/parts/phone/rear_glass_qi2.png',
          extractLabel: 'Tapa Vidrio Trasero',
          requires: ['dis_rear_heat'],
          target: { x: 68.5, y: 12.0, w: 26.0, h: 76.0, label: 'Soltar Tapa Trasera en Bandeja' },
          successMsg: '¡Tapa trasera retirada! Ahora queda al descubierto la bobina magnética Qi2, su flex FPC y la chapa Y000.'
        },
        {
          id: 'dis_rear_qi2_flex',
          label: 'Retirar chapa Y000 y soltar flex Qi2',
          shortLabel: 'Soltar Qi2/Y000',
          svgIcon: TOOL_ICONS.tripoint_y000,
          screwBit: 'Y000',
          sound: 'screw',
          requires: ['dis_rear_glass_lift'],
          target: { x: 53.2, y: 52.0, w: 8.4, h: 13.5, label: 'Chapa Y000 + Flex Qi2' },
          successMsg: 'Blindaje Y000 y flex Qi2 desconectados. ¡Desmontaje completo finalizado! Pasamos al MONTAJE.'
        }
      ]
    },

    /* -------- FASE 5: MONTAJE · CIERRE TRASERO, BATERÍA Y TÉRMICA -------- */
    {
      id: 'phone_mnt_base',
      number: 5,
      title: '5. MONTAJE · QI2, BATERÍA Y TÉRMICA',
      view: 'phone_rear',
      summary: 'Con todo desmontado y revisado, iniciamos el montaje completo en orden inverso: reconectar y sellar el conjunto trasero Qi2, instalar la batería en bandeja con 14× 3IP y montar la cámara de vapor de cobre.',
      instructions: [
        'Conecta el flex Qi2 (inspección Pin 1), fija su chapa Y000 y cierra la tapa trasera de vidrio templado.',
        'Ya en el chasis interior vacío, coloca y alinea la Batería Li-Ion en bandeja metálica (flex desconectado).',
        'Aprieta en cruz los 14 micro-tornillos Torx Plus 3IP de la bandeja de batería.',
        'Coloca la nueva lámina de interfaz térmica de grafito en la zona del SoC.',
        'Instala, orienta y fija con tornillos #000 la Cámara de Vapor de Cobre.'
      ],
      steps: [
        {
          id: 'mnt_rear_qi2_seal',
          label: 'Conectar flex Qi2, Y000 y sellar tapa trasera',
          shortLabel: 'Montar Qi2/Tapa',
          img: 'assets/parts/phone/rear_glass_qi2.png',
          connectorId: 'fpc_qi2',
          screwBit: 'Y000',
          requires: [],
          target: { x: 40.3, y: 35.2, w: 19.4, h: 53.3, label: 'Conectar Qi2 y sellar trasera' },
          successMsg: 'Flex Qi2 acoplado, blindaje Y000 fijado y ventana trasera de vidrio sellada. Volvemos al interior.'
        },
        {
          id: 'mnt_bat_tray',
          label: 'Instalar Batería Li-Ion en bandeja metálica',
          shortLabel: 'Montar Batería',
          img: 'assets/parts/phone/battery_tray.png',
          subView: 'phone_open',
          requires: ['mnt_rear_qi2_seal'],
          target: { x: 40.6, y: 31.8, w: 13.4, h: 44.2, label: 'Cavidad bandeja batería' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Flex FPC arriba derecha · Pestañas alineadas',
            caption: 'Orienta la bandeja metálica con el conector flex de la batería hacia la esquina superior derecha.'
          },
          successMsg: 'Batería Li-Ion en bandeja asentada (el flex permanece desconectado hasta la Fase 7 por seguridad ESD).'
        },
        {
          id: 'mnt_bat_screws_3ip',
          label: 'Fijar 14× tornillos Torx Plus (3IP)',
          shortLabel: 'Fijar 14× 3IP',
          svgIcon: TOOL_ICONS.torx_3ip,
          subView: 'phone_open',
          screwBit: '3IP',
          sound: 'screw',
          requires: ['mnt_bat_tray'],
          target: { x: 40.4, y: 31.5, w: 14.0, h: 45.0, label: 'Perímetro 14× Torx 3IP' },
          successMsg: '14 micro-tornillos Torx Plus 3IP apretados en cruz sobre la bandeja estructural.'
        },
        {
          id: 'mnt_thermal_pad',
          label: 'Colocar interfaz térmica de grafito (SoC)',
          shortLabel: 'Pad Térmico',
          img: 'assets/parts/phone/thermal_pad.png?v=2',
          subView: 'phone_open',
          requires: ['mnt_bat_screws_3ip'],
          target: { x: 41.6, y: 20.6, w: 8.2, h: 9.4, label: 'Cavidad térmica SoC' },
          successMsg: 'Pad térmico de grafito encajado exactamente en la cavidad del SoC sin burbujas de aire.'
        },
        {
          id: 'mnt_vapor_chamber',
          label: 'Instalar Cámara de Vapor de Cobre + #000',
          shortLabel: 'Cámara Vapor',
          img: 'assets/parts/phone/vapor_chamber.png?v=2',
          subView: 'phone_open',
          screwBit: 'PH000',
          sound: 'screw',
          requires: ['mnt_thermal_pad'],
          target: { x: 52.8, y: 31.0, w: 7.0, h: 45.4, label: 'Canal térmico cobre' },
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Recorte superior hacia bloque óptico · Canal vertical',
            caption: 'Orienta la cámara de vapor alineando el recorte superior con la bahía de cámaras.'
          },
          successMsg: 'Cámara de Vapor de Cobre montada y atornillada (#000). Puedes pulsar «🌡 Mapa térmico» para inspeccionarla.'
        }
      ]
    },

    /* ------ FASE 6: MONTAJE · PLACA LÓGICA, BIOMETRÍA Y TRIPLE CÁMARA ------ */
    {
      id: 'phone_mnt_core',
      number: 6,
      title: '6. MONTAJE · PLACA, BIOMETRÍA Y CÁMARAS',
      view: 'phone_open',
      summary: 'Ensamblamos el bloque de cómputo y óptica en el tercio superior del chasis: placa lógica apilada, módulo biométrico 3D y triple cámara 48 MP + LiDAR con sus buses FPC.',
      instructions: [
        'Instala, orienta y fija (#000) la Placa Lógica Apilada (SoC 3 nm) en la bahía superior izquierda.',
        'Instala el Módulo Biométrico Frontal 3D y acopla su conector flex FPC + coaxial RF.',
        'Coloca la Triple Cámara 48 MP + LiDAR, acopla los 3 flex MIPI-CSI y asegura la chapa Tri-Point Y000.'
      ],
      steps: [
        {
          id: 'mnt_logic_board',
          label: 'Instalar Placa Lógica Apilada + #000',
          shortLabel: 'Placa Lógica',
          img: 'assets/parts/phone/logic_board.png',
          screwBit: 'PH000',
          sound: 'screw',
          requires: [],
          target: { x: 40.4, y: 12.2, w: 11.4, h: 19.6, label: 'Bahía Placa Lógica' },
          align: {
            initialAngle: 270,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Blindajes EMI arriba · Zócalos FPC hacia el centro',
            caption: 'Alinea la geometría en L de la placa lógica sobre los separadores de masa (GND).'
          },
          successMsg: 'Placa Lógica Apilada (SoC 3 nm) asentada y fijada con separadores Phillips #000.'
        },
        {
          id: 'mnt_biometric',
          label: 'Instalar Biometría 3D + Flex FPC',
          shortLabel: 'Biometría 3D',
          img: 'assets/parts/phone/biometric_front.png',
          connectorId: 'fpc_biometric',
          requires: ['mnt_logic_board'],
          target: { x: 45.8, y: 11.2, w: 8.2, h: 11.5, label: 'Alojamiento y Zócalo Biometría' },
          successMsg: 'Módulo Biométrico 3D montado con ópticas limpias y bus FPC cifrado acoplado.'
        },
        {
          id: 'mnt_camera_triple',
          label: 'Instalar Triple Cámara 48 MP + Flex + Y000',
          shortLabel: 'Triple Cámara',
          img: 'assets/parts/phone/camera_triple.png',
          connectorId: 'fpc_camera',
          screwBit: 'Y000',
          sound: 'screw',
          requires: ['mnt_biometric'],
          target: { x: 50.2, y: 12.2, w: 9.6, h: 20.0, label: 'Plateau Triple Cámara + Y000' },
          successMsg: 'Triple Cámara 48 MP + LiDAR instalada, 3× flex MIPI-CSI conectados y blindaje Y000 asegurado.'
        }
      ]
    },

    /* ------ FASE 7: MONTAJE · BLOQUE INFERIOR, SELLO IP68 Y CIERRE ------ */
    {
      id: 'phone_mnt_close',
      number: 7,
      title: '7. MONTAJE · INFERIOR, IP68 Y CIERRE',
      view: 'phone_open',
      summary: 'Completamos el montaje instalando el módulo inferior, colocando un nuevo marco estanco IP68, reconectando la pantalla OLED, enchufando la batería EN ÚLTIMO LUGAR y cerrando con los 2× Pentalobe P2.',
      instructions: [
        'Instala el bloque inferior (Puerto USB-C, Motor Háptico LRA y Altavoz), conecta su flex FPC y fija tornillos #000.',
        'Coloca el nuevo marco adhesivo perimetral estanco IP68 alrededor del chasis limpio.',
        'Conecta los flex FPC de la pantalla OLED LTPO (siempre con la batería aún desconectada).',
        'Reconecta el flex de la batería EN ÚLTIMO LUGAR (regla de oro ESD) y fija la chapa Tri-Point Y000.',
        'Cierra la pantalla OLED sobre el marco IP68 y aprieta los 2 tornillos inferiores Pentalobe P2.'
      ],
      steps: [
        {
          id: 'mnt_lower_modules',
          label: 'Instalar USB-C, Háptico, Altavoz + Flex + #000',
          shortLabel: 'Bloque Inferior',
          img: 'assets/parts/phone/usbc_speaker.png',
          connectorId: 'fpc_usbc',
          screwBit: 'PH000',
          sound: 'screw',
          requires: [],
          target: { x: 40.4, y: 76.0, w: 19.6, h: 13.0, label: 'Bahía inferior USB-C/Háptico/Altavoz' },
          successMsg: 'Puerto USB-C 10 Gbps, actuador háptico LRA y altavoz inferior instalados y conectados.'
        },
        {
          id: 'mnt_ip68_seal',
          label: 'Colocar nuevo marco adhesivo IP68',
          shortLabel: 'Junta IP68',
          svgIcon: TOOL_ICONS.ip68_seal,
          requires: ['mnt_lower_modules'],
          target: { x: 39.2, y: 10.2, w: 21.6, h: 79.6, label: 'Perímetro sello IP68' },
          successMsg: 'Junta perimetral IP68 nueva colocada sin pliegues para devolver la estanqueidad.'
        },
        {
          id: 'mnt_display_flex',
          label: 'Conectar flex pantalla OLED LTPO',
          shortLabel: 'Flex OLED',
          img: 'assets/parts/phone/display_oled.png',
          connectorId: 'fpc_display',
          requires: ['mnt_lower_modules'],
          sealRequires: ['mnt_ip68_seal'],
          sealError: '¡Atención! Coloca primero el nuevo marco adhesivo IP68 antes de acoplar y cerrar la pantalla.',
          target: { x: 48.0, y: 24.0, w: 11.0, h: 11.0, label: 'Zócalo FPC OLED' },
          successMsg: 'Pantalla OLED LTPO acoplada en bisagra y buses MIPI-DSI / táctil conectados.'
        },
        {
          id: 'mnt_battery_reconnect',
          label: 'Reconectar batería (Último flex) + Y000',
          shortLabel: 'Conectar Bat.',
          svgIcon: TOOL_ICONS.spudger_bat,
          connectorId: 'fpc_battery',
          screwBit: 'Y000',
          sound: 'screw',
          requires: ['mnt_lower_modules'],
          safetyRequires: ['mnt_display_flex'],
          safetyError: '¡Regla de seguridad ESD! Conecta primero la pantalla OLED y reconecta la batería SIEMPRE en último lugar.',
          target: { x: 49.0, y: 31.5, w: 9.6, h: 10.8, label: 'Conector batería (Último)' },
          successMsg: 'Batería reconectada en último lugar y blindaje asegurado con Tri-Point Y000.'
        },
        {
          id: 'mnt_close_pentalobe',
          label: 'Cerrar pantalla y fijar 2× Pentalobe P2',
          shortLabel: 'Cerrar + P2',
          svgIcon: TOOL_ICONS.pentalobe_p2,
          subView: 'phone_closed',
          screwBit: 'P2',
          sound: 'screw',
          requires: ['mnt_battery_reconnect'],
          target: { x: 45.2, y: 86.2, w: 9.6, h: 6.2, label: 'Cierre 2× Pentalobe P2' },
          successMsg: 'Pantalla sellada y 2× Pentalobe P2 fijados. ¡Arrancando Test Visual y Calibración!'
        }
      ]
    },

    /* --------- FASE 8: TEST VISUAL Y CALIBRACIÓN POST-REPARACIÓN --------- */
    {
      id: 'phone_seal_calibration',
      number: 8,
      title: '8. TEST VISUAL Y CALIBRACIÓN',
      view: 'calibration_suite',
      summary: 'Ejecuta las 5 pruebas visuales en directo sobre la pantalla del Smartphone Moderno para calibrar pantalla OLED 120 Hz, carga Qi2/BMS, biometría 3D IR, triple cámara OIS/LiDAR y disipación térmica + háptica.',
      instructions: [
        'Pulsa cada prueba en el banco visual de diagnóstico y observa la respuesta en tiempo real en la pantalla del teléfono.',
        'Verifica: 1) OLED 120 Hz y Táctil, 2) Batería BMS y Carga Qi2, 3) Malla IR Biometría 3D, 4) Ópticas OIS + LiDAR y 5) Termografía + Háptica LRA + USB-C.',
        'Al superar las 5 pruebas visuales, pulsa «Finalizar práctica» para ver el resumen completo de taller.'
      ],
      steps: [
        {
          id: 'post_calibration_run',
          label: 'Suite de Test Visual y Calibración (5 pruebas)',
          shortLabel: 'Test Visual OS',
          svgIcon: TOOL_ICONS.calib_tool,
          subView: 'calibration_suite',
          calibrationStep: true,
          requires: [],
          target: { x: 40, y: 20, w: 20, h: 60, label: 'Test visual del sistema' },
          successMsg: '¡Las 5 pruebas visuales y calibraciones superadas! Smartphone Moderno verificado.'
        }
      ]
    }
  ];

  /* ================= FICHAS DIDÁCTICAS CONTEXTUALES (#learn-part-card) ================= */
  PCSim.PHONE_LEARN_DETAILS = {
    prep_poweroff: {
      category: 'Seguridad ESD · Smartphone',
      viewer3d: null, // Sin vista 3D en el paso de apagado
      description: 'Antes de abrir el teléfono, descarga la batería por debajo del 25 % para reducir el riesgo de fuga térmica y apaga completamente el terminal pulsando el botón inferior de la pantalla.',
      examples: ['Carga segura: <25 % (18 % actual)', 'Pulsera y alfombrilla ESD conectadas']
    },
    open_pentalobe: {
      category: 'Tornillería de seguridad',
      viewer3d: 'phone_tools',
      description: 'Los dos tornillos junto al puerto USB-C sujetan la pestaña inferior de la pantalla OLED al chasis unibody. Usa exclusivamente punta Pentalobe P2 (0,8 mm).',
      examples: ['Punta Pentalobe P2 (0,8 mm)', '2 tornillos inferiores de ~6,8 mm']
    },
    open_heat: {
      category: 'Cama caliente · 80 °C',
      viewer3d: 'phone_display',
      description: 'Desplaza el teléfono a la cama caliente a 80 °C para ablandar uniformemente el marco adhesivo estanco IP68 sin dañar el panel OLED.',
      examples: ['Plancha térmica regulada a 80 °C · 90 s', 'Ablandamiento uniforme del sello IP68']
    },
    open_suction: {
      category: 'Apertura frontal · Ventosa 3D',
      viewer3d: 'phone_tools',
      description: 'Aplica tracción vertical controlada con la ventosa sobre el borde inferior e introduce las púas plásticas menos de 3 mm para abrir la pantalla OLED en bisagra hacia la izquierda.',
      examples: ['Inserción máxima de púas: 3 mm', 'Bisagra hacia el lateral izquierdo']
    },
    open_battery_disconnect: {
      category: 'Regla de oro ESD',
      viewer3d: 'phone_battery',
      description: 'Con el chasis abierto, desconecta PRIMERO el conector FPC de la batería utilizando una espátula de nailon ESD (nunca herramientas metálicas) para cortar VCC_MAIN.',
      examples: ['Prioridad: 1º en desconectar', 'Espátula plástica ESD (spudger)']
    },
    open_display_remove: {
      category: 'Desmontaje · Pantalla OLED',
      viewer3d: 'phone_display',
      description: 'Soltados sus dos flex FPC (MIPI-DSI y sensores), arrastra la propia pantalla OLED abierta fuera del chasis hasta la bandeja ESD de piezas desmontadas.',
      examples: ['Panel 6,3" OLED LTPO 1–120 Hz', 'Mover directamente a la bandeja ESD']
    },
    dis_camera_triple: {
      category: 'Desmontaje · Óptica 48 MP',
      viewer3d: 'phone_camera',
      description: 'Retira la chapa Tri-Point Y000, desconecta los 3 cables flex MIPI-CSI y extrae el bloque de Triple Cámara 48 MP + LiDAR hacia la bandeja ESD sin tocar las lentes.',
      examples: ['3× Sensores 48 MP + LiDAR', 'Chapa blindada Tri-Point Y000']
    },
    dis_biometric: {
      category: 'Desmontaje · Biometría 3D',
      viewer3d: 'phone_biometric',
      description: 'Suelta su flex cifrado y mueve el Módulo Biométrico Frontal 3D (cámara IR + proyector de puntos) hacia la bandeja sujetándolo solo por el bastidor lateral.',
      examples: ['Prohibido tocar las lentes IR', 'Almacenar protegido del polvo']
    },
    dis_logic_board: {
      category: 'Desmontaje · Placa Lógica',
      viewer3d: 'phone_logic_board',
      description: 'Desatornilla los separadores Phillips #000 y extrae la Placa Lógica Apilada (SoC 3 nm + 12 GB LPDDR5X + 5G) comprobando que todos los flex estén libres.',
      examples: ['Doble PCB apilada en sándwich', 'Separadores Phillips #000 de masa']
    },
    dis_lower_modules: {
      category: 'Desmontaje · Bloque Inferior',
      viewer3d: 'phone_usbc_speaker',
      description: 'Retira la micro-tornillería #000 y extrae el Puerto USB-C modular, el Motor Háptico Lineal (LRA) y la caja acústica del Altavoz Inferior hacia la bandeja ESD.',
      examples: ['USB-C 10 Gbps + Actuador LRA + Altavoz', 'Clasificar tornillos por longitud']
    },
    dis_vapor_chamber: {
      category: 'Desmontaje · Térmica',
      viewer3d: 'phone_vapor',
      description: 'Una vez desmontada la placa lógica, retira los anclajes #000 y extrae la Cámara de Vapor de Cobre sin doblarla ni perforar su sellado al vacío.',
      examples: ['Cobre sellado al vacío con micro-malla', 'No doblar ni apalancar con metal']
    },
    dis_bat_screws_3ip: {
      category: 'Desmontaje · 14× Torx Plus 3IP',
      viewer3d: 'phone_battery',
      description: 'Con el chasis despejado, retira los 14 micro-tornillos perimetrales Torx Plus 3IP que sujetan la bandeja metálica de la batería.',
      examples: ['Punta Torx Plus 3IP', '14 tornillos perimetrales en bandeja']
    },
    dis_bat_electro_12v: {
      category: 'Desmontaje · Pulso 12 V',
      viewer3d: 'phone_battery',
      description: 'Con los 14 tornillos 3IP ya retirados, aplica un pulso controlado de 12 V CC durante ~45–60 s para debilitar químicamente el adhesivo electro-despegable bajo la batería.',
      examples: ['Tensión controlada: 12 V CC', 'Libera la celda sin palancas ni disolventes']
    },
    dis_bat_tray_remove: {
      category: 'Desmontaje · Batería Li-Ion',
      viewer3d: 'phone_battery',
      description: 'Con tornillos y adhesivo ya liberados, mueve la bandeja rígida con la batería Li-Ion hacia la bandeja ESD dejando el chasis unibody 100 % vacío.',
      examples: ['Celda 3,88 V en bastidor de acero', 'Chasis listo para limpieza y montaje']
    },
    dis_rear_heat: {
      category: 'Desmontaje trasero · Cama 80 °C',
      viewer3d: 'phone_rear_glass',
      description: 'Coloca el terminal boca abajo sobre la cama caliente a 80 °C para ablandar el adhesivo perimetral de la ventana trasera de vidrio templado.',
      examples: ['Cama térmica 80 °C', 'Ventana trasera independiente del interior']
    },
    dis_rear_glass_lift: {
      category: 'Desmontaje · Tapa Trasera',
      viewer3d: 'phone_rear_glass',
      description: 'Levanta y mueve la tapa trasera de vidrio hacia la bandeja ESD. Al retirarla queda al descubierto la bobina magnética de carga inalámbrica Qi2, su antena NFC y la chapa Y000.',
      examples: ['Descubre la bobina inductiva Qi2', 'Permite servicio trasero independiente']
    },
    dis_rear_qi2_flex: {
      category: 'Desmontaje · Flex Qi2 y Y000',
      viewer3d: 'phone_rear_glass',
      description: 'Retira la chapa metálica con punta Tri-Point Y000 y desconecta el flex FPC de la bobina Qi2 para completar el desmontaje.',
      examples: ['Punta Tri-Point Y000', 'Conector FPC Qi2 / NFC de 16 pines']
    },
    mnt_rear_qi2_seal: {
      category: 'Montaje · Qi2 y Tapa Trasera',
      viewer3d: 'phone_rear_glass',
      description: 'Iniciamos el montaje conectando el flex Qi2 (verificando Pin 1), asegurando el blindaje Y000 y sellando la tapa trasera de vidrio templado.',
      examples: ['Carga inalámbrica Qi2 25 W + NFC', 'Blindaje Tri-Point Y000']
    },
    mnt_bat_tray: {
      category: 'Montaje · Batería en Bandeja',
      viewer3d: 'phone_battery',
      description: 'Coloca y orienta la batería Li-Ion en bandeja metálica en la cavidad central dejando su flex FPC desconectado hasta el final por seguridad ESD.',
      examples: ['Flex en esquina superior derecha', 'Mantener desconectado hasta Fase 7']
    },
    mnt_bat_screws_3ip: {
      category: 'Montaje · 14× Torx Plus 3IP',
      viewer3d: 'phone_battery',
      description: 'Aprieta en secuencia alterna (en cruz) los 14 micro-tornillos Torx Plus 3IP para distribuir uniformemente la sujeción de la bandeja estructural.',
      examples: ['Punta Torx Plus 3IP', 'Apriete progresivo en cruz']
    },
    mnt_thermal_pad: {
      category: 'Montaje · Interfaz Térmica',
      viewer3d: 'phone_vapor',
      description: 'Coloca la nueva lámina de interfaz térmica de grafito sobre la zona de contacto del SoC sin bolsas de aire.',
      examples: ['Grafito + pad térmico de alta conductividad', 'Evita thermal throttling']
    },
    mnt_vapor_chamber: {
      category: 'Montaje · Cámara de Vapor',
      viewer3d: 'phone_vapor',
      description: 'Asienta la Cámara de Vapor de Cobre en el canal térmico y asegura sus tornillos #000. Activa «🌡 Mapa térmico» para ver la transferencia de calor hacia el chasis.',
      examples: ['Cobre sellado láser + micro-malla', 'Tornillos Phillips #000']
    },
    mnt_logic_board: {
      category: 'Montaje · Placa Lógica',
      viewer3d: 'phone_logic_board',
      description: 'Alinea la Placa Lógica Apilada (SoC 3 nm) evitando pellizcar cables flex y fija los separadores Phillips #000 que aseguran continuidad de tierra (GND).',
      examples: ['SoC 3 nm + 12 GB LPDDR5X', 'Separadores #000 + masa GND']
    },
    mnt_biometric: {
      category: 'Montaje · Biometría 3D',
      viewer3d: 'phone_biometric',
      description: 'Encaja el Módulo Biométrico Frontal 3D en su soporte superior y acopla su conector FPC cifrado verificando la marca ▲ Pin 1.',
      examples: ['Cámara IR + Proyector 30.000 pts', 'Conector FPC 24p + micro-coaxial RF']
    },
    mnt_camera_triple: {
      category: 'Montaje · Triple Cámara 48 MP',
      viewer3d: 'phone_camera',
      description: 'Coloca el bloque óptico de 48 MP + LiDAR, acopla los 3 buses MIPI-CSI en plano y fija la chapa metálica de retención con tornillos Tri-Point Y000.',
      examples: ['3× MIPI-CSI + Sensor-Shift OIS', 'Blindaje metálico Y000']
    },
    mnt_lower_modules: {
      category: 'Montaje · Bloque Inferior',
      viewer3d: 'phone_usbc_speaker',
      description: 'Instala el Puerto USB-C modular (10 Gbps), el Motor Háptico Lineal (LRA) y el Altavoz Inferior, acopla su conector FPC y atornilla con Phillips #000.',
      examples: ['USB-C 3.2 + Actuador LRA + Altavoz', 'Fijación firme sin vibraciones']
    },
    mnt_ip68_seal: {
      category: 'Montaje · Estanqueidad IP68',
      viewer3d: 'phone_chassis',
      description: 'Coloca el marco adhesivo troquelado IP68 sobre el borde limpio del chasis unibody para restaurar la protección frente al polvo y el agua.',
      examples: ['Certificación IP68', 'Obligatorio antes de cerrar la pantalla']
    },
    mnt_display_flex: {
      category: 'Montaje · Flex Pantalla OLED',
      viewer3d: 'phone_display',
      description: 'Con la batería aún desconectada, acerca la pantalla OLED en bisagra lateral y acopla sus conectores FPC (MIPI-DSI y sensores) verificando Pin 1.',
      examples: ['Conectar SIEMPRE antes de la batería', '2× flex FPC OLED 120 Hz']
    },
    mnt_battery_reconnect: {
      category: 'Regla de oro inversa ESD',
      viewer3d: 'phone_battery',
      description: 'Una vez conectados todos los buses lógicos, acopla el flex de la batería EN ÚLTIMO LUGAR y coloca la chapa protectora con tornillos Tri-Point Y000.',
      examples: ['Último conector en enchufarse', 'Chapa de retención Tri-Point Y000']
    },
    mnt_close_pentalobe: {
      category: 'Cierre mecánico final',
      viewer3d: 'phone_chassis',
      description: 'Asienta el perímetro de la pantalla OLED sobre la junta IP68 hasta encajar los clips y aprieta los 2 tornillos de seguridad Pentalobe P2.',
      examples: ['2× Pentalobe P2 inferiores', 'Paso previo al Test Visual']
    },
    post_calibration_run: {
      category: 'Test Visual y Calibración',
      viewer3d: 'phone_chassis',
      description: 'Ejecuta en la pantalla interactiva las 5 pruebas visuales de diagnóstico: OLED 120 Hz, Qi2/BMS, escáner facial IR 3D, triple cámara OIS/LiDAR y termografía + háptica.',
      examples: ['5 pruebas visuales interactivas', 'Verificación completa post-montaje']
    }
  };

  if (PCSim.LEARN_DETAILS) {
    Object.assign(PCSim.LEARN_DETAILS, PCSim.PHONE_LEARN_DETAILS);
  }

  /* ================= 12 FICHAS PARA EL MODO EXPLORAR ================= */
  PCSim.PHONE_EXPLORE_ITEMS = [
    {
      id: 'exp_phone_chassis',
      equipment: 'phone',
      viewer3d: 'phone_chassis',
      examples: ['Aluminio anodizado CNC unibody', 'Apertura estrictamente frontal', 'Estanqueidad IP68'],
      title: 'Smartphone Moderno — Arquitectura Interna Unibody',
      shortTitle: 'Mapa Interno Móvil',
      category: 'Smartphone · Arquitectura',
      thumb: 'assets/stages/stage_phone_open.png',
      stageImg: 'assets/stages/stage_phone_open.png',
      isFullScene: true,
      summary: 'Chasis unibody de aluminio forjado en caliente mecanizado por CNC. Requiere apertura frontal por pantalla OLED para acceder a batería, cámara de vapor, placa lógica y módulos internos.',
      specs: [
        ['Material chasis', 'Aluminio anodizado forjado unibody'],
        ['Vía de apertura', 'Estrictamente frontal (pantalla OLED)'],
        ['Reparabilidad', 'Bandeja batería atornillada + calibración'],
        ['Estanqueidad', 'Junta perimetral IP68 sustituible']
      ],
      tips: [
        'Usa siempre púas plásticas ESD para no marcar ni desconchar el anodizado del chasis.',
        'La placa lógica y cámaras se agrupan en el tercio superior para maximizar el espacio de la batería y la cámara de vapor.'
      ],
      hotspots: [
        { num: 1, x: 45.5, y: 22.0, title: 'Bahía Placa Lógica Apilada', desc: 'Aloja el PCB de doble capa con SoC 3 nm, 12 GB LPDDR5X, NAND NVMe y módem 5G.' },
        { num: 2, x: 55.2, y: 21.5, title: 'Plateau Óptico 48 MP + LiDAR', desc: 'Recorte mecanizado en aluminio para los tres sensores de 48 MP y el escáner de profundidad LiDAR.' },
        { num: 3, x: 47.0, y: 54.0, title: 'Cavidad de Batería Atornillada', desc: 'Aloja la celda Li-Ion dentro de una bandeja metálica fijada con 14 tornillos Torx Plus 3IP y adhesivo 12 V.' },
        { num: 4, x: 55.4, y: 52.0, title: 'Canal de Cámara de Vapor de Cobre', desc: 'Conduce el calor desde el SoC hacia el bastidor unibody mediante evaporación-condensación.' },
        { num: 5, x: 45.0, y: 82.0, title: 'Bahía Motor Háptico y Puerto USB-C', desc: 'Zona inferior con actuador lineal LRA, puerto USB-C modular (10 Gbps) y caja acústica del altavoz.' }
      ],
      quiz: {
        q: '¿Por qué cara se accede obligatoriamente a la batería y placa lógica en este chasis unibody de aluminio?',
        options: ['Por el cristal trasero (acceso dual)', 'Por la pantalla frontal OLED con calor controlado y ventosa', 'Deslizando el marco lateral'],
        correct: 1,
        explain: 'El chasis unibody de aluminio limita la ventana trasera a la bobina Qi2, por lo que el acceso interno es exclusivamente frontal.'
      }
    },
    {
      id: 'exp_phone_display',
      equipment: 'phone',
      viewer3d: 'phone_display',
      examples: ['OLED LTPO 6,3" 1–120 Hz', 'Digitalizador táctil integrado', 'Bus MIPI-DSI'],
      title: 'Pantalla OLED LTPO 6,3" (1–120 Hz)',
      shortTitle: 'Pantalla OLED',
      category: 'Smartphone · Visualización',
      thumb: 'assets/parts/phone/display_oled.png',
      stageImg: 'assets/parts/phone/display_oled.png',
      summary: 'Conjunto de pantalla plana de 6,3" con panel OLED LTPO adaptativo, digitalizador táctil integrado y dos cables flex FPC laterales muy delicados.',
      specs: [
        ['Panel', '6,3" OLED LTPO · 1 a 120 Hz adaptativo'],
        ['Protección', 'Cristal reforzado + sello perimetral IP68'],
        ['Conectores', '2× flex FPC (MIPI-DSI + sensores frontales)'],
        ['Post-cambio', 'Calibración software (brillo y color)']
      ],
      tips: [
        'Calienta en cama térmica a ~80 °C antes de usar la ventosa e introduce las púas menos de 3 mm para no rasgar los flex.',
        'Desconecta SIEMPRE la batería antes de soltar el flex OLED para proteger el circuito driver del panel.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 18, title: 'Isla Superior de Sensores', desc: 'Abertura óptica transparente para el módulo biométrico 3D, cámara frontal y sensor ambiental.' },
        { num: 2, x: 50, y: 52, title: 'Matriz OLED LTPO', desc: 'Cada píxel emite su propia luz sin retroiluminación trasera, logrando negros puros y mínimo grosor.' },
        { num: 3, x: 76, y: 66, title: 'Cables Flex FPC Dorados', desc: 'Conducen la señal de vídeo MIPI-DSI y el digitalizador táctil hacia la placa lógica.' }
      ],
      quiz: {
        q: '¿Qué debes hacer justo después de abrir la pantalla OLED antes de retirarla?',
        options: ['Desconectar primero los cables de la pantalla', 'Desconectar primero el conector flex de la batería', 'Calentar la placa lógica'],
        correct: 1,
        explain: 'Desconectar la batería primero corta la alimentación principal y evita cortocircuitos al manipular los flex.'
      }
    },
    {
      id: 'exp_phone_battery',
      equipment: 'phone',
      viewer3d: 'phone_battery',
      examples: ['Celda Li-Ion 3,88 V en bastidor acero', '14× Torx Plus 3IP', 'Adhesivo 12 V'],
      title: 'Batería Li-Ion en Bandeja Atornillada (14× 3IP)',
      shortTitle: 'Batería 3IP',
      category: 'Smartphone · Energía',
      thumb: 'assets/parts/phone/battery_tray.png',
      stageImg: 'assets/parts/phone/battery_tray.png',
      summary: 'Aloja la celda de ion-litio dentro de un bastidor metálico estructural fijado con 14 micro-tornillos Torx Plus 3IP, combinado con adhesivo electro-despegable de 12 V.',
      specs: [
        ['Química / Tensión', 'Ion-Litio · 3,88 V nominal (~15,8 Wh)'],
        ['Fijación mecánica', 'Bandeja metálica + 14× Torx Plus 3IP'],
        ['Adhesivo interno', 'Liberación eléctrica controlada a 12 V CC'],
        ['Seguridad taller', 'Descargar siempre por debajo del 25 %']
      ],
      tips: [
        'Al desmontar: retira primero los 14 tornillos 3IP, aplica el pulso de 12 V y después levanta la bandeja rígida.',
        'Al montar: aprieta los 14 tornillos 3IP en cruz y reconecta el flex de batería en último lugar.'
      ],
      hotspots: [
        { num: 1, x: 22, y: 22, title: 'Conector Flex FPC + BMS', desc: 'Entrega corriente a la placa lógica y comunica temperatura, voltaje y ciclos vía bus BMS.' },
        { num: 2, x: 50, y: 52, title: 'Celda Li-Ion de Alta Densidad', desc: 'Protegida en los cuatro lados por el marco estampado de acero inoxidable.' },
        { num: 3, x: 78, y: 50, title: 'Pestañas Perimetrales Torx Plus 3IP', desc: '14 puntos de atornillado que convierten la batería en un módulo estructural sustituible.' }
      ],
      quiz: {
        q: '¿Qué tipo de tornillo fija la bandeja metálica de la batería en el Smartphone Moderno?',
        options: ['2× Pentalobe P2', '14× Torx Plus 3IP', '4× Tornillos ATX #6-32'],
        correct: 1,
        explain: 'La bandeja estructural de batería se asegura al chasis mediante 14 micro-tornillos Torx Plus 3IP.'
      }
    },
    {
      id: 'exp_phone_vapor',
      equipment: 'phone',
      viewer3d: 'phone_vapor',
      examples: ['Cámara de vapor de cobre sellada', 'Micro-malla capilar', 'Interfaz térmica de grafito'],
      title: 'Cámara de Vapor de Cobre con Micro-malla',
      shortTitle: 'Cámara Vapor',
      category: 'Smartphone · Refrigeración',
      thumb: 'assets/parts/phone/vapor_chamber.png',
      stageImg: 'assets/parts/phone/vapor_chamber.png',
      summary: 'Sistema de refrigeración por cambio de fase sellado al vacío. Su micro-malla capilar de cobre evapora fluido sobre el SoC y lo condensa transfiriendo calor al chasis de aluminio.',
      specs: [
        ['Material', 'Cobre ultrafino sellado por láser'],
        ['Estructura interna', 'Micro-malla capilar de retorno de fluido'],
        ['Acoplamiento', 'Interfaz térmica de grafito sobre SoC'],
        ['Disipación final', 'Reparto homogéneo al chasis aluminio']
      ],
      tips: [
        'No la dobles ni presiones con herramientas afiladas: si pierde el vacío deja de transferir calor eficazmente.',
        'Revisa que el pad térmico de grafito quede limpio y sin burbujas antes de montarla.'
      ],
      hotspots: [
        { num: 1, x: 36, y: 49, title: 'Parche Térmico sobre Zona SoC', desc: 'Recibe el calor directo del procesador de 3 nm y provoca la evaporación del fluido interno.' },
        { num: 2, x: 55, y: 54, title: 'Micro-malla Capilar de Cobre', desc: 'Canales microscópicos que guían el vapor y devuelven el líquido condensado al punto caliente.' },
        { num: 3, x: 70, y: 20, title: 'Sellado Perimetral Láser + Anclajes', desc: 'Mantiene la cámara hermética al vacío y fija la placa al chasis unibody.' }
      ],
      quiz: {
        q: '¿Cómo transporta el calor la cámara de vapor de cobre?',
        options: ['Mediante un micro-ventilador interno', 'Por evaporación y condensación continua de fluido en una micro-malla capilar', 'Usando únicamente aire estático'],
        correct: 1,
        explain: 'El fluido evapora sobre el SoC, se expande, condensa cediendo calor al aluminio y regresa por capilaridad.'
      }
    },
    {
      id: 'exp_phone_logic_board',
      equipment: 'phone',
      viewer3d: 'phone_logic_board',
      examples: ['SoC 3 nm + 12 GB LPDDR5X', 'PCB apilada en sándwich', 'Módem 5G / Wi-Fi 7'],
      title: 'Placa Lógica Apilada (SoC 3 nm + 5G)',
      shortTitle: 'Placa Lógica',
      category: 'Smartphone · Cómputo',
      thumb: 'assets/parts/phone/logic_board.png',
      stageImg: 'assets/parts/phone/logic_board.png',
      summary: 'Circuito impreso multicapa en arquitectura sándwich (dos PCB unidas por interposer) que integra SoC 3 nm, 12 GB LPDDR5X, NAND NVMe y radio 5G/Wi-Fi 7.',
      specs: [
        ['Formato', 'Doble PCB apilada compacta (tercio superior)'],
        ['Procesador', 'SoC 3 nm (CPU + GPU Ray Tracing + NPU IA)'],
        ['Protección', 'Blindajes metálicos EMI soldados'],
        ['Conectividad', 'Zócalos FPC dorados + micro-coaxial RF']
      ],
      tips: [
        'Sujétala siempre por los bordes sin tocar zócalos FPC ni micro-condensadores SMD.',
        'Verifica antes de atornillarla que ningún cable flex quede atrapado debajo.'
      ],
      hotspots: [
        { num: 1, x: 30, y: 52, title: 'Blindaje EMI del SoC 3 nm + LPDDR5X', desc: 'Protege el procesador y memoria frente a interferencias y actúa como puente térmico.' },
        { num: 2, x: 56, y: 52, title: 'Zócalos FPC Placa-a-Cable', desc: 'Conectores de ultra-alta densidad para pantalla, cámaras, batería, biometría y USB-C.' },
        { num: 3, x: 82, y: 62, title: 'Conector Micro-Coaxial RF + Masa', desc: 'Enlaza las antenas 5G/Wi-Fi del chasis y garantiza toma de tierra (GND).' }
      ],
      quiz: {
        q: '¿Por qué la placa lógica móvil utiliza un diseño apilado de doble PCB?',
        options: ['Para duplicar el peso del teléfono', 'Para reducir su superficie y liberar espacio interno para batería y cámara de vapor', 'Para poder insertar tarjetas PCIe'],
        correct: 1,
        explain: 'Apilar cómputo y radiofrecuencia reduce drásticamente el área ocupada dentro del chasis.'
      }
    },
    {
      id: 'exp_phone_camera',
      equipment: 'phone',
      viewer3d: 'phone_camera',
      examples: ['3× Sensores 48 MP + LiDAR', 'Sensor-Shift OIS 3D', 'Bus MIPI-CSI'],
      title: 'Módulo Triple Cámara 48 MP + LiDAR',
      shortTitle: 'Triple Cámara',
      category: 'Smartphone · Óptica',
      thumb: 'assets/parts/phone/camera_triple.png',
      stageImg: 'assets/parts/phone/camera_triple.png',
      summary: 'Bloque óptico unificado de precisión con tres sensores de 48 MP (gran angular con OIS por desplazamiento de sensor, ultra gran angular y teleobjetivo tetraprisma) más escáner LiDAR.',
      specs: [
        ['Resolución', '3× Sensores 48 MP (Gran Angular / UGA / Tele)'],
        ['Estabilización', 'Sensor-Shift OIS electromagnético 3D'],
        ['Conectores', '3× flex MIPI-CSI independientes'],
        ['Retención', 'Chapa blindada Tri-Point Y000']
      ],
      tips: [
        'Evita acercar imanes potentes a los actuadores OIS y jamás toques las lentes.',
        'Asegura los 3 flex FPC con su chapa Tri-Point Y000 antes de cerrar el terminal.'
      ],
      hotspots: [
        { num: 1, x: 39, y: 31, title: 'Sensor Gran Angular 48 MP (OIS)', desc: 'Cámara principal con estabilización por desplazamiento físico del sensor.' },
        { num: 2, x: 62, y: 42, title: 'Teleobjetivo Tetraprisma 48 MP', desc: 'Emplea un prisma óptico plegado para lograr zoom óptico largo en poco grosor.' },
        { num: 3, x: 50, y: 80, title: '3× Cables Flex MIPI-CSI', desc: 'Cada sensor dispone de su bus serie de alta velocidad hacia el ISP del SoC.' }
      ],
      quiz: {
        q: '¿Qué bus de datos de alta velocidad enlaza las cámaras móviles con la placa lógica?',
        options: ['SATA III', 'MIPI-CSI a través de conectores FPC', 'VGA analógico'],
        correct: 1,
        explain: 'Los sensores fotográficos móviles se comunican con el ISP mediante carriles MIPI-CSI sobre cables flex FPC.'
      }
    },
    {
      id: 'exp_phone_rear_glass',
      equipment: 'phone',
      viewer3d: 'phone_rear_glass',
      examples: ['Carga inalámbrica Qi2 25 W', 'Anillo magnético de alineación', 'Antena NFC'],
      title: 'Panel Trasero Vidrio Templado + Bobina Qi2',
      shortTitle: 'Vidrio + Qi2',
      category: 'Smartphone · Carga',
      thumb: 'assets/parts/phone/rear_glass_qi2.png',
      stageImg: 'assets/parts/phone/rear_glass_qi2.png',
      summary: 'Inserto trasero de vidrio templado acoplado en el chasis de aluminio unibody. Al retirar la tapa trasera queda al descubierto la bobina de cobre de carga inalámbrica Qi2, el anillo magnético y la antena NFC.',
      specs: [
        ['Estándar carga', 'Qi2 magnético hasta 25 W'],
        ['Material panel', 'Vidrio templado mate de alta resistencia'],
        ['Integración', 'Bobina cobre + imanes + NFC'],
        ['Servicio', 'Sustituible sin desmontar la placa lógica']
      ],
      tips: [
        'Si el vidrio está astillado, cúbrelo con cinta transparente antes de calentarlo en la cama térmica.',
        'Comprueba que la barra magnética apunte hacia la base antes de sellar la tapa.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 49, title: 'Bobina Inductiva de Cobre Qi2', desc: 'Recibe el campo magnético alterno del cargador inalámbrico y lo rectifica en corriente de carga.' },
        { num: 2, x: 50, y: 36, title: 'Anillo Magnético + Barra de Alineación', desc: 'Alinea accesorios magnéticos y cargadores Qi2 maximizando la eficiencia.' },
        { num: 3, x: 70, y: 64, title: 'Flex FPC Qi2 / NFC', desc: 'Transfiere la potencia inductiva y las comunicaciones NFC hacia la placa.' }
      ],
      quiz: {
        q: '¿Por qué el chasis de aluminio unibody incluye una ventana de vidrio templado en la trasera?',
        options: ['Solo por estética', 'Porque el aluminio bloquearía el campo magnético de la carga inalámbrica Qi2 y el NFC', 'Para refrigerar el altavoz'],
        correct: 1,
        explain: 'El metal apantalla la inducción electromagnética; la ventana de vidrio permite el paso limpio de energía Qi2 y NFC.'
      }
    },
    {
      id: 'exp_phone_biometric',
      equipment: 'phone',
      viewer3d: 'phone_biometric',
      examples: ['Cámara IR + Proyector 30.000 pts', 'Enclave Hardware seguro', 'Cámara frontal'],
      title: 'Módulo Biométrico Frontal 3D (IR + Proyector)',
      shortTitle: 'Biometría 3D',
      category: 'Smartphone · Seguridad',
      thumb: 'assets/parts/phone/biometric_front.png',
      stageImg: 'assets/parts/phone/biometric_front.png',
      summary: 'Conjunto óptico frontal que proyecta una matriz infrarroja de 30.000 puntos invisibles y captura el relieve 3D mediante una cámara IR dedicada junto a la cámara frontal.',
      specs: [
        ['Ópticas', 'Cámara IR + Proyector 3D + Cámara Selfie'],
        ['Seguridad', 'Datos procesados en Enclave Hardware'],
        ['Manipulación', 'Prohibido tocar las lentes o usar IPA'],
        ['Post-reparación', 'Calibración obligatoria en sistema']
      ],
      tips: [
        'Cualquier huella o polvo sobre el proyector infrarrojo degrada el reconocimiento 3D.',
        'Manipúlalo siempre sujetándolo por su bastidor metálico lateral.'
      ],
      hotspots: [
        { num: 1, x: 28, y: 40, title: 'Cámara Infrarroja (IR)', desc: 'Lee el patrón infrarrojo reflejado para construir un mapa matemático de profundidad 3D.' },
        { num: 2, x: 50, y: 40, title: 'Proyector de Puntos e Iluminador', desc: 'Emite luz infrarroja estructurada para funcionar incluso en oscuridad total.' },
        { num: 3, x: 72, y: 40, title: 'Cámara Frontal + Flex Cifrado', desc: 'Cámara RGB montada en el mismo bloque calibrado de fábrica.' }
      ],
      quiz: {
        q: '¿Qué precaución es crítica al manipular el módulo biométrico frontal 3D?',
        options: ['Limpiar las lentes con lija fina', 'No tocar las ventanas ópticas ni aplicar líquidos sobre el proyector IR', 'Desoldar el cable flex'],
        correct: 1,
        explain: 'Los residuos o arañazos en las ópticas IR impiden la lectura precisa de la malla de puntos 3D.'
      }
    },
    {
      id: 'exp_phone_haptic',
      equipment: 'phone',
      viewer3d: 'phone_haptic',
      examples: ['Actuador Resonante Lineal (LRA)', 'Masa de tungsteno', 'Latencia <10 ms'],
      title: 'Motor Háptico Lineal (Actuador LRA)',
      shortTitle: 'Motor Háptico',
      category: 'Smartphone · Háptica',
      thumb: 'assets/parts/phone/haptic_motor.png',
      stageImg: 'assets/parts/phone/haptic_motor.png',
      summary: 'Actuador resonante lineal (LRA) que desplaza una masa interna de tungsteno en línea recta mediante pulsos electromagnéticos, generando clics táctiles nítidos en menos de 10 ms.',
      specs: [
        ['Principio', 'Actuador Resonante Lineal (LRA)'],
        ['Latencia', 'Arranque y frenado en <10 ms'],
        ['Ubicación', 'Bahía inferior izquierda del chasis'],
        ['Fijación', 'Tornillos Phillips #000']
      ],
      tips: [
        'Si los tornillos de fijación quedan flojos, el motor producirá un zumbido metálico en lugar de un clic limpio.',
        'Desconecta su flex FPC antes de extraer el puerto USB-C adyacente.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 50, title: 'Carcasa Sellada con Masa de Tungsteno', desc: 'Oscila horizontalmente sobre resortes de precisión para producir vibraciones secas y silenciosas.' },
        { num: 2, x: 18, y: 50, title: 'Orejetas de Transmisión al Chasis', desc: 'Acoplan rígidamente el actuador al aluminio unibody.' },
        { num: 3, x: 76, y: 26, title: 'Flex FPC de Control Háptico', desc: 'Recibe señales de forma de onda precisa desde el amplificador háptico.' }
      ],
      quiz: {
        q: '¿Qué ventaja ofrece un motor háptico lineal (LRA) frente a un motor rotatorio clásico (ERM)?',
        options: ['Arranque y frenado casi instantáneos (<10 ms) con clics precisos', 'Consume 50 W de potencia', 'No necesita tornillos de sujeción'],
        correct: 0,
        explain: 'Un actuador lineal alcanza su resonancia y se detiene al instante, simulando botones físicos con precisión.'
      }
    },
    {
      id: 'exp_phone_usbc_speaker',
      equipment: 'phone',
      viewer3d: 'phone_usbc_speaker',
      examples: ['USB-C 3.2 (10 Gbps) + USB-PD', 'Caja acústica sellada IP68', 'Micrófono inferior'],
      title: 'Puerto Modular USB-C (10 Gbps) + Altavoz',
      shortTitle: 'USB-C + Altavoz',
      category: 'Smartphone · E/S y Audio',
      thumb: 'assets/parts/phone/usbc_speaker.png',
      stageImg: 'assets/parts/phone/usbc_speaker.png',
      summary: 'Subsistema inferior modular formado por el puerto USB-C (USB 3.2 10 Gbps + carga rápida USB-PD + micrófono primario) y la caja acústica estanca del altavoz inferior estéreo.',
      specs: [
        ['Puerto', 'USB-C modular · 10 Gbps · USB-PD'],
        ['Audio', 'Altavoz acústico sellado + micrófono'],
        ['Reparabilidad', 'Modular con micro-tornillería clasificada'],
        ['Protección', 'Juntas tóricas contra polvo y humedad']
      ],
      tips: [
        'Organiza los micro-tornillos en un mapa magnético porque tienen distintas longitudes.',
        'Antes de reemplazar el puerto, comprueba siempre si el fallo de carga se debe a pelusa compactada.'
      ],
      hotspots: [
        { num: 1, x: 30, y: 58, title: 'Receptáculo Metálico USB-C 10 Gbps', desc: 'Conector reversible con carga rápida USB-PD, salida DisplayPort y datos a 10 Gbps.' },
        { num: 2, x: 34, y: 34, title: 'Circuito Rígido-Flexible + Micrófono', desc: 'Enruta líneas de potencia y datos hacia la placa lógica e integra el micrófono.' },
        { num: 3, x: 74, y: 52, title: 'Caja Acústica del Altavoz Inferior', desc: 'Recinto sellado con membrana impermeable para sonido estéreo.' }
      ],
      quiz: {
        q: '¿Cuál es el principal reto al sustituir el puerto modular USB-C de un smartphone?',
        options: ['Va soldado directamente a la pantalla', 'Requiere retirar y ordenar una gran cantidad de micro-tornillos de distinta longitud', 'Necesita cambiar la cámara trasera'],
        correct: 1,
        explain: 'Aunque el módulo USB-C es sustituible, su fijación inferior implica clasificar numerosos micro-tornillos de longitudes distintas.'
      }
    },
    {
      id: 'exp_phone_tools',
      equipment: 'phone',
      viewer3d: 'phone_tools',
      examples: ['Pentalobe P2 · Tri-Point Y000', 'Torx Plus 3IP · Phillips #000', 'Spudger ESD + Ventosa 3D'],
      title: 'Kit de Precisión y Tornillería (P2 · Y000 · 3IP · #000)',
      shortTitle: 'Herramientas Móvil',
      category: 'Smartphone · Taller ESD',
      thumb: 'assets/parts/phone/tools_kit.png',
      stageImg: 'assets/parts/phone/tools_kit.png',
      summary: 'La reparación móvil profesional exige herramientas antiestáticas (ESD) y las cuatro puntas exactas para no pasar cabezas microscópicas ni provocar cortocircuitos.',
      specs: [
        ['Pentalobe P2', '2 tornillos externos inferiores (0,8 mm)'],
        ['Tri-Point Y000', 'Chapas blindadas de conectores FPC'],
        ['Torx Plus 3IP', '14 tornillos de la bandeja de batería'],
        ['Phillips #000', 'Placa lógica, cámara vapor, háptico y USB-C']
      ],
      tips: [
        'Nunca uses pinzas metálicas para levantar un conector de batería: utiliza siempre una espátula (spudger) de nailon ESD.',
        'Coloca cada tornillo sobre una alfombrilla magnética siguiendo el esquema exacto.'
      ],
      hotspots: [
        { num: 1, x: 25, y: 50, title: 'Destornillador de Precisión + 4 Puntas', desc: 'Mango giratorio con puntas imantadas P2, Y000, Torx Plus 3IP y Phillips #000.' },
        { num: 2, x: 52, y: 38, title: 'Ventosa y Púas de Apertura', desc: 'Separan el borde de la pantalla OLED tras el calor controlado a 80 °C sin marcar el aluminio.' },
        { num: 3, x: 74, y: 56, title: 'Espátula ESD y Pinzas Anguladas', desc: 'La espátula de nailon desconecta cables flex sin riesgo de cortocircuito eléctrico.' }
      ],
      quiz: {
        q: '¿Qué herramienta debe usarse SIEMPRE para desconectar el cable flex de la batería?',
        options: ['Un destornillador metálico plano', 'Una espátula de plástico/nailon antiestática (spudger ESD)', 'Unas tijeras de taller'],
        correct: 1,
        explain: 'Las herramientas metálicas pueden puentear pines de alimentación cercanos al zócalo de batería y dañar la placa lógica.'
      }
    },
    {
      id: 'exp_phone_rear_view',
      equipment: 'phone',
      viewer3d: 'phone_chassis',
      examples: ['Aluminio anodizado CNC', 'Plateau horizontal de cámaras', 'Ventana trasera de vidrio'],
      title: 'Exterior Trasero y Chasis Unibody Anodizado',
      shortTitle: 'Exterior Trasero',
      category: 'Smartphone · Estructura',
      thumb: 'assets/stages/stage_phone_rear.png',
      stageImg: 'assets/stages/stage_phone_rear.png',
      isFullScene: true,
      summary: 'Vista posterior del chasis unibody de aluminio anodizado con plateau óptico horizontal de ancho completo y panel trasero de vidrio templado centrado para carga inalámbrica Qi2.',
      specs: [
        ['Plateau óptico', 'Barra horizontal CNC (3× 48 MP + Flash + LiDAR)'],
        ['Acabado', 'Aluminio anodizado (proteger aristas en taller)'],
        ['Ventana trasera', 'Vidrio templado independiente (Qi2 / NFC)'],
        ['Estanqueidad', 'Juntas perimetrales contra agua y polvo']
      ],
      tips: [
        'Trabaja siempre sobre alfombrilla limpia: las virutas metálicas o tornillos sueltos rayan el anodizado.',
        'Verifica el estado de las juntas alrededor del plateau tras cualquier intervención trasera.'
      ],
      hotspots: [
        { num: 1, x: 45, y: 22, title: 'Triple Óptica 48 MP en Triángulo', desc: 'Lentes de cristal de zafiro protegidas por aros mecanizados sobre el plateau horizontal.' },
        { num: 2, x: 57, y: 22, title: 'Flash Adaptativo, Micrófono Trasero y LiDAR', desc: 'Desplazados al extremo derecho del plateau para equilibrar espacio interno.' },
        { num: 3, x: 50, y: 60, title: 'Ventana de Vidrio Templado (Qi2)', desc: 'Panel sustituible de forma independiente para reparaciones de rotura trasera o bobina magnética.' }
      ],
      quiz: {
        q: '¿Qué componente se encuentra detrás de la ventana rectangular de vidrio en la cara posterior?',
        options: ['El acceso directo para sacar la placa lógica', 'La bobina magnética de carga inalámbrica Qi2 y la antena NFC', 'La ranura de tarjeta microSD'],
        correct: 1,
        explain: 'La ventana trasera de vidrio aloja la bobina magnética Qi2 y la antena NFC, permitiendo su servicio independiente.'
      }
    }
  ];
})(window);
