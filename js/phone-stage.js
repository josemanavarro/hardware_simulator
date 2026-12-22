/**
 * ============================================================================
 * js/phone-stage.js — Motor visual 16:9 e interacción directa del Smartphone
 * ============================================================================
 * Delegado por `PCSim.Stage` cuando `state.equipmentId === 'phone'`.
 *
 * Responsabilidades:
 *  1. `renderInstalled(state, installedLayer, svgLayer)`:
 *     - Vista `phone_closed`: pantalla encendida encajada al píxel dentro del
 *       bisel de `stage_phone_closed.png`, botón "Apagar" abajo, cama caliente
 *       80 °C a la derecha con desplazamiento animado del teléfono, ventosa 3D
 *       esculpida con bisagra OLED 3D revelando el interior, y cierre final P2.
 *     - Vista `phone_open`:
 *         · Fases 1–3 (DESMONTAJE): chasis lleno vaciándose pieza a pieza
 *           hacia la Bandeja ESD lateral derecha.
 *         · Fases 5–7 (MONTAJE): chasis vacío ensamblándose paso a paso hasta
 *           el marco IP68, reconexión OLED y batería en último lugar + mapa térmico.
 *     - Vista `phone_rear`:
 *         · Fase 4 (DESMONTAJE): cama caliente trasera + retirada de tapa de
 *           vidrio dejando al descubierto la bobina magnética Qi2, flex y Y000.
 *         · Fase 5 (MONTAJE): conexión flex Qi2, blindaje Y000 y cierre de tapa.
 *  2. `renderInteractiveOverlays(state, hotspotLayer, callbacks)`:
 *     - Crea controles directos sobre el propio dispositivo/piezas: botón
 *       pulsable «⏻ Apagar», teléfono arrastrable a la Cama Caliente 80 °C,
 *       y piezas físicas arrastrables directamente a la Bandeja ESD lateral.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Coordenadas exactas del cristal OLED interior en stage_phone_closed.png (1600×900). */
  const SCREEN_BOX = { x: 39.75, y: 10.45, w: 20.5, h: 79.1 };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function addImgPart(container, src, box, extraClass = '') {
    const div = document.createElement('div');
    div.className = `installed-part ${extraClass}`.trim();
    div.style.left = `${box.x}%`;
    div.style.top = `${box.y}%`;
    div.style.width = `${box.w}%`;
    div.style.height = `${box.h}%`;
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.draggable = false;
    div.appendChild(img);
    container.appendChild(div);
    return div;
  }

  function addHtmlPart(container, box, html, cls = '') {
    const div = document.createElement('div');
    div.className = `installed-part ${cls}`.trim();
    div.style.left = `${box.x}%`;
    div.style.top = `${box.y}%`;
    div.style.width = `${box.w}%`;
    div.style.height = `${box.h}%`;
    div.innerHTML = html;
    container.appendChild(div);
    return div;
  }

  function screwdriverSvg(color) {
    return `<svg viewBox="0 0 32 88" width="100%" height="100%">
      <rect x="13" y="42" width="6" height="36" rx="1.5" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/>
      <polygon points="13,78 19,78 17.5,86 14.5,86" fill="#475569"/>
      <rect x="7" y="4" width="18" height="38" rx="6" fill="${color}" stroke="#0f172a" stroke-width="1.4"/>
      <rect x="10.5" y="10" width="4" height="26" rx="2" fill="rgba(255,255,255,0.45)"/>
    </svg>`;
  }

  function addScrewBatch(container, coords, bitCode, animate, extract = false) {
    const bits = PCSim.PHONE_SCREW_BITS || {};
    const bitInfo = bits[bitCode] || { color: '#0284c7' };
    coords.forEach(([sx, sy], idx) => {
      const delayMs = animate ? idx * 65 : 0;
      const s = document.createElement('div');
      s.className = `screw-head phone-screw${animate ? (extract ? ' extracting' : ' animating') : ''}`;
      s.style.left = `${sx}%`;
      s.style.top = `${sy}%`;
      s.style.borderColor = bitInfo.color;
      if (animate) s.style.animationDelay = `${delayMs}ms`;
      container.appendChild(s);

      if (animate && idx < 4) {
        const drv = document.createElement('div');
        drv.className = `screwdriver-fx${extract ? ' extract' : ''}`;
        drv.style.left = `${sx}%`;
        drv.style.top = `${sy}%`;
        drv.style.animationDelay = `${delayMs}ms`;
        drv.innerHTML = screwdriverSvg(bitInfo.color);
        container.appendChild(drv);
      }
    });
  }

  function drawFlexRibbon(svg, d, accent = '#38bdf8', animate = false) {
    const cls = animate ? 'flex-anim-path' : '';
    svg.appendChild(svgEl('path', { d, fill: 'none', stroke: 'rgba(0,0,0,0.45)', 'stroke-width': 11, 'stroke-linecap': 'round', class: cls }));
    svg.appendChild(svgEl('path', { d, fill: 'none', stroke: '#111827', 'stroke-width': 8, 'stroke-linecap': 'round', class: cls }));
    svg.appendChild(svgEl('path', { d, fill: 'none', stroke: accent, 'stroke-width': 2.2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round', class: cls }));
  }

  function addShieldPlate(container, box, label, animate) {
    addHtmlPart(container, box, `
      <div class="metal-shield-plate ${animate ? 'pop-in' : ''}">
        <span>${label}</span>
      </div>
    `);
  }

  function addOledHingedPart(container, cls = 'hinged-open-ready') {
    return addImgPart(container, 'assets/parts/phone/oled_back.png', { x: 17.5, y: 10.6, w: 21.8, h: 78.0 }, cls);
  }

  /** Estación de Cama Caliente Digital 80 °C dibujada a la derecha del banco ESD. */
  function renderHotplateStation(container, isHeatingNow, isRear) {
    const phoneThumb = isRear ? 'assets/stages/stage_phone_rear.png' : 'assets/stages/stage_phone_closed.png';
    addHtmlPart(container, { x: 67.0, y: 14.0, w: 26.5, h: 72.0 }, `
      <div class="phone-hotplate-station ${isHeatingNow ? 'is-heating' : ''}">
        <div class="hp-top-console">
          <span class="hp-brand">HOT PLATE · ESD</span>
          <span class="hp-temp-led">${isHeatingNow ? '80.0 °C' : '80 °C READY'}</span>
        </div>
        <div class="hp-surface">
          <div class="hp-coil-grid"></div>
          ${
            isHeatingNow
              ? `<div class="hp-phone-on-plate">
                   <div class="hp-phone-silhouette ${isRear ? 'rear' : 'front'}">
                     <span>${isRear ? 'TRASERA QI2' : 'PANTALLA OLED'}</span>
                     <strong>🔥 80 °C</strong>
                   </div>
                   <div class="heat-wave w1"></div>
                   <div class="heat-wave w2"></div>
                   <div class="heat-wave w3"></div>
                 </div>`
              : `<div class="hp-drop-cue">
                   <span class="hp-arrow">➔</span>
                   <strong>Cama Caliente 80 °C</strong>
                   <small>Arrastra o mueve aquí el teléfono para ablandar el adhesivo</small>
                 </div>`
          }
        </div>
        <div class="hp-bottom-bar">
          <span>TEMP: 80 °C</span>
          <span>${isHeatingNow ? 'ABLANDANDO…' : 'LISTO'}</span>
        </div>
      </div>
    `);
    void phoneThumb;
  }

  /** Bandeja lateral derecha de Piezas Desmontadas (visible en Fases 1–4 de desmontaje). */
  function renderDisassemblyTray(container, done, phaseId) {
    const removedCatalog = [
      { id: 'open_display_remove', label: 'OLED 120Hz', img: 'assets/parts/phone/display_oled.png' },
      { id: 'dis_camera_triple', label: '3× 48 MP', img: 'assets/parts/phone/camera_triple.png' },
      { id: 'dis_biometric', label: 'Biom. 3D', img: 'assets/parts/phone/biometric_front.png' },
      { id: 'dis_logic_board', label: 'Placa 3nm', img: 'assets/parts/phone/logic_board.png' },
      { id: 'dis_lower_modules', label: 'USB-C/LRA', img: 'assets/parts/phone/usbc_speaker.png' },
      { id: 'dis_vapor_chamber', label: 'Cám. Vapor', img: 'assets/parts/phone/vapor_chamber.png' },
      { id: 'dis_bat_tray_remove', label: 'Bat. 3IP', img: 'assets/parts/phone/battery_tray.png' },
      { id: 'dis_rear_glass_lift', label: 'Tapa Vidrio', img: 'assets/parts/phone/rear_glass_qi2.png' }
    ];
    const items = removedCatalog.filter((it) => done.has(it.id));
    const chipsHtml = items.length
      ? items.map((it) => `
          <div class="esd-tray-chip pop-in">
            <img src="${it.img}" alt="${it.label}" draggable="false" />
            <span>${it.label}</span>
          </div>
        `).join('')
      : `<div class="esd-tray-empty">Arrastra aquí cada componente al desmontarlo del chasis</div>`;

    const isTargetPhase = phaseId && phaseId.startsWith('phone_dis_');
    if (!isTargetPhase) return;

    addHtmlPart(container, { x: 68.5, y: 12.0, w: 26.0, h: 76.0 }, `
      <div class="phone-esd-tray">
        <div class="esd-tray-head">
          <strong>BANDEJA ESD · PIEZAS RETIRADAS</strong>
          <span>${items.length} / ${removedCatalog.length}</span>
        </div>
        <div class="esd-tray-grid">${chipsHtml}</div>
      </div>
    `);
  }

  /** Mapa térmico animado de la Cámara de Vapor de Cobre. */
  function renderThermalOverlay(svg) {
    const defs = svgEl('defs');
    const grad = svgEl('radialGradient', { id: 'phone_thm_soc', cx: '50%', cy: '50%', r: '50%' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ef4444', 'stop-opacity': '0.84' }));
    grad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': '#f97316', 'stop-opacity': '0.52' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#facc15', 'stop-opacity': '0' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(svgEl('circle', { cx: 590, cy: 195, r: 78, fill: 'url(#phone_thm_soc)', class: 'thermal-pulse' }));
    const paths = [
      'M 615 215 C 675 235, 705 280, 708 380 C 710 470, 690 525, 620 545',
      'M 580 230 C 570 300, 620 350, 685 430',
      'M 635 205 C 720 215, 748 290, 745 450'
    ];
    paths.forEach((d) => {
      svg.appendChild(svgEl('path', {
        d, fill: 'none', stroke: '#f97316', 'stroke-width': 5, 'stroke-linecap': 'round',
        'stroke-dasharray': '12 10', class: 'thermal-flow-line', opacity: 0.92
      }));
    });
    const tags = [
      { x: 345, y: 185, text: 'SoC 3 nm (74 °C) · Evaporación' },
      { x: 925, y: 375, text: 'Cámara de Vapor Cobre · Micro-malla' },
      { x: 925, y: 535, text: 'Chasis Aluminio Unibody (38 °C) · Condensación' }
    ];
    tags.forEach((t) => {
      const w = t.text.length * 7.2 + 24;
      svg.appendChild(svgEl('rect', {
        x: t.x - w / 2, y: t.y - 14, width: w, height: 28, rx: 14,
        fill: 'rgba(15,23,42,0.88)', stroke: '#fb923c', 'stroke-width': 1.5
      }));
      const tx = svgEl('text', {
        x: t.x, y: t.y + 4, fill: '#fff7ed', 'font-size': 12.5, 'font-weight': 700,
        'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif'
      });
      tx.textContent = t.text;
      svg.appendChild(tx);
    });
  }

  /** Bloque SVG/CSS de Ventosa 3D esculpida con tirador anillado y campana translúcida. */
  function suction3dMarkup(lifting) {
    return `
      <div class="suction3d-rig ${lifting ? 'lifting' : 'idle'}">
        <div class="s3d-ring-handle"></div>
        <div class="s3d-stem"></div>
        <div class="s3d-collar"></div>
        <div class="s3d-cup">
          <div class="s3d-cup-specular"></div>
        </div>
        <div class="s3d-vacuum-shadow"></div>
      </div>
    `;
  }

  function renderInstalled(state, installedLayer, svgLayer) {
    const done = state.completedSteps;
    const fresh = state.justInstalledStepId;
    const view = state.currentView;
    const phases = PCSim.getPhases ? PCSim.getPhases('phone') : [];
    const phase = phases[state.currentPhaseIndex];
    const phaseId = phase ? phase.id : '';
    const isDisassembly = phaseId.startsWith('phone_dis_');

    /* ==================== VISTA FRONTAL CERRADA ==================== */
    if (view === 'phone_closed') {
      // 1) Pantalla ENCENDIDA encajada exactamente en el chasis (antes de apagar)
      if (!done.has('prep_poweroff')) {
        addHtmlPart(installedLayer, SCREEN_BOX, `
          <div class="phone-live-screen">
            <div class="pls-island"></div>
            <div class="pls-topbar">
              <span>5G</span>
              <span class="pls-bat-low">18% 🔋</span>
            </div>
            <div class="pls-clock">18:45</div>
            <div class="pls-date">Smartphone Moderno</div>
            <div class="pls-status-note">Batería &lt;25 % lista para taller ESD</div>
            <div class="pls-power-pill">
              <span class="pls-power-icon">⏻</span>
              <span>Pulsa aquí para Apagar</span>
            </div>
          </div>
        `);
      } else if (fresh === 'prep_poweroff') {
        addHtmlPart(installedLayer, SCREEN_BOX, `
          <div class="phone-poweroff-fx">
            <div class="poff-ring"></div>
            <span>Apagando… (18% ESD OK)</span>
          </div>
        `);
      } else if (!done.has('open_suction') && !done.has('mnt_close_pentalobe')) {
        const badge = document.createElement('div');
        badge.className = 'stage-status-pill-overlay';
        badge.style.left = '50%';
        badge.style.top = '48%';
        badge.innerHTML = done.has('open_heat')
          ? '🔥 80 °C OK · LISTO PARA VENTOSA 3D'
          : '⏻ APAGADO · BATERÍA 18% ESD ✓';
        installedLayer.appendChild(badge);
      }

      // 2) Tornillos Pentalobe P2 en el borde inferior (Fase 1)
      if (phaseId === 'phone_dis_opening') {
        if (!done.has('open_pentalobe')) {
          addScrewBatch(installedLayer, [[48.0, 90.0], [52.0, 90.0]], 'P2', false, false);
        } else if (fresh === 'open_pentalobe') {
          addScrewBatch(installedLayer, [[48.0, 90.0], [52.0, 90.0]], 'P2', true, true);
        }
      }

      // 3) Cama Caliente Digital 80 °C a la derecha cuando toca open_heat o justo al calentarse
      if (phaseId === 'phone_dis_opening' && done.has('open_pentalobe') && (!done.has('open_heat') || fresh === 'open_heat')) {
        renderHotplateStation(installedLayer, fresh === 'open_heat', false);
        if (fresh === 'open_heat') {
          // Estela de desplazamiento del teléfono hacia la cama caliente
          svgLayer.appendChild(svgEl('path', {
            d: 'M 770 360 L 860 360',
            stroke: '#f97316', 'stroke-width': 6, 'stroke-dasharray': '10 8', 'stroke-linecap': 'round',
            class: 'thermal-flow-line'
          }));
        }
      }

      // 4) Resplandor térmico residual tras calentar y antes de abrir con ventosa 3D
      if (done.has('open_heat') && !done.has('open_suction')) {
        svgLayer.appendChild(svgEl('rect', {
          x: 506, y: 74, width: 268, height: 572, rx: 38,
          fill: 'rgba(249,115,22,0.08)', stroke: '#f97316', 'stroke-width': 4.5, 'stroke-dasharray': '12 8',
          class: 'heat-glow-rect'
        }));
        // Ventosa 3D posicionada sobre la zona inferior esperando activación
        if (fresh !== 'open_heat') {
          addHtmlPart(installedLayer, { x: 43.0, y: 56.0, w: 14.0, h: 24.0 }, suction3dMarkup(false));
        }
      }

      // 5) Animación 3D de retirada de pantalla OLED con ventosa 3D + púas + interior revelado
      if (fresh === 'open_suction') {
        addHtmlPart(installedLayer, SCREEN_BOX, `
          <div class="suction-lift-scene">
            <div class="suction-revealed-interior">
              <img src="assets/stages/stage_phone_open.png" alt="" draggable="false" />
            </div>
            <div class="suction-lifting-glass">
              <div class="pls-island"></div>
              <div class="suction-3d-anchor">${suction3dMarkup(true)}</div>
              <div class="opening-pick-fx p-left"></div>
              <div class="opening-pick-fx p-right"></div>
            </div>
          </div>
        `);
      }

      // 6) Cierre final en Fase 7 (pantalla sellada + 2× Pentalobe P2)
      if (done.has('mnt_close_pentalobe')) {
        if (fresh === 'mnt_close_pentalobe') {
          addHtmlPart(installedLayer, SCREEN_BOX, `
            <div class="screen-close-flash"><span>✓ Sellado IP68 + 2× P2 OK</span></div>
          `);
        }
        addScrewBatch(installedLayer, [[48.0, 90.0], [52.0, 90.0]], 'P2', fresh === 'mnt_close_pentalobe', false);
      }
      return;
    }

    /* ==================== VISTA TRASERA (FASE 4 DESMONTAJE / FASE 5 MONTAJE) ==================== */
    if (view === 'phone_rear') {
      // Cama caliente 80 °C para ablandar tapa trasera en Fase 4
      if (phaseId === 'phone_dis_rear' && (!done.has('dis_rear_heat') || fresh === 'dis_rear_heat')) {
        renderHotplateStation(installedLayer, fresh === 'dis_rear_heat', true);
      }

      // Resplandor térmico en la ventana trasera antes de levantar la tapa
      if (phaseId === 'phone_dis_rear' && done.has('dis_rear_heat') && !done.has('dis_rear_glass_lift')) {
        svgLayer.appendChild(svgEl('rect', {
          x: 516, y: 254, width: 248, height: 382, rx: 26,
          fill: 'rgba(249,115,22,0.12)', stroke: '#f97316', 'stroke-width': 4, 'stroke-dasharray': '10 6',
          class: 'heat-glow-rect'
        }));
      }

      // Bandeja ESD lateral en Fase 4 cuando toca retirar la tapa trasera
      if (phaseId === 'phone_dis_rear' && done.has('dis_rear_heat')) {
        renderDisassemblyTray(installedLayer, done, phaseId);
      }

      // Al RETIRAR la tapa trasera (`dis_rear_glass_lift`), queda AL DESCUBIERTO la bobina Qi2 + flex + Y000
      const rearOpened = done.has('dis_rear_glass_lift') && !done.has('mnt_rear_qi2_seal');
      if (rearOpened) {
        addHtmlPart(installedLayer, { x: 40.3, y: 35.2, w: 19.4, h: 53.3 }, `
          <div class="rear-cavity-open ${fresh === 'dis_rear_glass_lift' ? 'pop-in' : ''}">
            <img src="assets/parts/phone/rear_glass_qi2.png" alt="Bobina Qi2 descubierta" draggable="false" />
            <span class="rear-qi2-tag">BOBINA QI2 + NFC AL DESCUBIERTO</span>
          </div>
        `);
        if (!done.has('dis_rear_qi2_flex')) {
          drawFlexRibbon(svgLayer, 'M 684 442 C 712 442, 720 424, 730 412', '#f59e0b', false);
          svgLayer.appendChild(svgEl('rect', { x: 722, y: 402, width: 16, height: 22, rx: 3, fill: '#0f172a', stroke: '#facc15', 'stroke-width': 2 }));
          addShieldPlate(installedLayer, { x: 55.2, y: 54.4, w: 4.2, h: 7.4 }, 'Y000', false);
          addScrewBatch(installedLayer, [[56.2, 55.8], [58.3, 55.8], [57.2, 60.2]], 'Y000', false, false);
        } else {
          // Flex Qi2 desconectado
          drawFlexRibbon(svgLayer, 'M 684 442 C 700 454, 712 458, 726 456', '#94a3b8', false);
          if (fresh === 'dis_rear_qi2_flex') {
            addScrewBatch(installedLayer, [[56.2, 55.8], [58.3, 55.8], [57.2, 60.2]], 'Y000', true, true);
          }
        }
      }

      // Tras sellar la tapa trasera en Fase 5 (`mnt_rear_qi2_seal`): flash de sellado
      if (fresh === 'mnt_rear_qi2_seal') {
        addHtmlPart(installedLayer, { x: 40.3, y: 35.2, w: 19.4, h: 53.3 }, `
          <div class="screen-close-flash"><span>✓ Flex Qi2 + Y000 + Tapa sellada</span></div>
        `);
      }
      return;
    }

    /* ==================== VISTA INTERIOR CHASIS ABIERTO ==================== */
    if (view === 'phone_open') {
      // ---- FASES 1, 2 Y 3: DESMONTAJE PIEZA A PIEZA (el chasis empieza LLENO y se va VACIANDO) ----
      if (isDisassembly) {
        renderDisassemblyTray(installedLayer, done, phaseId);

        // Batería en bandeja (se quita al final de Fase 3)
        if (!done.has('dis_bat_tray_remove')) {
          addImgPart(installedLayer, 'assets/parts/phone/battery_tray.png', { x: 40.6, y: 31.4, w: 12.6, h: 44.8 }, 'fit-fill');
          const coords3ip = [
            [41.4, 34.5], [41.4, 44.0], [41.4, 54.0], [41.4, 64.0], [41.4, 73.0],
            [53.0, 34.5], [53.0, 44.0], [53.0, 54.0], [53.0, 64.0], [53.0, 73.0],
            [44.6, 32.0], [50.0, 32.0], [44.6, 75.2], [50.0, 75.2]
          ];
          if (!done.has('dis_bat_screws_3ip')) {
            addScrewBatch(installedLayer, coords3ip, '3IP', false, false);
          } else if (fresh === 'dis_bat_screws_3ip') {
            addScrewBatch(installedLayer, coords3ip, '3IP', true, true);
          }
          if (done.has('dis_bat_electro_12v')) {
            svgLayer.appendChild(svgEl('rect', {
              x: 522, y: 228, width: 166, height: 314, rx: 14,
              fill: 'rgba(14,165,233,0.16)', stroke: '#0284c7', 'stroke-width': 3.5, 'stroke-dasharray': '9 6',
              class: 'heat-glow-rect'
            }));
            addHtmlPart(installedLayer, { x: 40.8, y: 47.0, w: 13.0, h: 9.0 }, `
              <div class="electro-12v-tag ${fresh === 'dis_bat_electro_12v' ? 'pop-in' : ''}">⚡ 12 V · Adhesivo suelto</div>
            `);
          }
        }

        // Cámara de Vapor y Pad Térmico sobre cavidad SoC (se retiran al principio de Fase 3)
        if (!done.has('dis_vapor_chamber')) {
          addImgPart(installedLayer, 'assets/parts/phone/thermal_pad.png?v=2', { x: 41.85, y: 21.1, w: 7.55, h: 8.4 }, 'fit-fill');
          addImgPart(installedLayer, 'assets/parts/phone/vapor_chamber.png?v=2', { x: 53.1, y: 31.3, w: 6.4, h: 44.8 }, 'fit-fill');
        }

        // Placa Lógica Apilada (se retira en Fase 2)
        if (!done.has('dis_logic_board')) {
          addImgPart(installedLayer, 'assets/parts/phone/logic_board.png', { x: 40.2, y: 12.2, w: 11.4, h: 19.6 });
        }

        // Módulo Biométrico 3D (se retira en Fase 2)
        if (!done.has('dis_biometric')) {
          addImgPart(installedLayer, 'assets/parts/phone/biometric_front.png', { x: 46.0, y: 11.2, w: 7.6, h: 7.4 });
        }

        // Triple Cámara 48 MP + LiDAR (se retira primero en Fase 2)
        if (!done.has('dis_camera_triple')) {
          addImgPart(installedLayer, 'assets/parts/phone/camera_triple.png', { x: 50.6, y: 12.2, w: 9.2, h: 19.2 });
          addShieldPlate(installedLayer, { x: 50.4, y: 27.6, w: 7.8, h: 4.2 }, 'Y000', false);
        }

        // Bloque inferior: Háptico + USB-C + Altavoz (se retira en Fase 2)
        if (!done.has('dis_lower_modules')) {
          addImgPart(installedLayer, 'assets/parts/phone/haptic_motor.png', { x: 40.6, y: 77.4, w: 9.6, h: 9.6 });
          addImgPart(installedLayer, 'assets/parts/phone/usbc_port.png', { x: 44.8, y: 78.4, w: 9.2, h: 10.6 });
          addImgPart(installedLayer, 'assets/parts/phone/lower_speaker.png', { x: 52.3, y: 77.0, w: 7.4, h: 11.0 });
        }

        // Flex batería en Fase 1 (conectado o recién desconectado con espátula ESD)
        if (!done.has('dis_bat_tray_remove')) {
          if (!done.has('open_battery_disconnect')) {
            drawFlexRibbon(svgLayer, 'M 655 280 C 668 268, 670 250, 662 242', '#ef4444', false);
          } else if (phaseId === 'phone_dis_opening') {
            drawFlexRibbon(svgLayer, 'M 655 280 C 674 275, 686 266, 694 256', '#94a3b8', false);
            if (fresh === 'open_battery_disconnect') {
              addHtmlPart(installedLayer, { x: 50.0, y: 29.0, w: 11.0, h: 12.0 }, `
                <div class="spudger-lift-fx">
                  <div class="spudger-stick"></div>
                  <span class="spudger-badge">⚡ Batería desconectada</span>
                </div>
              `);
            }
          }
        }

        // Pantalla OLED en bisagra izquierda (Fase 1, antes de moverla a la bandeja ESD)
        if (!done.has('open_display_remove')) {
          addOledHingedPart(installedLayer, 'hinged-open-ready');
          drawFlexRibbon(svgLayer, 'M 476 238 C 512 238, 535 215, 576 212', '#38bdf8', false);
          drawFlexRibbon(svgLayer, 'M 476 318 C 512 318, 540 285, 586 268', '#38bdf8', false);
        } else if (fresh === 'open_display_remove') {
          addOledHingedPart(installedLayer, 'hinged-slide-out');
        }

        if (state.showAirflow && !done.has('dis_vapor_chamber')) {
          renderThermalOverlay(svgLayer);
        }
        return;
      }

      // ---- FASES 5, 6 Y 7: MONTAJE PROGRESIVO PASO A PASO (chasis empieza VACÍO) ----
      if (done.has('mnt_bat_tray')) {
        addImgPart(installedLayer, 'assets/parts/phone/battery_tray.png', { x: 40.6, y: 31.4, w: 12.6, h: 44.8 }, `fit-fill${fresh === 'mnt_bat_tray' ? ' pop-in' : ''}`);
      }
      if (done.has('mnt_bat_screws_3ip')) {
        const coords3ip = [
          [41.4, 34.5], [41.4, 44.0], [41.4, 54.0], [41.4, 64.0], [41.4, 73.0],
          [52.6, 34.5], [52.6, 44.0], [52.6, 54.0], [52.6, 64.0], [52.6, 73.0],
          [44.6, 32.0], [49.8, 32.0], [44.6, 75.2], [49.8, 75.2]
        ];
        addScrewBatch(installedLayer, coords3ip, '3IP', fresh === 'mnt_bat_screws_3ip');
      }

      if (done.has('mnt_thermal_pad')) {
        addImgPart(installedLayer, 'assets/parts/phone/thermal_pad.png?v=2', { x: 41.85, y: 21.1, w: 7.55, h: 8.4 }, `fit-fill${fresh === 'mnt_thermal_pad' ? ' pop-in' : ''}`);
      }
      if (done.has('mnt_vapor_chamber')) {
        addImgPart(installedLayer, 'assets/parts/phone/vapor_chamber.png?v=2', { x: 53.1, y: 31.3, w: 6.4, h: 44.8 }, `fit-fill${fresh === 'mnt_vapor_chamber' ? ' pop-in' : ''}`);
        addScrewBatch(installedLayer, [[53.9, 32.2], [58.5, 32.2], [53.9, 75.0], [58.5, 75.0]], 'PH000', fresh === 'mnt_vapor_chamber');
      }

      if (done.has('mnt_logic_board')) {
        addImgPart(installedLayer, 'assets/parts/phone/logic_board.png', { x: 40.2, y: 12.2, w: 11.4, h: 19.6 }, fresh === 'mnt_logic_board' ? 'pop-in' : '');
        addScrewBatch(installedLayer, [[41.6, 14.0], [49.8, 14.0], [41.6, 29.8], [49.8, 29.8]], 'PH000', fresh === 'mnt_logic_board');
      }

      if (done.has('mnt_biometric')) {
        addImgPart(installedLayer, 'assets/parts/phone/biometric_front.png', { x: 46.0, y: 11.2, w: 7.6, h: 7.4 }, fresh === 'mnt_biometric' ? 'pop-in' : '');
        drawFlexRibbon(svgLayer, 'M 636 130 C 636 148, 622 154, 616 172', '#8b5cf6', fresh === 'mnt_biometric');
        svgLayer.appendChild(svgEl('rect', { x: 607, y: 164, width: 18, height: 12, rx: 3, fill: '#0f172a', stroke: '#a78bfa', 'stroke-width': 2 }));
      }

      if (done.has('mnt_camera_triple')) {
        addImgPart(installedLayer, 'assets/parts/phone/camera_triple.png', { x: 50.6, y: 12.2, w: 9.2, h: 19.2 }, fresh === 'mnt_camera_triple' ? 'pop-in' : '');
        drawFlexRibbon(svgLayer, 'M 678 214 C 674 228, 654 226, 646 218', '#0ea5e9', fresh === 'mnt_camera_triple');
        drawFlexRibbon(svgLayer, 'M 702 216 C 696 236, 662 238, 646 226', '#38bdf8', fresh === 'mnt_camera_triple');
        drawFlexRibbon(svgLayer, 'M 728 216 C 722 246, 672 248, 646 234', '#0284c7', fresh === 'mnt_camera_triple');
        addShieldPlate(installedLayer, { x: 50.4, y: 27.6, w: 7.8, h: 4.2 }, 'Y000', fresh === 'mnt_camera_triple');
        addScrewBatch(installedLayer, [[51.2, 29.6], [54.3, 29.6], [57.4, 29.6]], 'Y000', fresh === 'mnt_camera_triple');
      }

      if (done.has('mnt_lower_modules')) {
        addImgPart(installedLayer, 'assets/parts/phone/usbc_port.png', { x: 44.8, y: 78.4, w: 9.2, h: 10.6 }, fresh === 'mnt_lower_modules' ? 'pop-in' : '');
        addImgPart(installedLayer, 'assets/parts/phone/haptic_motor.png', { x: 40.6, y: 77.4, w: 9.6, h: 9.6 }, fresh === 'mnt_lower_modules' ? 'pop-in' : '');
        addImgPart(installedLayer, 'assets/parts/phone/lower_speaker.png', { x: 52.3, y: 77.0, w: 7.4, h: 11.0 }, fresh === 'mnt_lower_modules' ? 'pop-in' : '');
        drawFlexRibbon(svgLayer, 'M 632 590 C 632 562, 650 554, 676 544', '#10b981', fresh === 'mnt_lower_modules');
        addScrewBatch(installedLayer, [[42.2, 85.2], [47.8, 86.4], [51.6, 86.4], [57.6, 85.2]], 'PH000', fresh === 'mnt_lower_modules');
      }

      if (done.has('mnt_ip68_seal')) {
        svgLayer.appendChild(svgEl('rect', {
          x: 504, y: 74, width: 272, height: 572, rx: 34,
          fill: 'none', stroke: '#0ea5e9', 'stroke-width': 5, 'stroke-dasharray': '11 6',
          class: fresh === 'mnt_ip68_seal' ? 'heat-glow-rect' : '', opacity: 0.94
        }));
      }

      if (done.has('mnt_display_flex')) {
        addOledHingedPart(installedLayer, fresh === 'mnt_display_flex' ? 'hinged-slide-in' : 'hinged-open-ready');
        drawFlexRibbon(svgLayer, 'M 476 238 C 512 238, 540 212, 608 208', '#0284c7', fresh === 'mnt_display_flex');
        drawFlexRibbon(svgLayer, 'M 476 318 C 512 318, 542 284, 616 258', '#38bdf8', fresh === 'mnt_display_flex');
      }

      if (done.has('mnt_battery_reconnect')) {
        drawFlexRibbon(svgLayer, 'M 642 282 C 660 274, 672 256, 668 238', '#ef4444', fresh === 'mnt_battery_reconnect');
        addShieldPlate(installedLayer, { x: 50.4, y: 32.8, w: 4.8, h: 6.4 }, 'Y000', fresh === 'mnt_battery_reconnect');
        addScrewBatch(installedLayer, [[51.2, 33.8], [54.2, 33.8], [52.6, 38.0]], 'Y000', fresh === 'mnt_battery_reconnect');
      }

      if (state.showAirflow) {
        renderThermalOverlay(svgLayer);
      }
    }
  }

  /**
   * Renderiza los controles interactivos directos del teléfono sobre `#hotspot-layer`:
   *  - Botón directo «⏻ Apagar» en la parte inferior de la pantalla (`directAction`).
   *  - Teléfono arrastrable hacia la Cama Caliente 80 °C (`dragPhoneToHeat`).
   *  - Piezas físicas del chasis directamente arrastrables hacia la Bandeja ESD (`actionType: 'extract'`).
   */
  function renderInteractiveOverlays(state, hotspotLayer, callbacks) {
    if (state.equipmentId !== 'phone') return;
    const phases = PCSim.getPhases ? PCSim.getPhases('phone') : [];
    const phase = phases[state.currentPhaseIndex];
    if (!phase) return;

    const done = state.completedSteps;
    const activeSteps = phase.steps.filter((s) => {
      if (done.has(s.id) || s.calibrationStep) return false;
      const stepView = s.subView || phase.view;
      if (stepView !== state.currentView) return false;
      return (s.requires || []).every((r) => done.has(r));
    });

    activeSteps.forEach((step) => {
      // 1) Botón directo «⏻ Apagar» exactamente sobre la píldora inferior de la pantalla
      if (step.directAction && step.id === 'prep_poweroff') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'phone-direct-power-hit';
        btn.style.left = `${step.target.x}%`;
        btn.style.top = `${step.target.y}%`;
        btn.style.width = `${step.target.w}%`;
        btn.style.height = `${step.target.h}%`;
        btn.title = 'Pulsa para apagar el smartphone (<25 % batería)';
        btn.setAttribute('aria-label', 'Apagar smartphone');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          callbacks.onTargetInteract(step.id, { targetStepId: step.id });
        });
        hotspotLayer.appendChild(btn);
        return;
      }

      // 2) Arrastrar/mover el propio teléfono a la Cama Caliente 80 °C
      if (step.dragPhoneToHeat) {
        const dragEl = document.createElement('div');
        dragEl.className = `phone-draggable-source${state.selectedPartId === step.id ? ' grabbed' : ''}`;
        dragEl.style.left = '39.5%';
        dragEl.style.top = '10.2%';
        dragEl.style.width = '21.0%';
        dragEl.style.height = '79.6%';
        dragEl.draggable = true;
        dragEl.title = 'Arrastra el teléfono hacia la Cama Caliente (80 °C) o haz clic aquí y luego en la Cama Caliente';
        dragEl.innerHTML = `<span class="drag-cue-pill">✋ Arrastra a Cama 80 °C →</span>`;
        dragEl.addEventListener('click', (e) => {
          e.stopPropagation();
          if (callbacks.onSelectPhoneDirect) callbacks.onSelectPhoneDirect(step.id);
        });
        dragEl.addEventListener('dragstart', (e) => {
          if (callbacks.onSelectPhoneDirect) callbacks.onSelectPhoneDirect(step.id, true);
          e.dataTransfer.setData('text/plain', step.id);
          e.dataTransfer.effectAllowed = 'move';
        });
        hotspotLayer.appendChild(dragEl);
        return;
      }

      // 3) Extracción directa de pieza física: agarrar la propia pieza (OLED, cámaras, placa, batería, tapa) y moverla a la Bandeja ESD
      if (step.actionType === 'extract' && step.extractBox) {
        const box = step.extractBox;
        const isSelected = state.selectedPartId === step.id;
        const handle = document.createElement('div');
        handle.className = `phone-extract-handle${isSelected ? ' grabbed' : ''}`;
        handle.style.left = `${box.x}%`;
        handle.style.top = `${box.y}%`;
        handle.style.width = `${box.w}%`;
        handle.style.height = `${box.h}%`;
        handle.draggable = true;
        handle.title = `Arrastra «${step.extractLabel || step.shortLabel}» hacia la Bandeja ESD de la derecha (o haz clic aquí y luego en la Bandeja ESD)`;
        handle.innerHTML = `<span class="extract-cue-pill">✋ Mover ${step.extractLabel || step.shortLabel} →</span>`;
        handle.addEventListener('click', (e) => {
          e.stopPropagation();
          if (callbacks.onSelectPhoneDirect) callbacks.onSelectPhoneDirect(step.id);
        });
        handle.addEventListener('dragstart', (e) => {
          if (callbacks.onSelectPhoneDirect) callbacks.onSelectPhoneDirect(step.id, true);
          e.dataTransfer.setData('text/plain', step.id);
          e.dataTransfer.effectAllowed = 'move';
        });
        hotspotLayer.appendChild(handle);
      }
    });
  }

  PCSim.PhoneStage = {
    renderInstalled,
    renderInteractiveOverlays,
    renderThermalOverlay
  };
})(window);
