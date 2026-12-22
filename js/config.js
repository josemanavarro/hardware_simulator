/**
 * ============================================================================
 * js/config.js — Configuración global de niveles formativos y vistas
 * ============================================================================
 * Define tres diccionarios estáticos en el namespace global `window.PCSim`:
 *  - `PCSim.EQUIPMENTS`: catálogo de equipos ensamblables (`pc`: PC Sobremesa ATX,
 *    `server`: Servidor Rack 2U) con metadatos de interfaz y número de fases.
 *  - `PCSim.LEVELS`: reglas pedagógicas, restricciones de montaje, requisitos
 *    UEFI y exigencias de instalación SO-Linux para cada nivel (`fpb`, `smr`, `asir`).
 *  - `PCSim.VIEWS`: catálogo de fondos/escenarios que `js/stage.js` y `js/app.js`
 *    usan para alternar entre vistas del PC ATX, vistas del Servidor Rack 2U,
 *    pantalla UEFI/BMC y asistente de instalación SO-Linux.
 *
 * Orden de carga: primer script del proyecto (sin dependencias previas).
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /**
   * Perfiles de equipo seleccionables en el motor multi-equipo (`state.equipmentId`).
   */
  PCSim.EQUIPMENTS = {
    pc: {
      id: 'pc',
      name: 'PC Sobremesa ATX',
      shortName: 'PC ATX',
      icon: '🖥️',
      phasesCount: 9,
      allowExam: true,
      badge: '9 fases · ATX + UEFI + SO-Linux',
      learnSub: 'Práctica guiada en 9 fases: montaje ATX, UEFI/BIOS y SO-Linux.',
      examSub: 'Evaluación cronometrada de PC ATX con nota BOJA e informe PDF para Moodle.'
    },
    server: {
      id: 'server',
      name: 'Servidor Rack 2U',
      shortName: 'Rack 2U',
      icon: '🗄️',
      phasesCount: 7,
      allowExam: true,
      badge: '7 fases · Dual-Socket, ECC, RAID, 1+1 PSU y BMC',
      learnSub: 'Montaje CPD en 7 fases: Dual-CPU, DDR5 ECC, Hot-Swap, RAID, BMC y Linux Server.',
      examSub: 'Evaluación cronometrada de Servidor Rack 2U con nota BOJA e informe PDF.'
    },
    phone: {
      id: 'phone',
      name: 'Smartphone Moderno',
      shortName: 'Smartphone',
      icon: '📱',
      phasesCount: 8,
      allowExam: false,
      badge: '8 fases · Práctica y Exploración (no entra en examen)',
      learnSub: 'Taller móvil en 8 fases: desmontaje pieza a pieza, montaje completo y test visual interactivo.',
      examSub: 'El equipo Smartphone Moderno es solo de práctica y exploración (el examen evalúa PC ATX o Servidor Rack 2U).'
    }
  };

  /**
   * Configuración por nivel formativo.
   * Cada propiedad controla el comportamiento dinámico de `app.js`, `stage.js` y `uefi.js`:
   *  - `guideMode`: 'full' (etiquetas visibles), 'subtle' (solo borde) o 'hidden' (sin ayuda visual).
   *  - `showAlignCue`: muestra indicador verde en la ruleta cuando el ángulo coincide con `correctAngle`.
   *  - `requireDualChannel`: bloquea ranuras A1/B1 y exige A2 y B2 en la Fase 2.
   *  - `requireGpuVideo`: penaliza conectar el monitor al HDMI integrado de la placa base (Fase 7).
   *  - `requireIoShieldFirst`: exige instalar `io_shield` antes que `mobo_install` (Fase 3).
   *  - `fpanelMode`: 'block' (1 clic), 'pairs' (modal por pares) o 'pins' (modal pin a pin con polaridad +/-).
   *  - `requirePowerOrder`: exige enchufar `ext_power` al final del resto de cables externos (Fase 7).
   *  - `uefi`: umbrales y requisitos de validación para la Fase 8 (`js/uefi.js`).
   */
  PCSim.LEVELS = {
    fpb: {
      id: 'fpb',
      name: 'FP Básica',
      shortName: 'FP Básica',
      guideMode: 'full',           // Hotspots pulsantes con etiqueta de texto
      showAlignCue: true,          // Indicador verde en la ruleta al alinear
      requireDualChannel: false,   // Permite cualquier par de ranuras RAM (recomienda A2/B2)
      requireGpuVideo: false,      // Advierte si usa HDMI placa, pero explica y guía
      requireIoShieldFirst: false, // Permite chapa I/O o placa con aviso suave
      fpanelMode: 'block',         // Conector único simplificado (1 clic)
      requirePowerOrder: false,    // Permite conectar cable AC en cualquier orden
      strictBatterySafety: false,  // En Smartphone: aviso educativo de orden ESD batería
      strictAdhesiveSeal: false,   // En Smartphone: aviso educativo de junta IP68
      allowHints: true,
      examPenaltyPerMistake: 0.35,
      uefi: {
        highlightTargets: true,
        allowAutoClock: true,
        requireBootSecondNvme: false,
        requireCsmDisabled: false,
        requireTpm: false,
        requireAdminPass: false,
        minPassLen: 4,
        requireStrongPass: false,
        requireIommu: false,
        clockToleranceMin: 30
      },
      os: {
        showGuides: true,
        allowGuidedPartition: true,
        requireNvmeTarget: true,
        requireSeparateHome: false,
        minEfiMb: 300,
        minRootGb: 30,
        minSwapGb: 2,
        minHomeGb: 0,
        requireStaticIp: false,
        requireSshServer: false,
        requireAdminTools: false,
        requireThirdPartyUpdates: true,
        requireLvmOrLuks: false,
        verifyCommands: ['lsblk', 'ip a'],
        minUserPassLen: 4,
        requireStrongUserPass: false,
        forbidAutoLogin: false
      }
    },
    smr: {
      id: 'smr',
      name: 'SMR (Ciclo Medio)',
      shortName: 'SMR',
      guideMode: 'subtle',         // Hotspots tenues sin etiqueta
      showAlignCue: false,         // Sin chivato verde: deben leer las marcas visuales
      requireDualChannel: true,    // Dual Channel obligatorio (A2 y B2)
      requireGpuVideo: true,       // Obligatorio conectar monitor a la GPU
      requireIoShieldFirst: true,  // Obligatorio poner chapa I/O antes de la placa
      fpanelMode: 'pairs',         // Modal zoom F_PANEL conectando por pares etiquetados
      requirePowerOrder: false,    // Recomienda cable AC al final
      strictBatterySafety: true,   // En Smartphone: desconectar batería primero y conectar última
      strictAdhesiveSeal: true,    // En Smartphone: sello IP68 obligatorio antes de cerrar pantalla
      allowHints: true,
      examPenaltyPerMistake: 0.5,
      uefi: {
        highlightTargets: false,
        allowAutoClock: false,
        requireBootSecondNvme: true,
        requireCsmDisabled: false,
        requireTpm: true,
        requireAdminPass: true,
        minPassLen: 4,
        requireStrongPass: false,
        requireIommu: false,
        clockToleranceMin: 15
      },
      os: {
        showGuides: false,
        allowGuidedPartition: false,
        requireNvmeTarget: true,
        requireSeparateHome: false,
        minEfiMb: 300,
        minRootGb: 30,
        minSwapGb: 2,
        minHomeGb: 0,
        requireStaticIp: false,
        requireSshServer: false,
        requireAdminTools: false,
        requireThirdPartyUpdates: true,
        requireLvmOrLuks: false,
        verifyCommands: ['lsblk', 'ip a', 'free -h', 'sudo adduser'],
        minUserPassLen: 6,
        requireStrongUserPass: false,
        forbidAutoLogin: false
      }
    },
    asir: {
      id: 'asir',
      name: 'ASIR (Ciclo Superior)',
      shortName: 'ASIR',
      guideMode: 'hidden',         // Sin resaltado visual en el chasis
      showAlignCue: false,         // Sin chivato verde en ruleta
      requireDualChannel: true,    // Dual Channel obligatorio (A2 y B2)
      requireGpuVideo: true,       // Obligatorio conectar monitor a la GPU
      requireIoShieldFirst: true,  // Obligatorio poner chapa I/O antes de la placa
      fpanelMode: 'pins',          // Modal zoom F_PANEL pin a pin con polaridad +/-
      requirePowerOrder: true,     // Obligatorio conectar cable AC al final de todos los cables
      strictBatterySafety: true,   // En Smartphone: protocolo ESD estricto de batería
      strictAdhesiveSeal: true,    // En Smartphone: marco adhesivo IP68 obligatorio
      allowHints: true,            // Pistas disponibles pero quedan registradas en el resumen
      examPenaltyPerMistake: 0.6,
      uefi: {
        highlightTargets: false,
        allowAutoClock: false,
        requireBootSecondNvme: true,
        requireCsmDisabled: true,
        requireTpm: true,
        requireAdminPass: true,
        minPassLen: 8,
        requireStrongPass: true,
        requireIommu: true,
        clockToleranceMin: 5
      },
      os: {
        showGuides: false,
        allowGuidedPartition: false,
        requireNvmeTarget: true,
        requireSeparateHome: true,
        minEfiMb: 512,
        minRootGb: 40,
        minSwapGb: 4,
        minHomeGb: 20,
        requireStaticIp: true,
        requireSshServer: true,
        requireAdminTools: true,
        requireThirdPartyUpdates: true,
        requireLvmOrLuks: true,
        verifyCommands: ['lsblk', 'ip a', 'systemctl status ssh', 'sudo adduser', 'sudo ufw enable', 'sudo ufw allow 22/tcp', 'ss -tulpn', 'chmod'],
        minUserPassLen: 8,
        requireStrongUserPass: true,
        forbidAutoLogin: true
      }
    }
  };

  /**
   * Catálogo de vistas del escenario principal.
   * Las coordenadas en % de `phases.js` y `stage.js` están calibradas sobre estas
   * imágenes con relación de aspecto 16:9 exacta (`viewBox="0 0 1280 720"` en SVG).
   * La vista `uefi_setup` no usa imagen de fondo sino la capa DOM `#uefi-layer`.
   */
  PCSim.VIEWS = {
    case_interior: {
      id: 'case_interior',
      title: 'Interior de la Torre ATX',
      bg: 'assets/stages/stage_case_interior.jpg'
    },
    motherboard_top: {
      id: 'motherboard_top',
      title: 'Mesa Antiestática — Placa Base ATX',
      bg: 'assets/stages/stage_motherboard_top.jpg'
    },
    case_rear: {
      id: 'case_rear',
      title: 'Panel Trasero I/O y Fuente',
      bg: 'assets/stages/stage_case_rear.jpg'
    },
    server_mobo: {
      id: 'server_mobo',
      title: 'Mesa Antiestática — Placa Dual-Socket SSI-EEB',
      bg: 'assets/stages/stage_server_mobo.jpg'
    },
    server_chassis: {
      id: 'server_chassis',
      title: 'Interior Cenital — Chasis Servidor Rack 2U',
      bg: 'assets/stages/stage_server_chassis.jpg'
    },
    server_io: {
      id: 'server_io',
      title: 'Paneles Frontal (Hot-Swap) y Trasero (PSU 1+1 / BMC)',
      bg: 'assets/stages/stage_server_io.jpg'
    },
    uefi_setup: {
      id: 'uefi_setup',
      title: 'UEFI / BIOS Setup Utility',
      bg: ''
    },
    os_install: {
      id: 'os_install',
      title: 'Instalador de Sistema Operativo — SO-Linux 24.04 LTS',
      bg: ''
    },
    phone_closed: {
      id: 'phone_closed',
      title: 'Banco ESD — Frontal Smartphone Moderno (Apertura por Pantalla)',
      bg: 'assets/stages/stage_phone_closed.png'
    },
    phone_open: {
      id: 'phone_open',
      title: 'Chasis Unibody Abierto — Interior Modular Smartphone',
      bg: 'assets/stages/stage_phone_open.png'
    },
    phone_rear: {
      id: 'phone_rear',
      title: 'Cara Trasera — Aluminio Unibody y Ventana Vidrio Qi2',
      bg: 'assets/stages/stage_phone_rear.png'
    },
    calibration_suite: {
      id: 'calibration_suite',
      title: 'Test Visual y Calibración — Smartphone',
      bg: ''
    }
  };
})(window);
