/* Definición completa de las 7 fases modernas de montaje de PC */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /* Iconos SVG limpios para cables internos en la alfombrilla */
  const CABLE_ICONS = {
    eps8: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M8 38 C16 14, 34 12, 44 20" stroke="#1e293b" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="38" y="14" width="18" height="16" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="1.5"/><g fill="#facc15"><rect x="41" y="17" width="2.5" height="4"/><rect x="45" y="17" width="2.5" height="4"/><rect x="49" y="17" width="2.5" height="4"/><rect x="41" y="23" width="2.5" height="4"/><rect x="45" y="23" width="2.5" height="4"/><rect x="49" y="23" width="2.5" height="4"/></g><text x="32" y="45" font-size="8" font-weight="bold" fill="#334155" text-anchor="middle">EPS 4+4</text></svg>`,
    pcie8: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 38 C18 22, 30 22, 42 22" stroke="#1e293b" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="38" y="13" width="18" height="17" rx="2" fill="#0f172a" stroke="#0ea5e9" stroke-width="1.5"/><text x="47" y="24" font-size="6.5" font-weight="bold" fill="#7dd3fc" text-anchor="middle">PCIe</text><text x="32" y="45" font-size="8" font-weight="bold" fill="#334155" text-anchor="middle">GPU 6+2</text></svg>`,
    sata_pwr: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M8 24 L32 24" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/><path d="M30 14 L54 14 L54 32 L30 32 Z" fill="#0f172a" stroke="#94a3b8" stroke-width="1.5"/><path d="M36 20 L49 20 L49 26 L44 26 L44 23 L36 23 Z" fill="#f59e0b"/><text x="32" y="44" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">SATA PWR</text></svg>`,
    sata_data: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 34 C14 14, 46 14, 52 30" stroke="#dc2626" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="6" y="28" width="10" height="10" rx="1.5" fill="#111827"/><rect x="46" y="25" width="10" height="10" rx="1.5" fill="#111827"/><text x="32" y="45" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">SATA DATOS</text></svg>`,
    sys_fan: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 34 C20 26, 26 20, 38 20" stroke="#334155" stroke-width="3.5" fill="none"/><rect x="36" y="13" width="16" height="14" rx="2" fill="#0f172a" stroke="#94a3b8" stroke-width="1.5"/><circle cx="40" cy="20" r="1.5" fill="#e2e8f0"/><circle cx="44" cy="20" r="1.5" fill="#e2e8f0"/><circle cx="48" cy="20" r="1.5" fill="#e2e8f0"/><text x="32" y="44" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">SYS_FAN</text></svg>`,
    usb3: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 34 C18 20, 28 20, 36 20" stroke="#1e3a8a" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="34" y="12" width="20" height="17" rx="2" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1.5"/><text x="44" y="23" font-size="6.5" font-weight="bold" fill="#ffffff" text-anchor="middle">USB3</text><text x="32" y="44" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">USB 3.0</text></svg>`,
    hd_audio: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 34 C18 22, 28 22, 36 22" stroke="#334155" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="35" y="13" width="19" height="16" rx="2" fill="#111827" stroke="#22c55e" stroke-width="1.5"/><text x="44.5" y="23" font-size="5.5" font-weight="bold" fill="#86efac" text-anchor="middle">AUDIO</text><text x="32" y="44" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">HD_AUDIO</text></svg>`,
    fpanel: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 36 L26 22 M14 38 L32 22 M20 38 L38 22 M26 38 L44 22" stroke="#475569" stroke-width="2.5"/><rect x="24" y="12" width="9" height="12" rx="1" fill="#16a34a"/><rect x="34" y="12" width="9" height="12" rx="1" fill="#dc2626"/><rect x="44" y="12" width="9" height="12" rx="1" fill="#2563eb"/><text x="32" y="45" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">F_PANEL</text></svg>`,
    cpu_fan: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M10 32 C22 30, 28 20, 38 20" stroke="#0f172a" stroke-width="3.5" fill="none"/><rect x="36" y="13" width="18" height="14" rx="2" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/><text x="45" y="22" font-size="6" font-weight="bold" fill="#7dd3fc" text-anchor="middle">4-PIN</text><text x="32" y="44" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">CPU_FAN</text></svg>`,
    uefi_clock: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><circle cx="32" cy="22" r="15" fill="#0f2944" stroke="#38bdf8" stroke-width="2.5"/><path d="M32 13 V22 L39 26" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round" fill="none"/><text x="32" y="46" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">MAIN · RELOJ</text></svg>`,
    uefi_boot: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="13" y="8" width="38" height="9" rx="2" fill="#0284c7"/><rect x="13" y="20" width="38" height="8" rx="2" fill="#334155"/><rect x="13" y="31" width="38" height="7" rx="2" fill="#64748b"/><text x="32" y="14.5" font-size="6" font-weight="bold" fill="#ffffff" text-anchor="middle">1º USB · 2º NVMe</text><text x="32" y="46" font-size="7.5" font-weight="bold" fill="#334155" text-anchor="middle">BOOT ORDER</text></svg>`,
    uefi_security: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><path d="M32 6 L48 12 V23 C48 32 41 38 32 41 C23 38 16 32 16 23 V12 Z" fill="#14532d" stroke="#4ade80" stroke-width="2.2"/><path d="M26 23 L30 27 L39 18" stroke="#ffffff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="32" y="47" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">SECURITY</text></svg>`,
    uefi_virt: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="16" y="8" width="32" height="28" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="22" y="14" width="9" height="8" rx="1.5" fill="#0ea5e9"/><rect x="33" y="14" width="9" height="8" rx="1.5" fill="#38bdf8"/><rect x="22" y="24" width="20" height="6" rx="1.5" fill="#4ade80"/><text x="32" y="45" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">VT-x / AMD-V</text></svg>`,
    uefi_save: `<svg class="cable-svg-icon" viewBox="0 0 64 48"><rect x="14" y="8" width="36" height="28" rx="5" fill="#15803d" stroke="#86efac" stroke-width="2"/><text x="32" y="26" font-size="13" font-weight="900" fill="#ffffff" text-anchor="middle">F10</text><text x="32" y="45" font-size="7.2" font-weight="bold" fill="#334155" text-anchor="middle">GUARDAR</text></svg>`
  };

  PCSim.CABLE_ICONS = CABLE_ICONS;

  /* 7 Fases completas con sus pasos, hotspots y dependencias */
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
          img: 'assets/parts/io_shield.png',
          requires: [],
          target: { x: 27.6, y: 19.5, w: 3.4, h: 21.5, label: 'Hueco trasero I/O Shield' },
          successMsg: 'Chapa trasera I/O encajada a presión en el chasis.'
        },
        {
          id: 'mobo_install',
          label: 'Placa Base Ensamblada',
          shortLabel: 'Placa Base',
          img: 'assets/parts/motherboard.png',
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
          img: 'assets/parts/cable_atx24.png',
          requires: [],
          target: { x: 52.0, y: 31.2, w: 3.8, h: 9.2, label: 'Conector ATX 24-pin' },
          successMsg: 'Cable principal ATX de 24 pines encajado con su pestaña de seguridad.'
        },
        {
          id: 'cable_eps8',
          label: 'Alimentación CPU (EPS 8-pin)',
          shortLabel: 'CPU EPS 8-pin',
          svgIcon: CABLE_ICONS.eps8,
          requires: [],
          target: { x: 33.8, y: 19.2, w: 4.5, h: 4.5, label: 'Conector CPU_PWR 8-pin' },
          successMsg: 'Cable EPS de 8 pines (4+4) conectado a la alimentación del procesador.'
        },
        {
          id: 'cable_pcie8',
          label: 'Alimentación GPU (PCIe 6+2)',
          shortLabel: 'GPU PCIe 8-pin',
          svgIcon: CABLE_ICONS.pcie8,
          requires: [],
          target: { x: 46.2, y: 47.0, w: 4.2, h: 5.2, label: 'Conector PCIe de la GPU' },
          successMsg: 'Alimentación auxiliar PCIe 8 pines conectada a la tarjeta gráfica.'
        },
        {
          id: 'cable_sata_pwr',
          label: 'Alimentación SATA (SSD)',
          shortLabel: 'SATA Power',
          svgIcon: CABLE_ICONS.sata_pwr,
          requires: [],
          target: { x: 59.0, y: 41.2, w: 4.5, h: 5.0, label: 'Alimentación SATA del SSD' },
          successMsg: 'Conector de alimentación SATA enchufado en la base del SSD 2.5".'
        },
        {
          id: 'cable_sata_data',
          label: 'Cable de Datos SATA',
          shortLabel: 'SATA Datos',
          svgIcon: CABLE_ICONS.sata_data,
          requires: [],
          target: { x: 52.2, y: 54.5, w: 4.0, h: 7.5, label: 'Puertos SATA de placa → SSD' },
          successMsg: 'Cable de datos SATA conectado entre la placa base (SATA6G_1) y el SSD.'
        },
        {
          id: 'cable_sys_fan',
          label: 'Ventilador de Caja (SYS_FAN)',
          shortLabel: 'SYS_FAN',
          svgIcon: CABLE_ICONS.sys_fan,
          requires: [],
          target: { x: 34.8, y: 38.5, w: 4.0, h: 4.8, label: 'Cabezal SYS_FAN' },
          successMsg: 'Ventilador trasero de extracción conectado al cabezal SYS_FAN de la placa.'
        },
        {
          id: 'cable_usb3',
          label: 'Panel Frontal USB 3.0',
          shortLabel: 'USB 3.0 Frontal',
          svgIcon: CABLE_ICONS.usb3,
          requires: [],
          target: { x: 52.0, y: 41.2, w: 3.8, h: 5.4, label: 'Cabezal interno USB 3.0' },
          successMsg: 'Conector interno de 19 pines USB 3.0 alineado por su muesca guía.'
        },
        {
          id: 'cable_hd_audio',
          label: 'Panel Frontal HD_AUDIO',
          shortLabel: 'HD_AUDIO',
          svgIcon: CABLE_ICONS.hd_audio,
          requires: [],
          target: { x: 31.0, y: 63.2, w: 4.4, h: 4.4, label: 'Cabezal HD_AUDIO (inf. izq.)' },
          successMsg: 'Audio frontal (HD_AUDIO) conectado respetando el pin ciego de guía.'
        },
        {
          id: 'cable_fpanel',
          label: 'Panel Frontal (F_PANEL)',
          shortLabel: 'F_PANEL',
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
          align: {
            initialAngle: 180,
            correctAngle: 0,
            stepDeg: 180,
            markerText: 'Esquina biselada del DisplayPort alineada',
            caption: 'Comprueba la orientación de la esquina biselada del conector DisplayPort antes de enchufarlo en la GPU.'
          },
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
    }
  ];

  /* Ranuras RAM exactas sobre stage_motherboard_top */
  PCSim.RAM_SLOTS = [
    { id: 'A1', label: 'DIMM A1', color: 'black', x: 59.4, y: 14.8, w: 1.7, h: 44.8, dualRecommended: false },
    { id: 'A2', label: 'DIMM A2 (Dual)', color: 'gray', x: 61.15, y: 14.8, w: 1.7, h: 44.8, dualRecommended: true },
    { id: 'B1', label: 'DIMM B1', color: 'black', x: 62.95, y: 14.8, w: 1.7, h: 44.8, dualRecommended: false },
    { id: 'B2', label: 'DIMM B2 (Dual)', color: 'gray', x: 64.7, y: 14.8, w: 1.7, h: 44.8, dualRecommended: true }
  ];
})(window);
