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
* **3 modos de trabajo completos**:
  * 🟦 **APRENDER**: montaje guiado en **9 fases** con autoguardado automático en `localStorage`, **Modo Pizarra Digital (`📺 Pizarra`)**, fichas didácticas ampliadas, ejemplos comerciales actuales, botón de pistas, instrucciones paso a paso, **vista ampliada de inspección y orientación de cabezales/conectores al colocar cables**, **guía interactiva e imprimible de conectores, voltajes (ATX/AC/DC) y señales de información** (`⚡ Conectores y voltajes`), **animación didáctica de flujo de aire térmico (`🌬 Flujo aire`)**, **Reto de Compatibilidad Hardware** (6 presupuestos reales), asistente completo de **instalación y verificación en terminal de SO-Linux 24.04 LTS**, animaciones de colocación (CPU + tapa/palanca de socket, tornillos con destornillador, cables origen → destino) y **visor 3D interactivo 360°** para los **9 componentes clave**.
  * 🟨 **EXAMEN (Criterios de Evaluación Andalucía + PDF/CSV Moodle + Verificador Docente)**: evaluación cronometrada con variaciones aleatorias por intento (ángulos, orden inicial Boot UEFI y subred IPv4 en ASIR), sin instrucciones ni salto de fase y con navegación secuencial estricta. Califica **cada Criterio de Evaluación oficial de la normativa andaluza (BOJA)**, permitiendo descargar el **informe PDF oficial**, exportar **CSV / copiar resumen CE** para Séneca/Moodle y comprobar la autenticidad del código `HWSIM-...` offline mediante **`verificador.html`**.
  * 🟧 **EXPLORAR**: banco interactivo con **12 fichas técnicas**, puntos clicables (*hotspots*) sobre los renders, guía visual para interpretar etiquetas de memoria RAM (tipo, frecuencia/PC5, latencias `CL`, voltaje JEDEC vs XMP/EXPO, ECC), preguntas rápidas de autoevaluación y acceso al **visor 3D 360°**.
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
| Instalación **SO-Linux** (Fase 9) | Guiado NVMe, DHCP, escritorio, terminal (`lsblk`, `ip a`) | Manual GPT (`EFI`, `/`, `swap`), terminal (`+ free -h`) | GPT avanzado (`+ /home`, **LVM o LUKS**, RAID 1 opt.), **IP fija**, `OpenSSH` y terminal (`+ ssh`, `lscpu`) |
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
9. **Instalación y Verificación de SO-Linux 24.04 LTS**: asistente interactivo de 7 pasos — idioma/teclado/zona horaria, red cableada `enp3s0` (DHCP o IPv4 estática CIDR), aplicaciones y servicios (`OpenSSH`, utilidades de red, KVM), particionado GPT sobre `/dev/nvme0n1` y `/dev/sda` con `LVM` / `LUKS` / `RAID 1`, cuenta de usuario, instalación animada, arranque **GNU GRUB 2.12 UEFI** y **mini-terminal interactiva** (`lsblk`, `ip a`, `free -h`, `systemctl status ssh`, `lscpu`).

### 🧊 Componentes con Visor 3D interactivo 360° (9 modelos)
Placa Base ATX · Procesador (CPU) · Memoria RAM DDR5 · Disipador CPU · Tarjeta Gráfica (GPU) · SSD M.2 NVMe · Disco Duro / SSD SATA 2.5" · **Fuente Modular ATX 3.1 (PSU)** · **Comparativa de Conectores de Potencia (ATX 24p / EPS 4+4 / PCIe 6+2 / 12V-2x6)**.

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

### Opción 3: Subir directamente a Moodle (sin depender de GitHub)
1. Comprime todo el contenido de esta carpeta en un archivo `.zip` (con `index.html` en la raíz del ZIP).
2. En Moodle, añade un recurso **Archivo**, sube el `.zip`, descomprímelo dentro del selector de archivos y marca `index.html` como **Archivo principal**.

---

## 📁 Estructura del proyecto

```text
.
├── index.html              # Interfaz principal y modales (inicio, examen, conectores y voltajes, compatibilidad, F_PANEL, 3D, POST)
├── verificador.html        # Verificador docente offline de autenticidad de códigos HWSIM (Token/CSV/PDF)
├── README.md               # Guía funcional, despliegue y resumen del proyecto
├── documentación.md        # Documentación técnica completa (arquitectura, módulos y guías de modificación)
├── css/
│   └── styles.css          # Estilos responsive (Aprender, Examen, Explorar, UEFI y Visor 3D)
├── js/
│   ├── config.js               # Configuración de niveles (FP Básica, SMR, ASIR)
│   ├── curriculum-andalucia.js # RA y Criterios de Evaluación BOJA (3029, 0221 MME, 0371 FHW)
│   ├── phases.js               # Definición de las 8 fases, pasos, dependencias y coordenadas
│   ├── cable-connectors.js     # Renderizados SVG detallados, orientación cara a cara y guía de voltajes/señales de los 14 conectores
│   ├── learn-details.js    # Fichas ampliadas y ejemplos comerciales modernos
│   ├── viewer3d.js         # Motor 3D multi-pieza 360° (9 componentes y conectores)
│   ├── uefi.js             # Simulador interactivo de UEFI / BIOS (Fase 8)
│   ├── os-installer.js     # Asistente de instalación, GRUB y terminal de SO-Linux 24.04 LTS (Fase 9)
│   ├── compatibility.js    # Reto de Compatibilidad Hardware (6 casos de presupuestos)
│   ├── explore.js          # Modo Explorar (12 fichas, hotspots, etiquetas RAM y quizzes)
│   ├── pdf-report.js       # Generador PDF 1.4 vectorial offline para entregas en Moodle
│   ├── stage.js            # Motor visual del escenario, animaciones y trazado de cables SVG
│   ├── audio.js            # Efectos de sonido sintéticos (Web Audio API)
│   └── app.js              # Controlador principal, modos, cronómetro y estado
└── assets/
    ├── logo-retro-pc.svg   # Logotipo retro vectorial (también usado como favicon)
    ├── stages/             # 3 escenarios base calibrados (torre, placa cenital, trasera)
    └── parts/              # Renders PNG transparentes de los componentes y conectores
```

---

## 📄 Licencia y uso educativo

Proyecto creado para uso libre en docencia de ciclos formativos y educación tecnológica. Puedes adaptarlo, modificar los ejemplos comerciales en `js/learn-details.js`, ajustar las reglas de nivel en `js/config.js` o personalizar los criterios de evaluación en `js/curriculum-andalucia.js` según las necesidades de tu aula. Para modificar o extender el código, consulta la guía técnica completa en [`documentación.md`](documentación.md).
