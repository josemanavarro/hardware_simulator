/**
 * ============================================================================
 * js/os-installer.js — Simulador interactivo de instalación SO-Linux (Fase 9)
 * ============================================================================
 * Simula un asistente moderno de instalación de distribución Linux de escritorio
 * bajo la marca neutra **SO-Linux 24.04 LTS** dentro de `#os-layer`, arrancado
 * desde el pendrive UEFI configurado en la Fase 8.
 *
 * Pasos del asistente (6 pasos mapeados a `PCSim.PHASES[8].steps`):
 *  1. `locale`     (`os_locale`)     : Idioma, distribución de teclado y zona horaria.
 *  2. `network`    (`os_network`)    : Interfaz cableada `enp3s0` (DHCP o IPv4 estática).
 *  3. `software`   (`os_software`)   : Perfil de escritorio/servidor, actualizaciones y paquetes.
 *  4. `partitions` (`os_partitions`) : Guiado automático (FPB) o particionado manual GPT
 *                                      sobre `/dev/nvme0n1` (1 TB) y `/dev/sda` (500 GB).
 *  5. `account`    (`os_account`)    : Nombre, equipo (`hostname`), usuario y contraseña.
 *  6. `summary`    (`os_install`)    : Resumen, animación de formateo/copia/GRUB y reinicio.
 *
 * Exigencias progresivas controladas por `PCSim.LEVELS[levelId].os`:
 *  - FP Básica: guiado automático en NVMe + DHCP + escritorio + clave ≥ 4 + ayudas visuales.
 *  - SMR      : particionado manual GPT (`EFI`, `/`, `swap`) + DHCP/estática + clave ≥ 6.
 *  - ASIR     : particionado manual GPT avanzado (`EFI`, `/`, `/home`, `swap`) + IPv4 estática
 *               obligatoria con subred coherente + `OpenSSH Server` + clave robusta ≥ 8 sin auto-login.
 *
 * API pública (`window.PCSim.OSInstaller`):
 *  - `createInitialState(levelId)`
 *  - `evaluateCriteria(os, levelId)`
 *  - `applyAutoComplete(os, levelId)`
 *  - `buildSummaryText(os, levelId)`
 *  - `render(state, callbacks)`
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  const DISKS = {
    nvme: { id: 'nvme', dev: '/dev/nvme0n1', label: 'NVMe M.2_1 · SSD PCIe 4.0', totalGb: 1000 },
    sata: { id: 'sata', dev: '/dev/sda', label: 'SATA6G_1 · SSD SATA 2.5"', totalGb: 500 }
  };

  const STEP_META = [
    { key: 'locale', stepId: 'os_locale', num: 1, title: 'Idioma y teclado', short: 'Idioma' },
    { key: 'network', stepId: 'os_network', num: 2, title: 'Red e Internet', short: 'Red' },
    { key: 'software', stepId: 'os_software', num: 3, title: 'Aplicaciones y software', short: 'Software' },
    { key: 'partitions', stepId: 'os_partitions', num: 4, title: 'Particiones de disco', short: 'Particiones' },
    { key: 'account', stepId: 'os_account', num: 5, title: 'Cuenta de usuario', short: 'Cuenta' },
    { key: 'summary', stepId: 'os_install', num: 6, title: 'Resumen e instalación', short: 'Instalar' }
  ];

  /** Logotipo neutro de SO-Linux (terminal hexagonal en azul/verde, sin iconos de marcas comerciales). */
  const OS_LOGO_SVG = `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <polygon points="18,2 32,10 32,26 18,34 4,26 4,10" fill="#0f2944" stroke="#38bdf8" stroke-width="2.2"/>
    <path d="M11 14 L16 18 L11 22" fill="none" stroke="#4ade80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="18" y1="22" x2="25" y2="22" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;

  /* --------------------------------------------------------------------------
   * Utilidades de validación (IPv4/CIDR, particiones, usuario y contraseña)
   * -------------------------------------------------------------------------- */

  function parseIpv4(str) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(str || '').trim());
    if (!m) return null;
    const octs = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    if (octs.some((n) => n < 0 || n > 255)) return null;
    return (((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0);
  }

  function validateStaticNetwork(os) {
    const ipInt = parseIpv4(os.ip);
    if (ipInt === null) return { ok: false, reason: 'Dirección IPv4 no válida (ejemplo: 192.168.1.50).' };

    const cidr = Number(os.cidr);
    if (!Number.isInteger(cidr) || cidr < 8 || cidr > 30) {
      return { ok: false, reason: 'Máscara CIDR no válida (usa un valor entre /8 y /30, p. ej. /24).' };
    }

    const mask = (~0 << (32 - cidr)) >>> 0;
    const hostPart = (ipInt & (~mask >>> 0)) >>> 0;
    const maxHost = (~mask >>> 0);
    if (hostPart === 0 || hostPart === maxHost) {
      return { ok: false, reason: 'La IP elegida coincide con la dirección de red o broadcast de la subred.' };
    }

    const gwInt = parseIpv4(os.gateway);
    if (gwInt === null) return { ok: false, reason: 'Puerta de enlace (Gateway) IPv4 no válida (ejemplo: 192.168.1.1).' };
    if (gwInt === ipInt) return { ok: false, reason: 'La puerta de enlace no puede ser idéntica a la IP del equipo.' };
    if (((ipInt & mask) >>> 0) !== ((gwInt & mask) >>> 0)) {
      return { ok: false, reason: `La puerta de enlace (${os.gateway}) no pertenece a la misma subred /${cidr} que la IP (${os.ip}).` };
    }

    const dnsInt = parseIpv4(os.dns);
    if (dnsInt === null) return { ok: false, reason: 'Servidor DNS IPv4 no válido (ejemplo: 1.1.1.1 o 8.8.8.8).' };

    return { ok: true };
  }

  function partSizeInGb(part) {
    const n = Number(part.size) || 0;
    return part.unit === 'MB' ? n / 1024 : n;
  }

  function partSizeInMb(part) {
    const n = Number(part.size) || 0;
    return part.unit === 'MB' ? n : n * 1024;
  }

  function usedGbOnDisk(partitions, diskId) {
    return (partitions || [])
      .filter((pt) => pt.disk === diskId)
      .reduce((acc, pt) => acc + partSizeInGb(pt), 0);
  }

  function validatePartitions(os, levelId) {
    const cfg = PCSim.LEVELS[levelId].os;

    if (os.partMode === 'guided') {
      if (!cfg.allowGuidedPartition) {
        return {
          ok: false,
          reason: `En nivel ${PCSim.LEVELS[levelId].shortName} debes usar "Particionado manual (GPT)" para crear las particiones del sistema.`
        };
      }
      if (!os.guidedDisk) {
        return { ok: false, reason: 'Selecciona el disco destino donde instalar SO-Linux (se recomienda el SSD M.2 NVMe de 1 TB).' };
      }
      if (cfg.requireNvmeTarget && os.guidedDisk !== 'nvme') {
        return { ok: false, reason: 'Conviene instalar el sistema operativo en el SSD M.2 NVMe (1 TB) por ser mucho más rápido que el SSD SATA.' };
      }
      return { ok: true };
    }

    // Validación de particionado manual GPT
    const parts = os.partitions || [];
    const efi = parts.find((p) => p.mount === '/boot/efi');
    const root = parts.find((p) => p.mount === '/');
    const swap = parts.find((p) => p.mount === 'swap');
    const home = parts.find((p) => p.mount === '/home');

    if (!efi) {
      return { ok: false, reason: `Falta la partición del sistema EFI (/boot/efi en FAT32, mínimo ${cfg.minEfiMb} MB) obligatoria para arrancar en modo UEFI.` };
    }
    if (efi.fs !== 'fat32') {
      return { ok: false, reason: 'La partición /boot/efi debe tener sistema de archivos FAT32 (estándar UEFI).' };
    }
    if (partSizeInMb(efi) < cfg.minEfiMb) {
      return { ok: false, reason: `La partición /boot/efi es demasiado pequeña (mínimo ${cfg.minEfiMb} MB).` };
    }
    if (cfg.requireNvmeTarget && efi.disk !== 'nvme') {
      return { ok: false, reason: 'Coloca la partición EFI (/boot/efi) en el disco principal SSD M.2 NVMe (/dev/nvme0n1).' };
    }

    if (!root) {
      return { ok: false, reason: `Falta la partición raíz (/) en formato ext4 (mínimo ${cfg.minRootGb} GB).` };
    }
    if (root.fs !== 'ext4') {
      return { ok: false, reason: 'La partición raíz (/) de SO-Linux debe formatearse en ext4.' };
    }
    if (partSizeInGb(root) < cfg.minRootGb) {
      return { ok: false, reason: `La partición raíz (/) necesita al menos ${cfg.minRootGb} GB.` };
    }
    if (cfg.requireNvmeTarget && root.disk !== 'nvme') {
      return { ok: false, reason: 'Instala la partición raíz (/) en el disco principal rápido SSD M.2 NVMe (/dev/nvme0n1).' };
    }

    if (!swap) {
      return { ok: false, reason: `Falta el área de intercambio (swap, mínimo ${cfg.minSwapGb} GB).` };
    }
    if (swap.fs !== 'swap') {
      return { ok: false, reason: 'La partición swap debe usar el formato "Área de intercambio (swap)".' };
    }
    if (partSizeInGb(swap) < cfg.minSwapGb) {
      return { ok: false, reason: `El área swap debe tener al menos ${cfg.minSwapGb} GB.` };
    }

    if (cfg.requireSeparateHome) {
      if (!home) {
        return { ok: false, reason: `En nivel ASIR debes crear una partición /home separada en ext4 (mínimo ${cfg.minHomeGb} GB, en el NVMe o en el SSD SATA 500 GB).` };
      }
      if (home.fs !== 'ext4') {
        return { ok: false, reason: 'La partición /home debe tener sistema de archivos ext4.' };
      }
      if (partSizeInGb(home) < cfg.minHomeGb) {
        return { ok: false, reason: `La partición /home debe tener al menos ${cfg.minHomeGb} GB.` };
      }
    }

    return { ok: true };
  }

  function validateAccount(os, levelId) {
    const cfg = PCSim.LEVELS[levelId].os;
    const fullName = String(os.fullName || '').trim();
    const hostname = String(os.hostname || '').trim();
    const username = String(os.username || '').trim();
    const pass = String(os.password || '');
    const confirm = String(os.passwordConfirm || '');

    if (fullName.length < 2) {
      return { ok: false, reason: 'Introduce tu nombre completo o nombre del administrador.' };
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{1,28}[a-zA-Z0-9]$/.test(hostname)) {
      return { ok: false, reason: 'El nombre del equipo (hostname) debe tener 3–30 caracteres (solo letras, números y guiones, sin espacios).' };
    }
    if (!/^[a-z][a-z0-9_-]{1,19}$/.test(username) || username === 'root') {
      return { ok: false, reason: 'El nombre de usuario debe ir en minúsculas, empezar por letra (sin espacios) y no puede ser "root".' };
    }
    if (pass.length < cfg.minUserPassLen) {
      return { ok: false, reason: `La contraseña debe tener al menos ${cfg.minUserPassLen} caracteres.` };
    }
    if (cfg.requireStrongUserPass && !(/[A-Za-z]/.test(pass) && /\d/.test(pass))) {
      return { ok: false, reason: 'En nivel ASIR la contraseña debe ser robusta (mezclar letras y números).' };
    }
    if (pass !== confirm) {
      return { ok: false, reason: 'Las contraseñas introducidas no coinciden.' };
    }
    if (cfg.forbidAutoLogin && !os.requirePassLogin) {
      return { ok: false, reason: 'Por seguridad (ASIR), activa "Solicitar mi contraseña para iniciar sesión".' };
    }
    return { ok: true };
  }

  /* --------------------------------------------------------------------------
   * Estado inicial, evaluación de criterios y autocompletado
   * -------------------------------------------------------------------------- */

  function createInitialState(levelId) {
    const cfg = PCSim.LEVELS[levelId].os;
    return {
      activeStep: 'locale',
      // 1. Idioma y teclado
      language: 'en_US',
      keyboard: 'us',
      timezone: 'UTC',
      localeValidated: false,
      // 2. Red
      ifaceEnabled: true,
      netMode: 'dhcp', // 'dhcp' | 'static'
      ip: '',
      cidr: '24',
      gateway: '',
      dns: '',
      netValidated: false,
      // 3. Software
      profile: 'minimal', // 'desktop' | 'minimal' | 'server'
      pkgOffice: false,
      pkgUpdatesDrivers: false,
      pkgSsh: false,
      pkgNetTools: false,
      pkgVirt: false,
      softwareValidated: false,
      // 4. Particiones
      partMode: cfg.allowGuidedPartition ? 'guided' : 'manual',
      guidedDisk: '',
      selectedDisk: 'nvme',
      partitions: [],
      nextPartId: 1,
      partDraft: { disk: 'nvme', size: '512', unit: 'MB', fs: 'fat32', mount: '/boot/efi' },
      partitionsValidated: false,
      // 5. Cuenta
      fullName: '',
      hostname: '',
      username: '',
      password: '',
      passwordConfirm: '',
      requirePassLogin: !cfg.forbidAutoLogin, // En ASIR empieza desmarcada para exigir criterio de seguridad
      accountValidated: false,
      // 6. Proceso final de instalación
      installing: false,
      installProgress: 0,
      installStageText: '',
      installLog: [],
      installDone: false
    };
  }

  function evaluateCriteria(os, levelId) {
    const cfg = PCSim.LEVELS[levelId].os;

    const localeOk = !!os.localeValidated
      && os.language === 'es_ES'
      && os.keyboard === 'es'
      && os.timezone === 'Europe/Madrid';

    let networkOk = false;
    if (os.netValidated && os.ifaceEnabled) {
      if (cfg.requireStaticIp) {
        networkOk = os.netMode === 'static' && validateStaticNetwork(os).ok;
      } else {
        networkOk = os.netMode === 'dhcp' || (os.netMode === 'static' && validateStaticNetwork(os).ok);
      }
    }

    let softwareOk = false;
    if (os.softwareValidated) {
      const updatesOk = !cfg.requireThirdPartyUpdates || !!os.pkgUpdatesDrivers;
      const sshOk = !cfg.requireSshServer || !!os.pkgSsh;
      const adminOk = !cfg.requireAdminTools || !!(os.pkgNetTools || os.pkgVirt);
      const baseOk = cfg.requireSshServer
        ? true
        : (os.profile === 'desktop' || os.pkgOffice);
      softwareOk = updatesOk && sshOk && adminOk && baseOk;
    }

    const partitionsOk = !!os.partitionsValidated && validatePartitions(os, levelId).ok;
    const accountOk = !!os.accountValidated && validateAccount(os, levelId).ok;
    const installOk = !!os.installDone;

    return {
      localeOk,
      networkOk,
      softwareOk,
      partitionsOk,
      accountOk,
      installOk
    };
  }

  function applyAutoComplete(os, levelId) {
    const cfg = PCSim.LEVELS[levelId].os;
    os.language = 'es_ES';
    os.keyboard = 'es';
    os.timezone = 'Europe/Madrid';
    os.localeValidated = true;

    os.ifaceEnabled = true;
    if (cfg.requireStaticIp) {
      os.netMode = 'static';
      os.ip = '192.168.10.50';
      os.cidr = '24';
      os.gateway = '192.168.10.1';
      os.dns = '1.1.1.1';
    } else {
      os.netMode = 'dhcp';
    }
    os.netValidated = true;

    os.profile = cfg.requireSshServer ? 'server' : 'desktop';
    os.pkgOffice = !cfg.requireSshServer;
    os.pkgUpdatesDrivers = true;
    os.pkgSsh = !!cfg.requireSshServer;
    os.pkgNetTools = !!cfg.requireAdminTools;
    os.pkgVirt = !!cfg.requireAdminTools;
    os.softwareValidated = true;

    if (cfg.allowGuidedPartition) {
      os.partMode = 'guided';
      os.guidedDisk = 'nvme';
      os.partitions = [];
    } else {
      os.partMode = 'manual';
      os.partitions = [
        { id: 1, disk: 'nvme', size: cfg.minEfiMb, unit: 'MB', fs: 'fat32', mount: '/boot/efi' },
        { id: 2, disk: 'nvme', size: cfg.requireSeparateHome ? 120 : 250, unit: 'GB', fs: 'ext4', mount: '/' },
        { id: 3, disk: 'nvme', size: cfg.minSwapGb, unit: 'GB', fs: 'swap', mount: 'swap' }
      ];
      if (cfg.requireSeparateHome) {
        os.partitions.push({ id: 4, disk: 'sata', size: 400, unit: 'GB', fs: 'ext4', mount: '/home' });
      }
      os.nextPartId = 5;
    }
    os.partitionsValidated = true;

    os.fullName = 'Administrador Taller';
    os.hostname = `pc-${levelId}-01`;
    os.username = 'admin_pc';
    os.password = cfg.requireStrongUserPass ? 'Linux2026' : 'taller26';
    os.passwordConfirm = os.password;
    os.requirePassLogin = true;
    os.accountValidated = true;
    os.installDone = true;
    os.installProgress = 100;
  }

  /** Genera un resumen compacto de la instalación SO-Linux para el modal final y el PDF. */
  function buildSummaryText(os, levelId) {
    if (!os) return 'SO-Linux 24.04 LTS';
    const partTxt = os.partMode === 'guided'
      ? 'GPT guiado en NVMe'
      : `GPT manual (${(os.partitions || []).map((p) => p.mount).join(', ')})`;
    const netTxt = os.netMode === 'static'
      ? `IP fija ${os.ip}/${os.cidr}`
      : 'DHCP (enp3s0)';
    const sshTxt = os.pkgSsh ? ' · OpenSSH ON' : '';
    const userTxt = os.username ? ` · usr: ${os.username}` : '';
    return `SO-Linux 24.04 LTS (${partTxt} · ${netTxt}${sshTxt}${userTxt})`;
  }

  /* --------------------------------------------------------------------------
   * Renderizado del asistente en `#os-layer`
   * -------------------------------------------------------------------------- */

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderDiskBarHtml(os, diskId) {
    const disk = DISKS[diskId];
    let items = [];
    if (os.partMode === 'guided') {
      if (os.guidedDisk === diskId) {
        items = [
          { mount: '/boot/efi', sizeLabel: '512 MB', pct: 4, cls: 'efi' },
          { mount: '/ (ext4)', sizeLabel: `${disk.totalGb - 5} GB`, pct: 92, cls: 'root' },
          { mount: 'swap', sizeLabel: '4 GB', pct: 4, cls: 'swap' }
        ];
      }
    } else {
      items = (os.partitions || [])
        .filter((p) => p.disk === diskId)
        .map((p) => {
          const gb = partSizeInGb(p);
          const rawPct = (gb / disk.totalGb) * 100;
          const pct = Math.max(4, Math.min(100, rawPct));
          const cls = p.mount === '/boot/efi' ? 'efi'
            : p.mount === '/' ? 'root'
            : p.mount === '/home' ? 'home'
            : p.mount === 'swap' ? 'swap' : 'other';
          return { mount: p.mount, sizeLabel: `${p.size} ${p.unit}`, pct, cls };
        });
    }

    const usedGb = os.partMode === 'guided'
      ? (os.guidedDisk === diskId ? disk.totalGb : 0)
      : usedGbOnDisk(os.partitions, diskId);
    const freeGb = Math.max(0, Math.round((disk.totalGb - usedGb) * 10) / 10);

    const segs = items
      .map((s) => {
        const shortLbl = s.mount === '/boot/efi' ? 'EFI' : s.mount;
        return `<div class="os-bar-seg seg-${s.cls}" style="flex:${s.pct}" title="${s.mount} (${s.sizeLabel})"><span>${shortLbl}</span></div>`;
      })
      .join('');
    const freeSeg = freeGb > 0.2
      ? `<div class="os-bar-seg seg-free" style="flex:${Math.max(8, (freeGb / disk.totalGb) * 100)}"><span>Libre (${freeGb} GB)</span></div>`
      : '';

    return `
      <div class="os-disk-card${os.selectedDisk === diskId ? ' selected' : ''}">
        <div class="os-disk-head">
          <strong>${disk.dev} — ${disk.label}</strong>
          <span>${disk.totalGb} GB · Tabla GPT · Libre: ${freeGb} GB</span>
        </div>
        <div class="os-disk-bar">${segs}${freeSeg}</div>
      </div>
    `;
  }

  function renderStepContent(state, status) {
    const os = state.os;
    const cfg = PCSim.LEVELS[state.levelId].os;
    const isExam = state.mode === 'exam';
    const showGuide = !isExam && cfg.showGuides;

    if (os.activeStep === 'locale') {
      return `
        <div class="os-step-head">
          <h2>1. Bienvenido a SO-Linux 24.04 LTS</h2>
          <p>Selecciona el idioma del sistema, la distribución de teclado físico y la zona horaria del equipo.</p>
        </div>
        ${showGuide ? `<div class="os-guide-banner">💡 <strong>Guía FP Básica:</strong> elige <strong>Español (España)</strong>, teclado <strong>Español (ES)</strong> y zona horaria <strong>Europe/Madrid</strong>, y pulsa <em>Aplicar y continuar</em>.</div>` : ''}
        <div class="os-form-grid">
          <label class="os-field">
            <span>Idioma del sistema operativo</span>
            <select id="os-sel-lang">
              <option value="en_US"${os.language === 'en_US' ? ' selected' : ''}>English (United States)</option>
              <option value="es_ES"${os.language === 'es_ES' ? ' selected' : ''}>Español (España)</option>
              <option value="fr_FR"${os.language === 'fr_FR' ? ' selected' : ''}>Français (France)</option>
              <option value="de_DE"${os.language === 'de_DE' ? ' selected' : ''}>Deutsch (Deutschland)</option>
            </select>
          </label>
          <label class="os-field">
            <span>Distribución de teclado</span>
            <select id="os-sel-kbd">
              <option value="us"${os.keyboard === 'us' ? ' selected' : ''}>English (US · QWERTY sin Ñ)</option>
              <option value="es"${os.keyboard === 'es' ? ' selected' : ''}>Español (ES · QWERTY con Ñ)</option>
              <option value="latam"${os.keyboard === 'latam' ? ' selected' : ''}>Español (Latinoamérica)</option>
            </select>
          </label>
          <label class="os-field os-field-full">
            <span>Zona horaria del sistema</span>
            <select id="os-sel-tz">
              <option value="UTC"${os.timezone === 'UTC' ? ' selected' : ''}>UTC (Tiempo Universal Coordinado)</option>
              <option value="Europe/Madrid"${os.timezone === 'Europe/Madrid' ? ' selected' : ''}>Europe/Madrid (Península Ibérica · CET/CEST)</option>
              <option value="Atlantic/Canary"${os.timezone === 'Atlantic/Canary' ? ' selected' : ''}>Atlantic/Canary (Islas Canarias · WET)</option>
              <option value="America/New_York"${os.timezone === 'America/New_York' ? ' selected' : ''}>America/New_York (EST)</option>
            </select>
          </label>
        </div>
        <div class="os-kbd-test">
          <span>Prueba de teclado (${os.keyboard === 'es' ? 'ES activo: ñ, ç, ¿, ¡, €' : 'US activo: sin tecla Ñ'}):</span>
          <input type="text" placeholder="Escribe aquí para probar la distribución (opcional)..." />
        </div>
      `;
    }

    if (os.activeStep === 'network') {
      const reqText = cfg.requireStaticIp
        ? 'Nivel ASIR: configura una dirección IPv4 estática válida en red privada (IP, máscara CIDR, puerta de enlace en la misma subred y DNS).'
        : 'Configura la tarjeta Ethernet cableada (enp3s0) mediante DHCP automático o dirección IPv4 manual.';
      return `
        <div class="os-step-head">
          <h2>2. Conexión de Red (Ethernet enp3s0)</h2>
          <p>${reqText}</p>
        </div>
        ${showGuide ? `<div class="os-guide-banner">💡 <strong>Guía FP Básica:</strong> deja seleccionada la opción <strong>Automático (DHCP)</strong> en la interfaz cableada <code>enp3s0</code> y pulsa <em>Aplicar y continuar</em>.</div>` : ''}
        <div class="os-net-card">
          <div class="os-net-iface">
            <div>
              <strong>Interfaz cableada: <code>enp3s0</code></strong>
              <span>Realtek PCIe 2.5GbE LAN · Enlace activo (1000 Mbps Full Duplex)</span>
            </div>
            <label class="os-switch-lbl">
              <input type="checkbox" id="os-chk-iface"${os.ifaceEnabled ? ' checked' : ''} />
              <span>${os.ifaceEnabled ? 'Activada' : 'Desactivada'}</span>
            </label>
          </div>

          <div class="os-radio-row">
            <label class="os-radio-card${os.netMode === 'dhcp' ? ' active' : ''}">
              <input type="radio" name="os-net-mode" value="dhcp"${os.netMode === 'dhcp' ? ' checked' : ''} />
              <div>
                <strong>Automático (DHCP)</strong>
                <span>Obtiene IP, máscara, puerta de enlace y DNS automáticamente del router.</span>
              </div>
            </label>
            <label class="os-radio-card${os.netMode === 'static' ? ' active' : ''}">
              <input type="radio" name="os-net-mode" value="static"${os.netMode === 'static' ? ' checked' : ''} />
              <div>
                <strong>Manual (IPv4 estática)</strong>
                <span>Configuración fija recomendada para servidores y administración de redes.</span>
              </div>
            </label>
          </div>

          ${os.netMode === 'static' ? `
            <div class="os-form-grid os-static-grid">
              <label class="os-field">
                <span>Dirección IPv4</span>
                <input type="text" id="os-in-ip" value="${escapeHtml(os.ip)}" placeholder="Ej. 192.168.1.50" />
              </label>
              <label class="os-field">
                <span>Prefijo de subred (CIDR)</span>
                <input type="number" id="os-in-cidr" min="8" max="30" value="${escapeHtml(os.cidr)}" placeholder="24" />
              </label>
              <label class="os-field">
                <span>Puerta de enlace (Gateway)</span>
                <input type="text" id="os-in-gw" value="${escapeHtml(os.gateway)}" placeholder="Ej. 192.168.1.1" />
              </label>
              <label class="os-field">
                <span>Servidor DNS</span>
                <input type="text" id="os-in-dns" value="${escapeHtml(os.dns)}" placeholder="Ej. 1.1.1.1 o 8.8.8.8" />
              </label>
            </div>
          ` : `
            <div class="os-dhcp-preview">
              <span>Concesión DHCP prevista:</span>
              <code>192.168.1.104/24 · GW 192.168.1.1 · DNS 1.1.1.1</code>
            </div>
          `}
        </div>
      `;
    }

    if (os.activeStep === 'software') {
      const desc = cfg.requireSshServer
        ? 'Selecciona el perfil del sistema, activa las actualizaciones de seguridad e incluye los servicios requeridos para administración (OpenSSH Server y herramientas de red/virtualización).'
        : 'Elige qué aplicaciones y controladores deseas instalar junto al sistema operativo base SO-Linux.';
      return `
        <div class="os-step-head">
          <h2>3. Aplicaciones, Controladores y Servicios</h2>
          <p>${desc}</p>
        </div>
        ${showGuide ? `<div class="os-guide-banner">💡 <strong>Guía FP Básica:</strong> elige <strong>Instalación completa de escritorio</strong> y marca <strong>Actualizaciones y controladores de hardware</strong>.</div>` : ''}
        <div class="os-radio-row three">
          <label class="os-radio-card${os.profile === 'desktop' ? ' active' : ''}">
            <input type="radio" name="os-profile" value="desktop"${os.profile === 'desktop' ? ' checked' : ''} />
            <div>
              <strong>Escritorio completo</strong>
              <span>Navegador, suite ofimática, multimedia y utilidades de usuario.</span>
            </div>
          </label>
          <label class="os-radio-card${os.profile === 'minimal' ? ' active' : ''}">
            <input type="radio" name="os-profile" value="minimal"${os.profile === 'minimal' ? ' checked' : ''} />
            <div>
              <strong>Instalación mínima</strong>
              <span>Entorno gráfico básico y navegador web (menor consumo de disco).</span>
            </div>
          </label>
          <label class="os-radio-card${os.profile === 'server' ? ' active' : ''}">
            <input type="radio" name="os-profile" value="server"${os.profile === 'server' ? ' checked' : ''} />
            <div>
              <strong>Perfil Técnico / Servidor</strong>
              <span>Sistema base optimizado para servicios de red y administración remota.</span>
            </div>
          </label>
        </div>

        <div class="os-check-list">
          <label class="os-check-item">
            <input type="checkbox" id="os-chk-updates"${os.pkgUpdatesDrivers ? ' checked' : ''} />
            <div>
              <strong>Descargar actualizaciones de seguridad y controladores GPU/Wi-Fi</strong>
              <span>Instala parches del kernel y drivers gráficos optimizados durante el proceso.</span>
            </div>
          </label>
          <label class="os-check-item">
            <input type="checkbox" id="os-chk-office"${os.pkgOffice ? ' checked' : ''} />
            <div>
              <strong>Suite ofimática libre (Procesador de textos, Hojas de cálculo y Presentaciones)</strong>
              <span>Recomendado en puestos de usuario y equipos de aula.</span>
            </div>
          </label>
          <label class="os-check-item">
            <input type="checkbox" id="os-chk-ssh"${os.pkgSsh ? ' checked' : ''} />
            <div>
              <strong>Servidor OpenSSH (<code>openssh-server</code>)</strong>
              <span>Habilita el acceso seguro remoto por consola SSH (puerto TCP 22).</span>
            </div>
          </label>
          <label class="os-check-item">
            <input type="checkbox" id="os-chk-nettools"${os.pkgNetTools ? ' checked' : ''} />
            <div>
              <strong>Utilidades de red y diagnóstico (<code>iproute2</code>, <code>nmap</code>, <code>curl</code>)</strong>
              <span>Herramientas técnicas para auditoría, pruebas de conectividad y taller.</span>
            </div>
          </label>
          <label class="os-check-item">
            <input type="checkbox" id="os-chk-virt"${os.pkgVirt ? ' checked' : ''} />
            <div>
              <strong>Soporte de virtualización KVM / QEMU / libvirt</strong>
              <span>Aprovecha Intel VT-x / AMD-V e IOMMU activados en la UEFI.</span>
            </div>
          </label>
        </div>
      `;
    }

    if (os.activeStep === 'partitions') {
      const reqSummary = cfg.allowGuidedPartition
        ? 'Selecciona el modo guiado y elige el disco SSD M.2 NVMe (1 TB) para instalar SO-Linux de forma automática.'
        : cfg.requireSeparateHome
        ? 'Nivel ASIR: diseña la tabla GPT manual creando /boot/efi (FAT32 ≥ 512 MB en NVMe), / (ext4 ≥ 40 GB en NVMe), /home separada (ext4 ≥ 20 GB en NVMe o SSD SATA) y swap (≥ 4 GB).'
        : 'Nivel SMR: diseña la tabla GPT manual sobre el SSD NVMe creando /boot/efi (FAT32 ≥ 300 MB), / (ext4 ≥ 30 GB) y swap (≥ 2 GB).';

      const diskCounters = { nvme: 0, sata: 0 };
      const partRows = (os.partitions || [])
        .map((pt) => {
          diskCounters[pt.disk] = (diskCounters[pt.disk] || 0) + 1;
          const devName = pt.disk === 'nvme'
            ? `${DISKS.nvme.dev}p${diskCounters.nvme}`
            : `${DISKS.sata.dev}${diskCounters.sata}`;
          return `
          <tr>
            <td><code>${devName}</code></td>
            <td><strong>${pt.mount}</strong></td>
            <td>${pt.fs.toUpperCase()}</td>
            <td>${pt.size} ${pt.unit}</td>
            <td><button type="button" class="os-del-part-btn" data-del-part="${pt.id}" title="Eliminar partición">🗑</button></td>
          </tr>
        `;
        })
        .join('');

      return `
        <div class="os-step-head">
          <h2>4. Tipo de Instalación y Particiones de Disco (GPT / UEFI)</h2>
          <p>${reqSummary}</p>
        </div>
        ${showGuide ? `<div class="os-guide-banner">💡 <strong>Guía FP Básica:</strong> deja activo <strong>Borrar disco e instalar SO-Linux</strong> y selecciona <strong>/dev/nvme0n1 (SSD M.2 NVMe 1 TB)</strong> por ser el disco más rápido.</div>` : ''}

        <div class="os-radio-row">
          <label class="os-radio-card${os.partMode === 'guided' ? ' active' : ''}">
            <input type="radio" name="os-part-mode" value="guided"${os.partMode === 'guided' ? ' checked' : ''} />
            <div>
              <strong>Borrar disco e instalar SO-Linux (Guiado)</strong>
              <span>Crea automáticamente la tabla GPT, partición EFI y raíz en un disco.</span>
            </div>
          </label>
          <label class="os-radio-card${os.partMode === 'manual' ? ' active' : ''}">
            <input type="radio" name="os-part-mode" value="manual"${os.partMode === 'manual' ? ' checked' : ''} />
            <div>
              <strong>Más opciones · Particionado manual (GPT)</strong>
              <span>Control total de particiones, sistemas de archivos y puntos de montaje.</span>
            </div>
          </label>
        </div>

        <div class="os-disks-stack">
          ${renderDiskBarHtml(os, 'nvme')}
          ${renderDiskBarHtml(os, 'sata')}
        </div>

        ${os.partMode === 'guided' ? `
          <div class="os-guided-box">
            <label class="os-field">
              <span>Disco destino para la instalación automática:</span>
              <select id="os-sel-guided-disk">
                <option value=""${os.guidedDisk === '' ? ' selected' : ''}>-- Selecciona un disco físico --</option>
                <option value="nvme"${os.guidedDisk === 'nvme' ? ' selected' : ''}>/dev/nvme0n1 — SSD M.2 NVMe PCIe 4.0 (1000 GB · Principal)</option>
                <option value="sata"${os.guidedDisk === 'sata' ? ' selected' : ''}>/dev/sda — SSD SATA 2.5" (500 GB · Secundario)</option>
              </select>
            </label>
          </div>
        ` : `
          <div class="os-manual-box">
            <div class="os-part-builder">
              <select id="os-pd-disk" title="Disco físico">
                <option value="nvme"${os.partDraft.disk === 'nvme' ? ' selected' : ''}>/dev/nvme0n1 (NVMe 1 TB)</option>
                <option value="sata"${os.partDraft.disk === 'sata' ? ' selected' : ''}>/dev/sda (SATA 500 GB)</option>
              </select>
              <input type="number" id="os-pd-size" min="1" max="1000" value="${escapeHtml(os.partDraft.size)}" title="Tamaño" />
              <select id="os-pd-unit" title="Unidad">
                <option value="MB"${os.partDraft.unit === 'MB' ? ' selected' : ''}>MB</option>
                <option value="GB"${os.partDraft.unit === 'GB' ? ' selected' : ''}>GB</option>
              </select>
              <select id="os-pd-fs" title="Sistema de archivos">
                <option value="fat32"${os.partDraft.fs === 'fat32' ? ' selected' : ''}>FAT32 (EFI)</option>
                <option value="ext4"${os.partDraft.fs === 'ext4' ? ' selected' : ''}>ext4 (Linux)</option>
                <option value="swap"${os.partDraft.fs === 'swap' ? ' selected' : ''}>swap (Intercambio)</option>
                <option value="ntfs"${os.partDraft.fs === 'ntfs' ? ' selected' : ''}>NTFS (Datos)</option>
              </select>
              <select id="os-pd-mount" title="Punto de montaje">
                <option value="/boot/efi"${os.partDraft.mount === '/boot/efi' ? ' selected' : ''}>/boot/efi</option>
                <option value="/"${os.partDraft.mount === '/' ? ' selected' : ''}>/</option>
                <option value="/home"${os.partDraft.mount === '/home' ? ' selected' : ''}>/home</option>
                <option value="swap"${os.partDraft.mount === 'swap' ? ' selected' : ''}>swap</option>
                <option value="/var"${os.partDraft.mount === '/var' ? ' selected' : ''}>/var</option>
                <option value="/datos"${os.partDraft.mount === '/datos' ? ' selected' : ''}>/datos</option>
              </select>
              <button type="button" id="os-btn-add-part" class="os-btn-add">+ Añadir</button>
            </div>

            <div class="os-part-table-wrap">
              <table class="os-part-table">
                <thead>
                  <tr><th>Dispositivo</th><th>Montaje</th><th>Formato</th><th>Tamaño</th><th></th></tr>
                </thead>
                <tbody>
                  ${partRows || `<tr><td colspan="5" class="os-empty-td">Sin particiones creadas todavía. Usa el formulario superior para añadir particiones GPT.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `}
      `;
    }

    if (os.activeStep === 'account') {
      const passRule = cfg.requireStrongUserPass
        ? `Contraseña robusta obligatoria (mínimo ${cfg.minUserPassLen} caracteres con letras y números) y solicitud obligatoria al iniciar sesión.`
        : `Contraseña de al menos ${cfg.minUserPassLen} caracteres y nombre de usuario en minúsculas sin espacios.`;
      return `
        <div class="os-step-head">
          <h2>5. ¿Quién eres? — Cuenta de Usuario y Equipo</h2>
          <p>${passRule}</p>
        </div>
        ${showGuide ? `<div class="os-guide-banner">💡 <strong>Guía FP Básica:</strong> escribe tu nombre, un nombre de equipo sin espacios (ej. <code>pc-aula01</code>), un usuario en minúsculas (ej. <code>alumno</code>) y una contraseña de al menos 4 caracteres repetida en ambos campos.</div>` : ''}
        <div class="os-form-grid">
          <label class="os-field">
            <span>Tu nombre</span>
            <input type="text" id="os-in-fullname" value="${escapeHtml(os.fullName)}" placeholder="Ej. Laura García" maxlength="50" />
          </label>
          <label class="os-field">
            <span>Nombre de su equipo (hostname)</span>
            <input type="text" id="os-in-hostname" value="${escapeHtml(os.hostname)}" placeholder="Ej. pc-taller-01" maxlength="30" />
          </label>
          <label class="os-field os-field-full">
            <span>Nombre de usuario (cuenta sudo / administrador)</span>
            <input type="text" id="os-in-username" value="${escapeHtml(os.username)}" placeholder="Ej. alumno (solo minúsculas y números)" maxlength="20" />
          </label>
          <label class="os-field">
            <span>Elija una contraseña</span>
            <input type="password" id="os-in-pass" value="${escapeHtml(os.password)}" placeholder="Mínimo ${cfg.minUserPassLen} caracteres" maxlength="32" />
          </label>
          <label class="os-field">
            <span>Confirme su contraseña</span>
            <input type="password" id="os-in-pass2" value="${escapeHtml(os.passwordConfirm)}" placeholder="Repite la contraseña" maxlength="32" />
          </label>
        </div>
        <label class="os-check-item compact">
          <input type="checkbox" id="os-chk-reqpass"${os.requirePassLogin ? ' checked' : ''} />
          <div>
            <strong>Solicitar mi contraseña para iniciar sesión</strong>
            <span>Evita el inicio de sesión automático (recomendado en entornos profesionales y obligatorio en ASIR).</span>
          </div>
        </label>
      `;
    }

    // Paso 6: Resumen e instalación / Progreso en vivo
    if (os.installing || os.installDone) {
      const logs = (os.installLog || []).map((l) => `<div><span class="os-log-prompt">$</span> ${escapeHtml(l)}</div>`).join('');
      return `
        <div class="os-step-head">
          <h2>${os.installDone ? '¡Instalación de SO-Linux 24.04 LTS completada!' : 'Instalando SO-Linux 24.04 LTS...'}</h2>
          <p>${os.installDone ? 'El sistema operativo y el gestor de arranque GRUB UEFI se han instalado correctamente en el SSD.' : escapeHtml(os.installStageText)}</p>
        </div>
        <div class="os-progress-wrap">
          <div class="os-progress-track">
            <div class="os-progress-fill" style="width:${os.installProgress}%"></div>
          </div>
          <strong>${os.installProgress}%</strong>
        </div>
        <div class="os-terminal-log">${logs}</div>
        ${os.installDone ? `
          <div class="os-finish-banner">
            <div>
              <strong>✓ Sistema listo para el primer arranque</strong>
              <span>Retira el medio de instalación USB y reinicia el equipo para verificar el arranque completo y obtener el informe final.</span>
            </div>
            <button type="button" id="os-btn-reboot-finish" class="os-btn-primary">Reiniciar y finalizar →</button>
          </div>
        ` : ''}
      `;
    }

    const allFiveOk = status.localeOk && status.networkOk && status.softwareOk && status.partitionsOk && status.accountOk;
    const summaryRows = [
      { label: '1. Idioma y teclado', ok: status.localeOk, val: status.localeOk ? 'Español (España) · Teclado ES · Europe/Madrid' : 'Pendiente de validar' },
      { label: '2. Red (enp3s0)', ok: status.networkOk, val: status.networkOk ? (os.netMode === 'static' ? `Estática ${os.ip}/${os.cidr} · GW ${os.gateway} · DNS ${os.dns}` : 'Automático (DHCP)') : 'Pendiente de validar' },
      { label: '3. Software', ok: status.softwareOk, val: status.softwareOk ? `${os.profile.toUpperCase()}${os.pkgUpdatesDrivers ? ' · Actualizaciones/Drivers' : ''}${os.pkgOffice ? ' · Ofimática' : ''}${os.pkgSsh ? ' · OpenSSH' : ''}${os.pkgNetTools ? ' · Red' : ''}${os.pkgVirt ? ' · KVM' : ''}` : 'Pendiente de validar' },
      { label: '4. Particiones GPT', ok: status.partitionsOk, val: status.partitionsOk ? (os.partMode === 'guided' ? `Guiado en ${DISKS[os.guidedDisk].dev} (EFI + / + swap)` : (os.partitions || []).map((p) => `${p.mount} (${p.fs}, ${p.size}${p.unit})`).join(' · ')) : 'Pendiente de validar' },
      { label: '5. Cuenta y equipo', ok: status.accountOk, val: status.accountOk ? `${os.username}@${os.hostname} (${os.requirePassLogin ? 'con contraseña' : 'auto-login'})` : 'Pendiente de validar' }
    ];

    return `
      <div class="os-step-head">
        <h2>6. Resumen previo a la instalación</h2>
        <p>Comprueba que todos los apartados estén correctos antes de formatear los discos e instalar <strong>SO-Linux 24.04 LTS</strong>.</p>
      </div>
      <div class="os-summary-list">
        ${summaryRows.map((r) => `
          <div class="os-summary-row${r.ok ? ' ok' : ' pending'}">
            <span class="os-sum-badge">${r.ok ? '✓' : '!'}</span>
            <div>
              <strong>${r.label}</strong>
              <span>${escapeHtml(r.val)}</span>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="os-install-cta-box">
        <span>${allFiveOk ? 'Todos los parámetros verificados. El gestor GRUB UEFI se instalará en la partición EFI del NVMe.' : 'Completa y valida los pasos pendientes antes de iniciar la escritura en disco.'}</span>
        <button type="button" id="os-btn-start-install" class="os-btn-primary">Instalar SO-Linux ahora →</button>
      </div>
    `;
  }

  PCSim.OSInstaller = {
    createInitialState,
    evaluateCriteria,
    applyAutoComplete,
    buildSummaryText,

    render(state, callbacks) {
      const container = document.getElementById('os-layer');
      if (!container) return;
      if (state.currentView !== 'os_install') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }

      container.classList.remove('hidden');
      const os = state.os;
      const status = evaluateCriteria(os, state.levelId);
      const level = PCSim.LEVELS[state.levelId];
      const stepStatusMap = {
        locale: status.localeOk,
        network: status.networkOk,
        software: status.softwareOk,
        partitions: status.partitionsOk,
        account: status.accountOk,
        summary: status.installOk
      };
      const curIdx = STEP_META.findIndex((s) => s.key === os.activeStep);
      const isLast = os.activeStep === 'summary';

      container.innerHTML = `
        <div class="os-desktop">
          <div class="os-topbar">
            <div class="os-topbar-brand">
              ${OS_LOGO_SVG}
              <span><strong>SO-Linux 24.04 LTS</strong> · Instalador Live USB (UEFI)</span>
            </div>
            <div class="os-topbar-right">
              <span class="os-top-chip">${status.networkOk ? '🌐 enp3s0 OK' : '🌐 enp3s0'}</span>
              <span class="os-top-chip level">${level.shortName}</span>
            </div>
          </div>

          <div class="os-window">
            <aside class="os-stepper">
              <div class="os-stepper-title">ASISTENTE DE INSTALACIÓN</div>
              ${STEP_META.map((s) => {
                const done = stepStatusMap[s.key];
                const active = os.activeStep === s.key;
                const hinted = state.hintStepId === s.stepId;
                return `
                  <button type="button" class="os-step-nav${active ? ' active' : ''}${done ? ' done' : ''}${hinted ? ' hinted' : ''}" data-os-step="${s.key}"${os.installing ? ' disabled' : ''}>
                    <span class="os-step-num">${done ? '✓' : s.num}</span>
                    <span class="os-step-lbl">${s.title}</span>
                  </button>
                `;
              }).join('')}
              <div class="os-stepper-hw">
                <strong>Hardware detectado</strong>
                <span>CPU 8-Core · 32 GB DDR5</span>
                <span>NVMe 1 TB + SATA 500 GB</span>
                <span>UEFI Secure Boot · VT-x</span>
              </div>
            </aside>

            <section class="os-main">
              <div class="os-content-scroll">
                ${renderStepContent(state, status)}
              </div>

              ${!os.installing && !os.installDone ? `
                <div class="os-footer-bar">
                  <button type="button" id="os-btn-prev" class="os-btn-sec"${curIdx <= 0 ? ' disabled' : ''}>← Anterior</button>
                  <span class="os-footer-progress">Paso ${curIdx + 1} de ${STEP_META.length}</span>
                  ${!isLast ? `<button type="button" id="os-btn-apply-next" class="os-btn-primary">Aplicar y continuar →</button>` : `<span class="os-footer-ready">Revisa el resumen</span>`}
                </div>
              ` : ''}
            </section>
          </div>
        </div>
      `;

      this.bindEvents(container, state, callbacks);
    },

    bindEvents(container, state, callbacks) {
      const os = state.os;
      const cfg = PCSim.LEVELS[state.levelId].os;

      // Navegación lateral del stepper
      container.querySelectorAll('[data-os-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (os.installing) return;
          os.activeStep = btn.dataset.osStep;
          PCSim.Audio.rotate();
          callbacks.onOsChanged();
        });
      });

      const btnPrev = container.querySelector('#os-btn-prev');
      if (btnPrev) {
        btnPrev.addEventListener('click', () => {
          const idx = STEP_META.findIndex((s) => s.key === os.activeStep);
          if (idx > 0) {
            os.activeStep = STEP_META[idx - 1].key;
            PCSim.Audio.rotate();
            callbacks.onOsChanged();
          }
        });
      }

      // Controles Paso 1: Idioma
      const selLang = container.querySelector('#os-sel-lang');
      if (selLang) selLang.addEventListener('change', (e) => { os.language = e.target.value; os.localeValidated = false; });
      const selKbd = container.querySelector('#os-sel-kbd');
      if (selKbd) selKbd.addEventListener('change', (e) => { os.keyboard = e.target.value; os.localeValidated = false; callbacks.onOsChanged(); });
      const selTz = container.querySelector('#os-sel-tz');
      if (selTz) selTz.addEventListener('change', (e) => { os.timezone = e.target.value; os.localeValidated = false; });

      // Controles Paso 2: Red
      const chkIface = container.querySelector('#os-chk-iface');
      if (chkIface) chkIface.addEventListener('change', (e) => { os.ifaceEnabled = e.target.checked; os.netValidated = false; callbacks.onOsChanged(); });
      container.querySelectorAll('input[name="os-net-mode"]').forEach((rad) => {
        rad.addEventListener('change', (e) => { os.netMode = e.target.value; os.netValidated = false; callbacks.onOsChanged(); });
      });
      const inIp = container.querySelector('#os-in-ip');
      if (inIp) inIp.addEventListener('input', (e) => { os.ip = e.target.value; os.netValidated = false; });
      const inCidr = container.querySelector('#os-in-cidr');
      if (inCidr) inCidr.addEventListener('input', (e) => { os.cidr = e.target.value; os.netValidated = false; });
      const inGw = container.querySelector('#os-in-gw');
      if (inGw) inGw.addEventListener('input', (e) => { os.gateway = e.target.value; os.netValidated = false; });
      const inDns = container.querySelector('#os-in-dns');
      if (inDns) inDns.addEventListener('input', (e) => { os.dns = e.target.value; os.netValidated = false; });

      // Controles Paso 3: Software
      container.querySelectorAll('input[name="os-profile"]').forEach((rad) => {
        rad.addEventListener('change', (e) => {
          os.profile = e.target.value;
          if (os.profile === 'desktop') os.pkgOffice = true;
          os.softwareValidated = false;
          callbacks.onOsChanged();
        });
      });
      const bindChk = (sel, field, validatedField) => {
        const el = container.querySelector(sel);
        if (el) el.addEventListener('change', (e) => {
          os[field] = e.target.checked;
          if (validatedField) os[validatedField] = false;
        });
      };
      bindChk('#os-chk-updates', 'pkgUpdatesDrivers', 'softwareValidated');
      bindChk('#os-chk-office', 'pkgOffice', 'softwareValidated');
      bindChk('#os-chk-ssh', 'pkgSsh', 'softwareValidated');
      bindChk('#os-chk-nettools', 'pkgNetTools', 'softwareValidated');
      bindChk('#os-chk-virt', 'pkgVirt', 'softwareValidated');

      // Controles Paso 4: Particiones
      container.querySelectorAll('input[name="os-part-mode"]').forEach((rad) => {
        rad.addEventListener('change', (e) => { os.partMode = e.target.value; os.partitionsValidated = false; callbacks.onOsChanged(); });
      });
      const selGuided = container.querySelector('#os-sel-guided-disk');
      if (selGuided) selGuided.addEventListener('change', (e) => { os.guidedDisk = e.target.value; os.partitionsValidated = false; callbacks.onOsChanged(); });

      const pdDisk = container.querySelector('#os-pd-disk');
      const pdSize = container.querySelector('#os-pd-size');
      const pdUnit = container.querySelector('#os-pd-unit');
      const pdFs = container.querySelector('#os-pd-fs');
      const pdMount = container.querySelector('#os-pd-mount');
      if (pdDisk) pdDisk.addEventListener('change', (e) => { os.partDraft.disk = e.target.value; os.selectedDisk = e.target.value; callbacks.onOsChanged(); });
      if (pdSize) pdSize.addEventListener('input', (e) => { os.partDraft.size = e.target.value; });
      if (pdUnit) pdUnit.addEventListener('change', (e) => { os.partDraft.unit = e.target.value; });
      if (pdFs) pdFs.addEventListener('change', (e) => { os.partDraft.fs = e.target.value; });
      if (pdMount) pdMount.addEventListener('change', (e) => { os.partDraft.mount = e.target.value; });

      const btnAddPart = container.querySelector('#os-btn-add-part');
      if (btnAddPart) {
        btnAddPart.addEventListener('click', () => {
          const d = os.partDraft;
          const sizeNum = Number(d.size);
          if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
            callbacks.onOsError('Introduce un tamaño de partición válido mayor que 0.', 'os_partitions');
            return;
          }
          if (os.partitions.some((p) => p.mount === d.mount)) {
            callbacks.onOsError(`Ya existe una partición asignada a "${d.mount}". Elimínala primero si quieres cambiarla.`, 'os_partitions');
            return;
          }
          const addGb = d.unit === 'MB' ? sizeNum / 1024 : sizeNum;
          const freeGb = DISKS[d.disk].totalGb - usedGbOnDisk(os.partitions, d.disk);
          if (addGb > freeGb + 0.01) {
            callbacks.onOsError(`Espacio insuficiente en ${DISKS[d.disk].dev} (disponible: ${Math.max(0, Math.round(freeGb * 10) / 10)} GB).`, 'os_partitions');
            return;
          }
          os.partitions.push({
            id: os.nextPartId++,
            disk: d.disk,
            size: sizeNum,
            unit: d.unit,
            fs: d.fs,
            mount: d.mount
          });
          os.partitionsValidated = false;
          // Sugerir siguiente punto de montaje libre para agilizar el flujo
          const nextOrder = [
            { mount: '/', fs: 'ext4', size: '80', unit: 'GB' },
            { mount: 'swap', fs: 'swap', size: String(cfg.minSwapGb), unit: 'GB' },
            { mount: '/home', fs: 'ext4', size: '200', unit: 'GB' }
          ];
          const nextMissing = nextOrder.find((n) => !os.partitions.some((p) => p.mount === n.mount));
          if (nextMissing) {
            os.partDraft = { disk: os.partDraft.disk, ...nextMissing };
          }
          PCSim.Audio.snap();
          callbacks.onOsStepSync(`Partición ${d.mount} (${sizeNum} ${d.unit}, ${d.fs.toUpperCase()}) añadida.`);
        });
      }

      container.querySelectorAll('[data-del-part]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = Number(btn.dataset.delPart);
          os.partitions = os.partitions.filter((p) => p.id !== pid);
          os.partitionsValidated = false;
          PCSim.Audio.rotate();
          callbacks.onOsStepSync();
        });
      });

      // Controles Paso 5: Cuenta
      const bindInput = (sel, field) => {
        const el = container.querySelector(sel);
        if (el) el.addEventListener('input', (e) => { os[field] = e.target.value; os.accountValidated = false; });
      };
      bindInput('#os-in-fullname', 'fullName');
      bindInput('#os-in-hostname', 'hostname');
      bindInput('#os-in-username', 'username');
      bindInput('#os-in-pass', 'password');
      bindInput('#os-in-pass2', 'passwordConfirm');
      bindChk('#os-chk-reqpass', 'requirePassLogin', 'accountValidated');

      // Botón "Aplicar y continuar →" de los pasos 1..5
      const btnNext = container.querySelector('#os-btn-apply-next');
      if (btnNext) {
        btnNext.addEventListener('click', () => {
          if (os.activeStep === 'locale') {
            if (os.language !== 'es_ES' || os.keyboard !== 'es' || os.timezone !== 'Europe/Madrid') {
              callbacks.onOsError('Configura el idioma en Español (España), teclado Español (ES) y zona horaria Europe/Madrid.', 'os_locale');
              return;
            }
            os.localeValidated = true;
            os.activeStep = 'network';
            PCSim.Audio.snap();
            callbacks.onOsStepSync('Idioma, teclado Español (ES) y zona horaria aplicados.');
            return;
          }

          if (os.activeStep === 'network') {
            if (!os.ifaceEnabled) {
              callbacks.onOsError('La interfaz de red cableada enp3s0 está desactivada. Actívala para dar conectividad al sistema.', 'os_network');
              return;
            }
            if (cfg.requireStaticIp && os.netMode !== 'static') {
              callbacks.onOsError('En nivel ASIR es obligatorio configurar una dirección IPv4 estática (Manual) en enp3s0.', 'os_network');
              return;
            }
            if (os.netMode === 'static') {
              const check = validateStaticNetwork(os);
              if (!check.ok) {
                callbacks.onOsError(check.reason, 'os_network');
                return;
              }
            }
            os.netValidated = true;
            os.activeStep = 'software';
            PCSim.Audio.snap();
            callbacks.onOsStepSync(os.netMode === 'static' ? `Red estática ${os.ip}/${os.cidr} aplicada en enp3s0.` : 'Red cableada DHCP aplicada en enp3s0.');
            return;
          }

          if (os.activeStep === 'software') {
            if (cfg.requireThirdPartyUpdates && !os.pkgUpdatesDrivers) {
              callbacks.onOsError('Activa "Descargar actualizaciones de seguridad y controladores" para dejar el equipo actualizado.', 'os_software');
              return;
            }
            if (!cfg.requireSshServer && os.profile !== 'desktop' && !os.pkgOffice) {
              callbacks.onOsError('Selecciona "Escritorio completo" o marca la suite ofimática para dejar un puesto de trabajo operativo.', 'os_software');
              return;
            }
            if (cfg.requireSshServer && !os.pkgSsh) {
              callbacks.onOsError('En nivel ASIR es obligatorio instalar el Servidor OpenSSH para la administración remota.', 'os_software');
              return;
            }
            if (cfg.requireAdminTools && !os.pkgNetTools && !os.pkgVirt) {
              callbacks.onOsError('En nivel ASIR incluye al menos una herramienta técnica (Utilidades de red o Soporte KVM/QEMU).', 'os_software');
              return;
            }
            os.softwareValidated = true;
            os.activeStep = 'partitions';
            PCSim.Audio.snap();
            callbacks.onOsStepSync('Selección de aplicaciones y servicios guardada.');
            return;
          }

          if (os.activeStep === 'partitions') {
            const check = validatePartitions(os, state.levelId);
            if (!check.ok) {
              callbacks.onOsError(check.reason, 'os_partitions');
              return;
            }
            os.partitionsValidated = true;
            os.activeStep = 'account';
            PCSim.Audio.snap();
            callbacks.onOsStepSync('Esquema de particiones GPT validado correctamente.');
            return;
          }

          if (os.activeStep === 'account') {
            const check = validateAccount(os, state.levelId);
            if (!check.ok) {
              callbacks.onOsError(check.reason, 'os_account');
              return;
            }
            os.accountValidated = true;
            os.activeStep = 'summary';
            PCSim.Audio.snap();
            callbacks.onOsStepSync(`Cuenta "${os.username}@${os.hostname}" verificada.`);
          }
        });
      }

      // Botón Paso 6: Lanzar instalación animada de SO-Linux
      const btnStartInstall = container.querySelector('#os-btn-start-install');
      if (btnStartInstall) {
        btnStartInstall.addEventListener('click', () => {
          const st = evaluateCriteria(os, state.levelId);
          const checks = [
            ['localeOk', 'os_locale', 'Idioma y teclado'],
            ['networkOk', 'os_network', 'Configuración de red'],
            ['softwareOk', 'os_software', 'Aplicaciones y software'],
            ['partitionsOk', 'os_partitions', 'Particiones de disco'],
            ['accountOk', 'os_account', 'Cuenta de usuario']
          ];
          const missing = checks.filter(([k]) => !st[k]);
          if (missing.length > 0) {
            callbacks.onOsError(`Faltan pasos por completar: ${missing.map((m) => m[2]).join(', ')}.`, missing[0][1]);
            return;
          }
          this.runInstallSequence(state, callbacks);
        });
      }

      const btnReboot = container.querySelector('#os-btn-reboot-finish');
      if (btnReboot) {
        btnReboot.addEventListener('click', () => {
          callbacks.onOsComplete();
        });
      }
    },

    /** Ejecuta la secuencia visual de formateo, copia de sistema, paquetes y GRUB UEFI. */
    runInstallSequence(state, callbacks) {
      const os = state.os;
      if (os.installing) return;
      os.installing = true;
      os.installProgress = 5;
      os.installLog = [];

      const partCmd = os.partMode === 'guided'
        ? `parted -s ${DISKS[os.guidedDisk].dev} mklabel gpt && mkfs.fat -F32 && mkfs.ext4 /`
        : `mklabel gpt · ${os.partitions.map((p) => `${p.fs}:${p.mount}`).join(' · ')}`;

      const stages = [
        { pct: 16, stage: 'Creando tabla de particiones GPT y formateando volúmenes...', log: partCmd },
        { pct: 34, stage: 'Copiando imagen del núcleo Linux y sistema base SO-Linux 24.04 LTS...', log: 'unsquashfs -d /target /cdrom/casper/solinux-base.squashfs' },
        { pct: 54, stage: 'Aplicando idioma Español (ES), zona horaria Europe/Madrid y red enp3s0...', log: `netplan apply (${os.netMode === 'static' ? `${os.ip}/${os.cidr}` : 'DHCP'}) · localectl set-keymap es` },
        { pct: 72, stage: 'Instalando aplicaciones, controladores y servicios seleccionados...', log: `apt-get install -y solinux-${os.profile}${os.pkgSsh ? ' openssh-server' : ''}${os.pkgVirt ? ' qemu-kvm' : ''}` },
        { pct: 88, stage: `Creando usuario administrador "${os.username}" y configurando hostname "${os.hostname}"...`, log: `useradd -m -G sudo ${os.username} && hostnamectl set-hostname ${os.hostname}` },
        { pct: 100, stage: 'Instalando gestor de arranque GRUB UEFI en /boot/efi...', log: 'grub-install --target=x86_64-efi --efi-directory=/boot/efi && update-grub -> OK' }
      ];

      let idx = 0;
      const tick = () => {
        if (state.os !== os || state.currentView !== 'os_install') return;
        const step = stages[idx];
        os.installProgress = step.pct;
        os.installStageText = step.stage;
        os.installLog.push(step.log);
        idx += 1;

        if (idx < stages.length) {
          callbacks.onOsChanged();
          setTimeout(tick, 460);
        } else {
          os.installing = false;
          os.installDone = true;
          PCSim.Audio.phaseComplete();
          callbacks.onOsStepSync('¡SO-Linux 24.04 LTS instalado correctamente! Pulsa "Reiniciar y finalizar" para ver el resumen.');
        }
      };

      callbacks.onOsChanged();
      setTimeout(tick, 220);
    }
  };
})(window);
