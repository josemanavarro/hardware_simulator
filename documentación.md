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
│   ├── styles.css              # Estilos base (~7.120 líneas): tema Cisco, Pizarra, Daltonismo WCAG, 5 modos, Benchmarks, Estudio, UEFI, SO-Linux y 3D
│   └── phone.css               # Estilos encapsulados del Smartphone Moderno (animaciones ESD/calor/ventosa/bisagra, mapa térmico, calibración, FPC, filtro Explorar y canvas WebGL)
├── js/                         # 24 módulos (23 IIFE + vendor/three.min.js; orden de carga ESTRICTO)
│   ├── scorm.js                # 1. Wrapper SCORM 1.2 (Moodle) y registro de tiempo de estudio por modo (PCSim.SCORM)
│   ├── config.js               # 2. Equipos (pc/server/phone), niveles (fpb/smr/asir) y vistas (PCSim.EQUIPMENTS, LEVELS, VIEWS)
│   ├── curriculum-andalucia.js # 3. Normativa BOJA y motor de notas por CE (solo PC ATX y Servidor Rack 2U; Smartphone excluido)
│   ├── audio.js                # 4. Efectos sonoros Web Audio API + pitidos POST + heat/calibrationOk (PCSim.Audio)
│   ├── phases.js               # 5. Fases de PC ATX (9 fases · 43 pasos), Servidor Rack 2U (7 fases · 38 pasos) y router getPhases()
│   ├── cable-connectors.js     # 6. Catálogo, renderizados SVG y ficha eléctrica/señal de 14 conectores + raíles ATX (PCSim.CableConnectors)
│   ├── learn-details.js        # 7. Fichas ampliadas y ejemplos comerciales del Modo Aprender (PCSim.LEARN_DETAILS)
│   ├── phone-data.js           # 8. Datos integrales Smartphone Moderno: 8 fases/32 pasos, 4 puntas, 6 FPC, 32 fichas Aprender y 12 fichas Explorar
│   ├── vendor/three.min.js     # 9. Three.js 100 % offline para las 11 maquetas PBR del Smartphone Moderno
│   ├── phone-viewer3d.js       # 10. Motor WebGL PBR (11 maquetas `phone_*`) delegado desde PCSim.Viewer3D
│   ├── viewer3d.js             # 11. Motor 3D CSS 360° (11 modelos PC/Servidor) + fachada unificada con PhoneViewer3D (22 modelos totales)
│   ├── uefi.js                 # 12. Simulador UEFI/BIOS de Fase 8 PC / Fase 6 Servidor (PCSim.UEFI)
│   ├── os-installer.js         # 13. Simulador de instalación SO-Linux 24.04 LTS + laboratorio terminal (PCSim.OSInstaller)
│   ├── phone-calibration.js    # 14. Asistente de Calibración Post-Reparación de Fase 8 Smartphone en #calibration-layer (PCSim.PhoneCalibration)
│   ├── compatibility.js        # 15. Reto de Compatibilidad Hardware con 6 casos prácticos (PCSim.Compatibility)
│   ├── explore.js              # 16. Modo Explorar con 26 fichas (12 PC + 2 Servidor 2U + 12 Smartphone), filtro por plataforma, hotspots y mini-tests
│   ├── troubleshoot.js         # 17. Modo Averías independiente con 7 casos, pitidos POST y LEDs EZ-Debug (PCSim.Troubleshoot)
│   ├── psu-calc.js             # 18. Modo Calculadora PSU, raíles +12 V, 80 Plus y SAI/UPS (PCSim.PsuCalc)
│   ├── benchmarks.js           # 19. Monitor de sensores, temperaturas y benchmarks solo en Modo Aprender PC/Servidor (PCSim.Benchmarks)
│   ├── study-hub.js            # 20. Glosario buscable (48 términos, incl. Smartphone), 60 preguntas test (10 Smartphone) y Progreso Global (solo Aprender PC/Servidor)
│   ├── pdf-report.js           # 21. Generador binario PDF 1.4, CSV (con tiempo de estudio) y verificador HWSIM offline (PCSim.PdfReport)
│   ├── phone-stage.js          # 22. Motor visual 16:9 del Smartphone Moderno (phone_closed/phone_open/phone_rear y mapa térmico cámara de vapor)
│   ├── stage.js                # 23. Motor de renderizado 16:9, capas de modos (#calibration-layer incl.), flujo térmico y hotspots (PCSim.Stage)
│   └── app.js                  # 24. Controlador principal, 3 equipos, 5 modos, exclusión examen móvil, accesibilidad y ciclo de vida
└── assets/
    ├── logo-retro-pc.svg       # Logotipo SVG (cabecera, modal bienvenida y favicon)
    ├── stages/                 # 9 fondos 16:9 calibrados (3 PC ATX + 3 Servidor Rack 2U + 3 Smartphone Moderno)
    └── parts/                  # 53 PNG transparentes optimizados (26 PC ATX/cables/SAI + 13 Servidor Rack 2U + 14 en parts/phone/)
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
- **`PCSim.EQUIPMENTS`**: catálogo multi-equipo con `pc` (*PC Sobremesa ATX*, 9 fases, `allowExam: true`), `server` (*Servidor Rack 2U*, 7 fases, `allowExam: true`) y `phone` (*Smartphone Moderno*, 8 fases, `allowExam: false` — solo práctica guiada y exploración, excluido del Modo Examen BOJA).
- **`PCSim.LEVELS`**: diccionario con claves `fpb`, `smr`, `asir`. Controla:
  - Ayudas visuales: `guideMode` (`'full' | 'subtle' | 'hidden'`), `showAlignCue`.
  - Validaciones técnicas: `requireDualChannel`, `requireGpuVideo`, `requireIoShieldFirst`, `fpanelMode` (`'block' | 'pairs' | 'pins'`), `requirePowerOrder`, `strictBatterySafety` (orden ESD batería en Smartphone) y `strictAdhesiveSeal` (junta IP68 obligatoria en SMR/ASIR).
  - Parámetros UEFI (`level.uefi`): `highlightTargets`, `allowAutoClock`, `requireBootSecondNvme`, `requireCsmDisabled`, `requireTpm`, `requireAdminPass`, `minPassLen`, `requireStrongPass`, `requireIommu`, `clockToleranceMin`.
  - Parámetros SO-Linux (`level.os`): `showGuides`, `allowGuidedPartition`, `requireNvmeTarget`, `requireSeparateHome`, `minEfiMb`, `minRootGb`, `minSwapGb`, `minHomeGb`, `requireStaticIp`, `requireSshServer`, `requireAdminTools`, `requireThirdPartyUpdates`, `requireLvmOrLuks`, `verifyCommands[]`, `minUserPassLen`, `requireStrongUserPass`, `forbidAutoLogin`.
  - *Nota:* la propiedad `examPenaltyPerMistake` existe en `PCSim.LEVELS` por compatibilidad histórica, pero el motor actual de calificación de exámenes utiliza los baremos específicos de `PCSim.Curriculum.DATA[levelId].scoring`.
- **`PCSim.VIEWS`**: metadatos de las 12 vistas (`case_interior`, `motherboard_top`, `case_rear`, `server_mobo`, `server_chassis`, `server_io`, `uefi_setup`, `os_install`, `phone_closed`, `phone_open`, `phone_rear`, `calibration_suite`), incluyendo título del HUD y ruta de imagen de fondo.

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
- Métodos: `setEnabled(val)`, `isEnabled()`, `rotate()`, `snap()`, `screw()`, `error()`, `phaseComplete()`, `postBeep()`, `heat()`, `calibrationOk()`, `beepCode(pattern)` (`'none' | 'ok' | 'ram_3long' | 'vga_1long_2short' | 'cpu_continuous' | 'overheat_siren'`).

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

### 4.7 `js/viewer3d.js` y `js/phone-viewer3d.js`
- **`PCSim.Viewer3D`**: fachada unificada alojada en `#viewer3d-modal` que combina dos motores offline sin colisiones:
  1. **Motor CSS 3D (`js/viewer3d.js`)** — **11 modelos de PC ATX y Servidor Rack 2U**: `mobo`, `server_mobo`, `cpu`, `ram`, `cooler`, `gpu`, `m2`, `ssd`, `psu`, `server_psu` y `connectors`.
  2. **Motor WebGL PBR Three.js (`js/vendor/three.min.js` + `js/phone-viewer3d.js`)** — **11 maquetas PBR del Smartphone Moderno (`phone_*`)**: `phone_chassis`, `phone_display`, `phone_rear_glass`, `phone_battery`, `phone_vapor`, `phone_logic_board`, `phone_camera`, `phone_biometric`, `phone_haptic`, `phone_usbc_speaker` y `phone_tools`.
- Cuando `PCSim.Viewer3D.open(modelId)` recibe una clave `phone_*`, oculta `.viewer3d-scene`, muestra `#viewer3d-webgl-canvas` y delega arrastre orbital, rueda, presets, zoom y auto-giro a `PCSim.PhoneViewer3D`; al abrir un modelo PC/Servidor vuelve al motor CSS 3D.

### 4.7b Módulos satélite del equipo Smartphone Moderno (`phone-data.js`, `phone-stage.js`, `phone-calibration.js`, `css/phone.css`)
- **`js/phone-data.js`**: define `PCSim.PHONE_SCREW_BITS` (`P2`, `Y000`, `3IP`, `PH000`), `PCSim.PHONE_TOOL_ICONS`, `PCSim.PHONE_PHASES` (**8 fases · 31 pasos** organizados en flujo real **Desmontaje pieza a pieza → Montaje pieza a pieza → Test Visual**):
  - **Fases 1–4 (Desmontaje completo):**
    1. `phone_dis_opening`: apagado directo pulsando «⏻ Apagar» en la parte inferior de la pantalla encajada al chasis (sin visor 3D), retirada de 2× Pentalobe P2, desplazamiento del teléfono a la **Cama Caliente 80 °C**, apertura con **Ventosa 3D + púas** (bisagra 3D revelando el interior), desconexión prioritaria del flex de batería y extracción directa moviendo la propia pantalla OLED abierta a la Bandeja ESD lateral.
    2. `phone_dis_modules`: extracción pieza a pieza hacia la Bandeja ESD de Triple Cámara 48 MP + LiDAR, Módulo Biométrico 3D, Placa Lógica Apilada (SoC 3 nm) y bloque inferior (USB-C, motor háptico LRA y altavoz).
    3. `phone_dis_battery`: extracción de Cámara de Vapor de Cobre y desmontaje real de la batería (**retirar 14× Torx Plus 3IP → pulso 12 V para despegar adhesivo → extraer bandeja metálica**, dejando el chasis 100 % vacío).
    4. `phone_dis_rear`: calentamiento trasero en Cama 80 °C, retirada de la tapa trasera de vidrio dejando **al descubierto la bobina magnética Qi2, flex FPC y chapa Y000**, y desconexión del flex Qi2.
  - **Fases 5–7 (Montaje completo en orden inverso):** cierre trasero Qi2/Y000/tapa, batería en bandeja + 14× 3IP + pad + cámara de vapor (Fase 5), placa lógica + biometría 3D + triple cámara 48 MP con buses FPC cara a cara (Fase 6), y bloque inferior + sello IP68 + flex OLED + reconexión de batería **en último lugar** + cierre 2× Pentalobe P2 (Fase 7).
  - **Fase 8 (Test Visual y Calibración):** `phone_seal_calibration` (`post_calibration_run`).
  - Incluye además `PCSim.PHONE_CONNECTORS` (6 buses FPC con SVG zócalo/cabezal y guía de puntas), `PCSim.PHONE_LEARN_DETAILS` (31 fichas fusionadas en `PCSim.LEARN_DETAILS`, con `viewer3d: null` en `prep_poweroff`) y `PCSim.PHONE_EXPLORE_ITEMS` (12 fichas anexadas a `PCSim.Explore.ITEMS`).
- **`js/phone-stage.js`**: renderiza sobre `#stage-canvas` las vistas `phone_closed`, `phone_open` y `phone_rear` (pantalla encendida calibrada en `{x:39.75%, y:10.45%, w:20.5%, h:79.1%}` con `border-radius: 17.5% / 7.8%`, Estación Cama Caliente 80 °C, Ventosa 3D esculpida, Bandeja ESD lateral derecha de piezas desmontadas, encaje `fit-fill` exacto de `battery_tray.png`, `thermal_pad.png` en la cavidad fresada del SoC `{41.85%, 21.1%, 7.55%, 8.4%}` y `vapor_chamber.png` con recorte L transparente sobre todo el canal térmico `{53.1%, 31.3%, 6.4%, 44.8%}`, cavidad trasera Qi2 al descubierto y mapa térmico de cámara de vapor) e inyecta los controles interactivos directos (`renderInteractiveOverlays`: botón Apagar, teléfono arrastrable a cama caliente y piezas extraíbles directamente arrastrables a la Bandeja ESD).
- **`js/phone-calibration.js`**: renderiza en `#calibration-layer` la **Suite de Test Visual y Calibración** (Fase 8) con un smartphone animado en vivo a la izquierda y 5 pruebas interactivas a la derecha (matriz OLED 120 Hz/táctil, anillo Qi2 25 W + BMS, escáner facial IR 30.000 pts, visor triple cámara OIS + LiDAR y termografía + onda háptica LRA con vibración + USB-C 10 Gbps).
- **Reglas de exclusión del Examen y HUD móvil:** `PCSim.EQUIPMENTS.phone.allowExam = false` deshabilita el botón de Examen en la bienvenida al seleccionar Smartphone, limita `#exam-start-modal` exclusivamente a `PC ATX` y `Servidor Rack 2U` (mostrando aviso `#exam-phone-notice` si se pulsa `EXAMEN` desde el teléfono), oculta `📚 Estudio y Test`, `📊 Benchmarks` y `🧩 Compatibilidad` en el modo teléfono y muestra en el resumen final solo la verificación de taller sin opciones de examen.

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
- **`ITEMS`**: **26 fichas** etiquetadas por `equipment` (`'pc' | 'server' | 'phone'`): 12 de PC ATX, 2 de Servidor Rack 2U (`exp_server_mobo`, `exp_server_psu`) y 12 de Smartphone Moderno (inyectadas desde `PCSim.PHONE_EXPLORE_ITEMS`). Incluye filtro por plataforma (`Todas`, `🖥️ PC`, `🗄️ 2U`, `📱 Móvil`) vía `getFilteredItems(filter)`.
- Cada ficha incluye `hotspots[]` (`num`, `x%`, `y%`, `title`, `desc`), `specs[][]`, `tips[]`, `quiz` (`q`, `options[]`, `correct`, `explain`) y opcionalmente `viewer3d`, `examples[]`, `isFullScene`, `isUefiDiagram` o `labelGuide` (guía visual de etiqueta DDR5).

### 4.11b `js/scorm.js` e `imsmanifest.xml`
- **`PCSim.SCORM`**: wrapper SCORM 1.2 compatible con Moodle (para todos los niveles: FPB, SMR y ASIR) y 100 % inocuo en `file://` o GitHub Pages.
- Registra el **tiempo real de uso/estudio activo** (cuando `document.visibilityState === 'visible'`) desglosado por modo (`learn`, `exam`, `explore`, `troubleshoot`, `psucalc`) en `hwsim_usage_stats_v1`, lo envía a Moodle vía `cmi.core.session_time` + `cmi.suspend_data` y reporta la calificación del Modo Examen (`cmi.core.score.raw`, `min=0`, `max=10`, `cmi.core.lesson_status = passed/failed`).
- `imsmanifest.xml` (versión `2.0`) declara explícitamente los **91 recursos de ejecución** (HTML, 2 CSS, 24 scripts JS incl. `three.min.js`, y los 63 gráficos de `assets/`, incluyendo PC ATX, Servidor Rack 2U y Smartphone Moderno) para superar validadores estrictos SCORM 1.2 en Moodle.

### 4.11c `js/troubleshoot.js` (Modo Independiente `AVERÍAS`)
- **`PCSim.Troubleshoot`**: renderiza en `#troubleshoot-layer` **7 casos guiados de taller** (`psu_off`, `ram_unseated`, `cpu_pwr_missing`, `video_on_mobo`, `overheat_fan`, `boot_order_sata`, `asir_net_down`) con banco SVG (monitor, ventilador giratorio, buzzer POST y 4 LEDs EZ-Debug `CPU/DRAM/VGA/BOOT`), pestañas de inspección (`Interior torre`, `Panel trasero`, `UEFI / SO`) y diagnóstico interactivo persistido en `hwsim_troubleshoot_v1`.

### 4.11d `js/psu-calc.js` (Modo Independiente `CALC. PSU/SAI`)
- **`PCSim.PsuCalc`**: renderiza en `#psucalc-layer` el configurador de potencia con 3 presets (`Oficina FPB`, `Gaming SMR`, `Servidor ASIR`), cálculo por raíles (`+12 V` e intensidad en amperios frente a `+5 V / +3,3 V`), recomendación ATX 3.1, eficiencia **80 Plus** (consumo AC en enchufe, calor disipado y coste €/año) y cálculo de **SAI/UPS** (`VA = W / cos φ`, autonomía en minutos y recomendación PFC Activo / onda senoidal pura).

### 4.11e `js/benchmarks.js` (Solo Modo Aprender)
- **`PCSim.Benchmarks`**: modal `#bench-modal` accesible únicamente desde `#btn-benchmarks` en **Modo Aprender** (oculto en Examen). Ofrece 3 pestañas visuales SVG: **RAM Dual Channel vs Single Channel** (reflejando `state.installedRamSlots`), **Almacenamiento NVMe vs SATA vs HDD** y **Curva Térmica Aire vs Líquida AIO 240 mm** con conmutador de flujo de aire obstruido frente al límite de 95 °C (*Thermal Throttling*).

### 4.11f `js/study-hub.js` (Solo Modo Aprender en PC ATX y Servidor 2U)
- **`PCSim.StudyHub`**: modal `#study-modal` accesible únicamente desde `#btn-study-hub` en **Modo Aprender** de PC ATX y Servidor Rack 2U (oculto en Examen y en el modo Smartphone Moderno), con 3 pestañas:
  1. **Glosario Técnico Buscable** (**48 términos** filtrables por texto y categoría —incluyendo 12 términos de `📱 Smartphone` con acceso directo al Visor 3D PBR—).
  2. **Banco de Test Teórico de 60 preguntas** (`16 FPB + 18 SMR + 16 ASIR + 10 Smartphone`) con modos rápido (10 aleatorias), por nivel/temática o banco completo (60), explicaciones técnicas y progreso en `hwsim_study_quiz_v1`.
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
