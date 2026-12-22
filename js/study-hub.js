/**
 * ============================================================================
 * js/study-hub.js — Glosario Buscable + Banco 50 Preguntas Test + Progreso Global
 * ============================================================================
 * Centro de estudio integrado ÚNICAMENTE en Modo Aprender (`#study-modal`),
 * compuesto por 3 pestañas:
 *  1. Glosario Técnico Buscable (32 términos de Hardware, Energía/Cables,
 *     UEFI y SO-Linux/Redes) con filtro instantáneo y enlace al Visor 3D.
 *  2. Banco de 50 Preguntas Tipo Test (FPB, SMR y ASIR) con modos rápido (10),
 *     por nivel o banco completo de 50 preguntas, explicaciones técnicas y
 *     seguimiento de preguntas dominadas en `localStorage`.
 *  3. Panel de Progreso Global y Tiempo de Estudio acumulado (`PCSim.SCORM`),
 *     unificando Aprender, Explorar, Compatibilidad, Averías y Test teórico.
 *
 * API pública (`window.PCSim.StudyHub`):
 *  - `GLOSSARY`, `QUESTIONS`, `open(state, tab)`, `close()`, `getQuizProgress()`.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});
  const QUIZ_STORAGE_KEY = 'hwsim_study_quiz_v1';

  const GLOSSARY = [
    { term: 'LGA (Land Grid Array)', cat: 'Hardware', model3d: 'cpu', def: 'Tipo de zócalo donde los pines flexibles están en la placa base y el procesador tiene contactos planos dorados en su cara inferior.' },
    { term: 'VRM (Voltage Regulator Module)', cat: 'Hardware', model3d: 'mobo', def: 'Circuito de fases junto al socket que convierte los +12 V del conector EPS en ~1,1–1,35 V limpios de alta corriente para la CPU.' },
    { term: 'Dual Channel (A2 / B2)', cat: 'Hardware', model3d: 'ram', def: 'Modo de doble canal que duplica el bus efectivo de memoria (128 bits) instalando los módulos por parejas en las ranuras A2 y B2.' },
    { term: 'PMIC (DDR5)', cat: 'Hardware', model3d: 'ram', def: 'Circuito integrado de gestión energética ubicado directamente en cada módulo DDR5 (a diferencia de DDR4 donde regulaba la placa).' },
    { term: 'XMP / EXPO', cat: 'UEFI', model3d: 'ram', def: 'Perfiles preconfigurados en UEFI (Intel XMP / AMD EXPO) para que la memoria DDR5 alcance su frecuencia anunciada (ej. 6000 MT/s).' },
    { term: 'NVMe (M.2 PCIe)', cat: 'Hardware', model3d: 'm2', def: 'Protocolo de almacenamiento de alta velocidad sobre bus PCI Express en formato M.2, hasta 12 veces más rápido que SATA III.' },
    { term: 'SATA III (6 Gb/s)', cat: 'Hardware', model3d: 'ssd', def: 'Interfaz serie para SSD 2.5" y HDD 3.5" con límite real cercano a 550 MB/s; requiere cable de datos (7p) y cable de alimentación (15p).' },
    { term: 'PCIe x16', cat: 'Hardware', model3d: 'gpu', def: 'Ranura de expansión de alta velocidad con 16 líneas dedicadas destinada principalmente a la tarjeta gráfica dedicada.' },
    { term: 'Heatpipe / TDP', cat: 'Hardware', model3d: 'cooler', def: 'Tubo de cobre con fluido en cambio de fase que transfiere el calor de la CPU a las aletas; el TDP indica la potencia térmica a disipar.' },
    { term: 'Pasta térmica', cat: 'Hardware', model3d: 'cooler', def: 'Compuesto termoconductor que rellena las micro-imperfecciones entre el IHS del procesador y la base del disipador.' },
    { term: 'ESD (Descarga Electrostática)', cat: 'Hardware', model3d: null, def: 'Descarga de electricidad estática capaz de dañar circuitos CMOS sensibles; se previene con pulsera/alfombrilla antiestática y tocando metal.' },
    { term: 'ATX 24 pines', cat: 'Energía', model3d: 'connectors', def: 'Conector principal de la placa base; suministra +12 V, +5 V, +3,3 V, +5VSB (espera), PS_ON# (encendido) y PWR_OK.' },
    { term: 'EPS 8 pines (CPU_PWR)', cat: 'Energía', model3d: 'connectors', def: 'Conector 4+4 pines de +12 V dedicado exclusivamente a los VRM del procesador. Nunca debe confundirse con el PCIe 6+2 de la GPU.' },
    { term: 'PCIe 6+2 / 12V-2x6', cat: 'Energía', model3d: 'psu', def: 'Conectores de alimentación auxiliar +12 V para tarjetas gráficas dedicadas (hasta 150 W por 8-pin o hasta 600 W en 12V-2x6 ATX 3.1).' },
    { term: '80 Plus (Bronze/Gold/Platinum)', cat: 'Energía', model3d: 'psu', def: 'Certificación de eficiencia energética de fuentes ATX: mayor porcentaje implica menos consumo en enchufe y menos calor residual.' },
    { term: 'PFC Activo', cat: 'Energía', model3d: 'psu', def: 'Corrección activa del factor de potencia en fuentes modernas; recomienda usar SAIs de onda senoidal pura para evitar cortes al conmutar.' },
    { term: 'SAI / UPS (VA vs W)', cat: 'Energía', model3d: null, def: 'Sistema de Alimentación Ininterrumpida que protege frente a cortes y picos; los voltamperios necesarios se calculan como VA = W / cos φ.' },
    { term: 'PWM (4 pines CPU_FAN)', cat: 'Energía', model3d: 'connectors', def: 'Control de velocidad por modulación de ancho de pulso (pin 4): permite regular las RPM del ventilador según la temperatura de la CPU.' },
    { term: 'JFP1 / F_PANEL', cat: 'Energía', model3d: 'connectors', def: 'Cabezal de 9 pines en placa donde se conectan botón de encendido (PWR_SW), reset (RST_SW) y LEDs frontales (con polaridad +/−).' },
    { term: 'POST (Power-On Self-Test)', cat: 'UEFI', model3d: 'mobo', def: 'Autocomprobación inicial del firmware al encender; notifica fallos de CPU, DRAM, VGA o BOOT mediante LEDs EZ-Debug o códigos de pitidos.' },
    { term: 'UEFI / BIOS', cat: 'UEFI', model3d: 'mobo', def: 'Firmware moderno almacenado en flash que inicializa el hardware, gestiona discos GPT > 2 TB, Secure Boot y entrega el arranque al SO.' },
    { term: 'Secure Boot', cat: 'UEFI', model3d: null, def: 'Mecanismo UEFI que verifica firmas criptográficas del gestor de arranque (GRUB) y kernel para impedir rootkits de inicio.' },
    { term: 'CSM (Compatibility Support Module)', cat: 'UEFI', model3d: null, def: 'Capa de emulación BIOS Legacy/MBR dentro de UEFI; en despliegues seguros (ASIR) se desactiva para operar en modo UEFI puro.' },
    { term: 'TPM 2.0', cat: 'UEFI', model3d: null, def: 'Módulo de plataforma segura (hardware o fTPM en CPU) que almacena claves criptográficas para cifrado de disco y seguridad del SO.' },
    { term: 'VT-x / AMD-V e IOMMU (VT-d)', cat: 'UEFI', model3d: 'cpu', def: 'Extensiones de virtualización hardware para hipervisores (KVM/VirtualBox); VT-d/IOMMU permite asignar dispositivos PCIe directos a VMs.' },
    { term: 'GPT (GUID Partition Table)', cat: 'Linux', model3d: null, def: 'Estándar moderno de particionado obligatorio en UEFI puro: soporta discos > 2 TB, hasta 128 particiones y copia de seguridad de tabla.' },
    { term: 'ESP (/boot/efi FAT32)', cat: 'Linux', model3d: null, def: 'Partición del sistema EFI formateada en FAT32 (300–512 MB) donde residen los cargadores UEFI como GRUB.' },
    { term: 'GRUB 2 (UEFI)', cat: 'Linux', model3d: null, def: 'Gestor de arranque de SO-Linux que permite elegir kernel, sistema operativo o modo recuperación al iniciar el equipo.' },
    { term: 'LVM (Logical Volume Manager)', cat: 'Linux', model3d: null, def: 'Capa de abstracción de almacenamiento en Linux (PV → VG → LV) que permite redimensionar volúmenes y crear instantáneas en caliente.' },
    { term: 'LUKS (Cifrado de volumen)', cat: 'Linux', model3d: null, def: 'Estándar de cifrado de disco completo o de particiones (`/home`) en Linux para proteger datos ante robo físico del SSD.' },
    { term: 'OpenSSH (TCP 22)', cat: 'Linux', model3d: null, def: 'Servicio de consola remota cifrada empleado para administrar servidores SO-Linux de forma segura desde la red.' },
    { term: 'UFW (Uncomplicated Firewall)', cat: 'Linux', model3d: null, def: 'Interfaz simplificada sobre netfilter/nftables en Linux para definir reglas de entrada/salida (ej. `sudo ufw allow 22/tcp`).' },
    { term: 'SSI-EEB / Dual-Socket', cat: 'Hardware', model3d: 'server_mobo', def: 'Factor de forma de placa base de servidor (305 × 330 mm) con dos zócalos de CPU, 16 bancos DDR5 ECC y gestión BMC integrada.' },
    { term: 'DDR5 ECC RDIMM / NUMA', cat: 'Hardware', model3d: 'server_mobo', def: 'Memoria registrada con corrección de errores de bit (ECC) repartida simétricamente entre los nodos NUMA de cada CPU en servidores.' },
    { term: 'BMC / IPMI (iDRAC / iLO)', cat: 'UEFI', model3d: 'server_mobo', def: 'Controlador de gestión fuera de banda con puerto Ethernet dedicado que ofrece consola KVM, sensores y control eléctrico remoto.' },
    { term: 'CRPS / PSU Redundante 1+1', cat: 'Energía', model3d: 'server_psu', def: 'Módulo de alimentación Hot-Swap 80 Plus Platinum de servidor 2U que trabaja en pareja (PDU A + PDU B) sin corte ante fallos.' },
    { term: 'FPC (Flexible Printed Circuit)', cat: 'Smartphone', model3d: 'phone_logic_board', def: 'Cinta flexible con pistas de cobre y cabezal multipin de alta densidad que conecta pantalla, cámaras, batería y sensores a la placa lógica móvil.' },
    { term: 'OLED LTPO (1–120 Hz)', cat: 'Smartphone', model3d: 'phone_display', def: 'Panel orgánico autoemisivo con transistores de baja temperatura que ajusta dinámicamente la frecuencia de refresco entre 1 y 120 Hz para ahorrar batería.' },
    { term: 'Cámara de Vapor de Cobre', cat: 'Smartphone', model3d: 'phone_vapor', def: 'Disipador plano sellado al vacío con micro-malla capilar que transfiere el calor del SoC móvil hacia el chasis de aluminio por evaporación y condensación.' },
    { term: 'Bandeja de Batería (14× 3IP)', cat: 'Smartphone', model3d: 'phone_battery', def: 'Bastidor estructural metálico que protege la celda Li-Ion frente a perforaciones y la fija al chasis con 14 micro-tornillos Torx Plus 3IP.' },
    { term: 'Adhesivo Electro-despegable 12 V', cat: 'Smartphone', model3d: 'phone_battery', def: 'Adhesivo técnico bajo la batería que debilita su unión química al aplicar un pulso controlado de 12 V CC, permitiendo extraerla sin apalancar.' },
    { term: 'Carga Inalámbrica Qi2 (25 W)', cat: 'Smartphone', model3d: 'phone_rear_glass', def: 'Estándar de carga inductiva con anillo magnético de alineación alojado bajo una ventana trasera de vidrio templado junto a la antena NFC.' },
    { term: 'Placa Lógica Apilada (SoC 3 nm)', cat: 'Smartphone', model3d: 'phone_logic_board', def: 'Diseño sándwich de doble PCB unida por marco interposer que agrupa SoC 3 nm, memoria LPDDR5X, NAND NVMe y módem 5G en mínima superficie.' },
    { term: 'MIPI-CSI / MIPI-DSI', cat: 'Smartphone', model3d: 'phone_camera', def: 'Buses serie diferenciales de alta velocidad usados en smartphones para enlazar sensores de cámara (CSI) y paneles OLED (DSI) con el SoC.' },
    { term: 'Actuador Háptico Lineal (LRA)', cat: 'Smartphone', model3d: 'phone_haptic', def: 'Motor vibratorio que desplaza linealmente una masa de tungsteno mediante electroimanes, generando respuesta táctil nítida en menos de 10 ms.' },
    { term: 'Módulo Biométrico 3D (IR)', cat: 'Smartphone', model3d: 'phone_biometric', def: 'Conjunto frontal de cámara infrarroja y proyector de 30.000 puntos invisibles que crea un mapa de profundidad 3D procesado en enclave seguro.' },
    { term: 'Estanqueidad IP68', cat: 'Smartphone', model3d: 'phone_chassis', def: 'Grado de protección frente a polvo y sumergimiento en agua; exige limpiar residuos y sustituir la junta adhesiva perimetral tras cada apertura.' },
    { term: 'Puntas P2 / Y000 / 3IP / #000', cat: 'Smartphone', model3d: 'phone_tools', def: 'Cuatro puntas de precisión esenciales en taller móvil: Pentalobe P2 (externos), Tri-Point Y000 (blindajes FPC), Torx Plus 3IP (batería) y Phillips #000.' }
  ];

  // 60 preguntas técnicas originales (16 FPB, 18 SMR, 16 ASIR y 10 Smartphone Moderno)
  const QUESTIONS = [
    // --- BLOQUE FPB (16 preguntas: Q01..Q16) ---
    { id: 'q01', level: 'fpb', topic: 'Seguridad', q: '¿Qué precaución básica evita dañar componentes electrónicos con electricidad estática (ESD)?', opts: ['Trabajar sobre una alfombra de lana', 'Usar pulsera/alfombrilla antiestática y tocar metal de la torre', 'Encender la fuente antes de colocar la RAM', 'Sujetar la CPU por sus contactos dorados'], ans: 1, exp: 'La descarga electrostática (ESD) puede dañar circuitos integrados; la alfombrilla y tocar chasis metálico descargan la estática.' },
    { id: 'q02', level: 'fpb', topic: 'Energía', q: 'Si un PC recién montado no hace absolutamente nada al pulsar el botón frontal (ni ventiladores ni LEDs), ¿qué debes revisar primero?', opts: ['La resolución del monitor', 'El interruptor trasero 0/I de la PSU y el cable de corriente', 'La contraseña de SO-Linux', 'El orden de arranque en GRUB'], ans: 1, exp: 'Siempre se verifica primero la alimentación externa: enchufe, cable IEC C13 e interruptor trasero de la fuente en posición I.' },
    { id: 'q03', level: 'fpb', topic: 'CPU', q: '¿Cómo se identifica la orientación correcta de un procesador al colocarlo en el socket de la placa base?', opts: ['Por el color de la caja de cartón', 'Alineando el triángulo dorado de la esquina con la marca del socket', 'Colocándolo en cualquier dirección', 'Forzando la palanca hasta que encaje'], ans: 1, exp: 'Todos los procesadores modernos incluyen un triángulo dorado en la esquina pin-1 que debe coincidir con la marca del socket.' },
    { id: 'q04', level: 'fpb', topic: 'Refrigeración', q: '¿Para qué sirve la pasta térmica aplicada entre el procesador y el disipador?', opts: ['Para pegar la CPU permanentemente', 'Para mejorar la transferencia de calor rellenando microhuecos', 'Para aislar la electricidad del ventilador', 'Para limpiar el polvo de la torre'], ans: 1, exp: 'El aire es mal conductor térmico; la pasta térmica elimina bolsas microscópicas de aire entre CPU y disipador.' },
    { id: 'q05', level: 'fpb', topic: 'RAM', q: '¿Qué impide insertar un módulo de memoria DDR5 al revés en su ranura?', opts: ['El color de las etiquetas', 'Una muesca física asimétrica en el peine de contactos', 'Un tornillo M.2', 'El cable SATA'], ans: 1, exp: 'La muesca descentrada (key notch) solo permite encajar el módulo en la orientación correcta y evita confundir generaciones DDR.' },
    { id: 'q06', level: 'fpb', topic: 'Chasis', q: '¿Cuál es la función de la chapa trasera I/O (I/O Shield) en la caja?', opts: ['Sujetar el ventilador de la GPU', 'Proteger y etiquetar los puertos traseros de la placa evitando polvo y EMI', 'Alimentar la placa con +12 V', 'Sujetar el disco SSD M.2'], ans: 1, exp: 'La chapa I/O cierra el hueco trasero de la caja alrededor de los conectores USB/red/audio, bloqueando polvo y mejorando apantallamiento.' },
    { id: 'q07', level: 'fpb', topic: 'Almacenamiento', q: '¿Cuál de estos discos ofrece la mayor velocidad de arranque para SO-Linux?', opts: ['HDD mecánico de 3.5"', 'SSD SATA 2.5"', 'SSD M.2 NVMe PCIe 4.0', 'Pendrive USB 2.0'], ans: 2, exp: 'El SSD M.2 NVMe utiliza líneas PCIe rápidas (~6.800 MB/s), muy por encima de SATA (~540 MB/s) o HDD (~160 MB/s).' },
    { id: 'q08', level: 'fpb', topic: 'GPU', q: '¿En qué ranura de la placa base se instala una tarjeta gráfica dedicada moderna?', opts: ['PCIe x16 principal (la más cercana a la CPU)', 'Ranura DIMM A2', 'Puerto SATA6G_1', 'Cabezal F_PANEL'], ans: 0, exp: 'La ranura PCIe x16 superior tiene 16 líneas directas al procesador para máximo ancho de banda gráfico.' },
    { id: 'q09', level: 'fpb', topic: 'Cables', q: '¿Cuál es el conector más ancho que alimenta principalmente a la placa base?', opts: ['CPU_FAN de 4 pines', 'ATX de 24 pines', 'SATA Datos de 7 pines', 'Audio HD de 9 pines'], ans: 1, exp: 'El conector ATX de 24 pines entrega los raíles principales (+12 V, +5 V, +3,3 V, +5VSB) y las señales de encendido a la placa.' },
    { id: 'q10', level: 'fpb', topic: 'Periféricos', q: 'En un equipo con tarjeta gráfica dedicada, ¿dónde debes enchufar el cable DisplayPort/HDMI del monitor?', opts: ['En el puerto HDMI de la placa base', 'En las salidas de vídeo de la tarjeta gráfica dedicada', 'En el puerto RJ-45 Ethernet', 'En un puerto USB 2.0'], ans: 1, exp: 'Si conectas el monitor a la placa base teniendo GPU dedicada, normalmente no tendrás imagen o no aprovecharás la GPU.' },
    { id: 'q11', level: 'fpb', topic: 'Cables', q: '¿Cuántos cables necesita un SSD SATA de 2.5" para funcionar en un PC de sobremesa?', opts: ['Ninguno, va en la placa', 'Solo uno de corriente', 'Dos: SATA Datos (7p a placa) y SATA Energía (15p a PSU)', 'Tres cables Molex'], ans: 2, exp: 'Los discos SATA requieren el cable plano de datos hacia la placa base y el conector en L de alimentación desde la PSU.' },
    { id: 'q12', level: 'fpb', topic: 'UEFI', q: 'Para instalar SO-Linux desde un pendrive, ¿qué dispositivo debe figurar primero en el orden de arranque (Boot Priority)?', opts: ['Red PXE', 'UEFI USB (pendrive instalador)', 'Lector de tarjetas vacío', 'Deshabilitar todos los discos'], ans: 1, exp: 'Situar el USB en 1ª posición permite que la UEFI cargue el instalador Live en lugar de buscar un sistema aún no instalado.' },
    { id: 'q13', level: 'fpb', topic: 'SO-Linux', q: '¿Qué hace la opción DHCP al configurar la tarjeta de red Ethernet en SO-Linux?', opts: ['Desactiva la tarjeta de red', 'Asigna automáticamente IP, máscara, puerta de enlace y DNS desde el router', 'Cifra el disco duro con LUKS', 'Instala el servidor SSH'], ans: 1, exp: 'DHCP (Dynamic Host Configuration Protocol) automatiza la configuración IP en redes locales sin introducir los datos a mano.' },
    { id: 'q14', level: 'fpb', topic: 'SO-Linux', q: '¿Qué comando básico en la terminal de SO-Linux muestra los discos y sus particiones?', opts: ['lsblk', 'mkdir', 'clear', 'reboot'], ans: 0, exp: '`lsblk` lista en árbol todos los dispositivos de bloque (`/dev/nvme0n1`, `/dev/sda`) y sus puntos de montaje.' },
    { id: 'q15', level: 'fpb', topic: 'SO-Linux', q: '¿Qué teclado debes elegir en España para disponer de la letra Ñ y los símbolos ¿ ¡ €?', opts: ['English (US)', 'Español (ES)', 'Deutsch (DE)', 'Français (AZERTY)'], ans: 1, exp: 'La distribución Español (ES) mapea correctamente la tecla Ñ, tildes y signos de apertura españoles.' },
    { id: 'q16', level: 'fpb', topic: 'Cables', q: '¿Qué conector trasero proporciona acceso a red cableada local (LAN) de alta velocidad?', opts: ['DisplayPort', 'Jack 3,5 mm', 'RJ-45 Ethernet', 'PS/2'], ans: 2, exp: 'El conector RJ-45 (cable UTP Cat5e/Cat6) ofrece conexión Ethernet cableada fiable de 1 GbE o 2,5 GbE.' },

    // --- BLOQUE SMR (18 preguntas: Q17..Q34) ---
    { id: 'q17', level: 'smr', topic: 'RAM', q: 'En una placa base con 4 ranuras (A1, A2, B1, B2) y 2 módulos DDR5, ¿dónde deben instalarse para activar Dual Channel óptimo?', opts: ['A1 y A2', 'A2 y B2', 'B1 y B2', 'A1 y B1 únicamente'], ans: 1, exp: 'Las placas daisy-chain modernas recomiendan A2 y B2 para activar Dual Channel (128 bits) con mejor integridad de señal.' },
    { id: 'q18', level: 'smr', topic: 'Energía', q: '¿Qué raíl de tensión de la fuente ATX suministra más del 80 % de la potencia total (CPU y GPU)?', opts: ['+3,3 V', '+5 V', '+12 V', '+5VSB'], ans: 2, exp: 'Tanto el procesador (vía EPS 8p) como la tarjeta gráfica (PCIe) y ventiladores consumen casi toda su energía del raíl +12 V.' },
    { id: 'q19', level: 'smr', topic: 'Cables', q: '¿Qué señal transporta el 4º pin de un cabezal CPU_FAN PWM?', opts: ['+12 V fijos', 'Tierra (GND)', 'Señal PWM de control de velocidad por temperatura', 'Vídeo DisplayPort'], ans: 2, exp: 'Pin 1 GND, Pin 2 +12 V, Pin 3 tacómetro (RPM) y Pin 4 señal PWM para regular velocidad según temperatura CPU.' },
    { id: 'q20', level: 'smr', topic: 'Cables', q: '¿Cuál de estos conectores transporta ÚNICAMENTE datos/información (sin alimentación de potencia)?', opts: ['ATX 24 pines', 'SATA Datos (7 pines)', 'USB 3.0 interno (19 pines)', 'CPU_FAN (4 pines)'], ans: 1, exp: 'El cable SATA Datos de 7 pines lleva solo pares diferenciales TX/RX de datos y masas; la energía llega por el cable SATA de 15 pines.' },
    { id: 'q21', level: 'smr', topic: 'Averías', q: 'Al encender el equipo los ventiladores giran, no hay vídeo y la placa emite 3 pitidos largos con el LED DRAM encendido. ¿Cuál es la causa más probable?', opts: ['Cable Ethernet suelto', 'Módulo RAM mal asentado o defectuoso', 'Hora de UEFI desajustada', 'Teclado USB desconectado'], ans: 1, exp: 'El LED DRAM fijo y 3 pitidos largos indican fallo de detección o entrenamiento de la memoria RAM.' },
    { id: 'q22', level: 'smr', topic: 'Averías', q: 'El equipo arranca pero se apaga solo a los 40 segundos marcando 98 °C en la CPU y CPU_FAN a 0 RPM. ¿Qué ha ocurrido?', opts: ['Falta activar Dual Channel', 'Ventilador CPU_FAN desconectado y/o mal contacto térmico del disipador', 'Falta partición /home', 'Fuente sin certificación Platinum'], ans: 1, exp: 'Sin ventilador conectado a CPU_FAN1 o con plástico protector sin retirar, la CPU alcanza THERMTRIP (~95–100 °C) en segundos.' },
    { id: 'q23', level: 'smr', topic: 'Chasis', q: '¿Por qué es imprescindible comprobar que solo haya separadores metálicos (standoffs) bajo los agujeros de montaje de la placa base?', opts: ['Para mejorar la velocidad del Wi-Fi', 'Un separador sobrante debajo del PCB puede provocar un cortocircuito', 'Para que quepa la fuente ATX', 'Para activar TPM 2.0'], ans: 1, exp: 'Un standoff mal ubicado toca pistas traseras de la placa base causando cortocircuitos al encender.' },
    { id: 'q24', level: 'smr', topic: 'Térmica', q: 'En una torre ATX estándar, ¿cuál es el flujo de aire recomendado?', opts: ['Entrada por atrás y salida por delante', 'Entrada de aire frío por el frontal/abajo y expulsión de aire caliente por detrás/arriba', 'Todos los ventiladores metiendo aire sin salida', 'Todos los ventiladores apagados en invierno'], ans: 1, exp: 'El aire caliente tiende a subir: introducir aire fresco por el frontal y extraerlo por la parte trasera y superior maximiza la refrigeración.' },
    { id: 'q25', level: 'smr', topic: 'UEFI', q: '¿Qué parámetro de la UEFI permite ejecutar máquinas virtuales aceleradas por hardware (VirtualBox / KVM)?', opts: ['Fast Boot', 'Intel VT-x / AMD-V (SVM Mode)', 'Wake on LAN', 'RGB Aura'], ans: 1, exp: 'Intel VT-x (o AMD-V / SVM) habilita las instrucciones de virtualización hardware del procesador.' },
    { id: 'q26', level: 'smr', topic: 'UEFI', q: '¿Qué función cumple la pila de botón CR2032 de 3 V en la placa base?', opts: ['Alimentar la tarjeta gráfica en reposo', 'Mantener la fecha/hora (RTC) y los ajustes CMOS/UEFI sin corriente AC', 'Hacer girar el ventilador de la CPU', 'Aumentar la velocidad del NVMe'], ans: 1, exp: 'La pila CR2032 sostiene el reloj en tiempo real (RTC) y la configuración almacenada cuando el PC está desenchufado.' },
    { id: 'q27', level: 'smr', topic: 'SO-Linux', q: 'En un particionado manual GPT/UEFI para SMR, ¿qué sistema de archivos exige la partición /boot/efi?', opts: ['NTFS', 'FAT32 (vfat)', 'swap', 'ISO9660'], ans: 1, exp: 'La especificación UEFI requiere que la partición del sistema EFI (ESP) esté formateada en FAT32.' },
    { id: 'q28', level: 'smr', topic: 'SO-Linux', q: '¿Cómo se denomina el primer disco SSD M.2 NVMe y su segunda partición en SO-Linux?', opts: ['C:\\ y D:\\', '/dev/nvme0n1 y /dev/nvme0n1p2', '/dev/hda y /dev/hda2', '/dev/usb0 y /dev/usb0p2'], ans: 1, exp: 'En Linux los NVMe se nombran `/dev/nvme0n1` y sus particiones llevan el sufijo `p1`, `p2`, `p3`...' },
    { id: 'q29', level: 'smr', topic: 'SO-Linux', q: '¿Para qué sirve la partición `swap` en SO-Linux?', opts: ['Guardar el gestor GRUB UEFI', 'Área de intercambio/memoria virtual en disco y soporte de hibernación', 'Almacenar los drivers de la GPU', 'Configurar la IP estática'], ans: 1, exp: 'Swap actúa como respaldo de páginas inactivas de la RAM cuando se llena la memoria física o al hibernar.' },
    { id: 'q30', level: 'smr', topic: 'SO-Linux', q: 'En el laboratorio SMR de SO-Linux, ¿qué comando crea de forma interactiva una segunda cuenta de usuario local con su `/home`?', opts: ['sudo adduser soporte', 'lsblk -u soporte', 'free -h soporte', 'ip a add soporte'], ans: 0, exp: '`sudo adduser <usuario>` crea el usuario, su grupo primario y su directorio personal en `/home/<usuario>`.' },
    { id: 'q31', level: 'smr', topic: 'SO-Linux', q: '¿Qué comando permite comprobar la memoria RAM total detectada y la swap en formato legible?', opts: ['free -h', 'uname -r', 'chmod 750', 'ufw enable'], ans: 0, exp: '`free -h` muestra la memoria física y swap en GiB/MiB de forma legible.' },
    { id: 'q32', level: 'smr', topic: 'Energía', q: 'Una fuente con certificación 80 Plus Gold frente a una Standard para un mismo PC de 400 W DC:', opts: ['Aumenta los FPS del procesador', 'Consume menos vatios del enchufe y disipa menos calor residual', 'Anula la necesidad de conectar EPS 8 pines', 'Duplica la capacidad del SSD'], ans: 1, exp: 'Al tener ~90 % de eficiencia frente al 80 %, desperdicia mucha menos energía en forma de calor y reduce la factura eléctrica.' },
    { id: 'q33', level: 'smr', topic: 'Compatibilidad', q: '¿Puedes montar un procesador Intel LGA 1700 en una placa base con socket AMD AM5?', opts: ['Sí, actualizando la BIOS', 'No, son sockets y arquitecturas física y eléctricamente incompatibles', 'Sí, quitando la pasta térmica', 'Solo si la RAM es DDR5'], ans: 1, exp: 'El socket de la placa base y el de la CPU deben coincidir exactamente (ej. AM5 con AM5, LGA 1700 con LGA 1700).' },
    { id: 'q34', level: 'smr', topic: 'Cables', q: '¿Por qué los conectores de audio frontal HD_AUDIO y USB 3.0 interno tienen un pin ausente (pin clave)?', opts: ['Por ahorro de cobre', 'Como llave mecánica (poka-yoke) para impedir la inserción invertida', 'Porque ese pin lleva 230 V AC', 'Para conectar ahí la pila CMOS'], ans: 1, exp: 'El pin faltante (KEY) coincide con el orificio ciego del cabezal del cable, evitando cortocircuitos por conexión al revés.' },

    // --- BLOQUE ASIR (16 preguntas: Q35..Q50) ---
    { id: 'q35', level: 'asir', topic: 'Energía', q: '¿Por qué NUNCA debe forzarse un cable PCIe 6+2 pines (GPU) dentro del zócalo EPS 8 pines (CPU_PWR) de la placa base?', opts: ['Porque PCIe solo da +5 V', 'Porque la distribución de +12 V y GND está invertida y causaría un cortocircuito grave', 'Porque PCIe es un cable solo de datos', 'Porque anula el modo Dual Channel'], ans: 1, exp: 'Aunque ambos son de 8 pines con +12 V, sus filas de +12 V y GND están invertidas y sus formas biseladas son distintas para evitar ese error fatal.' },
    { id: 'q36', level: 'asir', topic: 'Cables', q: 'Al conectar el cabezal JFP1 (F_PANEL) pin a pin, ¿en qué cables importa estrictamente la polaridad (+ y −)?', opts: ['En PWR_SW y RST_SW', 'En PWR_LED y HDD_LED (diodos emisores de luz)', 'En ninguno, todos son corriente alterna', 'Solo en el pin 10 KEY'], ans: 1, exp: 'Los pulsadores (PWR_SW/RST_SW) son contactos momentáneos sin polaridad, pero los LEDs son diodos y no iluminan si se invierten + y −.' },
    { id: 'q37', level: 'asir', topic: 'Seguridad', q: 'Por protocolo de seguridad eléctrica en taller (ASIR), ¿en qué momento debe conectarse el cable de red AC (IEC C13) a la fuente?', opts: ['Antes de instalar la placa base', 'Al final del montaje, con la torre cerrada y el interruptor PSU en 0', 'Mientras se inserta el SSD M.2', 'Antes de conectar el ATX 24 pines'], ans: 1, exp: 'El cable AC se conecta siempre en último lugar con el interruptor trasero en 0 para evitar tensiones +5VSB durante la manipulación interna.' },
    { id: 'q38', level: 'asir', topic: 'UEFI', q: '¿Por qué en entornos seguros ASIR se desactiva CSM (Compatibility Support Module) en la UEFI?', opts: ['Para poder usar disquetes de 3,5"', 'Para forzar arranque UEFI puro sobre GPT y garantizar la cadena de confianza Secure Boot', 'Para bajar la temperatura de la GPU', 'Para desactivar la tarjeta de red'], ans: 1, exp: 'Desactivar CSM elimina la emulación BIOS Legacy/MBR, asegurando arranque UEFI puro compatible con Secure Boot.' },
    { id: 'q39', level: 'asir', topic: 'UEFI', q: '¿Qué aporta activar VT-d / AMD-Vi (IOMMU) adicionalmente a VT-x/AMD-V?', opts: ['Aumenta la frecuencia base de la RAM', 'Permite PCIe Passthrough seguro y aislamiento DMA de dispositivos para máquinas virtuales', 'Activa el servidor SSH en Linux', 'Crea particiones FAT32'], ans: 1, exp: 'IOMMU traduce direcciones de memoria de dispositivos PCIe para asignarlos directamente y de forma aislada a máquinas virtuales.' },
    { id: 'q40', level: 'asir', topic: 'SO-Linux', q: '¿Cuál es la ventaja principal de separar `/home` en su propia partición (o volumen lógico) durante la instalación?', opts: ['Permite reinstalar o actualizar el sistema en `/` conservando los datos de los usuarios', 'Duplica la velocidad del puerto Ethernet', 'Hace innecesaria la partición `/boot/efi`', 'Evita usar contraseñas'], ans: 0, exp: 'Separar `/home` aísla los archivos de usuario del sistema raíz `/` y evita que un usuario llene el disco crítico del SO.' },
    { id: 'q41', level: 'asir', topic: 'SO-Linux', q: '¿Qué combinación aporta flexibilidad para redimensionar volúmenes y protección ante robo físico del SSD?', opts: ['FAT32 + MBR', 'LVM + cifrado LUKS', 'DHCP + Auto-login', 'Single Channel + CSM'], ans: 1, exp: 'LVM permite redimensionamiento y snapshots dinámicos; LUKS cifra los bloques en disco protegiendo los datos en reposo.' },
    { id: 'q42', level: 'asir', topic: 'SO-Linux', q: 'Un servidor tiene configurada la IP `192.168.20.50/24`. ¿Cuál de estas puertas de enlace es válida en su misma subred?', opts: ['192.168.1.1', '192.168.20.1', '10.0.0.1', '192.168.20.255'], ans: 1, exp: 'En `192.168.20.0/24`, las direcciones de host válidas van de `.1` a `.254`; `.255` es broadcast y `192.168.1.1` está fuera de subred.' },
    { id: 'q43', level: 'asir', topic: 'Redes/Linux', q: 'Tras instalar `openssh-server` y activar `ufw`, ¿qué regla debes añadir para no perder el acceso remoto SSH?', opts: ['sudo ufw deny 22/tcp', 'sudo ufw allow 22/tcp', 'sudo chmod 777 /etc/ssh', 'ip a flush enp3s0'], ans: 1, exp: 'Al activar UFW la política entrante por defecto es DENY, por lo que hay que abrir explícitamente el puerto 22/tcp (SSH).' },
    { id: 'q44', level: 'asir', topic: 'Redes/Linux', q: '¿Qué comando moderno de Linux lista los sockets TCP y UDP a la escucha junto con el proceso propietario?', opts: ['ss -tulpn', 'lsblk -f', 'free -m', 'adduser -l'], ans: 0, exp: '`ss -tulpn` sustituye al antiguo `netstat` mostrando puertos TCP (`-t`), UDP (`-u`), en escucha (`-l`), con proceso (`-p`) y numéricos (`-n`).' },
    { id: 'q45', level: 'asir', topic: 'SO-Linux', q: '¿Qué permisos asigna el comando `chmod 750 /srv/compartido`?', opts: ['Lectura/escritura/ejecución para todos', 'Propietario rwx (7), grupo r-x (5), otros sin acceso --- (0)', 'Solo lectura para el propietario', 'Permite borrar el directorio a usuarios externos'], ans: 1, exp: 'En octal: `7` = rwx (propietario), `5` = r-x (grupo) y `0` = --- (ningún permiso para otros usuarios).' },
    { id: 'q46', level: 'asir', topic: 'SO-Linux', q: '¿Qué ofrece un RAID 1 por software (`md0`) frente a un único disco?', opts: ['Duplica el espacio útil sumando ambos discos', 'Espejado (mirroring): tolerancia al fallo de 1 disco sin perder disponibilidad', 'Cifra las contraseñas del kernel', 'Sustituye completamente las copias de seguridad externas'], ans: 1, exp: 'RAID 1 replica los datos en dos discos aportando alta disponibilidad ante fallo físico (aunque nunca sustituye a un backup externo).' },
    { id: 'q47', level: 'asir', topic: 'Energía', q: 'Si un servidor + monitor consume 490 W reales en enchufe (AC) y el SAI tiene factor de potencia `cos φ = 0,7`, ¿cuál es la potencia aparente mínima sin margen extra?', opts: ['343 VA', '490 VA', '700 VA', '1200 VA'], ans: 2, exp: 'La fórmula es `VA = W / cos φ = 490 / 0,7 = 700 VA` (añadiendo margen del 20 % se recomendaría un SAI de 850–1000 VA).' },
    { id: 'q48', level: 'asir', topic: 'Energía', q: '¿Qué tipo de salida de SAI es la más recomendable para servidores con fuente de alimentación de PFC Activo?', opts: ['Onda cuadrada básica', 'Onda senoidal pura (Line-Interactive avanzado u Online doble conversión)', 'Regleta sin batería', 'Cualquier transformador de 12 V'], ans: 1, exp: 'Las fuentes con PFC Activo pueden apagarse al conmutar con SAIs de onda cuadrada/simulada; la onda senoidal pura garantiza compatibilidad.' },
    { id: 'q49', level: 'asir', topic: 'SO-Linux', q: '¿Qué archivo de configuración de SO-Linux define los sistemas de archivos y particiones que se montan automáticamente al arrancar?', opts: ['/etc/fstab', '/etc/hostname', '/boot/grub/splash.png', '/var/log/auth.log'], ans: 0, exp: '`/etc/fstab` contiene los UUID/dispositivos, puntos de montaje (`/`, `/boot/efi`, `/home`, `swap`) y opciones de montaje al inicio.' },
    { id: 'q50', level: 'asir', topic: 'Averías', q: 'En un servidor SO-Linux la tarjeta `enp3s0` tiene el LED verde de enlace encendido y `ip a` muestra `192.168.10.50/24`, pero `ping 8.8.8.8` falla mientras `ping 192.168.10.1` responde. ¿Qué suele fallar?', opts: ['El cable Ethernet está roto', 'La tabla de rutas (gateway por defecto) o la salida/NAT del router o DNS si falla por nombre', 'El disipador de la CPU', 'La partición /boot/efi'], ans: 1, exp: 'Si el gateway local responde, las capas física y de enlace están bien; el fallo está en enrutamiento (`ip r`), NAT del router o cortafuegos.' },

    // --- BLOQUE SMARTPHONE MODERNO (10 preguntas: Q51..Q60) ---
    { id: 'q51', level: 'phone', topic: 'Seguridad ESD', q: 'Antes de abrir un smartphone moderno con batería de ion-litio, ¿por debajo de qué porcentaje conviene descargarla y cuál es la regla de oro ESD?', opts: ['Cargarla al 100 % y desconectar la pantalla primero', 'Descargarla por debajo del 25 %, apagar el equipo, desconectar la batería PRIMERO y reconectarla la ÚLTIMA', 'Abrir el terminal encendido para probar la pantalla', 'Usar pinzas metálicas para levantar el flex de batería'], ans: 1, exp: 'Una batería descargada (<25 %) reduce el riesgo térmico ante pinchazos, y desconectarla primero (con espátula plástica ESD) evita cortocircuitos al manipular otros flex.' },
    { id: 'q52', level: 'phone', topic: 'Apertura', q: '¿Qué punta de destornillador de precisión retira los 2 tornillos de seguridad externos situados junto al puerto USB-C inferior?', opts: ['Phillips #2 de PC', 'Pentalobe P2 (0,8 mm)', 'Torx Plus 3IP', 'Llave Allen de 4 mm'], ans: 1, exp: 'Los dos tornillos externos inferiores utilizan cabeza de seguridad Pentalobe P2 de 0,8 mm.' },
    { id: 'q53', level: 'phone', topic: 'Apertura', q: '¿Para qué se aplica calor controlado (~80 °C) sobre el perímetro frontal antes de colocar la ventosa y las púas de apertura?', opts: ['Para desoldar el SoC de 3 nm', 'Para reblandecer el sello adhesivo estanco IP68 sin dañar el panel OLED', 'Para cargar la bobina Qi2', 'Para calibrar el módulo biométrico 3D'], ans: 1, exp: 'El calor uniforme a unos 80 °C ablanda el adhesivo perimetral IP68 permitiendo separar la pantalla con mínima tracción y sin fracturar el cristal.' },
    { id: 'q54', level: 'phone', topic: 'Carga inalámbrica', q: '¿Por qué un chasis unibody de aluminio incorpora una ventana trasera de vidrio templado?', opts: ['Únicamente para reducir el peso en 2 gramos', 'Porque el aluminio bloquearía el campo magnético de la carga inalámbrica Qi2 y la antena NFC', 'Para ventilar la batería con aire exterior', 'Para acceder directamente a la memoria RAM'], ans: 1, exp: 'El metal apantalla la inducción electromagnética; el inserto de vidrio permite el paso limpio del campo Qi2 (hasta 25 W) y de las comunicaciones NFC.' },
    { id: 'q55', level: 'phone', topic: 'Batería', q: '¿Qué combinación técnica emplea el Smartphone Moderno para sustituir la batería Li-Ion de forma más segura y limpia?', opts: ['Pegamento epoxi permanente', 'Bandeja metálica estructural con 14× Torx Plus 3IP y adhesivo electro-despegable de 12 V CC', 'Tornillos ATX #6-32 y pasta térmica', 'Cinta aislante doméstica'], ans: 1, exp: 'El bastidor rígido con 14 tornillos Torx Plus 3IP protege la celda y el pulso controlado de 12 V debilita el adhesivo sin necesidad de apalancar.' },
    { id: 'q56', level: 'phone', topic: 'Refrigeración', q: '¿Cómo funciona la cámara de vapor de cobre instalada en el interior del smartphone?', opts: ['Hace girar un ventilador centrífugo de 40 mm', 'Evapora un fluido interno sobre el SoC caliente, transporta el vapor por una micro-malla capilar y condensa transfiriendo el calor al chasis de aluminio', 'Utiliza refrigeración líquida con tubos externos', 'Enfría el teléfono desconectando el 5G'], ans: 1, exp: 'El cambio de fase líquido-vapor en circuito cerrado al vacío reparte rápidamente el calor puntual del SoC hacia toda la superficie del chasis unibody.' },
    { id: 'q57', level: 'phone', topic: 'Arquitectura', q: '¿Qué ventaja aporta una placa lógica apilada (doble PCB en sándwich) en un smartphone?', opts: ['Permite añadir tarjetas PCIe x16', 'Reduce la superficie ocupada en el chasis para dejar mayor volumen a la batería y la cámara de vapor', 'Evita usar conectores FPC', 'Elimina la necesidad de blindajes EMI'], ans: 1, exp: 'Apilar cómputo y radiofrecuencia mediante un marco interposer compacta la placa en el tercio superior del chasis.' },
    { id: 'q58', level: 'phone', topic: 'Buses', q: '¿Qué buses serie de alta velocidad conectan las cámaras de 48 MP y la pantalla OLED LTPO a la placa lógica mediante cables flex FPC?', opts: ['SATA III y DisplayPort externo', 'MIPI-CSI (cámaras) y MIPI-DSI (pantalla)', 'PCIe x16 y RS-232', 'Molex 4p y Ethernet RJ-45'], ans: 1, exp: 'Los estándares móviles MIPI-CSI y MIPI-DSI transportan vídeo e imagen de altísimo ancho de banda sobre cables flex FPC compactos.' },
    { id: 'q59', level: 'phone', topic: 'Háptica', q: '¿Por qué un actuador háptico lineal (LRA) ofrece una respuesta táctil superior a un motor rotatorio clásico (ERM)?', opts: ['Porque arranca y frena en menos de 10 ms generando clics secos y precisos', 'Porque consume 100 W', 'Porque funciona sin conexión a la placa lógica', 'Porque sustituye al altavoz estéreo'], ans: 0, exp: 'El actuador lineal oscila una masa de tungsteno en línea recta alcanzando resonancia y deteniéndose casi instantáneamente.' },
    { id: 'q60', level: 'phone', topic: 'Cierre y Calibración', q: 'Tras sustituir pantalla, batería o cámaras en un smartphone moderno, ¿qué dos pasos finales son obligatorios?', opts: ['Formatear en FAT32 y activar CSM', 'Sustituir el marco adhesivo perimetral IP68 y ejecutar el Asistente de Calibración Post-Reparación', 'Dejar el marco sin adhesivo y desconectar la batería', 'Cambiar la fuente a 80 Plus Platinum'], ans: 1, exp: 'La junta nueva devuelve la estanqueidad IP68 y la calibración empareja sensores ambientales, telemetría BMS, biometría 3D y estabilización OIS.' }
  ];

  function loadQuizStore() {
    try {
      const raw = global.localStorage.getItem(QUIZ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          masteredIds: new Set(Array.isArray(parsed.masteredIds) ? parsed.masteredIds : []),
          bestPct: Number(parsed.bestPct || 0),
          attempts: Number(parsed.attempts || 0)
        };
      }
    } catch (_) { /* noop */ }
    return { masteredIds: new Set(), bestPct: 0, attempts: 0 };
  }

  function saveQuizStore(store) {
    try {
      global.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify({
        masteredIds: Array.from(store.masteredIds),
        bestPct: store.bestPct,
        attempts: store.attempts
      }));
    } catch (_) { /* noop */ }
  }

  let ui = {
    tab: 'glossary', // 'glossary' | 'quiz' | 'progress'
    search: '',
    cat: 'all',
    quizMode: 'random10', // 'random10' | 'fpb' | 'smr' | 'asir' | 'all50'
    quizList: [],
    quizIdx: 0,
    quizAnswers: {}, // { [qId]: chosenIdx }
    appStateRef: null
  };

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startQuiz(mode) {
    ui.quizMode = mode;
    if (mode === 'random10') {
      ui.quizList = shuffle(QUESTIONS).slice(0, 10);
    } else if (mode === 'all50') {
      ui.quizList = QUESTIONS.slice();
    } else {
      ui.quizList = QUESTIONS.filter((q) => q.level === mode);
    }
    ui.quizIdx = 0;
    ui.quizAnswers = {};
  }

  function filterGlossaryItems() {
    const q = ui.search.trim().toLowerCase();
    return GLOSSARY.filter((item) => {
      const catOk = ui.cat === 'all' || item.cat === ui.cat;
      if (!catOk) return false;
      if (!q) return true;
      return item.term.toLowerCase().includes(q) || item.def.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q);
    });
  }

  function renderGlossaryCardsHtml() {
    const items = filterGlossaryItems();
    if (items.length === 0) {
      return `<div class="study-empty">No se encontraron términos que coincidan con "${ui.search.replace(/</g, '&lt;')}".</div>`;
    }
    return items.map((item) => `
      <article class="gloss-card">
        <div class="gloss-head">
          <strong>${item.term}</strong>
          <span class="gloss-cat">${item.cat}</span>
        </div>
        <p>${item.def}</p>
        ${item.model3d ? `<button type="button" class="gloss-3d-btn" data-gloss-3d="${item.model3d}">🧊 Ver pieza en 3D</button>` : ''}
      </article>
    `).join('');
  }

  function renderGlossaryTab() {
    const cats = [
      { id: 'all', lbl: `Todos (${GLOSSARY.length})` },
      { id: 'Hardware', lbl: 'Hardware' },
      { id: 'Energía', lbl: 'Energía y Cables' },
      { id: 'UEFI', lbl: 'UEFI / BIOS' },
      { id: 'Linux', lbl: 'SO-Linux y Redes' },
      { id: 'Smartphone', lbl: '📱 Smartphone' }
    ];
    return `
      <div class="study-gloss-bar">
        <input type="search" id="study-gloss-search" class="study-search-input" value="${ui.search.replace(/"/g, '&quot;')}" placeholder="Buscar término (ej. LGA, VRM, NVMe, GPT, FPC, Qi2, Cámara de Vapor, IP68)..." />
        <div class="study-cat-pills">
          ${cats.map((c) => `<button type="button" class="study-cat-btn${ui.cat === c.id ? ' active' : ''}" data-gloss-cat="${c.id}">${c.lbl}</button>`).join('')}
        </div>
      </div>
      <div id="study-gloss-grid" class="study-gloss-grid">${renderGlossaryCardsHtml()}</div>
    `;
  }

  function renderQuizTab() {
    if (!ui.quizList || ui.quizList.length === 0) startQuiz(ui.quizMode);
    const store = loadQuizStore();
    const total = ui.quizList.length;
    const q = ui.quizList[ui.quizIdx] || ui.quizList[0];
    const answeredIds = Object.keys(ui.quizAnswers);
    const correctCount = answeredIds.filter((id) => {
      const qObj = ui.quizList.find((x) => x.id === id);
      return qObj && ui.quizAnswers[id] === qObj.ans;
    }).length;
    const chosen = Object.prototype.hasOwnProperty.call(ui.quizAnswers, q.id) ? ui.quizAnswers[q.id] : null;
    const finished = answeredIds.length === total;

    return `
      <div class="study-quiz-toolbar">
        <div class="study-quiz-modes">
          <button type="button" class="study-qmode-btn${ui.quizMode === 'random10' ? ' active' : ''}" data-qmode="random10">🎲 Rápido (10)</button>
          <button type="button" class="study-qmode-btn${ui.quizMode === 'fpb' ? ' active' : ''}" data-qmode="fpb">FP Básica (16)</button>
          <button type="button" class="study-qmode-btn${ui.quizMode === 'smr' ? ' active' : ''}" data-qmode="smr">SMR (18)</button>
          <button type="button" class="study-qmode-btn${ui.quizMode === 'asir' ? ' active' : ''}" data-qmode="asir">ASIR (16)</button>
          <button type="button" class="study-qmode-btn${ui.quizMode === 'phone' ? ' active' : ''}" data-qmode="phone">📱 Smartphone (10)</button>
          <button type="button" class="study-qmode-btn${ui.quizMode === 'all50' ? ' active' : ''}" data-qmode="all50">📚 Banco completo (${QUESTIONS.length})</button>
        </div>
        <div class="study-quiz-meta">
          <span>Aciertos: <strong>${correctCount}/${answeredIds.length}</strong></span>
          <span>Banco dominado: <strong>${store.masteredIds.size}/${QUESTIONS.length}</strong></span>
        </div>
      </div>

      ${finished ? `
        <div class="study-quiz-finish">
          <strong>🏁 Test completado: ${correctCount} / ${total} aciertos (${Math.round((correctCount / total) * 100)}%)</strong>
          <span>Puedes revisar las preguntas con Anterior/Siguiente o lanzar una nueva tanda aleatoria.</span>
          <button type="button" id="btn-study-quiz-retry" class="ts-apply-btn">↻ Nuevo intento</button>
        </div>
      ` : ''}

      <div class="study-q-card">
        <div class="study-q-top">
          <span class="study-q-num">Pregunta ${ui.quizIdx + 1} de ${total}</span>
          <span class="study-q-tags">${q.level === 'phone' ? 'SMARTPHONE' : q.level.toUpperCase()} · ${q.topic}</span>
        </div>
        <h3 class="study-q-text">${q.q}</h3>
        <div class="study-q-opts">
          ${q.opts.map((opt, idx) => {
            let cls = 'study-q-opt';
            if (chosen !== null) {
              if (idx === q.ans) cls += ' correct';
              else if (idx === chosen) cls += ' wrong';
            }
            return `
              <button type="button" class="${cls}" data-q-opt="${idx}"${chosen !== null ? ' disabled' : ''}>
                <span class="study-q-letter">${String.fromCharCode(65 + idx)}</span>
                <span>${opt}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${chosen !== null ? `
          <div class="study-q-exp ${chosen === q.ans ? 'ok' : 'err'}">
            <strong>${chosen === q.ans ? '✓ ¡Correcto!' : '✕ Respuesta incorrecta'}</strong>
            <p>${q.exp}</p>
          </div>
        ` : ''}

        <div class="study-q-nav">
          <button type="button" id="btn-study-q-prev" class="ts-next-btn"${ui.quizIdx <= 0 ? ' disabled' : ''}>← Anterior</button>
          <span class="study-q-progress-txt">${answeredIds.length}/${total} respondidas</span>
          <button type="button" id="btn-study-q-next" class="ts-apply-btn"${ui.quizIdx >= total - 1 ? ' disabled' : ''}>Siguiente →</button>
        </div>
      </div>
    `;
  }

  function renderProgressTab() {
    const usage = PCSim.SCORM ? PCSim.SCORM.getUsageStats() : {
      formattedTotal: '0 s', formattedSession: '0 s', formattedPractice: '0 s', sessions: 1, scormConnected: false,
      byMode: { learn: 0, explore: 0, troubleshoot: 0, psucalc: 0, exam: 0 }
    };
    const fmt = (s) => (PCSim.SCORM ? PCSim.SCORM.formatTimeHuman(s) : `${s} s`);

    const activePhases = (PCSim.getPhases && ui.appStateRef) ? PCSim.getPhases(ui.appStateRef.equipmentId) : (PCSim.PHASES || []);
    const totalSteps = activePhases.reduce((a, p) => a + p.steps.length, 0) || 43;
    const doneSteps = ui.appStateRef && ui.appStateRef.completedSteps ? ui.appStateRef.completedSteps.size : 0;
    const learnPct = Math.round((doneSteps / totalSteps) * 100);

    const expTotal = (PCSim.Explore && PCSim.Explore.ITEMS.length) || 26;
    const expDone = ui.appStateRef && ui.appStateRef.explore ? ui.appStateRef.explore.visitedIds.size : 0;
    const expPct = Math.round((expDone / expTotal) * 100);

    const compatTotal = (PCSim.Compatibility && PCSim.Compatibility.CASES && PCSim.Compatibility.CASES.length) || 6;
    const compatDone = (PCSim.Compatibility && PCSim.Compatibility.getSolvedCount) ? PCSim.Compatibility.getSolvedCount() : 0;
    const compatPct = Math.round((compatDone / compatTotal) * 100);

    const tsProg = (PCSim.Troubleshoot && PCSim.Troubleshoot.getProgress) ? PCSim.Troubleshoot.getProgress() : { solved: 0, total: 7, pct: 0 };
    const quizStore = loadQuizStore();
    const quizPct = Math.round((quizStore.masteredIds.size / QUESTIONS.length) * 100);

    const bars = [
      { title: 'Montaje y SO-Linux (Modo Aprender)', meta: `${doneSteps}/${totalSteps} pasos`, pct: learnPct },
      { title: 'Modo Explorar (Fichas técnicas)', meta: `${expDone}/${expTotal} piezas`, pct: expPct },
      { title: 'Reto de Compatibilidad Hardware', meta: `${compatDone}/${compatTotal} casos`, pct: compatPct },
      { title: 'Modo Averías (Taller diagnóstico)', meta: `${tsProg.solved}/${tsProg.total} averías`, pct: tsProg.pct },
      { title: `Banco Test Teórico (${QUESTIONS.length} preguntas)`, meta: `${quizStore.masteredIds.size}/${QUESTIONS.length} dominadas`, pct: quizPct }
    ];

    return `
      <div class="study-progress-grid">
        <div class="study-time-card">
          <div class="study-time-head">
            <h3>⏱ Tiempo de Estudio y Uso Registrado</h3>
            <span class="scorm-pill ${usage.scormConnected ? 'on' : 'off'}">
              ${usage.scormConnected ? '● SCORM 1.2 Moodle conectado' : '○ Guardado local (Offline)'}
            </span>
          </div>
          <div class="study-time-kpis">
            <div><span>Tiempo total acumulado</span><strong>${usage.formattedTotal}</strong></div>
            <div><span>Sesión actual</span><strong>${usage.formattedSession}</strong></div>
            <div><span>Práctica / Estudio</span><strong>${usage.formattedPractice}</strong></div>
            <div><span>Sesiones</span><strong>${usage.sessions}</strong></div>
          </div>
          <div class="study-mode-breakdown">
            <span>Desglose por modo:</span>
            <div>
              <code>Aprender: ${fmt(usage.byMode.learn)}</code>
              <code>Explorar: ${fmt(usage.byMode.explore)}</code>
              <code>Averías: ${fmt(usage.byMode.troubleshoot)}</code>
              <code>Calc. PSU/SAI: ${fmt(usage.byMode.psucalc)}</code>
              <code>Examen: ${fmt(usage.byMode.exam)}</code>
            </div>
          </div>
          <p class="bench-note">Este tiempo de dedicación real se almacena automáticamente y se envía a Moodle mediante SCORM 1.2 (<code>cmi.core.session_time</code>) y en el informe final de examen.</p>
        </div>

        <div class="study-bars-card">
          <h3>📊 Progreso Global de Aprendizaje</h3>
          <div class="study-bars-list">
            ${bars.map((b) => `
              <div class="study-bar-item">
                <div class="study-bar-top">
                  <span>${b.title}</span>
                  <strong>${b.meta} (${b.pct}%)</strong>
                </div>
                <div class="bench-track"><div class="bench-fill ok" style="width:${Math.max(4, b.pct)}%"></div></div>
              </div>
            `).join('')}
          </div>
          <div class="study-reset-row">
            <button type="button" id="btn-study-reset-quiz" class="ts-next-btn">Reiniciar banco de test</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindGlossary3dButtons(root) {
    root.querySelectorAll('[data-gloss-3d]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modelId = btn.getAttribute('data-gloss-3d');
        if (modelId && PCSim.Viewer3D) {
          PCSim.Viewer3D.open(modelId);
        }
      });
    });
  }

  PCSim.StudyHub = {
    GLOSSARY,
    QUESTIONS,

    getQuizProgress() {
      const store = loadQuizStore();
      return {
        mastered: store.masteredIds.size,
        total: QUESTIONS.length,
        bestPct: store.bestPct
      };
    },

    open(appState, initialTab) {
      ui.appStateRef = appState || null;
      if (initialTab) ui.tab = initialTab;
      if (!ui.quizList || ui.quizList.length === 0) startQuiz(ui.quizMode);
      const modal = document.getElementById('study-modal');
      if (!modal) return;
      this.render();
      modal.classList.add('active');
      if (PCSim.Audio) PCSim.Audio.rotate();
    },

    close() {
      const modal = document.getElementById('study-modal');
      if (modal) modal.classList.remove('active');
    },

    render() {
      const body = document.getElementById('study-body');
      if (!body) return;
      const content = ui.tab === 'glossary'
        ? renderGlossaryTab()
        : ui.tab === 'quiz'
        ? renderQuizTab()
        : renderProgressTab();

      body.innerHTML = `
        <div class="bench-tabs" role="tablist">
          <button type="button" class="bench-tab-btn${ui.tab === 'glossary' ? ' active' : ''}" data-study-tab="glossary">📖 Glosario técnico (${GLOSSARY.length})</button>
          <button type="button" class="bench-tab-btn${ui.tab === 'quiz' ? ' active' : ''}" data-study-tab="quiz">📝 Banco de Test (${QUESTIONS.length} preguntas)</button>
          <button type="button" class="bench-tab-btn${ui.tab === 'progress' ? ' active' : ''}" data-study-tab="progress">📈 Progreso Global y Tiempo</button>
        </div>
        <div class="study-content">${content}</div>
      `;

      body.querySelectorAll('[data-study-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.tab = btn.dataset.studyTab;
          if (PCSim.Audio) PCSim.Audio.rotate();
          this.render();
        });
      });

      if (ui.tab === 'glossary') {
        const searchIn = body.querySelector('#study-gloss-search');
        const grid = body.querySelector('#study-gloss-grid');
        if (searchIn && grid) {
          searchIn.addEventListener('input', () => {
            ui.search = searchIn.value;
            grid.innerHTML = renderGlossaryCardsHtml();
            bindGlossary3dButtons(grid);
          });
        }
        body.querySelectorAll('[data-gloss-cat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            ui.cat = btn.dataset.glossCat;
            if (PCSim.Audio) PCSim.Audio.rotate();
            this.render();
          });
        });
        if (grid) bindGlossary3dButtons(grid);
      }

      if (ui.tab === 'quiz') {
        body.querySelectorAll('[data-qmode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            startQuiz(btn.dataset.qmode);
            if (PCSim.Audio) PCSim.Audio.rotate();
            this.render();
          });
        });

        body.querySelectorAll('[data-q-opt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const q = ui.quizList[ui.quizIdx];
            const idx = Number(btn.dataset.qOpt);
            ui.quizAnswers[q.id] = idx;
            const store = loadQuizStore();
            if (idx === q.ans) {
              store.masteredIds.add(q.id);
              if (PCSim.Audio) PCSim.Audio.snap();
            } else if (PCSim.Audio) {
              PCSim.Audio.error();
            }
            const answered = Object.keys(ui.quizAnswers);
            if (answered.length === ui.quizList.length) {
              const okCnt = answered.filter((id) => {
                const qObj = ui.quizList.find((x) => x.id === id);
                return qObj && ui.quizAnswers[id] === qObj.ans;
              }).length;
              const pct = Math.round((okCnt / ui.quizList.length) * 100);
              store.attempts += 1;
              if (pct > store.bestPct) store.bestPct = pct;
            }
            saveQuizStore(store);
            this.render();
          });
        });

        const prevBtn = body.querySelector('#btn-study-q-prev');
        if (prevBtn) prevBtn.addEventListener('click', () => { if (ui.quizIdx > 0) { ui.quizIdx -= 1; this.render(); } });
        const nextBtn = body.querySelector('#btn-study-q-next');
        if (nextBtn) nextBtn.addEventListener('click', () => { if (ui.quizIdx < ui.quizList.length - 1) { ui.quizIdx += 1; this.render(); } });
        const retryBtn = body.querySelector('#btn-study-quiz-retry');
        if (retryBtn) retryBtn.addEventListener('click', () => { startQuiz(ui.quizMode); this.render(); });
      }

      if (ui.tab === 'progress') {
        const resetBtn = body.querySelector('#btn-study-reset-quiz');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            try { global.localStorage.removeItem(QUIZ_STORAGE_KEY); } catch (_) { /* noop */ }
            startQuiz(ui.quizMode);
            this.render();
          });
        }
      }
    }
  };
})(window);
