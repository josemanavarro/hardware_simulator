/**
 * ============================================================================
 * js/learn-details.js — Fichas didácticas ampliadas para el Modo Aprender
 * ============================================================================
 * Diccionario indexado exactamente por `step.id` (definido en `js/phases.js`).
 * Cuando el alumnado selecciona o inspecciona un componente en la Alfombrilla
 * Antiestática durante el Modo Aprender, `renderLearnPartCard()` en `js/app.js`
 * consulta este mapa para mostrar la tarjeta flotante `#learn-part-card`.
 *
 * Estructura de cada entrada:
 *  - `category` {string}: etiqueta superior de categoría técnica.
 *  - `description` {string}: explicación didáctica detallada del componente.
 *  - `examples` {string[]}: modelos comerciales reales y actuales de referencia.
 *  - `viewer3d` {string} [opcional]: ID de modelo en `PCSim.Viewer3D.MODELS`
 *    ('mobo' | 'cpu' | 'ram' | 'cooler' | 'gpu' | 'm2' | 'ssd'). Si existe,
 *    habilita el botón "Inspeccionar y rotar en 3D (360°)" y la píldora "3D"
 *    en la alfombrilla.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  PCSim.LEARN_DETAILS = {
    psu_unit: {
      category: 'Energía · ATX 3.0 / 3.1',
      viewer3d: 'psu',
      description: 'La fuente de alimentación (PSU) transforma la corriente alterna (230 V AC) en tensiones continuas estabilizadas (+12 V, +5 V y +3,3 V) con protecciones eléctricas (OCP, OVP, SCP). En equipos modernos se recomiendan modelos modulares con certificación 80 Plus Gold y estándar ATX 3.0/3.1 para soportar picos de consumo de gráficas actuales.',
      examples: ['Corsair RM750e (ATX 3.1, 80+ Gold)', 'Seasonic Focus GX-750', 'be quiet! Pure Power 12 M 850W']
    },
    psu_screws: {
      category: 'Fijación mecánica',
      description: 'Cuatro tornillos estándar de rosca gruesa (6-32 UNC) que sujetan la PSU a la parte trasera del chasis. Evitan vibraciones del ventilador y aseguran la continuidad de toma de tierra entre la carcasa de la fuente y la torre.',
      examples: ['Tornillos hexagonales/Phillips 6-32 UNC', 'Incluidos con cajas Corsair, NZXT o Fractal Design']
    },
    cpu_chip: {
      category: 'Procesador · Cómputo',
      viewer3d: 'cpu',
      description: 'El procesador (CPU) ejecuta las instrucciones del sistema operativo y las aplicaciones mediante múltiples núcleos físicos e hilos. Los procesadores actuales de escritorio usan formato LGA (contactos planos dorados debajo) e integran controlador de memoria DDR5 y carriles PCIe 4.0/5.0 directos.',
      examples: ['AMD Ryzen 5 7600X / Ryzen 7 9800X3D (AM5)', 'Intel Core Ultra 5 245K (LGA 1851)', 'Intel Core i5-14600K (LGA 1700)']
    },
    m2_ssd: {
      category: 'Almacenamiento NVMe',
      viewer3d: 'm2',
      description: 'Unidad de estado sólido ultracompacta (22 × 80 mm) que se pincha directamente en la placa base usando el protocolo NVMe sobre el bus PCI Express. Supera los 5.000–7.000 MB/s en PCIe 4.0 (y más de 12.000 MB/s en PCIe 5.0), siendo hasta 12 veces más rápida que un SSD SATA tradicional.',
      examples: ['Samsung 990 Pro 1 TB (PCIe 4.0)', 'WD Black SN850X 2 TB', 'Crucial T500 / T705 (PCIe 5.0)']
    },
    ram_1: {
      category: 'Memoria Principal · DDR5',
      viewer3d: 'ram',
      description: 'Memoria volátil de acceso aleatorio donde residen el sistema operativo y los programas activos. La generación DDR5 duplica los subcanales internos, reduce el voltaje a 1,1 V y alcanza frecuencias de 5600–6400 MT/s. Instalar dos módulos emparejados en las ranuras A2 y B2 activa el modo Dual Channel.',
      examples: ['Corsair Vengeance DDR5 32 GB (2×16) 6000 CL30', 'Kingston Fury Beast DDR5', 'G.Skill Trident Z5 Neo EXPO']
    },
    ram_2: {
      category: 'Memoria Principal · Dual Channel',
      viewer3d: 'ram',
      description: 'El segundo módulo DDR5 completa el par de doble canal (Dual Channel) al colocarse en la segunda ranura del mismo color (B2). Esto permite al controlador de memoria de la CPU leer y escribir en ambos módulos en paralelo, mejorando notablemente el rendimiento en juegos, edición y virtualización.',
      examples: ['Kit 2×16 GB DDR5-6000 (recomendado actual)', 'Kit 2×32 GB DDR5 para estaciones ASIR / virtualización']
    },
    thermal_paste: {
      category: 'Interfaz térmica',
      description: 'Compuesto térmico no conductor de la electricidad que rellena las imperfecciones microscópicas entre el IHS metálico de la CPU y la base del disipador. Basta una pequeña gota en el centro para expulsar el aire (mal conductor del calor) y bajar la temperatura en más de 20 °C.',
      examples: ['Arctic MX-6 (alta durabilidad)', 'Noctua NT-H2', 'Thermal Grizzly Kryonaut']
    },
    cpu_cooler: {
      category: 'Refrigeración CPU',
      viewer3d: 'cooler',
      description: 'Conjunto de radiador con aletas de aluminio, tubos de calor (heatpipes de cobre) y ventilador PWM encargado de disipar los 65–170 W de calor de la CPU. Debe atornillarse progresivamente en cruz para repartir la presión de forma uniforme sobre el procesador.',
      examples: ['Thermalright Peerless Assassin 120 SE', 'Noctua NH-U12A', 'Refrigeración líquida AIO Arctic Liquid Freezer III 240']
    },
    cpu_fan_cable: {
      category: 'Control PWM 4 pines',
      description: 'El conector PWM de 4 pines aporta +12 V, masa, lectura de revoluciones (tacómetro) y señal de control de velocidad. Conectarlo en CPU_FAN (y no en SYS_FAN) permite a la UEFI acelerar automáticamente el ventilador cuando sube la temperatura de la CPU.',
      examples: ['Conector PWM 4-pin estándar (compatible con 3-pin)', 'Curvas de ventilación configurables en UEFI']
    },
    io_shield: {
      category: 'Blindaje EMI · Panel trasero',
      description: 'Chapa metálica que cierra el hueco trasero de la torre alrededor de los puertos de la placa base. Protege frente a interferencias electromagnéticas (EMI), evita la entrada de polvo y sirve de guía física. En placas modernas de gama media-alta suele venir preinstalada.',
      examples: ['I/O Shield independiente (gama entrada/media)', 'I/O Shield preinstalado integrado (ASUS TUF / MSI MAG)']
    },
    mobo_install: {
      category: 'Placa Base · Plataforma ATX',
      viewer3d: 'mobo',
      description: 'Circuito impreso multicapa que une todos los componentes mediante líneas PCIe, chipset, reguladores de voltaje VRM para la CPU, audio integrado, red Gigabit/2.5GbE y firmware UEFI. Debe apoyarse siempre sobre los separadores de latón (standoffs) para evitar cortocircuitos con la chapa.',
      examples: ['ASUS TUF Gaming B650-PLUS WiFi (AM5)', 'MSI MAG B760 Tomahawk WiFi (LGA 1700)', 'Gigabyte B850 AORUS Elite']
    },
    mobo_screws: {
      category: 'Fijación y masa ATX',
      description: 'Tornillos de rosca fina (M3) que fijan la placa base a los 9 separadores de latón del formato ATX. Aportan rigidez mecánica para soportar el disipador y la gráfica, además de conectar a masa los anillos metálicos alrededor de cada orificio.',
      examples: ['Tornillos M3×5 mm (estándar placa ATX)', 'Separadores hexagonales de latón de 6,5 mm']
    },
    ssd_sata: {
      category: 'Disco Duro / SSD SATA 2.5"',
      viewer3d: 'ssd',
      description: 'Unidad de almacenamiento en estado sólido (o disco duro mecánico HDD en equipos de gran archivo) conectada mediante la interfaz SATA III (6 Gbps, ~550 MB/s reales). Al no tener platos giratorios ni cabezales mecánicos, el SSD SATA es silencioso, resistente a golpes y muy fiable como segundo disco.',
      examples: ['Samsung 870 EVO 1 TB (SSD 2.5" SATA)', 'Crucial MX500 / BX500 (SSD SATA)', 'Seagate BarraCuda / WD Blue 2 TB (HDD 3.5" SATA)']
    },
    ssd_screws: {
      category: 'Fijación almacenamiento',
      description: 'Cuatro tornillos M3 de perfil bajo que fijan el SSD de 2.5" a la bandeja lateral de la torre, evitando que los cables SATA tiren de la unidad o la suelten al trasladar el equipo.',
      examples: ['Tornillos M3 para SSD 2.5" y unidades ópticas', 'Bandejas tool-less en torres modernas']
    },
    gpu_card: {
      category: 'Tarjeta Gráfica · PCIe x16',
      viewer3d: 'gpu',
      description: 'Procesador gráfico dedicado (GPU) con memoria de vídeo VRAM GDDR6/GDDR7 ultrarrápida y miles de núcleos paralelos. Además de mover videojuegos y monitores 4K, acelera edición de vídeo, diseño CAD 3D e inteligencia artificial local. Se instala siempre en la ranura PCIe x16 superior.',
      examples: ['NVIDIA GeForce RTX 4060 / RTX 5070', 'AMD Radeon RX 7700 XT / RX 9070', 'Intel Arc B580 12 GB']
    },
    gpu_screw: {
      category: 'Soporte PCIe trasero',
      description: 'Fija el soporte metálico (bracket) de la tarjeta gráfica al chasis. En tarjetas modernas pesadas de doble o triple ventilador es fundamental apretarlo bien (e incluso usar soporte anti-sag) para no doblar la ranura PCIe x16.',
      examples: ['Tornillos 6-32 o tornillos moleteados (thumbscrews)', 'Soportes anti-sag en GPUs de 3 ventiladores']
    },
    cable_atx24: {
      category: 'Alimentación principal',
      viewer3d: 'connectors',
      description: 'Conector ATX de 24 pines (20+4) que alimenta la placa base, ranuras RAM, M.2 y puertos USB. Lleva una pestaña de bloqueo lateral que debe encajar hasta oír clic; es el conector que mayor firmeza requiere al insertarse.',
      examples: ['Conector ATX 24-pin estándar desde ATX 2.0 hasta ATX 3.1', 'Cables mallados individuales en fuentes modulares']
    },
    cable_eps8: {
      category: 'Alimentación CPU · +12V',
      viewer3d: 'connectors',
      description: 'Cable EPS de 8 pines (divisible en 4+4) que alimenta exclusivamente la etapa de potencia (VRM) del procesador. ¡Cuidado en taller!: aunque tiene 8 pines como el PCIe de la gráfica, su patillaje es distinto y nunca deben intercambiarse.',
      examples: ['EPS 12V 4+4 pines (rotulado "CPU")', 'Doble EPS 8+8 pines en placas de gama alta']
    },
    cable_pcie8: {
      category: 'Alimentación GPU · +12V',
      viewer3d: 'connectors',
      description: 'Aporta energía directa adicional (+150 W por cable de 8 pines) a la tarjeta gráfica más allá de los 75 W que entrega la ranura PCIe x16. En GPUs modernas de gama media-alta también se utiliza el nuevo conector compacto 12V-2x6 (16 pines).',
      examples: ['PCIe 6+2 pines (rotulado "PCIe" o "VGA")', 'Conector 12V-2x6 / 12VHPWR en RTX 4070/5070+']
    },
    cable_sata_pwr: {
      category: 'Alimentación SATA (15 pines)',
      description: 'Suministra +3,3 V, +5 V y +12 V desde la fuente de alimentación hasta unidades SSD 2.5", discos duros HDD 3.5" o controladores RGB/ventiladores. Su guía en forma de "L" impide conectarlo invertido.',
      examples: ['Conector SATA Power 15 pines en L', 'Múltiples tomas en cadena por cable modular']
    },
    cable_sata_data: {
      category: 'Bus de Datos SATA III',
      description: 'Enlaza el puerto SATA de la placa base con el conector de 7 pines del SSD/HDD a una velocidad teórica de 6 Gbps. Muchos cables actuales incorporan un pequeño clip metálico de retención para evitar desconexiones accidentales.',
      examples: ['Cable SATA III 6 Gbps recto o acodado a 90°', 'Con clip de seguridad metálico']
    },
    cable_sys_fan: {
      category: 'Refrigeración de Chasis',
      description: 'Conecta el ventilador trasero de extracción de la torre a un cabezal SYS_FAN / CHA_FAN de la placa base para expulsar el aire caliente del interior y regular su sonoridad según la temperatura del sistema.',
      examples: ['Ventiladores 120 mm PWM (Noctua NF-A12x25, Arctic P12)', 'Hubs PWM en torres gaming actuales']
    },
    cable_usb3: {
      category: 'Panel Frontal · USB 3.2',
      description: 'Conector azul interno de 19 pines que da servicio a los puertos USB-A frontales de alta velocidad (5 Gbps). Sus pines son muy delgados y se doblan con facilidad: alinea siempre la muesca guía y presiona completamente recto.',
      examples: ['Header interno USB 3.2 Gen 1 (19 pines)', 'Header USB-C frontal Tipo-E (10/20 Gbps) en cajas recientes']
    },
    cable_hd_audio: {
      category: 'Panel Frontal · Audio',
      description: 'Conecta las tomas frontales de auriculares y micrófono de la torre al códec de sonido integrado de la placa base (normalmente en la esquina inferior izquierda). Cuenta con un pin ciego (posición 8) que impide insertarlo al revés.',
      examples: ['Estándar Intel HD Audio (Azalia, 9 pines)', 'Códecs modernos Realtek ALC897 / ALC1220 / ALC4080']
    },
    cable_fpanel: {
      category: 'Panel Frontal · JFP1',
      description: 'Agrupa los cables del botón de encendido (PWR_SW), reinicio (RST_SW) y luces indicadoras de encendido y actividad de disco (PWR_LED y HDD_LED). Los LEDs son diodos y tienen polaridad (+/−), mientras que los botones son interruptores sin polaridad.',
      examples: ['Cabezal estándar Intel JFP1 de 9 pines', 'Conector unificado F_PANEL en cajas NZXT / Corsair modernas']
    },
    side_panel: {
      category: 'Cierre y Flujo de Aire',
      description: 'Panel lateral de cristal templado que cierra el chasis para canalizar correctamente el túnel de aire (entrada frontal → salida trasera) y proteger los componentes frente a polvo y contactos accidentales.',
      examples: ['Cristal templado ahumado 4 mm', 'Paneles con bisagra magnética o tornillos moleteados']
    },
    panel_screws: {
      category: 'Tornillos moleteados',
      description: 'Cuatro tornillos con arandela de goma protectora que sujetan el cristal templado al chasis sin transmitir tensión directa al vidrio.',
      examples: ['Thumbscrews con arandela antivibración', 'Apriete manual suave sin destornillador eléctrico']
    },
    ext_display: {
      category: 'Vídeo Digital · DisplayPort / HDMI',
      description: 'Transmite señal digital de vídeo de alta resolución y frecuencia de refresco (144 Hz / 240 Hz, 4K) y audio al monitor. Cuando el equipo monta GPU dedicada, debe enchufarse siempre en las salidas inferiores de la gráfica, nunca en la placa base.',
      examples: ['DisplayPort 1.4 / 2.1 (preferido en monitores PC)', 'HDMI 2.1 (monitores y TV 4K 120 Hz)']
    },
    ext_usb: {
      category: 'Periféricos · USB-A / USB-C',
      description: 'Conecta teclado, ratón y otros dispositivos externos al panel I/O trasero de la placa base. Los puertos azules/rojos indican USB 3.2 de mayor velocidad; teclado y ratón funcionan perfectamente en cualquier puerto USB-A.',
      examples: ['USB 2.0 (negro) para periféricos básicos', 'USB 3.2 Gen 2 (rojo/azul) y USB-C (10–40 Gbps)']
    },
    ext_ethernet: {
      category: 'Red Cableada · RJ-45',
      description: 'Enlace de red local por cable de par trenzado (Cat5e/Cat6/Cat6a) con menor latencia y mayor estabilidad que el Wi-Fi. Las placas actuales integran interfaces de 1 Gbps o 2,5 Gbps.',
      examples: ['Cable Cat6 UTP/FTP (hasta 10 Gbps en distancias cortas)', 'Controladores Realtek 2.5GbE / Intel I226-V']
    },
    ext_power: {
      category: 'Acometida Eléctrica · IEC C13',
      description: 'Cable tripolar con toma de tierra que conecta la fuente de alimentación a la red eléctrica (230 V AC). Como norma básica de seguridad en taller, se enchufa el último (con el interruptor de la fuente en 0) y se desconecta el primero al abrir un PC.',
      examples: ['Cable Schuko a IEC C13 con toma de tierra', 'Conectado idealmente a regleta con protección o SAI (UPS)']
    }
  };
})(window);
