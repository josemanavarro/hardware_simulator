/**
 * ============================================================================
 * js/viewer3d.js — Motor 3D interactivo 360° en CSS 3D puro (100% offline)
 * ============================================================================
 * Construye maquetas tridimensionales compuestas por múltiples volúmenes
 * (`preserve-3d`) con sombreado direccional por cara, texturas SVG generadas
 * dinámicamente en data-URI y control orbital por puntero (ratón/táctil) + zoom.
 *
 * Catálogo de los 9 modelos 3D (`PCSim.Viewer3D.MODELS`):
 *  - `mobo`: Placa Base ATX (PCB + I/O, VRM, Socket LGA, 4×DDR5, PCIe, Chipset, CMOS, backplate).
 *  - `cpu`: Procesador LGA (sustrato, doble escalón IHS, contactos dorados y SMD traseros).
 *  - `ram`: Memoria RAM DDR5 (PCB, 288 contactos con muesca física, disipador y etiqueta).
 *  - `cooler`: Disipador CPU (aletas, 4 heatpipes cobre, base cobre, ventilador PWM 9 aspas).
 *  - `gpu`: Tarjeta Gráfica (radiador, heatpipes, shroud, 2 ventiladores, backplate, bracket L).
 *  - `m2`: SSD M.2 NVMe 2280 (PCB, M-Key físico, controlador metálico, DRAM, 2×NAND).
 *  - `ssd`: SSD SATA 2.5" (carcasa aluminio, tornillos Torx, roscas M3, conectores SATA en L).
 *  - `psu`: Fuente de Alimentación Modular ATX 3.1 (ventilador 3D, rejilla trasera IEC C14 + 0/I, puertos modulares).
 *  - `connectors`: Comparativa 3D de conectores de potencia (ATX 24p, CPU EPS 4+4, GPU PCIe 6+2 y 12V-2x6).
 *
 * API pública (`window.PCSim.Viewer3D`):
 *  - `MODELS`, `hasModel(modelId)`, `open(modelId, extraMeta)`, `close()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /** Convierte un string SVG en `url("data:image/svg+xml;utf8,...")` para fondos CSS. */
  function svgUri(svg) {
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }

  /* ================= PRIMITIVAS DE GEOMETRÍA 3D COMPUESTA ================= */

  /**
   * Crea un prisma rectangular 3D (6 caras CSS `preserve-3d`) centrado en `(x, y, z)`
   * con dimensiones `(w, h, d)` en píxeles y sombreado direccional automático por cara.
   * Acepta colores, texturas SVG (`*BgImg`), imágenes (`frontImg`/`backImg`) o HTML interno.
   */
  function createBox(parent, opts) {
    const {
      x = 0, y = 0, z = 0,
      w = 20, h = 20, d = 10,
      rx = 0, ry = 0, rz = 0,
      color = '#2a3240',
      topColor, bottomColor, leftColor, rightColor, frontColor, backColor,
      frontImg, backImg, frontBgImg, backBgImg, leftBgImg, rightBgImg, topBgImg, bottomBgImg,
      frontHtml, backHtml,
      borderColor = 'rgba(255,255,255,0.12)',
      radius = 0,
      cls = ''
    } = opts;

    const wrap = document.createElement('div');
    wrap.className = `v3d-part ${cls}`.trim();
    const rotStr = (rx ? ` rotateX(${rx}deg)` : '') + (ry ? ` rotateY(${ry}deg)` : '') + (rz ? ` rotateZ(${rz}deg)` : '');
    wrap.style.transform = `translate3d(${x}px, ${y}px, ${z}px)${rotStr}`;

    const defs = [
      { k: 'front', fw: w, fh: h, tr: `translateZ(${d / 2}px)`, bg: frontColor || color, img: frontImg, bgImg: frontBgImg, html: frontHtml, shade: 1.0 },
      { k: 'back', fw: w, fh: h, tr: `rotateY(180deg) translateZ(${d / 2}px)`, bg: backColor || color, img: backImg, bgImg: backBgImg, html: backHtml, shade: 0.82 },
      { k: 'right', fw: d, fh: h, tr: `rotateY(90deg) translateZ(${w / 2}px)`, bg: rightColor || color, bgImg: rightBgImg, shade: 0.78 },
      { k: 'left', fw: d, fh: h, tr: `rotateY(-90deg) translateZ(${w / 2}px)`, bg: leftColor || color, bgImg: leftBgImg, shade: 0.92 },
      { k: 'top', fw: w, fh: d, tr: `rotateX(90deg) translateZ(${h / 2}px)`, bg: topColor || color, bgImg: topBgImg, shade: 1.15 },
      { k: 'bottom', fw: w, fh: d, tr: `rotateX(-90deg) translateZ(${h / 2}px)`, bg: bottomColor || color, bgImg: bottomBgImg, shade: 0.65 }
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
      if (borderColor) face.style.borderColor = borderColor;
      if (radius && (f.k === 'front' || f.k === 'back')) face.style.borderRadius = `${radius}px`;
      if (f.shade !== 1.0 && !f.img && !f.bgImg) {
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

  /* Crea una placa/capa plana en 3D (útil para círculos, discos, anillos, ventiladores, aletas) */
  function createPlane(parent, { x = 0, y = 0, z = 0, w, h, rx = 0, ry = 0, rz = 0, bg = '', html = '', cls = '', radius = 0, border = '' }) {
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
    if (html) el.innerHTML = html;
    parent.appendChild(el);
    return el;
  }

  /* Crea un cilindro 3D aproximado (condensador, pila CMOS, tornillo, poste) sobresaliendo en +Z */
  function createCylinderZ(parent, { x = 0, y = 0, zBase = 0, r = 8, h = 10, topBg = '#d1d5db', sideBg = '#64748b', topText = '' }) {
    const segs = 10;
    const segW = (2 * Math.PI * r) / segs + 0.8;
    const g = document.createElement('div');
    g.className = 'v3d-part';
    g.style.transform = `translate3d(${x}px, ${y}px, ${zBase + h / 2}px)`;

    for (let i = 0; i < segs; i++) {
      const ang = (360 / segs) * i;
      const shade = 0.72 + 0.35 * Math.cos(((ang - 35) * Math.PI) / 180);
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

    // Tapa superior
    createPlane(g, {
      x: 0, y: 0, z: h / 2, w: r * 2, h: r * 2,
      bg: topBg, radius: '50%', border: '1px solid rgba(255,255,255,0.35)',
      html: topText ? `<span style="font-size:${Math.max(6, r * 0.48)}px;font-weight:800;color:#1e293b;font-family:monospace">${topText}</span>` : ''
    });

    parent.appendChild(g);
    return g;
  }

  /* Crea un ventilador 3D con cavidad, anillo biselado y rotor de 9 aspas animadas */
  function createGpuFan(parent, { x, y, z, diameter = 116 }) {
    const bladesSvg = (() => {
      let blades = '';
      for (let i = 0; i < 9; i++) {
        blades += `<path d="M50,50 C58,28 74,16 84,26 C88,34 74,48 56,52 Z" fill="url(#bl)" stroke="#0f172a" stroke-width="1" transform="rotate(${i * 40} 50 50)"/>`;
      }
      return `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="bl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="55%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        ${blades}
        <circle cx="50" cy="50" r="15" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
        <circle cx="50" cy="50" r="7" fill="#334155"/>
      </svg>`;
    })();

    // Fondo oscuro del hueco del ventilador (delante de la cara frontal del shroud)
    createPlane(parent, {
      x, y, z: z - 1.8, w: diameter, h: diameter,
      bg: 'radial-gradient(circle, #0b1018 55%, #02050a 100%)', radius: '50%'
    });
    // Aspas rotatorias en relieve visible sobre la cavidad
    createPlane(parent, {
      x, y, z: z, w: diameter - 8, h: diameter - 8,
      html: bladesSvg, cls: 'v3d-fan-blades', radius: '50%'
    });
    // Aro exterior metálico en relieve
    createPlane(parent, {
      x, y, z: z + 2.2, w: diameter + 6, h: diameter + 6,
      bg: 'transparent', radius: '50%',
      border: '4px solid #64748b'
    });
  }

  /* ================= TEXTURAS SVG DE ALTA DEFINICIÓN ================= */

  function cpuBottomPadsSvg() {
    let pads = '';
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        if (r >= 5 && r <= 10 && c >= 5 && c <= 10) continue;
        const isPin1 = r === 15 && c === 0;
        pads += `<rect x="${12 + c * 12.2}" y="${12 + r * 12.2}" width="9" height="9" rx="1.2" fill="${isPin1 ? '#fef08a' : '#d9a938'}" stroke="#78530d" stroke-width="0.5"/>`;
      }
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <rect width="220" height="220" rx="6" fill="#114b42"/>
      <rect x="6" y="6" width="208" height="208" rx="4" fill="#0c3a32" stroke="#2d7a6c" stroke-width="1.5"/>
      ${pads}
      <rect x="68" y="68" width="84" height="84" rx="4" fill="#11463d" stroke="#2d7a6c" stroke-width="1.2"/>
      <polygon points="8,212 24,212 8,196" fill="#fde047"/>
    </svg>`);
  }

  function cpuIhsTopSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 176">
      <defs>
        <linearGradient id="ihs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e5e9ef"/>
          <stop offset="35%" stop-color="#c3cbd6"/>
          <stop offset="70%" stop-color="#a5aebc"/>
          <stop offset="100%" stop-color="#d5dce5"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="168" height="168" rx="14" fill="url(#ihs)" stroke="#8892a0" stroke-width="3"/>
      <rect x="14" y="14" width="148" height="148" rx="10" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
      <text x="88" y="64" fill="#334155" font-family="Arial,sans-serif" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1.5">HWSIM CORE</text>
      <text x="88" y="84" fill="#475569" font-family="monospace" font-size="10.5" font-weight="bold" text-anchor="middle">8-CORE · 4.6 GHz</text>
      <text x="88" y="102" fill="#64748b" font-family="monospace" font-size="8.5" text-anchor="middle">LGA DESKTOP · 64-BIT</text>
      <text x="88" y="120" fill="#64748b" font-family="monospace" font-size="8" text-anchor="middle">VT-x / AMD-V READY</text>
      <polygon points="18,158 32,158 18,144" fill="#ca8a04"/>
    </svg>`);
  }

  function ramGoldPinsSvg() {
    let pins = '';
    for (let i = 0; i < 62; i++) {
      if (i === 33 || i === 34) continue; // Muesca DDR5
      pins += `<rect x="${4 + i * 5.6}" y="2" width="3.5" height="22" fill="#eab308"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 26">
      <rect width="356" height="26" fill="#0f291e"/>
      ${pins}
      <rect x="187" y="0" width="13" height="26" fill="#070e1a"/>
    </svg>`);
  }

  function ramSpreaderFaceSvg(isBack) {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 84">
      <defs>
        <linearGradient id="al" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="18%" stop-color="#0284c7"/>
          <stop offset="76%" stop-color="#0369a1"/>
          <stop offset="100%" stop-color="#0c4a6e"/>
        </linearGradient>
      </defs>
      <rect width="356" height="84" rx="3" fill="url(#al)" stroke="#7dd3fc" stroke-width="1.5"/>
      <polygon points="0,24 68,24 88,44 268,44 288,24 356,24 356,30 291,30 271,50 85,50 65,30 0,30" fill="#0ea5e9" opacity="0.55"/>
      <line x1="16" y1="68" x2="340" y2="68" stroke="#7dd3fc" stroke-width="1.2" opacity="0.55"/>
      ${
        isBack
          ? `<rect x="78" y="14" width="200" height="54" rx="3" fill="#f8fafc" stroke="#0c4a6e"/>
             <text x="178" y="29" fill="#0f172a" font-family="Arial,sans-serif" font-size="9.5" font-weight="bold" text-anchor="middle">32GB (2x16GB) DDR5-6000 (PC5-48000)</text>
             <text x="178" y="43" fill="#0369a1" font-family="monospace" font-size="8.5" font-weight="bold" text-anchor="middle">CL30-36-36-76 · 1.35V XMP (1.1V JEDEC)</text>
             <text x="178" y="57" fill="#475569" font-family="monospace" font-size="7.5" text-anchor="middle">UDIMM Non-ECC · 288-PIN · S/N: HWSIM-D5</text>`
          : `<text x="178" y="37" fill="#ffffff" font-family="Arial,sans-serif" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="3">VENGEANCE DDR5</text>
             <text x="178" y="61" fill="#e0f2fe" font-family="monospace" font-size="8.5" font-weight="bold" text-anchor="middle" letter-spacing="1.5">6000 MT/s · CL30 · DUAL CHANNEL</text>`
      }
    </svg>`);
  }

  function m2BackLabelSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 96">
      <rect width="320" height="96" rx="3" fill="#131820"/>
      <path d="M22 16 H250 M22 26 H220 M22 76 H260 M280 14 V82" stroke="#243144" stroke-width="1.8" fill="none"/>
      <rect x="64" y="20" width="184" height="56" rx="3" fill="#0d1522" stroke="#475569"/>
      <text x="156" y="38" fill="#e2e8f0" font-family="Arial,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">NVMe M.2 2280 · PCIe 4.0 x4</text>
      <text x="156" y="53" fill="#7dd3fc" font-family="monospace" font-size="9" text-anchor="middle">1 TB · 7000 MB/s · 3.3V DC</text>
      <text x="156" y="67" fill="#64748b" font-family="monospace" font-size="8" text-anchor="middle">CE · FC · RoHS · M-KEY</text>
    </svg>`);
  }

  function gpuBackplateSvg() {
    let vents = '';
    for (let i = 0; i < 6; i++) {
      vents += `<polygon points="${232 + i * 16},20 ${242 + i * 16},20 ${222 + i * 16},134 ${212 + i * 16},134" fill="#05080d" stroke="#334155" stroke-width="0.9"/>`;
    }
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 156">
      <defs>
        <linearGradient id="gbp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2c3340"/>
          <stop offset="50%" stop-color="#1a1f28"/>
          <stop offset="100%" stop-color="#252b36"/>
        </linearGradient>
      </defs>
      <rect width="340" height="156" rx="4" fill="url(#gbp)" stroke="#475569" stroke-width="1.5"/>
      <rect x="74" y="34" width="68" height="68" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="1.5"/>
      <circle cx="84" cy="44" r="3.5" fill="#cbd5e1"/><circle cx="132" cy="44" r="3.5" fill="#cbd5e1"/>
      <circle cx="84" cy="92" r="3.5" fill="#cbd5e1"/><circle cx="132" cy="92" r="3.5" fill="#cbd5e1"/>
      <text x="108" y="68" fill="#94a3b8" font-family="monospace" font-size="8" text-anchor="middle">GPU DIE</text>
      <text x="108" y="80" fill="#64748b" font-family="monospace" font-size="7" text-anchor="middle">X-BRACKET</text>
      ${vents}
      <text x="20" y="138" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="11.5" font-weight="bold" letter-spacing="1.8">GEFORCE / RADEON · FLOW-THROUGH</text>
    </svg>`);
  }

  function gpuBracketSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 164">
      <rect width="46" height="164" fill="#9ca3af" stroke="#475569" stroke-width="2"/>
      <rect x="8" y="16" width="30" height="15" rx="2" fill="#0f172a" stroke="#e2e8f0"/>
      <text x="23" y="26.5" fill="#facc15" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">HDMI</text>
      <rect x="8" y="38" width="30" height="15" rx="2" fill="#0f172a" stroke="#e2e8f0"/>
      <text x="23" y="48.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 1</text>
      <rect x="8" y="60" width="30" height="15" rx="2" fill="#0f172a" stroke="#e2e8f0"/>
      <text x="23" y="70.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 2</text>
      <rect x="8" y="82" width="30" height="15" rx="2" fill="#0f172a" stroke="#e2e8f0"/>
      <text x="23" y="92.5" fill="#7dd3fc" font-family="monospace" font-size="7.5" font-weight="bold" text-anchor="middle">DP 3</text>
      <g fill="#1e293b">
        <rect x="8" y="108" width="30" height="7" rx="1.5"/>
        <rect x="8" y="120" width="30" height="7" rx="1.5"/>
        <rect x="8" y="132" width="30" height="7" rx="1.5"/>
        <rect x="8" y="144" width="30" height="7" rx="1.5"/>
      </g>
    </svg>`);
  }

  function ssdBackLabelSvg() {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 264 188">
      <rect width="264" height="188" rx="6" fill="#1c212a"/>
      <rect x="30" y="24" width="204" height="118" rx="4" fill="#e2e8f0"/>
      <rect x="30" y="24" width="204" height="26" rx="4" fill="#0f3963"/>
      <text x="132" y="41" fill="#ffffff" font-family="Arial,sans-serif" font-size="11.5" font-weight="bold" text-anchor="middle">SSD 2.5" · SATA III 6 Gbps</text>
      <text x="42" y="68" fill="#0f172a" font-family="monospace" font-size="10.5" font-weight="bold">Modelo: EVO / MX500 Series</text>
      <text x="42" y="86" fill="#334155" font-family="monospace" font-size="9.5">Lectura: 560 MB/s · Escritura: 530 MB/s</text>
      <text x="42" y="104" fill="#334155" font-family="monospace" font-size="9.5">Alimentación: +5V DC · Sin partes móviles</text>
      <text x="42" y="128" fill="#64748b" font-family="monospace" font-size="8.5">CE · FC · RoHS · 4× M3 Mounting Holes</text>
      <circle cx="20" cy="22" r="5" fill="#090d14" stroke="#94a3b8" stroke-width="1.5"/>
      <circle cx="244" cy="22" r="5" fill="#090d14" stroke="#94a3b8" stroke-width="1.5"/>
      <circle cx="20" cy="166" r="5" fill="#090d14" stroke="#94a3b8" stroke-width="1.5"/>
      <circle cx="244" cy="166" r="5" fill="#090d14" stroke="#94a3b8" stroke-width="1.5"/>
    </svg>`);
  }

  function moboBackSvg() {
    let traces = '';
    for (let i = 0; i < 18; i++) {
      traces += `<path d="M${18 + i * 15} 14 V${105 + (i % 4) * 30} L${30 + i * 14} ${155 + (i % 3) * 38} V306" stroke="#263345" stroke-width="1.3" fill="none"/>`;
    }
    let holes = [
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
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 132">
      <rect width="30" height="132" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
      <rect x="6" y="10" width="18" height="18" rx="2" fill="#0f172a"/>
      <rect x="6" y="34" width="18" height="14" rx="1" fill="#1d4ed8"/>
      <rect x="6" y="52" width="18" height="14" rx="1" fill="#1d4ed8"/>
      <rect x="6" y="72" width="18" height="20" rx="2" fill="#0f172a" stroke="#eab308"/>
      <circle cx="15" cy="104" r="4.5" fill="#22c55e" stroke="#0f172a"/>
      <circle cx="15" cy="118" r="4.5" fill="#ec4899" stroke="#0f172a"/>
    </svg>`);
  }

  /* ================= CONSTRUCTORES DE LOS 7 MODELOS 3D DETALLADOS ================= */

  /* 1. PROCESADOR (CPU) — Sustrato escalonado + IHS elevado con bisel + SMD 3D inferiores */
  function buildCpu3D(root) {
    // 1. Sustrato PCB verde-turquesa base (216 x 216 x 7)
    createBox(root, {
      x: 0, y: 0, z: 0, w: 216, h: 216, d: 7,
      frontColor: '#13574c',
      backBgImg: cpuBottomPadsSvg(),
      leftColor: '#0e4239', rightColor: '#0e4239', topColor: '#1a6b5e', bottomColor: '#0c362f',
      radius: 4
    });

    // Triángulo dorado Pin 1 en relieve en la esquina inferior izquierda de la cara superior
    createPlane(root, {
      x: -88, y: 88, z: 4.1, w: 18, h: 18,
      html: `<svg viewBox="0 0 20 20" width="18" height="18"><polygon points="2,18 18,18 2,2" fill="#facc15"/></svg>`
    });

    // Pequeños condensadores SMD en los bordes del sustrato superior
    for (let i = -3; i <= 3; i++) {
      createBox(root, { x: i * 14, y: -96, z: 5, w: 6, h: 4, d: 3, color: '#a16207' });
    }

    // 2. Pestañas laterales metálicas del IHS (base ancha del heatspreader, 184 x 184 x 5)
    createBox(root, {
      x: 0, y: 0, z: 6, w: 184, h: 184, d: 5,
      color: '#9ca3af',
      topColor: '#e2e8f0', bottomColor: '#64748b',
      radius: 10
    });

    // 3. Bloque principal elevado del IHS metálico niquelado (168 x 168 x 11)
    createBox(root, {
      x: 0, y: 0, z: 13.5, w: 168, h: 168, d: 11,
      frontBgImg: cpuIhsTopSvg(),
      color: '#b6c0ce',
      topColor: '#f1f5f9', leftColor: '#cbd5e1', rightColor: '#94a3b8', bottomColor: '#64748b',
      radius: 12
    });

    // 4. Condensadores SMD reales sobresaliendo en la cavidad central inferior (-Z)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        createBox(root, {
          x: -24 + c * 24, y: -14 + r * 28, z: -5.2,
          w: 12, h: 7, d: 3.5,
          color: '#92400e', leftColor: '#cbd5e1', rightColor: '#cbd5e1'
        });
      }
    }
  }

  /* 2. MEMORIA RAM DDR5 — PCB + Peine dorado recortado abajo + 2 placas disipador + barra superior */
  function buildRam3D(root) {
    // 1. PCB interior delgado (352 x 74 x 4)
    createBox(root, {
      x: 0, y: 6, z: 0, w: 352, h: 74, d: 4,
      color: '#112218'
    });

    // 2. Peine inferior de 288 contactos dorados sobresaliendo por abajo (en 2 mitades separadas por la MUESCA FÍSICA!)
    // Mitad izquierda de pines
    createBox(root, {
      x: -82, y: 49, z: 0, w: 182, h: 16, d: 3.5,
      frontBgImg: ramGoldPinsSvg(), backBgImg: ramGoldPinsSvg(),
      color: '#ca8a04', bottomColor: '#eab308'
    });
    // Mitad derecha de pines (dejando hueco físico real de 10px de la muesca descentrada!)
    createBox(root, {
      x: 96, y: 49, z: 0, w: 152, h: 16, d: 3.5,
      frontBgImg: ramGoldPinsSvg(), backBgImg: ramGoldPinsSvg(),
      color: '#ca8a04', bottomColor: '#eab308'
    });

    // 3. Lámina disipadora de aluminio azul FRONTAL (+Z) con relieve real
    createBox(root, {
      x: 0, y: -2, z: 6, w: 358, h: 84, d: 7,
      frontBgImg: ramSpreaderFaceSvg(false),
      color: '#0369a1', topColor: '#38bdf8'
    });

    // 4. Lámina disipadora de aluminio azul TRASERA (-Z) con etiqueta DDR5 completa
    createBox(root, {
      x: 0, y: -2, z: -6, w: 358, h: 84, d: 7,
      backBgImg: ramSpreaderFaceSvg(true),
      color: '#075985', topColor: '#38bdf8'
    });

    // 5. Barra superior metálica / difusor biselado (3 segmentos escalonados en azul)
    createBox(root, {
      x: 0, y: -47, z: 0, w: 342, h: 10, d: 16,
      color: '#0284c7', topColor: '#7dd3fc', frontColor: '#38bdf8', backColor: '#38bdf8'
    });
    createBox(root, {
      x: -130, y: -49, z: 0, w: 68, h: 8, d: 19,
      color: '#0c4a6e', topColor: '#38bdf8'
    });
    createBox(root, {
      x: 130, y: -49, z: 0, w: 68, h: 8, d: 19,
      color: '#0c4a6e', topColor: '#38bdf8'
    });
  }

  /* 3. SSD M.2 NVMe 2280 — PCB fino + M-Key físico en escalón + Controlador metálico + DRAM + 2 chips NAND 3D */
  function buildM23D(root) {
    // 1. PCB principal negro 2280 (316 x 96 x 4)
    createBox(root, {
      x: -10, y: 0, z: 0, w: 316, h: 96, d: 4,
      frontColor: '#171c24',
      backBgImg: m2BackLabelSvg(),
      leftColor: '#334155', topColor: '#263040', bottomColor: '#11161d'
    });

    // 2. Lengüetas doradas M-Key sobresaliendo a la derecha (con muesca física entre ambas!)
    createBox(root, {
      x: 158, y: -14, z: 0, w: 22, h: 60, d: 3.6,
      color: '#d4a017', frontColor: '#eab308', backColor: '#ca8a04'
    });
    createBox(root, {
      x: 158, y: 36, z: 0, w: 22, h: 18, d: 3.6,
      color: '#d4a017', frontColor: '#eab308', backColor: '#ca8a04'
    });

    // 3. Muesca metálica izquierda del tornillo
    createCylinderZ(root, { x: -164, y: 0, zBase: -2, r: 9, h: 4.5, topBg: '#94a3b8', sideBg: '#64748b' });

    // 4. Controlador NVMe metálico niquelado en relieve 3D (derecha)
    createBox(root, {
      x: 92, y: 0, z: 5, w: 48, h: 48, d: 6.5,
      color: '#94a3b8',
      frontColor: 'linear-gradient(135deg, #cbd5e1, #64748b)',
      frontHtml: `<div style="font-family:monospace;font-size:7px;font-weight:900;color:#0f172a;text-align:center;line-height:1.2">NVMe<br/>CTRL<br/>PCIe 4</div>`
    });

    // 5. Chip caché DRAM en relieve 3D (centro-derecha)
    createBox(root, {
      x: 34, y: 12, z: 4.5, w: 36, h: 48, d: 5.5,
      color: '#1e2430', frontColor: '#242b38',
      frontHtml: `<div style="font-family:monospace;font-size:6.5px;color:#94a3b8;text-align:center">DRAM<br/>1GB</div>`
    });

    // 6. Dos grandes paquetes de memoria NAND Flash 3D elevados (izquierda y centro-izquierda)
    [-112, -44].forEach((nx, i) => {
      createBox(root, {
        x: nx, y: 0, z: 5.2, w: 56, h: 72, d: 7,
        color: '#1b2029', frontColor: 'linear-gradient(145deg, #2b3240, #171b24)',
        frontHtml: `<div style="font-family:monospace;font-size:7.5px;color:#cbd5e1;text-align:center;line-height:1.3">3D NAND<br/>FLASH<br/>512GB #${i + 1}</div>`
      });
    });

    // 7. Mini condensadores SMD dorados/plateados en fila superior
    for (let i = 0; i < 6; i++) {
      createBox(root, { x: 18 + i * 10, y: -32, z: 3.5, w: 5, h: 8, d: 3, color: '#b45309' });
    }
  }

  /* 4. TARJETA GRÁFICA (GPU) — Radiador aletas + heatpipes cobre + Shroud + 2 Ventiladores 3D + Backplate + Bracket L + Bus PCIe x16 */
  function buildGpu3D(root) {
    // 1. Bloque radiador interno de aletas de aluminio (326 x 146 x 30)
    const finPattern = 'repeating-linear-gradient(90deg, #1b222c 0px, #1b222c 3px, #7a8799 3px, #7a8799 5px)';
    createBox(root, {
      x: 6, y: 0, z: 0, w: 326, h: 146, d: 28,
      color: '#334155',
      topColor: finPattern, bottomColor: finPattern, rightColor: finPattern
    });

    // 2. Heatpipes de cobre visibles sobresaliendo ligeramente en el canto derecho y superior
    [-26, 0, 26].forEach((hy) => {
      createBox(root, {
        x: 171, y: hy, z: 0, w: 8, h: 10, d: 10,
        color: '#b45309', topColor: '#f59e0b', rightColor: '#d97706', radius: 4
      });
    });

    // 3. Backplate metálico trasero (-Z) con ventilación flow-through
    createBox(root, {
      x: 6, y: 0, z: -18, w: 336, h: 156, d: 6,
      backBgImg: gpuBackplateSvg(),
      color: '#1c212b', topColor: '#475569'
    });

    // 4. Carcasa frontal (Shroud) biselada (+Z)
    createBox(root, {
      x: 6, y: 0, z: 17, w: 338, h: 158, d: 10,
      color: '#1b2029',
      frontColor: 'linear-gradient(135deg, #2b3240 0%, #151921 55%, #232936 100%)',
      topColor: '#374151', bottomColor: '#11161f',
      radius: 6
    });

    // Franja decorativa superior cepillada con texto
    createBox(root, {
      x: 6, y: -79, z: 12, w: 334, h: 8, d: 16,
      color: '#272f3d',
      topColor: '#1e2430',
      frontColor: '#38bdf8'
    });

    // 5. DOS VENTILADORES 3D REALES con aspas animadas en la cara frontal (shroud front = z 22)
    createGpuFan(root, { x: -64, y: 0, z: 25, diameter: 118 });
    createGpuFan(root, { x: 80, y: 0, z: 25, diameter: 118 });

    // 6. Conector de alimentación auxiliar PCIe 8 pines (6+2) en relieve en el canto superior
    createBox(root, {
      x: 104, y: -80, z: -2, w: 42, h: 14, d: 20,
      color: '#0b0f17', topColor: '#1e293b', borderColor: '#38bdf8',
      frontHtml: `<span style="font-family:monospace;font-size:7px;font-weight:900;color:#7dd3fc">PCIe 8p</span>`
    });

    // 7. Chapa metálica I/O Bracket izquierda (sobresaliendo en "L" con pestaña de tornillo!)
    createBox(root, {
      x: -165, y: 4, z: 0, w: 8, h: 168, d: 44,
      leftBgImg: gpuBracketSvg(),
      color: '#94a3b8', topColor: '#e2e8f0'
    });
    // Pestaña doblada superior del bracket donde va el tornillo del chasis
    createBox(root, {
      x: -178, y: -82, z: 0, w: 22, h: 6, d: 36,
      color: '#cbd5e1', topColor: '#f1f5f9'
    });

    // 8. Conector dorado PCI Express x16 sobresaliendo físicamente por la parte inferior!
    createBox(root, {
      x: -36, y: 86, z: -8, w: 174, h: 18, d: 4,
      color: '#ca8a04', frontColor: '#eab308', backColor: '#ca8a04', bottomColor: '#fde047'
    });
    // Pestaña de retención PCIe derecha
    createBox(root, {
      x: 64, y: 84, z: -8, w: 18, h: 14, d: 4,
      color: '#1e293b'
    });
  }

  /* 5. DISCO DURO / SSD SATA 2.5" — Carcasa metálica biselada + tornillos Torx + Conectores SATA en "L" en relieve 3D */
  function buildSsd3D(root) {
    // 1. Cuerpo principal de aluminio negro mate (264 x 186 x 22)
    createBox(root, {
      x: 0, y: 0, z: 0, w: 264, h: 186, d: 22,
      color: '#1e232c',
      backBgImg: ssdBackLabelSvg(),
      topColor: '#374151', leftColor: '#28303d', rightColor: '#28303d', bottomColor: '#13171e',
      radius: 6
    });

    // 2. Tapa superior biselada ligeramente elevada con textura metálica cepillada (+Z)
    createBox(root, {
      x: 0, y: 0, z: 12.5, w: 254, h: 176, d: 4,
      frontImg: 'assets/parts/ssd_sata.png',
      color: '#252b36', topColor: '#475569',
      radius: 5
    });

    // 3. Cuatro tornillos Torx metálicos en relieve en las esquinas superiores
    [[-116, -77], [116, -77], [-116, 77], [116, 77]].forEach(([sx, sy]) => {
      createCylinderZ(root, { x: sx, y: sy, zBase: 14, r: 4.5, h: 2, topBg: '#94a3b8', sideBg: '#475569' });
    });

    // 4. Orificios roscados laterales en los cantos izquierdo y derecho (para atornillar al chasis)
    [-54, 54].forEach((hy) => {
      createPlane(root, { x: -132.8, y: hy, z: 0, w: 9, h: 9, ry: -90, bg: '#090d14', radius: '50%', border: '2px solid #94a3b8' });
      createPlane(root, { x: 132.8, y: hy, z: 0, w: 9, h: 9, ry: 90, bg: '#090d14', radius: '50%', border: '2px solid #94a3b8' });
    });

    // 5. CONECTORES SATA EN FORMA DE "L" EN RELIEVE 3D REAL EN EL CANTO INFERIOR (+Y)!
    // Marco negro rebajado del zócalo SATA
    createBox(root, {
      x: -8, y: 95, z: -2, w: 196, h: 10, d: 14,
      color: '#090d14', bottomColor: '#05080d'
    });
    // Lengüeta SATA POWER (15 pines, izquierda) con patilla en L dorada
    createBox(root, {
      x: -48, y: 99, z: -2, w: 96, h: 10, d: 5,
      color: '#111827', bottomColor: '#eab308', frontColor: '#eab308'
    });
    createBox(root, {
      x: -3, y: 99, z: -4, w: 8, h: 10, d: 9,
      color: '#111827', bottomColor: '#facc15'
    });
    // Lengüeta SATA DATA (7 pines, derecha) con patilla en L dorada
    createBox(root, {
      x: 48, y: 99, z: -2, w: 54, h: 10, d: 5,
      color: '#111827', bottomColor: '#eab308', frontColor: '#eab308'
    });
    createBox(root, {
      x: 72, y: 99, z: -4, w: 8, h: 10, d: 9,
      color: '#111827', bottomColor: '#facc15'
    });
  }

  /* 6. PLACA BASE ATX — PCB + ~22 bloques 3D reales sobresaliendo (I/O, VRMs, Socket, 4×DDR5, PCIe, Chipset, Pila CMOS, ATX 24p, SATA, Backplate trasero!) */
  function buildMotherboard3D(root) {
    // 1. PCB ATX principal (280 x 314 x 5)
    createBox(root, {
      x: 0, y: 0, z: 0, w: 280, h: 314, d: 5,
      frontImg: 'assets/parts/motherboard.png',
      backBgImg: moboBackSvg(),
      color: '#181d25', topColor: '#2d3748', bottomColor: '#0f131a'
    });

    // 2. Bloque metálico alto de Puertos I/O traseros + Cubierta VRM izquierda (sobresale 30px en +Z!)
    createBox(root, {
      x: -108, y: -64, z: 17, w: 56, h: 132, d: 30,
      color: '#272f3d',
      frontColor: 'linear-gradient(135deg, #374151 0%, #1c222d 60%, #4b5563 100%)',
      leftBgImg: moboIoSideSvg(),
      topColor: '#64748b'
    });

    // 3. Disipador VRM superior estriado (sobresale 22px en +Z!)
    createBox(root, {
      x: -16, y: -130, z: 13, w: 104, h: 28, d: 22,
      color: '#1e2430',
      frontColor: 'repeating-linear-gradient(0deg, #1a202c 0px, #1a202c 4px, #374151 4px, #374151 6px)',
      topColor: '#475569'
    });

    // 4. Conector EPS 8 pines (arriba izquierda)
    createBox(root, { x: -72, y: -144, z: 10, w: 24, h: 14, d: 16, color: '#0b0f17', topColor: '#334155' });

    // 5. Socket CPU LGA metálico en relieve + palanca lateral
    createBox(root, {
      x: -6, y: -56, z: 7, w: 58, h: 66, d: 9,
      color: '#94a3b8',
      frontColor: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
      frontHtml: `<div style="width:36px;height:40px;background:#1e293b;border:2px solid #cbd5e1;border-radius:3px;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:7px;color:#cbd5e1">LGA</div>`
    });

    // 6. 4 Ranuras RAM DDR5 verticales sobresaliendo 13px en +Z (alternando negro/gris Dual Channel!)
    [68, 79, 90, 101].forEach((rx, idx) => {
      const isGray = idx === 1 || idx === 3;
      createBox(root, {
        x: rx, y: -48, z: 9, w: 6.5, h: 134, d: 13,
        color: isGray ? '#64748b' : '#111827',
        topColor: isGray ? '#94a3b8' : '#334155',
        frontColor: isGray ? '#475569' : '#090d14'
      });
    });

    // 7. Conector principal ATX 24 pines (borde medio derecho, 16px altura real!)
    createBox(root, {
      x: 127, y: -50, z: 10, w: 14, h: 64, d: 16,
      color: '#090d14', topColor: '#334155', rightColor: '#1e293b'
    });

    // 8. Conector interno USB 3.0 (bajo ATX 24p)
    createBox(root, {
      x: 127, y: 6, z: 9, w: 12, h: 32, d: 14,
      color: '#1d4ed8', topColor: '#60a5fa'
    });

    // 9. Ranura PCIe x16 reforzada en acero (brillante y elevada!)
    createBox(root, {
      x: -24, y: 36, z: 8, w: 112, h: 10, d: 12,
      color: '#cbd5e1', topColor: '#f1f5f9', frontColor: '#1e293b'
    });
    // Dos ranuras PCIe menores + ranura inferior
    createBox(root, { x: -64, y: 80, z: 7, w: 34, h: 9, d: 10, color: '#111827' });
    createBox(root, { x: -64, y: 100, z: 7, w: 34, h: 9, d: 10, color: '#111827' });
    createBox(root, { x: -24, y: 124, z: 7, w: 112, h: 10, d: 10, color: '#111827' });

    // 10. Disipador del Chipset (bloque de aluminio cepillado abajo-derecha)
    createBox(root, {
      x: 78, y: 86, z: 9, w: 56, h: 48, d: 13,
      color: '#1e2430',
      frontColor: 'linear-gradient(135deg, #374151, #141820)',
      topColor: '#475569'
    });

    // 11. Pila botón CMOS CR2032 cilíndrica plateada en 3D!
    createCylinderZ(root, {
      x: 24, y: 98, zBase: 2.5, r: 12, h: 5.5,
      topBg: 'radial-gradient(circle at 35% 35%, #f8fafc, #94a3b8)',
      sideBg: '#64748b', topText: '3V'
    });

    // 12. 3 bloques de puertos SATA acodados en el borde inferior derecho
    [68, 92, 116].forEach((sy) => {
      createBox(root, {
        x: 132, y: sy, z: 8, w: 16, h: 18, d: 12,
        color: '#0f172a', rightColor: '#334155', topColor: '#475569'
      });
    });

    // 13. Cabezal F_PANEL blanco (esquina inferior derecha)
    createBox(root, { x: 108, y: 145, z: 6, w: 30, h: 10, d: 8, color: '#e2e8f0', frontColor: '#f8fafc' });

    // 14. Condensadores sólidos metálicos junto al VRM
    [-98, -82, -66, -50, -34].forEach((cy) => {
      createCylinderZ(root, {
        x: -54, y: cy, zBase: 2.5, r: 5.5, h: 10,
        topBg: '#e2e8f0', sideBg: '#94a3b8'
      });
    });

    // 15. Backplate metálico trasero del socket CPU sobresaliendo en -Z!
    createBox(root, {
      x: -6, y: -56, z: -5.5, w: 66, h: 72, d: 6,
      color: '#64748b', backColor: '#475569',
      backHtml: `<div style="font-family:monospace;font-size:7px;color:#e2e8f0;text-align:center">SOCKET<br/>BACKPLATE</div>`
    });
  }

  /* 7. DISIPADOR / VENTILADOR CPU — Base de cobre + 4 heatpipes + Bloque aletas aluminio + Ventilador 120mm 9 aspas + Cable PWM 4p */
  function buildCooler3D(root) {
    const finSide = 'repeating-linear-gradient(90deg, #475569 0px, #475569 3px, #cbd5e1 3px, #cbd5e1 5px)';
    const finHoriz = 'repeating-linear-gradient(0deg, #475569 0px, #475569 3px, #cbd5e1 3px, #cbd5e1 5px)';

    // 1. Bloque principal del radiador de aletas de aluminio (194 x 186 x 46)
    createBox(root, {
      x: 0, y: 0, z: -4, w: 194, h: 186, d: 46,
      color: '#94a3b8',
      leftColor: finSide, rightColor: finSide, topColor: finHoriz, bottomColor: finHoriz,
      frontColor: '#64748b', backColor: '#475569'
    });

    // 2. Placa de anclaje trasera + 4 patas con tornillos de muelle (en -Z)
    createBox(root, {
      x: 0, y: 0, z: -31, w: 154, h: 154, d: 6,
      color: '#334155', backColor: '#475569'
    });
    [[-68, -68], [68, -68], [-68, 68], [68, 68]].forEach(([sx, sy]) => {
      createCylinderZ(root, { x: sx, y: sy, zBase: -42, r: 7, h: 14, topBg: '#cbd5e1', sideBg: '#64748b' });
    });

    // 3. Base pulida de COBRE de contacto térmico con la CPU (sobresaliendo en el centro inferior -Z!)
    createBox(root, {
      x: 0, y: 0, z: -38, w: 78, h: 78, d: 10,
      color: '#b45309',
      backColor: 'linear-gradient(135deg, #f59e0b 0%, #b45309 50%, #fbbf24 100%)',
      backHtml: `<div style="font-family:monospace;font-size:8px;font-weight:900;color:#451a03;text-align:center">BASE COBRE<br/>CONTACTO CPU</div>`,
      radius: 4
    });

    // 4. Cuatro heatpipes de cobre atravesando de la base hacia las aletas laterales
    [-24, -8, 8, 24].forEach((hy) => {
      createBox(root, {
        x: 0, y: hy, z: -30, w: 204, h: 7, d: 7,
        color: '#d97706', topColor: '#fbbf24', backColor: '#b45309', radius: 3
      });
    });

    // 5. Marco negro del ventilador PWM de 120 mm montado en el frente (+Z)
    createBox(root, {
      x: 0, y: 0, z: 27, w: 190, h: 190, d: 18,
      color: '#181c24',
      frontColor: 'linear-gradient(145deg, #272d38, #12161d)',
      topColor: '#334155', bottomColor: '#0f131a',
      radius: 10
    });

    // Clips metálicos laterales sujetando el ventilador al radiador
    createBox(root, { x: -97, y: 0, z: 12, w: 5, h: 120, d: 34, color: '#cbd5e1' });
    createBox(root, { x: 97, y: 0, z: 12, w: 5, h: 120, d: 34, color: '#cbd5e1' });

    // 6. Rotor de ventilador de 9 aspas giratorias en la cara frontal del marco (z = 27 + 9 = 36)
    createGpuFan(root, { x: 0, y: 0, z: 38.5, diameter: 164 });

    // 7. Cable trenzado lateral + conector PWM 4 pines saliendo por la derecha
    createBox(root, { x: 108, y: 38, z: 18, w: 24, h: 8, d: 8, color: '#111827' });
    createBox(root, {
      x: 124, y: 38, z: 18, w: 18, h: 18, d: 14,
      color: '#0f172a', borderColor: '#38bdf8',
      frontHtml: `<span style="font-family:monospace;font-size:6.5px;font-weight:900;color:#7dd3fc">4P</span>`
    });
  }

  /* ============================================================
     8. FUENTE DE ALIMENTACIÓN MODULAR ATX 3.1 (PSU)
     ============================================================ */
  function buildPsu3D(root) {
    const W = 216;
    const H = 104;
    const D = 176;

    const frontLabelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 104">
      <rect width="216" height="104" fill="#171d26"/>
      <rect x="10" y="10" width="196" height="84" rx="5" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
      <rect x="10" y="10" width="7" height="84" fill="#eab308"/>
      <text x="28" y="34" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="14" font-weight="900">HWSIM RM850e</text>
      <text x="28" y="50" fill="#facc15" font-family="Consolas, monospace" font-size="10" font-weight="800">850W · 80 PLUS GOLD · ATX 3.1</text>
      <text x="28" y="68" fill="#94a3b8" font-family="Consolas, monospace" font-size="8.5">+12V: 70.8A (850W) · +5V: 20A · +3.3V: 20A</text>
      <text x="28" y="82" fill="#38bdf8" font-family="Consolas, monospace" font-size="8">FULL MODULAR · PCIe 5.1 (12V-2x6) · OVP/OCP/SCP</text>
    </svg>`);

    const rearPanelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 104">
      <rect width="176" height="104" fill="#131922"/>
      <g fill="#070b12" stroke="#334155" stroke-width="1">
        <rect x="10" y="12" width="156" height="36" rx="4"/>
        <path d="M18 22 H158 M18 30 H158 M18 38 H158 M26 14 V46 M44 14 V46 M62 14 V46 M80 14 V46 M98 14 V46 M116 14 V46 M134 14 V46 M152 14 V46" stroke="#1e293b" stroke-width="1.5"/>
      </g>
      <rect x="20" y="56" width="52" height="34" rx="4" fill="#090d14" stroke="#64748b" stroke-width="1.6"/>
      <path d="M33 61 H59 L66 69 V85 H26 V69 Z" fill="#04070c" stroke="#94a3b8" stroke-width="1.3"/>
      <rect x="44" y="65" width="4" height="8" fill="#eab308"/>
      <rect x="33" y="72" width="4" height="8" fill="#eab308"/>
      <rect x="55" y="72" width="4" height="8" fill="#eab308"/>
      <rect x="86" y="58" width="24" height="30" rx="3" fill="#0f172a" stroke="#ef4444" stroke-width="1.8"/>
      <text x="98" y="70" text-anchor="middle" fill="#f8fafc" font-family="Consolas, monospace" font-size="9" font-weight="900">I</text>
      <text x="98" y="83" text-anchor="middle" fill="#f87171" font-family="Consolas, monospace" font-size="9" font-weight="900">0</text>
      <text x="142" y="76" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="8">230V AC</text>
    </svg>`);

    const modularPanelSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 104">
      <rect width="176" height="104" fill="#131922"/>
      <rect x="10" y="12" width="66" height="24" rx="3" fill="#070b12" stroke="#38bdf8" stroke-width="1.4"/>
      <text x="43" y="46" text-anchor="middle" fill="#7dd3fc" font-family="Consolas, monospace" font-size="7.5" font-weight="800">24-PIN ATX</text>
      <rect x="88" y="12" width="38" height="24" rx="3" fill="#070b12" stroke="#eab308" stroke-width="1.5"/>
      <text x="107" y="46" text-anchor="middle" fill="#fde047" font-family="Consolas, monospace" font-size="7.2" font-weight="800">12V-2x6</text>
      <rect x="134" y="12" width="32" height="24" rx="3" fill="#070b12" stroke="#60a5fa" stroke-width="1.4"/>
      <text x="150" y="46" text-anchor="middle" fill="#93c5fd" font-family="Consolas, monospace" font-size="7" font-weight="800">CPU/PCIe</text>
      <rect x="10" y="58" width="34" height="22" rx="3" fill="#070b12" stroke="#60a5fa" stroke-width="1.3"/>
      <rect x="52" y="58" width="34" height="22" rx="3" fill="#070b12" stroke="#60a5fa" stroke-width="1.3"/>
      <rect x="96" y="58" width="30" height="22" rx="3" fill="#070b12" stroke="#fb923c" stroke-width="1.3"/>
      <rect x="134" y="58" width="30" height="22" rx="3" fill="#070b12" stroke="#fb923c" stroke-width="1.3"/>
      <text x="48" y="92" text-anchor="middle" fill="#93c5fd" font-family="Consolas, monospace" font-size="7.2">CPU / PCIe 8-PIN</text>
      <text x="130" y="92" text-anchor="middle" fill="#fdba74" font-family="Consolas, monospace" font-size="7.2">SATA / PERIPH</text>
    </svg>`);

    const fanGrillSvg = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 176">
      <rect width="216" height="176" fill="#131922"/>
      <circle cx="108" cy="88" r="70" fill="#070b12" stroke="#475569" stroke-width="2.5"/>
      <circle cx="108" cy="88" r="54" fill="none" stroke="#334155" stroke-width="1.8"/>
      <circle cx="108" cy="88" r="36" fill="none" stroke="#334155" stroke-width="1.8"/>
      <circle cx="108" cy="88" r="18" fill="#1e293b" stroke="#64748b" stroke-width="1.8"/>
      <g stroke="#475569" stroke-width="2"><line x1="38" y1="88" x2="178" y2="88"/><line x1="108" y1="18" x2="108" y2="158"/></g>
      <circle cx="20" cy="20" r="4" fill="#64748b"/><circle cx="196" cy="20" r="4" fill="#64748b"/>
      <circle cx="20" cy="156" r="4" fill="#64748b"/><circle cx="196" cy="156" r="4" fill="#64748b"/>
    </svg>`);

    createBox(root, {
      x: 0, y: 0, z: 0, w: W, h: H, d: D,
      color: '#171d26',
      frontBgImg: frontLabelSvg,
      backBgImg: frontLabelSvg,
      leftBgImg: rearPanelSvg,
      rightBgImg: modularPanelSvg,
      topColor: '#1b222d',
      bottomBgImg: fanGrillSvg,
      borderColor: 'rgba(148,163,184,0.28)'
    });

    const fanWrap = document.createElement('div');
    fanWrap.className = 'v3d-part';
    fanWrap.style.transform = `translate3d(0px, ${H / 2 + 1}px, 0px) rotateX(-90deg)`;
    createGpuFan(fanWrap, { x: 0, y: 0, z: 0, diameter: 118 });
    root.appendChild(fanWrap);
  }

  /* ============================================================
     9. COMPARATIVA 3D DE CONECTORES DE POTENCIA (ATX / EPS / PCIe / 12V-2x6)
     ============================================================ */
  function buildConnectors3D(root) {
    createBox(root, {
      x: 0, y: 58, z: 0, w: 300, h: 12, d: 112,
      color: '#1e293b', topColor: '#0f172a',
      borderColor: 'rgba(56,189,248,0.35)'
    });

    const pinGridSvg = (cols, rows, accent, title) => {
      let cells = '';
      const cw = 84 / cols;
      const ch = 46 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 8 + c * cw + 1.5;
          const y = 8 + r * ch + 1.5;
          cells += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cw - 3).toFixed(1)}" height="${(ch - 3).toFixed(1)}" rx="1.5" fill="#060a12" stroke="#94a3b8" stroke-width="1"/>`;
          cells += `<rect x="${(x + (cw - 3) * 0.28).toFixed(1)}" y="${(y + (ch - 3) * 0.28).toFixed(1)}" width="${((cw - 3) * 0.44).toFixed(1)}" height="${((ch - 3) * 0.44).toFixed(1)}" fill="#eab308"/>`;
        }
      }
      return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 68">
        <rect width="100" height="68" fill="#111827"/>
        ${cells}
        <text x="50" y="64" text-anchor="middle" fill="${accent}" font-family="Consolas, monospace" font-size="8.5" font-weight="900">${title}</text>
      </svg>`);
    };

    // 1. ATX 24-pin
    createBox(root, {
      x: -102, y: -12, z: 0, w: 46, h: 124, d: 34,
      color: '#111827', frontBgImg: pinGridSvg(2, 6, '#38bdf8', 'ATX 24P'),
      borderColor: '#38bdf8'
    });
    createBox(root, { x: -75, y: -12, z: 0, w: 9, h: 34, d: 18, color: '#0284c7', borderColor: '#7dd3fc' });

    // 2. CPU EPS 4+4
    createBox(root, {
      x: -30, y: 12, z: 0, w: 62, h: 50, d: 36,
      color: '#111827', frontBgImg: pinGridSvg(4, 2, '#facc15', 'CPU EPS 4+4'),
      borderColor: '#f59e0b'
    });
    createBox(root, { x: -30, y: -17, z: 0, w: 22, h: 10, d: 24, color: '#d97706', borderColor: '#fde047' });

    // 3. GPU PCIe 6+2
    createBox(root, {
      x: 46, y: 12, z: 0, w: 62, h: 50, d: 36,
      color: '#111827', frontBgImg: pinGridSvg(4, 2, '#60a5fa', 'GPU PCIe 6+2'),
      borderColor: '#38bdf8'
    });
    createBox(root, { x: 39, y: -17, z: 0, w: 22, h: 10, d: 24, color: '#0ea5e9', borderColor: '#bae6fd' });

    // 4. 12V-2x6 (16-pin moderno 600W)
    createBox(root, {
      x: 114, y: 18, z: 0, w: 50, h: 38, d: 34,
      color: '#111827', frontBgImg: pinGridSvg(6, 2, '#4ade80', '12V-2x6'),
      borderColor: '#22c55e'
    });
    createBox(root, { x: 114, y: -4, z: 0, w: 18, h: 8, d: 20, color: '#16a34a', borderColor: '#86efac' });
    createBox(root, { x: 114, y: 40, z: 4, w: 26, h: 8, d: 18, color: '#0f172a', borderColor: '#4ade80' });

    createPlane(root, {
      x: 0, y: 58, z: 57, w: 294, h: 12,
      bg: '#0f172a',
      html: `<div style="display:flex;justify-content:space-around;width:100%;font-family:Consolas,monospace;font-size:8.5px;font-weight:800;color:#e2e8f0">
        <span style="color:#7dd3fc">ATX 24-PIN</span>
        <span style="color:#fde047">EPS 4+4 (CPU)</span>
        <span style="color:#93c5fd">PCIe 6+2 (GPU)</span>
        <span style="color:#86efac">12V-2x6 (600W)</span>
      </div>`
    });
  }

  /* ================= CATÁLOGO DE MODELOS 3D (9 COMPONENTES) ================= */
  const MODELS = {
    mobo: {
      id: 'mobo',
      title: 'Placa Base ATX — Maqueta 3D Interactiva',
      subtitle: 'Gira en cualquier ángulo para ver los disipadores VRM, el bloque I/O, las 4 ranuras DDR5, la pila CMOS, los puertos SATA y el backplate trasero.',
      defaultRot: { x: -24, y: -28 },
      edgeRot: { x: -16, y: 74 },
      sideLabels: {
        front: 'Cara superior: Disipadores VRM, Socket LGA, 4× DDR5, PCIe x16 reforzada, Chipset y pila CMOS',
        back: 'Cara trasera PCB: Backplate metálico del socket CPU y puntos de soldadura (usar separadores)',
        edge: 'Cantos: Bloque de puertos traseros I/O (izq.) y conectores SATA acodados a 90° (der.)'
      },
      build: buildMotherboard3D
    },
    cpu: {
      id: 'cpu',
      title: 'Procesador (CPU) — Maqueta 3D Interactiva',
      subtitle: 'Observa el IHS metálico escalonado sobre el sustrato verde y gira 180° para inspeccionar los contactos dorados LGA y condensadores SMD inferiores.',
      defaultRot: { x: -26, y: 30 },
      edgeRot: { x: -72, y: 18 },
      sideLabels: {
        front: 'Cara superior: IHS metálico niquelado en relieve, sustrato multicapa y triángulo Pin 1',
        back: 'Cara inferior: Matriz de contactos dorados LGA y condensadores SMD centrales (¡no tocar!)',
        edge: 'Perfil lateral: Doble escalón del IHS metálico sobre el sustrato verde PCB'
      },
      build: buildCpu3D
    },
    ram: {
      id: 'ram',
      title: 'Memoria RAM DDR5 — Maqueta 3D Interactiva',
      subtitle: 'Gira la memoria para inspeccionar el disipador biselado de doble cara, el difusor superior y el peine de 288 contactos dorados con la muesca física DDR5.',
      defaultRot: { x: -22, y: -26 },
      edgeRot: { x: 64, y: -12 },
      sideLabels: {
        front: 'Cara frontal: Disipador de aluminio azul anodizado con relieve y barra superior',
        back: 'Cara trasera: Etiqueta técnica DDR5-6000 (PC5-48000 · CL30 · 1,35 V XMP / 1,1 V JEDEC)',
        edge: 'Canto inferior: 288 contactos dorados sobresaliendo con muesca física descentrada DDR5'
      },
      build: buildRam3D
    },
    cooler: {
      id: 'cooler',
      title: 'Disipador / Ventilador CPU — Maqueta 3D Interactiva',
      subtitle: 'Gira el disipador para observar el ventilador PWM de 9 aspas, las aletas de aluminio, los 4 heatpipes de cobre, la base de contacto inferior y el conector PWM 4 pines.',
      defaultRot: { x: -24, y: 28 },
      edgeRot: { x: -18, y: 76 },
      sideLabels: {
        front: 'Cara superior: Ventilador PWM 120 mm de 9 aspas con marco antivibración y clips metálicos',
        back: 'Cara inferior: Base pulida de cobre de contacto con la CPU (aquí apoya la pasta térmica) y 4 anclajes',
        edge: 'Cantos: Bloque de aletas de aluminio, 4 heatpipes de cobre y cable PWM 4 pines hacia CPU_FAN'
      },
      build: buildCooler3D
    },
    gpu: {
      id: 'gpu',
      title: 'Tarjeta Gráfica (GPU) — Maqueta 3D Interactiva',
      subtitle: 'Explora los dos ventiladores con aspas giratorias, las aletas del radiador y heatpipes de cobre, el conector PCIe 8p, el backplate trasero y las salidas HDMI/DP.',
      defaultRot: { x: -20, y: 28 },
      edgeRot: { x: -16, y: 78 },
      sideLabels: {
        front: 'Cara frontal: Carcasa shroud con 2 ventiladores 3D activos y bus PCIe x16 inferior',
        back: 'Cara trasera: Backplate metálico rígido con X-bracket del núcleo GPU y ventilación flow-through',
        edge: 'Cantos: Bracket metálico en L con HDMI/DisplayPort, radiador con heatpipes y conector PCIe 8p'
      },
      build: buildGpu3D
    },
    m2: {
      id: 'm2',
      title: 'SSD M.2 NVMe 2280 — Maqueta 3D Interactiva',
      subtitle: 'Inspecciona los chips 3D NAND Flash, la caché DRAM y el controlador NVMe metálico en relieve, el conector M-Key físico y la cara trasera del PCB.',
      defaultRot: { x: -28, y: 24 },
      edgeRot: { x: -64, y: -22 },
      sideLabels: {
        front: 'Cara superior: 2× 3D NAND Flash, caché DRAM, controlador NVMe metálico y conector M-Key',
        back: 'Cara inferior: PCB negro con trazas de cobre y especificaciones PCIe 4.0 x4 (22 × 80 mm)',
        edge: 'Perfil: Espesor ultradelgado con chips en relieve y doble lengüeta dorada M-Key'
      },
      build: buildM23D
    },
    ssd: {
      id: 'ssd',
      title: 'Disco Duro / SSD SATA 2.5" — Maqueta 3D Interactiva',
      subtitle: 'Gira la unidad para ver la carcasa biselada con tornillos Torx, la etiqueta trasera, las roscas laterales y los conectores SATA en forma de "L" en relieve.',
      defaultRot: { x: -24, y: -28 },
      edgeRot: { x: 68, y: 8 },
      sideLabels: {
        front: 'Cara superior: Carcasa de aluminio negro mate con tapa biselada y 4 tornillos Torx',
        back: 'Cara inferior: Etiqueta técnica SATA III 6 Gbps y 4 orificios roscados M3',
        edge: 'Canto inferior: Conectores SATA Alimentación (15p) y Datos (7p) con guía física en forma de "L"'
      },
      build: buildSsd3D
    },
    psu: {
      id: 'psu',
      title: 'Fuente de Alimentación Modular ATX 3.1 — Maqueta 3D Interactiva',
      subtitle: 'Gira la fuente 360° para inspeccionar el ventilador inferior, la rejilla trasera con toma IEC C14 + interruptor 0/I y el panel de conectores modulares.',
      defaultRot: { x: -22, y: 34 },
      edgeRot: { x: -10, y: -88 },
      sideLabels: {
        front: 'Lateral visible: Etiqueta técnica 850W · 80 Plus Gold · ATX 3.1 y distribución de raíles +12V/+5V/+3,3V',
        back: 'Lateral interior: Chasis metálico negro mate y especificación de protecciones eléctricas',
        edge: 'Paneles laterales: Izquierda (toma IEC C14 + interruptor 0/I + rejilla) · Derecha (puertos modulares 24P, CPU/PCIe, 12V-2x6 y SATA)'
      },
      build: buildPsu3D
    },
    connectors: {
      id: 'connectors',
      title: 'Conectores de Potencia (ATX 24p · EPS 4+4 · PCIe 6+2 · 12V-2x6) — 3D',
      subtitle: 'Compara en 3D la forma, tamaño y posición de los clips de los conectores eléctricos principales para no confundir nunca CPU EPS con GPU PCIe.',
      defaultRot: { x: -18, y: 22 },
      edgeRot: { x: -58, y: 0 },
      sideLabels: {
        front: 'Cara frontal de acople: cavidades con contactos dorados (ATX 24p, EPS 4+4, PCIe 6+2 y 12V-2x6)',
        back: 'Cara trasera: salida de mazos de cables y cuerpos plásticos moldeados',
        edge: 'Vista superior/lateral: observa la posición de los clips de seguridad (lateral en ATX, centrado en EPS, desplazado sobre 6p en PCIe)'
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

  /**
   * Aplica la transformación CSS 3D actual (`scale`, `rotateX`, `rotateY`) al contenedor
   * `#viewer3d-object`, actualiza la insignia de ángulos y deduce qué cara está viendo
   * el usuario (`front`, `back` o `edge`) para mostrar la nota didáctica contextual.
   */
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

  /** Bucle `requestAnimationFrame` para el giro continuo en el eje Y. */
  function tickAutoSpin() {
    if (!autoSpin) return;
    rotY = (rotY + 0.65) % 360;
    updateTransform();
    rafId = requestAnimationFrame(tickAutoSpin);
  }

  /** Detiene la rotación automática y libera el `requestAnimationFrame` activo. */
  function stopAutoSpin() {
    autoSpin = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const btn = document.getElementById('v3d-btn-spin');
    if (btn) btn.classList.remove('active');
  }

  /**
   * Registra los listeners del visor una única vez (protegido con `arena.dataset.bound`):
   * arrastre orbital Pointer Events (ratón/táctil), rueda de zoom y botones de vistas predefinidas.
   */
  function bindOnce() {
    const arena = document.getElementById('viewer3d-arena');
    if (!arena || arena.dataset.bound) return;
    arena.dataset.bound = '1';

    arena.addEventListener('pointerdown', (e) => {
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
      rotY += dx * 0.65;
      rotX = Math.max(-88, Math.min(88, rotX - dy * 0.55));
      updateTransform();
    });

    const endDrag = () => { dragging = false; };
    arena.addEventListener('pointerup', endDrag);
    arena.addEventListener('pointercancel', endDrag);

    arena.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale = Math.max(0.65, Math.min(1.65, scale + (e.deltaY < 0 ? 0.1 : -0.1)));
      updateTransform();
    }, { passive: false });

    document.getElementById('v3d-preset-front').addEventListener('click', () => {
      stopAutoSpin(); rotX = -8; rotY = 0; scale = 1; updateTransform();
    });
    document.getElementById('v3d-preset-back').addEventListener('click', () => {
      stopAutoSpin(); rotX = -8; rotY = 180; scale = 1; updateTransform();
    });
    document.getElementById('v3d-preset-edge').addEventListener('click', () => {
      stopAutoSpin();
      rotX = currentModel.edgeRot.x;
      rotY = currentModel.edgeRot.y;
      scale = 1.12;
      updateTransform();
    });
    document.getElementById('v3d-preset-iso').addEventListener('click', () => {
      stopAutoSpin();
      rotX = currentModel.defaultRot.x;
      rotY = currentModel.defaultRot.y;
      scale = 1;
      updateTransform();
    });
    document.getElementById('v3d-btn-spin').addEventListener('click', (e) => {
      if (autoSpin) {
        stopAutoSpin();
      } else {
        autoSpin = true;
        e.currentTarget.classList.add('active');
        tickAutoSpin();
      }
    });
    document.getElementById('v3d-zoom-in').addEventListener('click', () => {
      scale = Math.min(1.65, scale + 0.15); updateTransform();
    });
    document.getElementById('v3d-zoom-out').addEventListener('click', () => {
      scale = Math.max(0.65, scale - 0.15); updateTransform();
    });
  }

  /** API pública del Visor 3D consumida por `app.js` (Modo Aprender) y `explore.js` (Modo Explorar). */
  PCSim.Viewer3D = {
    MODELS,

    hasModel(modelId) {
      return !!MODELS[modelId];
    },

    open(modelId, extraMeta) {
      const model = MODELS[modelId];
      if (!model) return;
      bindOnce();
      stopAutoSpin();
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
      document.getElementById('viewer3d-modal').classList.remove('active');
    }
  };
})(window);
