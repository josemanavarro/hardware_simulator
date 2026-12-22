/**
 * ============================================================================
 * js/phases.js — Definición de las 9 fases del simulador y sus pasos
 * ============================================================================
 * Declara el modelo declarativo de todo el flujo de montaje y configuración:
 *  - `PCSim.CABLE_ICONS`: miniaturas SVG en línea para cables internos,
 *    accesos rápidos UEFI y pasos del instalador SO-Linux en la Alfombrilla.
 *  - `PCSim.PHASES`: array ordenado de las 9 fases (1. PSU, 2. Placa Base,
 *    3. Montaje en Caja, 4. Almacenamiento, 5. GPU, 6. Cableado Interno,
 *    7. Cierre y Cables Externos, 8. Configuración UEFI/BIOS,
 *    9. Instalación de SO-Linux).
 *  - `PCSim.RAM_SLOTS`: geometría exacta de las 4 ranuras DIMM DDR5 (A1, A2,
 *    B1, B2) sobre el escenario `stage_motherboard_top.jpg`.
 *
 * Esquema de cada paso (`step`):
 *  - `id`: identificador único enlazado con `learn-details.js`, `stage.js` y `curriculum-andalucia.js`.
 *  - `requires`: lista de `step.id` previos que deben completarse para desbloquearlo.
 *  - `target`: `{ x, y, w, h, label }` en porcentajes sobre el lienzo 16:9.
 *  - `trapTarget` [opcional]: zona trampa didáctica (p. ej. HDMI placa en Fase 7).
 *  - `align` [opcional]: configura la ruleta de rotación (`initialAngle`, `correctAngle`, `stepDeg`).
 *  - `ramSlotStep` / `fpanelStep` / `subView` / `uefiTab` / `uefiAction`: banderas de lógica especial.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /** Iconos SVG vectoriales detallados usados en la alfombrilla (Fase 2, Fase 6 y Fase 8). */
  const CABLE_ICONS = {
    eps8: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M6 39 C13 18, 25 14, 37 19" stroke="#0f172a" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <path d="M6 39 C13 18, 25 14, 37 19" stroke="#eab308" stroke-width="2" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/>
      <rect x="43" y="8" width="11" height="5" rx="1.2" fill="#f59e0b" stroke="#92400e" stroke-width="1"/>
      <rect x="35" y="12" width="24" height="19" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4"/>
      <rect x="37" y="14" width="20" height="15" rx="1.5" fill="#090d14"/>
      <line x1="47" y1="12" x2="47" y2="31" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2 1.5"/>
      <g fill="#facc15" stroke="#854d0e" stroke-width="0.4">
        <rect x="38.5" y="15.5" width="3.2" height="5" rx="0.6"/><rect x="42.8" y="15.5" width="3.2" height="5" rx="0.6"/>
        <rect x="48.2" y="15.5" width="3.2" height="5" rx="0.6"/><rect x="52.5" y="15.5" width="3.2" height="5" rx="0.6"/>
        <rect x="38.5" y="22.5" width="3.2" height="5" rx="0.6"/><rect x="42.8" y="22.5" width="3.2" height="5" rx="0.6"/>
        <rect x="48.2" y="22.5" width="3.2" height="5" rx="0.6"/><rect x="52.5" y="22.5" width="3.2" height="5" rx="0.6"/>
      </g>
      <text x="32" y="45" font-size="7.5" font-weight="800" fill="#1e293b" text-anchor="middle">EPS 4+4</text>
    </svg>`,
    pcie8: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M6 38 C14 23, 24 21, 36 21" stroke="#0f172a" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <path d="M6 38 C14 23, 24 21, 36 21" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/>
      <rect x="39" y="8" width="11" height="5" rx="1.2" fill="#0ea5e9" stroke="#0369a1" stroke-width="1"/>
      <rect x="34" y="12" width="25" height="19" rx="2.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.4"/>
      <rect x="36" y="14" width="21" height="15" rx="1.5" fill="#090d14"/>
      <line x1="51.5" y1="12" x2="51.5" y2="31" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="2 1.5"/>
      <g fill="#facc15">
        <rect x="38" y="16" width="2.8" height="4.5" rx="0.5"/><rect x="42.2" y="16" width="2.8" height="4.5" rx="0.5"/><rect x="46.4" y="16" width="2.8" height="4.5" rx="0.5"/>
        <rect x="38" y="22.5" width="2.8" height="4.5" rx="0.5"/><rect x="42.2" y="22.5" width="2.8" height="4.5" rx="0.5"/><rect x="46.4" y="22.5" width="2.8" height="4.5" rx="0.5"/>
        <rect x="53" y="16" width="2.8" height="4.5" rx="0.5"/><rect x="53" y="22.5" width="2.8" height="4.5" rx="0.5"/>
      </g>
      <text x="32" y="45" font-size="7.5" font-weight="800" fill="#1e293b" text-anchor="middle">GPU 6+2</text>
    </svg>`,
    sata_pwr: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <g stroke-width="2" stroke-linecap="round">
        <line x1="6" y1="17" x2="26" y2="17" stroke="#f97316"/>
        <line x1="6" y1="20.5" x2="26" y2="20.5" stroke="#1e293b"/>
        <line x1="6" y1="24" x2="26" y2="24" stroke="#ef4444"/>
        <line x1="6" y1="27.5" x2="26" y2="27.5" stroke="#1e293b"/>
        <line x1="6" y1="31" x2="26" y2="31" stroke="#eab308"/>
      </g>
      <rect x="24" y="12" width="35" height="22" rx="3" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4"/>
      <path d="M29 17 H55 V24 H34 V29 H29 Z" fill="#090d14" stroke="#f59e0b" stroke-width="1.2" stroke-linejoin="round"/>
      <g fill="#facc15">
        <rect x="36" y="19.5" width="2" height="3"/><rect x="39.5" y="19.5" width="2" height="3"/><rect x="43" y="19.5" width="2" height="3"/>
        <rect x="46.5" y="19.5" width="2" height="3"/><rect x="50" y="19.5" width="2" height="3"/>
      </g>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">SATA PWR</text>
    </svg>`,
    sata_data: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M12 31 C15 11, 47 11, 52 29" stroke="#991b1b" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M12 31 C15 11, 47 11, 52 29" stroke="#ef4444" stroke-width="4.2" fill="none" stroke-linecap="round"/>
      <rect x="5" y="25" width="13" height="12" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="8.5" y="23" width="6" height="3" rx="0.8" fill="#cbd5e1"/>
      <rect x="45" y="23" width="13" height="12" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="48.5" y="21" width="6" height="3" rx="0.8" fill="#cbd5e1"/>
      <path d="M47.5 27 H55.5 V30 H49.5 V32 H47.5 Z" fill="#facc15"/>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">SATA DATOS</text>
    </svg>`,
    sys_fan: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M7 35 C16 32, 22 21, 34 21" stroke="#1e293b" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M7 35 C16 32, 22 21, 34 21" stroke="#a855f7" stroke-width="1.3" stroke-dasharray="3 3" fill="none"/>
      <rect x="36" y="10" width="3" height="6" rx="0.8" fill="#475569" stroke="#c084fc" stroke-width="0.8"/>
      <rect x="49" y="10" width="3" height="6" rx="0.8" fill="#475569" stroke="#c084fc" stroke-width="0.8"/>
      <rect x="33" y="15" width="25" height="14" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="1.3"/>
      <g fill="#facc15">
        <rect x="36" y="20" width="3" height="4" rx="0.6"/><rect x="41" y="20" width="3" height="4" rx="0.6"/>
        <rect x="46" y="20" width="3" height="4" rx="0.6"/><rect x="51" y="20" width="3" height="4" rx="0.6"/>
      </g>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">SYS_FAN</text>
    </svg>`,
    usb3: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M6 36 C13 21, 21 21, 31 21" stroke="#1e3a8a" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <path d="M6 36 C13 21, 21 21, 31 21" stroke="#3b82f6" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <rect x="40" y="9" width="9" height="4" rx="1" fill="#3b82f6" stroke="#bfdbfe" stroke-width="0.9"/>
      <rect x="30" y="12" width="28" height="19" rx="2.5" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1.4"/>
      <rect x="33" y="15" width="22" height="13" rx="1.5" fill="#0f2557"/>
      <g fill="#fde047">
        <circle cx="36" cy="19" r="1.1"/><circle cx="39.5" cy="19" r="1.1"/><circle cx="43" cy="19" r="1.1"/><circle cx="46.5" cy="19" r="1.1"/><circle cx="50" cy="19" r="1.1"/>
        <circle cx="36" cy="24" r="1.1"/><circle cx="39.5" cy="24" r="1.1"/><circle cx="43" cy="24" r="1.1"/><circle cx="46.5" cy="24" r="1.1"/>
      </g>
      <rect x="48.8" y="22.8" width="2.6" height="2.6" fill="#60a5fa"/>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">USB 3.0</text>
    </svg>`,
    hd_audio: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M7 36 C15 23, 23 22, 33 22" stroke="#1e293b" stroke-width="5.5" fill="none" stroke-linecap="round"/>
      <path d="M7 36 C15 23, 23 22, 33 22" stroke="#22c55e" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>
      <rect x="32" y="12" width="26" height="19" rx="2.5" fill="#1e293b" stroke="#22c55e" stroke-width="1.4"/>
      <rect x="35" y="15" width="20" height="13" rx="1.5" fill="#090d14"/>
      <g fill="#facc15">
        <rect x="36.5" y="17" width="2.4" height="3.2" rx="0.5"/><rect x="40.3" y="17" width="2.4" height="3.2" rx="0.5"/><rect x="44.1" y="17" width="2.4" height="3.2" rx="0.5"/><rect x="47.9" y="17" width="2.4" height="3.2" rx="0.5"/><rect x="51.7" y="17" width="2.4" height="3.2" rx="0.5"/>
        <rect x="36.5" y="22.8" width="2.4" height="3.2" rx="0.5"/><rect x="40.3" y="22.8" width="2.4" height="3.2" rx="0.5"/><rect x="44.1" y="22.8" width="2.4" height="3.2" rx="0.5"/><rect x="51.7" y="22.8" width="2.4" height="3.2" rx="0.5"/>
      </g>
      <rect x="47.7" y="22.6" width="2.8" height="3.6" fill="#22c55e"/>
      <text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">HD_AUDIO</text>
    </svg>`,
    fpanel: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <g stroke-width="2.4" stroke-linecap="round">
        <path d="M8 36 L24 23" stroke="#16a34a"/><path d="M12 37 L34 23" stroke="#dc2626"/>
        <path d="M17 38 L44 23" stroke="#f59e0b"/><path d="M23 38 L52 23" stroke="#2563eb"/>
      </g>
      <rect x="20" y="11" width="9" height="14" rx="1.5" fill="#15803d" stroke="#86efac" stroke-width="1"/>
      <rect x="30" y="11" width="9" height="14" rx="1.5" fill="#b91c1c" stroke="#fca5a5" stroke-width="1"/>
      <rect x="40" y="11" width="9" height="14" rx="1.5" fill="#d97706" stroke="#fde68a" stroke-width="1"/>
      <rect x="50" y="11" width="9" height="14" rx="1.5" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1"/>
      <g fill="#facc15">
        <circle cx="24.5" cy="15" r="1.2"/><circle cx="34.5" cy="15" r="1.2"/><circle cx="44.5" cy="15" r="1.2"/><circle cx="54.5" cy="15" r="1.2"/>
      </g>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">F_PANEL</text>
    </svg>`,
    cpu_fan: `<svg class="cable-svg-icon" viewBox="0 0 64 48">
      <path d="M7 34 C17 32, 23 21, 34 21" stroke="#0f172a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M7 34 C17 32, 23 21, 34 21" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>
      <rect x="36" y="10" width="3" height="6" rx="0.8" fill="#475569" stroke="#38bdf8" stroke-width="0.9"/>
      <rect x="49" y="10" width="3" height="6" rx="0.8" fill="#475569" stroke="#38bdf8" stroke-width="0.9"/>
      <rect x="33" y="15" width="25" height="14" rx="2" fill="#1e293b" stroke="#38bdf8" stroke-width="1.4"/>
      <g fill="#facc15">
        <rect x="36" y="20" width="3" height="4" rx="0.6"/><rect x="41" y="20" width="3" height="4" rx="0.6"/>
        <rect x="46" y="20" width="3" height="4" rx="0.6"/><rect x="51" y="20" width="3" height="4" rx="0.6"/>
      </g>
      <text x="32" y="45" font-size="7.3" font-weight="800" fill="#1e293b" text-anchor="middle">CPU_FAN</text>
    </svg>`,
    uefi_clock: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><circle cx="32" cy="22" r="15" fill="#0f2944" stroke="#38bdf8" stroke-width="2.5"/><path d="M32 13 V22 L39 26" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round" fill="none"/><text x="32" y="46" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">MAIN · RELOJ</text></svg>`,
    uefi_boot: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="13" y="8" width="38" height="9" rx="2" fill="#0284c7"/><rect x="13" y="20" width="38" height="8" rx="2" fill="#334155"/><rect x="13" y="31" width="38" height="7" rx="2" fill="#64748b"/><text x="32" y="14.5" font-size="6" font-weight="bold" fill="#ffffff" text-anchor="middle">1º USB · 2º NVMe</text><text x="32" y="46" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">BOOT ORDER</text></svg>`,
    uefi_security: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M32 6 L48 12 V23 C48 32 41 38 32 41 C23 38 16 32 16 23 V12 Z" fill="#14532d" stroke="#4ade80" stroke-width="2.2"/><path d="M26 23 L30 27 L39 18" stroke="#ffffff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="32" y="47" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">SECURITY</text></svg>`,
    uefi_virt: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="16" y="8" width="32" height="28" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="22" y="14" width="9" height="8" rx="1.5" fill="#0ea5e9"/><rect x="33" y="14" width="9" height="8" rx="1.5" fill="#38bdf8"/><rect x="22" y="24" width="20" height="6" rx="1.5" fill="#4ade80"/><text x="32" y="45" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">VT-x / AMD-V</text></svg>`,
    uefi_save: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="14" y="8" width="36" height="28" rx="5" fill="#15803d" stroke="#86efac" stroke-width="2"/><text x="32" y="26" font-size="13" font-weight="900" fill="#ffffff" text-anchor="middle">F10</text><text x="32" y="45" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">GUARDAR</text></svg>`,
    os_locale: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><circle cx="32" cy="21" r="14" fill="#0f2944" stroke="#38bdf8" stroke-width="2"/><ellipse cx="32" cy="21" rx="6.5" ry="14" fill="none" stroke="#7dd3fc" stroke-width="1.3"/><line x1="18" y1="21" x2="46" y2="21" stroke="#7dd3fc" stroke-width="1.3"/><line x1="21" y1="14" x2="43" y2="14" stroke="#7dd3fc" stroke-width="1"/><line x1="21" y1="28" x2="43" y2="28" stroke="#7dd3fc" stroke-width="1"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">IDIOMA / ES</text></svg>`,
    os_network: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="12" y="9" width="40" height="24" rx="4" fill="#1e293b" stroke="#0ea5e9" stroke-width="1.8"/><rect x="20" y="14" width="24" height="14" rx="2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/><circle cx="26" cy="21" r="2.2" fill="#22c55e"/><circle cx="32" cy="21" r="2.2" fill="#38bdf8"/><circle cx="38" cy="21" r="2.2" fill="#f59e0b"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">RED / IP</text></svg>`,
    os_software: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="14" y="8" width="16" height="14" rx="3" fill="#0284c7" stroke="#bae6fd" stroke-width="1.3"/><rect x="34" y="8" width="16" height="14" rx="3" fill="#0f766e" stroke="#99f6e4" stroke-width="1.3"/><rect x="14" y="24" width="16" height="12" rx="3" fill="#4f46e5" stroke="#c7d2fe" stroke-width="1.3"/><rect x="34" y="24" width="16" height="12" rx="3" fill="#d97706" stroke="#fde68a" stroke-width="1.3"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">SOFTWARE</text></svg>`,
    os_partitions: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="10" y="12" width="44" height="20" rx="4" fill="#0f172a" stroke="#94a3b8" stroke-width="1.8"/><rect x="13" y="16" width="7" height="12" rx="1.2" fill="#f59e0b"/><rect x="22" y="16" width="15" height="12" rx="1.2" fill="#0ea5e9"/><rect x="39" y="16" width="8" height="12" rx="1.2" fill="#22c55e"/><rect x="49" y="16" width="3" height="12" rx="1" fill="#a855f7"/><text x="32" y="45" font-size="7.1" font-weight="800" fill="#1e293b" text-anchor="middle">PARTICIONES</text></svg>`,
    os_account: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><circle cx="32" cy="16" r="7.5" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.5"/><path d="M18 35 C18 26, 46 26, 46 35" fill="#1e3a5f" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">CUENTA</text></svg>`,
    os_install: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="12" y="8" width="40" height="28" rx="5" fill="#15803d" stroke="#86efac" stroke-width="2"/><path d="M32 14 V26 M26 21 L32 27 L38 21" stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><line x1="23" y1="31" x2="41" y2="31" stroke="#bbf7d0" stroke-width="2.2" stroke-linecap="round"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">INSTALAR</text></svg>`,
    os_terminal: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="10" y="8" width="44" height="28" rx="4.5" fill="#0b111b" stroke="#38bdf8" stroke-width="2"/><path d="M18 18 L24 22 L18 26" fill="none" stroke="#4ade80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="27" y1="26" x2="38" y2="26" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/><text x="32" y="45" font-size="7.2" font-weight="800" fill="#1e293b" text-anchor="middle">TERMINAL</text></svg>`
  };

  PCSim.CABLE_ICONS = CABLE_ICONS;

  /**
   * Catálogo maestro de las 9 fases del simulador.
   * IMPORTANTE: si añades o renombras un `step.id`, actualiza también:
   *  1) `js/stage.js` (renderizado visual del componente/cable instalado),
   *  2) `js/learn-details.js` (ficha didáctica del Modo Aprender),
   *  3) `js/curriculum-andalucia.js` (mapeo a Criterios de Evaluación BOJA).
   */
  PCSim.PHASES = [
    {
      id: 'psu',
      number: 1,
      title: '1. FUENTE DE ALIMENTACIÓN',
      view: 'case_interior',
      summary: 'La fuente de alimentación (PSU) transforma la corriente alterna de la red en corriente continua regulada (+12V, +5V, +3.3V) para todos los componentes.',
      instructions: [
        'Selecciona la fuente de alimentación modular en la alfombrilla antiestática.',
        'Colócala en el compartimento inferior izquierdo de la caja y oriéntala correctamente (toma de corriente hacia la parte trasera y ventilador hacia la rejilla inferior).',
        'Asegura la fuente al chasis con los 4 tornillos traseros de fijación.'
      ],
      steps: [
        {
          id: 'psu_unit',
          label: 'Fuente de Alimentación (PSU)',
          shortLabel: 'Fuente PSU',
          img: 'assets/parts/psu.png?v=2',
          requires: [],
          target: { x: 29.0, y: 75.2, w: 14.8, h: 13.4, label: 'Bahía inferior PSU' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Ventilador abajo · Toma AC a la izquierda',
            caption: 'Alinea la fuente con el ventilador hacia la rejilla inferior y la toma trasera hacia la izquierda.'
          },
          successMsg: 'Fuente de alimentación asentada en el compartimento inferior con el flujo de aire correcto.'
        },
        {
          id: 'psu_screws',
          label: 'Tornillos de Fuente',
          shortLabel: 'Tornillos PSU',
          img: 'assets/parts/screws.png',
          requires: ['psu_unit'],
          sound: 'screw',
          target: { x: 27.0, y: 75.5, w: 4.0, h: 12.5, label: 'Orificios traseros PSU' },
          successMsg: 'Fuente de alimentación fijada firmemente al chasis con 4 tornillos.'
        }
      ]
    },
    {
      id: 'motherboard',
      number: 2,
      title: '2. PLACA BASE',
      view: 'motherboard_top',
      summary: 'Antes de introducir la placa base en la torre, es mucho más cómodo y seguro instalar fuera (sobre la mesa antiestática) la CPU, el SSD M.2 NVMe, los módulos RAM y el disipador.',
      instructions: [
        'Abre la palanca de retención del socket CPU (clic sobre el socket) o instala directamente el procesador alineando el triángulo dorado con la esquina inferior izquierda del socket.',
        'Cierra la palanca del socket para fijar la CPU.',
        'Instala el SSD M.2 NVMe en su ranura debajo del socket (alineando el conector M-key a la derecha) y fíjalo con su tornillo.',
        'Inserta los 2 módulos de RAM DDR5 en las ranuras recomendadas para Dual Channel (A2 y B2, las de color gris) alineando la muesca inferior.',
        'Aplica pasta térmica en el centro del procesador, coloca el disipador/ventilador y conecta su cable de 4 pines al cabezal CPU_FAN.'
      ],
      steps: [
        {
          id: 'cpu_chip',
          label: 'Procesador (CPU)',
          shortLabel: 'CPU',
          img: 'assets/parts/cpu.png',
          requires: [],
          target: { x: 45.8, y: 25.0, w: 10.0, h: 23.0, label: 'Socket CPU LGA' },
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Triángulo dorado ◢ abajo-izquierda',
            caption: 'Gira la CPU hasta que el triángulo dorado coincida con el pin 1 (esquina inferior izquierda del socket).'
          },
          successMsg: 'CPU colocada suavemente en el socket y palanca de retención cerrada con seguridad.'
        },
        {
          id: 'm2_ssd',
          label: 'SSD M.2 NVMe',
          shortLabel: 'SSD M.2',
          img: 'assets/parts/m2_ssd.png',
          requires: [],
          target: { x: 38.2, y: 51.6, w: 14.8, h: 7.2, label: 'Ranura M.2_1 NVMe' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Conector M-Key a la derecha →',
            caption: 'Orienta el SSD M.2 con los contactos dorados hacia el conector derecho y la muesca del tornillo a la izquierda.'
          },
          successMsg: 'SSD M.2 NVMe insertado en su ranura PCIe y asegurado con el microtornillo.'
        },
        {
          id: 'ram_1',
          label: 'Memoria RAM 1 (DDR5)',
          shortLabel: 'RAM DDR5 #1',
          img: 'assets/parts/ram.png?v=2',
          requires: [],
          ramSlotStep: true,
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 180,
            markerText: 'Contactos dorados y muesca alineados ↓',
            caption: 'Alinea la muesca descentrada de los contactos dorados de la memoria DDR5 con el saliente de la ranura.'
          },
          successMsg: 'Primer módulo DDR5 encajado hasta el clic de las pestañas laterales.'
        },
        {
          id: 'ram_2',
          label: 'Memoria RAM 2 (DDR5)',
          shortLabel: 'RAM DDR5 #2',
          img: 'assets/parts/ram.png?v=2',
          requires: ['ram_1'],
          ramSlotStep: true,
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 180,
            markerText: 'Contactos dorados y muesca alineados ↓',
            caption: 'Alinea la muesca descentrada del segundo módulo DDR5 antes de presionar.'
          },
          successMsg: 'Segundo módulo DDR5 instalado correctamente.'
        },
        {
          id: 'thermal_paste',
          label: 'Pasta Térmica',
          shortLabel: 'Pasta Térmica',
          img: 'assets/parts/thermal_paste.png',
          requires: ['cpu_chip'],
          target: { x: 46.8, y: 28.5, w: 7.8, h: 14.2, label: 'Centro del IHS de la CPU' },
          successMsg: 'Pequeña gota de pasta térmica aplicada en el centro del procesador para optimizar la transferencia de calor.'
        },
        {
          id: 'cpu_cooler',
          label: 'Disipador / Ventilador CPU',
          shortLabel: 'Disipador CPU',
          img: 'assets/parts/cooler.png',
          requires: ['thermal_paste'],
          target: { x: 42.6, y: 22.8, w: 16.0, h: 25.5, label: 'Anclajes del Disipador CPU' },
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Cable PWM hacia la derecha →',
            caption: 'Orienta el disipador de modo que el cable del ventilador quede cerca del cabezal CPU_FAN (arriba-derecha).'
          },
          successMsg: 'Disipador fijado uniformemente en cruz sobre el procesador.'
        },
        {
          id: 'cpu_fan_cable',
          label: 'Cable Ventilador CPU_FAN',
          shortLabel: 'Cable CPU_FAN',
          img: 'assets/parts/cable_sys_fan.png',
          svgIcon: CABLE_ICONS.cpu_fan,
          requires: ['cpu_cooler'],
          target: { x: 56.6, y: 14.5, w: 3.6, h: 5.5, label: 'Cabezal CPU_FAN (4 pines)' },
          successMsg: 'Cable PWM del disipador conectado al cabezal CPU_FAN de 4 pines.'
        }
      ]
    },
    {
      id: 'case_mobo',
      number: 3,
      title: '3. MONTAJE EN CAJA',
      view: 'case_interior',
      summary: 'Ahora trasladamos la placa base ensamblada al interior de la torre ATX. Recuerda un clásico fallo de taller: ¡nunca olvides colocar primero la chapa trasera I/O Shield!',
      instructions: [
        'Encaja la chapa metálica trasera (I/O Shield) desde el interior en el hueco rectangular trasero de la caja.',
        'Introduce con cuidado la placa base alineando los puertos traseros con el I/O Shield y los orificios con los separadores de latón (standoffs).',
        'Atornilla la placa base a los separadores del chasis.'
      ],
      steps: [
        {
          id: 'io_shield',
          label: 'Chapa Trasera (I/O Shield)',
          shortLabel: 'Chapa I/O',
          img: 'assets/parts/io_shield.png?v=2',
          requires: [],
          target: { x: 27.6, y: 19.5, w: 3.4, h: 21.5, label: 'Hueco trasero I/O Shield' },
          successMsg: 'Chapa trasera I/O encajada a presión en el chasis.'
        },
        {
          id: 'mobo_install',
          label: 'Placa Base Ensamblada',
          shortLabel: 'Placa Base',
          img: 'assets/parts/motherboard.png?v=2',
          requires: [], // En SMR/ASIR validamos dinámicamente si falta io_shield para dar feedback didáctico real
          target: { x: 29.8, y: 19.2, w: 24.8, h: 48.0, label: 'Separadores ATX de la bandeja' },
          align: {
            initialAngle: 270,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Puertos traseros hacia la izquierda ←',
            caption: 'Gira la placa base hasta que el bloque trasero de puertos I/O apunte hacia el lado izquierdo de la torre.'
          },
          successMsg: 'Placa base asentada sobre los separadores de latón ATX y alineada con el panel trasero.'
        },
        {
          id: 'mobo_screws',
          label: 'Tornillos de Placa Base',
          shortLabel: 'Tornillos Placa',
          img: 'assets/parts/screws.png',
          requires: ['mobo_install'],
          sound: 'screw',
          target: { x: 31.0, y: 20.5, w: 22.5, h: 45.0, label: 'Orificios de fijación ATX' },
          successMsg: 'Placa base atornillada firmemente sobre todos los separadores sin forzar el PCB.'
        }
      ]
    },
    {
      id: 'storage',
      number: 4,
      title: '4. ALMACENAMIENTO',
      view: 'case_interior',
      summary: 'Además del SSD M.2 NVMe principal para el sistema operativo, instalaremos una unidad SSD SATA de 2.5" adicional en el soporte lateral derecho del chasis.',
      instructions: [
        'Coloca el SSD SATA 2.5" en la bahía vertical derecha de la torre.',
        'Asegura la unidad de almacenamiento con sus tornillos de fijación.'
      ],
      steps: [
        {
          id: 'ssd_sata',
          label: 'SSD SATA 2.5"',
          shortLabel: 'SSD 2.5" SATA',
          img: 'assets/parts/ssd_sata.png',
          requires: [],
          target: { x: 58.2, y: 25.8, w: 7.0, h: 19.2, label: 'Soporte vertical SSD 2.5"' },
          align: {
            initialAngle: 0,
            correctAngle: 90,
            stepDeg: 90,
            markerText: 'Posición vertical · Conectores hacia abajo ↓',
            caption: 'Coloca el SSD 2.5" en vertical para encajarlo en el soporte lateral con los conectores SATA apuntando hacia abajo.'
          },
          successMsg: 'SSD SATA 2.5" encajado en la bandeja vertical derecha.'
        },
        {
          id: 'ssd_screws',
          label: 'Tornillos de SSD',
          shortLabel: 'Tornillos SSD',
          img: 'assets/parts/screws.png',
          requires: ['ssd_sata'],
          sound: 'screw',
          target: { x: 58.2, y: 25.8, w: 7.0, h: 19.2, label: 'Fijación SSD 2.5"' },
          successMsg: 'Unidad SSD 2.5" atornillada correctamente al chasis.'
        }
      ]
    },
    {
      id: 'gpu',
      number: 5,
      title: '5. TARJETA GRÁFICA',
      view: 'case_interior',
      summary: 'La tarjeta gráfica dedicada (GPU) se instala en la ranura PCI Express x16 principal (la superior reforzada en acero) para aprovechar el máximo ancho de banda directo a la CPU.',
      instructions: [
        'Selecciona la tarjeta gráfica de doble ventilador.',
        'Alinéala horizontalmente e insértala en la ranura PCIe x16 superior de la placa base hasta que el seguro lateral haga clic.',
        'Atornilla el soporte metálico de la GPU al chasis trasero izquierdo.'
      ],
      steps: [
        {
          id: 'gpu_card',
          label: 'Tarjeta Gráfica (GPU)',
          shortLabel: 'GPU PCIe x16',
          img: 'assets/parts/gpu.png',
          requires: [],
          target: { x: 28.4, y: 45.8, w: 22.8, h: 8.6, label: 'Ranura PCIe x16 superior' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            markerText: 'Salidas de vídeo a la izquierda ← · Pines PCIe abajo ↓',
            caption: 'Alinea la GPU con el soporte metálico de salidas hacia la parte trasera (izquierda) y el conector PCIe hacia la placa.'
          },
          successMsg: 'Tarjeta gráfica insertada a fondo en la ranura PCIe x16 reforzada.'
        },
        {
          id: 'gpu_screw',
          label: 'Tornillo de Tarjeta Gráfica',
          shortLabel: 'Tornillo GPU',
          img: 'assets/parts/screws.png',
          requires: ['gpu_card'],
          sound: 'screw',
          target: { x: 27.3, y: 46.5, w: 3.4, h: 7.2, label: 'Soporte trasero PCIe' },
          successMsg: 'Tarjeta gráfica atornillada al chasis para soportar su peso con seguridad.'
        }
      ]
    },
    {
      id: 'internal_cables',
      number: 6,
      title: '6. CABLEADO INTERNO',
      view: 'case_interior',
      summary: 'El cableado interno suministra energía desde la PSU y conecta los buses de datos y los botones frontales de la caja. Tómate tu tiempo para identificar cada cabezal en la placa base.',
      instructions: [
        'Conecta el cable principal ATX de 24 pines en el borde medio-derecho de la placa base.',
        'Conecta el cable de alimentación de CPU (EPS 8 pines / 4+4) en la esquina superior izquierda de la placa.',
        'Conecta el cable de alimentación PCIe 8 pines (6+2) al conector lateral de la tarjeta gráfica.',
        'Conecta la alimentación SATA (desde la fuente) y el cable de datos SATA (desde la placa) al SSD de 2.5".',
        'Conecta el cable del ventilador trasero de la caja al cabezal SYS_FAN.',
        'Conecta los cables del panel frontal: USB 3.0 (borde derecho), HD_AUDIO (esquina inferior izquierda) y F_PANEL (esquina inferior derecha).'
      ],
      steps: [
        {
          id: 'cable_atx24',
          label: 'Alimentación ATX 24 pines',
          shortLabel: 'ATX 24-pin',
          img: 'assets/parts/cable_atx24.png?v=2',
          requires: [],
          target: { x: 52.0, y: 31.2, w: 3.8, h: 9.2, label: 'Conector ATX 24-pin' },
          successMsg: 'Cable principal ATX de 24 pines encajado con su pestaña de seguridad.'
        },
        {
          id: 'cable_eps8',
          label: 'Alimentación CPU (EPS 8-pin)',
          shortLabel: 'CPU EPS 8-pin',
          img: 'assets/parts/cable_eps8.png',
          svgIcon: CABLE_ICONS.eps8,
          requires: [],
          target: { x: 33.8, y: 19.2, w: 4.5, h: 4.5, label: 'Conector CPU_PWR 8-pin' },
          successMsg: 'Cable EPS de 8 pines (4+4) conectado a la alimentación del procesador.'
        },
        {
          id: 'cable_pcie8',
          label: 'Alimentación GPU (PCIe 6+2)',
          shortLabel: 'GPU PCIe 8-pin',
          img: 'assets/parts/cable_pcie8.png',
          svgIcon: CABLE_ICONS.pcie8,
          requires: [],
          target: { x: 46.2, y: 47.0, w: 4.2, h: 5.2, label: 'Conector PCIe de la GPU' },
          successMsg: 'Alimentación auxiliar PCIe 8 pines conectada a la tarjeta gráfica.'
        },
        {
          id: 'cable_sata_pwr',
          label: 'Alimentación SATA (SSD)',
          shortLabel: 'SATA Power',
          img: 'assets/parts/cable_sata_pwr.png',
          svgIcon: CABLE_ICONS.sata_pwr,
          requires: [],
          target: { x: 59.0, y: 41.2, w: 4.5, h: 5.0, label: 'Alimentación SATA del SSD' },
          successMsg: 'Conector de alimentación SATA enchufado en la base del SSD 2.5".'
        },
        {
          id: 'cable_sata_data',
          label: 'Cable de Datos SATA',
          shortLabel: 'SATA Datos',
          img: 'assets/parts/cable_sata_data.png',
          svgIcon: CABLE_ICONS.sata_data,
          requires: [],
          target: { x: 52.2, y: 54.5, w: 4.0, h: 7.5, label: 'Puertos SATA de placa → SSD' },
          successMsg: 'Cable de datos SATA conectado entre la placa base (SATA6G_1) y el SSD.'
        },
        {
          id: 'cable_sys_fan',
          label: 'Ventilador de Caja (SYS_FAN)',
          shortLabel: 'SYS_FAN',
          img: 'assets/parts/cable_sys_fan.png',
          svgIcon: CABLE_ICONS.sys_fan,
          requires: [],
          target: { x: 34.8, y: 38.5, w: 4.0, h: 4.8, label: 'Cabezal SYS_FAN' },
          successMsg: 'Ventilador trasero de extracción conectado al cabezal SYS_FAN de la placa.'
        },
        {
          id: 'cable_usb3',
          label: 'Panel Frontal USB 3.0',
          shortLabel: 'USB 3.0 Frontal',
          img: 'assets/parts/cable_usb3.png',
          svgIcon: CABLE_ICONS.usb3,
          requires: [],
          target: { x: 52.0, y: 41.2, w: 3.8, h: 5.4, label: 'Cabezal interno USB 3.0' },
          successMsg: 'Conector interno de 19 pines USB 3.0 alineado por su muesca guía.'
        },
        {
          id: 'cable_hd_audio',
          label: 'Panel Frontal HD_AUDIO',
          shortLabel: 'HD_AUDIO',
          img: 'assets/parts/cable_hd_audio.png',
          svgIcon: CABLE_ICONS.hd_audio,
          requires: [],
          target: { x: 31.0, y: 63.2, w: 4.4, h: 4.4, label: 'Cabezal HD_AUDIO (inf. izq.)' },
          successMsg: 'Audio frontal (HD_AUDIO) conectado respetando el pin ciego de guía.'
        },
        {
          id: 'cable_fpanel',
          label: 'Panel Frontal (F_PANEL)',
          shortLabel: 'F_PANEL',
          img: 'assets/parts/cable_fpanel.png',
          svgIcon: CABLE_ICONS.fpanel,
          requires: [],
          fpanelStep: true,
          target: { x: 49.8, y: 63.2, w: 4.8, h: 4.4, label: 'Cabezal JFP1 / F_PANEL' },
          successMsg: 'Botones de encendido/reset y LEDs del panel frontal conectados correctamente.'
        }
      ]
    },
    {
      id: 'external',
      number: 7,
      title: '7. CIERRE Y CABLES EXTERNOS',
      view: 'case_interior', // Cambia dinámicamente a case_rear al cerrar el panel lateral
      summary: 'Cerramos la torre con su panel lateral de cristal templado, conectamos los periféricos en el panel trasero y realizamos el primer encendido para verificar el POST de la BIOS.',
      instructions: [
        'Coloca el panel lateral de cristal templado y fíjalo con sus tornillos.',
        'En la vista trasera, conecta el cable de vídeo DisplayPort a una salida de la tarjeta gráfica dedicada (NO a la placa base).',
        'Conecta el cable USB (teclado/ratón) y el cable de red Ethernet RJ-45.',
        'Como buena práctica de seguridad, conecta el cable de alimentación AC al final.',
        'Cambia el interruptor trasero de la fuente de 0 a I y pulsa "Encender PC (Entrar en UEFI)" para pasar a la Fase 8.'
      ],
      steps: [
        {
          id: 'side_panel',
          label: 'Panel Lateral Cristal Templado',
          shortLabel: 'Panel Lateral',
          img: 'assets/parts/side_panel.png',
          requires: [],
          subView: 'case_interior',
          target: { x: 27.6, y: 7.6, w: 42.0, h: 83.0, label: 'Lateral de la torre' },
          successMsg: 'Panel lateral de cristal templado colocado sobre el chasis.'
        },
        {
          id: 'panel_screws',
          label: 'Tornillos del Panel',
          shortLabel: 'Tornillos Panel',
          img: 'assets/parts/screws.png',
          requires: ['side_panel'],
          subView: 'case_interior',
          sound: 'screw',
          target: { x: 27.6, y: 7.6, w: 42.0, h: 83.0, label: 'Esquinas del panel lateral' },
          successMsg: 'Panel asegurado. Pasamos al panel trasero para conectar los cables externos.'
        },
        {
          id: 'ext_display',
          label: 'Cable Monitor (DisplayPort)',
          shortLabel: 'Monitor DP',
          img: 'assets/parts/cable_dp.png',
          requires: ['panel_screws'],
          subView: 'case_rear',
          target: { x: 43.2, y: 48.6, w: 9.8, h: 4.0, label: 'Salida DisplayPort / HDMI (GPU)' },
          trapTarget: { x: 41.2, y: 21.0, w: 3.4, h: 4.5, label: 'HDMI integrado en placa' },
          successMsg: 'Cable DisplayPort conectado correctamente a la salida de la tarjeta gráfica dedicada.'
        },
        {
          id: 'ext_usb',
          label: 'Teclado y Ratón (USB)',
          shortLabel: 'Periféricos USB',
          img: 'assets/parts/cable_usb.png',
          requires: ['panel_screws'],
          subView: 'case_rear',
          target: { x: 41.4, y: 26.5, w: 3.4, h: 8.2, label: 'Puertos USB-A traseros' },
          successMsg: 'Periféricos USB (teclado y ratón) conectados al panel trasero de la placa.'
        },
        {
          id: 'ext_ethernet',
          label: 'Cable de Red (RJ-45)',
          shortLabel: 'Ethernet RJ-45',
          img: 'assets/parts/cable_ethernet.png',
          requires: ['panel_screws'],
          subView: 'case_rear',
          target: { x: 43.2, y: 35.4, w: 3.2, h: 4.6, label: 'Puerto RJ-45 LAN' },
          successMsg: 'Cable Ethernet Cat6 encajado en el puerto RJ-45 hasta escuchar el clic.'
        },
        {
          id: 'ext_power',
          label: 'Cable de Alimentación AC',
          shortLabel: 'Cable Corriente',
          img: 'assets/parts/cable_power.png',
          requires: ['panel_screws'],
          subView: 'case_rear',
          target: { x: 42.6, y: 80.5, w: 4.4, h: 5.4, label: 'Toma AC IEC C14 (PSU)' },
          successMsg: 'Cable de alimentación conectado a la fuente. Ahora enciende el interruptor I/O de la PSU.'
        }
      ]
    },
    {
      id: 'uefi',
      number: 8,
      title: '8. CONFIGURACIÓN UEFI / BIOS',
      view: 'uefi_setup',
      isUefiPhase: true,
      summary: 'Tras el primer encendido del equipo montado, debemos entrar en la UEFI/BIOS para sincronizar el reloj del sistema, ajustar la secuencia de arranque, activar las medidas de seguridad y habilitar la virtualización por hardware.',
      instructions: [
        'Pestaña Main: ajusta la Fecha y la Hora actuales del sistema (la pila CMOS viene sin sincronizar).',
        'Pestaña Boot: configura el orden de arranque colocando el USB Instalador en 1ª posición y el SSD NVMe M.2 en 2ª posición (en ASIR desactiva también CSM / Legacy).',
        'Pestaña Security: activa Secure Boot (en SMR/ASIR activa también TPM 2.0 y establece una Contraseña de Administrador UEFI).',
        'Pestaña Advanced: activa la virtualización por hardware Intel VT-x / AMD-V (en ASIR activa también VT-d / IOMMU).',
        'Pulsa "F10 · Guardar cambios y salir" para validar la configuración y completar el arranque del sistema.'
      ],
      steps: [
        {
          id: 'uefi_datetime',
          label: 'Fecha y hora del sistema',
          shortLabel: 'Fecha y Hora',
          svgIcon: CABLE_ICONS.uefi_clock,
          uefiTab: 'main',
          requires: []
        },
        {
          id: 'uefi_boot',
          label: 'Secuencia de arranque (Boot)',
          shortLabel: 'Orden Boot',
          svgIcon: CABLE_ICONS.uefi_boot,
          uefiTab: 'boot',
          requires: []
        },
        {
          id: 'uefi_security',
          label: 'Seguridad UEFI (Secure Boot)',
          shortLabel: 'Seguridad',
          svgIcon: CABLE_ICONS.uefi_security,
          uefiTab: 'security',
          requires: []
        },
        {
          id: 'uefi_virtualization',
          label: 'Virtualización (VT-x / AMD-V)',
          shortLabel: 'Virtualización',
          svgIcon: CABLE_ICONS.uefi_virt,
          uefiTab: 'advanced',
          requires: []
        },
        {
          id: 'uefi_save',
          label: 'Guardar y salir (F10)',
          shortLabel: 'Guardar F10',
          svgIcon: CABLE_ICONS.uefi_save,
          uefiAction: 'save',
          requires: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization']
        }
      ]
    },
    {
      id: 'os_install',
      number: 9,
      title: '9. INSTALACIÓN DE SO-LINUX',
      view: 'os_install',
      isOsPhase: true,
      summary: 'El equipo ha arrancado desde el pendrive UEFI con el instalador de SO-Linux 24.04 LTS. Completa el asistente configurando idioma, red, software, particiones de disco y cuenta de usuario.',
      instructions: [
        'Idioma y teclado: selecciona Español (España), distribución de teclado Español (ES) y zona horaria Europe/Madrid.',
        'Red e Internet: configura la tarjeta cableada enp3s0 (DHCP en FPB/SMR; IPv4 estática válida con máscara, puerta de enlace y DNS en ASIR).',
        'Aplicaciones y software: selecciona el perfil de instalación y paquetes (en ASIR incluye OpenSSH Server y herramientas de administración/red).',
        'Particiones de disco: en FPB usa el modo guiado sobre el SSD NVMe; en SMR crea particiones manuales GPT (/boot/efi FAT32, / ext4 y swap); en ASIR añade además /home separada.',
        'Cuenta de usuario: define nombre, nombre de equipo (hostname), usuario en minúsculas y contraseña válida (robusta en ASIR) y lanza la instalación final.',
        'Arranque GRUB y Terminal: selecciona SO-Linux en el menú GRUB UEFI y ejecuta los comandos de verificación indicados (lsblk, ip a, free -h, systemctl status ssh, lscpu según nivel).'
      ],
      steps: [
        {
          id: 'os_locale',
          label: 'Idioma, teclado y zona horaria',
          shortLabel: 'Idioma / ES',
          svgIcon: CABLE_ICONS.os_locale,
          osStep: 'locale',
          requires: []
        },
        {
          id: 'os_network',
          label: 'Configuración de red (enp3s0)',
          shortLabel: 'Red / IP',
          svgIcon: CABLE_ICONS.os_network,
          osStep: 'network',
          requires: []
        },
        {
          id: 'os_software',
          label: 'Selección de aplicaciones y servicios',
          shortLabel: 'Software',
          svgIcon: CABLE_ICONS.os_software,
          osStep: 'software',
          requires: []
        },
        {
          id: 'os_partitions',
          label: 'Particionado de disco (GPT / UEFI)',
          shortLabel: 'Particiones',
          svgIcon: CABLE_ICONS.os_partitions,
          osStep: 'partitions',
          requires: []
        },
        {
          id: 'os_account',
          label: 'Cuenta de usuario y equipo',
          shortLabel: 'Cuenta',
          svgIcon: CABLE_ICONS.os_account,
          osStep: 'account',
          requires: []
        },
        {
          id: 'os_install',
          label: 'Resumen e instalación de SO-Linux',
          shortLabel: 'Instalar SO',
          svgIcon: CABLE_ICONS.os_install,
          osStep: 'summary',
          requires: ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account']
        },
        {
          id: 'os_verify',
          label: 'Arranque GRUB y verificación en terminal',
          shortLabel: 'GRUB / Shell',
          svgIcon: CABLE_ICONS.os_terminal,
          osStep: 'terminal',
          requires: ['os_install']
        }
      ]
    }
  ];

  /**
   * Coordenadas porcentuales de las 4 ranuras DIMM DDR5 sobre `stage_motherboard_top.jpg`.
   * Las ranuras marcadas con `dualRecommended: true` (A2 y B2, grises) son obligatorias
   * en SMR y ASIR cuando `PCSim.LEVELS[levelId].requireDualChannel === true`.
   */
  PCSim.RAM_SLOTS = [
    { id: 'A1', label: 'DIMM A1', color: 'black', x: 59.4, y: 14.8, w: 1.7, h: 44.8, dualRecommended: false },
    { id: 'A2', label: 'DIMM A2 (Dual)', color: 'gray', x: 61.15, y: 14.8, w: 1.7, h: 44.8, dualRecommended: true },
    { id: 'B1', label: 'DIMM B1', color: 'black', x: 62.95, y: 14.8, w: 1.7, h: 44.8, dualRecommended: false },
    { id: 'B2', label: 'DIMM B2 (Dual)', color: 'gray', x: 64.7, y: 14.8, w: 1.7, h: 44.8, dualRecommended: true }
  ];

  /**
   * Coordenadas porcentuales de los 4 zócalos DIMM DDR5 ECC primarios sobre `stage_server_mobo.jpg`.
   * Las ranuras azules `A1 (CPU1)` y `C1 (CPU2)` son obligatorias en SMR/ASIR para equilibrar
   * los nodos NUMA entre ambos procesadores (1 módulo por socket).
   */
  PCSim.SERVER_RAM_SLOTS = [
    { id: 'A1', label: 'CPU1 · Canal A (Azul)', color: 'blue', x: 28.1, y: 18.2, w: 2.2, h: 41.2, dualRecommended: true },
    { id: 'B1', label: 'CPU1 · Canal B (Sec.)', color: 'black', x: 46.5, y: 18.2, w: 2.2, h: 41.2, dualRecommended: false },
    { id: 'C1', label: 'CPU2 · Canal C (Azul)', color: 'blue', x: 53.0, y: 18.2, w: 2.2, h: 41.2, dualRecommended: true },
    { id: 'D1', label: 'CPU2 · Canal D (Sec.)', color: 'black', x: 72.8, y: 18.2, w: 2.2, h: 41.2, dualRecommended: false }
  ];

  /**
   * Fases y pasos del perfil Servidor Rack 2U (7 fases · 38 pasos totales).
   * Calibrados sobre `stage_server_mobo.jpg`, `stage_server_chassis.jpg` y `stage_server_io.jpg`.
   */
  PCSim.SERVER_PHASES = [
    {
      id: 'srv_mobo',
      number: 1,
      title: '1. PLACA DUAL-SOCKET SSI-EEB',
      view: 'server_mobo',
      summary: 'Preparamos la placa base de servidor en mesa antiestática instalando los dos procesadores Xeon/EPYC, memoria DDR5 ECC RDIMM equilibrada (NUMA), SSD M.2 de arranque y disipadores pasivos 2U.',
      instructions: [
        'Instala el Procesador #1 en el Socket izquierdo y el Procesador #2 en el Socket derecho alineando el triángulo dorado inferior izquierdo.',
        'Inserta los 2 módulos de memoria DDR5 ECC RDIMM: en SMR/ASIR repártelos en las ranuras azules de ambos sockets (CPU1 Canal A y CPU2 Canal C) para equilibrar NUMA.',
        'Instala el SSD M.2 NVMe de arranque/hipervisor en la ranura M.2_1.',
        'Aplica pasta térmica en ambos procesadores y monta los disipadores pasivos 2U de perfil bajo.'
      ],
      steps: [
        {
          id: 'srv_cpu_1',
          label: 'Procesador Servidor #1 (Socket 1)',
          shortLabel: 'CPU 1 Xeon',
          img: 'assets/parts/server_cpu.png',
          requires: [],
          target: { x: 33.4, y: 24.8, w: 11.6, h: 30.2, label: 'Socket LGA CPU 1' },
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Alinea la marca triangular dorada del bastidor con la esquina inferior izquierda del Socket 1.'
          },
          successMsg: 'Procesador de servidor #1 asentado en el Socket 1 y fijado con su bastidor LGA.'
        },
        {
          id: 'srv_cpu_2',
          label: 'Procesador Servidor #2 (Socket 2)',
          shortLabel: 'CPU 2 Xeon',
          img: 'assets/parts/server_cpu.png',
          requires: [],
          target: { x: 58.1, y: 24.8, w: 11.6, h: 30.2, label: 'Socket LGA CPU 2' },
          align: {
            initialAngle: 270,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Orienta el segundo procesador con su triángulo de referencia igual que el Socket 1.'
          },
          successMsg: 'Procesador de servidor #2 instalado en el Socket 2. Arquitectura Dual-Socket lista.'
        },
        {
          id: 'srv_ram_ecc_1',
          label: 'RAM DDR5 ECC RDIMM #1 (32 GB)',
          shortLabel: 'ECC RDIMM 1',
          img: 'assets/parts/server_ram_ecc.png',
          requires: [],
          ramSlotStep: true,
          align: {
            initialAngle: 0,
            correctAngle: 90,
            stepDeg: 90,
            cue: 'Gira el módulo ECC 90° en vertical haciendo coincidir su muesca DDR5 con la ranura azul.'
          },
          successMsg: 'Módulo DDR5 ECC RDIMM #1 bloqueado con corrección de errores de memoria activa.'
        },
        {
          id: 'srv_ram_ecc_2',
          label: 'RAM DDR5 ECC RDIMM #2 (32 GB)',
          shortLabel: 'ECC RDIMM 2',
          img: 'assets/parts/server_ram_ecc.png',
          requires: ['srv_ram_ecc_1'],
          ramSlotStep: true,
          align: {
            initialAngle: 180,
            correctAngle: 90,
            stepDeg: 90,
            cue: 'Orienta el segundo módulo RDIMM en vertical para equilibrar el segundo nodo NUMA.'
          },
          successMsg: '64 GB DDR5 ECC RDIMM instalados en configuración equilibrada Dual-CPU.'
        },
        {
          id: 'srv_m2_boot',
          label: 'SSD M.2 NVMe Arranque / SO',
          shortLabel: 'M.2 Boot',
          img: 'assets/parts/m2_ssd.png',
          requires: [],
          target: { x: 32.8, y: 66.2, w: 15.6, h: 6.0, label: 'Ranura M.2_1 NVMe (Arranque)' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Los contactos dorados M-Key deben apuntar hacia el conector derecho de la ranura M.2.'
          },
          successMsg: 'SSD M.2 NVMe de arranque instalado y fijado sobre el separador de la placa.'
        },
        {
          id: 'srv_paste',
          label: 'Pasta Térmica (Dual-CPU)',
          shortLabel: 'Pasta Dual',
          img: 'assets/parts/thermal_paste.png',
          requires: ['srv_cpu_1', 'srv_cpu_2'],
          target: { x: 33.4, y: 24.8, w: 11.6, h: 30.2, label: 'IHS CPU 1 (aplica a ambos)' },
          extraTargets: [
            { x: 58.1, y: 24.8, w: 11.6, h: 30.2, label: 'IHS CPU 2' }
          ],
          successMsg: 'Pasta térmica de alta conductividad aplicada uniformemente sobre ambos IHS.'
        },
        {
          id: 'srv_heatsinks',
          label: 'Disipadores Pasivos 2U (x2)',
          shortLabel: 'Disipadores 2U',
          img: 'assets/parts/server_heatsink.png',
          requires: ['srv_paste'],
          target: { x: 32.2, y: 24.0, w: 13.8, h: 31.8, label: 'Anclaje Disipador CPU 1' },
          extraTargets: [
            { x: 57.0, y: 24.0, w: 13.8, h: 31.8, label: 'Anclaje Disipador CPU 2' }
          ],
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Las aletas paralelas deben quedar alineadas con el túnel de aire frontal → trasero.'
          },
          successMsg: 'Disipadores pasivos 2U atornillados en cruz. Placa lista para montar en el chasis Rack.'
        }
      ]
    },
    {
      id: 'srv_chassis',
      number: 2,
      title: '2. CHASIS RACK 2U Y VENTILACIÓN',
      view: 'server_chassis',
      summary: 'Montamos la placa SSI-EEB ensamblada en el chasis Rack 2U, la aseguramos sobre los separadores de latón, insertamos el muro intermedio de 4 ventiladores hot-swap y colocamos el deflector de aire.',
      instructions: [
        'Coloca la placa Dual-Socket sobre los separadores de latón del chasis orientando su panel I/O hacia la parte trasera derecha.',
        'Asegura la placa con los 10 tornillos de servidor.',
        'Encaja el muro intermedio de 4 ventiladores Hot-Swap (refrigeración redundante N+1).',
        'Coloca el deflector de aire (Air Shroud) sobre los procesadores y módulos ECC para canalizar el túnel de aire.'
      ],
      steps: [
        {
          id: 'srv_mobo_install',
          label: 'Placa SSI-EEB Ensamblada',
          shortLabel: 'Placa SSI-EEB',
          img: 'assets/parts/server_mobo.png',
          requires: [],
          target: { x: 44.8, y: 18.6, w: 25.0, h: 62.5, label: 'Bandeja SSI-EEB (separadores)' },
          align: {
            initialAngle: 90,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Orienta el bloque I/O trasero de la placa hacia el fondo derecho del chasis Rack 2U.'
          },
          successMsg: 'Placa base Dual-Socket asentada sobre los separadores metálicos del chasis 2U.'
        },
        {
          id: 'srv_mobo_screws',
          label: 'Tornillos Placa SSI-EEB (x10)',
          shortLabel: 'Tornillos Placa',
          img: 'assets/parts/screws.png',
          requires: ['srv_mobo_install'],
          sound: 'screw',
          target: { x: 44.8, y: 18.6, w: 25.0, h: 62.5, label: 'Puntos de atornillado SSI-EEB' },
          successMsg: 'Placa base fijada firmemente con los 10 tornillos y toma de tierra al chasis.'
        },
        {
          id: 'srv_fan_wall',
          label: 'Muro 4 Ventiladores Hot-Swap',
          shortLabel: 'Ventiladores N+1',
          img: 'assets/parts/server_fan_wall.png',
          requires: [],
          target: { x: 34.1, y: 16.5, w: 10.0, h: 67.3, label: 'Jaula central de ventiladores (4 módulos)' },
          successMsg: 'Muro de 4 ventiladores Hot-Swap N+1 encajado en sus conectores blind-mate.'
        },
        {
          id: 'srv_air_shroud',
          label: 'Deflector de Aire (Air Shroud)',
          shortLabel: 'Air Shroud',
          img: 'assets/parts/server_air_shroud.png',
          requires: ['srv_mobo_screws', 'srv_fan_wall'],
          target: { x: 46.8, y: 26.5, w: 21.0, h: 38.0, label: 'Zona CPUs / RAM (túnel térmico)' },
          successMsg: 'Deflector de aire encajado: canaliza el flujo frío desde los ventiladores a través de los disipadores 2U.'
        }
      ]
    },
    {
      id: 'srv_expansion',
      number: 3,
      title: '3. RISERS PCIe Y CABLEADO INTERNO',
      view: 'server_chassis',
      summary: 'Instalamos las tarjetas de expansión en los risers horizontales (Controladora Hardware RAID y Dual 10GbE) y tendemos los cables internos Mini-SAS HD y de distribución de potencia PDB.',
      instructions: [
        'Inserta la tarjeta controladora Hardware RAID / HBA en el Riser PCIe 1 (zona trasera inferior).',
        'Inserta la tarjeta de red Dual 10GbE SFP+ en el Riser PCIe 2.',
        'Conecta el cable Mini-SAS HD desde la tarjeta RAID hasta el backplane frontal de discos.',
        'Conecta el mazo de alimentación desde la placa distribuidora (PDB) hacia la placa base y el backplane.'
      ],
      steps: [
        {
          id: 'srv_raid_card',
          label: 'Controladora Hardware RAID / HBA',
          shortLabel: 'Tarjeta RAID',
          img: 'assets/parts/server_raid_card.png?v=2',
          requires: [],
          target: { x: 70.4, y: 64.4, w: 17.6, h: 8.4, label: 'Riser PCIe 1 (RAID / HBA)' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'El bracket metálico debe quedar hacia la trasera derecha y los puertos Mini-SAS hacia el interior.'
          },
          successMsg: 'Controladora Hardware RAID/HBA PCIe x8 instalada en el Riser 1.'
        },
        {
          id: 'srv_nic_10g',
          label: 'Tarjeta de Red Dual 10GbE SFP+',
          shortLabel: 'NIC Dual 10G',
          img: 'assets/parts/server_nic_10g.png?v=2',
          requires: [],
          target: { x: 70.4, y: 73.2, w: 17.6, h: 8.4, label: 'Riser PCIe 2 (Red Dual 10GbE)' },
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 90,
            cue: 'Alinea las jaulas SFP+ con la salida trasera del Riser 2.'
          },
          successMsg: 'Tarjeta Dual 10GbE SFP+ instalada para enlaces troncales de red y teaming.'
        },
        {
          id: 'srv_cable_sas',
          label: 'Cable Mini-SAS HD (SFF-8643)',
          shortLabel: 'Mini-SAS HD',
          img: 'assets/parts/server_cable_sas.png',
          requires: ['srv_raid_card'],
          target: { x: 26.8, y: 40.0, w: 4.0, h: 24.0, label: 'Backplane SAS frontal (SFF-8643)' },
          successMsg: 'Cable Mini-SAS HD acoplado entre la controladora RAID y el backplane frontal (4 líneas 12 Gb/s).'
        },
        {
          id: 'srv_cable_pdb',
          label: 'Mazo Alimentación PDB (24p + 2×EPS)',
          shortLabel: 'Alimentación PDB',
          img: 'assets/parts/cable_atx24.png',
          requires: [],
          target: { x: 64.0, y: 20.0, w: 6.4, h: 20.0, label: 'Cabezal de potencia placa / PDB' },
          successMsg: 'Cableado interno PDB (ATX 24p + doble EPS 8p CPU + energía backplane) conectado.'
        }
      ]
    },
    {
      id: 'srv_hotswap',
      number: 4,
      title: '4. HOT-SWAP Y FUENTES 1+1',
      view: 'server_io',
      summary: 'Con el servidor montado, deslizamos las 4 unidades empresariales SAS/NVMe en sus bahías frontales Hot-Swap para el array RAID e insertamos los 2 módulos de fuente redundante 80 Plus Platinum.',
      instructions: [
        'Inserta los 4 discos empresariales en sus caddies Hot-Swap (Bahías 0 a 3 en el panel frontal superior) cerrando su pestillo naranja/azul.',
        'Desliza el Módulo PSU Redundante #1 (800 W 80 Plus Platinum) en la Bahía PSU 1 (panel trasero inferior izquierdo).',
        'Desliza el Módulo PSU Redundante #2 en la Bahía PSU 2 para garantizar tolerancia a fallos 1+1.'
      ],
      steps: [
        {
          id: 'srv_hdd_1',
          label: 'Disco SAS/NVMe 2 TB (Bahía 0)',
          shortLabel: 'Disco Bahía 0',
          img: 'assets/parts/server_hdd_caddy.png',
          requires: [],
          target: { x: 10.4, y: 22.0, w: 19.3, h: 21.0, label: 'Bahía Hot-Swap 0' },
          successMsg: 'Disco empresarial #1 encajado en la Bahía Hot-Swap 0 (miembro RAID).'
        },
        {
          id: 'srv_hdd_2',
          label: 'Disco SAS/NVMe 2 TB (Bahía 1)',
          shortLabel: 'Disco Bahía 1',
          img: 'assets/parts/server_hdd_caddy.png',
          requires: [],
          target: { x: 30.3, y: 22.0, w: 19.4, h: 21.0, label: 'Bahía Hot-Swap 1' },
          successMsg: 'Disco empresarial #2 encajado en la Bahía Hot-Swap 1.'
        },
        {
          id: 'srv_hdd_3',
          label: 'Disco SAS/NVMe 2 TB (Bahía 2)',
          shortLabel: 'Disco Bahía 2',
          img: 'assets/parts/server_hdd_caddy.png',
          requires: [],
          target: { x: 50.3, y: 22.0, w: 19.4, h: 21.0, label: 'Bahía Hot-Swap 2' },
          successMsg: 'Disco empresarial #3 encajado en la Bahía Hot-Swap 2.'
        },
        {
          id: 'srv_hdd_4',
          label: 'Disco SAS/NVMe 2 TB (Bahía 3)',
          shortLabel: 'Disco Bahía 3',
          img: 'assets/parts/server_hdd_caddy.png',
          requires: [],
          target: { x: 70.3, y: 22.0, w: 19.3, h: 21.0, label: 'Bahía Hot-Swap 3' },
          successMsg: '4 discos Hot-Swap instalados: array de 4×2 TB listo para configurar RAID 5 o RAID 10.'
        },
        {
          id: 'srv_psu_1',
          label: 'Fuente Redundante 800W #1 (CRPS)',
          shortLabel: 'PSU Hot-Swap 1',
          img: 'assets/parts/server_psu_redundant.png',
          requires: [],
          target: { x: 9.9, y: 56.2, w: 12.6, h: 22.6, label: 'Bahía PSU 1 (Trasera izq.)' },
          successMsg: 'Módulo PSU Redundante #1 (80 Plus Platinum) bloqueado en la Bahía 1.'
        },
        {
          id: 'srv_psu_2',
          label: 'Fuente Redundante 800W #2 (1+1)',
          shortLabel: 'PSU Hot-Swap 2',
          img: 'assets/parts/server_psu_redundant.png',
          requires: [],
          target: { x: 22.9, y: 56.2, w: 12.6, h: 22.6, label: 'Bahía PSU 2 (Redundancia 1+1)' },
          successMsg: 'Módulo PSU Redundante #2 instalado. Redundancia eléctrica 1+1 activa ante fallos.'
        }
      ]
    },
    {
      id: 'srv_cpd',
      number: 5,
      title: '5. CIERRE 2U Y CABLEADO CPD',
      view: 'server_chassis',
      summary: 'Cerramos la tapa superior del chasis Rack 2U para sellar el túnel de presión térmica, conectamos la gestión remota BMC/IPMI, el doble enlace de red y las dos líneas eléctricas a PDU distintas.',
      instructions: [
        'Coloca la tapa metálica superior del servidor 2U (pestillo azul) para cerrar el túnel de refrigeración.',
        'En el panel trasero, conecta el cable dedicado al puerto BMC / IPMI (marco azul/rojo) para administración fuera de banda.',
        'Conecta el doble enlace Ethernet LAN 1 + LAN 2 (teaming/bonding).',
        'Conecta los 2 cables de corriente IEC C13 a PSU 1 (PDU A) y PSU 2 (PDU B) como buena práctica de redundancia eléctrica.',
        'Pulsa el botón Power del panel frontal superior para arrancar el servidor y entrar en UEFI / RAID / BMC.'
      ],
      steps: [
        {
          id: 'srv_top_cover',
          label: 'Tapa Superior Chasis Rack 2U',
          shortLabel: 'Tapa 2U',
          img: 'assets/parts/server_top_cover.png',
          requires: [],
          subView: 'server_chassis',
          target: { x: 12.8, y: 14.2, w: 77.6, h: 71.8, label: 'Chasis Rack 2U (cierre túnel térmico)' },
          successMsg: 'Tapa superior 2U bloqueada. Pasamos a los paneles externos para el cableado de CPD.'
        },
        {
          id: 'srv_ext_bmc',
          label: 'Cable Gestión Remota BMC / IPMI',
          shortLabel: 'BMC / IPMI',
          img: 'assets/parts/cable_ethernet.png',
          requires: ['srv_top_cover'],
          subView: 'server_io',
          target: { x: 57.2, y: 70.0, w: 4.3, h: 7.2, label: 'Puerto dedicado BMC / IPMI (marco azul/rojo)' },
          successMsg: 'Gestión fuera de banda BMC/IPMI conectada (permite consola KVM y control eléctrico remoto).'
        },
        {
          id: 'srv_ext_lan',
          label: 'Doble Enlace Red LAN (Bonding)',
          shortLabel: 'LAN 1+2 Bond',
          img: 'assets/parts/cable_ethernet.png',
          requires: ['srv_top_cover'],
          subView: 'server_io',
          target: { x: 49.8, y: 70.0, w: 7.4, h: 7.2, label: 'Puertos LAN 1 y LAN 2 (Teaming)' },
          successMsg: 'Doble enlace de red conectado en LAN 1 + LAN 2 para tolerancia a fallos (LACP/Bonding).'
        },
        {
          id: 'srv_ext_ac_a',
          label: 'Cable AC IEC C13 — PDU A (PSU 1)',
          shortLabel: 'AC → PDU A',
          img: 'assets/parts/cable_power.png',
          requires: ['srv_top_cover'],
          subView: 'server_io',
          target: { x: 13.8, y: 68.5, w: 6.4, h: 8.0, label: 'Toma IEC C14 — PSU 1 (PDU A)' },
          successMsg: 'PSU 1 alimentada desde la rama eléctrica PDU A (LED verde standby activo).'
        },
        {
          id: 'srv_ext_ac_b',
          label: 'Cable AC IEC C13 — PDU B (PSU 2)',
          shortLabel: 'AC → PDU B',
          img: 'assets/parts/cable_power.png',
          requires: ['srv_top_cover'],
          subView: 'server_io',
          target: { x: 26.8, y: 68.5, w: 6.4, h: 8.0, label: 'Toma IEC C14 — PSU 2 (PDU B)' },
          successMsg: 'PSU 2 alimentada desde PDU B independiente. ¡Pulsa el botón Power frontal para encender el servidor!'
        }
      ]
    },
    {
      id: 'uefi',
      number: 6,
      title: '6. UEFI, RAID HARDWARE Y BMC',
      view: 'uefi_setup',
      isUefiPhase: true,
      summary: 'En el firmware del Servidor Rack 2U configuramos fecha/hora, orden de arranque UEFI y volumen RAID Hardware sobre los 4 discos hot-swap, la IP de gestión BMC/IPMI, seguridad (Secure Boot/TPM) y virtualización VT-x/VT-d.',
      instructions: [
        'Pestaña Main: ajusta la Fecha y la Hora del servidor (crítico para logs y certificados).',
        'Pestaña Boot / RAID: coloca USB en 1ª posición, NVMe en 2ª y selecciona el nivel RAID Hardware (RAID 5 o RAID 10) para los 4 discos hot-swap.',
        'Pestaña Security / BMC: activa Secure Boot, configura la IP estática de gestión remota BMC/IPMI (ej. 10.10.0.50) y clave de administrador.',
        'Pestaña Advanced: habilita VT-x / AMD-V (y VT-d / IOMMU en ASIR para passthrough de tarjetas PCIe).',
        'Pulsa "F10 · Guardar cambios y salir" para arrancar el instalador de SO-Linux Server.'
      ],
      steps: [
        {
          id: 'uefi_datetime',
          label: 'Fecha y hora del servidor',
          shortLabel: 'Fecha y Hora',
          svgIcon: CABLE_ICONS.uefi_clock,
          uefiTab: 'main',
          requires: []
        },
        {
          id: 'uefi_boot',
          label: 'Arranque UEFI y Array RAID (4×2 TB)',
          shortLabel: 'Boot + RAID',
          svgIcon: CABLE_ICONS.uefi_boot,
          uefiTab: 'boot',
          requires: []
        },
        {
          id: 'uefi_security',
          label: 'Seguridad UEFI y Red BMC / IPMI',
          shortLabel: 'Seg. + BMC',
          svgIcon: CABLE_ICONS.uefi_security,
          uefiTab: 'security',
          requires: []
        },
        {
          id: 'uefi_virtualization',
          label: 'Virtualización (VT-x / VT-d IOMMU)',
          shortLabel: 'Virtualización',
          svgIcon: CABLE_ICONS.uefi_virt,
          uefiTab: 'advanced',
          requires: []
        },
        {
          id: 'uefi_save',
          label: 'Guardar y salir (F10)',
          shortLabel: 'Guardar F10',
          svgIcon: CABLE_ICONS.uefi_save,
          uefiAction: 'save',
          requires: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization']
        }
      ]
    },
    {
      id: 'os_install',
      number: 7,
      title: '7. INSTALACIÓN SO-LINUX SERVER',
      view: 'os_install',
      isOsPhase: true,
      summary: 'El Servidor Rack 2U ha arrancado el instalador de SO-Linux Server 24.04 LTS detectando el SSD M.2 NVMe y el volumen RAID Hardware. Completa red, servicios de servidor, particionado GPT, cuenta y terminal.',
      instructions: [
        'Idioma y teclado: Español (España) y zona horaria Europe/Madrid.',
        'Red del servidor: configura la interfaz (en ASIR asigna IPv4 estática válida).',
        'Perfil de software: selecciona perfil Servidor con OpenSSH Server y utilidades de administración.',
        'Particionado GPT: configura particiones sobre el NVMe (o LVM/LUKS en ASIR) manteniendo el volumen RAID de datos.',
        'Cuenta y terminal: crea la cuenta de administrador, arranca GRUB UEFI y ejecuta los comandos de verificación.'
      ],
      steps: [
        {
          id: 'os_locale',
          label: 'Idioma, teclado y zona horaria',
          shortLabel: 'Idioma / ES',
          svgIcon: CABLE_ICONS.os_locale,
          osStep: 'locale',
          requires: []
        },
        {
          id: 'os_network',
          label: 'Configuración de red del servidor',
          shortLabel: 'Red / IP',
          svgIcon: CABLE_ICONS.os_network,
          osStep: 'network',
          requires: []
        },
        {
          id: 'os_software',
          label: 'Perfil Servidor y servicios (SSH/KVM)',
          shortLabel: 'Servicios',
          svgIcon: CABLE_ICONS.os_software,
          osStep: 'software',
          requires: []
        },
        {
          id: 'os_partitions',
          label: 'Particionado GPT (NVMe + Array RAID)',
          shortLabel: 'Particiones',
          svgIcon: CABLE_ICONS.os_partitions,
          osStep: 'partitions',
          requires: []
        },
        {
          id: 'os_account',
          label: 'Cuenta de administrador y hostname',
          shortLabel: 'Cuenta',
          svgIcon: CABLE_ICONS.os_account,
          osStep: 'account',
          requires: []
        },
        {
          id: 'os_install',
          label: 'Resumen e instalación SO-Linux Server',
          shortLabel: 'Instalar SO',
          svgIcon: CABLE_ICONS.os_install,
          osStep: 'summary',
          requires: ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account']
        },
        {
          id: 'os_verify',
          label: 'Arranque GRUB y terminal de servidor',
          shortLabel: 'GRUB / Shell',
          svgIcon: CABLE_ICONS.os_terminal,
          osStep: 'terminal',
          requires: ['os_install']
        }
      ]
    }
  ];

  PCSim.EQUIPMENT_PHASES = {
    pc: PCSim.PHASES,
    server: PCSim.SERVER_PHASES
  };

  PCSim.getPhases = function getPhases(equipmentId) {
    if (equipmentId === 'phone' && PCSim.PHONE_PHASES) return PCSim.PHONE_PHASES;
    return (equipmentId === 'server') ? PCSim.SERVER_PHASES : PCSim.PHASES;
  };

  PCSim.getRamSlots = function getRamSlots(equipmentId) {
    return (equipmentId === 'server') ? PCSim.SERVER_RAM_SLOTS : PCSim.RAM_SLOTS;
  };
})(window);
