/**
 * ============================================================================
 * js/curriculum-andalucia.js — Normativa curricular (BOJA) y motor de notas
 * ============================================================================
 * Mapea los pasos del simulador (`step.id` y `phase.id` definidos en `phases.js`)
 * a los Resultados de Aprendizaje (RA) y Criterios de Evaluación (CE) oficiales
 * de Formación Profesional en Andalucía:
 *  - FP Básica (`fpb`): Módulo 3029 · Montaje y mantenimiento de sistemas y
 *    componentes informáticos (Orden 8 nov 2016, BOJA 241 · RD 127/2014).
 *  - SMR (`smr`): Módulo 0221 · Montaje y mantenimiento de equipos - MME
 *    (Orden 7 jul 2009, BOJA 165 · RD 1691/2007).
 *  - ASIR (`asir`): Módulo 0371 · Fundamentos de hardware - FHW
 *    (Orden 19 jul 2010, BOJA 158 · RD 1629/2009).
 *
 * API pública (`window.PCSim.Curriculum`):
 *  - `DATA`: catálogo completo por nivel.
 *  - `get(levelId)`: devuelve la ficha curricular del nivel (fallback `smr`).
 *  - `evaluate(levelId, elapsedSec, mistakesLog, hintsLog)`: calcula la nota
 *    individual de cada CE (0–10) y la calificación global ponderada.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /**
   * Estructura por nivel:
   *  - `scoring`: parámetros de penalización por exceso de tiempo, error y pista.
   *  - `criteria[]`: lista de CE cuya suma de `weight` debe ser 100.
   *    Cada CE declara `steps` (lista de `step.id` o identificadores especiales
   *    como `power_on`) y `phases` (fallback si un evento carece de `stepId`).
   */
  const CURRICULUM = {
    fpb: {
      levelName: 'FP Básica (Informática y Comunicaciones)',
      moduleCode: '3029',
      moduleName: 'Montaje y mantenimiento de sistemas y componentes informáticos',
      moduleShort: 'Mód. 3029 · Montaje y Mant. de Componentes',
      regulation: 'Orden de 8 de noviembre de 2016 (BOJA núm. 241) · RD 127/2014',
      scoring: {
        targetSeconds: 900,      // 15 min sin penalización de tiempo (9 fases)
        timePenaltyPerMin: 0.25, // -0,25 pts por cada min adicional
        maxTimePenalty: 2.0,
        errorPenalty: 0.8,       // -0,80 pts por error en componentes del criterio
        hintPenalty: 0.45        // -0,45 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.e',
          title: 'Identificación funcional de componentes hardware para el ensamblado',
          weight: 10,
          phases: ['psu', 'motherboard', 'storage', 'gpu', 'srv_mobo', 'srv_expansion', 'srv_hotswap'],
          steps: ['psu_unit', 'cpu_chip', 'm2_ssd', 'ram_1', 'ram_2', 'thermal_paste', 'cpu_cooler', 'ssd_sata', 'gpu_card', 'srv_cpu_1', 'srv_cpu_2', 'srv_ram_ecc_1', 'srv_ram_ecc_2', 'srv_m2_boot', 'srv_paste', 'srv_heatsinks', 'srv_raid_card', 'srv_nic_10g', 'srv_hdd_1', 'srv_hdd_2', 'srv_hdd_3', 'srv_hdd_4', 'srv_psu_1', 'srv_psu_2']
        },
        {
          code: 'RA1.f',
          title: 'Identificación de conectores y cables internos y externos de interconexión',
          weight: 10,
          phases: ['internal_cables', 'external', 'srv_expansion', 'srv_cpd'],
          steps: ['cpu_fan_cable', 'cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power', 'srv_cable_sas', 'srv_cable_pdb', 'srv_ext_bmc', 'srv_ext_lan', 'srv_ext_ac_a', 'srv_ext_ac_b']
        },
        {
          code: 'RA2.b',
          title: 'Preparación del chasis, soportes físicos, chapa I/O y fijación de placa',
          weight: 15,
          phases: ['psu', 'case_mobo', 'srv_chassis'],
          steps: ['psu_unit', 'psu_screws', 'io_shield', 'mobo_install', 'mobo_screws', 'srv_mobo_install', 'srv_mobo_screws', 'srv_fan_wall', 'srv_air_shroud']
        },
        {
          code: 'RA2.c',
          title: 'Ensamblaje seguro de componentes internos (CPU, RAM, M.2, SSD y GPU)',
          weight: 15,
          phases: ['motherboard', 'storage', 'gpu', 'srv_mobo', 'srv_expansion', 'srv_hotswap'],
          steps: ['cpu_chip', 'm2_ssd', 'ram_1', 'ram_2', 'thermal_paste', 'cpu_cooler', 'cpu_fan_cable', 'ssd_sata', 'ssd_screws', 'gpu_card', 'gpu_screw', 'srv_cpu_1', 'srv_cpu_2', 'srv_ram_ecc_1', 'srv_ram_ecc_2', 'srv_m2_boot', 'srv_paste', 'srv_heatsinks', 'srv_raid_card', 'srv_nic_10g', 'srv_hdd_1', 'srv_hdd_2', 'srv_hdd_3', 'srv_hdd_4']
        },
        {
          code: 'RA2.d',
          title: 'Conexión de cables de alimentación y señal interior conforme a especificaciones',
          weight: 15,
          phases: ['internal_cables', 'srv_expansion'],
          steps: ['cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel', 'srv_cable_sas', 'srv_cable_pdb']
        },
        {
          code: 'RA2.e',
          title: 'Cierre de la unidad central, conexión de periféricos externos y arranque',
          weight: 10,
          phases: ['external', 'srv_hotswap', 'srv_cpd'],
          steps: ['side_panel', 'panel_screws', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power', 'power_on', 'srv_psu_1', 'srv_psu_2', 'srv_top_cover', 'srv_ext_bmc', 'srv_ext_lan', 'srv_ext_ac_a', 'srv_ext_ac_b']
        },
        {
          code: 'RA3.c',
          title: 'Configuración básica de BIOS/UEFI (reloj, arranque USB, seguridad y VT-x)',
          weight: 10,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        },
        {
          code: 'RA3.e',
          title: 'Instalación guiada de SO-Linux (idioma, red DHCP, disco NVMe, software y cuenta)',
          weight: 15,
          phases: ['os_install'],
          steps: ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account', 'os_install', 'os_verify']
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
        targetSeconds: 780,      // 13 min sin penalización de tiempo (9 fases)
        timePenaltyPerMin: 0.3,  // -0,30 pts por minuto adicional
        maxTimePenalty: 2.5,
        errorPenalty: 1.1,       // -1,10 pts por error en el criterio
        hintPenalty: 0.65        // -0,65 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.c/f',
          title: 'Caracterización e instalación de CPU, refrigeración y RAM Dual Channel / ECC',
          weight: 15,
          phases: ['motherboard', 'srv_mobo'],
          steps: ['cpu_chip', 'thermal_paste', 'cpu_cooler', 'cpu_fan_cable', 'ram_1', 'ram_2', 'srv_cpu_1', 'srv_cpu_2', 'srv_ram_ecc_1', 'srv_ram_ecc_2', 'srv_paste', 'srv_heatsinks']
        },
        {
          code: 'RA1.g/j',
          title: 'Selección y ubicación de PSU, almacenamiento NVMe/SATA/Hot-Swap y buses',
          weight: 10,
          phases: ['psu', 'storage', 'srv_hotswap'],
          steps: ['psu_unit', 'psu_screws', 'm2_ssd', 'ssd_sata', 'ssd_screws', 'srv_m2_boot', 'srv_hdd_1', 'srv_hdd_2', 'srv_hdd_3', 'srv_hdd_4', 'srv_psu_1', 'srv_psu_2']
        },
        {
          code: 'RA2.b',
          title: 'Preparación y montaje de placa base, ventilación y fijación en el chasis',
          weight: 10,
          phases: ['case_mobo', 'srv_chassis'],
          steps: ['io_shield', 'mobo_install', 'mobo_screws', 'srv_mobo_install', 'srv_mobo_screws', 'srv_fan_wall', 'srv_air_shroud']
        },
        {
          code: 'RA2.c',
          title: 'Instalación de unidades internas de almacenamiento y tarjetas PCIe (GPU/RAID/NIC)',
          weight: 10,
          phases: ['storage', 'gpu', 'srv_expansion'],
          steps: ['m2_ssd', 'ssd_sata', 'ssd_screws', 'gpu_card', 'gpu_screw', 'srv_raid_card', 'srv_nic_10g']
        },
        {
          code: 'RA2.d',
          title: 'Conexionado interno de alimentación, datos (SATA/Mini-SAS/PDB) y F_PANEL',
          weight: 15,
          phases: ['internal_cables', 'srv_expansion'],
          steps: ['cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel', 'srv_cable_sas', 'srv_cable_pdb']
        },
        {
          code: 'RA2.e/3.b',
          title: 'Verificación mecánica/eléctrica y conexión externa (GPU / BMC / PDU)',
          weight: 10,
          phases: ['external', 'srv_cpd'],
          steps: ['side_panel', 'panel_screws', 'ext_display', 'ext_usb', 'ext_ethernet', 'ext_power', 'power_on', 'srv_top_cover', 'srv_ext_bmc', 'srv_ext_lan', 'srv_ext_ac_a', 'srv_ext_ac_b']
        },
        {
          code: 'RA2.g/1.e',
          title: 'Arranque POST y configuración UEFI/BIOS (reloj, Boot, seguridad y VT-x)',
          weight: 15,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_boot', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        },
        {
          code: 'RA4.a/c',
          title: 'Instalación de SO-Linux: particionado manual GPT (EFI, /, swap), red y cuenta',
          weight: 15,
          phases: ['os_install'],
          steps: ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account', 'os_install', 'os_verify']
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
        targetSeconds: 660,      // 11 min sin penalización de tiempo (9 fases)
        timePenaltyPerMin: 0.4,  // -0,40 pts por minuto adicional
        maxTimePenalty: 3.0,
        errorPenalty: 1.35,      // -1,35 pts por error en el criterio
        hintPenalty: 0.85        // -0,85 pts por pista solicitada en el criterio
      },
      criteria: [
        {
          code: 'RA1.a',
          title: 'Caracterización e integración de bloques funcionales (PSU, CPU, RAM ECC, RAID/GPU)',
          weight: 15,
          phases: ['psu', 'motherboard', 'storage', 'gpu', 'srv_mobo', 'srv_expansion', 'srv_hotswap'],
          steps: ['psu_unit', 'cpu_chip', 'ram_1', 'ram_2', 'm2_ssd', 'thermal_paste', 'cpu_cooler', 'ssd_sata', 'gpu_card', 'srv_cpu_1', 'srv_cpu_2', 'srv_ram_ecc_1', 'srv_ram_ecc_2', 'srv_m2_boot', 'srv_paste', 'srv_heatsinks', 'srv_raid_card', 'srv_nic_10g', 'srv_hdd_1', 'srv_hdd_2', 'srv_hdd_3', 'srv_hdd_4', 'srv_psu_1', 'srv_psu_2']
        },
        {
          code: 'RA1.b',
          title: 'Proceso de puesta en marcha física y lógica (PSU/Redundancia y POST)',
          weight: 10,
          phases: ['external', 'uefi', 'srv_cpd'],
          steps: ['ext_power', 'power_on', 'uefi_save', 'srv_ext_ac_a', 'srv_ext_ac_b']
        },
        {
          code: 'RA1.c',
          title: 'Arquitectura general y conexionado interno (placa, buses, Mini-SAS/PDB y F_PANEL)',
          weight: 15,
          phases: ['case_mobo', 'internal_cables', 'srv_chassis', 'srv_expansion'],
          steps: ['mobo_install', 'mobo_screws', 'cpu_fan_cable', 'cable_atx24', 'cable_eps8', 'cable_pcie8', 'cable_sata_pwr', 'cable_sata_data', 'cable_sys_fan', 'cable_usb3', 'cable_hd_audio', 'cable_fpanel', 'srv_mobo_install', 'srv_mobo_screws', 'srv_fan_wall', 'srv_air_shroud', 'srv_cable_sas', 'srv_cable_pdb']
        },
        {
          code: 'RA1.d',
          title: 'Configuración hardware/firmware en UEFI/BMC (reloj, RAID, seguridad, VT-x e IOMMU)',
          weight: 15,
          phases: ['uefi'],
          steps: ['uefi_datetime', 'uefi_security', 'uefi_virtualization', 'uefi_save']
        },
        {
          code: 'RA1.h',
          title: 'Clasificación y conexión de interfaces externas (DisplayPort / LAN 10G / BMC IPMI)',
          weight: 10,
          phases: ['external', 'srv_cpd'],
          steps: ['ext_display', 'ext_usb', 'ext_ethernet', 'srv_ext_bmc', 'srv_ext_lan']
        },
        {
          code: 'RA3.c',
          title: 'Configuración de secuencias de arranque UEFI y arrays RAID sin CSM',
          weight: 10,
          phases: ['uefi'],
          steps: ['uefi_boot', 'uefi_save']
        },
        {
          code: 'RA3.d/e',
          title: 'Implantación de SO-Linux: GPT avanzado (/home), IPv4 estática, OpenSSH y clave',
          weight: 15,
          phases: ['os_install'],
          steps: ['os_locale', 'os_network', 'os_software', 'os_partitions', 'os_account', 'os_install', 'os_verify']
        },
        {
          code: 'RA5.c/f',
          title: 'Normas de seguridad, prevención eléctrica, redundancia PDU y fijación mecánica',
          weight: 10,
          phases: ['psu', 'case_mobo', 'external', 'srv_chassis', 'srv_hotswap', 'srv_cpd'],
          steps: ['psu_screws', 'io_shield', 'mobo_screws', 'ssd_screws', 'gpu_screw', 'side_panel', 'panel_screws', 'ext_power', 'power_on', 'srv_mobo_screws', 'srv_psu_1', 'srv_psu_2', 'srv_top_cover', 'srv_ext_ac_a', 'srv_ext_ac_b']
        }
      ]
    }
  };

  /**
   * Determina si un evento registrado durante el examen (error o pista) afecta
   * a un Criterio de Evaluación concreto.
   * Prioriza coincidencia exacta por `event.stepId` y usa `event.phaseId` solo
   * como respaldo cuando no existe un `stepId` concreto.
   * Nota: un mismo `stepId` puede estar listado en más de un CE si evalúa varias
   * competencias a la vez (p. ej. identificación e instalación).
   */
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

  /**
   * Motor de calificación por Criterios de Evaluación.
   * Fórmula por cada CE:
   *   nota_CE = clamp(0, 10, 10 - (errores_CE * errorPenalty) - (pistas_CE * hintPenalty) - timePenalty)
   * Donde `timePenalty = min(maxTimePenalty, (overtimeSec / 60) * timePenaltyPerMin)`.
   * La nota global final es la media ponderada según `criterion.weight`.
   *
   * @param {string} levelId - 'fpb' | 'smr' | 'asir'
   * @param {number} elapsedSec - Duración total del examen en segundos.
   * @param {Array<Object>} mistakesLog - Registro cronológico de incidencias.
   * @param {Array<Object>} hintsLog - Registro cronológico de pistas solicitadas.
   * @returns {{ curriculum: Object, timePenalty: number, overtimeSec: number, criteriaResults: Array<Object>, finalScore: number }}
   */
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
