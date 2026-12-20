/**
 * ============================================================================
 * js/uefi.js — Simulador interactivo de UEFI / BIOS (Fase 8)
 * ============================================================================
 * Renderiza y gestiona la interfaz de firmware UEFI dentro de `#uefi-layer`
 * con 4 pestañas (`Main`, `Advanced`, `Security`, `Boot`), panel lateral de
 * ayuda técnica contextual y validación dependiente del nivel formativo
 * (`PCSim.LEVELS[levelId].uefi`).
 *
 * API pública (`window.PCSim.UEFI`):
 *  - `createInitialState(levelId)`: crea el estado inicial de la UEFI (reloj
 *    desconfigurado en 2020-01-01, orden de arranque incorrecto, seguridad/VM
 *    desactivadas según nivel).
 *  - `evaluateCriteria(uefi, levelId)`: evalúa los 4 bloques de objetivos
 *    (`datetimeOk`, `bootOk`, `securityOk`, `virtOk`) y su desglose detallado.
 *  - `applyAutoComplete(uefi, levelId)`: rellena todos los parámetros válidos
 *    al pulsar "Saltar fase" en Modo Aprender.
 *  - `render(state, callbacks)` / `bindEvents(...)`: renderizado y delegación
 *    de eventos comunicándose con `js/app.js` vía callbacks.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /** Secuencia de arranque inicial (desordenada a propósito para la práctica). */
  const DEFAULT_BOOT_ORDER = [
    { id: 'sata', label: 'SATA6G_1: SSD SATA 2.5" 500 GB', tag: 'SATA' },
    { id: 'pxe', label: 'Network: Realtek PXE IPv4 LAN', tag: 'PXE' },
    { id: 'nvme', label: 'NVMe M.2_1: SSD PCIe 4.0 1 TB', tag: 'NVMe' },
    { id: 'usb', label: 'UEFI USB: Pendrive Instalador SO', tag: 'USB' }
  ];

  const SERVER_BOOT_ORDER = [
    { id: 'sata', label: 'RAID_0: Hardware RAID Array (4×2 TB Hot-Swap)', tag: 'RAID' },
    { id: 'pxe', label: 'Network: Dual 10GbE PXE IPv4 (LACP)', tag: 'PXE' },
    { id: 'nvme', label: 'NVMe M.2_1: Enterprise Boot SSD 1 TB', tag: 'NVMe' },
    { id: 'usb', label: 'UEFI USB / BMC Virtual Media: SO-Linux Server', tag: 'USB' }
  ];

  function isValidPrivateIpv4(ip) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec((ip || '').trim());
    if (!m) return false;
    const nums = m.slice(1).map(Number);
    if (nums.some((n) => n < 0 || n > 255)) return false;
    if (nums[3] === 0 || nums[3] === 255) return false;
    return nums[0] === 10 || (nums[0] === 172 && nums[1] >= 16 && nums[1] <= 31) || (nums[0] === 192 && nums[1] === 168);
  }

  /** Genera un estado UEFI limpio adaptado al nivel, al equipo (`pc` | `server`) y a posibles variaciones de examen. */
  function createInitialUefiState(levelId, examOverrides = null, equipmentId = 'pc') {
    const cfg = PCSim.LEVELS[levelId].uefi;
    const isServer = equipmentId === 'server';
    const baseList = isServer ? SERVER_BOOT_ORDER : DEFAULT_BOOT_ORDER;
    let bootOrder;
    if (examOverrides && Array.isArray(examOverrides.uefiBootOrder) && examOverrides.uefiBootOrder.length === 4) {
      bootOrder = examOverrides.uefiBootOrder.map((d) => {
        const match = baseList.find((b) => b.id === d.id);
        return match ? { ...match } : { ...d };
      });
    } else {
      bootOrder = baseList.map((d) => ({ ...d }));
    }
    return {
      isServer,
      activeTab: 'main',
      dateValue: '2020-01-01',
      timeValue: '00:00',
      clockValidated: false,
      bootOrder,
      raidLevel: 'none', // Solo Servidor Rack 2U: 'none' | 'raid5' | 'raid10'
      bmcIp: '',         // Solo Servidor Rack 2U: IP privada de gestión BMC/IPMI
      bmcValidated: false,
      csmEnabled: cfg.requireCsmDisabled ? true : false,
      fastBoot: true,
      secureBoot: false,
      tpmEnabled: cfg.requireTpm ? false : true,
      adminPassSet: false,
      adminPassInput: '',
      adminPassConfirm: '',
      virtCpu: false,
      virtIommu: false,
      smtEnabled: true,
      cStates: 'Auto',
      selectedHelp: isServer
        ? 'Servidor Rack 2U: configura reloj, orden de arranque + RAID Hardware, seguridad + IP de gestión BMC/IPMI y virtualización.'
        : 'Navega por las pestañas Main, Advanced, Security y Boot para completar la configuración inicial del equipo.'
    };
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getTodayDateStr() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function getNowTimeStr() {
    const now = new Date();
    return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  }

  /**
   * Comprueba que la fecha introducida coincida con la fecha real del equipo y
   * que la hora esté dentro de la tolerancia en minutos del nivel (`clockToleranceMin`),
   * manejando correctamente el cruce de medianoche (`1440 - diff`).
   */
  function checkDateTimeMatch(dateStr, timeStr, toleranceMin) {
    if (!dateStr || !timeStr) return { ok: false, reason: 'Introduce una fecha y hora válidas.' };
    const now = new Date();
    const todayStr = getTodayDateStr();
    if (dateStr !== todayStr) {
      return {
        ok: false,
        reason: `La fecha del sistema (${dateStr}) no coincide con la fecha actual (${todayStr}).`
      };
    }
    const [hh, mm] = timeStr.split(':').map(Number);
    const inputMins = hh * 60 + mm;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const diff = Math.abs(inputMins - nowMins);
    const wrappedDiff = Math.min(diff, 1440 - diff);
    if (wrappedDiff > toleranceMin) {
      return {
        ok: false,
        reason: `La hora introducida (${timeStr}) se desvía demasiado de la hora actual (${getNowTimeStr()}, margen ±${toleranceMin} min).`
      };
    }
    return { ok: true };
  }

  /**
   * Evalúa los 4 bloques de la Fase 8 frente a la configuración `PCSim.LEVELS[levelId].uefi`.
   * Consumido tanto por `render()` (checklist visual) como por `app.js` (`syncUefiSteps`
   * y `handleUefiSaveAndExit`).
   */
  function evaluateCriteria(uefi, levelId) {
    const cfg = PCSim.LEVELS[levelId].uefi;

    const isServer = !!uefi.isServer;
    const datetimeOk = !!uefi.clockValidated;

    const firstIsUsb = uefi.bootOrder[0]?.id === 'usb';
    const secondIsNvme = uefi.bootOrder[1]?.id === 'nvme';
    const csmOk = !cfg.requireCsmDisabled || !uefi.csmEnabled;
    const raidOk = !isServer || (uefi.raidLevel === 'raid5' || uefi.raidLevel === 'raid10');
    const bootOk = firstIsUsb && (!cfg.requireBootSecondNvme || secondIsNvme) && csmOk && raidOk;

    const secureBootOk = !!uefi.secureBoot;
    const tpmOk = !cfg.requireTpm || !!uefi.tpmEnabled;
    const passOk = !cfg.requireAdminPass || !!uefi.adminPassSet;
    const bmcOk = !isServer || !!uefi.bmcValidated;
    const securityOk = secureBootOk && tpmOk && passOk && bmcOk;

    const virtCpuOk = !!uefi.virtCpu;
    const iommuOk = !cfg.requireIommu || !!uefi.virtIommu;
    const virtOk = virtCpuOk && iommuOk;

    return {
      datetimeOk,
      bootOk,
      securityOk,
      virtOk,
      details: { firstIsUsb, secondIsNvme, csmOk, raidOk, secureBootOk, tpmOk, passOk, bmcOk, virtCpuOk, iommuOk }
    };
  }

  /** API pública del simulador UEFI / BIOS. */
  PCSim.UEFI = {
    DEFAULT_BOOT_ORDER,
    createInitialState: createInitialUefiState,
    evaluateCriteria,

    /** Autocompleta todos los ajustes válidos (solo usado por "Saltar fase" en Aprender). */
    applyAutoComplete(uefi, levelId) {
      const baseList = uefi.isServer ? SERVER_BOOT_ORDER : DEFAULT_BOOT_ORDER;
      const byId = (id) => ({ ...(baseList.find((d) => d.id === id) || baseList[0]) });
      uefi.dateValue = getTodayDateStr();
      uefi.timeValue = getNowTimeStr();
      uefi.clockValidated = true;
      uefi.bootOrder = [byId('usb'), byId('nvme'), byId('sata'), byId('pxe')];
      uefi.csmEnabled = false;
      uefi.secureBoot = true;
      uefi.tpmEnabled = true;
      uefi.adminPassSet = true;
      uefi.virtCpu = true;
      if (uefi.isServer) {
        uefi.raidLevel = 'raid10';
        uefi.bmcIp = '10.10.0.50';
        uefi.bmcValidated = true;
      }
      if (PCSim.LEVELS[levelId].uefi.requireIommu) {
        uefi.virtIommu = true;
      }
    },

    /**
     * Renderiza la pantalla completa UEFI en `#uefi-layer` cuando `state.currentView === 'uefi_setup'`.
     * En Modo Examen desactiva los resaltados guía y el botón de sincronización automática de reloj.
     */
    render(state, callbacks) {
      const container = document.getElementById('uefi-layer');
      if (state.currentView !== 'uefi_setup') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }

      container.classList.remove('hidden');
      const uefi = state.uefi;
      const isServer = !!uefi.isServer;
      const level = PCSim.LEVELS[state.levelId];
      const cfg = level.uefi;
      const status = evaluateCriteria(uefi, state.levelId);
      const isDual = isServer
        ? (state.installedRamSlots.includes('A1') && state.installedRamSlots.includes('C1'))
        : (state.installedRamSlots.includes('A2') && state.installedRamSlots.includes('B2'));
      const hintStep = state.hintStepId;

      const tabs = [
        { id: 'main', label: 'Main', ok: status.datetimeOk, stepId: 'uefi_datetime' },
        { id: 'advanced', label: 'Advanced', ok: status.virtOk, stepId: 'uefi_virtualization' },
        { id: 'security', label: isServer ? 'Security / BMC' : 'Security', ok: status.securityOk, stepId: 'uefi_security' },
        { id: 'boot', label: isServer ? 'Boot / RAID' : 'Boot', ok: status.bootOk, stepId: 'uefi_boot' }
      ];

      const highlight = (stepId, conditionMissing) => {
        if (state.mode === 'exam') return '';
        if (hintStep === stepId && conditionMissing) return ' uefi-row-hint';
        if (cfg.highlightTargets && conditionMissing) return ' uefi-row-guide';
        return '';
      };

      let tabBodyHtml = '';

      if (uefi.activeTab === 'main') {
        tabBodyHtml = `
          <div class="uefi-section-title">Información del sistema y reloj CMOS</div>
          <div class="uefi-row static">
            <span>BIOS / Firmware</span>
            <strong>${isServer ? 'Server Rack 2U Enterprise UEFI + BMC v3.10' : 'Hardware Simulator UEFI v2.40 (x64)'}</strong>
          </div>
          <div class="uefi-row static">
            <span>Procesador</span>
            <strong>${isServer ? '2× Server Xeon/EPYC 24-Core (Dual-Socket · 48C/96T)' : 'Desktop 8-Core Processor @ 4.60 GHz'}</strong>
          </div>
          <div class="uefi-row static">
            <span>Memoria RAM</span>
            <strong>${isServer ? `65536 MB DDR5 ECC RDIMM (${isDual ? 'NUMA Equilibrado A1/C1' : 'Sin equilibrar'})` : `32768 MB DDR5 (${isDual ? 'Dual Channel A2/B2' : 'Single Channel'})`}</strong>
          </div>
          ${isServer ? `
          <div class="uefi-row static">
            <span>Fuentes Redundantes</span>
            <strong class="txt-ok">2× 800 W 80 Plus Platinum (1+1 Redundant OK · PDU A+B)</strong>
          </div>` : ''}
          <div class="uefi-divider"></div>
          <div class="uefi-row${highlight('uefi_datetime', !status.datetimeOk)}" data-help="Ajusta la fecha real del sistema. Una pila CMOS descargada o una placa nueva suele iniciar en una fecha antigua, provocando fallos en certificados HTTPS.">
            <span>System Date (Fecha)</span>
            <input type="date" id="uefi-input-date" class="uefi-input" value="${uefi.dateValue}" />
          </div>
          <div class="uefi-row${highlight('uefi_datetime', !status.datetimeOk)}" data-help="Ajusta la hora actual del reloj del hardware (RTC) con formato 24h.">
            <span>System Time (Hora)</span>
            <input type="time" id="uefi-input-time" class="uefi-input" value="${uefi.timeValue}" />
          </div>
          <div class="uefi-inline-actions">
            ${cfg.allowAutoClock && state.mode !== 'exam' ? `<button type="button" id="uefi-btn-sync-now" class="uefi-btn subtle">🕒 Usar fecha/hora actual</button>` : ''}
            <button type="button" id="uefi-btn-apply-clock" class="uefi-btn primary">✓ Aplicar fecha y hora</button>
            <span class="uefi-badge-state ${status.datetimeOk ? 'ok' : 'warn'}">
              ${status.datetimeOk ? 'Reloj sincronizado ✓' : 'Pendiente de sincronizar'}
            </span>
          </div>
        `;
      } else if (uefi.activeTab === 'advanced') {
        tabBodyHtml = `
          <div class="uefi-section-title">Advanced › CPU Configuration</div>
          <div class="uefi-row static" data-help="Permite ejecutar dos hilos lógicos por núcleo físico.">
            <span>Hyper-Threading / SMT</span>
            <button type="button" class="uefi-toggle" data-uefi-toggle="smtEnabled">${uefi.smtEnabled ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row${highlight('uefi_virtualization', !uefi.virtCpu)}" data-help="Habilita las extensiones de virtualización asistida por hardware (Intel VT-x / AMD-V / SVM), imprescindibles para VirtualBox, VMware, KVM o WSL2.">
            <span>Intel VT-x / AMD-V (SVM Mode)</span>
            <button type="button" class="uefi-toggle ${uefi.virtCpu ? 'on' : ''}" data-uefi-toggle="virtCpu">${uefi.virtCpu ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row${highlight('uefi_virtualization', cfg.requireIommu && !uefi.virtIommu)}" data-help="Virtualización de E/S dirigida (VT-d / AMD-Vi IOMMU). Requerida en entornos ASIR / servidores para PCI passthrough y aislamiento DMA en hipervisores.">
            <span>Intel VT-d / AMD IOMMU ${cfg.requireIommu ? '<em class="req-tag">ASIR</em>' : ''}</span>
            <button type="button" class="uefi-toggle ${uefi.virtIommu ? 'on' : ''}" data-uefi-toggle="virtIommu">${uefi.virtIommu ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row static" data-help="Gestión automática de estados de ahorro energético de la CPU.">
            <span>CPU C-States Control</span>
            <strong>Auto</strong>
          </div>
          <div class="uefi-row static" data-help="Permite direccionar dispositivos PCIe por encima del espacio de 4 GB (Resizable BAR).">
            <span>Above 4G Decoding</span>
            <strong>Enabled</strong>
          </div>
        `;
      } else if (uefi.activeTab === 'security') {
        const passRuleText = cfg.requireStrongPass
          ? 'Mín. 8 caracteres con letras y números (ASIR)'
          : `Mín. ${cfg.minPassLen} caracteres`;
        tabBodyHtml = `
          <div class="uefi-section-title">Security › Firmware &amp; Boot Protection</div>
          <div class="uefi-row${highlight('uefi_security', !uefi.secureBoot)}" data-help="Arranque Seguro UEFI: verifica la firma criptográfica del cargador de arranque para impedir rootkits y bootkits antes del SO.">
            <span>Secure Boot</span>
            <button type="button" class="uefi-toggle ${uefi.secureBoot ? 'on' : ''}" data-uefi-toggle="secureBoot">${uefi.secureBoot ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row${highlight('uefi_security', cfg.requireTpm && !uefi.tpmEnabled)}" data-help="Módulo de Plataforma Segura (TPM 2.0 / fTPM): requerido para cifrado de disco (BitLocker/LUKS) y sistemas modernos como Windows 11.">
            <span>TPM 2.0 / fTPM Security Device</span>
            <button type="button" class="uefi-toggle ${uefi.tpmEnabled ? 'on' : ''}" data-uefi-toggle="tpmEnabled">${uefi.tpmEnabled ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row static">
            <span>Administrator Password Status</span>
            <strong class="${uefi.adminPassSet ? 'txt-ok' : 'txt-warn'}">${uefi.adminPassSet ? 'Installed ✓' : 'Not Installed'}</strong>
          </div>
          <div class="uefi-pass-box${highlight('uefi_security', cfg.requireAdminPass && !uefi.adminPassSet)}" data-help="Protege el acceso a la configuración UEFI/BIOS para que ningún usuario no autorizado cambie el orden de arranque o desactive la seguridad.">
            <div class="uefi-pass-title">
              <span>Establecer Administrator Password ${cfg.requireAdminPass ? '' : '(Opcional en FPB)'}</span>
              <small>${passRuleText}</small>
            </div>
            <div class="uefi-pass-controls">
              <input type="password" id="uefi-pass-1" class="uefi-input" placeholder="Nueva contraseña" value="${uefi.adminPassInput}" />
              <input type="password" id="uefi-pass-2" class="uefi-input" placeholder="Confirmar" value="${uefi.adminPassConfirm}" />
              <button type="button" id="uefi-btn-set-pass" class="uefi-btn primary">Guardar clave</button>
            </div>
          </div>
          ${isServer ? `
          <div class="uefi-divider"></div>
          <div class="uefi-pass-box${highlight('uefi_security', !uefi.bmcValidated)}" data-help="Configura una dirección IPv4 privada fija (ej. 10.10.0.50 o 192.168.100.10) para el puerto dedicado BMC / IPMI (gestión fuera de banda).">
            <div class="uefi-pass-title">
              <span>Red de Gestión Remota BMC / IPMI (Out-of-Band)</span>
              <small class="${uefi.bmcValidated ? 'txt-ok' : 'txt-warn'}">${uefi.bmcValidated ? `Activa: ${uefi.bmcIp} ✓` : 'IPv4 privada requerida'}</small>
            </div>
            <div class="uefi-pass-controls">
              <input type="text" id="uefi-bmc-ip" class="uefi-input" placeholder="Ej. 10.10.0.50" value="${uefi.bmcIp}" />
              ${cfg.allowAutoClock && state.mode !== 'exam' ? `<button type="button" id="uefi-btn-bmc-auto" class="uefi-btn subtle">Sugerir IP</button>` : ''}
              <button type="button" id="uefi-btn-set-bmc" class="uefi-btn primary">Aplicar IP BMC</button>
            </div>
          </div>` : ''}
        `;
      } else if (uefi.activeTab === 'boot') {
        const bootItemsHtml = uefi.bootOrder
          .map((dev, idx) => {
            const isTargetPos = (idx === 0 && dev.id === 'usb') || (idx === 1 && dev.id === 'nvme');
            return `
              <div class="uefi-boot-item${isTargetPos ? ' good-pos' : ''}">
                <span class="boot-rank">Boot Option #${idx + 1}</span>
                <span class="boot-name"><span class="boot-tag">${dev.tag}</span> ${dev.label}</span>
                <div class="boot-arrows">
                  <button type="button" class="uefi-mini-btn" data-boot-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Subir prioridad">▲</button>
                  <button type="button" class="uefi-mini-btn" data-boot-move="${idx}:1" ${idx === uefi.bootOrder.length - 1 ? 'disabled' : ''} title="Bajar prioridad">▼</button>
                </div>
              </div>
            `;
          })
          .join('');

        tabBodyHtml = `
          <div class="uefi-section-title">Boot › Secuencia de Arranque (Boot Priority)</div>
          <div class="uefi-boot-list${highlight('uefi_boot', !status.details.firstIsUsb || (cfg.requireBootSecondNvme && !status.details.secondIsNvme))}" data-help="Define el orden en que la UEFI busca un sistema operativo. Para instalar el SO: 1º UEFI USB y 2º SSD NVMe M.2.">
            ${bootItemsHtml}
          </div>
          <div class="uefi-divider"></div>
          <div class="uefi-row${highlight('uefi_boot', cfg.requireCsmDisabled && uefi.csmEnabled)}" data-help="CSM (Legacy BIOS Support): debe estar en Disabled para trabajar en modo UEFI puro y compatible con Secure Boot.">
            <span>CSM / Legacy Boot Support ${cfg.requireCsmDisabled ? '<em class="req-tag">ASIR</em>' : ''}</span>
            <button type="button" class="uefi-toggle ${!uefi.csmEnabled ? 'on' : ''}" data-uefi-toggle="csmEnabled">${uefi.csmEnabled ? 'Enabled' : 'Disabled'}</button>
          </div>
          <div class="uefi-row static" data-help="Acelera el POST omitiendo ciertas pruebas de dispositivos heredados.">
            <span>Fast Boot</span>
            <button type="button" class="uefi-toggle" data-uefi-toggle="fastBoot">${uefi.fastBoot ? 'Enabled' : 'Disabled'}</button>
          </div>
          ${isServer ? `
          <div class="uefi-divider"></div>
          <div class="uefi-section-title">Controladora Hardware RAID (4×2 TB SAS/NVMe Hot-Swap)</div>
          <div class="uefi-row${highlight('uefi_boot', !status.details.raidOk)}" data-help="Configura el volumen RAID Hardware sobre las 4 unidades frontales: RAID 5 ofrece 6 TB útiles tolerando 1 disco roto; RAID 10 ofrece 4 TB con máximo rendimiento IOPS.">
            <span>Nivel RAID del Array Frontal</span>
            <select id="uefi-raid-select" class="uefi-input">
              <option value="none" ${uefi.raidLevel === 'none' ? 'selected' : ''}>Sin configurar (JBOD)</option>
              <option value="raid5" ${uefi.raidLevel === 'raid5' ? 'selected' : ''}>RAID 5 (6 TB útiles · 1 fallo)</option>
              <option value="raid10" ${uefi.raidLevel === 'raid10' ? 'selected' : ''}>RAID 10 (4 TB útiles · Máx. IOPS)</option>
            </select>
          </div>` : ''}
        `;
      }

      const allReady = status.datetimeOk && status.bootOk && status.securityOk && status.virtOk;

      container.innerHTML = `
        <div class="uefi-screen">
          <div class="uefi-header">
            <div class="uefi-brand">
              <span class="uefi-logo-dot"></span>
              <strong>Hardware Simulator UEFI BIOS</strong>
              <span class="uefi-ver">Advanced Mode · ${level.shortName}</span>
            </div>
            <div class="uefi-header-clock">${uefi.dateValue} · ${uefi.timeValue}</div>
          </div>

          <div class="uefi-tabs" role="tablist">
            ${tabs
              .map(
                (t) => `
              <button type="button" class="uefi-tab${uefi.activeTab === t.id ? ' active' : ''}${t.ok ? ' done' : ''}${hintStep === t.stepId ? ' tab-hint' : ''}" data-uefi-tab="${t.id}">
                <span>${t.label}</span>
                <span class="tab-check">${t.ok ? '✓' : '•'}</span>
              </button>`
              )
              .join('')}
          </div>

          <div class="uefi-main-grid">
            <div class="uefi-left-pane">
              ${tabBodyHtml}
            </div>
            <div class="uefi-right-pane">
              <div class="uefi-help-title">Ayuda técnica</div>
              <p id="uefi-help-desc" class="uefi-help-desc">${uefi.selectedHelp}</p>

              <div class="uefi-checklist-box">
                <div class="uefi-help-title">${isServer ? 'Objetivos Fase 6 (Servidor)' : 'Objetivos Fase 8'}</div>
                <ul>
                  <li class="${status.datetimeOk ? 'ok' : ''}"><span>${status.datetimeOk ? '✓' : '○'}</span> Reloj (Main)</li>
                  <li class="${status.bootOk ? 'ok' : ''}"><span>${status.bootOk ? '✓' : '○'}</span> ${isServer ? 'Orden Boot + RAID' : 'Orden Boot'}</li>
                  <li class="${status.securityOk ? 'ok' : ''}"><span>${status.securityOk ? '✓' : '○'}</span> ${isServer ? 'Seguridad + BMC' : 'Seguridad'}</li>
                  <li class="${status.virtOk ? 'ok' : ''}"><span>${status.virtOk ? '✓' : '○'}</span> Virtualización</li>
                </ul>
              </div>
            </div>
          </div>

          <div class="uefi-footer">
            <div class="uefi-keys-legend">
              <span><strong>Main / Advanced / Security / Boot</strong>: Navegar</span>
              <span><strong>F10</strong>: Guardar y Salir</span>
            </div>
            <button type="button" id="uefi-btn-save-exit" class="uefi-save-btn${allReady ? ' ready' : ''}">
              F10 · Guardar cambios y salir
            </button>
          </div>
        </div>
      `;

      this.bindEvents(container, state, callbacks);
    },

    /** Vincula los eventos DOM de pestañas, reloj, toggles, contraseña, orden Boot y F10. */
    bindEvents(container, state, callbacks) {
      const uefi = state.uefi;

      // Cambio de pestañas
      container.querySelectorAll('[data-uefi-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          uefi.activeTab = btn.dataset.uefiTab;
          PCSim.Audio.rotate();
          callbacks.onUefiChanged();
        });
      });

      // Hover en filas para actualizar ayuda técnica lateral
      container.querySelectorAll('[data-help]').forEach((row) => {
        row.addEventListener('mouseenter', () => {
          const desc = document.getElementById('uefi-help-desc');
          if (desc) desc.textContent = row.dataset.help;
        });
      });

      // Main: fecha y hora
      const dateInput = document.getElementById('uefi-input-date');
      const timeInput = document.getElementById('uefi-input-time');
      if (dateInput) {
        dateInput.addEventListener('change', () => {
          uefi.dateValue = dateInput.value;
          uefi.clockValidated = false;
        });
      }
      if (timeInput) {
        timeInput.addEventListener('change', () => {
          uefi.timeValue = timeInput.value;
          uefi.clockValidated = false;
        });
      }

      const syncBtn = document.getElementById('uefi-btn-sync-now');
      if (syncBtn) {
        syncBtn.addEventListener('click', () => {
          uefi.dateValue = getTodayDateStr();
          uefi.timeValue = getNowTimeStr();
          uefi.clockValidated = true;
          PCSim.Audio.snap();
          callbacks.onUefiStepSync('Reloj CMOS sincronizado con la fecha y hora actuales.');
        });
      }

      const applyClockBtn = document.getElementById('uefi-btn-apply-clock');
      if (applyClockBtn) {
        applyClockBtn.addEventListener('click', () => {
          if (dateInput) uefi.dateValue = dateInput.value;
          if (timeInput) uefi.timeValue = timeInput.value;
          const tol = PCSim.LEVELS[state.levelId].uefi.clockToleranceMin;
          const res = checkDateTimeMatch(uefi.dateValue, uefi.timeValue, tol);
          if (res.ok) {
            uefi.clockValidated = true;
            PCSim.Audio.snap();
            callbacks.onUefiStepSync('Fecha y hora del sistema guardadas correctamente en el RTC/CMOS.');
          } else {
            uefi.clockValidated = false;
            callbacks.onUefiError(res.reason, 'uefi_datetime');
          }
        });
      }

      // Toggles (Virtualización, Secure Boot, TPM, CSM, etc.)
      container.querySelectorAll('[data-uefi-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.uefiToggle;
          uefi[key] = !uefi[key];
          PCSim.Audio.snap();
          callbacks.onUefiStepSync();
        });
      });

      // Security: contraseña de administrador
      const p1 = document.getElementById('uefi-pass-1');
      const p2 = document.getElementById('uefi-pass-2');
      if (p1) p1.addEventListener('input', () => { uefi.adminPassInput = p1.value; });
      if (p2) p2.addEventListener('input', () => { uefi.adminPassConfirm = p2.value; });

      const passBtn = document.getElementById('uefi-btn-set-pass');
      if (passBtn) {
        passBtn.addEventListener('click', () => {
          const cfg = PCSim.LEVELS[state.levelId].uefi;
          const v1 = (p1?.value || '').trim();
          const v2 = (p2?.value || '').trim();
          if (v1.length < cfg.minPassLen) {
            callbacks.onUefiError(`La contraseña de administrador debe tener al menos ${cfg.minPassLen} caracteres.`, 'uefi_security');
            return;
          }
          if (cfg.requireStrongPass && (!/[a-zA-Z]/.test(v1) || !/[0-9]/.test(v1))) {
            callbacks.onUefiError('Nivel ASIR: la contraseña UEFI debe combinar letras y números (mínimo 8 caracteres).', 'uefi_security');
            return;
          }
          if (v1 !== v2) {
            callbacks.onUefiError('Las contraseñas introducidas no coinciden.', 'uefi_security');
            return;
          }
          uefi.adminPassSet = true;
          uefi.adminPassInput = '';
          uefi.adminPassConfirm = '';
          PCSim.Audio.snap();
          callbacks.onUefiStepSync('Contraseña de Administrador UEFI instalada correctamente.');
        });
      }

      // Boot: reordenar secuencia de arranque
      container.querySelectorAll('[data-boot-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [idxStr, dirStr] = btn.dataset.bootMove.split(':');
          const idx = Number(idxStr);
          const dir = Number(dirStr);
          const targetIdx = idx + dir;
          if (targetIdx < 0 || targetIdx >= uefi.bootOrder.length) return;
          const tmp = uefi.bootOrder[idx];
          uefi.bootOrder[idx] = uefi.bootOrder[targetIdx];
          uefi.bootOrder[targetIdx] = tmp;
          PCSim.Audio.rotate();
          callbacks.onUefiStepSync();
        });
      });

      // Servidor Rack 2U: Red de gestión BMC / IPMI
      const bmcInput = document.getElementById('uefi-bmc-ip');
      if (bmcInput) {
        bmcInput.addEventListener('input', () => { uefi.bmcIp = bmcInput.value; });
      }
      const bmcAuto = document.getElementById('uefi-btn-bmc-auto');
      if (bmcAuto) {
        bmcAuto.addEventListener('click', () => {
          uefi.bmcIp = '10.10.0.50';
          uefi.bmcValidated = true;
          PCSim.Audio.snap();
          callbacks.onUefiStepSync('IP de gestión BMC/IPMI configurada en 10.10.0.50.');
        });
      }
      const bmcBtn = document.getElementById('uefi-btn-set-bmc');
      if (bmcBtn) {
        bmcBtn.addEventListener('click', () => {
          const val = (bmcInput?.value || uefi.bmcIp || '').trim();
          if (!isValidPrivateIpv4(val)) {
            uefi.bmcValidated = false;
            callbacks.onUefiError('Introduce una IPv4 privada válida para el puerto BMC/IPMI (ej. 10.10.0.50 o 192.168.100.10).', 'uefi_security');
            return;
          }
          uefi.bmcIp = val;
          uefi.bmcValidated = true;
          PCSim.Audio.snap();
          callbacks.onUefiStepSync(`Red fuera de banda BMC/IPMI activa en ${val}.`);
        });
      }

      // Servidor Rack 2U: Nivel RAID Hardware
      const raidSel = document.getElementById('uefi-raid-select');
      if (raidSel) {
        raidSel.addEventListener('change', () => {
          uefi.raidLevel = raidSel.value;
          PCSim.Audio.snap();
          if (uefi.raidLevel === 'raid5' || uefi.raidLevel === 'raid10') {
            callbacks.onUefiStepSync(`Volumen Hardware ${uefi.raidLevel.toUpperCase()} creado sobre los 4 discos Hot-Swap.`);
          } else {
            callbacks.onUefiStepSync();
          }
        });
      }

      // Guardar y salir (F10)
      const saveBtn = document.getElementById('uefi-btn-save-exit');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => callbacks.onUefiSaveAndExit());
      }
    }
  };
})(window);
