/**
 * ============================================================================
 * js/stage.js — Motor visual del escenario 16:9, capas y trazado SVG
 * ============================================================================
 * Administra todas las capas visuales del visor central (`#stage-viewport`):
 *  - `#stage-bg-img`: fotografía base calibrada a 16:9 (`PCSim.VIEWS`).
 *  - `#installed-layer`: piezas PNG/DOM ya instaladas, tornillos y animaciones
 *    de montaje (CPU con load plate/palanca, destornillador animado, cristal).
 *  - `#svg-layer` (`viewBox="0 0 1280 720"`): trazado vectorial de cables de
 *    origen a destino con etiquetas desplazadas e interruptor visual de la PSU.
 *  - `#hotspot-layer`: zonas destino interactivas (drag & drop + clic a clic),
 *    ranuras RAM, trampa HDMI de placa y botones directos de encendido.
 *  - Delegación automática a `PCSim.Explore.render()` y `PCSim.UEFI.render()`
 *    cuando el modo o la vista activa así lo requieren.
 *
 * Sistema de coordenadas:
 *  - Elementos HTML (`installed-layer`, `hotspot-layer`): porcentajes `0..100%`.
 *  - Elementos SVG (`svg-layer`): píxeles lógicos `0..1280` (X) × `0..720` (Y).
 *
 * API pública (`window.PCSim.Stage`): `render(state, callbacks)` y métodos por vista.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Crea un elemento en el namespace SVG con los atributos proporcionados. */
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }

  /**
   * Posiciona una imagen de componente instalado en `#installed-layer` usando
   * coordenadas porcentuales `{ x, y, w, h }` sobre el canvas 16:9.
   */
  function addImgPart(container, src, box, extraClass = '', extraStyle = '') {
    const div = document.createElement('div');
    div.className = `installed-part ${extraClass}`.trim();
    div.style.left = `${box.x}%`;
    div.style.top = `${box.y}%`;
    div.style.width = `${box.w}%`;
    div.style.height = `${box.h}%`;
    if (extraStyle) div.style.cssText += ';' + extraStyle;
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.draggable = false;
    div.appendChild(img);
    container.appendChild(div);
    return div;
  }

  /** SVG inline del destornillador usado en la animación de atornillado. */
  const SCREWDRIVER_SVG = `<svg viewBox="0 0 32 88" width="100%" height="100%">
    <rect x="13" y="42" width="6" height="36" rx="1.5" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/>
    <polygon points="13,78 19,78 17.5,86 14.5,86" fill="#475569"/>
    <rect x="7" y="4" width="18" height="38" rx="6" fill="#0284c7" stroke="#0c4a6e" stroke-width="1.5"/>
    <rect x="10" y="10" width="4" height="26" rx="2" fill="#7dd3fc" opacity="0.6"/>
    <rect x="18" y="10" width="4" height="26" rx="2" fill="#0369a1" opacity="0.7"/>
  </svg>`;

  /**
   * Dibuja un tornillo en `(x%, y%)`. Cuando `animate === true` (recién instalado),
   * añade retardo escalonado por índice, destello de apriete y destornillador animado
   * en los primeros 4 tornillos para mantener legibilidad visual.
   */
  function addScrew(container, x, y, idx = 0, animate = false) {
    const delayMs = animate ? idx * 130 : 0;
    const s = document.createElement('div');
    s.className = `screw-head${animate ? ' animating' : ''}`;
    s.style.left = `${x}%`;
    s.style.top = `${y}%`;
    if (animate) s.style.animationDelay = `${delayMs}ms`;
    container.appendChild(s);

    if (animate) {
      const pulse = document.createElement('div');
      pulse.className = 'screw-pulse';
      pulse.style.left = `${x}%`;
      pulse.style.top = `${y}%`;
      pulse.style.animationDelay = `${delayMs + 360}ms`;
      container.appendChild(pulse);

      // Destornillador animado sobre los primeros 4 tornillos para no recargar
      if (idx < 4) {
        const drv = document.createElement('div');
        drv.className = 'screwdriver-fx';
        drv.style.left = `${x}%`;
        drv.style.top = `${y}%`;
        drv.style.animationDelay = `${delayMs}ms`;
        drv.innerHTML = SCREWDRIVER_SVG;
        container.appendChild(drv);
      }
    }
  }

  /** Inserta una lista de coordenadas `[x%, y%]` como tornillos en lote. */
  function addScrewBatch(container, coords, animate) {
    coords.forEach(([sx, sy], i) => addScrew(container, sx, sy, i, animate));
  }

  /**
   * Dibuja un cable Bézier en el lienzo SVG (1280×720) mediante 4 trazos superpuestos
   * (sombra, borde de alto contraste, cuerpo principal y patrón mallado), nodos de
   * origen/destino y etiqueta desplazada con línea guía discontinua para no tapar conectores.
   */
  function drawCable(svg, opts) {
    const {
      d,
      color = '#1e293b',
      accent = '#38bdf8',
      width = 7,
      startPt,
      endPt,
      labelPos,
      labelAnchor,
      labelText,
      animate = false
    } = opts;

    const animCls = animate ? 'cable-animated-path' : '';

    // Sombra profunda
    svg.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: 'rgba(0,0,0,0.6)',
      'stroke-width': width + 5,
      'stroke-linecap': 'round',
      transform: 'translate(2, 3)',
      class: animCls
    }));
    // Contorno de contraste claro para que destaque sobre la torre negra
    svg.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: accent,
      'stroke-width': width + 2.2,
      'stroke-linecap': 'round',
      opacity: 0.9,
      class: animCls
    }));
    // Cuerpo principal del cable
    svg.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: color,
      'stroke-width': Math.max(2.5, width - 1.5),
      'stroke-linecap': 'round',
      class: animCls
    }));
    // Textura mallada sutil
    svg.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: 'rgba(255,255,255,0.28)',
      'stroke-width': Math.max(1.4, width * 0.22),
      'stroke-dasharray': '5 5',
      'stroke-linecap': 'round',
      class: animCls
    }));

    // Nodo visual en el ORIGEN del cable (de dónde sale)
    if (startPt) {
      svg.appendChild(svgEl('circle', {
        cx: startPt.x, cy: startPt.y, r: 5.5,
        fill: '#0f172a', stroke: accent, 'stroke-width': 2.2
      }));
      svg.appendChild(svgEl('circle', {
        cx: startPt.x, cy: startPt.y, r: 2,
        fill: accent
      }));
    }

    // Nodo visual en el DESTINO del cable (adónde llega)
    if (endPt) {
      svg.appendChild(svgEl('circle', {
        cx: endPt.x, cy: endPt.y, r: 5.5,
        fill: '#0f172a', stroke: '#4ade80', 'stroke-width': 2.2
      }));
    }

    // Etiqueta limpia desplazada con línea guía fina (sin tapar conectores)
    if (labelPos && labelText) {
      if (labelAnchor) {
        svg.appendChild(svgEl('line', {
          x1: labelAnchor.x, y1: labelAnchor.y,
          x2: labelPos.x, y2: labelPos.y,
          stroke: accent, 'stroke-width': 1.3, 'stroke-dasharray': '3 3', opacity: 0.85
        }));
      }
      const g = svgEl('g');
      const rectW = labelText.length * 6.3 + 16;
      g.appendChild(svgEl('rect', {
        x: labelPos.x - rectW / 2,
        y: labelPos.y - 10,
        width: rectW,
        height: 19,
        rx: 5,
        fill: 'rgba(10, 22, 40, 0.92)',
        stroke: accent,
        'stroke-width': 1.3
      }));
      const txt = svgEl('text', {
        x: labelPos.x,
        y: labelPos.y + 3,
        fill: '#f8fafc',
        'font-size': 10,
        'font-weight': '700',
        'font-family': 'Segoe UI, sans-serif',
        'text-anchor': 'middle'
      });
      txt.textContent = labelText;
      g.appendChild(txt);
      svg.appendChild(g);
    }
  }

  /**
   * Dibuja el cabezal plástico/metálico de un conector enchufado en SVG con
   * sombra de contacto, bisel superior y detalle de clip/muesca.
   */
  function drawPlugHead(svg, x, y, w, h, fill = '#0f172a', stroke = '#94a3b8') {
    const g = svgEl('g');
    // Sombra de apoyo sobre placa o panel
    g.appendChild(svgEl('rect', {
      x: x - w / 2 + 1.5,
      y: y - h / 2 + 2,
      width: w,
      height: h,
      rx: 3.2,
      fill: 'rgba(0,0,0,0.55)'
    }));
    // Cuerpo principal del cabezal
    g.appendChild(svgEl('rect', {
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      rx: 3,
      fill,
      stroke,
      'stroke-width': 1.5
    }));
    // Brillo biselado superior / izquierdo
    g.appendChild(svgEl('rect', {
      x: x - w / 2 + 2,
      y: y - h / 2 + 1.8,
      width: Math.max(2, w - 4),
      height: Math.max(1.5, Math.min(3, h * 0.24)),
      rx: 1,
      fill: 'rgba(255,255,255,0.22)'
    }));
    // Relieve central / pestaña de retención
    const isTall = h > w * 1.25;
    if (isTall) {
      g.appendChild(svgEl('rect', {
        x: x + w / 2 - 2.6,
        y: y - h * 0.22,
        width: 3.4,
        height: h * 0.44,
        rx: 1,
        fill: stroke
      }));
    } else {
      g.appendChild(svgEl('rect', {
        x: x - w * 0.22,
        y: y - h / 2 - 1.2,
        width: w * 0.44,
        height: 2.8,
        rx: 1,
        fill: stroke
      }));
    }
    svg.appendChild(g);
  }

  /** Controlador de renderizado del escenario principal. */
  PCSim.Stage = {
    /**
     * Punto de entrada principal de renderizado del escenario.
     * Enruta a Modo Explorar, Fase 8 UEFI o a una de las 3 vistas hardware 16:9
     * (`motherboard_top`, `case_interior`, `case_rear`) + capa de hotspots.
     */
    render(state, callbacks) {
      const viewId = state.currentView;
      const viewCfg = PCSim.VIEWS[viewId];

      const bgImg = document.getElementById('stage-bg-img');
      const viewLabel = document.getElementById('stage-view-name');
      const installedLayer = document.getElementById('installed-layer');
      const svgLayer = document.getElementById('svg-layer');
      const hotspotLayer = document.getElementById('hotspot-layer');
      const uefiLayer = document.getElementById('uefi-layer');
      const osLayer = document.getElementById('os-layer');
      const exploreLayer = document.getElementById('explore-layer');
      const tsLayer = document.getElementById('troubleshoot-layer');
      const psuLayer = document.getElementById('psucalc-layer');

      const hideLayer = (el) => {
        if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
      };

      if (state.mode === 'explore') {
        bgImg.style.visibility = 'hidden';
        hideLayer(uefiLayer); hideLayer(osLayer); hideLayer(tsLayer); hideLayer(psuLayer);
        installedLayer.innerHTML = '';
        svgLayer.innerHTML = '';
        hotspotLayer.innerHTML = '';
        viewLabel.textContent = 'Modo Explorar — Banco de Hardware';
        PCSim.Explore.render(state, callbacks);
        return;
      }

      if (state.mode === 'troubleshoot') {
        bgImg.style.visibility = 'hidden';
        hideLayer(uefiLayer); hideLayer(osLayer); hideLayer(exploreLayer); hideLayer(psuLayer);
        installedLayer.innerHTML = '';
        svgLayer.innerHTML = '';
        hotspotLayer.innerHTML = '';
        viewLabel.textContent = 'Taller de Averías — Diagnóstico POST y Reparación';
        if (PCSim.Troubleshoot) PCSim.Troubleshoot.render(state, callbacks);
        return;
      }

      if (state.mode === 'psucalc') {
        bgImg.style.visibility = 'hidden';
        hideLayer(uefiLayer); hideLayer(osLayer); hideLayer(exploreLayer); hideLayer(tsLayer);
        installedLayer.innerHTML = '';
        svgLayer.innerHTML = '';
        hotspotLayer.innerHTML = '';
        viewLabel.textContent = 'Calculadora de Potencia PSU, 80 Plus y SAI (UPS)';
        if (PCSim.PsuCalc) PCSim.PsuCalc.render(state, callbacks);
        return;
      }

      hideLayer(exploreLayer);
      hideLayer(tsLayer);
      hideLayer(psuLayer);

      if (viewId === 'uefi_setup') {
        bgImg.style.visibility = 'hidden';
        if (osLayer) { osLayer.classList.add('hidden'); osLayer.innerHTML = ''; }
        viewLabel.textContent = viewCfg.title;
        installedLayer.innerHTML = '';
        svgLayer.innerHTML = '';
        hotspotLayer.innerHTML = '';
        PCSim.UEFI.render(state, callbacks);
        return;
      }

      if (viewId === 'os_install') {
        bgImg.style.visibility = 'hidden';
        if (uefiLayer) { uefiLayer.classList.add('hidden'); uefiLayer.innerHTML = ''; }
        viewLabel.textContent = viewCfg.title;
        installedLayer.innerHTML = '';
        svgLayer.innerHTML = '';
        hotspotLayer.innerHTML = '';
        PCSim.OSInstaller.render(state, callbacks);
        return;
      }

      bgImg.style.visibility = 'visible';
      if (uefiLayer) {
        uefiLayer.classList.add('hidden');
        uefiLayer.innerHTML = '';
      }
      if (osLayer) {
        osLayer.classList.add('hidden');
        osLayer.innerHTML = '';
      }

      if (viewCfg.bg && !bgImg.src.endsWith(viewCfg.bg)) {
        bgImg.src = viewCfg.bg;
      }
      viewLabel.textContent = viewCfg.title;

      installedLayer.innerHTML = '';
      svgLayer.innerHTML = '';
      hotspotLayer.innerHTML = '';

      const done = state.completedSteps;

      if (viewId === 'motherboard_top') {
        this.renderMotherboardView(state, installedLayer, svgLayer);
      } else if (viewId === 'case_interior') {
        this.renderCaseInteriorView(state, installedLayer, svgLayer);
      } else if (viewId === 'case_rear') {
        this.renderCaseRearView(state, installedLayer, svgLayer, hotspotLayer, callbacks);
      }

      this.renderHotspots(state, hotspotLayer, callbacks);
    },

    /** Renderiza la vista cenital de la placa base en mesa antiestática (Fase 2). */
    renderMotherboardView(state, installedLayer, svgLayer) {
      const done = state.completedSteps;
      const justDone = state.justInstalledStepId;

      // CPU instalada con animación en 3 tiempos (descenso CPU -> cierre tapa metálica -> cierre palanca)
      if (done.has('cpu_chip')) {
        const animCpu = justDone === 'cpu_chip';
        addImgPart(
          installedLayer,
          'assets/parts/cpu.png',
          { x: 46.8, y: 28.4, w: 7.8, h: 13.8 },
          animCpu ? 'cpu-drop-anim' : ''
        );

        // Tapa metálica (load plate) + palanca de retención del socket
        const mech = document.createElement('div');
        mech.className = 'socket-mech-wrap';
        mech.innerHTML = `
          <div class="socket-load-plate${animCpu ? ' closing' : ''}"></div>
          <div class="socket-lever${animCpu ? ' closing' : ''}"></div>
        `;
        installedLayer.appendChild(mech);
      }

      // SSD M.2 NVMe instalado + microtornillo animado
      if (done.has('m2_ssd')) {
        addImgPart(installedLayer, 'assets/parts/m2_ssd.png', { x: 38.6, y: 52.0, w: 14.0, h: 6.4 });
        addScrew(installedLayer, 39.0, 55.2, 0, justDone === 'm2_ssd');
      }

      // Módulos RAM DDR5 instalados (azul metálico brillante)
      state.installedRamSlots.forEach((slotId) => {
        const slot = PCSim.RAM_SLOTS.find((s) => s.id === slotId);
        if (!slot) return;
        const stick = document.createElement('div');
        stick.className = 'ram-top-stick';
        stick.style.left = `${slot.x + 0.08}%`;
        stick.style.top = `${slot.y + 0.6}%`;
        stick.style.width = `${slot.w - 0.16}%`;
        stick.style.height = `${slot.h - 1.2}%`;
        installedLayer.appendChild(stick);
      });

      // Pasta térmica (visible hasta que se coloca el disipador encima)
      if (done.has('thermal_paste') && !done.has('cpu_cooler')) {
        const dot = document.createElement('div');
        dot.className = 'thermal-dot';
        dot.style.left = '50.7%';
        dot.style.top = '35.3%';
        installedLayer.appendChild(dot);
      }

      // Disipador / Ventilador CPU
      if (done.has('cpu_cooler')) {
        addImgPart(installedLayer, 'assets/parts/cooler.png', { x: 42.6, y: 22.8, w: 16.0, h: 25.5 });
      }

      // Cable CPU_FAN trazado claramente desde el disipador hasta el cabezal CPU_FAN
      if (done.has('cpu_fan_cable')) {
        drawCable(svgLayer, {
          d: 'M 734 250 C 776 238, 782 156, 746 124',
          color: '#111827',
          accent: '#38bdf8',
          width: 6,
          startPt: { x: 734, y: 250 },
          endPt: { x: 746, y: 124 },
          labelPos: { x: 848, y: 124 },
          labelAnchor: { x: 770, y: 148 },
          labelText: 'Disipador → CPU_FAN',
          animate: justDone === 'cpu_fan_cable'
        });
        drawPlugHead(svgLayer, 746, 124, 16, 10, '#0f172a', '#38bdf8');
      }
    },

    /** Renderiza el interior de la torre ATX (Fases 1, 3, 4, 5, 6 y cierre en Fase 7). */
    renderCaseInteriorView(state, installedLayer, svgLayer) {
      const done = state.completedSteps;
      const justDone = state.justInstalledStepId;

      // 1. Fuente de alimentación PSU (ahora orientada correctamente: toma AC a la izquierda, conectores modulares a la derecha)
      if (done.has('psu_unit')) {
        addImgPart(installedLayer, 'assets/parts/psu.png?v=2', { x: 29.2, y: 75.5, w: 14.3, h: 12.8 });
      }
      if (done.has('psu_screws')) {
        addScrewBatch(installedLayer, [
          [28.4, 76.8], [28.4, 87.2], [28.4, 80.5], [28.4, 84.2]
        ], justDone === 'psu_screws');
      }

      // 2. Chapa I/O Shield trasera
      if (done.has('io_shield')) {
        const shield = document.createElement('div');
        shield.className = 'io-shield-installed';
        shield.style.left = '28.5%';
        shield.style.top = '20.2%';
        shield.style.width = '1.3%';
        shield.style.height = '19.8%';
        installedLayer.appendChild(shield);
      }

      // 3. Placa Base ensamblada (con sus componentes de Fase 2 visibles encima)
      if (done.has('mobo_install')) {
        addImgPart(installedLayer, 'assets/parts/motherboard.png', { x: 29.8, y: 19.2, w: 24.8, h: 48.0 });

        // Mini-capas coherentes de lo ya montado sobre la placa
        if (done.has('m2_ssd')) {
          addImgPart(installedLayer, 'assets/parts/m2_ssd.png', { x: 35.8, y: 44.0, w: 7.8, h: 3.4 });
        }
        if (state.installedRamSlots.length > 0) {
          const ramXMap = { A1: 47.4, A2: 48.4, B1: 49.4, B2: 50.4 };
          state.installedRamSlots.forEach((slotId) => {
            const stick = document.createElement('div');
            stick.className = 'ram-top-stick';
            stick.style.left = `${ramXMap[slotId] || 48.4}%`;
            stick.style.top = '23.2%';
            stick.style.width = '0.85%';
            stick.style.height = '24.5%';
            installedLayer.appendChild(stick);
          });
        }
        if (done.has('cpu_cooler')) {
          addImgPart(installedLayer, 'assets/parts/cooler.png', { x: 38.0, y: 27.2, w: 9.0, h: 14.2 });
        } else if (done.has('cpu_chip')) {
          addImgPart(installedLayer, 'assets/parts/cpu.png', { x: 40.3, y: 30.5, w: 4.4, h: 7.8 });
        }
      }

      if (done.has('mobo_screws')) {
        const moboScrews = [
          [32.2, 20.6], [53.2, 65.4], [53.2, 20.6], [32.2, 65.4],
          [42.2, 43.2], [42.2, 20.6], [42.2, 65.4], [32.2, 43.2], [53.2, 43.2]
        ];
        addScrewBatch(installedLayer, moboScrews, justDone === 'mobo_screws');
      }

      // 4. SSD SATA 2.5" vertical en bandeja derecha
      if (done.has('ssd_sata')) {
        const ssdDiv = addImgPart(installedLayer, 'assets/parts/ssd_sata.png', { x: 56.8, y: 29.0, w: 9.8, h: 12.2 });
        ssdDiv.style.transform = 'rotate(90deg)';
      }
      if (done.has('ssd_screws')) {
        addScrewBatch(installedLayer, [
          [59.0, 27.6], [64.4, 42.4], [64.4, 27.6], [59.0, 42.4]
        ], justDone === 'ssd_screws');
      }

      // 5. Tarjeta Gráfica GPU de canto en PCIe x16 (backplate, aletas de aluminio, heatpipes, LED y conector PCIe 8p)
      if (done.has('gpu_card')) {
        const gpuBar = document.createElement('div');
        gpuBar.className = 'gpu-installed-side';
        gpuBar.style.left = '28.5%';
        gpuBar.style.top = '47.2%';
        gpuBar.style.width = '22.4%';
        gpuBar.style.height = '6.2%';
        gpuBar.innerHTML = `
          <span class="gpu-bracket"></span>
          <span class="gpu-backplate-line"></span>
          <span class="gpu-heatsink-fins" aria-hidden="true"></span>
          <span class="gpu-heatpipe" aria-hidden="true"></span>
          <span class="gpu-brand-strip"><i class="gpu-led-dot"></i>RTX / RADEON PCIe x16</span>
          <span class="gpu-pcie-socket" title="Conector PCIe 8-pin">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </span>
        `;
        installedLayer.appendChild(gpuBar);
      }
      if (done.has('gpu_screw')) {
        addScrewBatch(installedLayer, [[28.7, 48.6], [28.7, 51.6]], justDone === 'gpu_screw');
      }

      // 6. Cables internos trazados claramente de ORIGEN -> DESTINO con alto contraste y etiquetas despejadas
      if (done.has('cable_atx24')) {
        drawCable(svgLayer, {
          d: 'M 548 566 C 630 566, 728 492, 728 320 C 728 265, 718 256, 688 256',
          color: '#111827', accent: '#38bdf8', width: 11,
          startPt: { x: 548, y: 566 }, endPt: { x: 688, y: 256 },
          labelPos: { x: 1010, y: 235 }, labelAnchor: { x: 726, y: 274 },
          labelText: 'PSU → ATX 24p',
          animate: justDone === 'cable_atx24'
        });
        drawPlugHead(svgLayer, 687, 256, 14, 38, '#0f172a', '#38bdf8');
      }
      if (done.has('cable_eps8')) {
        drawCable(svgLayer, {
          d: 'M 526 558 C 526 510, 464 112, 460 150',
          color: '#1e293b', accent: '#facc15', width: 7.5,
          startPt: { x: 526, y: 558 }, endPt: { x: 460, y: 150 },
          labelPos: { x: 245, y: 132 }, labelAnchor: { x: 460, y: 142 },
          labelText: 'PSU → CPU EPS 8p',
          animate: justDone === 'cable_eps8'
        });
        drawPlugHead(svgLayer, 460, 151, 22, 12, '#0f172a', '#facc15');
      }
      if (done.has('cable_pcie8')) {
        drawCable(svgLayer, {
          d: 'M 540 566 C 596 544, 622 448, 617 364',
          color: '#0f172a', accent: '#60a5fa', width: 8,
          startPt: { x: 540, y: 566 }, endPt: { x: 617, y: 364 },
          labelPos: { x: 1010, y: 396 }, labelAnchor: { x: 620, y: 416 },
          labelText: 'PSU → GPU PCIe 8p',
          animate: justDone === 'cable_pcie8'
        });
        drawPlugHead(svgLayer, 617, 362, 18, 12, '#0f172a', '#60a5fa');
      }
      if (done.has('cable_sata_pwr')) {
        drawCable(svgLayer, {
          d: 'M 552 578 C 684 578, 796 510, 788 318',
          color: '#1e293b', accent: '#fb923c', width: 6.5,
          startPt: { x: 552, y: 578 }, endPt: { x: 788, y: 318 },
          labelPos: { x: 1010, y: 356 }, labelAnchor: { x: 788, y: 356 },
          labelText: 'PSU → SATA Power SSD',
          animate: justDone === 'cable_sata_pwr'
        });
        drawPlugHead(svgLayer, 788, 316, 18, 10, '#111827', '#fb923c');
      }
      if (done.has('cable_sata_data')) {
        drawCable(svgLayer, {
          d: 'M 690 418 C 742 426, 764 388, 768 318',
          color: '#b91c1c', accent: '#f87171', width: 5.5,
          startPt: { x: 690, y: 418 }, endPt: { x: 768, y: 318 },
          labelPos: { x: 1010, y: 436 }, labelAnchor: { x: 744, y: 404 },
          labelText: 'Placa SATA → SSD 2.5"',
          animate: justDone === 'cable_sata_data'
        });
        drawPlugHead(svgLayer, 690, 418, 12, 16, '#111827', '#f87171');
        drawPlugHead(svgLayer, 768, 316, 12, 10, '#111827', '#f87171');
      }
      if (done.has('cable_sys_fan')) {
        drawCable(svgLayer, {
          d: 'M 398 208 C 434 226, 456 260, 468 294',
          color: '#334155', accent: '#c084fc', width: 4.5,
          startPt: { x: 398, y: 208 }, endPt: { x: 468, y: 294 },
          labelPos: { x: 245, y: 222 }, labelAnchor: { x: 422, y: 228 },
          labelText: 'Ventilador → SYS_FAN',
          animate: justDone === 'cable_sys_fan'
        });
        drawPlugHead(svgLayer, 468, 294, 14, 10, '#0f172a', '#c084fc');
      }
      if (done.has('cable_usb3')) {
        drawCable(svgLayer, {
          d: 'M 862 126 C 856 248, 764 316, 688 314',
          color: '#1d4ed8', accent: '#93c5fd', width: 8,
          startPt: { x: 862, y: 126 }, endPt: { x: 688, y: 314 },
          labelPos: { x: 1010, y: 296 }, labelAnchor: { x: 750, y: 306 },
          labelText: 'Frontal → USB 3.0',
          animate: justDone === 'cable_usb3'
        });
        drawPlugHead(svgLayer, 687, 314, 13, 24, '#1e40af', '#93c5fd');
      }
      if (done.has('cable_hd_audio')) {
        drawCable(svgLayer, {
          d: 'M 858 518 C 680 526, 444 518, 424 472',
          color: '#064e3b', accent: '#34d399', width: 5.5,
          startPt: { x: 858, y: 518 }, endPt: { x: 424, y: 472 },
          labelPos: { x: 245, y: 492 }, labelAnchor: { x: 430, y: 492 },
          labelText: 'Frontal → HD_AUDIO',
          animate: justDone === 'cable_hd_audio'
        });
        drawPlugHead(svgLayer, 424, 472, 18, 11, '#111827', '#34d399');
      }
      if (done.has('cable_fpanel')) {
        drawCable(svgLayer, {
          d: 'M 866 508 C 788 512, 682 508, 668 472',
          color: '#14532d', accent: '#4ade80', width: 6,
          startPt: { x: 866, y: 508 }, endPt: { x: 668, y: 472 },
          labelPos: { x: 1010, y: 492 }, labelAnchor: { x: 734, y: 502 },
          labelText: 'Botones Caja → F_PANEL',
          animate: justDone === 'cable_fpanel'
        });
        drawPlugHead(svgLayer, 668, 472, 24, 11, '#0f172a', '#4ade80');
      }

      // 7. Panel lateral de cristal templado + tornillos animados
      if (done.has('side_panel')) {
        const glass = document.createElement('div');
        glass.className = 'glass-panel-installed';
        glass.style.left = '27.6%';
        glass.style.top = '7.6%';
        glass.style.width = '42.0%';
        glass.style.height = '83.0%';
        installedLayer.appendChild(glass);
      }
      if (done.has('panel_screws')) {
        addScrewBatch(installedLayer, [
          [28.6, 8.8], [68.6, 89.4], [68.6, 8.8], [28.6, 89.4]
        ], justDone === 'panel_screws');
      }

      // 8. Capa didáctica de flujo de aire térmico (solo Modo Aprender cuando está activa)
      if (state.mode === 'learn' && state.showAirflow) {
        this.renderAirflowOverlay(svgLayer);
      }
    },

    /** Dibuja líneas animadas de flujo de aire frío (entrada frontal/PSU) y caliente (extracción trasera/superior). */
    renderAirflowOverlay(svg) {
      const defs = svgEl('defs');
      const makeMarker = (id, fill) => {
        const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
        m.appendChild(svgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill }));
        return m;
      };
      defs.appendChild(makeMarker('af-cold-arr', '#38bdf8'));
      defs.appendChild(makeMarker('af-hot-arr', '#fb7185'));
      svg.appendChild(defs);

      const streams = [
        // Entrada frontal de aire frío hacia CPU, RAM y GPU
        { d: 'M 945 190 C 850 190, 770 215, 650 245', cls: 'airflow-cold', marker: 'url(#af-cold-arr)' },
        { d: 'M 945 315 C 845 315, 760 328, 635 340', cls: 'airflow-cold', marker: 'url(#af-cold-arr)' },
        { d: 'M 945 440 C 840 442, 745 430, 625 405', cls: 'airflow-cold', marker: 'url(#af-cold-arr)' },
        // Circuito térmico independiente de la fuente PSU (toma inferior → salida trasera)
        { d: 'M 475 685 C 475 635, 455 600, 390 595', cls: 'airflow-cold', marker: 'url(#af-cold-arr)' },
        { d: 'M 380 595 C 330 595, 295 595, 245 595', cls: 'airflow-hot', marker: 'url(#af-hot-arr)' },
        // Extracción de aire caliente (trasera SYS_FAN y superior)
        { d: 'M 580 265 C 485 250, 415 235, 265 230', cls: 'airflow-hot', marker: 'url(#af-hot-arr)' },
        { d: 'M 575 355 C 520 260, 495 160, 470 72', cls: 'airflow-hot', marker: 'url(#af-hot-arr)' },
        { d: 'M 635 280 C 615 195, 595 130, 585 72', cls: 'airflow-hot', marker: 'url(#af-hot-arr)' }
      ];

      streams.forEach((s) => {
        svg.appendChild(svgEl('path', {
          d: s.d,
          fill: 'none',
          class: `airflow-path ${s.cls}`,
          'marker-end': s.marker
        }));
      });

      // Leyenda compacta en esquina superior derecha del lienzo (con margen seguro dentro de 1280px)
      const leg = svgEl('g');
      leg.appendChild(svgEl('rect', {
        x: 840, y: 18, width: 416, height: 34, rx: 8,
        fill: 'rgba(10, 22, 40, 0.92)', stroke: '#38bdf8', 'stroke-width': 1.5
      }));
      const txt = svgEl('text', {
        x: 1048, y: 39, fill: '#f8fafc',
        'font-size': 12, 'font-weight': '800', 'font-family': 'Segoe UI, sans-serif', 'text-anchor': 'middle'
      });
      txt.textContent = '❄ Entrada frontal/PSU (frío)  ·  🔥 Salida trasera/sup. (caliente)';
      leg.appendChild(txt);
      svg.appendChild(leg);
    },

    /** Renderiza el panel trasero I/O, cables externos, indicador PSU y botones de encendido (Fase 7). */
    renderCaseRearView(state, installedLayer, svgLayer, hotspotLayer, callbacks) {
      const done = state.completedSteps;
      const justDone = state.justInstalledStepId;

      // Cables externos enchufados claramente en la vista trasera con etiquetas despejadas
      if (done.has('ext_display')) {
        drawCable(svgLayer, {
          d: 'M 628 362 C 745 362, 825 398, 938 456',
          color: '#111827', accent: '#facc15', width: 9,
          startPt: { x: 938, y: 456 }, endPt: { x: 628, y: 362 },
          labelPos: { x: 935, y: 422 }, labelAnchor: { x: 840, y: 406 },
          labelText: 'Monitor → DisplayPort GPU',
          animate: justDone === 'ext_display'
        });
        drawPlugHead(svgLayer, 628, 362, 24, 15, '#1e293b', '#facc15');
      }
      if (done.has('ext_usb')) {
        drawCable(svgLayer, {
          d: 'M 548 214 C 440 214, 385 242, 308 286',
          color: '#1e293b', accent: '#38bdf8', width: 6.5,
          startPt: { x: 308, y: 286 }, endPt: { x: 548, y: 214 },
          labelPos: { x: 325, y: 204 }, labelAnchor: { x: 420, y: 226 },
          labelText: 'Teclado/Ratón → USB-A',
          animate: justDone === 'ext_usb'
        });
        drawPlugHead(svgLayer, 548, 214, 18, 22, '#0f172a', '#38bdf8');
      }
      if (done.has('ext_ethernet')) {
        drawCable(svgLayer, {
          d: 'M 573 270 C 460 278, 390 325, 310 388',
          color: '#1d4ed8', accent: '#93c5fd', width: 7,
          startPt: { x: 310, y: 388 }, endPt: { x: 573, y: 270 },
          labelPos: { x: 325, y: 334 }, labelAnchor: { x: 416, y: 310 },
          labelText: 'Router → Ethernet RJ-45',
          animate: justDone === 'ext_ethernet'
        });
        drawPlugHead(svgLayer, 573, 270, 18, 16, '#1d4ed8', '#93c5fd');
      }
      if (done.has('ext_power')) {
        drawCable(svgLayer, {
          d: 'M 572 598 C 465 602, 395 628, 305 668',
          color: '#0f172a', accent: '#fb923c', width: 10.5,
          startPt: { x: 305, y: 668 }, endPt: { x: 572, y: 598 },
          labelPos: { x: 330, y: 604 }, labelAnchor: { x: 424, y: 616 },
          labelText: 'Red 230V → Toma AC PSU',
          animate: justDone === 'ext_power'
        });
        drawPlugHead(svgLayer, 572, 598, 26, 20, '#090d12', '#fb923c');
      }

      // Indicador visual realista del interruptor basculante I/O de la fuente
      const swColor = state.psuSwitchOn ? '#22c55e' : '#ef4444';
      const swG = svgEl('g');
      swG.appendChild(svgEl('rect', {
        x: 613, y: 584, width: 26, height: 30, rx: 4,
        fill: '#0b1018', stroke: '#64748b', 'stroke-width': 1.6
      }));
      swG.appendChild(svgEl('rect', {
        x: 616, y: 587, width: 20, height: 24, rx: 2.5,
        fill: state.psuSwitchOn ? '#14532d' : '#450a0a', stroke: swColor, 'stroke-width': 2
      }));
      // Borde iluminado del lado pulsado (arriba I / abajo 0)
      swG.appendChild(svgEl('rect', {
        x: 618, y: state.psuSwitchOn ? 589 : 601, width: 16, height: 8, rx: 1.5,
        fill: swColor, opacity: 0.35
      }));
      const swText = svgEl('text', {
        x: 626, y: 604, fill: '#f8fafc',
        'font-size': 13, 'font-weight': '900', 'text-anchor': 'middle'
      });
      swText.textContent = state.psuSwitchOn ? 'I' : '0';
      swG.appendChild(swText);
      svgLayer.appendChild(swG);

      // Si ya están conectados todos los cables externos, mostramos los botones de interruptor PSU y Encendido Power
      const allExtDone = ['ext_display', 'ext_usb', 'ext_ethernet', 'ext_power'].every((id) => done.has(id));
      if (allExtDone) {
        // Botón interruptor I/O PSU (a la derecha de la fuente para no tapar el cable AC)
        const btnSwitch = document.createElement('button');
        btnSwitch.type = 'button';
        btnSwitch.className = 'action-spot';
        btnSwitch.style.left = '78%';
        btnSwitch.style.top = '83.2%';
        btnSwitch.textContent = state.psuSwitchOn ? 'Interruptor PSU: I (ON) ✓' : '⚡ Activar interruptor PSU (0 → I)';
        if (state.psuSwitchOn) {
          btnSwitch.style.background = 'linear-gradient(180deg, #16a34a 0%, #15803d 100%)';
          btnSwitch.style.animation = 'none';
        }
        btnSwitch.addEventListener('click', () => callbacks.onTogglePsuSwitch());
        hotspotLayer.appendChild(btnSwitch);

        // Botón Encender PC (arriba a la derecha, despejado del cable DisplayPort)
        const btnPower = document.createElement('button');
        btnPower.type = 'button';
        btnPower.className = 'action-spot power-btn';
        btnPower.style.left = '78%';
        btnPower.style.top = '26%';
        btnPower.textContent = '⏻ Encender PC (Entrar en UEFI)';
        btnPower.addEventListener('click', () => callbacks.onPowerOnPc());
        hotspotLayer.appendChild(btnPower);
      }
    },

    /**
     * Genera las zonas destino interactivas (`hotspot`) solo para los pasos pendientes
     * y desbloqueados de la vista actual, adaptando visibilidad según nivel y modo
     * (en Modo Examen se reducen o eliminan las pistas visuales).
     */
    renderHotspots(state, hotspotLayer, callbacks) {
      const phase = PCSim.PHASES[state.currentPhaseIndex];
      const level = PCSim.LEVELS[state.levelId];
      const selectedId = state.selectedPartId;
      const done = state.completedSteps;

      // Determinar qué pasos están pendientes Y desbloqueados en la vista actual
      // (evita que pasos bloqueados como tornillos o disipador tapen los clics del paso actual)
      const visibleSteps = phase.steps.filter((s) => {
        if (done.has(s.id)) return false;
        if (s.subView && s.subView !== state.currentView) return false;
        const unlocked = (s.requires || []).every((reqId) => done.has(reqId));
        return unlocked;
      });

      // En Modo Examen se ocultan etiquetas y resaltados de ayuda
      const effectiveGuideMode = state.mode === 'exam'
        ? (state.levelId === 'fpb' ? 'subtle' : 'hidden')
        : level.guideMode;

      const guideClass =
        effectiveGuideMode === 'full' ? 'guide-full' :
        effectiveGuideMode === 'subtle' ? 'guide-subtle' : 'guide-hidden';

      // Caso especial: Ranuras RAM en Fase 2 cuando hay un paso RAM seleccionado o disponible
      const selectedStep = visibleSteps.find((s) => s.id === selectedId);
      const anyRamVisible = visibleSteps.some((s) => s.ramSlotStep);

      if (phase.id === 'motherboard' && anyRamVisible && (selectedStep?.ramSlotStep || !selectedStep)) {
        PCSim.RAM_SLOTS.forEach((slot) => {
          if (state.installedRamSlots.includes(slot.id)) return;
          const hs = document.createElement('div');
          let cls = 'hotspot ';
          if (selectedStep?.ramSlotStep) {
            if (effectiveGuideMode === 'full') {
              cls += slot.dualRecommended ? 'guide-full' : 'guide-subtle';
            } else {
              cls += guideClass;
            }
          } else {
            cls += 'guide-hidden';
          }
          if (state.hintStepId && selectedStep?.ramSlotStep && slot.dualRecommended) {
            cls += ' hint-flash';
          } else if (state.hintStepId && (state.hintStepId === 'ram_1' || state.hintStepId === 'ram_2') && slot.dualRecommended) {
            cls += ' hint-flash';
          }
          hs.className = cls;
          hs.style.left = `${slot.x}%`;
          hs.style.top = `${slot.y}%`;
          hs.style.width = `${slot.w}%`;
          hs.style.height = `${slot.h}%`;
          hs.dataset.ramSlot = slot.id;

          if (effectiveGuideMode === 'full' && (selectedStep?.ramSlotStep || state.hintStepId === 'ram_1' || state.hintStepId === 'ram_2')) {
            const lbl = document.createElement('span');
            lbl.className = `hotspot-label${slot.id === 'A2' || slot.id === 'B2' ? ' label-below' : ''}`;
            lbl.textContent = slot.id;
            lbl.style.fontSize = '9.5px';
            lbl.style.padding = '2px 5px';
            hs.appendChild(lbl);
          }

          this.bindDropAndClick(hs, (partId) => callbacks.onTargetInteract(partId, { ramSlot: slot.id }), state);
          hotspotLayer.appendChild(hs);
        });
      }

      // Hotspots normales de los pasos de la fase actual
      visibleSteps.forEach((step) => {
        if (step.ramSlotStep || !step.target) return;

        // Solo mostramos resaltado si el paso está seleccionado, o si es el paso de pista,
        // o (en FP Básica) si no hay ninguno seleccionado pero es el siguiente paso sugerido
        const isSelected = selectedId === step.id;
        const isHinted = state.hintStepId === step.id;
        const showGuide = isSelected || isHinted;

        const hs = document.createElement('div');
        hs.className = `hotspot ${showGuide ? guideClass : 'guide-hidden'}${isHinted ? ' hint-flash' : ''}`;
        hs.style.left = `${step.target.x}%`;
        hs.style.top = `${step.target.y}%`;
        hs.style.width = `${step.target.w}%`;
        hs.style.height = `${step.target.h}%`;
        hs.style.zIndex = isSelected ? '12' : '5';
        hs.dataset.stepTarget = step.id;

        if ((effectiveGuideMode === 'full' && showGuide) || isHinted) {
          const lbl = document.createElement('span');
          lbl.className = `hotspot-label${step.target.y < 24 ? ' label-below' : ''}`;
          lbl.textContent = step.target.label;
          hs.appendChild(lbl);
        }

        this.bindDropAndClick(hs, (partId) => callbacks.onTargetInteract(partId, { targetStepId: step.id }), state);
        hotspotLayer.appendChild(hs);

        // Trampa didáctica del HDMI integrado en placa base (Fase 7)
        if (step.trapTarget) {
          const trap = document.createElement('div');
          trap.className = `hotspot ${isSelected && effectiveGuideMode === 'subtle' ? 'guide-subtle' : 'guide-hidden'}`;
          trap.style.left = `${step.trapTarget.x}%`;
          trap.style.top = `${step.trapTarget.y}%`;
          trap.style.width = `${step.trapTarget.w}%`;
          trap.style.height = `${step.trapTarget.h}%`;
          trap.style.zIndex = isSelected ? '10' : '4';
          this.bindDropAndClick(trap, (partId) => callbacks.onTargetInteract(partId, { targetStepId: step.id, isTrap: true }), state);
          hotspotLayer.appendChild(trap);
        }
      });
    },

    /**
     * Habilita doble modalidad de interacción sobre cada zona destino:
     *  1) Clic tras seleccionar una pieza en la alfombrilla (ideal táctil/pizarra).
     *  2) Drag & Drop HTML5 clásico arrastrando desde la alfombrilla.
     */
    bindDropAndClick(el, handler, state) {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedPartId) {
          handler(state.selectedPartId);
        }
      });
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => {
        el.classList.remove('drag-over');
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        const partId = e.dataTransfer.getData('text/plain') || state.selectedPartId;
        if (partId) handler(partId);
      });
    }
  };
})(window);
