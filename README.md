<p align="center">
  <img src="assets/logo-retro-pc.svg" alt="Hardware Simulator Logo" width="84" />
</p>

<h1 align="center">Hardware Simulator</h1>

<p align="center">
  <strong>Simulador educativo interactivo de montaje de PC moderno, configuración UEFI/BIOS e instalación de SO-Linux en HTML5, CSS3 y JavaScript puro.</strong><br/>
  Pensado para aulas de <strong>FP Básica</strong>, <strong>SMR</strong> (Sistemas Microinformáticos y Redes) y <strong>ASIR</strong> (Administración de Sistemas Informáticos en Red).
</p>

---

## ✨ Características principales

* **100 % estático y offline**: sin servidor, sin Node.js, sin compilación y sin dependencias externas (funciona abriendo `index.html` en local, desde **GitHub Pages** o subido a **Moodle**).
* **Compatible con ratón, touchpad, tablet y pizarra digital**: admite tanto *arrastrar y soltar* como *clic en componente → clic en destino*.
* **5 modos de trabajo independientes**:
  * 🟦 **APRENDER**: montaje guiado multi-equipo (**PC Sobremesa ATX** en 9 fases, **Servidor Rack 2U** en 7 fases y **Smartphone Moderno** en 8 fases) con autoguardado automático en `localStorage`, **Modo Pizarra Digital (`📺 Pizarra`)**, **Modo Daltonismo (`👁 Daltonismo`)**, fichas didácticas ampliadas, ejemplos comerciales actuales, botón de pistas, instrucciones paso a paso, **inspección y orientación de cables ATX y conectores FPC**, **guía interactiva de conectores/voltajes o puntas de precisión móvil (`P2/Y000/3IP/#000`)**, **flujo térmico / mapa térmico de cámara de vapor**, **Monitor de Sensores y Benchmarks (`📊 Benchmarks`)**, **Centro de Estudio (`📚 Estudio y Test`: Glosario buscable de 48 términos + Banco de 60 preguntas tipo test con bloque Smartphone + Progreso Global)**, **Reto de Compatibilidad Hardware** (6 presupuestos reales), asistente completo de **SO-Linux 24.04 LTS**, **Asistente de Calibración Post-Reparación** (Smartphone) y **visor 3D interactivo 360°** (**22 modelos**: 11 CSS 3D de PC/Servidor + 11 WebGL PBR de Smartphone).
  * 🟨 **EXAMEN (Criterios de Evaluación Andalucía + PDF/CSV Moodle + SCORM 1.2 + Verificador Docente)**: evaluación cronometrada para **PC Sobremesa ATX** y **Servidor Rack 2U** *(el equipo Smartphone Moderno es exclusivamente formativo y de exploración; no entra en el examen)*, con variaciones aleatorias por intento (ángulos, orden inicial Boot UEFI y subred IPv4 en ASIR), sin instrucciones ni salto de fase y con navegación secuencial estricta. Califica **cada Criterio de Evaluación oficial de la normativa andaluza (BOJA)**, registra el **tiempo de estudio acumulado** del alumno, envía automáticamente la nota y el tiempo de uso a **Moodle vía SCORM 1.2**, y permite descargar el **informe PDF oficial**, exportar **CSV / copiar resumen CE** y comprobar la autenticidad del código `HWSIM-...` offline mediante **`verificador.html`**.
  * 🟧 **EXPLORAR**: banco interactivo con **26 fichas técnicas** con filtro por plataforma (**12 PC ATX**, **2 Servidor Rack 2U** y **12 Smartphone Moderno**), puntos clicables (*hotspots*) sobre los renders, guía visual para interpretar etiquetas de memoria RAM, preguntas rápidas de autoevaluación y acceso al **visor 3D 360°** (**22 modelos**).
  * 🟥 **AVERÍAS (Taller de Diagnóstico)**: modo independiente con **7 averías reales de taller** (sin corriente, RAM mal asentada, `CPU_PWR` desconectado, vídeo en placa vs GPU, sobrecalentamiento 98 °C, arranque UEFI/SATA y red/UFW en ASIR), con **pitidos POST sintéticos (Web Audio API)**, los 4 LEDs **EZ-Debug** (`CPU`, `DRAM`, `VGA`, `BOOT`) e inspección por zonas.
  * 🟩 **CALC. PSU/SAI (Taller Eléctrico)**: calculadora interactiva de potencia por raíles (`+12 V` vs `+5 V/+3,3 V`), margen transitorio ATX 3.1, eficiencia **80 Plus** (*Standard / Bronze / Gold / Platinum*), coste eléctrico anual y dimensionado de **SAI / UPS (`W → VA`, autonomía en minutos y PFC Activo)**.
* **3 niveles de dificultad seleccionables**:

| Característica | FP Básica | SMR | ASIR |
| :--- | :---: | :---: | :---: |
| Ayudas visuales y ruleta asistida (en Aprender) | Completas | Parciales | Sin resaltado |
| Dual Channel obligatorio (`A2` y `B2`) | Aviso educativo | Obligatorio | Obligatorio |
| Chapa trasera (`I/O Shield`) antes de la placa | Aviso educativo | Obligatorio | Obligatorio |
| Cabezal `F_PANEL` (Fase 6) | Bloque único (con orientación) | Zoom por pares | Zoom **pin a pin** (`+/−`) |
| Trampa didáctica HDMI placa vs GPU dedicada | Aviso educativo | Obligatorio GPU | Obligatorio GPU |
| Orden de seguridad eléctrica (cable AC al final) | Flexible | Recomendado | Obligatorio |
| UEFI/BIOS (Fase 8) | Reloj asistido, 1º USB, Secure Boot, VT-x | Reloj manual, USB→NVMe, Secure Boot, TPM, clave, VT-x | + `CSM` desactivado, clave robusta y **`VT-d / IOMMU`** |
| Instalación **SO-Linux** (Fase 9) | Guiado NVMe, DHCP, escritorio, terminal (`lsblk`, `ip a`) | Manual GPT (`EFI`, `/`, `swap`), terminal (`+ free -h` y **2ª cuenta con `sudo adduser`**) | GPT avanzado (`+ /home`, **LVM o LUKS**, RAID 1 opt.), **IP fija**, `OpenSSH` y **laboratorio terminal ASIR** (`adduser`, `ufw`, `ss -tulpn`, `chmod`) |
| Módulo oficial (Normativa Andalucía) | **3029** · Montaje y Mant. de Comp. (*Orden 08/11/2016 BOJA*) | **0221** · MME (*Orden 07/07/2009 BOJA*) | **0371** · FHW (*Orden 19/07/2010 BOJA*) |
| Evaluación por Criterios (tiempo, errores y pistas) | 8 CE (`RA1–RA3`) · 15 min · −0,80 err / −0,45 pista | 8 CE (`RA1–RA4`) · 13 min · −1,10 err / −0,65 pista | 8 CE (`RA1, RA3, RA5`) · 11 min · −1,35 err / −0,85 pista |

---

## 🧩 Las 9 fases del simulador

1. **Fuente de Alimentación (PSU)**: colocación y orientación en el compartimento inferior + 4 tornillos traseros.
2. **Placa Base (en mesa antiestática)**: CPU con animación de zócalo/tapa/palanca, SSD M.2 NVMe, 2 módulos RAM DDR5 (azul anodizado), pasta térmica, disipador/ventilador y cable `CPU_FAN`.
3. **Montaje en Caja**: chapa trasera `I/O Shield`, placa ensamblada sobre separadores (*standoffs*) y 9 tornillos ATX.
4. **Almacenamiento**: SSD SATA 2.5" vertical en bandeja lateral + 4 tornillos.
5. **Tarjeta Gráfica (GPU)**: inserción en `PCIe x16` reforzada + tornillos al chasis.
6. **Cableado Interno**: ATX 24p, CPU EPS 8p, GPU PCIe 8p, SATA alimentación, SATA datos, `SYS_FAN`, USB 3.0, `HD_AUDIO` y `F_PANEL` (con paso intermedio de inspección y orientación del cabezal frente al conector).
7. **Cierre y Cables Externos**: panel lateral de cristal templado + tornillos → vista trasera → DisplayPort (en GPU), USB, Ethernet RJ-45, cable de corriente AC (todos con inspección y orientación de conector) → interruptor `0 → I` de la PSU → encendido POST.
8. **Configuración UEFI / BIOS**: pestañas `Main` (fecha y hora), `Boot` (secuencia de arranque y `CSM`), `Security` (`Secure Boot`, `TPM 2.0`, contraseña de administrador), `Advanced` (`VT-x / AMD-V` y `VT-d / IOMMU`) y guardado con `F10` (reinicia arrancando el instalador USB).
9. **Instalación y Verificación de SO-Linux 24.04 LTS**: asistente interactivo de 7 pasos — idioma/teclado/zona horaria, red cableada `enp3s0` (DHCP o IPv4 estática CIDR), aplicaciones y servicios (`OpenSSH`, utilidades de red, KVM), particionado GPT sobre `/dev/nvme0n1` y `/dev/sda` con `LVM` / `LUKS` / `RAID 1`, cuenta de usuario, instalación animada, arranque **GNU GRUB 2.12 UEFI** y **mini-terminal interactiva** progresiva (FPB: `lsblk`, `ip a`; SMR: `+ free -h` y 2ª cuenta `sudo adduser`; ASIR: `+ systemctl status ssh`, `sudo adduser`, `ufw enable/allow 22/tcp`, `ss -tulpn`, `chmod`, `ping`, `cat /etc/fstab`, `htop`).

### 🧊 Componentes con Visor 3D interactivo 360° (22 modelos)
* **PC ATX y Servidor Rack 2U (11 maquetas CSS 3D):** Placa Base ATX · Placa Base Servidor Dual-Socket SSI-EEB · Procesador (CPU) · Memoria RAM DDR5 · Disipador CPU · Tarjeta Gráfica (GPU) · SSD M.2 NVMe · Disco Duro / SSD SATA 2.5" · Fuente Modular ATX 3.1 (PSU) · Fuente Redundante Hot-Swap CRPS 800 W (2U) · Comparativa de Conectores de Potencia.
* **Smartphone Moderno (11 maquetas WebGL PBR 100 % offline con Three.js):** Chasis Unibody Aluminio · Pantalla OLED LTPO · Panel Trasero Vidrio + Bobina Qi2 · Batería Li-Ion en Bandeja (14× 3IP) · Cámara de Vapor de Cobre · Placa Lógica Apilada (SoC 3 nm) · Triple Cámara 48 MP + LiDAR · Módulo Biométrico 3D · Motor Háptico Lineal (LRA) · Puerto USB-C Modular + Altavoz · Kit de Precisión (`P2`, `Y000`, `3IP`, `#000`).

---

## 🚀 Cómo usar y publicar en GitHub para tus alumnos

### Opción 1: Publicar gratis en línea con GitHub Pages (recomendado para clase)
Solo con subir el código a un repositorio, GitHub muestra los archivos fuente, pero activando **GitHub Pages** (gratuito) el simulador queda publicado como web lista para usar desde cualquier navegador o enlazar en Moodle:

1. Crea un repositorio nuevo en GitHub (por ejemplo `hardware-simulator`), público.
2. Sube **el contenido de esta carpeta** de forma que `index.html` quede directamente en la **raíz** del repositorio (junto con `css/`, `js/` y `assets/`).
3. Entra en el repositorio → **Settings** (Configuración) → **Pages** (en el menú izquierdo).
4. En **Build and deployment → Source**, elige **Deploy from a branch**.
5. Selecciona la rama **`main`** y la carpeta **`/ (root)`**, y pulsa **Save**.
6. En 1–2 minutos tendrás tu enlace público listo en:
   ```text
   https://<tu-usuario>.github.io/<nombre-del-repositorio>/
   ```
   Ese enlace puedes compartirlo directamente con los alumnos o añadirlo como recurso **URL** en tu curso de Moodle.

### Opción 2: Uso en local (sin internet)
1. Descarga el repositorio como ZIP (`Code → Download ZIP`) y descomprímelo.
2. Haz doble clic en **`index.html`** para abrirlo en Chrome, Edge, Firefox o Safari. No requiere instalación ni servidor.

### Opción 3: Subir directamente a Moodle como Paquete SCORM 1.2 (Guía paso a paso)

Esta es la opción recomendada para aulas con Moodle, porque registra de forma automática tanto la **nota del Modo Examen (0–10)** en el libro de calificaciones como el **tiempo real de uso/estudio del alumnado** (`cmi.core.session_time` y `cmi.suspend_data`) para los tres niveles (**FPB**, **SMR** y **ASIR**).

#### 1. Crear el archivo `.zip` SCORM correctamente
> ⚠️ **Muy importante:** `imsmanifest.xml` e `index.html` deben quedar en la **raíz del archivo `.zip`**, NO dentro de una subcarpeta.

* **En Windows:** entra dentro de la carpeta `simulador-pc-moderno/`, selecciona todos los archivos y subcarpetas (`index.html`, `imsmanifest.xml`, `verificador.html`, `css/`, `js/`, `assets/`), haz clic derecho → **Comprimir en → Archivo ZIP** (por ejemplo `hardware-simulator-v2.0-scorm12.zip`).
* **En PowerShell (desde dentro de `simulador-pc-moderno/`):**
  ```powershell
  Compress-Archive -Path index.html,verificador.html,imsmanifest.xml,css,js,assets -DestinationPath ..\hardware-simulator-v2.0-scorm12.zip -Force
  ```
* **En Linux / macOS (desde dentro de `simulador-pc-moderno/`):**
  ```bash
  zip -r ../hardware-simulator-v2.0-scorm12.zip index.html verificador.html imsmanifest.xml css js assets
  ```

#### 2. Subir y configurar la actividad en Moodle
1. En tu curso de Moodle, activa **Modo de edición** → **Añadir una actividad o un recurso** → **Paquete SCORM**.
2. Pon un nombre descriptivo (ej. *Simulador de Montaje PC, UEFI y SO-Linux*).
3. En **Paquete**, arrastra y sube `hardware-simulator-v2.0-scorm12.zip`.
4. **Configuración recomendada en Moodle:**
   * **Apariencia → Mostrar paquete:** *Ventana nueva* (recomendado para aprovechar toda la pantalla 16:9 en portátiles y pizarras).
   * **Calificación → Método de calificación:** *Calificación más alta* · **Calificación máxima:** `10`.
   * **Gestión de intentos:** *Número de intentos ilimitado* (o los que estipules para examen) · **Calificación de intentos:** *Calificación más alta*.
   * **Finalización de actividad:** marcar si deseas exigir estado `Aprobado` (`passed`, nota ≥ 5,0).
5. Pulsa **Guardar cambios y mostrar**.

#### 3. Cómo consultar la nota y comprobar si estudian en Moodle
* **Libro de calificaciones:** muestra directamente la nota `0–10` obtenida al finalizar el **Modo Examen**.
* **Informes del paquete SCORM** (pestaña *Informes → Detalles de la pista / Interacciones* dentro de la actividad):
  * `cmi.core.session_time`: tiempo real activo acumulado por el alumno en el simulador (solo cuenta cuando la pestaña está visible).
  * `cmi.core.lesson_status`: `incomplete` (solo práctica), `passed` (examen ≥ 5) o `failed` (examen < 5).
  * `cmi.comments`: resumen enviado al terminar el examen (nivel, nota, tiempo de examen, **tiempo total de estudio acumulado** y código verificable `HWSIM-...`).
  * `cmi.suspend_data`: desglose en segundos por modo (`learn`, `explore`, `troubleshoot`, `psucalc`, `exam`).
* **Uso dual (PDF + SCORM):** además del envío automático a Moodle, el alumno puede seguir descargando el **PDF oficial** y el **CSV** (que ahora incluyen el tiempo de estudio acumulado) para verificación offline con `verificador.html`.

*(Si en lugar de SCORM solo quieres enlazar la web sin seguimiento en Moodle, también puedes subir el `.zip` como recurso **Archivo** descomprimido y marcar `index.html` como archivo principal, o enlazar tu URL de GitHub Pages).*

---

## 📋 Historial de versiones (Changelog)

### `v2.1` — Integración del equipo Smartphone Moderno (Práctica, Explorar 26 fichas y 22 modelos 3D) *(actual)*
* **Tercer equipo seleccionable — Smartphone Moderno (`js/phone-data.js`, `js/phone-stage.js`, `js/phone-calibration.js`, `css/phone.css`):** taller interactivo en **8 fases (31 pasos)** exclusivamente para práctica y exploración (**no entra en el Modo Examen**), con secuencia real **Desmontaje pieza a pieza (Fases 1–4) → Montaje completo (Fases 5–7) → Test Visual interactivo (Fase 8)**: apagado directo en pantalla (`<25 %`), 2× Pentalobe P2, **Cama Caliente digital 80 °C**, **Ventosa 3D + púas** con bisagra revelando el interior, extracción directa moviendo cada componente a la Bandeja ESD lateral (OLED, cámaras, biometría, placa lógica, bloque inferior, cámara de vapor y batería 14× Torx Plus 3IP + pulso 12 V), retirada de tapa trasera descubriendo la **bobina magnética Qi2**, reensamblaje completo con sellado IP68 y **Suite de Test Visual** con pantalla en directo (OLED 120 Hz, Qi2/BMS, malla IR 3D, triple cámara OIS + LiDAR y termografía + háptica LRA).
* **Visor 3D híbrido (22 modelos):** mantiene las 11 maquetas CSS 3D de PC/Servidor y suma las **11 maquetas WebGL PBR** del Smartphone Moderno (`js/vendor/three.min.js` + `js/phone-viewer3d.js`) bajo un único modal `#viewer3d-modal`.
* **Modo Explorar ampliado a 26 fichas con filtro por plataforma** (`Todas`, `PC`, `Servidor 2U`, `Smartphone`).
* **Centro de Estudio ampliado (`js/study-hub.js`, disponible en PC y Servidor; oculto en modo teléfono):** glosario de **48 términos** (+12 de Smartphone con acceso al Visor 3D PBR) y banco de **60 preguntas tipo test** (+10 de Smartphone).

### `v2.0` — Taller Integral, Centro de Estudio y SCORM 1.2 Moodle
* **Modo independiente `AVERÍAS` (`js/troubleshoot.js`):** 7 casos guiados de diagnóstico y reparación (sin corriente, RAM mal asentada, `CPU_PWR`, vídeo en placa vs GPU, sobrecalentamiento a 98 °C, arranque UEFI/SATA y red/UFW en ASIR) con pitidos POST sintéticos (`Web Audio API`) y los 4 LEDs EZ-Debug (`CPU`, `DRAM`, `VGA`, `BOOT`).
* **Modo independiente `CALC. PSU/SAI` (`js/psu-calc.js`):** configurador de componentes con desglose `+12 V` vs `+5 V/+3,3 V`, recomendación ATX 3.1, eficiencia **80 Plus**, coste eléctrico anual y dimensionado de **SAI / UPS** (`VA = W / cos φ`, autonomía y PFC Activo).
* **Monitor de Sensores y Benchmarks (`js/benchmarks.js`, solo Modo Aprender):** comparativas SVG interactivas de RAM Dual vs Single Channel, NVMe vs SATA vs HDD y curvas térmicas Aire vs Líquida AIO 240 mm con flujo obstruido.
* **Centro de Estudio (`js/study-hub.js`, solo Modo Aprender):** glosario técnico buscable (36 términos con acceso al Visor 3D de PC y Servidor 2U), **banco de 50 preguntas tipo test** (FPB/SMR/ASIR) y panel de **Progreso Global y Tiempo de Estudio**.
* **Laboratorio terminal SO-Linux ampliado (`js/os-installer.js`):** en **SMR** añade creación y comprobación de segunda cuenta de usuario (`sudo adduser`, `id`, `groups`); en **ASIR** añade cortafuegos `ufw` (`enable`, `allow 22/tcp`, `status`), puertos (`ss -tulpn`), permisos (`chmod`), `ls -l`, `cat /etc/fstab`, `ip r`, `ping` y `htop`.
* **Integración SCORM 1.2 + Tiempo de uso (`js/scorm.js`, `imsmanifest.xml`):** seguimiento continuo del tiempo real de estudio por modo y envío automático de calificación (0–10) y dedicación a Moodle (también incluido en PDF/CSV).
* **Motor Multi-Equipo — PC Sobremesa ATX (9 fases) y Servidor Rack 2U (7 fases):** selector de plataforma en el lanzador inicial, barra superior y Modo Examen. El **Servidor Rack 2U** incluye placa Dual-Socket SSI-EEB, memoria DDR5 ECC RDIMM equilibrada (NUMA), disipadores pasivos 2U, muro de 4 ventiladores Hot-Swap N+1, deflector *Air Shroud*, Risers PCIe (Controladora RAID/HBA y Dual 10GbE SFP+), cableado Mini-SAS HD/PDB, 4 discos Hot-Swap frontales, fuentes redundantes 1+1 CRPS (PDU A + PDU B), puerto dedicado **BMC / IPMI**, flujo térmico en túnel, configuración **UEFI + RAID Hardware + IP BMC** e instalación de **SO-Linux Server 24.04 LTS** con calificación BOJA y PDF/CSV.
* **Pantalla de inicio simplificada en 2 pasos (`#difficulty-modal`):** selector compacto de equipo y nivel (`FP Básica / SMR / ASIR`) con desplegable técnico opcional y lanzador protagonista de actividades (*Montar y Aprender*, *Modo Examen*, *Explorar piezas*, *Taller de Averías*, *Compatibilidad* y *Calc. PSU / SAI*).
* **Accesibilidad avanzada:** botón **`👁 Daltonismo`** en barra superior (paleta Okabe-Ito azul/naranja, tramas geométricas y símbolos en toda la interfaz: hotspots, acordeón, alfombrilla, toasts, ruleta/cables, flujo térmico, quizzes, voltajes, particiones y gráficas), foco de teclado `:focus-visible` y mejoras responsive en pantallas de portátil/pizarra.
* **Mejora visual de assets y Visor 3D (`assets/`, `js/viewer3d.js`):** los 3 escenarios 16:9 realzados en nitidez y contraste (sin alterar geometría), limpieza de canal alfa en `io_shield.png` y `cable_atx24.png`, optimización de `motherboard.png` (de 628 KB a 86 KB), **8 nuevos renders PNG fotorrealistas** para los cables internos, render PNG del **SAI / UPS** (`ups_sai.png`) y **rediseño escultórico de los 9 modelos 3D** (sin bordes tipo caja, con aletas físicas de aluminio, heatpipes y cables cilíndricos, iluminación de estudio y división real `4+4` / `6+2`).

### `v1.3` — Sprints de Aula, Verificación Docente y Compatibilidad
* **Modo Pizarra Digital (`📺 Pizarra`)**, autoguardado/reanudación automática en Modo Aprender (`localStorage`) y **ficha imprimible A4** de conectores y voltajes.
* **Aleatoriedad en Modo Examen** (ángulos iniciales, orden de arranque UEFI y subred IPv4 en ASIR), exportación **CSV / Copiar CE** y verificador docente offline **`verificador.html`**.
* **Visor 3D ampliado a 9 modelos** (añadidas Fuente Modular ATX 3.1 y comparativa de conectores de potencia), **animación de flujo de aire térmico (`🌬 Flujo aire`)** y **Reto de Compatibilidad Hardware** (`js/compatibility.js`, 6 presupuestos reales).

### `v1.2` — Fase 9: Instalación, GRUB y Terminal de SO-Linux 24.04 LTS
* Añadida la **Fase 9 completa** (`js/os-installer.js`) con asistente de 7 pasos, particionado GPT real (`/dev/nvme0n1`, `/dev/sda`), soporte **`LVM` / `LUKS` / `RAID 1`**, pantalla **GNU GRUB 2.12 UEFI**, mini-terminal de verificación y 8º Criterio de Evaluación BOJA por nivel.

### `v1.1` — Orientación de Cables y Guía Eléctrica de Conectores
* Añadido paso intermedio de **inspección y orientación cara a cara del cabezal frente al conector** (`js/cable-connectors.js`, 14 conectores SVG detallados), **guía de conectores, voltajes y señales de información** (`⚡ Conectores y voltajes`) y refinamiento visual de GPU, RAM, chapa I/O y cables.

### `v1.0` — Lanzamiento Inicial
* Simulador estático offline de montaje PC moderno ATX en 8 fases (Hardware + UEFI/BIOS), niveles **FP Básica / SMR / ASIR**, evaluación por Criterios BOJA con generación PDF 1.4 offline, Modo Explorar (12 fichas) y Visor 3D 360°.

---

## 📁 Estructura del proyecto

```text
.
├── index.html              # Interfaz principal, 5 modos y modales (conectores, compatibilidad, benchmarks, estudio/test, F_PANEL, 3D, POST)
├── imsmanifest.xml         # Manifiesto SCORM 1.2 listo para empaquetar en ZIP y subir a Moodle
├── verificador.html        # Verificador docente offline de autenticidad de códigos HWSIM (Token/CSV/PDF)
├── README.md               # Guía funcional, despliegue y resumen del proyecto
├── documentación.md        # Documentación técnica completa (arquitectura, módulos y guías de modificación)
├── css/
│   ├── styles.css          # Estilos responsive (5 modos, Pizarra, Daltonismo WCAG, UEFI, SO-Linux, Benchmarks, Estudio y 3D)
│   └── phone.css           # Estilos específicos del Smartphone Moderno (animaciones ESD, mapa térmico, calibración, FPC y canvas WebGL)
├── js/
│   ├── scorm.js                # Wrapper SCORM 1.2 para Moodle + registro de tiempo de estudio por modo
│   ├── config.js               # Configuración de equipos (PC ATX, Rack 2U, Smartphone Moderno), niveles y vistas
│   ├── curriculum-andalucia.js # RA y Criterios de Evaluación BOJA (3029, 0221 MME, 0371 FHW)
│   ├── audio.js                # Efectos sonoros sintéticos y códigos de pitidos POST (Web Audio API)
│   ├── phases.js               # Definición de fases de PC ATX (9) y Servidor Rack 2U (7), dependencias y coordenadas
│   ├── cable-connectors.js     # Renderizados SVG detallados, orientación cara a cara y guía de voltajes/señales de los 14 conectores
│   ├── learn-details.js        # Fichas ampliadas y ejemplos comerciales modernos
│   ├── phone-data.js           # Catálogo completo del Smartphone Moderno (8 fases/32 pasos, 4 puntas, 6 FPC, 32 fichas Aprender y 12 Explorar)
│   ├── vendor/three.min.js     # Motor Three.js 100 % offline para maquetas WebGL PBR del Smartphone
│   ├── phone-viewer3d.js       # 11 maquetas WebGL PBR interactivas del Smartphone Moderno
│   ├── viewer3d.js             # Motor 3D CSS 360° (11 modelos PC/Servidor) + fachada unificada con PhoneViewer3D (22 modelos)
│   ├── uefi.js                 # Simulador interactivo de UEFI / BIOS (Fase 8 PC / Fase 6 Servidor)
│   ├── os-installer.js         # Asistente de instalación, GRUB y laboratorio terminal SO-Linux 24.04 LTS
│   ├── phone-calibration.js    # Asistente interactivo de Calibración Post-Reparación (Fase 8 Smartphone)
│   ├── compatibility.js        # Reto de Compatibilidad Hardware (6 casos de presupuestos)
│   ├── explore.js              # Modo Explorar (26 fichas PC + Servidor 2U + Smartphone con filtro por plataforma, hotspots y quizzes)
│   ├── troubleshoot.js         # Modo Averías (7 casos con pitidos POST, LEDs EZ-Debug e inspección)
│   ├── psu-calc.js             # Modo Calculadora PSU, eficiencia 80 Plus y dimensionado SAI/UPS
│   ├── benchmarks.js           # Monitor de sensores, temperaturas y benchmarks (solo Modo Aprender PC/Servidor)
│   ├── study-hub.js            # Glosario buscable (48 términos), banco de 60 preguntas test (incl. Smartphone) y Progreso Global
│   ├── pdf-report.js           # Generador PDF 1.4 vectorial, CSV y verificación HWSIM offline
│   ├── phone-stage.js          # Motor visual 16:9 del Smartphone Moderno y mapa térmico de cámara de vapor
│   ├── stage.js                # Motor visual del escenario, capas de modos, flujo térmico y cables SVG
│   └── app.js                  # Controlador principal, 3 equipos, 5 modos, exclusión examen móvil, accesibilidad y estado
└── assets/
    ├── logo-retro-pc.svg   # Logotipo retro vectorial (también usado como favicon)
    ├── stages/             # 9 escenarios base calibrados 16:9 (3 PC ATX + 3 Servidor Rack 2U + 3 Smartphone Moderno)
    └── parts/              # 53 renders PNG transparentes optimizados (26 PC ATX + 13 Servidor Rack 2U + 14 en parts/phone/)
```

---

## 📄 Licencia y uso educativo

Proyecto creado para uso libre en docencia de ciclos formativos y educación tecnológica. Puedes adaptarlo, modificar los ejemplos comerciales en `js/learn-details.js`, ajustar las reglas de nivel en `js/config.js` o personalizar los criterios de evaluación en `js/curriculum-andalucia.js` según las necesidades de tu aula. Para modificar o extender el código, consulta la guía técnica completa en [`documentación.md`](documentación.md).
