/**
 * ============================================================================
 * js/troubleshoot.js — Modo Independiente: Taller de Diagnóstico y Averías
 * ============================================================================
 * Presenta 7 casos realistas de taller hardware/UEFI/SO-Linux (FPB, SMR y ASIR)
 * con banco de pruebas interactivo:
 *  - Botón `⏻ Encender / Probar PC` que reproduce códigos de pitidos POST
 *    mediante `PCSim.Audio.beepCode(...)`, enciende los 4 LEDs EZ-Debug de placa
 *    (`CPU`, `DRAM`, `VGA`, `BOOT`) y muestra el estado del monitor/ventiladores.
 *  - Pestañas de inspección física y lógica (`Panel trasero`, `Interior torre`,
 *    `UEFI / SO`) para localizar la causa raíz sin adivinar al azar.
 *  - Diagnóstico y reparación interactiva con feedback técnico inmediato y
 *    persistencia de casos resueltos en `localStorage` (`hwsim_troubleshoot_v1`).
 *
 * API pública (`window.PCSim.Troubleshoot`):
 *  - `CASES`, `createInitialState()`, `selectCase(state, id)`,
 *    `render(state, callbacks)`, `getProgress()`, `resetProgress()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});
  const STORAGE_KEY = 'hwsim_troubleshoot_v1';

  const CASES = [
    {
      id: 'psu_off',
      code: 'AV-01',
      level: 'FPB',
      title: 'El PC no enciende en absoluto',
      shortTitle: 'PC sin corriente',
      symptom: 'El alumno pulsa el botón de encendido de la torre tras terminar el montaje, pero no gira ningún ventilador ni se enciende ningún LED.',
      beepPattern: 'none',
      beepLabel: 'Silencio total (sin corriente)',
      fansSpinning: false,
      leds: { cpu: false, dram: false, vga: false, boot: false },
      monitorTitle: 'PANTALLA EN NEGRO',
      monitorLines: [
        'Sin señal eléctrica en la torre.',
        'Consumo medido en enchufe: 0 W.',
        'Ningún LED de placa (5VSB) encendido.'
      ],
      inspect: {
        rear: [
          'Cable IEC C13 conectado firmemente a la fuente ATX y a la regleta (regleta encendida con piloto rojo).',
          'Interruptor basculante trasero de la fuente de alimentación en posición [ 0 ] (APAGADO).',
          'Cable DisplayPort conectado en la GPU dedicada.'
        ],
        interior: [
          'Conector ATX 24 pines encajado con pestaña cerrada.',
          'Conector EPS CPU_PWR 8 pines conectado en la esquina superior izquierda.',
          'Cables F_PANEL (PWR_SW) conectados correctamente en pines 5 y 7.'
        ],
        system: [
          'Imposible acceder a UEFI/BIOS: la placa base no recibe el raíl +5VSB de espera.',
          'Polímetro en conector ATX 24p (pin 9 violeta +5VSB): 0,00 V.'
        ]
      },
      options: [
        { id: 'a', text: 'Cambiar el interruptor trasero I/O de la fuente de alimentación de posición 0 a posición I.' },
        { id: 'b', text: 'Sustituir la placa base completa porque el chipset está quemado.' },
        { id: 'c', text: 'Retirar la pila CMOS CR2032 durante 10 minutos para resetear la UEFI.' },
        { id: 'd', text: 'Cambiar el cable DisplayPort a la salida HDMI de la placa base.' }
      ],
      correctId: 'a',
      explanation: 'Antes de desmontar ningún componente ante un equipo que no enciende (0 W y sin LED +5VSB), se comprueba la cadena eléctrica básica: regleta, cable IEC C13 y el interruptor trasero 0/I de la PSU.'
    },
    {
      id: 'ram_unseated',
      code: 'AV-02',
      level: 'FPB / SMR',
      title: 'Sin vídeo + 3 pitidos largos y LED DRAM',
      shortTitle: '3 pitidos / DRAM',
      symptom: 'Al pulsar encendido los ventiladores giran, la placa emite 3 pitidos largos repetidos, el LED DRAM queda encendido fijo y el monitor no muestra imagen.',
      beepPattern: 'ram_3long',
      beepLabel: '3 pitidos largos (error de memoria)',
      fansSpinning: true,
      leds: { cpu: false, dram: true, vga: false, boot: false },
      monitorTitle: 'NO SIGNAL — SIN POST',
      monitorLines: [
        'POST detenido en inicialización de memoria.',
        'Altavoz interno: — — — (3 pitidos largos).',
        'LED EZ-Debug DRAM encendido de forma fija.'
      ],
      inspect: {
        rear: [
          'Fuente en posición I, cable de alimentación OK.',
          'Monitor conectado a DisplayPort de la GPU dedicada.'
        ],
        interior: [
          'Módulo DDR5 en ranura B2 bien asentado con ambas pestañas cerradas.',
          'Módulo DDR5 en ranura A2 ligeramente inclinado: se ven ~2 mm de contactos dorados y la pestaña superior está abierta.',
          'Disipador CPU y cables ATX 24p / EPS 8p correctamente instalados.'
        ],
        system: [
          'El controlador de memoria integrado (IMC) no detecta entrenamiento DDR5 válido.',
          'Sin memoria operativa, la UEFI no puede inicializar la salida gráfica.'
        ]
      },
      options: [
        { id: 'a', text: 'Conectar un segundo cable SATA de alimentación al SSD NVMe.' },
        { id: 'b', text: 'Apagar el PC, extraer el módulo DDR5 de A2 y reinsertarlo con firmeza hasta oír el clic de retención en A2 y B2.' },
        { id: 'c', text: 'Mover los dos módulos a las ranuras A1 y A2 para forzar Single Channel.' },
        { id: 'd', text: 'Reinstalar SO-Linux desde un pendrive USB.' }
      ],
      correctId: 'b',
      explanation: 'Un módulo RAM mal asentado (pestaña abierta o contactos dorados visibles) es la causa más frecuente de "enciende sin vídeo" en taller. El LED DRAM y los 3 pitidos largos confirman fallo en el subsistema de memoria.'
    },
    {
      id: 'cpu_pwr_missing',
      code: 'AV-03',
      level: 'SMR',
      title: 'Ventiladores giran, LED CPU rojo y sin arranque',
      shortTitle: 'LED CPU / EPS 8p',
      symptom: 'La torre recibe corriente y las luces RGB/ventiladores funcionan, pero la pantalla sigue negra y el LED de diagnóstico CPU permanece rojo fijo.',
      beepPattern: 'cpu_continuous',
      beepLabel: '5 pitidos rápidos de fallo CPU',
      fansSpinning: true,
      leds: { cpu: true, dram: false, vga: false, boot: false },
      monitorTitle: 'SIN IMAGEN — FALLO CPU',
      monitorLines: [
        'LED EZ-Debug CPU encendido fijo en rojo.',
        'El procesador no arranca el código inicial de BIOS.',
        'VRM de CPU sin tensión de entrada (+12 V = 0 V).'
      ],
      inspect: {
        rear: [
          'Interruptor PSU en I, periféricos y monitor correctamente conectados.'
        ],
        interior: [
          'Conector ATX 24 pines conectado correctamente en el lateral derecho.',
          'Zócalo superior izquierdo CPU_PWR1 (8 pines EPS +12 V) VACÍO: el cable 4+4 pines quedó suelto detrás de la bandeja.',
          'Procesador bien orientado en el socket LGA con triángulo dorado alineado.'
        ],
        system: [
          'El conector ATX 24 pines alimenta el chipset y la lógica base, pero los VRM del procesador exigen obligatoriamente el raíl +12 V del conector EPS CPU_PWR.'
        ]
      },
      options: [
        { id: 'a', text: 'Aplicar el doble de pasta térmica sobre el procesador.' },
        { id: 'b', text: 'Conectar un cable PCIe 6+2 de la GPU a la fuerza en el zócalo CPU_PWR1.' },
        { id: 'c', text: 'Apagar la fuente y conectar el cable EPS CPU_PWR (4+4 pines +12 V) en el zócalo superior izquierdo de la placa.' },
        { id: 'd', text: 'Activar Secure Boot en la UEFI.' }
      ],
      correctId: 'c',
      explanation: 'Olvidar el cable EPS de 8 pines (`CPU_PWR`) hace que la placa reciba tensión por el 24 pines (ventiladores giran), pero el procesador no tenga alimentación VRM. Además, nunca debe forzarse un cable PCIe 6+2 en `CPU_PWR` porque tienen polaridad invertida.'
    },
    {
      id: 'video_on_mobo',
      code: 'AV-04',
      level: 'FPB / SMR',
      title: 'Monitor "No Signal" pese a tener GPU dedicada',
      shortTitle: 'Vídeo en placa',
      symptom: 'El PC arranca y suenan los pitidos de alerta de vídeo (1 largo + 2 cortos) con LED VGA; el monitor muestra "No Signal / Sin entrada".',
      beepPattern: 'vga_1long_2short',
      beepLabel: '1 pitido largo + 2 cortos (alerta VGA)',
      fansSpinning: true,
      leds: { cpu: false, dram: false, vga: true, boot: false },
      monitorTitle: 'MONITOR: NO SIGNAL',
      monitorLines: [
        'Entrada seleccionada en monitor: HDMI / DisplayPort.',
        'Alerta POST VGA (1 largo + 2 cortos).',
        'GPU PCIe x16 alimentada y con ventiladores girando.'
      ],
      inspect: {
        rear: [
          'El cable de vídeo del monitor está enchufado en el puerto HDMI superior de la placa base (panel I/O).',
          'Las salidas DisplayPort y HDMI de la tarjeta gráfica dedicada (ranura inferior PCIe) están vacías.'
        ],
        interior: [
          'Tarjeta gráfica dedicada instalada en PCIe x16_1 con cable PCIe 8 pines conectado.',
          'CPU desktop sin gráficos integrados (modelo F) o iGPU desactivada al detectar GPU PCIe.'
        ],
        system: [
          'La UEFI prioriza la tarjeta gráfica discreta PCIe x16; los puertos traseros de la placa base no emiten señal.'
        ]
      },
      options: [
        { id: 'a', text: 'Desconectar el cable del monitor del panel I/O de la placa base y enchufarlo directamente a la salida DisplayPort/HDMI de la GPU dedicada.' },
        { id: 'b', text: 'Quitar un módulo de memoria RAM para liberar ancho de banda PCIe.' },
        { id: 'c', text: 'Formatear el SSD M.2 NVMe en tabla MBR.' },
        { id: 'd', text: 'Desconectar el cable PCIe de alimentación auxiliar de la gráfica.' }
      ],
      correctId: 'a',
      explanation: 'Cuando hay una tarjeta gráfica dedicada instalada (y especialmente con CPUs sin iGPU), el cable del monitor debe conectarse a los puertos de la GPU, nunca a los puertos de vídeo integrados de la placa base.'
    },
    {
      id: 'overheat_fan',
      code: 'AV-05',
      level: 'SMR',
      title: 'Apagado súbito a los 40 s (CPU a 98 °C)',
      shortTitle: 'Sobrecalentamiento',
      symptom: 'El ordenador arranca y llega a la pantalla de inicio, pero el ventilador del disipador no gira, suena alarma térmica y el equipo se apaga por protección a los 40 segundos.',
      beepPattern: 'overheat_siren',
      beepLabel: 'Alarma bitonal (sobretemperatura)',
      fansSpinning: true,
      leds: { cpu: true, dram: false, vga: false, boot: false },
      monitorTitle: 'CPU OVER TEMPERATURE ERROR!',
      monitorLines: [
        'CPU Temperature: 98 °C [CRITICAL]',
        'CPU_FAN1 Speed: 0 RPM [N/A]',
        'Apagado térmico automático (PROCHOT / THERMTRIP).'
      ],
      inspect: {
        rear: [
          'Salidas de ventilación trasera limpias y sin obstrucciones.'
        ],
        interior: [
          'El ventilador del disipador de torre está completamente parado mientras el ventilador de caja sí gira.',
          'El cable PWM de 4 pines del disipador está suelto junto al cabezal CPU_FAN1.',
          'Además, el alumno olvidó retirar el plástico protector de la base del disipador / falta pasta térmica.'
        ],
        system: [
          'Monitor Hardware UEFI: CPU Temp sube de 55 °C a 98 °C en 35 s; CPU_FAN1 marca 0 RPM.'
        ]
      },
      options: [
        { id: 'a', text: 'Desactivar la protección térmica en UEFI para evitar que se apague.' },
        { id: 'b', text: 'Conectar el cable PWM del disipador a CPU_FAN1, retirar cualquier plástico protector y asegurar pasta térmica y anclaje firme.' },
        { id: 'c', text: 'Cambiar la fuente de alimentación por una de 1200 W.' },
        { id: 'd', text: 'Invertir la polaridad de los cables HDD_LED en el panel frontal.' }
      ],
      correctId: 'b',
      explanation: 'Un aumento fulgurante hasta 95–100 °C con `CPU_FAN: 0 RPM` indica fallo directo en la disipación: ventilador desconectado de `CPU_FAN1` y/o mal contacto térmico (plástico protector o ausencia de pasta térmica).'
    },
    {
      id: 'boot_order_sata',
      code: 'AV-06',
      level: 'SMR / ASIR',
      title: 'Error "No Bootable Device" + LED BOOT',
      shortTitle: 'Sin disco de arranque',
      symptom: 'El PC supera el POST con 1 pitido corto normal, pero queda encendido el LED BOOT y aparece en pantalla "Reboot and Select proper Boot device".',
      beepPattern: 'ok',
      beepLabel: '1 pitido corto (POST hardware OK)',
      fansSpinning: true,
      leds: { cpu: false, dram: false, vga: false, boot: true },
      monitorTitle: 'NO BOOTABLE DEVICE FOUND',
      monitorLines: [
        'Reboot and Select proper Boot device',
        'or Insert Boot Media in selected Boot device.',
        'LED EZ-Debug BOOT encendido.'
      ],
      inspect: {
        rear: [
          'Hay un pendrive USB vacío de datos pinchado en un puerto trasero USB 3.2.'
        ],
        interior: [
          'SSD M.2 NVMe (con SO-Linux instalado) bien atornillado en M2_1.',
          'SSD SATA 2.5" con alimentación SATA conectada, pero su cable SATA Datos está desconectado de la placa.'
        ],
        system: [
          'UEFI Storage Info detecta /dev/nvme0n1 (SO-Linux UEFI) correctamente.',
          'UEFI Boot Priority: 1º USB Disk (vacío) · 2º PXE Network · NVMe deshabilitado en la lista de arranque.'
        ]
      },
      options: [
        { id: 'a', text: 'Cambiar el procesador porque el socket LGA tiene pines doblados.' },
        { id: 'b', text: 'Retirar el USB vacío, poner SO-Linux (NVMe M.2) como 1ª opción de arranque en UEFI y conectar el cable SATA Datos al disco secundario.' },
        { id: 'c', text: 'Activar el modo CSM/Legacy para ocultar las particiones GPT.' },
        { id: 'd', text: 'Desconectar el cable ATX 24 pines y volver a conectarlo en caliente.' }
      ],
      correctId: 'b',
      explanation: 'Cuando el POST hardware pasa (`1 pitido corto`) pero el LED `BOOT` permanece encendido, el problema está en el orden de arranque UEFI, en una partición EFI ausente o en un cable de datos SATA desconectado.'
    },
    {
      id: 'asir_net_down',
      code: 'AV-07',
      level: 'ASIR',
      title: 'SO-Linux sin salida a Internet ni acceso SSH',
      shortTitle: 'Red y UFW (ASIR)',
      symptom: 'El servidor SO-Linux arranca sin errores hardware, pero los pings al exterior fallan ("Network is unreachable") y el profesor no puede conectar por SSH desde el aula.',
      beepPattern: 'ok',
      beepLabel: '1 pitido corto (POST OK · fallo lógico SO)',
      fansSpinning: true,
      leds: { cpu: false, dram: false, vga: false, boot: false },
      monitorTitle: 'SO-LINUX 24.04 — TERMINAL',
      monitorLines: [
        'enp3s0: UP  inet 192.168.10.50/24',
        'ip r: default via 192.168.1.1 (FUERA DE SUBRED)',
        'ufw status: active | 22/tcp DENY (SSH bloqueado)'
      ],
      inspect: {
        rear: [
          'Cable Ethernet Cat6 conectado al puerto RJ-45 2.5GbE con LED verde de enlace encendido y ámbar parpadeando (capa física OK).'
        ],
        interior: [
          'Hardware 100 % operativo: placa, RAM Dual Channel, NVMe y PSU sin incidencias.'
        ],
        system: [
          'IP configurada: 192.168.10.50/24 (subred de aula 192.168.10.0/24).',
          'Puerta de enlace mal configurada: 192.168.1.1 (pertenece a otra red).',
          'Servicio sshd activo en :22, pero el cortafuegos UFW bloquea tráfico entrante al puerto 22/tcp.'
        ]
      },
      options: [
        { id: 'a', text: 'Reemplazar la tarjeta gráfica para recuperar la conexión Ethernet.' },
        { id: 'b', text: 'Desinstalar OpenSSH y poner la IP 127.0.0.1 en la tarjeta enp3s0.' },
        { id: 'c', text: 'Corregir la puerta de enlace a la subred 192.168.10.0/24 (192.168.10.1) y abrir el puerto SSH con "sudo ufw allow 22/tcp".' },
        { id: 'd', text: 'Desactivar Secure Boot y TPM 2.0 en la UEFI.' }
      ],
      correctId: 'c',
      explanation: 'Al comprobar primero la capa física (LED RJ-45 verde = enlace correcto) se descarta fallo de cable. La causa está en capa 3 (puerta de enlace fuera de la subred `/24`) y en la política del cortafuegos `ufw` que bloqueaba el puerto `22/tcp`.'
    }
  ];

  function loadSolvedSet() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch (_) { /* noop */ }
    return new Set();
  }

  function saveSolvedSet(setObj) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(setObj)));
    } catch (_) { /* noop */ }
  }

  function createInitialState() {
    return {
      selectedCaseId: CASES[0].id,
      inspectTab: 'interior', // 'rear' | 'interior' | 'system'
      poweredOnce: {},        // { [caseId]: true }
      selectedOption: {},     // { [caseId]: optionId }
      feedback: {},           // { [caseId]: { ok, text } }
      solvedIds: loadSolvedSet()
    };
  }

  function renderBenchSvg(c, isPowered, isSolved) {
    const cpuCol = isSolved ? '#22c55e' : (isPowered && c.leds.cpu ? '#ef4444' : '#334155');
    const dramCol = isSolved ? '#22c55e' : (isPowered && c.leds.dram ? '#f59e0b' : '#334155');
    const vgaCol = isSolved ? '#22c55e' : (isPowered && c.leds.vga ? '#ef4444' : '#334155');
    const bootCol = isSolved ? '#22c55e' : (isPowered && c.leds.boot ? '#eab308' : '#334155');
    const fanSpinCls = isPowered && (c.fansSpinning || isSolved) ? 'ts-fan-spinning' : '';
    const monLines = isSolved
      ? ['POST OK ✓ — Equipo reparado', 'SO-Linux 24.04 LTS listo', 'Todos los LEDs EZ-Debug OK']
      : isPowered
      ? c.monitorLines
      : ['Pulsa "Encender / Probar PC"', 'para escuchar los pitidos POST', 'y observar los LEDs EZ-Debug.'];
    const monTitle = isSolved ? 'EQUIPO REPARADO ✓' : isPowered ? c.monitorTitle : 'BANCO EN ESPERA';
    const monStroke = isSolved ? '#22c55e' : isPowered ? '#38bdf8' : '#475569';

    return `
      <svg viewBox="0 0 520 190" class="ts-bench-svg" role="img" aria-label="Banco de pruebas con monitor, ventiladores y LEDs EZ-Debug">
        <rect x="0" y="0" width="520" height="190" rx="10" fill="#0b1322" stroke="#1e293b" stroke-width="1.5"/>
        <!-- Monitor de diagnóstico -->
        <rect x="16" y="16" width="262" height="132" rx="8" fill="#0f172a" stroke="${monStroke}" stroke-width="2"/>
        <rect x="24" y="24" width="246" height="106" rx="4" fill="#020617"/>
        <rect x="122" y="148" width="50" height="12" fill="#334155"/>
        <rect x="102" y="160" width="90" height="8" rx="3" fill="#475569"/>
        <text x="34" y="44" fill="${isSolved ? '#4ade80' : isPowered ? '#fbbf24' : '#94a3b8'}" font-size="11" font-family="monospace" font-weight="700">${monTitle}</text>
        <text x="34" y="68" fill="#cbd5e1" font-size="9.5" font-family="monospace">${monLines[0] || ''}</text>
        <text x="34" y="88" fill="#94a3b8" font-size="9.5" font-family="monospace">${monLines[1] || ''}</text>
        <text x="34" y="108" fill="#94a3b8" font-size="9.5" font-family="monospace">${monLines[2] || ''}</text>

        <!-- Torre / Placa EZ-Debug -->
        <rect x="296" y="16" width="208" height="156" rx="8" fill="#111827" stroke="#334155" stroke-width="1.5"/>
        <text x="310" y="34" fill="#7dd3fc" font-size="9.5" font-family="sans-serif" font-weight="700">PLACA BASE · EZ-DEBUG LEDs</text>

        <!-- 4 LEDs de diagnóstico -->
        <g transform="translate(310, 46)">
          <rect x="0" y="0" width="180" height="36" rx="6" fill="#020617" stroke="#1e293b"/>
          <circle cx="24" cy="14" r="6" fill="${cpuCol}"/>
          <text x="24" y="30" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">CPU</text>

          <circle cx="68" cy="14" r="6" fill="${dramCol}"/>
          <text x="68" y="30" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">DRAM</text>

          <circle cx="112" cy="14" r="6" fill="${vgaCol}"/>
          <text x="112" y="30" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">VGA</text>

          <circle cx="156" cy="14" r="6" fill="${bootCol}"/>
          <text x="156" y="30" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">BOOT</text>
        </g>

        <!-- Ventilador + Buzzer POST -->
        <g transform="translate(345, 126)">
          <circle cx="0" cy="0" r="26" fill="#020617" stroke="#334155" stroke-width="2"/>
          <g class="${fanSpinCls}">
            <path d="M0,-22 C8,-16 8,-6 0,0 C-8,-6 -8,-16 0,-22 Z" fill="#38bdf8" opacity="0.75"/>
            <path d="M22,0 C16,8 6,8 0,0 C6,-8 16,-8 22,0 Z" fill="#38bdf8" opacity="0.75"/>
            <path d="M0,22 C-8,16 -8,6 0,0 C8,6 8,16 0,22 Z" fill="#38bdf8" opacity="0.75"/>
            <path d="M-22,0 C-16,-8 -6,-8 0,0 C-6,8 -16,8 -22,0 Z" fill="#38bdf8" opacity="0.75"/>
          </g>
          <circle cx="0" cy="0" r="6" fill="#1e293b" stroke="#64748b"/>
          <text x="0" y="38" text-anchor="middle" fill="#94a3b8" font-size="8.5">${isPowered && (c.fansSpinning || isSolved) ? 'Ventiladores ON' : 'Ventiladores OFF'}</text>
        </g>

        <g transform="translate(402, 100)">
          <rect x="0" y="0" width="88" height="52" rx="6" fill="#0f172a" stroke="#1e293b"/>
          <text x="44" y="18" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-weight="700">BUZZER POST</text>
          <text x="44" y="34" text-anchor="middle" fill="${isSolved ? '#4ade80' : isPowered ? '#38bdf8' : '#64748b'}" font-size="9" font-weight="700">${isSolved ? '1 pitido OK' : isPowered ? (c.beepPattern === 'none' ? 'Sin sonido' : 'Pitido activo') : 'En espera'}</text>
          <text x="44" y="46" text-anchor="middle" fill="#64748b" font-size="7.5">Web Audio API</text>
        </g>
      </svg>
    `;
  }

  PCSim.Troubleshoot = {
    CASES,

    createInitialState,

    selectCase(state, caseId) {
      if (!state.troubleshoot) state.troubleshoot = createInitialState();
      if (CASES.some((c) => c.id === caseId)) {
        state.troubleshoot.selectedCaseId = caseId;
        state.troubleshoot.inspectTab = 'interior';
      }
    },

    getProgress() {
      const solved = loadSolvedSet();
      return {
        solved: solved.size,
        total: CASES.length,
        pct: Math.round((solved.size / CASES.length) * 100)
      };
    },

    resetProgress() {
      try { global.localStorage.removeItem(STORAGE_KEY); } catch (_) { /* noop */ }
    },

    render(state, callbacks) {
      const layer = document.getElementById('troubleshoot-layer');
      if (!layer) return;
      if (!state.troubleshoot) state.troubleshoot = createInitialState();
      const ts = state.troubleshoot;
      const c = CASES.find((x) => x.id === ts.selectedCaseId) || CASES[0];
      const isPowered = !!ts.poweredOnce[c.id];
      const isSolved = ts.solvedIds.has(c.id);
      const fb = ts.feedback[c.id];
      const picked = ts.selectedOption[c.id] || '';
      const inspectLines = c.inspect[ts.inspectTab] || [];

      layer.classList.remove('hidden');
      layer.innerHTML = `
        <div class="ts-shell">
          <div class="ts-header">
            <div class="ts-title-group">
              <span class="ts-case-pill">${c.code} · Nivel ${c.level}</span>
              <h2>${c.title}</h2>
              <p>${c.symptom}</p>
            </div>
            <div class="ts-header-stats">
              <div class="ts-stat-box">
                <span>Casos resueltos</span>
                <strong>${ts.solvedIds.size} / ${CASES.length}</strong>
              </div>
              <button type="button" id="btn-ts-power" class="ts-power-btn${isPowered ? ' tested' : ''}">
                ⏻ ${isPowered ? 'Probar de nuevo (POST)' : 'Encender / Probar PC'}
              </button>
            </div>
          </div>

          <div class="ts-grid">
            <!-- Columna izquierda: Banco visual + Inspección -->
            <div class="ts-col-left">
              <div class="ts-bench-card">
                ${renderBenchSvg(c, isPowered, isSolved)}
                <div class="ts-beep-strip">
                  <span>🔊 Diagnóstico acústico POST:</span>
                  <strong>${isSolved ? '1 pitido corto (Arranque correcto ✓)' : isPowered ? c.beepLabel : 'Pulsa "Encender / Probar PC" para escuchar el buzzer'}</strong>
                </div>
              </div>

              <div class="ts-inspect-card">
                <div class="ts-inspect-tabs" role="tablist">
                  <button type="button" class="ts-tab-btn${ts.inspectTab === 'interior' ? ' active' : ''}" data-ts-tab="interior">🔧 Interior torre</button>
                  <button type="button" class="ts-tab-btn${ts.inspectTab === 'rear' ? ' active' : ''}" data-ts-tab="rear">🔌 Panel trasero</button>
                  <button type="button" class="ts-tab-btn${ts.inspectTab === 'system' ? ' active' : ''}" data-ts-tab="system">💻 UEFI / SO / Medidas</button>
                </div>
                <ul class="ts-inspect-list">
                  ${inspectLines.map((line) => `<li>${line}</li>`).join('')}
                </ul>
              </div>
            </div>

            <!-- Columna derecha: Diagnóstico y Reparación -->
            <div class="ts-col-right">
              <div class="ts-repair-card">
                <h3>Diagnóstico y actuación de taller</h3>
                <p class="ts-repair-sub">Tras encender el equipo e inspeccionar las 3 zonas, elige la reparación técnica correcta:</p>
                <div class="ts-options">
                  ${c.options.map((opt) => {
                    const checked = picked === opt.id;
                    const cls = isSolved && opt.id === c.correctId
                      ? 'ts-opt correct'
                      : fb && !fb.ok && checked
                      ? 'ts-opt wrong'
                      : checked
                      ? 'ts-opt selected'
                      : 'ts-opt';
                    return `
                      <label class="${cls}">
                        <input type="radio" name="ts-opt-${c.id}" value="${opt.id}"${checked ? ' checked' : ''} />
                        <span><strong>${opt.id.toUpperCase()})</strong> ${opt.text}</span>
                      </label>
                    `;
                  }).join('')}
                </div>

                <div class="ts-actions">
                  <button type="button" id="btn-ts-apply" class="ts-apply-btn">🛠 Aplicar reparación</button>
                  <button type="button" id="btn-ts-next" class="ts-next-btn">Siguiente avería →</button>
                </div>

                ${fb ? `
                  <div class="ts-feedback ${fb.ok ? 'ok' : 'err'}" role="status">
                    <strong>${fb.ok ? '✓ Avería resuelta correctamente' : '⚠ Diagnóstico incorrecto'}</strong>
                    <p>${fb.text}</p>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
      `;

      // Eventos
      const pwrBtn = layer.querySelector('#btn-ts-power');
      if (pwrBtn) {
        pwrBtn.addEventListener('click', () => {
          ts.poweredOnce[c.id] = true;
          if (PCSim.Audio && PCSim.Audio.beepCode) {
            PCSim.Audio.beepCode(isSolved ? 'ok' : c.beepPattern);
          }
          if (callbacks && callbacks.onTroubleshootChanged) callbacks.onTroubleshootChanged();
        });
      }

      layer.querySelectorAll('[data-ts-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ts.inspectTab = btn.dataset.tsTab;
          if (PCSim.Audio) PCSim.Audio.rotate();
          if (callbacks && callbacks.onTroubleshootChanged) callbacks.onTroubleshootChanged();
        });
      });

      layer.querySelectorAll(`input[name="ts-opt-${c.id}"]`).forEach((radio) => {
        radio.addEventListener('change', () => {
          ts.selectedOption[c.id] = radio.value;
          if (callbacks && callbacks.onTroubleshootChanged) callbacks.onTroubleshootChanged();
        });
      });

      const applyBtn = layer.querySelector('#btn-ts-apply');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => {
          const chosen = ts.selectedOption[c.id];
          if (!chosen) {
            ts.feedback[c.id] = { ok: false, text: 'Selecciona primero una acción de reparación antes de aplicarla.' };
            if (PCSim.Audio) PCSim.Audio.error();
          } else if (chosen === c.correctId) {
            ts.poweredOnce[c.id] = true;
            ts.solvedIds.add(c.id);
            saveSolvedSet(ts.solvedIds);
            ts.feedback[c.id] = { ok: true, text: c.explanation };
            if (PCSim.Audio) PCSim.Audio.phaseComplete();
          } else {
            ts.feedback[c.id] = { ok: false, text: 'Esa intervención no resuelve la causa raíz observada. Revisa los LEDs EZ-Debug y las 3 pestañas de inspección.' };
            if (PCSim.Audio) PCSim.Audio.error();
          }
          if (callbacks && callbacks.onTroubleshootChanged) callbacks.onTroubleshootChanged();
        });
      }

      const nextBtn = layer.querySelector('#btn-ts-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          const idx = CASES.findIndex((x) => x.id === c.id);
          const next = CASES[(idx + 1) % CASES.length];
          ts.selectedCaseId = next.id;
          ts.inspectTab = 'interior';
          if (PCSim.Audio) PCSim.Audio.rotate();
          if (callbacks && callbacks.onTroubleshootChanged) callbacks.onTroubleshootChanged();
        });
      }
    }
  };
})(window);
