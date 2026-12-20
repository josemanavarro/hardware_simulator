# Documentación Técnica — Hardware Simulator

> **Propósito de este documento:** servir como referencia técnica viva para cualquier desarrollador humano o agente de IA que necesite comprender, depurar o extender el simulador sin romper contratos internos entre módulos.
>
> **Regla de mantenimiento:** cualquier modificación de código, datos curriculares, pasos, vistas, niveles o estilos **debe reflejarse en este archivo (`documentación.md`)** y conllevar una **revisión de `README.md`** para mantenerlo sincronizado.

---

## 1. Visión general y principios técnicos

**Hardware Simulator** es una aplicación web educativa de montaje de un PC de escritorio moderno (ATX), configuración inicial de firmware UEFI/BIOS e instalación de un sistema operativo libre (**SO-Linux 24.04 LTS**) orientada a **FP Básica (Mód. 3029)**, **SMR (Mód. 0221 MME)** y **ASIR (Mód. 0371 FHW)**.

Principios de diseño obligatorios:

- **100 % estático y offline:** HTML5, CSS3 y JavaScript vanilla (ES6+). Sin Node.js, sin bundlers, sin frameworks externos ni CDN. Debe funcionar abriendo `index.html` directamente mediante `file://`, publicado en GitHub Pages o descomprimido en Moodle.
- **Namespace global único (`window.PCSim`):** en lugar de ES Modules (`import`/`export`, bloqueados por CORS bajo `file://`), cada archivo JavaScript usa un patrón IIFE `(function (global) { ... })(window)` y adjunta sus datos o API al objeto global `window.PCSim`.
- **Interacción dual:** todas las acciones de montaje soportan tanto **arrastrar y soltar (HTML5 Drag & Drop)** como **clic en componente → clic en destino** (tablets y pizarras digitales).
- **Persistencia local opcional + SCORM 1.2:** el progreso del Modo Aprender (`hwsim_learn_session_v1`), preferencias visuales (`hwsim_board_mode`, `hwsim_colorblind_mode`), casos resueltos de Compatibilidad (`hwsim_compat_v1`) y Averías (`hwsim_troubleshoot_v1`), banco de preguntas test (`hwsim_study_quiz_v1`) y tiempo acumulado de estudio (`hwsim_usage_stats_v1`) se guardan en `localStorage` y, cuando se ejecuta en Moodle, se sincronizan con **SCORM 1.2** (`js/scorm.js`). El **Modo Examen** nunca restaura sesiones incompletas previas.

---

## 2. Estructura del proyecto y orden de carga

```text
simulador-pc-moderno/
├── index.html                  # Esqueleto DOM, 5 modos, capas del escenario, modales y carga ordenada de scripts
├── imsmanifest.xml             # Manifiesto SCORM 1.2 para subir el simulador como actividad evaluable en Moodle
├── verificador.html            # Verificador docente 100 % offline de tokens HWSIM1 / CSV / códigos PDF
├── README.md                   # Guía funcional, despliegue (GitHub Pages / local / Moodle SCORM) y tabla de niveles
├── documentación.md            # Esta documentación técnica detallada para humanos y agentes
├── css/
│   └── styles.css              # Todos los estilos (~7.120 líneas): tema Cisco, Pizarra, Daltonismo WCAG, 5 modos, Benchmarks, Estudio, UEFI, SO-Linux y 3D
├── js/                         # 19 módulos IIFE (orden de carga ESTRICTO)
│   ├── scorm.js                # 1. Wrapper SCORM 1.2 (Moodle) y registro de tiempo de estudio por modo (PCSim.SCORM)
│   ├── config.js               # 2. Niveles (fpb/smr/asir) y vistas (PCSim.LEVELS, PCSim.VIEWS)
│   ├── curriculum-andalucia.js # 3. Normativa BOJA y motor de notas por CE (PCSim.Curriculum)
│   ├── audio.js                # 4. Efectos sonoros Web Audio API + pitidos POST (PCSim.Audio)
│   ├── phases.js               # 5. 9 fases, 43 pasos, iconos SVG y ranuras RAM (PCSim.PHASES, CABLE_ICONS, RAM_SLOTS)
│   ├── cable-connectors.js     # 6. Catálogo, renderizados SVG y ficha eléctrica/señal de 14 conectores + raíles ATX (PCSim.CableConnectors)
│   ├── learn-details.js        # 7. Fichas ampliadas y ejemplos comerciales del Modo Aprender (PCSim.LEARN_DETAILS)
│   ├── viewer3d.js             # 8. Motor 3D CSS 360° con 11 modelos multi-pieza (PCSim.Viewer3D)
│   ├── uefi.js                 # 9. Simulador UEFI/BIOS de Fase 8 (PCSim.UEFI)
│   ├── os-installer.js         # 10. Simulador de instalación SO-Linux 24.04 LTS + laboratorio terminal (PCSim.OSInstaller)
│   ├── compatibility.js        # 11. Reto de Compatibilidad Hardware con 6 casos prácticos (PCSim.Compatibility)
│   ├── explore.js              # 12. Modo Explorar con 14 fichas (PC + Servidor 2U), hotspots y mini-tests (PCSim.Explore)
│   ├── troubleshoot.js         # 13. Modo Averías independiente con 7 casos, pitidos POST y LEDs EZ-Debug (PCSim.Troubleshoot)
│   ├── psu-calc.js             # 14. Modo Calculadora PSU, raíles +12 V, 80 Plus y SAI/UPS (PCSim.PsuCalc)
│   ├── benchmarks.js           # 15. Monitor de sensores, temperaturas y benchmarks solo en Modo Aprender (PCSim.Benchmarks)
│   ├── study-hub.js            # 16. Glosario buscable (36 términos), 50 preguntas test y Progreso Global solo en Aprender (PCSim.StudyHub)
│   ├── pdf-report.js           # 17. Generador binario PDF 1.4, CSV (con tiempo de estudio) y verificador HWSIM offline (PCSim.PdfReport)
│   ├── stage.js                # 18. Motor de renderizado 16:9, capas de modos, flujo térmico y hotspots (PCSim.Stage)
│   └── app.js                  # 19. Controlador principal, 5 modos, accesibilidad, eventos y ciclo de vida
└── assets/
    ├── logo-retro-pc.svg       # Logotipo SVG (cabecera, modal bienvenida y favicon)
    ├── stages/                 # 6 fondos 16:9 calibrados (3 PC ATX + 3 Servidor Rack 2U)
    └── parts/                  # 39 PNG transparentes optimizados (26 PC ATX/cables/SAI + 13 Servidor Rack 2U)
```

### Grafo de dependencias entre módulos

```text
config.js ──────────────┐
curriculum-andalucia.js ├──▶ uefi.js / os-installer.js ────────┐
audio.js ───────────────┼──▶ viewer3d.js ──▶ explore.js ───────┼──▶ stage.js ──▶ app.js
phases.js ──────────────┼──▶ cable-connectors.js ──────────────┤
                        ├──▶ learn-details.js ─────────────────┤
                        └──▶ pdf-report.js ────────────────────┘
```

> **Advertencia crítica:** no reordenar las etiquetas `<script>` al final de `index.html`. Por ejemplo, `explore.js` lee `PCSim.CABLE_ICONS.uefi_virt` al evaluarse, por lo que debe cargarse siempre después de `phases.js`.

---

## 3. Arquitectura y flujo de datos

La aplicación sigue un ciclo unidireccional centralizado en `js/app.js`:

```text
Interacción del usuario (clic, drag & drop, teclado, botón UEFI/Explore/F_PANEL)
        │
        ▼
Handler en app.js (o callback desde stage.js / uefi.js / explore.js)
        │
        ▼
Validación según PCSim.LEVELS[state.levelId] y mutación de `state`
        │
        ▼
renderAll()
  ├── updateGlobalMetrics()  -> Barra superior (progreso, cronómetro, pistas, incidencias, clases de modo)
  ├── renderSidebar()        -> Acordeón de 9 fases (Aprender/Examen) o catálogo de 12 fichas (Explorar)
  ├── renderMat()            -> Alfombrilla Antiestática (tarjetas de pasos o catálogo Explorar)
  ├── renderLearnPartCard()  -> Tarjeta flotante didáctica (#learn-part-card) en Modo Aprender
  └── PCSim.Stage.render()   -> Enruta a Explore.render / UEFI.render / OSInstaller.render o vistas 16:9 + hotspots
```

### Modos de funcionamiento (`state.mode`)

| Modo (`state.mode`) | Clase en `#app-shell` | Comportamiento principal |
| :--- | :--- | :--- |
| `'learn'` | *(ninguna)* | Montaje guiado libre. Permite ver instrucciones, usar `💡 Pista` sin penalización, abrir la guía `⚡ Conectores y voltajes`, pulsar `Saltar fase →`, cambiar de fase en cualquier orden, abrir fichas ampliadas (`#learn-part-card` con voltajes/señales en cables) y el Visor 3D. |
| `'exam'` | `.exam-mode` | Evaluación cronometrada iniciada desde `#exam-start-modal`. Oculta instrucciones y `Saltar fase →`, bloquea fases futuras (`idx > maxReachedPhaseIndex`), reduce/oculta guías de hotspots, registra errores y pistas por `stepId` en `state.exam`, evalúa los Criterios de Evaluación BOJA y habilita la descarga del PDF oficial. |
| `'explore'` | `.explore-mode` | Sustituye el escenario de montaje por `#explore-layer`. El acordeón lateral y la alfombrilla muestran el catálogo de 12 fichas. La barra de progreso cuenta fichas visitadas (`visitedIds.size / 12`). |
| `'troubleshoot'` | `.troubleshoot-mode` | Modo independiente **AVERÍAS** en `#troubleshoot-layer`. 7 casos con banco POST (pitidos Web Audio + LEDs `CPU/DRAM/VGA/BOOT`), inspección por zonas y diagnóstico/reparación persistido en `hwsim_troubleshoot_v1`. |
| `'psucalc'` | `.psucalc-mode` | Modo independiente **CALC. PSU/SAI** en `#psucalc-layer`. Configurador de componentes, desglose `+12 V` vs `+5 V/+3,3 V`, certificación 80 Plus, coste anual y dimensionado de SAI (`W → VA` y autonomía). |

---

## 4. Referencia detallada módulo por módulo

### 4.1 `js/config.js`
- **`PCSim.EQUIPMENTS`**: catálogo multi-equipo con `pc` (*PC Sobremesa ATX*, 9 fases) y `server` (*Servidor Rack 2U*, 7 fases).
- **`PCSim.LEVELS`**: diccionario con claves `fpb`, `smr`, `asir`. Controla:
  - Ayudas visuales: `guideMode` (`'full' | 'subtle' | 'hidden'`), `showAlignCue`.
  - Validaciones técnicas: `requireDualChannel`, `requireGpuVideo`, `requireIoShieldFirst`, `fpanelMode` (`'block' | 'pairs' | 'pins'`), `requirePowerOrder`.
  - Parámetros UEFI (`level.uefi`): `highlightTargets`, `allowAutoClock`, `requireBootSecondNvme`, `requireCsmDisabled`, `requireTpm`, `requireAdminPass`, `minPassLen`, `requireStrongPass`, `requireIommu`, `clockToleranceMin`.
  - Parámetros SO-Linux (`level.os`): `showGuides`, `allowGuidedPartition`, `requireNvmeTarget`, `requireSeparateHome`, `minEfiMb`, `minRootGb`, `minSwapGb`, `minHomeGb`, `requireStaticIp`, `requireSshServer`, `requireAdminTools`, `requireThirdPartyUpdates`, `requireLvmOrLuks`, `verifyCommands[]`, `minUserPassLen`, `requireStrongUserPass`, `forbidAutoLogin`.
  - *Nota:* la propiedad `examPenaltyPerMistake` existe en `PCSim.LEVELS` por compatibilidad histórica, pero el motor actual de calificación de exámenes utiliza los baremos específicos de `PCSim.Curriculum.DATA[levelId].scoring`.
- **`PCSim.VIEWS`**: metadatos de las 8 vistas (`case_interior`, `motherboard_top`, `case_rear`, `server_mobo`, `server_chassis`, `server_io`, `uefi_setup`, `os_install`), incluyendo título del HUD y ruta de imagen de fondo.

### 4.2 `js/curriculum-andalucia.js`
- **`PCSim.Curriculum.DATA`**: definición curricular oficial BOJA para `fpb` (Mód. 3029), `smr` (Mód. 0221) y `asir` (Mód. 0371). Cada nivel tiene **8 criterios** (incluyendo el criterio de instalación de SO-Linux: `RA3.e` en FPB, `RA4.a/c` en SMR y `RA3.d/e` en ASIR) cuya suma de `weight` es **100**.
- **`PCSim.Curriculum.get(levelId)`**: obtiene la configuración curricular del nivel (respaldo: `smr`).
- **`PCSim.Curriculum.evaluate(levelId, elapsedSec, mistakesLog, hintsLog)`**:
  - Empareja cada error o pista con un criterio mediante `matchesCriterion(criterion, event)`: primero busca coincidencia exacta por `event.stepId` en `criterion.steps` (nota: un mismo `stepId` puede puntuar en más de un criterio si afecta a varias competencias) y usa `event.phaseId` solo si falta `stepId`.
  - Calcula penalización de tiempo común a todos los CE si `elapsedSec > targetSeconds`:
    `timePenalty = min(maxTimePenalty, round((overtimeSec / 60) * timePenaltyPerMin, 2))`
  - Nota de cada CE:
    `score = clamp(0, 10, round(10 - (errors * errorPenalty) - (hints * hintPenalty) - timePenalty, 2))`
  - Nota global final: media ponderada por `weight`.

### 4.3 `js/audio.js`
- **`PCSim.Audio`**: sintetizador sin archivos externos basado en `AudioContext` (inicialización diferida tras el primer gesto del usuario).
- Métodos: `setEnabled(val)`, `isEnabled()`, `rotate()`, `snap()`, `screw()`, `error()`, `phaseComplete()`, `postBeep()`, `beepCode(pattern)` (`'none' | 'ok' | 'ram_3long' | 'vga_1long_2short' | 'cpu_continuous' | 'overheat_siren'`).

### 4.4 `js/phases.js`
- **`PCSim.CABLE_ICONS`**: miniaturas SVG vectoriales detalladas (con pines dorados, muescas en L, clips, rieles PWM y mazos de cables) para cables internos y pasos UEFI en la alfombrilla (también reutilizado por `explore.js`).
- **`PCSim.RAM_SLOTS`**: coordenadas `%` de las 4 ranuras DIMM DDR5 (`A1`, `A2`, `B1`, `B2`) sobre `stage_motherboard_top.jpg`; `A2` y `B2` tienen `dualRecommended: true`.
- **`PCSim.PHASES`**: array maestro con las **9 fases** y **43 pasos totales** (31 pasos de montaje físico en Fases 1–7 + 5 pasos UEFI en Fase 8 + 7 pasos de instalación y verificación SO-Linux en Fase 9):

| Fase | `phase.id` | Vista (`view`) | Pasos (`step.id`) y notas clave |
| :--- | :--- | :--- | :--- |
| 1. Fuente de Alimentación | `psu` | `case_interior` | `psu_unit` *(align)*, `psu_screws` *(req: `psu_unit`, sound: `screw`)* |
| 2. Placa Base | `motherboard` | `motherboard_top` | `cpu_chip` *(align)*, `m2_ssd` *(align)*, `ram_1` *(ramSlotStep, align)*, `ram_2` *(req: `ram_1`, ramSlotStep, align)*, `thermal_paste` *(req: `cpu_chip`)*, `cpu_cooler` *(req: `thermal_paste`, align)*, `cpu_fan_cable` *(req: `cpu_cooler`)* |
| 3. Montaje en Caja | `case_mobo` | `case_interior` | `io_shield`, `mobo_install` *(align; valida `io_shield` en `app.js`)*, `mobo_screws` *(req: `mobo_install`, sound: `screw`)* |
| 4. Almacenamiento | `storage` | `case_interior` | `ssd_sata` *(align: 90°)*, `ssd_screws` *(req: `ssd_sata`, sound: `screw`)* |
| 5. Tarjeta Gráfica | `gpu` | `case_interior` | `gpu_card` *(align)*, `gpu_screw` *(req: `gpu_card`, sound: `screw`)* |
| 6. Cableado Interno | `internal_cables` | `case_interior` | `cable_atx24`, `cable_eps8`, `cable_pcie8`, `cable_sata_pwr`, `cable_sata_data`, `cable_sys_fan`, `cable_usb3`, `cable_hd_audio`, `cable_fpanel` *(fpanelStep: true)* |
| 7. Cierre y Cables Externos | `external` | `case_interior` → `case_rear` | `side_panel`, `panel_screws` *(al completarse cambia vista a `case_rear`)*, `ext_display` *(acoplamiento DisplayPort + `trapTarget` HDMI placa)*, `ext_usb`, `ext_ethernet`, `ext_power` *(orden obligatorio en ASIR)* + paso virtual `power_on` (interruptor PSU + botón encender) |
| 8. Configuración UEFI/BIOS | `uefi` | `uefi_setup` | `uefi_datetime` *(tab `main`)*, `uefi_boot` *(tab `boot`)*, `uefi_security` *(tab `security`)*, `uefi_virtualization` *(tab `advanced`)*, `uefi_save` *(action `save`, req: los 4 anteriores; al guardar pasa a Fase 9)* |
| 9. Instalación de SO-Linux | `os_install` | `os_install` | `os_locale` *(idioma/teclado/zona)*, `os_network` *(red `enp3s0`)*, `os_software` *(perfil y paquetes)*, `os_partitions` *(particiones GPT + LVM/LUKS/RAID1)*, `os_account` *(cuenta y hostname)*, `os_install` *(resumen e instalación)*, `os_verify` *(GRUB UEFI + terminal de verificación)* |

- **`PCSim.SERVER_RAM_SLOTS` y `PCSim.SERVER_PHASES`**: perfil completo del **Servidor Rack 2U** (7 fases · 38 pasos totales: `srv_mobo` Dual-Socket SSI-EEB + DDR5 ECC NUMA, `srv_chassis` ventilación túnel N+1 + Air Shroud, `srv_expansion` Risers RAID/10GbE + Mini-SAS HD/PDB, `srv_hotswap` 4 discos Hot-Swap + 2× PSU 800 W 1+1, `srv_cpd` cierre 2U + BMC/IPMI + LAN Bonding + PDU A/B, `uefi` con Controladora RAID Hardware y red BMC, y `os_install` SO-Linux Server 24.04 LTS). Exporta helpers `PCSim.getPhases(equipmentId)` y `PCSim.getRamSlots(equipmentId)`.

### 4.5 `js/cable-connectors.js`
- **`PCSim.CableConnectors`**: catálogo y generador de renderizados SVG (`viewBox="0 0 220 220"`, centrados en `110,110`) para el paso intermedio de inspección y orientación de cables y para la guía eléctrica/de señal del Modo Aprender.
- Cubre **14 cables** indexados por `step.id` (clasificados en **5 de alimentación**, **4 de solo información/datos** y **5 mixtos de energía + información/control**):
  - Fase 2: `cpu_fan_cable`.
  - Fase 6: `cable_atx24`, `cable_eps8`, `cable_pcie8`, `cable_sata_pwr`, `cable_sata_data`, `cable_sys_fan`, `cable_usb3`, `cable_hd_audio` y `cable_fpanel` *(este último se usa solo en FP Básica cuando `fpanelMode === 'block'`; en SMR y ASIR sigue abriéndose `#fpanel-modal`)*.
  - Fase 7: `ext_display`, `ext_usb`, `ext_ethernet`, `ext_power`.
- Cada entrada declara `title`, `socketTitle`, `plugTitle`, `initialAngle`, `correctAngle`, `stepDeg` (`90`), `keyFeature`, `errorHint`, `electrical` (`role`: `'power' | 'data' | 'mixed'`, `roleLabel`, `location`, `pins`, `voltages[]`, `voltageNote`, `dataSignals`, `summary`), `renderSocket()` (conector fijo del equipo con serigrafía real, fondo PCB con pistas/SMD o panel metálico cepillado) y `renderPlug()` (cabezal orientable detallado con gradientes metálicos/plásticos, hilos/fundas traseras, código T568B en RJ-45, botón pulsador en DisplayPort, etc.). Cada invocación genera un prefijo único (`nextUid()`) para `<defs>` SVG, evitando colisiones de IDs cuando coexisten múltiples tarjetas en el DOM.
- También exporta **`POWER_RAILS`** (resumen didáctico de los 6 raíles de una fuente ATX: `230 V AC`, `+12 V DC`, `+5 V DC`, `+3,3 V DC`, `+5 VSB` y `GND 0 V`).
- API: `has(stepId)`, `get(stepId)`, `listIds()`, `listAll()` y `POWER_RAILS`. Diseñado de forma modular para refinar o sustituir renderizados individuales sin tocar `app.js`.

### 4.6 `js/learn-details.js`
- **`PCSim.LEARN_DETAILS`**: diccionario de **31 entradas** indexado por `step.id` (todos los pasos de las Fases 1–7) con `category`, `description`, `examples[]` y opcionalmente `viewer3d` (clave de `PCSim.Viewer3D.MODELS`).
- Se muestra en `#learn-part-card` solo en Modo Aprender (nunca en Modo Examen ni dentro de la vista UEFI).

### 4.7 `js/viewer3d.js`
- **`PCSim.Viewer3D`**: motor CSS 3D esculpido (`transform-style: preserve-3d`) alojado en `#viewer3d-modal` (con iluminación focal de estudio y sombra de base en `.viewer3d-arena`, sin aristas tipo caja de alambre).
- Primitivas internas: `createBox()` (prisma de 6 caras con sombreado direccional suave), `createPlane()`, `createCylinderZ()` (12 segmentos), `createTube()` (tubos cilíndricos orientables en cualquier eje para heatpipes de cobre, cables trenzados y palanca LGA), `createFinStack()` (pilas reales de aletas metálicas separadas por aire) y `createFan3D()` (cavidad profunda multi-aro con rotor animado de 9 aspas e IDs SVG únicos + rejilla circular opcional en PSU).
- **11 modelos detallados en `MODELS`:** `mobo` (VRM multi-aleta + palanca LGA + clips DDR5 + M.2 shield + condensadores dorados), `server_mobo` (placa Dual-Socket SSI-EEB con 2×LGA + backplates, 16×DDR5 ECC azul/negro, 2×VRM, 3×PCIe x16, chip BMC y puerto IPMI), `cpu` (IHS cruciforme biselado + muescas laterales + SMD), `ram` (disipador alado + barra RGB difusora), `cooler` (11 aletas físicas + 4 heatpipes cilíndricos de cobre con 8 tapas + cable PWM cilíndrico), `gpu` (aletas físicas + 4 heatpipes cobre + shroud biselado + barra LED + 2 ventiladores profundos), `m2` (pistas PCB cobre + dedos dorados M-Key + collarín), `ssd` (carcasa aluminio cepillado biselada + Torx + roscas M3 latón + SATA en L), `psu` (toma IEC C14 3D con 3 pines latón + interruptor rojo 0/I + bloques modulares 3D + rejilla elevada), `server_psu` (módulo redundante Hot-Swap CRPS 800 W 80 Plus Platinum con peine dorado blind-mate + PMBus, toma IEC C14 3D, ventilador 40 mm, pestaña naranja, LED OK y asa metálica en D) y `connectors` (24 pines reales en ATX, división física `4+4` vs `6+2`, `4 SENSE` en `12V-2x6` y mazos cilíndricos de cables traseros).
- API: `hasModel(modelId)`, `open(modelId, extraMeta)` y `close()`. Gestiona arrastre orbital mediante Pointer Events, zoom con rueda/botones, presets (`Isométrica`, `Frontal`, `Trasera / Inferior`, `Cantos / Conectores`), auto-giro con `requestAnimationFrame` y nota contextual dinámica según el ángulo actual (`front`, `back`, `edge`).

### 4.8 `js/uefi.js`
- **`PCSim.UEFI`**: implementa la Fase 8 en `#uefi-layer`.
- Estado creado por `createInitialState(levelId)`: reloj en `2020-01-01 00:00` (`clockValidated: false`), orden Boot desordenado (`sata`, `pxe`, `nvme`, `usb`), `csmEnabled` activo en ASIR, `tpmEnabled` inactivo en SMR/ASIR, `secureBoot: false`, `virtCpu: false`, `virtIommu: false`.
- Validaciones destacadas:
  - `checkDateTimeMatch(dateStr, timeStr, toleranceMin)`: exige fecha exacta de hoy y hora dentro de ±`toleranceMin` minutos (30 FPB / 15 SMR / 5 ASIR), soportando cruce de medianoche.
  - Contraseña de administrador: longitud mínima `cfg.minPassLen` (4 SMR / 8 ASIR) y mezcla alfanumérica obligatoria si `cfg.requireStrongPass` (ASIR).
  - Comunicación con `app.js` mediante callbacks: `onUefiChanged`, `onUefiStepSync(msg)`, `onUefiError(msg, stepId)` y `onUefiSaveAndExit()` (que tras validar arranca la Fase 9 SO-Linux).

### 4.9 `js/os-installer.js`
- **`PCSim.OSInstaller`**: implementa la Fase 9 en `#os-layer` como un asistente de instalación de **SO-Linux 24.04 LTS** (marca y logotipo neutros) con 7 pasos: `locale`, `network`, `software`, `partitions`, `account`, `summary` y `grub → terminal` (`os_verify`).
- Reconoce los dos discos montados (`/dev/nvme0n1` 1000 GB y `/dev/sda` 500 GB) con barras gráficas de ocupación y nomenclatura real Linux (`/dev/nvme0n1p1..n` y `/dev/sda1..n`), más opciones avanzadas **`LVM`** (`vg_solinux`), cifrado **`LUKS`** (`crypt_home`) y **`RAID 1`** software (`/dev/md0`, opcional extra).
- Niveles progresivos (`PCSim.LEVELS[levelId].os`):
  - **FP Básica**: guías paso a paso visibles, particionado guiado en NVMe, DHCP, escritorio completo + actualizaciones, clave ≥ 4 y terminal guiada (`lsblk`, `ip a`).
  - **SMR**: particionado manual GPT obligatorio (`/boot/efi` FAT32 ≥ 300 MB, `/` ext4 ≥ 30 GB, `swap` ≥ 2 GB), DHCP o IPv4 estática válida, clave ≥ 6 y terminal (`lsblk`, `ip a`, `free -h`, **`sudo adduser <nombre>`** para crear una segunda cuenta de usuario local + `id`/`groups`).
  - **ASIR**: sin guías FPB, **IPv4 estática obligatoria** con validación de subred CIDR/puerta de enlace/DNS (en Examen, subred asignada aleatoriamente desde `ASIR_EXAM_SUBNETS`), `OpenSSH Server` + utilidades de red/KVM, particionado GPT avanzado con `/home` separada y **`LVM` o cifrado `LUKS` obligatorio**, clave robusta ≥ 8 sin auto-login y **laboratorio de administración en terminal** (`lsblk`, `ip a`, `systemctl status ssh`, `sudo adduser`, `sudo ufw enable`, `sudo ufw allow 22/tcp`, `ss -tulpn`, `chmod` + comandos reales `ufw status`, `ls -l`, `cat /etc/fstab`, `ip r`, `ping`, `htop`).
- API: `ASIR_EXAM_SUBNETS`, `createInitialState(levelId, examOverrides)`, `evaluateCriteria(os, levelId)`, `applyAutoComplete(os, levelId)`, `buildSummaryText(os, levelId)` y `render(state, callbacks)`.

### 4.10 `js/compatibility.js`
- **`PCSim.Compatibility`**: actividad didáctica offline en `#compat-modal` (accesible desde la pantalla de bienvenida y el HUD en Modo Aprender/Explorar, oculta en Examen) con **6 casos prácticos de presupuestos** (`CASES`): socket CPU/placa (`AM5` vs `LGA 1700`), `DDR4` vs `DDR5`, potencia/conectores PSU, factor de forma (`ATX` vs `Mini-ITX`), protocolo/longitud `M.2 NVMe` y refrigeración/TDP.
- En cada caso el alumnado detecta primero la pieza incompatible y selecciona después el recambio válido, con marcador, explicación técnica y persistencia de casos resueltos en `hwsim_compat_v1`.
- API: `CASES`, `getSolvedCount()`, `open()` y `close()`.

### 4.11 `js/explore.js`
- **`PCSim.Explore`**: implementa el Modo Explorar en `#explore-layer`.
- **`ITEMS`**: 14 fichas (`exp_mobo`, `exp_cpu`, `exp_ram`, `exp_m2`, `exp_cooler`, `exp_psu`, `exp_gpu`, `exp_ssd_sata`, `exp_case`, `exp_rear`, `exp_cables`, `exp_uefi`, `exp_server_mobo`, `exp_server_psu`).
- Cada ficha incluye `hotspots[]` (`num`, `x%`, `y%`, `title`, `desc`), `specs[][]`, `tips[]`, `quiz` (`q`, `options[]`, `correct`, `explain`) y opcionalmente `viewer3d`, `examples[]`, `isFullScene`, `isUefiDiagram` o `labelGuide` (guía visual de etiqueta DDR5).

### 4.11b `js/scorm.js` e `imsmanifest.xml`
- **`PCSim.SCORM`**: wrapper SCORM 1.2 compatible con Moodle (para todos los niveles: FPB, SMR y ASIR) y 100 % inocuo en `file://` o GitHub Pages.
- Registra el **tiempo real de uso/estudio activo** (cuando `document.visibilityState === 'visible'`) desglosado por modo (`learn`, `exam`, `explore`, `troubleshoot`, `psucalc`) en `hwsim_usage_stats_v1`, lo envía a Moodle vía `cmi.core.session_time` + `cmi.suspend_data` y reporta la calificación del Modo Examen (`cmi.core.score.raw`, `min=0`, `max=10`, `cmi.core.lesson_status = passed/failed`).
- `imsmanifest.xml` (versión `2.0`) declara explícitamente los **68 recursos de ejecución** (HTML, CSS, 19 scripts JS y los 46 gráficos de `assets/`, incluyendo PC ATX y Servidor Rack 2U) para superar validadores estrictos SCORM 1.2 en Moodle al comprimir el contenido en `.zip`.

### 4.11c `js/troubleshoot.js` (Modo Independiente `AVERÍAS`)
- **`PCSim.Troubleshoot`**: renderiza en `#troubleshoot-layer` **7 casos guiados de taller** (`psu_off`, `ram_unseated`, `cpu_pwr_missing`, `video_on_mobo`, `overheat_fan`, `boot_order_sata`, `asir_net_down`) con banco SVG (monitor, ventilador giratorio, buzzer POST y 4 LEDs EZ-Debug `CPU/DRAM/VGA/BOOT`), pestañas de inspección (`Interior torre`, `Panel trasero`, `UEFI / SO`) y diagnóstico interactivo persistido en `hwsim_troubleshoot_v1`.

### 4.11d `js/psu-calc.js` (Modo Independiente `CALC. PSU/SAI`)
- **`PCSim.PsuCalc`**: renderiza en `#psucalc-layer` el configurador de potencia con 3 presets (`Oficina FPB`, `Gaming SMR`, `Servidor ASIR`), cálculo por raíles (`+12 V` e intensidad en amperios frente a `+5 V / +3,3 V`), recomendación ATX 3.1, eficiencia **80 Plus** (consumo AC en enchufe, calor disipado y coste €/año) y cálculo de **SAI/UPS** (`VA = W / cos φ`, autonomía en minutos y recomendación PFC Activo / onda senoidal pura).

### 4.11e `js/benchmarks.js` (Solo Modo Aprender)
- **`PCSim.Benchmarks`**: modal `#bench-modal` accesible únicamente desde `#btn-benchmarks` en **Modo Aprender** (oculto en Examen). Ofrece 3 pestañas visuales SVG: **RAM Dual Channel vs Single Channel** (reflejando `state.installedRamSlots`), **Almacenamiento NVMe vs SATA vs HDD** y **Curva Térmica Aire vs Líquida AIO 240 mm** con conmutador de flujo de aire obstruido frente al límite de 95 °C (*Thermal Throttling*).

### 4.11f `js/study-hub.js` (Solo Modo Aprender)
- **`PCSim.StudyHub`**: modal `#study-modal` accesible únicamente desde `#btn-study-hub` en **Modo Aprender** (oculto en Examen), con 3 pestañas:
  1. **Glosario Técnico Buscable** (36 términos filtrables por texto y categoría con acceso directo al Visor 3D, incluidos componentes de Servidor Rack 2U).
  2. **Banco de Test Teórico de 50 preguntas** (`16 FPB + 18 SMR + 16 ASIR`) con modos rápido (10 aleatorias), por nivel o banco completo (50), explicaciones técnicas y progreso en `hwsim_study_quiz_v1`.
  3. **Panel de Progreso Global y Tiempo de Estudio**: muestra tiempo total/sesión/desglose por modo (`PCSim.SCORM.getUsageStats()`) y barras unificadas de Aprender, Explorar, Compatibilidad, Averías y Test teórico.

### 4.12 `js/pdf-report.js` y `verificador.html`
- **`PCSim.PdfReport`**: generador PDF 1.4 puro, exportador CSV (UTF-8 BOM `;`), resumen copiable para Séneca/Moodle y verificador de integridad sin librerías externas.
- `computeVerificationCode(report)`: calcula `HWSIM-XXXX-XXXX-XXXX` usando dos hashes deterministas de 32 bits (FNV-1a + mezcla multiplicativa) sobre datos del alumno, nota, errores, pistas, duración, notas de cada CE y timestamp ISO.
- `buildVerifyToken(report)` y `verifyToken(rawText)`: generan y validan la cadena compacta `HWSIM1|...` incluida en el CSV y en el resumen copiable.
- `verificador.html`: herramienta docente offline independiente que carga `js/pdf-report.js` para validar tokens `HWSIM1|...`, archivos `.csv` o datos manuales del PDF.
- `buildPdfBytes(report)` / `download(report)` / `downloadCsv(report)`: generan y descargan el PDF A4 o el CSV oficial.

### 4.13 `js/stage.js`
- **`PCSim.Stage`**: gestiona `#stage-viewport` y las 3 capas del lienzo 16:9 (`#installed-layer`, `#svg-layer`, `#hotspot-layer`).
- **Regla fundamental de coordenadas:**
  - Piezas instaladas, tornillos y hotspots: **porcentajes (`0..100%`)** relativos a `#stage-canvas`.
  - Cables SVG y conectores (`drawCable`, `drawPlugHead`, interruptor PSU): **unidades del `viewBox="0 0 1280 720"`**. Conversión rápida: `svgX = pctX * 12.8`, `svgY = pctY * 7.2`.
- Animaciones activadas cuando `state.justInstalledStepId === step.id` (ventana de 1.750 ms):
  - `cpu_chip`: caída de CPU + cierre de tapa metálica (`load plate`) + cierre de palanca.
  - Tornillos (`addScrewBatch`): aparición escalonada + pulso + destornillador animado en los 4 primeros.
  - Cables (`drawCable` con `animate: true`): animación `stroke-dashoffset` de origen a destino.
- En `renderHotspots()`: solo genera hotspots para pasos **pendientes y desbloqueados** en la vista actual para evitar que zonas bloqueadas intercepten clics de pasos anteriores, prioriza `z-index` en las ranuras RAM seleccionadas y admite `step.extraTargets[]` (usado en `srv_paste` y `srv_heatsinks` sobre los dos sockets sin invadir las ranuras centrales DDR5 ECC). En Modo Examen reduce `guideMode` a `'subtle'` (FPB) o `'hidden'` (SMR/ASIR).
- **Elementos vectoriales/CSS refinados en el escenario:**
  - `drawPlugHead()`: cabezales enchufados con sombra de contacto, bisel superior y pestaña/clip de retención.
  - Perfil lateral de GPU instalada (`.gpu-installed-side`): soporte metálico trasero, backplate, aletas de aluminio del disipador, heatpipe de cobre, indicador LED y conector hembra PCIe de 8 cavidades.
  - Módulos RAM vistos desde arriba (`.ram-top-stick`): disipador anodizado azul con ranuras de aletas y barra difusora superior.
  - Chapa trasera I/O (`.io-shield-installed`) e interruptor basculante trasero PSU (`0 / I`) con relieve e iluminación de estado.
  - `renderAirflowOverlay()`: capa didáctica animada de flujo de aire térmico (entrada frontal/PSU fría en azul y extracción trasera/superior caliente en rojo) activable en Modo Aprender desde `#btn-airflow`.

### 4.14 `js/app.js`
- Controlador central. Mantiene `state`, enlaza todos los eventos DOM en `initEvents()` y coordina los sub-flujos complejos:
  - **Lanzador de inicio multi-equipo en 2 pasos (`#difficulty-modal` + `syncWelcomeLevelUI`)**: Paso 1 con selector de **Equipo** (`#equipment-selector`: `PC Sobremesa ATX` / `Servidor Rack 2U`), selector compacto de **Nivel** (`#level-selector`: `FP Básica / SMR / ASIR`) y desplegable técnico colapsable (`#level-details-accordion`); Paso 2 con tarjetas protagonistas para `Montar y Aprender` (`#btn-start-sim`) y `Modo Examen` (`#btn-welcome-exam`, mostrando equipo y nivel activos) y accesos directos a `Explorar piezas`, `Taller de Averías`, `Compatibilidad` y `Calc. PSU / SAI`. En la barra superior, `#btn-change-equipment` y `#btn-change-level` permiten alternar equipo o nivel en cualquier momento.
  - **Cadena de validación (`handleTargetInteract`)**: trampa HDMI placa → ranura RAM / Dual Channel → coincidencia destino-pieza → Chapa I/O antes de placa → orden de cable AC (ASIR) → desvío a modal `F_PANEL` (SMR/ASIR) → desvío a modal de acoplamiento de conectores de cables (`openCableAlignModal`) → desvío a ruleta de rotación (`openAlignWidget`) → `completeStep()`.
  - **Modal de acoplamiento de cables (`#cable-align-modal`)**: muestra cara a cara el conector fijo del equipo y el cabezal girable del cable (`state.pendingCableAlign`). En Modo Aprender muestra también la franja eléctrica/señal (`#cable-align-electrical`) y con `showAlignCue: true` (FP Básica) resalta en verde la orientación correcta; en SMR/ASIR y Modo Examen exige inspeccionar las guías físicas sin chivato (y en Examen oculta toda información de ayuda) y registra errores en `recordMistake(..., step.id)` bajo el CE BOJA del cable.
  - **Guía de conectores, voltajes y señales (`#connectors-guide-modal`, solo Modo Aprender)**: accesible desde `#btn-connectors-guide` en el HUD superior y desde `#learn-part-card` (`#lpc-electrical` al seleccionar cualquier cable). Muestra los raíles ATX (`POWER_RAILS`) y la cuadrícula filtrable (`Todos`, `Alimentación`, `Solo información`, `Mixtos`) con las miniaturas SVG de conector y cabezal, voltajes y señales de datos/control.
  - **Modal zoom `F_PANEL`**: modo `'pairs'` (4 bloques dobles en SMR) y modo `'pins'` (pines individuales 1–8 con polaridad `+/−` en ASIR; pines 9 NC y 10 KEY bloqueados).
  - **Avance automático de fases**: al completar cualquier fase 1..6, espera 1.200 ms (1.550 ms si terminó con tornillos) y pasa a la siguiente fase. La Fase 7 espera a que el alumno active el interruptor PSU (`0 → I`) y pulse `Encender PC` para pasar a la Fase 8 UEFI.
  - **Atajos de teclado**:
    - `Escape`: cierra `#compat-modal`, `#connectors-guide-modal`, `#viewer3d-modal`, el modal de acoplamiento de cables (`#cable-align-modal`) o la ruleta de alineación.
    - `F10`: guarda y valida UEFI cuando `state.currentView === 'uefi_setup'`.
    - `ArrowLeft`, `ArrowRight`, `R`, `Enter`: controlan tanto el modal de acoplamiento de cables (`state.pendingCableAlign`) como la ruleta de rotación (`state.pendingAlign`).

### 4.15 `index.html` y `css/styles.css`
- **IDs DOM críticos acoplados a JS:** `#difficulty-modal`, `#level-selector`, `#level-details-accordion`, `#level-details-name`, `#welcome-learn-level-chip`, `#welcome-exam-level-chip`, `#btn-start-sim`, `#btn-welcome-exam`, `#btn-welcome-explore`, `#btn-welcome-troubleshoot`, `#btn-welcome-compat`, `#btn-welcome-psucalc`, `#resume-session-banner`, `#app-shell`, `#btn-board-mode`, `#btn-colorblind-mode`, `#btn-mode-troubleshoot`, `#btn-mode-psucalc`, `#accordion-container`, `#stage-viewport`, `#stage-canvas`, `#stage-bg-img`, `#installed-layer`, `#svg-layer`, `#hotspot-layer`, `#uefi-layer`, `#os-layer`, `#explore-layer`, `#troubleshoot-layer`, `#psucalc-layer`, `#learn-part-card`, `#align-widget`, `#feedback-toast`, `#mat-tray`, `#btn-compat-challenge`, `#compat-modal`, `#btn-benchmarks`, `#bench-modal`, `#btn-study-hub`, `#study-modal`, `#btn-airflow`, `#btn-connectors-guide`, `#connectors-guide-modal`, `#btn-print-connectors`, `#cable-align-modal`, `#fpanel-modal`, `#exam-start-modal`, `#post-modal`, `#btn-copy-summary`, `#btn-download-csv`, `#viewer3d-modal`, `#help-modal`.
- **Arquitectura CSS (`css/styles.css`):** define variables de color en `:root`, mantiene el lienzo en `aspect-ratio: 16 / 9`, aplica overrides temáticos mediante `.app-shell.exam-mode`, `.app-shell.explore-mode`, `.app-shell.troubleshoot-mode`, `.app-shell.psucalc-mode`, `body.board-mode` (Modo Pizarra) y `body.colorblind-mode` (accesibilidad daltonismo WCAG con paleta Okabe-Ito azul `#0072B2` vs naranja `#D55E00`, tramas geométricas, bordes diferenciados y símbolos en toda la interfaz: barra superior, acordeón, modos, hotspots, alfombrilla, ruleta/cables, toasts, flujo térmico, quizzes, voltajes, particiones, PSU y benchmarks + `:focus-visible`), incluye estilos `@media print` para la ficha imprimible de conectores y media queries responsive (hasta 1460 px / 1380 px / 1080 px).

---

## 5. Guías rápidas de modificación (para humanos y agentes)

### 5.1 Añadir o modificar un paso/componente de montaje
Un `step.id` enlaza **4 archivos** (5 si es un cable con vista de cabezal y conector); asegúrate de actualizarlos todos de forma coherente:
1. **`js/phases.js`**: añade o edita el objeto dentro de `PCSim.PHASES[i].steps` (`id`, `label`, `shortLabel`, `img`/`svgIcon`, `requires`, `target`, `align`, `successMsg`).
2. **`js/cable-connectors.js`** *(si es un cable)*: añade o refina su entrada en `CONNECTORS[step.id]` (`renderSocket`, `renderPlug`, ángulos y texto de guía mecánica).
3. **`js/stage.js`**: añade el bloque `if (done.has('<step.id>'))` en la vista correspondiente (`renderMotherboardView`, `renderCaseInteriorView` o `renderCaseRearView`) para dibujar el componente, tornillos o cable SVG cuando se complete.
4. **`js/learn-details.js`**: añade la entrada `PCSim.LEARN_DETAILS['<step.id>']` con descripción, ejemplos modernos y `viewer3d` (si aplica).
5. **`js/curriculum-andalucia.js`**: añade el nuevo `step.id` al array `steps` del Criterio o Criterios de Evaluación correspondientes en `fpb`, `smr` y `asir` para que sus errores y pistas puntúen en Modo Examen.

### 5.2 Modificar dificultad o reglas de un nivel (`fpb`, `smr`, `asir`)
- Edita `PCSim.LEVELS[levelId]` en **`js/config.js`** (guías, Dual Channel, vídeo GPU, chapa I/O, modo `F_PANEL`, orden AC y requisitos `uefi`).
- Si cambias textos visibles de las características de cada nivel, actualiza también **`index.html`** (`#level-selector`, `#level-details-accordion` y `#help-modal`) y la tabla comparativa en **`README.md`**.

### 5.3 Ajustar criterios de evaluación, pesos o penalizaciones BOJA
- Edita **`js/curriculum-andalucia.js`** (`CURRICULUM[levelId].scoring` y `CURRICULUM[levelId].criteria`).
- **Invariante obligatorio:** la suma de `weight` de todos los criterios de un mismo nivel debe ser exactamente **100**.
- Revisa el resumen en **`README.md`** (tabla de niveles) si cambian el número de CE, el tiempo objetivo o las penalizaciones.

### 5.4 Añadir un nuevo modelo al Visor 3D
1. En **`js/viewer3d.js`**: crea la función constructora `build<Nombre>3D(root)` usando `createBox`, `createPlane`, `createCylinderZ`, etc., y regístrala en `MODELS['<modelId>']` con `title`, `subtitle`, `defaultRot`, `edgeRot`, `sideLabels` y `build`.
2. En **`js/learn-details.js`**: añade `viewer3d: '<modelId>'` en los pasos correspondientes.
3. En **`js/explore.js`**: añade `viewer3d: '<modelId>'` en la ficha correspondiente de `EXPLORE_ITEMS`.
4. Actualiza el listado de componentes 3D en **`README.md`** y en la sección 4.7 de este archivo.

### 5.5 Añadir o editar una ficha del Modo Explorar
- Edita `EXPLORE_ITEMS` en **`js/explore.js`**.
- El contador en la barra lateral (`tag-mode-explore`) se actualiza dinámicamente en `app.js` con `PCSim.Explore.ITEMS.length`, pero conviene actualizar el texto inicial estático en **`index.html`** (`<span class="mode-tag" id="tag-mode-explore">12 fichas</span>`) y el número en **`README.md`**.

### 5.6 Invalidación de caché (GitHub Pages / Moodle)
- Los scripts en **`index.html`** y algunos assets actualizados en **`js/phases.js` / `js/explore.js` / `js/stage.js`** llevan query strings de versión (`?v=2`, `?v=3`). Al publicar cambios importantes en CSS/JS/imágenes en GitHub Pages, incrementa el número `?v=` para evitar que los navegadores del aula sirvan versiones cacheadas.

---

## 6. Verificación recomendada tras cualquier cambio

Al ser un proyecto sin compilación, tras modificar código se recomienda:
1. Comprobar sintaxis JavaScript de todos los archivos `js/*.js` (por ejemplo con `node --check` si Node.js está disponible).
2. Abrir `index.html` y `verificador.html` en el navegador (tanto por `file://` como por servidor local) y verificar sin errores en la consola:
   - Flujo completo de las **9 fases** en **Aprender** (incluyendo ruleta, orientación de cables, `F_PANEL`, salto de fase, terminal SMR/ASIR, `📊 Benchmarks`, `📚 Estudio y Test` y apertura del Visor 3D desde ficha y desde el glosario).
   - Flujo en **Examen**: modal inicial, aleatoriedad, ausencia de `Benchmarks`/`Estudio`, tabla de 8 CE en el modal POST, descarga de **PDF/CSV** y validación en `verificador.html`.
   - Modos independientes **EXPLORAR** (12 fichas), **AVERÍAS** (7 casos + pitidos POST + LEDs) y **CALC. PSU/SAI** (80 Plus + SAI).
   - **SCORM 1.2** (con API simulada o en Moodle) y modos **Pizarra** / **Daltonismo** sin recortes en pantallas ~1060 px.
3. Actualizar **`documentación.md`** (y comentarios en el código modificado) y revisar **`README.md`**.
