/* Normativa curricular de FP en Andalucía (BOJA) y motor de calificación por Criterios de Evaluación
   - FP Básica: Módulo 3029. Montaje y mantenimiento de sistemas y componentes informáticos (Orden 8 nov 2016, BOJA 241)
   - SMR (GM):  Módulo 0221. Montaje y mantenimiento de equipos - MME (Orden 7 jul 2009, BOJA 165)
   - ASIR (GS): Módulo 0371. Fundamentos de hardware - FHW (Orden 19 jul 2010, BOJA 158) */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const CURRICULUM = {
    fpb: {
      levelName: 'FP Básica (Informática y Comunicaciones)',
      moduleCode: '3029',
      moduleName: 'Montaje y mantenimiento de sistemas y componentes informáticos',
      moduleShort: 'Mód. 3029 · Montaje y Mant. de Componentes',
      regulation: 'Orden de 8 de noviembre de 2016 (BOJA núm. 241) · RD 127/2014',
      scoring: {
        targetSeconds: 720,      // 12 min sin penalización de tiempo
        timePenaltyPerMin: 0.25, // -0,25 pts por cada min adicional
        maxTimePenalty: 2.0,
        errorPenalty: 0.8,       // -0,80 pts por error en componentes del criterio
        hintPenalty: 0.45        // -0,45 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.e',
          title: 'Identificación funcional de componentes hardware para el ensamblado',
          weight: 15,
          phases: ['psu', 'motherboard', 'storage', 'gpu'],
          steps: ['psu_unit', 'cpu_chip', 'm2_ssd', 'ram_1', 'ram_2', 'thermal_paste', 'cpu_cooler', 'ssd_sata', 'gpu_card']
        },
        {
          code: 'RA1.f',
          title: 'Identificación de conectores y cables internos y externos de interconexión',
          weight: 10,
          phases: ['internal_cables', 'external'],
          steps: ['cpu_fan_cable', 'cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power']
        },
        {
          code: 'RA2.b',
          title: 'Preparación del chasis, soportes físicos, chapa I/O y fijación de placa',
          weight: 15,
          phases: ['psu', 'case_mobo'],
          steps: ['psu_unit', 'psu_screws', 'io_shield', 'mobo_install', 'mobo_screws']
        },
        {
          code: 'RA2.c',
          title: 'Ensamblaje seguro de componentes internos (CPU, RAM, M.2, SSD y GPU)',
          weight: 20,
          phases: ['motherboard', 'storage', 'gpu'],
          steps: ['cpu_chip', 'm2_ssd', 'ram_1', 'ram_2', 'thermal_paste', 'cpu_cooler', 'cpu_fan_cable', 'ssd_sata', 'ssd_screws', 'gpu_card', 'gpu_screw']
        },
        {
          code: 'RA2.d',
          title: 'Conexión de cables de alimentación y señal interior conforme a especificaciones',
          weight: 15,
          phases: ['internal_cables'],
          steps: ['cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel']
        },
        {
          code: 'RA2.e',
          title: 'Cierre de la unidad central, conexión de periféricos externos y arranque',
          weight: 10,
          phases: ['external'],
          steps: ['side_panel', 'panel_screws', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power', 'power_on']
        },
        {
          code: 'RA3.c',
          title: 'Configuración básica de BIOS/UEFI (reloj, arranque USB, seguridad y VT-x)',
          weight: 15,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        }
      ]
    },

    smr: {
      levelName: 'SMR (Sistemas Microinformáticos y Redes)',
      moduleCode: '0221',
      moduleName: 'Montaje y mantenimiento de equipos (MME)',
      moduleShort: 'Mód. 0221 · MME (SMR)',
      regulation: 'Orden de 7 de julio de 2009 (BOJA núm. 165) · RD 1691/2007',
      scoring: {
        targetSeconds: 600,      // 10 min sin penalización de tiempo
        timePenaltyPerMin: 0.3,  // -0,30 pts por minuto adicional
        maxTimePenalty: 2.5,
        errorPenalty: 1.1,       // -1,10 pts por error en el criterio
        hintPenalty: 0.65        // -0,65 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.c/f',
          title: 'Caracterización e instalación de CPU, refrigeración y RAM Dual Channel',
          weight: 15,
          phases: ['motherboard'],
          steps: ['cpu_chip', 'thermal_paste', 'cpu_cooler', 'cpu_fan_cable', 'ram_1', 'ram_2']
        },
        {
          code: 'RA1.g/j',
          title: 'Selección y ubicación de PSU, almacenamiento NVMe/SATA y buses',
          weight: 10,
          phases: ['psu', 'storage'],
          steps: ['psu_unit', 'psu_screws', 'm2_ssd', 'ssd_sata', 'ssd_screws']
        },
        {
          code: 'RA2.b',
          title: 'Preparación y montaje de placa base, chapa I/O y fijación en el chasis',
          weight: 15,
          phases: ['case_mobo'],
          steps: ['io_shield', 'mobo_install', 'mobo_screws']
        },
        {
          code: 'RA2.c',
          title: 'Instalación de unidades internas de almacenamiento y tarjeta gráfica PCIe',
          weight: 10,
          phases: ['storage', 'gpu'],
          steps: ['m2_ssd', 'ssd_sata', 'ssd_screws', 'gpu_card', 'gpu_screw']
        },
        {
          code: 'RA2.d',
          title: 'Conexionado interno de alimentación, datos y cabezal F_PANEL',
          weight: 15,
          phases: ['internal_cables'],
          steps: ['cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel']
        },
        {
          code: 'RA2.e/3.b',
          title: 'Verificación mecánica/eléctrica y conexión de periféricos externos (GPU)',
          weight: 15,
          phases: ['external'],
          steps: ['side_panel', 'panel_screws', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power', 'power_on']
        },
        {
          code: 'RA2.g/1.e',
          title: 'Arranque POST y configuración UEFI/BIOS (reloj, Boot, seguridad y VT-x)',
          weight: 20,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        }
      ]
    },

    asir: {
      levelName: 'ASIR (Adm. de Sistemas Informáticos en Red)',
      moduleCode: '0371',
      moduleName: 'Fundamentos de hardware (FHW)',
      moduleShort: 'Mód. 0371 · FHW (ASIR)',
      regulation: 'Orden de 19 de julio de 2010 (BOJA núm. 158) · RD 1629/2009',
      scoring: {
        targetSeconds: 480,      // 8 min sin penalización de tiempo
        timePenaltyPerMin: 0.4,  // -0,40 pts por minuto adicional
        maxTimePenalty: 3.0,
        errorPenalty: 1.35,      // -1,35 pts por error en el criterio
        hintPenalty: 0.85        // -0,85 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.a',
          title: 'Caracterización e integración de bloques funcionales (PSU, CPU, RAM, GPU)',
          weight: 15,
          phases: ['psu', 'motherboard', 'storage', 'gpu'],
          steps: ['psu_unit', 'cpu_chip', 'ram_1', 'ram_2', 'm2_ssd', 'thermal_paste', 'cpu_cooler', 'ssd_sata', 'gpu_card']
        },
        {
          code: 'RA1.b',
          title: 'Proceso de puesta en marcha física y lógica (interruptor PSU y POST)',
          weight: 10,
          phases: ['external', 'uefi'],
          steps: ['ext_power', 'power_on', 'uefi_save']
        },
        {
          code: 'RA1.c',
          title: 'Arquitectura general y conexionado interno (placa, buses y F_PANEL +/−)',
          weight: 20,
          phases: ['case_mobo', 'internal_cables'],
          steps: ['mobo_install', 'mobo_screws', 'cpu_fan_cable', 'cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel']
        },
        {
          code: 'RA1.d',
          title: 'Configuración hardware/firmware en UEFI (reloj, seguridad, VT-x e IOMMU)',
          weight: 20,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        },
        {
          code: 'RA1.h',
          title: 'Clasificación y conexión de periféricos externos e interfaces (DisplayPort GPU)',
          weight: 10,
          phases: ['external'],
          steps: ['ext_display', 'ext_usb', 'ext_ethernet']
        },
        {
          code: 'RA3.c',
          title: 'Configuración de secuencias de arranque UEFI sin soporte heredado (CSM)',
          weight: 15,
          phases: ['uefi'],
          steps: ['uefi_boot', 'uefi_save']
        },
        {
          code: 'RA5.c/f',
          title: 'Normas de seguridad, prevención eléctrica, chapa I/O y fijación mecánica',
          weight: 10,
          phases: ['psu', 'case_mobo', 'external'],
          steps: ['psu_screws', 'io_shield', 'mobo_screws', 'ssd_screws', 'gpu_screw', 'side_panel', 'panel_screws', 'ext_power', 'power_on']
        }
      ]
    }
  };

  function matchesCriterion(criterion, event) {
    // Coincidencia exacta por stepId cuando esté disponible
    if (event.stepId && criterion.steps && criterion.steps.includes(event.stepId)) {
      return true;
    }
    // Fallback por phaseId si no hubo stepId específico
    if (!event.stepId && event.phaseId && criterion.phases && criterion.phases.includes(event.phaseId)) {
      return true;
    }
    return false;
  }

  function evaluateCriteriaResults(levelId, elapsedSec, mistakesLog, hintsLog) {
    const curr = CURRICULUM[levelId] || CURRICULUM.smr;
    const sc = curr.scoring;

    // Penalización por tiempo si excede el tiempo objetivo del nivel
    const overtimeSec = Math.max(0, elapsedSec - sc.targetSeconds);
    const overtimeMins = overtimeSec / 60;
    const rawTimePenalty = overtimeMins * sc.timePenaltyPerMin;
    const timePenalty = Math.min(sc.maxTimePenalty, Math.round(rawTimePenalty * 100) / 100);

    let weightedSum = 0;
    let totalWeight = 0;

    const results = curr.criteria.map((c) => {
      const cErrors = (mistakesLog || []).filter((e) => matchesCriterion(c, e)).length;
      const cHints = (hintsLog || []).filter((h) => matchesCriterion(c, h)).length;

      const errDed = cErrors * sc.errorPenalty;
      const hintDed = cHints * sc.hintPenalty;
      const score = Math.max(0, Math.min(10, Math.round((10 - errDed - hintDed - timePenalty) * 100) / 100));

      weightedSum += score * c.weight;
      totalWeight += c.weight;

      return {
        code: c.code,
        title: c.title,
        weight: c.weight,
        errors: cErrors,
        hints: cHints,
        timePenalty,
        score
      };
    });

    const finalScore = totalWeight > 0
      ? Math.max(0, Math.min(10, Math.round((weightedSum / totalWeight) * 100) / 100))
      : 0;

    return {
      curriculum: curr,
      timePenalty,
      overtimeSec,
      criteriaResults: results,
      finalScore
    };
  }

  PCSim.Curriculum = {
    DATA: CURRICULUM,
    get(levelId) {
      return CURRICULUM[levelId] || CURRICULUM.smr;
    },
    evaluate: evaluateCriteriaResults
  };
})(window);
