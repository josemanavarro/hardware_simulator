/**
 * ============================================================================
 * js/viewer3d.js — Motor 3D interactivo 360° esculpido en CSS 3D (100% offline)
 * ============================================================================
 * Construye maquetas tridimensionales detalladas (`preserve-3d`) combinando:
 *  - Volúmenes biselados sin aristas de alambre (`createBox`, `createBeveledBox`),
 *  - Cilindros y tubos reales en 3 ejes (`createCylinderZ`, `createTubeX`, `createTubeY`)
 *    para heatpipes de cobre, cables trenzados, condensadores y pilas CMOS,
 *  - Aletas de aluminio apiladas físicamente (`createFinStack`),
 *  - Ventiladores axiales profundos con aros 3D y aspas curvadas animadas (`createFan3D`),
 *  - Texturas SVG vectoriales de alta definición generadas en data-URI.
 *
 * Catálogo de los 11 modelos 3D (`PCSim.Viewer3D.MODELS`):
 *  - `mobo`: Placa Base ATX (PCB + VRM multi-aleta, I/O con puertos 3D, LGA con palanca,
 *            4×DDR5 con pestañas, PCIe acero, M.2 shield, condensadores oro, CMOS y backplate).
 *  - `server_mobo`: Placa Base Servidor Dual-Socket SSI-EEB (2 sockets LGA con palancas y
 *                   backplates, 16 ranuras DDR5 ECC azul/negro, 2×VRM, 3×PCIe x16, 2×M.2,
 *                   I/O con VGA + BMC/IPMI, chip BMC, SlimSAS, ATX 24p y doble EPS 8p).
 *  - `cpu`: Procesador LGA (sustrato con muescas laterales, IHS escalonado con alas laterales,
 *           contactos dorados LGA y matrices SMD 3D).
 *  - `ram`: Memoria RAM DDR5 (PCB, 288 contactos dorados con muesca real, disipador alado
 *           biselado con aletas y difusor luminoso superior).
 *  - `cooler`: Disipador CPU (11 aletas físicas separadas de aluminio, 4 heatpipes cilíndricos
 *              de cobre con 8 tapas superiores, base cobre pulido, ventilador 120mm profundo y cable PWM).
 *  - `gpu`: Tarjeta Gráfica (aletas reales + 4 heatpipes cobre, shroud biselado con barra LED,
 *           2 ventiladores profundos, backplate flow-through, bracket L con HDMI/3×DP y PCIe x16).
 *  - `m2`: SSD M.2 NVMe 2280 (PCB con pistas cobre, conector M-Key dorado real, collarín tornillo,
 *          controlador metálico, DRAM, 2×3D NAND biselados y fila SMD).
 *  - `ssd`: SSD SATA 2.5" (carcasa aluminio cepillado biselada, 4 tornillos Torx, roscas M3
 *           latón y cavidad SATA 15p+7p en L con contactos dorados reales).
 *  - `psu`: Fuente Modular ATX 3.1 (toma IEC C14 en 3D con 3 pines latón, interruptor I/0 rojo
 *           basculante, rejilla hexagonal, bloques modulares 3D y rejilla circular sobre ventilador).
 *  - `server_psu`: Fuente Redundante Hot-Swap CRPS 800 W 80 Plus Platinum (formato alargado 2U,
 *                  peine blind-mate dorado + PMBus a la izq., toma IEC C14 3D, ventilador 40mm,
 *                  pestaña naranja de liberación, LED verde OK y asa metálica de extracción).
 *  - `connectors`: Comparativa 3D con hendiduras reales de división (`4+4` y `6+2`), cavidades
 *                  cuadradas/biseladas, clips con palanca y cables cilíndricos trenzados saliendo.
 *
 * API pública (`window.PCSim.Viewer3D`):
 *  - `MODELS`, `hasModel(modelId)`, `open(modelId, extraMeta)`, `close()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  let uidSeq = 1;
  function nextId(prefix) {
    uidSeq += 1;
    return `${prefix}_${uidSeq}`;
  }

  /** Convierte un string SVG en `url("data:image/svg+xml;utf8,...")` para fondos CSS. */
  function svgUri(svg) {
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }

  /* ================= PRIMITIVAS 3D ESCULPIDAS ================= */

  /**
   * Prisma 3D de 6 caras sin bordes tipo caja de alambre y con sombreado direccional suave.
   */
  function createBox(parent, opts) {
    const {
      x = 0, y = 0, z = 0,
      w = 20, h = 20, d = 10,
      rx = 0, ry = 0, rz = 0,
      color = '#2a3240',
      topColor, bottomColor, leftColor, rightColor, frontColor, backColor,
      frontImg, backImg, frontBgImg, backBgImg, leftBgImg, rightBgImg, topBgImg, bottomBgImg,
      frontHtml, backHtml, topHtml,
      borderColor = '',
      radius = 0,
      glow = '',
      cls = ''
    } = opts;

    const wrap = document.createElement('div');
    wrap.className = `v3d-part ${cls}`.trim();
    const rotStr = (rx ? ` rotateX(${rx}deg)` : '') + (ry ? ` rotateY(${ry}deg)` : '') + (rz ? ` rotateZ(${rz}deg)` : '');
    wrap.style.transform = `translate3d(${x}px, ${y}px, ${z}px)${rotStr}`;

    const defs = [
      { k: 'front', fw: w, fh: h, tr: `translateZ(${d / 2}px)`, bg: frontColor || color, img: frontImg, bgImg: frontBgImg, html: frontHtml, shade: 1.02 },
      { k: 'back', fw: w, fh: h, tr: `rotateY(180deg) translateZ(${d / 2}px)`, bg: backColor || color, img: backImg, bgImg: backBgImg, html: backHtml, shade: 0.78 },
      { k: 'right', fw: d, fh: h, tr: `rotateY(90deg) translateZ(${w / 2}px)`, bg: rightColor || color, bgImg: rightBgImg, shade: 0.74 },
      { k: 'left', fw: d, fh: h, tr: `rotateY(-90deg) translateZ(${w / 2}px)`, bg: leftColor || color, bgImg: leftBgImg, shade: 0.90 },
      { k: 'top', fw: w, fh: d, tr: `rotateX(90deg) translateZ(${h / 2}px)`, bg: topColor || color, bgImg: topBgImg, html: topHtml, shade: 1.16 },
      { k: 'bottom', fw: w, fh: d, tr: `rotateX(-90deg) translateZ(${h / 2}px)`, bg: bottomColor || color, bgImg: bottomBgImg, shade: 0.62 }
    ];

    defs.forEach((f) => {
      if (f.fw <= 0.1 || f.fh <= 0.1) return;
      const face = document.createElement('div');
      face.className = `v3d-face v3d-${f.k}`;
      face.style.width = `${f.fw}px`;
      face.style.height = `${f.fh}px`;
      face.style.marginLeft = `${-f.fw / 2}px`;
      face.style.marginTop = `${-f.fh / 2}px`;
      face.style.transform = f.tr;
      face.style.background = f.bg;
      if (borderColor) face.style.border = `1px solid ${borderColor}`;
      if (radius && (f.k === 'front' || f.k === 'back')) face.style.borderRadius = `${radius}px`;
      if (glow && (f.k === 'front' || f.k === 'top')) face.style.boxShadow = glow;
      if (f.shade !== 1.02 && !f.img && !f.bgImg && !glow) {
        face.style.filter = `brightness(${f.shade})`;
      }
      if (f.bgImg) {
        face.style.backgroundImage = f.bgImg;
        face.style.backgroundSize = '100% 100%';
        face.style.backgroundRepeat = 'no-repeat';
      }
      if (f.img) {
        const img = document.createElement('img');
        img.src = f.img;
        img.alt = '';
        img.draggable = false;
        img.className = 'v3d-face-img';
        face.appendChild(img);
      }
      if (f.html) {
        face.innerHTML = f.html;
      }
      wrap.appendChild(face);
    });

    parent.appendChild(wrap);
    return wrap;
  }

  /** Placa plana 3D (aros, círculos, rejillas, aletas de aluminio, reflejos). */
  function createPlane(parent, { x = 0, y = 0, z = 0, w, h, rx = 0, ry = 0, rz = 0, bg = '', html = '', cls = '', radius = 0, border = '', shadow = '' }) {
    const el = document.createElement('div');
    el.className = `v3d-plane ${cls}`.trim();
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.marginLeft = `${-w / 2}px`;
    el.style.marginTop = `${-h / 2}px`;
    const rotStr = (rx ? ` rotateX(${rx}deg)` : '') + (ry ? ` rotateY(${ry}deg)` : '') + (rz ? ` rotateZ(${rz}deg)` : '');
    el.style.transform = `translate3d(${x}px, ${y}px, ${z}px)${rotStr}`;
    if (bg) el.style.background = bg;
    if (radius) el.style.borderRadius = typeof radius === 'number' ? `${radius}px` : radius;
    if (border) el.style.border = border;
    if (shadow) el.style.boxShadow = shadow;
    if (html) el.innerHTML = html;
    parent.appendChild(el);
    return el;
  }

  /** Cilindro 3D suave a lo largo del eje Z (condensadores, pilas CMOS, tornillos, tapas heatpipe). */
  function createCylinderZ(parent, { x = 0, y = 0, zBase = 0, r = 8, h = 10, segs = 12, topBg = '#d1d5db', sideBg = '#64748b', bottomBg = '', topText = '' }) {
    const segW = (2 * Math.PI * r) / segs + 0.9;
    const g = document.createElement('div');
    g.className = 'v3d-part';
    g.style.transform = `translate3d(${x}px, ${y}px, ${zBase + h / 2}px)`;

    for (let i = 0; i < segs; i++) {
      const ang = (360 / segs) * i;
      const shade = 0.65 + 0.42 * Math.cos(((ang - 40) * Math.PI) / 180);
      const wall = document.createElement('div');
      wall.className = 'v3d-plane';
      wall.style.width = `${segW}px`;
      wall.style.height = `${h}px`;
      wall.style.marginLeft = `${-segW / 2}px`;
      wall.style.marginTop = `${-h / 2}px`;
      wall.style.background = sideBg;
      wall.style.filter = `brightness(${shade.toFixed(2)})`;
      wall.style.transform = `rotateZ(${ang}deg) translateY(${r}px) rotateX(90deg)`;
      g.appendChild(wall);
    }

    createPlane(g, {
      x: 0, y: 0, z: h / 2, w: r * 2, h: r * 2,
      bg: topBg, radius: '50%', border: '1px solid rgba(255,255,255,0.28)',
      html: topText ? `<span style="font-size:${Math.max(6, r * 0.48)}px;font-weight:800;color:#1e293b;font-family:monospace">${topText}</span>` : ''
    });
    if (bottomBg) {
      createPlane(g, {
        x: 0, y: 0, z: -h / 2, w: r * 2, h: r * 2, ry: 180,
        bg: bottomBg, radius: '50%'
      });
    }

    parent.appendChild(g);
    return g;
  }

  /** Tubo cilíndrico 3D orientado en cualquier eje (heatpipes de cobre, cables trenzados, palanca LGA). */
  function createTube(parent, { x = 0, y = 0, z = 0, len = 60, r = 4, rx = 0, ry = 0, rz = 0, color = '#d97706', capColor = '#fbbf24', segs = 8 }) {
    const g = document.createElement('div');
    g.className = 'v3d-part';
    const rotStr = (rx ? ` rotateX(${rx}deg)` : '') + (ry ? ` rotateY(${ry}deg)` : '') + (rz ? ` rotateZ(${rz}deg)` : '');
    g.style.transform = `translate3d(${x}px, ${y}px, ${z}px)${rotStr}`;
    createCylinderZ(g, { x: 0, y: 0, zBase: -len / 2, r, h: len, segs, topBg: capColor, bottomBg: capColor, sideBg: color });
    parent.appendChild(g);
    return g;
  }

  /** Pila física real de aletas metálicas separadas por aire (elimina el aspecto de bloque macizo). */
  function createFinStack(parent, { x = 0, y = 0, zStart = -24, zEnd = 20, count = 10, w = 180, h = 160, bg = 'linear-gradient(135deg, #cbd5e1 0%, #94a3b8 55%, #64748b 100%)', radius = 4 }) {
    const step = count > 1 ? (zEnd - zStart) / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const z = zStart + i * step;
      const shade = 0.84 + (i / Math.max(1, count - 1)) * 0.22;
      createPlane(parent, {
        x, y, z, w, h, bg, radius,
        border: '1px solid rgba(255,255,255,0.22)'
      }).style.filter = `brightness(${shade.toFixed(2)})`;
    }
  }

  /** Ventilador 3D con cavidad cónica profunda, anillo biselado multi-capa y 9 aspas curvadas animadas. */
  function createFan3D(parent, { x, y, z, diameter = 116, accentRing = '#475569', hubColor = '#1e293b', wireGuard = false }) {
    const gradId = nextId('fanbl');
    const hubId = nextId('fanhub');
    const bladesSvg = (() => {
      let blades = '';
      for (let i = 0; i < 9; i++) {
        blades += `<path d="M50,50 C59,24 78,12 89,25 C93,34 75,47 56,52 Z" fill="url(#${gradId})" stroke="#090d16" stroke-width="0.9" transform="rotate(${i * 40} 50 50)"/>`;
      }
      return `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#64748b"/>
            <stop offset="45%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#090d16"/>
          </linearGradient>
          <radialGradient id="${hubId}" cx="35%" cy="35%">
            <stop offset="0%" stop-color="#94a3b8"/>
            <stop offset="45%" stop-color="${hubColor}"/>
            <stop offset="100%" stop-color="#090d16"/>
          </radialGradient>
        </defs>
        ${blades}
        <circle cx="50" cy="50" r="16" fill="url(#${hubId})" stroke="#94a3b8" stroke-width="1.6"/>
        <circle cx="50" cy="50" r="8" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
      </svg>`;
    })();

    // Cavidad cilíndrica oscura escalonada (3 anillos para profundidad real)
    createPlane(parent, {
      x, y, z: z - 4, w: diameter, h: diameter,
      bg: 'radial-gradient(circle, #0b1220 45%, #02050a 100%)', radius: '50%'
    });
    createPlane(parent, {
      x, y, z: z - 2, w: diameter + 2, h: diameter + 2,
      bg: 'transparent', radius: '50%', border: '3px solid #1e293b'
    });
    // Aspas rotatorias
    createPlane(parent, {
      x, y, z: z, w: diameter - 6, h: diameter - 6,
      html: bladesSvg, cls: 'v3d-fan-blades', radius: '50%'
    });
    // Aro exterior biselado elevado en 3D
    createPlane(parent, {
      x, y, z: z + 2.8, w: diameter + 6, h: diameter + 6,
      bg: 'transparent', radius: '50%',
      border: `4px solid ${accentRing}`,
      shadow: '0 0 12px rgba(0,0,0,0.6), inset 0 0 8px rgba(0,0,0,0.6)'
    });

    // Rejilla metálica concéntrica opcional (para PSU)
    if (wireGuard) {
      [0.86, 0.64, 0.42].forEach((ratio, idx) => {
        createPlane(parent, {
          x, y, z: z + 5.5 + idx * 0.6,
          w: diameter * ratio, h: diameter * ratio,
          bg: 'transparent', radius: '50%',
          border: '1.8px solid #64748b'
        });
      });
    }
  }

  /* ================= TEXTURAS SVG DE ALTA DEFINICIÓN ================= */

  function cpuBottomPadsSvg() {
    let pads = '';
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        if (r >= 5 && r <= 10 && c >= 5 && c <= 10) continue;
        const isPin1 = r === 15 && c === 0;
        pads += `<rect x="${12 + c * 12.2}" y="${12 + r * 12.2}" width="9" height="9" rx="1.4" fill="${isPin1 ? '#fef08a' : '#dfb03b'}" stroke="#78530d" stroke-width="0.45"/>`;
      }
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <rect width="220" height="220" rx="8" fill="#0d4a40"/>
      <rect x="6" y="6" width="208" height="208" rx="6" fill="#093830" stroke="#2d7a6c" stroke-width="1.5"/>
      ${pads}
      <rect x="68" y="68" width="84" height="84" rx="5" fill="#0d4239" stroke="#2d7a6c" stroke-width="1.2"/>
      <polygon points="8,212 26,212 8,194" fill="#fde047"/>
    </svg>`);
  }

  function cpuIhsTopSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
      <defs>
        <linearGradient id="ihs_g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f1f5f9"/>
          <stop offset="28%" stop-color="#cbd5e1"/>
          <stop offset="56%" stop-color="#94a3b8"/>
          <stop offset="82%" stop-color="#dbe3ec"/>
          <stop offset="100%" stop-color="#9aa5b4"/>
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="174" height="174" rx="18" fill="url(#ihs_g)" stroke="#64748b" stroke-width="2.5"/>
      <rect x="13" y="13" width="154" height="154" rx="13" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
      <line x1="28" y1="42" x2="152" y2="42" stroke="rgba(15,23,42,0.16)" stroke-width="1"/>
      <text x="90" y="68" fill="#1e293b" font-family="Arial,sans-serif" font-size="13.5" font-weight="bold" text-anchor="middle" letter-spacing="1.8">HWSIM CORE</text>
      <text x="90" y="88" fill="#334155" font-family="monospace" font-size="10.5" font-weight="bold" text-anchor="middle">8-CORE · 4.6 GHz</text>
      <text x="90" y="106" fill="#475569" font-family="monospace" font-size="8.5" text-anchor="middle">LGA 1700 / AM5 · 64-BIT</text>
      <text x="90" y="124" fill="#475569" font-family="monospace" font-size="8" text-anchor="middle">VT-x / VT-d / IOMMU</text>
      <polygon points="18,162 34,162 18,146" fill="#ca8a04"/>
    </svg>`);
  }

  function ramGoldPinsSvg() {
    let pins = '';
    for (let i = 0; i < 62; i++) {
      if (i === 33 || i === 34) continue;
      pins += `<rect x="${4 + i * 5.6}" y="2" width="3.6" height="22" rx="0.6" fill="#eab308"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 26">
      <rect width="356" height="26" fill="#0d261a"/>
      ${pins}
      <rect x="187" y="0" width="13" height="26" fill="#050b14"/>
    </svg>`);
  }

  function ramSpreaderFaceSvg(isBack) {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 84">
      <defs>
        <linearGradient id="al_r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="16%" stop-color="#0284c7"/>
          <stop offset="55%" stop-color="#0369a1"/>
          <stop offset="100%" stop-color="#082f49"/>
        </linearGradient>
      </defs>
      <rect width="356" height="84" rx="4" fill="url(#al_r)"/>
      <polygon points="0,16 54,16 78,42 278,42 302,16 356,16 356,23 305,23 281,49 75,49 51,23 0,23" fill="#7dd3fc" opacity="0.32"/>
      <polygon points="18,74 72,56 284,56 338,74" fill="#0c4a6e" opacity="0.55"/>
      ${
        isBack
          ? `<rect x="76" y="13" width="204" height="56" rx="3" fill="#f8fafc" stroke="#0c4a6e" stroke-width="1.2"/>
             <text x="178" y="29" fill="#0f172a" font-family="Arial,sans-serif" font-size="9.5" font-weight="bold" text-anchor="middle">32GB (2x16GB) DDR5-6000 (PC5-48000)</text>
             <text x="178" y="44" fill="#0369a1" font-family="monospace" font-size="8.5" font-weight="bold" text-anchor="middle">CL30-36-36-76 · 1.35V XMP (1.1V JEDEC)</text>
             <text x="178" y="58" fill="#475569" font-family="monospace" font-size="7.5" text-anchor="middle">UDIMM Non-ECC · PMIC On-Die · 288-PIN</text>`
          : `<text x="178" y="34" fill="#ffffff" font-family="Arial,sans-serif" font-size="13.5" font-weight="bold" text-anchor="middle" letter-spacing="3.2">VENGEANCE DDR5</text>
             <text x="178" y="61" fill="#e0f2fe" font-family="monospace" font-size="8.5" font-weight="bold" text-anchor="middle" letter-spacing="1.6">6000 MT/s · CL30 · DUAL CHANNEL</text>`
      }
    </svg>`);
  }

  function m2FrontPcbSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 316 96">
      <rect width="316" height="96" rx="4" fill="#121821"/>
      <g stroke="#243347" stroke-width="1.3" fill="none">
        <path d="M18 14 H296 M18 22 H270 M18 74 H284 M18 82 H296"/>
        <path d="M126 14 L142 30 H240 M126 82 L142 66 H240"/>
      </g>
      <circle cx="8" cy="48" r="10" fill="#090d14" stroke="#cbd5e1" stroke-width="2.5"/>
    </svg>`);
  }

  function m2BackLabelSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 316 96">
      <rect width="316" height="96" rx="4" fill="#10151d"/>
      <path d="M22 16 H250 M22 26 H220 M22 76 H260 M280 14 V82" stroke="#243144" stroke-width="1.6" fill="none"/>
      <rect x="64" y="18" width="188" height="60" rx="4" fill="#0d1522" stroke="#475569"/>
      <text x="158" y="38" fill="#e2e8f0" font-family="Arial,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">NVMe M.2 2280 · PCIe 4.0 x4</text>
      <text x="158" y="53" fill="#7dd3fc" font-family="monospace" font-size="9" text-anchor="middle">1 TB · 6800 MB/s · +3.3V DC</text>
      <text x="158" y="68" fill="#64748b" font-family="monospace" font-size="8" text-anchor="middle">CE · FC · RoHS · M-KEY</text>
    </svg>`);
  }

  function m2GoldFingersSvg() {
    let lines = '';
    for (let i = 0; i < 16; i++) {
      lines += `<rect x="2" y="${2 + i * 3.6}" width="18" height="2.2" rx="0.4" fill="#facc15"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 60"><rect width="22" height="60" fill="#121821"/>${lines}</svg>`);
  }

  function gpuBackplateSvg() {
    let vents = '';
    for (let i = 0; i < 7; i++) {
      vents += `<polygon points="${226 + i * 15},18 ${235 + i * 15},18 ${215 + i * 15},138 ${206 + i * 15},138" fill="#04070d" stroke="#334155" stroke-width="0.9"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 156">
      <defs>
        <linearGradient id="gbp_2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#333c4b"/>
          <stop offset="48%" stop-color="#191f2a"/>
          <stop offset="100%" stop-color="#272f3d"/>
        </linearGradient>
      </defs>
      <rect width="340" height="156" rx="6" fill="url(#gbp_2)" stroke="#475569" stroke-width="1.4"/>
      <polygon points="0,0 185,0 165,156 0,156" fill="rgba(255,255,255,0.03)"/>
      <rect x="66" y="34" width="70" height="70" rx="5" fill="#0d1421" stroke="#64748b" stroke-width="1.5"/>
      <circle cx="76" cy="44" r="3.5" fill="#cbd5e1"/><circle cx="126" cy="44" r="3.5" fill="#cbd5e1"/>
      <circle cx="76" cy="94" r="3.5" fill="#cbd5e1"/><circle cx="126" cy="94" r="3.5" fill="#cbd5e1"/>
      <text x="101" y="68" fill="#94a3b8" font-family="monospace" font-size="8" text-anchor="middle">GPU DIE</text>
      <text x="101" y="80" fill="#64748b" font-family="monospace" font-size="7" text-anchor="middle">X-BRACKET</text>
      ${vents}
      <text x="18" y="140" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="11" font-weight="bold" letter-spacing="1.8">RTX / RX · FLOW-THROUGH COOLING</text>
    </svg>`);
  }

  function gpuBracketSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 168">
      <defs>
        <linearGradient id="br_m" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#cbd5e1"/>
          <stop offset="50%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <rect width="46" height="168" fill="url(#br_m)"/>
      <rect x="8" y="16" width="30" height="15" rx="2" fill="#090d14" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="23" y="26.5" fill="#facc15" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">HDMI</text>
      <rect x="8" y="38" width="30" height="15" rx="2" fill="#090d14" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="23" y="48.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 1</text>
      <rect x="8" y="60" width="30" height="15" rx="2" fill="#090d14" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="23" y="70.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 2</text>
      <rect x="8" y="82" width="30" height="15" rx="2" fill="#090d14" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="23" y="92.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 3</text>
      <g fill="#0f172a">
        <rect x="8" y="108" width="30" height="7" rx="2"/>
        <rect x="8" y="120" width="30" height="7" rx="2"/>
        <rect x="8" y="132" width="30" height="7" rx="2"/>
        <rect x="8" y="144" width="30" height="7" rx="2"/>
      </g>
    </svg>`);
  }

  function pcieFingersSvg() {
    let f = '';
    for (let i = 0; i < 38; i++) {
      if (i === 7 || i === 8) continue;
      f += `<rect x="${4 + i * 4.4}" y="2" width="2.6" height="14" rx="0.4" fill="#facc15"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 174 18">
      <rect width="174" height="18" fill="#13251a"/>
      ${f}
      <rect x="34" y="0" width="9" height="18" fill="#050a14"/>
    </svg>`);
  }

  function ssdBackLabelSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 264 188">
      <rect width="264" height="188" rx="8" fill="#181e27"/>
      <rect x="30" y="24" width="204" height="120" rx="5" fill="#e2e8f0"/>
      <rect x="30" y="24" width="204" height="27" rx="5" fill="#0f3963"/>
      <text x="132" y="42" fill="#ffffff" font-family="Arial,sans-serif" font-size="11.5" font-weight="bold" text-anchor="middle">SSD 2.5" · SATA III 6 Gbps</text>
      <text x="42" y="69" fill="#0f172a" font-family="monospace" font-size="10.5" font-weight="bold">Modelo: EVO / MX500 Series</text>
      <text x="42" y="87" fill="#334155" font-family="monospace" font-size="9.5">Lectura: 560 MB/s · Escritura: 530 MB/s</text>
      <text x="42" y="105" fill="#334155" font-family="monospace" font-size="9.5">Alimentación: +5V DC · Estado sólido</text>
      <text x="42" y="129" fill="#64748b" font-family="monospace" font-size="8.5">CE · FC · RoHS · 4× M3 Mounting Holes</text>
      <circle cx="20" cy="22" r="5" fill="#090d14" stroke="#eab308" stroke-width="1.5"/>
      <circle cx="244" cy="22" r="5" fill="#090d14" stroke="#eab308" stroke-width="1.5"/>
      <circle cx="20" cy="166" r="5" fill="#090d14" stroke="#eab308" stroke-width="1.5"/>
      <circle cx="244" cy="166" r="5" fill="#090d14" stroke="#eab308" stroke-width="1.5"/>
    </svg>`);
  }

  function moboBackSvg() {
    let traces = '';
    for (let i = 0; i < 18; i++) {
      traces += `<path d="M${18 + i * 15} 14 V${105 + (i % 4) * 30} L${30 + i * 14} ${155 + (i % 3) * 38} V306" stroke="#263345" stroke-width="1.3" fill="none"/>`;
    }
    const holes = [
      [18, 18], [140, 18], [262, 18],
      [18, 158], [140, 158], [262, 158],
      [18, 296], [140, 296], [262, 296]
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#070c14" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="2 2"/>`)
      .join('');
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 314">
      <rect width="280" height="314" rx="4" fill="#13171f"/>
      ${traces}
      <rect x="44" y="42" width="38" height="128" rx="2" fill="#1b222e" stroke="#64748b" stroke-dasharray="3 3"/>
      <rect x="104" y="186" width="118" height="12" rx="2" fill="#1b222e" stroke="#94a3b8" stroke-dasharray="2 2"/>
      <text x="140" y="280" fill="#64748b" font-family="monospace" font-size="8.5" text-anchor="middle">CARA TRASERA PCB · SOLDADURAS (USAR STANDOFFS)</text>
      ${holes}
    </svg>`);
  }

  function moboIoSideSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 132">
      <rect width="32" height="132" fill="#94a3b8"/>
      <rect x="5" y="10" width="22" height="18" rx="2" fill="#090d14" stroke="#e2e8f0"/>
      <rect x="5" y="34" width="22" height="14" rx="1.5" fill="#1d4ed8" stroke="#93c5fd"/>
      <rect x="5" y="52" width="22" height="14" rx="1.5" fill="#1d4ed8" stroke="#93c5fd"/>
      <rect x="5" y="72" width="22" height="20" rx="2" fill="#090d14" stroke="#eab308"/>
      <circle cx="16" cy="105" r="4.8" fill="#22c55e" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="16" cy="119" r="4.8" fill="#ec4899" stroke="#0f172a" stroke-width="1.2"/>
    </svg>`);
  }

  /* ================= 9 CONSTRUCTORES 3D REFINADOS ================= */

  /* 1. PROCESADOR (CPU) — Sustrato con muescas + IHS cruciforme biselado + SMD reales */
  function buildCpu3D(root) {
    // 1. Sustrato PCB verde-turquesa multicapa
    createBox(root, {
      x: 0, y: 0, z: 0, w: 218, h: 218, d: 6.5,
      frontColor: 'linear-gradient(135deg, #166558 0%, #0e4a40 100%)',
      backBgImg: cpuBottomPadsSvg(),
      leftColor: '#0c3e36', rightColor: '#0c3e36', topColor: '#1e796a', bottomColor: '#082c26',
      radius: 6
    });

    // Muescas laterales físicas de alineación del socket (izquierda y derecha)
    [-109, 109].forEach((nx) => {
      createCylinderZ(root, { x: nx, y: -42, zBase: -3.5, r: 5, h: 7, segs: 8, topBg: '#070e1a', sideBg: '#070e1a' });
      createCylinderZ(root, { x: nx, y: 42, zBase: -3.5, r: 5, h: 7, segs: 8, topBg: '#070e1a', sideBg: '#070e1a' });
    });

    // Triángulo dorado Pin 1 en relieve
    createPlane(root, {
      x: -88, y: 88, z: 3.9, w: 20, h: 20,
      html: `<svg viewBox="0 0 20 20" width="20" height="20"><polygon points="2,18 18,18 2,2" fill="#facc15"/></svg>`
    });

    // Condensadores SMD metálicos alrededor del sustrato superior
    for (let i = -3; i <= 3; i++) {
      createBox(root, { x: i * 15, y: -96, z: 4.8, w: 7, h: 4, d: 2.8, color: '#b45309', leftColor: '#e2e8f0', rightColor: '#e2e8f0' });
      createBox(root, { x: i * 15, y: 96, z: 4.8, w: 7, h: 4, d: 2.8, color: '#b45309', leftColor: '#e2e8f0', rightColor: '#e2e8f0' });
    }

    // 2. Alas laterales metálicas inferiores del IHS (perfil realista de CPU moderna)
    createBox(root, {
      x: 0, y: 0, z: 5.5, w: 196, h: 152, d: 4.5,
      color: '#9ca3af', topColor: '#e2e8f0', bottomColor: '#64748b', radius: 10
    });
    createBox(root, {
      x: 0, y: 0, z: 5.5, w: 152, h: 196, d: 4.5,
      color: '#9ca3af', topColor: '#e2e8f0', bottomColor: '#64748b', radius: 10
    });

    // 3. Escalón biselado intermedio del IHS
    createBox(root, {
      x: 0, y: 0, z: 10.5, w: 176, h: 176, d: 6.5,
      color: '#aeb9c7', topColor: '#f1f5f9', bottomColor: '#64748b', radius: 16
    });

    // 4. Meseta superior pulida del IHS niquelado
    createBox(root, {
      x: 0, y: 0, z: 16, w: 162, h: 162, d: 5.5,
      frontBgImg: cpuIhsTopSvg(),
      color: '#cbd5e1', topColor: '#f8fafc', leftColor: '#e2e8f0', rightColor: '#94a3b8', bottomColor: '#64748b',
      radius: 16
    });

    // 5. Condensadores SMD reales sobresaliendo en la cavidad central inferior (-Z)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        createBox(root, {
          x: -27 + c * 18, y: -18 + r * 18, z: -4.8,
          w: 10, h: 5.5, d: 3,
          color: '#92400e', leftColor: '#e2e8f0', rightColor: '#e2e8f0'
        });
      }
    }
  }

  /* 2. MEMORIA RAM DDR5 — Disipador alado biselado + difusor RGB + peine dorado real */
  function buildRam3D(root) {
    // 1. PCB negro interior
    createBox(root, {
      x: 0, y: 6, z: 0, w: 352, h: 74, d: 4,
      color: '#112218'
    });

    // 2. Peine inferior de 288 contactos dorados en 2 mitades separadas por la MUESCA FÍSICA
    createBox(root, {
      x: -82, y: 49, z: 0, w: 182, h: 16, d: 3.4,
      frontBgImg: ramGoldPinsSvg(), backBgImg: ramGoldPinsSvg(),
      color: '#ca8a04', bottomColor: '#facc15'
    });
    createBox(root, {
      x: 96, y: 49, z: 0, w: 152, h: 16, d: 3.4,
      frontBgImg: ramGoldPinsSvg(), backBgImg: ramGoldPinsSvg(),
      color: '#ca8a04', bottomColor: '#facc15'
    });

    // 3. Láminas disipadoras frontales y traseras con escalón biselado (doble capa)
    createBox(root, {
      x: 0, y: -2, z: 5.5, w: 358, h: 84, d: 5.5,
      frontBgImg: ramSpreaderFaceSvg(false),
      color: '#0369a1', topColor: '#38bdf8', radius: 4
    });
    createBox(root, {
      x: 0, y: -2, z: -5.5, w: 358, h: 84, d: 5.5,
      backBgImg: ramSpreaderFaceSvg(true),
      color: '#075985', topColor: '#38bdf8', radius: 4
    });

    // Aletas laterales esculpidas en relieve
    [-124, 124].forEach((ax) => {
      createBox(root, { x: ax, y: -22, z: 9, w: 86, h: 24, d: 3, color: '#0284c7', topColor: '#7dd3fc', radius: 3 });
      createBox(root, { x: ax, y: -22, z: -9, w: 86, h: 24, d: 3, color: '#0284c7', topColor: '#7dd3fc', radius: 3 });
    });

    // 4. Barra difusora RGB superior translúcida con brillo cian suave
    createBox(root, {
      x: 0, y: -49, z: 0, w: 344, h: 11, d: 14,
      color: '#38bdf8',
      topColor: 'linear-gradient(90deg, #0ea5e9 0%, #7dd3fc 35%, #e0f2fe 50%, #7dd3fc 65%, #0ea5e9 100%)',
      frontColor: 'linear-gradient(90deg, #0284c7, #7dd3fc, #0284c7)',
      backColor: 'linear-gradient(90deg, #0284c7, #7dd3fc, #0284c7)',
      glow: '0 0 14px rgba(56, 189, 248, 0.55)',
      radius: 4
    });
    // Cabezales metálicos biselados en extremos superiores
    [-144, 144].forEach((cx) => {
      createBox(root, { x: cx, y: -50, z: 0, w: 62, h: 13, d: 17, color: '#0f2944', topColor: '#38bdf8', radius: 3 });
    });
  }

  /* 3. SSD M.2 NVMe 2280 — PCB con pistas, M-Key dorado real, chips biselados y collarín */
  function buildM23D(root) {
    // 1. PCB negro con pistas de cobre reales
    createBox(root, {
      x: -10, y: 0, z: 0, w: 316, h: 96, d: 3.8,
      frontBgImg: m2FrontPcbSvg(),
      backBgImg: m2BackLabelSvg(),
      leftColor: '#334155', topColor: '#243040', bottomColor: '#0e131b',
      radius: 3
    });

    // 2. Lengüetas doradas M-Key con dedos individuales y muesca física real
    createBox(root, {
      x: 158, y: -14, z: 0, w: 22, h: 60, d: 3.4,
      frontBgImg: m2GoldFingersSvg(), backBgImg: m2GoldFingersSvg(),
      color: '#ca8a04', rightColor: '#facc15'
    });
    createBox(root, {
      x: 158, y: 36, z: 0, w: 22, h: 18, d: 3.4,
      frontBgImg: m2GoldFingersSvg(), backBgImg: m2GoldFingersSvg(),
      color: '#ca8a04', rightColor: '#facc15'
    });

    // 3. Collarín metálico semicircular del tornillo M.2 (izquierda)
    createCylinderZ(root, { x: -166, y: 0, zBase: -2.2, r: 9.5, h: 4.5, segs: 12, topBg: 'radial-gradient(circle, #090d14 45%, #cbd5e1 48%, #94a3b8 100%)', sideBg: '#94a3b8' });

    // 4. Controlador NVMe metálico biselado (doble escalón)
    createBox(root, { x: 92, y: 0, z: 3.5, w: 52, h: 52, d: 3.5, color: '#475569', radius: 3 });
    createBox(root, {
      x: 92, y: 0, z: 6.5, w: 46, h: 46, d: 4,
      color: '#cbd5e1',
      frontColor: 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 60%, #cbd5e1 100%)',
      frontHtml: `<div style="font-family:monospace;font-size:7px;font-weight:900;color:#0f172a;text-align:center;line-height:1.2">NVMe<br/>CTRL<br/>PCIe 4</div>`,
      radius: 4
    });

    // 5. Caché DRAM y PMIC
    createBox(root, {
      x: 34, y: 12, z: 4.5, w: 36, h: 48, d: 4.8,
      color: '#1b2230', frontColor: 'linear-gradient(145deg, #2d3748, #141923)',
      frontHtml: `<div style="font-family:monospace;font-size:6.5px;color:#cbd5e1;text-align:center">DRAM<br/>1GB</div>`,
      radius: 3
    });
    createBox(root, { x: 126, y: -28, z: 3.6, w: 16, h: 16, d: 3.5, color: '#1e293b', radius: 2 });

    // 6. Dos grandes paquetes 3D NAND Flash biselados
    [-112, -44].forEach((nx, i) => {
      createBox(root, { x: nx, y: 0, z: 3.4, w: 58, h: 74, d: 3, color: '#11161f', radius: 3 });
      createBox(root, {
        x: nx, y: 0, z: 6, w: 54, h: 70, d: 4.2,
        color: '#1f2633', frontColor: 'linear-gradient(145deg, #333d4f 0%, #171c26 100%)',
        frontHtml: `<div style="font-family:monospace;font-size:7.5px;color:#e2e8f0;text-align:center;line-height:1.35">3D NAND<br/>FLASH<br/>512GB #${i + 1}</div>`,
        radius: 3
      });
    });

    // 7. Micro condensadores SMD
    for (let i = 0; i < 7; i++) {
      createBox(root, { x: 14 + i * 9.5, y: -32, z: 3.2, w: 4.5, h: 7.5, d: 2.5, color: '#b45309', topColor: '#e2e8f0', bottomColor: '#e2e8f0' });
    }
  }

  /* 4. TARJETA GRÁFICA (GPU) — Aletas físicas + 4 heatpipes cilíndricos cobre + Shroud esculpido + 2 ventiladores profundos */
  function buildGpu3D(root) {
    // 1. Aletas físicas reales del radiador (capas de aluminio visibles por arriba, abajo y derecha)
    createFinStack(root, {
      x: 8, y: 0, zStart: -12, zEnd: 12, count: 7, w: 324, h: 144,
      bg: 'linear-gradient(90deg, #64748b 0%, #cbd5e1 48%, #475569 100%)', radius: 4
    });

    // 2. Cuatro heatpipes CILÍNDRICOS reales de cobre atravesando la tarjeta
    [-38, -13, 13, 38].forEach((hy) => {
      createTube(root, {
        x: 12, y: hy, z: 0, len: 326, r: 4.2, ry: 90,
        color: 'linear-gradient(180deg, #fbbf24 0%, #b45309 55%, #78350f 100%)',
        capColor: '#f59e0b', segs: 8
      });
    });

    // 3. Backplate metálico trasero (-Z) con ventilación flow-through
    createBox(root, {
      x: 6, y: 0, z: -18, w: 338, h: 156, d: 5,
      backBgImg: gpuBackplateSvg(),
      color: '#1c212b', topColor: '#475569', radius: 6
    });

    // 4. Carcasa frontal (Shroud) esculpida en 2 escalones con chaflanes metálicos
    createBox(root, {
      x: 6, y: 0, z: 16, w: 340, h: 158, d: 8,
      color: '#181e28',
      frontColor: 'linear-gradient(135deg, #2b3445 0%, #121721 52%, #242c3b 100%)',
      topColor: '#334155', bottomColor: '#0f141e',
      radius: 10
    });
    // Placas biseladas metálicas en el frente del shroud (rompen la forma de caja plana)
    createBox(root, {
      x: 6, y: -71, z: 21, w: 292, h: 14, d: 4,
      color: '#334155', frontColor: 'linear-gradient(90deg, #475569, #1e293b, #475569)', radius: 4
    });
    createBox(root, {
      x: 6, y: 71, z: 21, w: 292, h: 14, d: 4,
      color: '#334155', frontColor: 'linear-gradient(90deg, #475569, #1e293b, #475569)', radius: 4
    });

    // Barra superior luminosa LED en el canto visible desde la torre
    createBox(root, {
      x: -22, y: -80, z: 8, w: 196, h: 7, d: 10,
      color: '#0ea5e9',
      topColor: 'linear-gradient(90deg, #0284c7, #7dd3fc, #38bdf8)',
      frontColor: '#7dd3fc',
      glow: '0 0 14px rgba(56, 189, 248, 0.7)',
      topHtml: `<span style="font-family:Arial,sans-serif;font-size:6.5px;font-weight:900;color:#082f49;letter-spacing:1.5px">GEFORCE / RADEON</span>`,
      radius: 3
    });

    // 5. DOS VENTILADORES AXIALES PROFUNDOS 3D con aro metálico
    createFan3D(root, { x: -64, y: 0, z: 25, diameter: 118, accentRing: '#64748b' });
    createFan3D(root, { x: 78, y: 0, z: 25, diameter: 118, accentRing: '#64748b' });

    // 6. Conector auxiliar PCIe 8 pines en relieve superior con cavidades visibles
    createBox(root, {
      x: 112, y: -81, z: -2, w: 44, h: 13, d: 18,
      color: '#0b0f17', topColor: '#1e293b',
      topHtml: `<span style="font-family:monospace;font-size:7px;font-weight:900;color:#7dd3fc">PCIe 8p</span>`,
      radius: 2
    });

    // 7. Bracket metálico en L izquierdo con salidas HDMI + 3×DP
    createBox(root, {
      x: -166, y: 4, z: 0, w: 7, h: 168, d: 42,
      leftBgImg: gpuBracketSvg(),
      color: '#94a3b8', topColor: '#e2e8f0'
    });
    createBox(root, {
      x: -178, y: -81, z: 0, w: 22, h: 5.5, d: 34,
      color: '#cbd5e1', topColor: '#f8fafc', radius: 2
    });

    // 8. Peine dorado realista PCI Express x16 inferior con muesca y seguro
    createBox(root, {
      x: -36, y: 86, z: -8, w: 174, h: 18, d: 3.6,
      frontBgImg: pcieFingersSvg(), backBgImg: pcieFingersSvg(),
      color: '#ca8a04', bottomColor: '#facc15'
    });
    createBox(root, { x: 64, y: 84, z: -8, w: 18, h: 14, d: 3.6, color: '#1e293b', radius: 2 });
  }

  /* 5. SSD SATA 2.5" — Carcasa biselada de aluminio cepillado + cavidad SATA en L con pines dorados */
  function buildSsd3D(root) {
    // Cuerpo inferior + escalón biselado superior (sin costuras de caja)
    createBox(root, {
      x: 0, y: 0, z: 0, w: 266, h: 188, d: 20,
      color: '#1b2029',
      backBgImg: ssdBackLabelSvg(),
      topColor: '#374151', leftColor: '#262e3b', rightColor: '#262e3b', bottomColor: '#11161d',
      radius: 10
    });
    createBox(root, {
      x: 0, y: 0, z: 12, w: 254, h: 176, d: 4.5,
      frontImg: 'assets/parts/ssd_sata.png',
      color: '#252c38', topColor: '#475569', radius: 8
    });

    // 4 tornillos Torx cilíndricos plateados
    [[-116, -77], [116, -77], [-116, 77], [116, 77]].forEach(([sx, sy]) => {
      createCylinderZ(root, {
        x: sx, y: sy, zBase: 14, r: 4.6, h: 2.2, segs: 10,
        topBg: 'radial-gradient(circle, #334155 25%, #cbd5e1 35%, #64748b 100%)', sideBg: '#475569'
      });
    });

    // 4 roscas laterales M3 de latón
    [-54, 54].forEach((hy) => {
      createPlane(root, { x: -133.6, y: hy, z: 0, w: 9, h: 9, ry: -90, bg: '#090d14', radius: '50%', border: '2px solid #eab308' });
      createPlane(root, { x: 133.6, y: hy, z: 0, w: 9, h: 9, ry: 90, bg: '#090d14', radius: '50%', border: '2px solid #eab308' });
    });

    // Cavidad y conectores SATA en L en relieve real
    createBox(root, { x: -8, y: 95, z: -2, w: 196, h: 9, d: 14, color: '#070b12', bottomColor: '#03060a', radius: 2 });
    // SATA POWER (15p)
    createBox(root, { x: -48, y: 99, z: -2, w: 96, h: 10, d: 4.5, color: '#111827', bottomColor: '#facc15', frontColor: '#eab308' });
    createBox(root, { x: -3, y: 99, z: -4, w: 8, h: 10, d: 9, color: '#111827', bottomColor: '#facc15' });
    // SATA DATA (7p)
    createBox(root, { x: 48, y: 99, z: -2, w: 54, h: 10, d: 4.5, color: '#111827', bottomColor: '#facc15', frontColor: '#eab308' });
    createBox(root, { x: 72, y: 99, z: -4, w: 8, h: 10, d: 9, color: '#111827', bottomColor: '#facc15' });
  }

  /* 6. PLACA BASE ATX — VRM multi-aleta + palanca metálica LGA + DDR5 con clips + condensadores dorados */
  function buildMotherboard3D(root) {
    // 1. PCB ATX principal con render optimizado
    createBox(root, {
      x: 0, y: 0, z: 0, w: 280, h: 314, d: 5,
      frontImg: 'assets/parts/motherboard.png?v=2',
      backBgImg: moboBackSvg(),
      color: '#171c24', topColor: '#2d3748', bottomColor: '#0f131a', radius: 3
    });

    // 2. Cubierta blindada VRM izquierda + bloque I/O escalonado
    createBox(root, {
      x: -108, y: -64, z: 16, w: 54, h: 132, d: 28,
      color: '#232b38',
      frontColor: 'linear-gradient(135deg, #475569 0%, #1c222d 55%, #334155 100%)',
      leftBgImg: moboIoSideSvg(),
      topColor: '#64748b', radius: 4
    });
    // Reborde biselado brillante sobre la cubierta I/O
    createBox(root, { x: -96, y: -64, z: 31, w: 26, h: 112, d: 3.5, color: '#38bdf8', frontColor: 'linear-gradient(180deg, #64748b, #1e293b)', radius: 2 });

    // 3. Disipador VRM superior con 5 aletas físicas reales
    for (let i = 0; i < 5; i++) {
      createBox(root, {
        x: -16, y: -140 + i * 5.6, z: 13, w: 104, h: 3, d: 22,
        color: '#334155', topColor: '#64748b', frontColor: '#475569'
      });
    }

    // 4. Conector EPS 8 pines
    createBox(root, { x: -72, y: -144, z: 10, w: 24, h: 14, d: 15, color: '#090d14', topColor: '#334155', radius: 2 });

    // 5. Socket LGA metálico + palanca cilíndrica cromada
    createBox(root, {
      x: -6, y: -56, z: 6.5, w: 58, h: 66, d: 8,
      color: '#94a3b8',
      frontColor: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
      frontHtml: `<div style="width:36px;height:40px;background:#1e293b;border:2px solid #cbd5e1;border-radius:3px;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:7px;color:#cbd5e1">LGA</div>`,
      radius: 4
    });
    createTube(root, { x: 26, y: -56, z: 8, len: 66, r: 1.8, rx: 90, color: '#cbd5e1', capColor: '#f8fafc', segs: 6 });

    // 6. 4 Ranuras RAM DDR5 con clips superiores/inferiores en relieve
    [68, 79, 90, 101].forEach((rx, idx) => {
      const isGray = idx === 1 || idx === 3;
      createBox(root, {
        x: rx, y: -48, z: 9, w: 6.2, h: 134, d: 13,
        color: isGray ? '#64748b' : '#111827',
        topColor: isGray ? '#cbd5e1' : '#334155',
        frontColor: isGray ? '#475569' : '#090d14'
      });
      createBox(root, { x: rx, y: -118, z: 10, w: 6.5, h: 7, d: 15, color: isGray ? '#e2e8f0' : '#475569', radius: 1 });
      createBox(root, { x: rx, y: 22, z: 10, w: 6.5, h: 7, d: 15, color: isGray ? '#e2e8f0' : '#475569', radius: 1 });
    });

    // 7. ATX 24p y USB 3.0 interno azul
    createBox(root, { x: 127, y: -50, z: 10, w: 14, h: 64, d: 16, color: '#090d14', topColor: '#334155', radius: 2 });
    createBox(root, { x: 127, y: 6, z: 9, w: 12, h: 32, d: 14, color: '#1d4ed8', topColor: '#60a5fa', radius: 2 });

    // 8. Ranura PCIe x16 reforzada en acero + disipador M.2 de aluminio
    createBox(root, { x: -24, y: 36, z: 8, w: 114, h: 10, d: 12, color: '#cbd5e1', topColor: '#f8fafc', frontColor: '#1e293b', radius: 2 });
    createBox(root, { x: 35, y: 36, z: 9, w: 8, h: 15, d: 11, color: '#94a3b8', radius: 2 });
    createBox(root, { x: -24, y: 12, z: 6, w: 88, h: 18, d: 6, color: '#334155', frontColor: 'linear-gradient(90deg, #475569, #1e293b)', radius: 3 });
    createBox(root, { x: -64, y: 80, z: 7, w: 34, h: 9, d: 9, color: '#111827' });
    createBox(root, { x: -64, y: 100, z: 7, w: 34, h: 9, d: 9, color: '#111827' });
    createBox(root, { x: -24, y: 124, z: 7, w: 112, h: 10, d: 9, color: '#111827' });

    // 9. Disipador del Chipset escalonado
    createBox(root, { x: 78, y: 86, z: 8, w: 58, h: 48, d: 10, color: '#1e2430', frontColor: 'linear-gradient(135deg, #374151, #141820)', topColor: '#475569', radius: 4 });
    createBox(root, { x: 78, y: 86, z: 14, w: 46, h: 36, d: 3.5, color: '#334155', frontColor: 'linear-gradient(135deg, #64748b, #1e293b)', radius: 3 });

    // 10. Pila CMOS CR2032 cilíndrica 12 caras
    createCylinderZ(root, {
      x: 24, y: 98, zBase: 2.5, r: 12, h: 5.5, segs: 12,
      topBg: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #cbd5e1 55%, #64748b 100%)',
      sideBg: '#94a3b8', topText: '3V'
    });

    // 11. Puertos SATA acodados y F_PANEL
    [68, 92, 116].forEach((sy) => {
      createBox(root, { x: 132, y: sy, z: 8, w: 16, h: 18, d: 12, color: '#0f172a', rightColor: '#334155', topColor: '#475569', radius: 2 });
    });
    createBox(root, { x: 108, y: 145, z: 6, w: 30, h: 10, d: 8, color: '#e2e8f0', frontColor: '#f8fafc', radius: 1 });

    // 12. Condensadores sólidos VRM plateados y de audio dorados
    [-98, -82, -66, -50, -34].forEach((cy) => {
      createCylinderZ(root, { x: -54, y: cy, zBase: 2.5, r: 5.2, h: 10, segs: 10, topBg: '#f1f5f9', sideBg: '#94a3b8' });
    });
    [118, 130, 142].forEach((ay) => {
      createCylinderZ(root, { x: -124, y: ay, zBase: 2.5, r: 4.4, h: 9, segs: 10, topBg: '#fef08a', sideBg: '#ca8a04' });
    });

    // 13. Backplate trasero metálico del socket
    createBox(root, {
      x: -6, y: -56, z: -5.5, w: 66, h: 72, d: 5.5,
      color: '#64748b', backColor: '#475569',
      backHtml: `<div style="font-family:monospace;font-size:7px;color:#e2e8f0;text-align:center">SOCKET<br/>BACKPLATE</div>`,
      radius: 4
    });
  }

  /* 7. DISIPADOR CPU — 11 aletas físicas reales + 4 heatpipes cilíndricos cobre + 8 tapas superiores + ventilador 120mm */
  function buildCooler3D(root) {
    // 1. Pila física REAL de 11 aletas de aluminio separadas por aire!
    createFinStack(root, {
      x: 0, y: 0, zStart: -24, zEnd: 16, count: 11, w: 192, h: 180,
      bg: 'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 50%, #64748b 100%)', radius: 6
    });

    // 2. Placa de anclaje trasera + 4 columnas con tornillos de muelle
    createBox(root, { x: 0, y: 0, z: -31, w: 150, h: 150, d: 5, color: '#1e293b', backColor: '#334155', radius: 8 });
    [[-66, -66], [66, -66], [-66, 66], [66, 66]].forEach(([sx, sy]) => {
      createCylinderZ(root, { x: sx, y: sy, zBase: -44, r: 6.5, h: 15, segs: 10, topBg: '#e2e8f0', sideBg: '#64748b' });
    });

    // 3. Base pulida de COBRE en contacto con el IHS de la CPU
    createBox(root, {
      x: 0, y: 0, z: -38, w: 80, h: 80, d: 10,
      color: '#b45309',
      backColor: 'linear-gradient(135deg, #fde68a 0%, #d97706 45%, #92400e 100%)',
      backHtml: `<div style="font-family:monospace;font-size:8px;font-weight:900;color:#451a03;text-align:center">BASE COBRE<br/>CONTACTO CPU</div>`,
      radius: 8
    });

    // 4. Cuatro heatpipes CILÍNDRICOS de cobre atravesando la base y subiendo por las aletas
    [-27, -9, 9, 27].forEach((hy) => {
      // Tramo horizontal inferior por la base
      createTube(root, {
        x: 0, y: hy, z: -30, len: 186, r: 4.5, ry: 90,
        color: 'linear-gradient(180deg, #fcd34d 0%, #d97706 55%, #78350f 100%)',
        capColor: '#f59e0b', segs: 8
      });
      // Dos columnas verticales subiendo a través de las 11 aletas hasta las tapas superiores!
      [-74, 74].forEach((hx) => {
        createCylinderZ(root, {
          x: hx, y: hy, zBase: -30, r: 4.8, h: 52, segs: 10,
          topBg: 'radial-gradient(circle at 35% 35%, #fef08a, #b45309)',
          sideBg: '#d97706'
        });
      });
    });

    // 5. Marco esculpido del ventilador PWM de 120 mm + almohadillas antivibración en esquinas
    createBox(root, {
      x: 0, y: 0, z: 28, w: 188, h: 188, d: 16,
      color: '#141923',
      frontColor: 'linear-gradient(145deg, #27303f, #0f131c)',
      topColor: '#334155', bottomColor: '#0b0f17', radius: 14
    });
    [[-82, -82], [82, -82], [-82, 82], [82, 82]].forEach(([px, py]) => {
      createCylinderZ(root, { x: px, y: py, zBase: 20, r: 8, h: 17, segs: 10, topBg: '#334155', sideBg: '#090d14' });
    });

    // Clips metálicos cilíndricos sujetando el ventilador
    createTube(root, { x: -97, y: 0, z: 10, len: 124, r: 2.2, rx: 90, color: '#cbd5e1', capColor: '#f8fafc', segs: 6 });
    createTube(root, { x: 97, y: 0, z: 10, len: 124, r: 2.2, rx: 90, color: '#cbd5e1', capColor: '#f8fafc', segs: 6 });

    // 6. Ventilador profundo de 9 aspas
    createFan3D(root, { x: 0, y: 0, z: 38.5, diameter: 162, accentRing: '#475569' });

    // 7. Cable trenzado cilíndrico + cabezal PWM 4 pines
    createTube(root, { x: 108, y: 38, z: 18, len: 30, r: 3.4, ry: 90, color: '#1e293b', capColor: '#0f172a', segs: 8 });
    createBox(root, {
      x: 126, y: 38, z: 18, w: 16, h: 18, d: 12,
      color: '#0f172a', borderColor: '#38bdf8',
      frontHtml: `<span style="font-family:monospace;font-size:6.5px;font-weight:900;color:#7dd3fc">4P</span>`,
      radius: 2
    });
  }

  /* 8. FUENTE DE ALIMENTACIÓN MODULAR ATX 3.1 (PSU) — Toma IEC 3D + Switch I/O rojo + Bloques modulares 3D + Rejilla elevada */
  function buildPsu3D(root) {
    const W = 216;
    const H = 104;
    const D = 176;

    const frontLabelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 104">
      <defs>
        <linearGradient id="psu_m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#202836"/>
          <stop offset="100%" stop-color="#11161f"/>
        </linearGradient>
      </defs>
      <rect width="216" height="104" fill="url(#psu_m)"/>
      <rect x="10" y="10" width="196" height="84" rx="6" fill="#0b1220" stroke="#334155" stroke-width="1.4"/>
      <rect x="10" y="10" width="8" height="84" rx="3" fill="#eab308"/>
      <text x="28" y="34" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="14" font-weight="900">HWSIM RM850e</text>
      <text x="28" y="50" fill="#facc15" font-family="Consolas, monospace" font-size="10" font-weight="800">850W · 80 PLUS GOLD · ATX 3.1</text>
      <text x="28" y="68" fill="#94a3b8" font-family="Consolas, monospace" font-size="8.5">+12V: 70.8A (850W) · +5V: 20A · +3.3V: 20A</text>
      <text x="28" y="82" fill="#38bdf8" font-family="Consolas, monospace" font-size="8">FULL MODULAR · PCIe 5.1 (12V-2x6) · PFC ACTIVO</text>
    </svg>`);

    const rearPanelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 104">
      <rect width="176" height="104" fill="#131922"/>
      <rect x="10" y="10" width="156" height="38" rx="4" fill="#060a10" stroke="#334155" stroke-width="1.2"/>
      <path d="M18 20 H158 M18 29 H158 M18 38 H158 M28 12 V46 M46 12 V46 M64 12 V46 M82 12 V46 M100 12 V46 M118 12 V46 M136 12 V46 M152 12 V46" stroke="#1e293b" stroke-width="1.6"/>
      <text x="142" y="78" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="8.5" font-weight="700">230V AC</text>
    </svg>`);

    const modularBgSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 104">
      <rect width="176" height="104" fill="#131922"/>
      <text x="44" y="47" text-anchor="middle" fill="#7dd3fc" font-family="Consolas, monospace" font-size="7.5" font-weight="800">24-PIN ATX</text>
      <text x="108" y="47" text-anchor="middle" fill="#fde047" font-family="Consolas, monospace" font-size="7.2" font-weight="800">12V-2x6</text>
      <text x="150" y="47" text-anchor="middle" fill="#93c5fd" font-family="Consolas, monospace" font-size="7" font-weight="800">CPU/PCIe</text>
      <text x="48" y="93" text-anchor="middle" fill="#93c5fd" font-family="Consolas, monospace" font-size="7.2">CPU / PCIe 8-PIN</text>
      <text x="130" y="93" text-anchor="middle" fill="#fdba74" font-family="Consolas, monospace" font-size="7.2">SATA / PERIPH</text>
    </svg>`);

    // Carcasa principal biselada
    createBox(root, {
      x: 0, y: 0, z: 0, w: W, h: H, d: D,
      color: '#171d26',
      frontBgImg: frontLabelSvg,
      backBgImg: frontLabelSvg,
      leftBgImg: rearPanelSvg,
      rightBgImg: modularBgSvg,
      topColor: 'linear-gradient(135deg, #242d3b, #141a24)',
      bottomColor: '#0e141d',
      radius: 4
    });

    // Relieves 3D en cara IZQUIERDA (toma IEC C14 + 3 pines latón + interruptor basculante rojo)
    createBox(root, { x: -W / 2 - 4, y: 20, z: -40, w: 9, h: 32, d: 46, color: '#090d14', leftColor: '#04070c', borderColor: '#475569', radius: 3 });
    // 3 pines metálicos latón dentro del zócalo IEC C14
    createTube(root, { x: -W / 2 - 6, y: 14, z: -40, len: 8, r: 1.8, ry: 90, color: '#eab308', capColor: '#fef08a', segs: 6 });
    createTube(root, { x: -W / 2 - 6, y: 24, z: -50, len: 8, r: 1.8, ry: 90, color: '#eab308', capColor: '#fef08a', segs: 6 });
    createTube(root, { x: -W / 2 - 6, y: 24, z: -30, len: 8, r: 1.8, ry: 90, color: '#eab308', capColor: '#fef08a', segs: 6 });
    // Interruptor basculante rojo 0/I inclinado en 3D
    createBox(root, { x: -W / 2 - 5, y: 20, z: 12, w: 10, h: 28, d: 20, rx: 14, color: '#dc2626', leftColor: '#ef4444', topColor: '#f87171', radius: 2 });

    // Relieves 3D en cara DERECHA (bloques de zócalos modulares sobresaliendo)
    const modPorts = [
      { z: -44, y: -26, d: 60, h: 22, col: '#38bdf8' }, // 24-pin ATX
      { z: 18, y: -26, d: 34, h: 22, col: '#eab308' },  // 12V-2x6
      { z: 60, y: -26, d: 28, h: 22, col: '#60a5fa' },  // CPU/PCIe
      { z: -56, y: 18, d: 32, h: 20, col: '#60a5fa' },
      { z: -16, y: 18, d: 32, h: 20, col: '#60a5fa' },
      { z: 26, y: 18, d: 28, h: 20, col: '#fb923c' },
      { z: 62, y: 18, d: 28, h: 20, col: '#fb923c' }
    ];
    modPorts.forEach((mp) => {
      createBox(root, { x: W / 2 + 3.5, y: mp.y, z: mp.z, w: 7, h: mp.h, d: mp.d, color: '#070b12', borderColor: mp.col, radius: 2 });
    });

    // Ventilador inferior 120 mm con rejilla metálica concéntrica elevada en 3D
    const fanWrap = document.createElement('div');
    fanWrap.className = 'v3d-part';
    fanWrap.style.transform = `translate3d(0px, ${H / 2 + 2}px, 0px) rotateX(-90deg)`;
    createFan3D(fanWrap, { x: 0, y: 0, z: 0, diameter: 124, accentRing: '#475569', wireGuard: true });
    root.appendChild(fanWrap);
  }

  /* 9. COMPARATIVA 3D DE CONECTORES — Divisiones físicas 4+4 / 6+2 + cables cilíndricos trenzados reales */
  function buildConnectors3D(root) {
    // Base expositora biselada con franja frontal iluminada
    createBox(root, {
      x: 0, y: 60, z: 0, w: 316, h: 12, d: 128,
      color: '#131d2e', topColor: 'linear-gradient(135deg, #1e293b, #0f172a)',
      radius: 4
    });

    const pinGridSvg = (cols, rows, accent, title, vbW = 100, vbH = 66) => {
      let cells = '';
      const padX = 7;
      const padTop = 7;
      const padBot = 16;
      const cw = (vbW - padX * 2) / cols;
      const ch = (vbH - padTop - padBot) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * cw + 1.2;
          const y = padTop + r * ch + 1.1;
          const isD = (r + c) % 2 === 1;
          const cellW = Math.max(3, cw - 2.4);
          const cellH = Math.max(3, ch - 2.2);
          cells += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" rx="${isD ? Math.min(4.2, cellW * 0.35).toFixed(1) : 1.1}" fill="#050810" stroke="#94a3b8" stroke-width="0.9"/>`;
          cells += `<rect x="${(x + cellW * 0.28).toFixed(1)}" y="${(y + cellH * 0.28).toFixed(1)}" width="${(cellW * 0.44).toFixed(1)}" height="${(cellH * 0.44).toFixed(1)}" fill="#facc15"/>`;
        }
      }
      return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="none">
        <rect width="${vbW}" height="${vbH}" fill="#0d1320"/>
        ${cells}
        <text x="${vbW / 2}" y="${vbH - 4.5}" text-anchor="middle" fill="${accent}" font-family="Consolas, monospace" font-size="8.2" font-weight="900">${title}</text>
      </svg>`);
    };

    const addCableBundle = (cx, cy, zBack, strands, wireColors) => {
      strands.forEach(([dx, dy], idx) => {
        createTube(root, {
          x: cx + dx, y: cy + dy, z: zBack - 24, len: 48, r: 3.1,
          color: wireColors[idx % wireColors.length],
          capColor: '#090d14', segs: 6
        });
      });
    };

    // 1. ATX 24-pin (2x12 = 24 pines reales de arriba a abajo + pestaña lateral azul + 8 cables traseros)
    createBox(root, { x: -108, y: -12, z: 6, w: 46, h: 118, d: 34, color: '#111827', frontBgImg: pinGridSvg(2, 12, '#38bdf8', 'ATX 24P', 58, 146), borderColor: '#38bdf8', radius: 3 });
    createBox(root, { x: -81, y: -12, z: 6, w: 8, h: 36, d: 22, color: '#0284c7', topColor: '#38bdf8', radius: 2 });
    addCableBundle(-108, -12, -11, [[-10, -40], [10, -40], [-10, -14], [10, -14], [-10, 14], [10, 14], [-10, 38], [10, 38]], ['#facc15', '#ef4444', '#f97316', '#1e293b']);

    // 2. CPU EPS 4+4 (DOS BLOQUES FÍSICOS SEPARADOS mostrando la división 4+4!)
    createBox(root, { x: -46, y: 12, z: 6, w: 30, h: 48, d: 36, color: '#111827', frontBgImg: pinGridSvg(2, 2, '#facc15', '4P'), borderColor: '#f59e0b', radius: 2 });
    createBox(root, { x: -13, y: 12, z: 6, w: 30, h: 48, d: 36, color: '#111827', frontBgImg: pinGridSvg(2, 2, '#facc15', '+4P'), borderColor: '#f59e0b', radius: 2 });
    // Clip centrado cubriendo ambos bloques 4+4
    createBox(root, { x: -29.5, y: -15, z: 6, w: 22, h: 9, d: 26, color: '#d97706', topColor: '#fde047', radius: 2 });
    addCableBundle(-29.5, 12, -12, [[-18, -10], [0, -10], [18, -10], [-18, 10], [0, 10], [18, 10]], ['#facc15', '#facc15', '#facc15', '#1e293b', '#1e293b', '#1e293b']);

    // 3. GPU PCIe 6+2 (BLOQUE 6p + BLOQUE +2p FÍSICAMENTE SEPARADO!)
    createBox(root, { x: 40, y: 12, z: 6, w: 44, h: 48, d: 36, color: '#111827', frontBgImg: pinGridSvg(3, 2, '#60a5fa', 'PCIe 6P'), borderColor: '#38bdf8', radius: 2 });
    createBox(root, { x: 73, y: 12, z: 4, w: 18, h: 48, d: 34, color: '#111827', frontBgImg: pinGridSvg(1, 2, '#60a5fa', '+2'), borderColor: '#38bdf8', radius: 2 });
    // Clip desplazado SOLO sobre los 6 pines principales!
    createBox(root, { x: 40, y: -15, z: 6, w: 22, h: 9, d: 26, color: '#0284c7', topColor: '#7dd3fc', radius: 2 });
    addCableBundle(48, 12, -12, [[-16, -10], [0, -10], [16, -10], [-16, 10], [0, 10], [16, 10]], ['#1e293b', '#1e293b', '#1e293b', '#38bdf8', '#38bdf8', '#38bdf8']);

    // 4. 12V-2x6 (16-pin moderno 600W + 4 pines Sense inferiores)
    createBox(root, { x: 120, y: 16, z: 6, w: 50, h: 36, d: 34, color: '#111827', frontBgImg: pinGridSvg(6, 2, '#4ade80', '12V-2x6'), borderColor: '#22c55e', radius: 3 });
    createBox(root, { x: 120, y: -6, z: 6, w: 18, h: 8, d: 22, color: '#16a34a', topColor: '#86efac', radius: 2 });
    createBox(root, { x: 120, y: 38, z: 10, w: 28, h: 8, d: 18, color: '#070b12', borderColor: '#4ade80', frontHtml: `<span style="font-family:monospace;font-size:6px;color:#86efac">4 SENSE</span>`, radius: 1 });
    addCableBundle(120, 16, -11, [[-14, -7], [0, -7], [14, -7], [-14, 7], [0, 7], [14, 7]], ['#22c55e', '#1e293b', '#22c55e', '#1e293b', '#22c55e', '#1e293b']);

    // Placa frontal de rótulos en la base expositora
    createPlane(root, {
      x: 0, y: 60, z: 65, w: 308, h: 12,
      bg: '#0b1220',
      html: `<div style="display:flex;justify-content:space-around;width:100%;font-family:Consolas,monospace;font-size:8.5px;font-weight:800;color:#e2e8f0">
        <span style="color:#7dd3fc">ATX 24-PIN</span>
        <span style="color:#fde047">EPS 4+4 (CPU)</span>
        <span style="color:#93c5fd">PCIe 6+2 (GPU)</span>
        <span style="color:#86efac">12V-2x6 (600W)</span>
      </div>`
    });
  }

  /* 10. FUENTE REDUNDANTE HOT-SWAP CRPS 800 W 80 PLUS PLATINUM (SERVIDOR RACK 2U) */
  function buildServerPsu3D(root) {
    const W = 280;
    const H = 82;
    const D = 86;

    const topLabelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 86">
      <defs>
        <linearGradient id="crps_m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#cbd5e1"/>
          <stop offset="50%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <rect width="280" height="86" fill="url(#crps_m)"/>
      <rect x="14" y="10" width="184" height="66" rx="5" fill="#f8fafc" stroke="#475569" stroke-width="1.4"/>
      <rect x="14" y="10" width="184" height="20" rx="4" fill="#0f2944"/>
      <text x="22" y="24" fill="#ffffff" font-family="Segoe UI, sans-serif" font-size="10.5" font-weight="900">CRPS-800P · 80 PLUS PLATINUM</text>
      <text x="22" y="44" fill="#0f172a" font-family="Consolas, monospace" font-size="9" font-weight="800">REDUNDANT 1+1 HOT-SWAP · 800W</text>
      <text x="22" y="57" fill="#334155" font-family="Consolas, monospace" font-size="8">+12V: 66.7A (800W) · +12VSB: 3.0A</text>
      <text x="22" y="69" fill="#0369a1" font-family="Consolas, monospace" font-size="7.5" font-weight="700">PMBus TELEMETRY · ACTIVE PFC</text>
      <g fill="#1e293b" opacity="0.82">
        <rect x="212" y="16" width="10" height="10" rx="2"/><rect x="226" y="16" width="10" height="10" rx="2"/><rect x="240" y="16" width="10" height="10" rx="2"/><rect x="254" y="16" width="10" height="10" rx="2"/>
        <rect x="212" y="31" width="10" height="10" rx="2"/><rect x="226" y="31" width="10" height="10" rx="2"/><rect x="240" y="31" width="10" height="10" rx="2"/><rect x="254" y="31" width="10" height="10" rx="2"/>
        <rect x="212" y="46" width="10" height="10" rx="2"/><rect x="226" y="46" width="10" height="10" rx="2"/><rect x="240" y="46" width="10" height="10" rx="2"/><rect x="254" y="46" width="10" height="10" rx="2"/>
        <rect x="212" y="61" width="10" height="10" rx="2"/><rect x="226" y="61" width="10" height="10" rx="2"/><rect x="240" y="61" width="10" height="10" rx="2"/><rect x="254" y="61" width="10" height="10" rx="2"/>
      </g>
    </svg>`);

    const sideSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 82">
      <defs>
        <linearGradient id="crps_s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#b8c2ce"/>
          <stop offset="50%" stop-color="#8b96a5"/>
          <stop offset="100%" stop-color="#5d6876"/>
        </linearGradient>
      </defs>
      <rect width="280" height="82" fill="url(#crps_s)"/>
      <line x1="0" y1="14" x2="280" y2="14" stroke="#475569" stroke-width="1.4"/>
      <line x1="0" y1="68" x2="280" y2="68" stroke="#334155" stroke-width="1.4"/>
      <rect x="20" y="25" width="110" height="32" rx="4" fill="#0f172a" opacity="0.88"/>
      <text x="30" y="40" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="10" font-weight="900">SERVER 2U CRPS</text>
      <text x="30" y="52" fill="#38bdf8" font-family="Consolas, monospace" font-size="8.5" font-weight="700">800W · 80+ PLATINUM</text>
    </svg>`);

    // 1. Chasis metálico estrecho CRPS (acero galvanizado cepillado)
    createBox(root, {
      x: 0, y: 0, z: 0, w: W, h: H, d: D,
      color: '#94a3b8',
      frontBgImg: sideSvg,
      backBgImg: sideSvg,
      topBgImg: topLabelSvg,
      bottomColor: '#64748b',
      leftColor: '#334155',
      rightColor: '#1f2937',
      radius: 4
    });

    // 2. Extremo IZQUIERDO (interno): Conector de borde dorado Blind-Mate + PMBus al PDB
    createBox(root, {
      x: -W / 2 - 14, y: 0, z: 0, w: 30, h: 12, d: 64,
      color: '#14532d',
      topColor: '#166534',
      bottomColor: '#052e16',
      radius: 2
    });
    for (let i = 0; i < 9; i++) {
      const gz = -24 + i * 6;
      createBox(root, {
        x: -W / 2 - 20, y: 0, z: gz, w: 16, h: 13.5, d: 3.4,
        color: '#eab308', topColor: '#fef08a', bottomColor: '#a16207'
      });
    }

    // 3. Extremo DERECHO (exterior trasero 2U): toma IEC C14 3D + ventilador 40mm + pestaña naranja + LED verde + asa en D
    createBox(root, {
      x: W / 2 + 2, y: 14, z: 10, w: 10, h: 30, d: 42,
      color: '#090d14', rightColor: '#111827', borderColor: '#475569', radius: 3
    });
    [[8, 10], [20, 0], [20, 20]].forEach(([py, pz]) => {
      createBox(root, {
        x: W / 2 + 5, y: py, z: pz, w: 9, h: 4, d: 4,
        color: '#fde047', rightColor: '#fef9c3'
      });
    });

    createPlane(root, {
      x: W / 2 + 2.5, y: -18, z: 12, w: 40, h: 40, ry: 90,
      bg: 'radial-gradient(circle, #020617 30%, #1e293b 70%, #475569 100%)',
      radius: '50%', border: '2px solid #64748b',
      html: `<div style="width:100%;height:100%;border-radius:50%;background:repeating-conic-gradient(from 0deg, #0f172a 0deg 26deg, #334155 26deg 40deg);display:flex;align-items:center;justify-content:center"><div style="width:12px;height:12px;border-radius:50%;background:#64748b;border:1px solid #cbd5e1"></div></div>`
    });

    createBox(root, {
      x: W / 2 + 10, y: -14, z: -28, w: 22, h: 34, d: 14,
      color: '#ea580c', rightColor: '#f97316', topColor: '#fb923c', borderColor: '#9a3412', radius: 3
    });

    createBox(root, {
      x: W / 2 + 3, y: 12, z: -28, w: 6, h: 8, d: 8,
      color: '#22c55e', rightColor: '#86efac',
      glow: '0 0 10px rgba(34, 197, 94, 0.95)', radius: 4
    });

    createTube(root, { x: W / 2 + 16, y: 28, z: -24, len: 32, r: 3.2, ry: 90, color: '#cbd5e1', capColor: '#94a3b8', segs: 8 });
    createTube(root, { x: W / 2 + 16, y: 28, z: 24, len: 32, r: 3.2, ry: 90, color: '#cbd5e1', capColor: '#94a3b8', segs: 8 });
    createTube(root, { x: W / 2 + 32, y: 28, z: 0, len: 52, r: 4.0, color: '#1e293b', capColor: '#0f172a', segs: 8 });

    [[-122, -32], [122, -32], [-122, 32], [122, 32]].forEach(([sx, sz]) => {
      createBox(root, { x: sx, y: -H / 2 - 1, z: sz, w: 7, h: 2.5, d: 7, color: '#475569', topColor: '#e2e8f0', radius: 3 });
    });
  }

  /* 11. PLACA BASE SERVIDOR DUAL-SOCKET SSI-EEB — 2×LGA + 16×DDR5 ECC + 2×VRM + 3×PCIe x16 + BMC/IPMI */
  function buildServerMobo3D(root) {
    const W = 316;
    const H = 264;
    const D = 6;

    const pcbFrontSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 316 264">
      <rect width="316" height="264" fill="#131922"/>
      <g stroke="#243144" stroke-width="1" fill="none" opacity="0.85">
        <path d="M 30 30 H 286 M 30 70 H 286 M 30 164 H 286 M 44 196 H 270"/>
        <path d="M 105 24 V 240 M 205 24 V 240 M 156 24 V 240"/>
      </g>
      <text x="166" y="250" fill="#64748b" font-family="Consolas, monospace" font-size="8.5" font-weight="700">SSI-EEB · DUAL-SOCKET · DDR5 ECC RDIMM · BMC/IPMI</text>
    </svg>`);

    const pcbBackSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 316 264">
      <rect width="316" height="264" fill="#0d131c"/>
      <g stroke="#1e293b" stroke-width="0.9" fill="none">
        <path d="M 24 40 H 292 M 24 120 H 292 M 24 200 H 292"/>
        <path d="M 90 24 V 240 M 215 24 V 240"/>
      </g>
      <text x="95" y="246" fill="#475569" font-family="Consolas, monospace" font-size="8">12-LAYER SERVER PCB · GROUND PLANE</text>
    </svg>`);

    createBox(root, {
      x: 0, y: 0, z: 0, w: W, h: H, d: D,
      color: '#131922', frontBgImg: pcbFrontSvg, backBgImg: pcbBackSvg,
      topColor: '#243142', bottomColor: '#0b1017', leftColor: '#1f2937', rightColor: '#111827', radius: 3
    });

    createBox(root, {
      x: -146, y: -38, z: 14, w: 24, h: 122, d: 22,
      color: '#334155', frontColor: '#475569', leftColor: '#94a3b8', radius: 2
    });
    createBox(root, { x: -159, y: -74, z: 14, w: 4, h: 24, d: 12, color: '#2563eb', leftColor: '#3b82f6' });
    createBox(root, { x: -159, y: -34, z: 14, w: 4, h: 16, d: 13, color: '#cbd5e1' });
    createBox(root, { x: -159, y: -12, z: 14, w: 4, h: 16, d: 13, color: '#cbd5e1' });
    createBox(root, { x: -159, y: 12, z: 14, w: 5, h: 18, d: 15, color: '#0284c7', borderColor: '#ef4444' });

    [-54, 48].forEach((sx, idx) => {
      createBox(root, {
        x: sx, y: -22, z: 7, w: 54, h: 74, d: 8.5,
        color: '#94a3b8',
        frontColor: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
        frontHtml: `<div style="width:36px;height:52px;background:#1e293b;border:2px solid #cbd5e1;border-radius:3px;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:6.8px;color:#e2e8f0;text-align:center">LGA<br/>CPU ${idx + 1}</div>`,
        radius: 3
      });
      createTube(root, { x: sx + 30, y: -22, z: 8.5, len: 70, r: 1.7, rx: 90, color: '#cbd5e1', capColor: '#f8fafc', segs: 6 });

      createBox(root, {
        x: sx, y: -22, z: -5.8, w: 62, h: 80, d: 5,
        color: '#64748b', backColor: '#475569',
        backHtml: `<div style="font-family:monospace;font-size:6.5px;color:#e2e8f0;text-align:center">CPU ${idx + 1}<br/>BACKPLATE</div>`,
        radius: 3
      });

      createFinStack(root, {
        x: sx, y: -86, zStart: 5, zEnd: 20, count: 5, w: 56, h: 18,
        bg: 'linear-gradient(90deg, #334155, #1e293b)', radius: 2
      });
      [-20, -8, 4, 16].forEach((dx) => {
        createCylinderZ(root, { x: sx + dx, y: -71, zBase: 3, r: 4.2, h: 9, segs: 10, topBg: '#f1f5f9', sideBg: '#94a3b8' });
      });

      createBox(root, { x: sx - 16, y: -118, z: 10, w: 20, h: 13, d: 14, color: '#090d14', topColor: '#334155', radius: 2 });
      createBox(root, { x: sx + 10, y: -118, z: 10, w: 20, h: 13, d: 14, color: '#090d14', topColor: '#334155', radius: 2 });
    });

    const dimmGroups = [
      [-110, -104, -98, -92],
      [-16, -10, -4, 2],
      [8, 14, 20, 26],
      [90, 96, 102, 108]
    ];
    dimmGroups.forEach((grp) => {
      grp.forEach((dx, i) => {
        const isBlue = i === 1 || i === 3;
        createBox(root, {
          x: dx, y: -22, z: 8.5, w: 4.0, h: 110, d: 12,
          color: isBlue ? '#2563eb' : '#0f172a',
          topColor: isBlue ? '#60a5fa' : '#334155',
          frontColor: isBlue ? '#1d4ed8' : '#090d14'
        });
        createBox(root, { x: dx, y: -79, z: 9.5, w: 4.3, h: 5, d: 14, color: isBlue ? '#93c5fd' : '#475569' });
        createBox(root, { x: dx, y: 35, z: 9.5, w: 4.3, h: 5, d: 14, color: isBlue ? '#93c5fd' : '#475569' });
      });
    });

    createBox(root, { x: 144, y: -42, z: 10, w: 13, h: 58, d: 15, color: '#090d14', topColor: '#334155', radius: 2 });
    createBox(root, { x: 142, y: 46, z: 9, w: 15, h: 20, d: 12, color: '#94a3b8', frontColor: '#cbd5e1', radius: 2 });
    createBox(root, { x: 142, y: 74, z: 9, w: 15, h: 20, d: 12, color: '#0f172a', topColor: '#475569', radius: 2 });

    [58, 86, 114].forEach((py) => {
      createBox(root, { x: -56, y: py, z: 8, w: 112, h: 9, d: 11, color: '#cbd5e1', topColor: '#f8fafc', frontColor: '#1e293b', radius: 2 });
    });
    [72, 100].forEach((my) => {
      createBox(root, { x: -16, y: my, z: 6, w: 10, h: 12, d: 6, color: '#111827' });
      createCylinderZ(root, { x: -72, y: my, zBase: 3, r: 3.4, h: 5, segs: 8, topBg: '#facc15', sideBg: '#ca8a04' });
    });

    createBox(root, {
      x: 44, y: 80, z: 7, w: 30, h: 30, d: 7,
      color: '#1e293b', frontColor: '#0f172a',
      frontHtml: `<span style="font-family:monospace;font-size:6.5px;font-weight:900;color:#38bdf8">BMC</span>`,
      radius: 3
    });
    createCylinderZ(root, {
      x: 56, y: 114, zBase: 3, r: 11, h: 5, segs: 12,
      topBg: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #cbd5e1 55%, #64748b 100%)',
      sideBg: '#94a3b8', topText: '3V'
    });
  }

  /* ================= CATÁLOGO DE MODELOS 3D (11 COMPONENTES) ================= */
  const MODELS = {
    mobo: {
      id: 'mobo',
      title: 'Placa Base ATX — Maqueta 3D Interactiva',
      subtitle: 'Gira en cualquier ángulo para ver los disipadores VRM multi-aleta, el bloque I/O, la palanca del socket LGA, las 4 ranuras DDR5, la pila CMOS y el backplate trasero.',
      defaultRot: { x: -24, y: -28 },
      edgeRot: { x: -16, y: 74 },
      sideLabels: {
        front: 'Cara superior: Disipadores VRM multi-aleta, Socket LGA con palanca, 4× DDR5 con pestañas, PCIe acero, M.2 shield y pila CMOS',
        back: 'Cara trasera PCB: Backplate metálico del socket CPU y puntos de soldadura (usar separadores)',
        edge: 'Cantos: Bloque de puertos traseros I/O (izq.) y conectores SATA acodados a 90° (der.)'
      },
      build: buildMotherboard3D
    },
    cpu: {
      id: 'cpu',
      title: 'Procesador (CPU) — Maqueta 3D Interactiva',
      subtitle: 'Observa el IHS metálico biselado con alas laterales sobre el sustrato con muescas y gira 180° para ver los contactos dorados LGA y condensadores SMD.',
      defaultRot: { x: -26, y: 30 },
      edgeRot: { x: -72, y: 18 },
      sideLabels: {
        front: 'Cara superior: IHS metálico biselado con alas laterales, muescas de alineación y triángulo Pin 1',
        back: 'Cara inferior: Matriz de contactos dorados LGA y condensadores SMD centrales (¡no tocar!)',
        edge: 'Perfil lateral: Doble escalón del IHS metálico sobre el sustrato multicapa con muescas laterales'
      },
      build: buildCpu3D
    },
    ram: {
      id: 'ram',
      title: 'Memoria RAM DDR5 — Maqueta 3D Interactiva',
      subtitle: 'Gira la memoria para inspeccionar el disipador alado biselado, la barra superior difusora y el peine de 288 contactos dorados con la muesca física DDR5.',
      defaultRot: { x: -22, y: -26 },
      edgeRot: { x: 64, y: -12 },
      sideLabels: {
        front: 'Cara frontal: Disipador de aluminio azul alado con relieve y barra difusora superior',
        back: 'Cara trasera: Etiqueta técnica DDR5-6000 (PC5-48000 · CL30 · 1,35 V XMP / 1,1 V JEDEC · PMIC)',
        edge: 'Canto inferior: 288 contactos dorados sobresaliendo con muesca física descentrada DDR5'
      },
      build: buildRam3D
    },
    cooler: {
      id: 'cooler',
      title: 'Disipador / Ventilador CPU — Maqueta 3D Interactiva',
      subtitle: 'Gira el disipador para observar las 11 aletas reales de aluminio separadas, los 4 heatpipes cilíndricos de cobre, la base de contacto inferior y el ventilador PWM 120 mm.',
      defaultRot: { x: -24, y: 30 },
      edgeRot: { x: -18, y: 76 },
      sideLabels: {
        front: 'Cara superior: Ventilador PWM 120 mm de 9 aspas profundas, almohadillas de esquina y clips metálicos',
        back: 'Cara inferior: Base pulida de cobre de contacto con la CPU (pasta térmica) y 4 anclajes con muelle',
        edge: 'Cantos: 11 aletas físicas de aluminio, 4 heatpipes cilíndricos de cobre y cable trenzado PWM 4 pines'
      },
      build: buildCooler3D
    },
    gpu: {
      id: 'gpu',
      title: 'Tarjeta Gráfica (GPU) — Maqueta 3D Interactiva',
      subtitle: 'Explora los 2 ventiladores profundos, las aletas físicas del radiador con 4 heatpipes cilíndricos de cobre, la barra LED, el backplate flow-through y el bus PCIe x16.',
      defaultRot: { x: -20, y: 28 },
      edgeRot: { x: -16, y: 78 },
      sideLabels: {
        front: 'Cara frontal: Shroud biselado con 2 ventiladores axiales 3D y peine dorado PCIe x16 inferior',
        back: 'Cara trasera: Backplate metálico rígido con X-bracket del núcleo GPU y ventilación flow-through',
        edge: 'Cantos: Bracket L con HDMI/3×DP, aletas reales con 4 heatpipes de cobre, barra LED y conector PCIe 8p'
      },
      build: buildGpu3D
    },
    m2: {
      id: 'm2',
      title: 'SSD M.2 NVMe 2280 — Maqueta 3D Interactiva',
      subtitle: 'Inspecciona el PCB con pistas de cobre, 2× 3D NAND biselados, caché DRAM, controlador metálico, collarín de tornillo y dedos dorados M-Key.',
      defaultRot: { x: -28, y: 24 },
      edgeRot: { x: -64, y: -22 },
      sideLabels: {
        front: 'Cara superior: 2× 3D NAND Flash, caché DRAM, controlador NVMe metálico y lengüetas doradas M-Key',
        back: 'Cara inferior: PCB negro con trazas de cobre y especificaciones PCIe 4.0 x4 (22 × 80 mm)',
        edge: 'Perfil: Espesor ultradelgado con chips en relieve, collarín de anclaje y doble lengüeta M-Key'
      },
      build: buildM23D
    },
    ssd: {
      id: 'ssd',
      title: 'Disco Duro / SSD SATA 2.5" — Maqueta 3D Interactiva',
      subtitle: 'Gira la unidad para ver la carcasa biselada de aluminio cepillado con tornillos Torx, roscas laterales M3 de latón y los conectores SATA en "L" con pines dorados.',
      defaultRot: { x: -24, y: -28 },
      edgeRot: { x: 68, y: 8 },
      sideLabels: {
        front: 'Cara superior: Carcasa de aluminio negro mate biselada con 4 tornillos Torx metálicos',
        back: 'Cara inferior: Etiqueta técnica SATA III 6 Gbps y 4 orificios roscados M3 de latón',
        edge: 'Canto inferior: Cavidad y conectores SATA Alimentación (15p) y Datos (7p) con guía en "L"'
      },
      build: buildSsd3D
    },
    psu: {
      id: 'psu',
      title: 'Fuente de Alimentación Modular ATX 3.1 — Maqueta 3D Interactiva',
      subtitle: 'Gira la fuente 360° para inspeccionar el ventilador con rejilla circular elevada, la toma IEC C14 con 3 pines de latón + interruptor rojo 0/I y los bloques modulares en 3D.',
      defaultRot: { x: -22, y: 34 },
      edgeRot: { x: -10, y: -88 },
      sideLabels: {
        front: 'Lateral visible: Etiqueta técnica 850W · 80 Plus Gold · ATX 3.1 y distribución de raíles +12V/+5V/+3,3V',
        back: 'Lateral interior: Chasis metálico negro mate biselado y especificación de protecciones',
        edge: 'Paneles laterales: Toma IEC C14 con 3 pines + interruptor rojo 0/I (izq.) · Bloques modulares 3D (der.)'
      },
      build: buildPsu3D
    },
    server_psu: {
      id: 'server_psu',
      title: 'Fuente Redundante Hot-Swap CRPS 800 W (2U) — Maqueta 3D',
      subtitle: 'Gira el módulo CRPS 360° para inspeccionar su formato alargado de servidor 2U, el peine dorado blind-mate + PMBus interno, la toma IEC C14, el ventilador 40 mm, la pestaña naranja y el asa metálica.',
      defaultRot: { x: -20, y: -32 },
      edgeRot: { x: -8, y: -88 },
      sideLabels: {
        front: 'Lateral metálico CRPS: Chasis estrecho de acero galvanizado (800 W · 80 Plus Platinum · Redundante 1+1)',
        back: 'Cara opuesta: Carcasa blindada deslizante para bahía Hot-Swap 2U sin cables internos',
        edge: 'Extremos: Peine dorado Blind-Mate + PMBus hacia PDB (izq.) · Toma IEC C14, ventilador, pestaña naranja, LED OK y asa (der.)'
      },
      build: buildServerPsu3D
    },
    server_mobo: {
      id: 'server_mobo',
      title: 'Placa Base Servidor Dual-Socket SSI-EEB — Maqueta 3D',
      subtitle: 'Inspecciona en 3D los 2 sockets LGA con palancas y backplates traseros, las 16 ranuras DDR5 ECC azul/negro (NUMA), los 2 bloques VRM, 3× PCIe x16, el chip BMC y el puerto dedicado IPMI.',
      defaultRot: { x: -24, y: 20 },
      edgeRot: { x: -16, y: 82 },
      sideLabels: {
        front: 'Cara superior: 2× Sockets LGA, 16× DDR5 ECC RDIMM, 2× VRM, 3× PCIe x16, 2× M.2 NVMe y chip BMC',
        back: 'Cara trasera: PCB de 12 capas con 2 backplates metálicos de refuerzo para disipadores pasivos 2U',
        edge: 'Cantos: Panel I/O trasero con VGA azul, doble LAN y puerto BMC/IPMI (izq.) · ATX 24p y SlimSAS (der.)'
      },
      build: buildServerMobo3D
    },
    connectors: {
      id: 'connectors',
      title: 'Conectores de Potencia (ATX 24p · EPS 4+4 · PCIe 6+2 · 12V-2x6) — 3D',
      subtitle: 'Observa en 3D la división física real de EPS 4+4 frente a PCIe 6+2, la posición distinta de sus clips, los 4 pines Sense de 12V-2x6 y sus mazos de cables traseros.',
      defaultRot: { x: -18, y: 24 },
      edgeRot: { x: -58, y: 0 },
      sideLabels: {
        front: 'Cara frontal de acople: cavidades cuadradas/biseladas con contactos dorados y división física 4+4 vs 6+2',
        back: 'Cara trasera: salida de mazos cilíndricos de cables por conector',
        edge: 'Vista superior/lateral: compara los clips (lateral en ATX, centrado en EPS 4+4, desplazado sobre 6p en PCIe 6+2)'
      },
      build: buildConnectors3D
    }
  };

  /* ================= CONTROLADOR ORBITAL DEL VISOR 3D ================= */
  let currentModel = null;
  let rotX = -20;
  let rotY = 25;
  let scale = 1;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let autoSpin = false;
  let rafId = null;

  function updateTransform() {
    const obj = document.getElementById('viewer3d-object');
    if (!obj || !currentModel) return;
    obj.style.transform = `scale(${scale.toFixed(2)}) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;

    const normY = ((rotY % 360) + 360) % 360;
    const normX = ((rotX % 360) + 360) % 360;
    const isEdgeX = (normX > 48 && normX < 132) || (normX > 228 && normX < 312);
    const isEdgeY = (normY > 56 && normY < 124) || (normY > 236 && normY < 304);
    const isBack = normY >= 124 && normY <= 236;

    const noteEl = document.getElementById('viewer3d-angle-note');
    if (noteEl) {
      if (isEdgeX || isEdgeY) noteEl.textContent = currentModel.sideLabels.edge;
      else if (isBack) noteEl.textContent = currentModel.sideLabels.back;
      else noteEl.textContent = currentModel.sideLabels.front;
    }

    const degEl = document.getElementById('viewer3d-deg');
    if (degEl) {
      degEl.textContent = `X: ${Math.round(rotX)}° · Y: ${Math.round(normY)}° · Zoom: ${Math.round(scale * 100)}%`;
    }
  }

  function tickAutoSpin() {
    if (!autoSpin) return;
    rotY = (rotY + 0.65) % 360;
    updateTransform();
    rafId = requestAnimationFrame(tickAutoSpin);
  }

  function stopAutoSpin() {
    autoSpin = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const btn = document.getElementById('v3d-btn-spin');
    if (btn) btn.classList.remove('active');
  }

  function bindOnce() {
    const arena = document.getElementById('viewer3d-arena');
    if (!arena || arena.dataset.bound) return;
    arena.dataset.bound = '1';

    arena.addEventListener('pointerdown', (e) => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        arena.setPointerCapture(e.pointerId);
        return;
      }
      stopAutoSpin();
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      arena.setPointerCapture(e.pointerId);
    });

    arena.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) {
        PCSim.PhoneViewer3D.dragDelta(dx, dy);
        return;
      }
      rotY += dx * 0.65;
      rotX = Math.max(-88, Math.min(88, rotX - dy * 0.55));
      updateTransform();
    });

    const endDrag = () => { dragging = false; };
    arena.addEventListener('pointerup', endDrag);
    arena.addEventListener('pointercancel', endDrag);

    arena.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) {
        PCSim.PhoneViewer3D.wheelZoom(e.deltaY);
        return;
      }
      scale = Math.max(0.65, Math.min(1.65, scale + (e.deltaY < 0 ? 0.1 : -0.1)));
      updateTransform();
    }, { passive: false });

    document.getElementById('v3d-preset-front').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.setPreset('front'); return; }
      stopAutoSpin(); rotX = -8; rotY = 0; scale = 1; updateTransform();
    });
    document.getElementById('v3d-preset-back').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.setPreset('back'); return; }
      stopAutoSpin(); rotX = -8; rotY = 180; scale = 1; updateTransform();
    });
    document.getElementById('v3d-preset-edge').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.setPreset('edge'); return; }
      stopAutoSpin();
      rotX = currentModel.edgeRot.x;
      rotY = currentModel.edgeRot.y;
      scale = 1.12;
      updateTransform();
    });
    document.getElementById('v3d-preset-iso').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.setPreset('iso'); return; }
      stopAutoSpin();
      rotX = currentModel.defaultRot.x;
      rotY = currentModel.defaultRot.y;
      scale = 1;
      updateTransform();
    });
    document.getElementById('v3d-btn-spin').addEventListener('click', (e) => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.toggleSpin(); return; }
      if (autoSpin) {
        stopAutoSpin();
      } else {
        autoSpin = true;
        e.currentTarget.classList.add('active');
        tickAutoSpin();
      }
    });
    document.getElementById('v3d-zoom-in').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.zoomBy(0.16); return; }
      scale = Math.min(1.65, scale + 0.15); updateTransform();
    });
    document.getElementById('v3d-zoom-out').addEventListener('click', () => {
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.isActive()) { PCSim.PhoneViewer3D.zoomBy(-0.16); return; }
      scale = Math.max(0.65, scale - 0.15); updateTransform();
    });
  }

  PCSim.Viewer3D = {
    MODELS,

    hasModel(modelId) {
      return !!MODELS[modelId] || !!(PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.hasModel(modelId));
    },

    open(modelId, extraMeta) {
      bindOnce();
      stopAutoSpin();

      // Delegación transparente al motor Three.js PBR para las 11 maquetas del Smartphone Moderno
      if (PCSim.PhoneViewer3D && PCSim.PhoneViewer3D.hasModel(modelId)) {
        currentModel = null;
        PCSim.PhoneViewer3D.open(modelId, extraMeta);
        return;
      }

      if (PCSim.PhoneViewer3D) PCSim.PhoneViewer3D.close();

      const model = MODELS[modelId];
      if (!model) return;
      currentModel = model;
      rotX = model.defaultRot.x;
      rotY = model.defaultRot.y;
      scale = 1;

      document.getElementById('viewer3d-title').textContent = model.title;
      document.getElementById('viewer3d-subtitle').textContent = model.subtitle;

      const exBox = document.getElementById('viewer3d-examples');
      if (extraMeta && extraMeta.examples && extraMeta.examples.length) {
        exBox.innerHTML = `<strong>Ejemplos actuales:</strong> ${extraMeta.examples.map((ex) => `<span class="v3d-ex-chip">${ex}</span>`).join('')}`;
        exBox.classList.remove('hidden');
      } else {
        exBox.classList.add('hidden');
      }

      const stage = document.getElementById('viewer3d-object');
      stage.innerHTML = '';
      model.build(stage);
      updateTransform();
      document.getElementById('viewer3d-modal').classList.add('active');
    },

    close() {
      stopAutoSpin();
      if (PCSim.PhoneViewer3D) PCSim.PhoneViewer3D.close();
      document.getElementById('viewer3d-modal').classList.remove('active');
    }
  };
})(window);
