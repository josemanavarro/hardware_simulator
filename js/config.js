/* Configuración global de niveles formativos (FP Básica, SMR, ASIR) */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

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
      }
    }
  };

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
    uefi_setup: {
      id: 'uefi_setup',
      title: 'UEFI / BIOS Setup Utility',
      bg: ''
    }
  };
})(window);
