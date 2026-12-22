/**
 * ============================================================================
 * js/explore.js — Modo EXPLORAR (banco interactivo de 12 fichas hardware)
 * ============================================================================
 * Implementa el modo de estudio libre del simulador dentro de `#explore-layer`:
 *  - Catálogo `EXPLORE_ITEMS` (12 fichas: Placa Base, CPU, RAM DDR5, SSD M.2,
 *    Disipador, Fuente PSU, GPU, SSD SATA, Torre ATX, Panel Trasero, Cables
 *    Internos y Firmware UEFI/BIOS).
 *  - Puntos interactivos numerados (`hotspots`) con coordenadas en % sobre la
 *    imagen o diagrama, guía especial de lectura de etiquetas RAM (`labelGuide`),
 *    rotación/zoom 2D, enlace al Visor 3D 360° (`viewer3d`) y mini-quiz por ficha.
 *
 * Dependencias: `PCSim.CABLE_ICONS` (`phases.js`), `PCSim.Audio` (`audio.js`)
 * y opcionalmente `PCSim.Viewer3D` (`viewer3d.js`).
 *
 * API pública (`window.PCSim.Explore`):
 *  - `ITEMS`: catálogo de las 12 fichas.
 *  - `createInitialState()`: estado inicial (ficha seleccionada, visitadas, quiz).
 *  - `render(state, callbacks)`: pinta la vista visual + panel técnico y eventos.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /**
   * Catálogo de 12 fichas interactivas.
   * Propiedades notables:
   *  - `isFullScene`: la imagen es un escenario 16:9 completo (sin rotación 2D).
   *  - `isUefiDiagram`: sustituye la imagen por un diagrama modular HTML de 4 bloques.
   *  - `labelGuide`: bloque educativo adicional (usado en RAM DDR5 para leer pegatinas).
   *  - `viewer3d`: clave del modelo en `PCSim.Viewer3D.MODELS` si tiene maqueta 3D.
   */
  const EXPLORE_ITEMS = [
    {
      id: 'exp_mobo',
      viewer3d: 'mobo',
      examples: ['ASUS TUF Gaming B650-PLUS WiFi', 'MSI MAG B760 Tomahawk', 'Gigabyte B850 AORUS Elite'],
      title: 'Placa Base ATX (Mapa interactivo)',
      shortTitle: 'Placa Base',
      category: 'Arquitectura',
      thumb: 'assets/parts/motherboard.png',
      stageImg: 'assets/stages/stage_motherboard_top.jpg',
      isFullScene: true,
      summary: 'Es el circuito impreso principal (PCB) que interconecta e intercomunica todos los componentes del PC mediante buses de datos, líneas de alimentación y el chipset.',
      specs: [
        ['Factor de forma', 'ATX estándar (305 × 244 mm)'],
        ['Socket / Chipset', 'Socket LGA moderno + Chipset con disipador'],
        ['Memoria', '4 × DIMM DDR5 (soporte Dual Channel)'],
        ['Expansión', 'PCIe x16 reforzada + ranuras M.2 NVMe + SATA']
      ],
      tips: [
        'Manipúlala siempre sujetándola por los bordes, nunca por los disipadores ni tocando pines del socket.',
        'Instala CPU, RAM, M.2 y disipador fuera de la caja (sobre la mesa antiestática) antes de atornillarla.'
      ],
      hotspots: [
        { num: 1, x: 50.6, y: 36.2, title: 'Socket CPU LGA', desc: 'Aloja el procesador. Los pines están en la placa base y son extremadamente delicados: nunca los toques y alinea siempre el triángulo dorado del Pin 1.' },
        { num: 2, x: 62.2, y: 35.0, title: 'Ranuras RAM DDR5 (A1, A2, B1, B2)', desc: '4 zócalos verticales con muesca anti-error. Para activar el doble canal (Dual Channel) con 2 módulos, se utilizan las ranuras A2 y B2 (las de color gris).' },
        { num: 3, x: 44.5, y: 53.5, title: 'Ranura M.2 NVMe (PCIe 4.0)', desc: 'Conector directo a líneas PCIe de la CPU para unidades SSD ultrarrápidas (hasta 7.000 MB/s), evitando los cables y el cuello de botella SATA.' },
        { num: 4, x: 46.2, y: 63.0, title: 'Ranura PCIe x16 Reforzada', desc: 'La ranura superior está blindada en acero para soportar el peso de la tarjeta gráfica y ofrece 16 carriles PCIe directos al procesador.' },
        { num: 5, x: 39.8, y: 11.5, title: 'Conector EPS / CPU_PWR (8 pines)', desc: 'Suministra energía +12V dedicada al circuito VRM del procesador. Nunca lo confundas con el conector PCIe 6+2 de la gráfica.' },
        { num: 6, x: 70.0, y: 35.8, title: 'Conector Principal ATX 24 pines', desc: 'Alimentación general de la placa base, chipset, ranuras y periféricos (+12V, +5V, +3.3V y señal de encendido PS_ON).' },
        { num: 7, x: 70.0, y: 50.0, title: 'Cabezal interno USB 3.0 (19 pines)', desc: 'Conecta los puertos USB 3.x frontales de la caja. Tiene muesca guía y pines finos: insértalo recto para no doblarlos.' },
        { num: 8, x: 70.2, y: 76.0, title: 'Puertos SATA III (6 Gbps)', desc: 'Conectores de datos en forma de "L" para unidades SSD de 2.5" o discos duros mecánicos HDD de 3.5".' },
        { num: 9, x: 67.5, y: 89.8, title: 'Cabezal Panel Frontal (F_PANEL / JFP1)', desc: 'Agrupa los pines del botón de encendido (PWR_SW), reset (RST_SW) y LEDs (PWR_LED y HDD_LED, estos últimos con polaridad +/−).' }
      ],
      quiz: {
        q: '¿Qué pareja de ranuras debes usar con 2 módulos de RAM para activar Dual Channel en esta placa?',
        options: ['A1 y A2 (juntas)', 'A2 y B2 (alternas grises)', 'B1 y B2 (las de la derecha)'],
        correct: 1,
        explain: 'Las ranuras A2 y B2 pertenecen a canales de memoria distintos (Canal A y Canal B), duplicando el ancho de banda de memoria.'
      }
    },
    {
      id: 'exp_cpu',
      viewer3d: 'cpu',
      examples: ['AMD Ryzen 5 7600X / Ryzen 7 9800X3D', 'Intel Core Ultra 5 245K', 'Intel Core i5-14600K'],
      title: 'Procesador (CPU)',
      shortTitle: 'CPU',
      category: 'Cómputo',
      thumb: 'assets/parts/cpu.png',
      stageImg: 'assets/parts/cpu.png',
      summary: 'Es el cerebro del ordenador: interpreta y ejecuta las instrucciones del sistema operativo y las aplicaciones a miles de millones de ciclos por segundo.',
      specs: [
        ['Encapsulado', 'LGA (Land Grid Array — contactos planos en la CPU)'],
        ['Disipación', 'IHS metálico niquelado (Integrated Heat Spreader)'],
        ['Extensiones', '64 bits, SMT/Hyper-Threading, VT-x / AMD-V'],
        ['Seguridad montaje', 'Triángulo dorado indicador de Pin 1 + muescas laterales']
      ],
      tips: [
        'No hagas presión hacia abajo al colocarla: debe caer por su propio peso al coincidir el triángulo dorado y las muescas.',
        'La palanca metálica del socket requiere cierta firmeza al cerrarse; es normal siempre que la CPU esté bien asentada.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 48, title: 'IHS (Integrated Heat Spreader)', desc: 'Cubierta metálica que protege el silicio interno (die) y reparte el calor hacia la pasta térmica y el disipador.' },
        { num: 2, x: 24, y: 78, title: 'Triángulo Dorado (Indicador Pin 1)', desc: 'Marca de alineación obligatoria que debe coincidir con la marca equivalente en la esquina del socket de la placa base.' },
        { num: 3, x: 22, y: 42, title: 'Muescas mecánicas de posicionamiento', desc: 'Rebajes laterales en el sustrato verde que impiden físicamente encajar el procesador al revés si no se fuerza.' }
      ],
      quiz: {
        q: '¿Para qué sirve el pequeño triángulo dorado en una esquina del procesador?',
        options: ['Para indicar la orientación del Pin 1 con el socket', 'Es un sensor de temperatura', 'Sirve para descargar electricidad estática'],
        correct: 0,
        explain: 'El triángulo dorado marca la esquina de referencia (Pin 1) para alinear correctamente la CPU en el socket.'
      }
    },
    {
      id: 'exp_ram',
      viewer3d: 'ram',
      examples: ['Corsair Vengeance DDR5 32 GB 6000 CL30', 'Kingston Fury Beast DDR5', 'G.Skill Trident Z5 Neo'],
      title: 'Memoria RAM DDR5',
      shortTitle: 'RAM DDR5',
      category: 'Memoria',
      thumb: 'assets/parts/ram.png?v=2',
      stageImg: 'assets/parts/ram.png?v=2',
      summary: 'Memoria volátil de acceso aleatorio y altísima velocidad donde se cargan el sistema operativo y los programas en ejecución. Saber leer su etiqueta técnica es esencial para verificar compatibilidad con la placa base.',
      specs: [
        ['Tipo / Pines', 'DIMM DDR5 de 288 contactos dorados'],
        ['Voltaje típico', '1,1 V (JEDEC base) · 1,25–1,40 V (perfil XMP/EXPO)'],
        ['Ancho de banda', 'Doble canal (Dual Channel) · PC5-48000 ≈ 48 GB/s por canal'],
        ['Perfiles', 'Intel XMP 3.0 / AMD EXPO configurables en UEFI']
      ],
      labelGuide: {
        sampleCode: '32GB (2×16GB)  ·  DDR5-6000 (PC5-48000)  ·  CL30-36-36-76  ·  1.35V (1.1V JEDEC)  ·  UDIMM Non-ECC',
        items: [
          ['Tipo (DDR5 / PC5)', 'Generación de memoria. DDR4 (PC4) y DDR5 (PC5) NO son intercambiables (muesca y voltaje distintos).'],
          ['Capacidad (2×16GB)', 'Indica un kit emparejado de 2 módulos de 16 GB (32 GB totales) preparado para Dual Channel.'],
          ['Frecuencia (6000 MT/s)', 'Velocidad de transferencias por segundo. El código PC5-48000 sale de multiplicar 6000 × 8 bytes = 48.000 MB/s teóricos.'],
          ['Latencias (CL30-36-36-76)', 'Ciclos de reloj que tarda en responder (CAS Latency = CL30). A igual frecuencia, menor CL significa menor retardo y mayor rendimiento.'],
          ['Voltaje (1,1 V / 1,35 V)', '1,1 V es el estándar JEDEC al arrancar por primera vez; 1,35 V se aplica al activar el perfil XMP/EXPO en la UEFI.'],
          ['Formato y ECC', 'UDIMM = escritorio normal (SO-DIMM = portátil). Non-ECC es estándar en PC doméstico; ECC (corrección de errores) se usa en servidores ASIR.']
        ]
      },
      tips: [
        'Comprueba siempre la posición de la muesca inferior antes de presionar; DDR4 y DDR5 tienen la muesca en distinta posición y NO son compatibles.',
        'Presiona firmemente en ambos extremos hasta escuchar el clic de las pestañas laterales.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 38, title: 'Disipador de aluminio (Heatspreader)', desc: 'Ayuda a disipar el calor de los chips DRAM y del chip regulador de voltaje (PMIC) integrado en DDR5.' },
        { num: 2, x: 53, y: 69, title: 'Muesca descentrada anti-error', desc: 'Impide insertar el módulo al revés o colocar una memoria de distinta generación (DDR3/DDR4/DDR5) en una ranura incompatible.' },
        { num: 3, x: 30, y: 69, title: 'Contactos dorados (288 pines)', desc: 'No los toques con los dedos para evitar grasa u oxidación que provoquen falsos contactos y fallos de POST.' }
      ],
      quiz: {
        q: '¿Se puede instalar un módulo DDR4 en una placa base diseñada para DDR5?',
        options: ['Sí, funcionará más lento', 'No, tienen distinta muesca física, voltaje y arquitectura', 'Sí, si se activa en la UEFI'],
        correct: 1,
        explain: 'Cada generación DDR tiene la muesca en un punto distinto y especificaciones eléctricas incompatibles.'
      }
    },
    {
      id: 'exp_m2',
      viewer3d: 'm2',
      examples: ['Samsung 990 Pro 1 TB (PCIe 4.0)', 'WD Black SN850X', 'Crucial T500 / T705'],
      title: 'SSD M.2 NVMe (PCIe 4.0)',
      shortTitle: 'SSD M.2',
      category: 'Almacenamiento',
      thumb: 'assets/parts/m2_ssd.png',
      stageImg: 'assets/parts/m2_ssd.png',
      summary: 'Unidad de estado sólido ultracompacta que se conecta directamente a la placa base mediante el protocolo NVMe sobre el bus PCI Express, multiplicando la velocidad de un SSD SATA.',
      specs: [
        ['Factor de forma', 'M.2 2280 (22 mm de ancho × 80 mm de largo)'],
        ['Protocolo / Bus', 'NVMe sobre PCIe 4.0 x4 (hasta ~7.000 MB/s)'],
        ['Conector', 'M-Key (una muesca en el extremo derecho)'],
        ['Fijación', 'Inserción a ~30° + microtornillo en el separador']
      ],
      tips: [
        'Insértalo con una inclinación de unos 20–30° en el conector, bájalo suavemente hasta el poste separador y fija el tornillo sin apretar en exceso.',
        'Ideal para instalar el sistema operativo y aplicaciones principales.'
      ],
      hotspots: [
        { num: 1, x: 84, y: 50, title: 'Conector M-Key (PCIe x4)', desc: 'Proporciona hasta 4 carriles PCI Express de alta velocidad y alimentación directa sin necesidad de cables.' },
        { num: 2, x: 40, y: 50, title: 'Memorias NAND Flash + Controlador', desc: 'Almacenan los datos de forma no volátil (permanecen al apagar el equipo) gestionados por el controlador NVMe.' },
        { num: 3, x: 16, y: 50, title: 'Muesca semicircular de tornillo', desc: 'Apoya sobre el separador de la placa base para sujetar el SSD paralelo al PCB mediante un microtornillo o cierre rápido.' }
      ],
      quiz: {
        q: '¿Qué significan los números "2280" en un SSD M.2 2280?',
        options: ['2280 MB/s de lectura', '22 mm de ancho por 80 mm de largo', '2280 GB de capacidad'],
        correct: 1,
        explain: 'En el estándar M.2, los dos primeros dígitos son el ancho (22 mm) y los dos últimos la longitud (80 mm).'
      }
    },
    {
      id: 'exp_cooler',
      viewer3d: 'cooler',
      examples: ['Thermalright Peerless Assassin 120 SE', 'Noctua NH-U12A', 'Arctic Liquid Freezer III 240'],
      title: 'Disipador CPU y Pasta Térmica',
      shortTitle: 'Disipador',
      category: 'Refrigeración',
      thumb: 'assets/parts/cooler.png',
      stageImg: 'assets/parts/cooler.png',
      summary: 'Extrae el calor generado por el procesador hacia el aire interior de la caja. Sin disipador o sin pasta térmica, la CPU alcanzaría 100 °C en segundos y se apagaría por protección térmica.',
      specs: [
        ['Conector', 'PWM de 4 pines conectado obligatoriamente a CPU_FAN'],
        ['Control RPM', 'Regulación automática por temperatura desde la UEFI'],
        ['Interfaz térmica', 'Pasta térmica (rellena microimperfecciones metal-metal)'],
        ['Anclaje', 'Apriete progresivo en cruz para reparto uniforme']
      ],
      tips: [
        'Aplica una pequeña gota (tamaño de un grano de arroz o guisante pequeño) en el centro del IHS; la presión del disipador la extenderá.',
        'Si olvidas enchufar el cable en CPU_FAN, la placa mostrará el aviso "CPU Fan Error" al arrancar.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 50, title: 'Ventilador PWM (4 pines)', desc: 'El 4º pin permite a la placa base modular la velocidad de giro (RPM) dinámicamente según la temperatura de la CPU.' },
        { num: 2, x: 24, y: 50, title: 'Aletas de aluminio del radiador', desc: 'Multiplican la superficie de contacto con el aire para disipar rápidamente el calor conducido desde la base.' },
        { num: 3, x: 76, y: 68, title: 'Cable trenzado hacia CPU_FAN', desc: 'Debe quedar recogido sin rozar las aspas y conectado al cabezal CPU_FAN (no a SYS_FAN).' }
      ],
      quiz: {
        q: '¿Cuál es la función real de la pasta térmica entre la CPU y el disipador?',
        options: ['Pegar ambos metales para que no se muevan', 'Eliminar las bolsas de aire microscópicas y mejorar la conducción de calor', 'Aislar eléctricamente el procesador'],
        correct: 1,
        explain: 'El aire es un mal conductor térmico; la pasta rellena las micro-rugosidades entre el IHS y la base del disipador.'
      }
    },
    {
      id: 'exp_psu',
      viewer3d: 'psu',
      examples: ['Corsair RM850e (ATX 3.1, 80+ Gold)', 'Seasonic Focus GX-750', 'be quiet! Pure Power 12 M'],
      title: 'Fuente de Alimentación (PSU)',
      shortTitle: 'Fuente PSU',
      category: 'Energía',
      thumb: 'assets/parts/psu.png?v=2',
      stageImg: 'assets/parts/psu.png?v=2',
      summary: 'Convierte la corriente alterna (AC 230 V) de la red eléctrica en tensiones continuas estabilizadas (+12 V, +5 V y +3,3 V) con protecciones frente a sobrecargas y cortocircuitos.',
      specs: [
        ['Formato', 'ATX modular (solo conectas los cables que necesitas)'],
        ['Eficiencia', 'Certificación 80 Plus (Bronze / Gold / Platinum)'],
        ['Raíl principal', '+12 V alimenta CPU, GPU y motores/ventiladores'],
        ['Seguridad', 'Interruptor trasero I/O + toma con tierra IEC C14']
      ],
      tips: [
        'En cajas modernas con filtro antipolvo inferior, el ventilador de la fuente se orienta hacia abajo para tomar aire fresco del exterior.',
        'Nunca abras una fuente de alimentación: sus condensadores internos almacenan cargas peligrosas incluso desenchufada.'
      ],
      hotspots: [
        { num: 1, x: 76, y: 44, title: 'Panel de conectores modulares', desc: 'Queda mirando hacia el interior derecho de la torre y permite conectar únicamente los cables necesarios (ATX 24p, CPU EPS, PCIe GPU, SATA).' },
        { num: 2, x: 16, y: 52, title: 'Rejilla trasera, toma AC e interruptor I/O', desc: 'Queda accesible desde la parte trasera izquierda del chasis. La posición "0" corta el paso eléctrico y "I" habilita la alimentación.' },
        { num: 3, x: 48, y: 74, title: 'Orientación de toma de aire (ventilador)', desc: 'Colocada en la parte inferior con el ventilador hacia la rejilla filtrada crea un circuito térmico independiente del resto del PC.' }
      ],
      quiz: {
        q: '¿Qué dos conectores de 8 pines de la fuente NO deben intercambiarse nunca?',
        options: ['SATA y USB', 'CPU EPS (4+4 pines) y GPU PCIe (6+2 pines)', 'Audio y Ethernet'],
        correct: 1,
        explain: 'Aunque ambos tienen 8 pines, su distribución de +12V y masa (GND) es distinta y forzarlos puede dañar placa o gráfica.'
      }
    },
    {
      id: 'exp_gpu',
      viewer3d: 'gpu',
      examples: ['NVIDIA GeForce RTX 4060 / RTX 5070', 'AMD Radeon RX 7700 XT / RX 9070', 'Intel Arc B580'],
      title: 'Tarjeta Gráfica Dedicada (GPU)',
      shortTitle: 'GPU PCIe',
      category: 'Gráficos',
      thumb: 'assets/parts/gpu.png',
      stageImg: 'assets/parts/gpu.png',
      summary: 'Unidad de procesamiento gráfico especializada en cálculos masivamente paralelos: renderizado 3D, vídeo, diseño CAD, aceleración multimedia e inteligencia artificial.',
      specs: [
        ['Interfaz', 'PCI Express x16 (ranura superior más cercana a la CPU)'],
        ['Alimentación', 'Hasta 75 W por slot PCIe + cable auxiliar PCIe 6+2 pines'],
        ['Salidas vídeo', 'DisplayPort y HDMI en su propio soporte trasero'],
        ['Refrigeración', 'Sistema propio de doble ventilador y radiador']
      ],
      tips: [
        'Error clásico en aula: si instalas GPU dedicada, el monitor SIEMPRE se enchufa a las salidas de la GPU, no a las de la placa base.',
        'Atornilla siempre su soporte metálico al chasis para evitar que el peso doble la ranura PCIe.'
      ],
      hotspots: [
        { num: 1, x: 20, y: 52, title: 'Bracket trasero con salidas DisplayPort/HDMI', desc: 'Queda accesible por la parte trasera de la torre; aquí es donde debe conectarse el cable del monitor.' },
        { num: 2, x: 46, y: 76, title: 'Conector borde PCI Express x16', desc: 'Se encaja en la ranura PCIe x16 principal hasta que la pestaña derecha de bloqueo hace clic.' },
        { num: 3, x: 64, y: 48, title: 'Ventiladores de refrigeración dedicada', desc: 'Refrigeran el chip gráfico (GPU) y los módulos de memoria de vídeo (VRAM GDDR6).' }
      ],
      quiz: {
        q: 'Si el equipo tiene tarjeta gráfica dedicada pero enchufas el monitor al HDMI de la placa base, ¿qué suele pasar?',
        options: ['La gráfica dedicada funcionará el doble de rápido', 'No habrá señal de vídeo (o no usarás la GPU dedicada)', 'Se quema el monitor'],
        correct: 1,
        explain: 'Al instalar una GPU dedicada, la salida de vídeo principal pasa a ser la de la tarjeta gráfica.'
      }
    },
    {
      id: 'exp_ssd_sata',
      viewer3d: 'ssd',
      examples: ['Samsung 870 EVO 1 TB', 'Crucial MX500', 'Seagate BarraCuda / WD Blue (HDD 3.5")'],
      title: 'Unidad SSD SATA 2.5"',
      shortTitle: 'SSD SATA',
      category: 'Almacenamiento',
      thumb: 'assets/parts/ssd_sata.png',
      stageImg: 'assets/parts/ssd_sata.png',
      summary: 'Unidad de almacenamiento en estado sólido en formato clásico de 2.5 pulgadas. Más lenta que un M.2 NVMe (limitada por SATA III a ~550 MB/s), pero mucho más rápida, silenciosa y resistente que un HDD mecánico.',
      specs: [
        ['Factor de forma', '2.5 pulgadas (7 mm de grosor)'],
        ['Interfaz', 'SATA III (6 Gbps · ~550 MB/s reales)'],
        ['Conexiones', '2 cables: Datos SATA (placa) + Alimentación SATA (PSU)'],
        ['Uso habitual', 'Almacenamiento secundario, copias o actualización de PCs antiguos']
      ],
      tips: [
        'Recuerda conectar AMBOS cables: el fino de datos hacia la placa base y el ancho de alimentación desde la fuente.',
        'Los conectores SATA tienen forma de "L" para impedir que se conecten al revés.'
      ],
      hotspots: [
        { num: 1, x: 50, y: 50, title: 'Carcasa de 2.5" sin partes móviles', desc: 'A diferencia de un disco duro mecánico (HDD), resiste vibraciones y no tiene platos giratorios ni cabezales.' },
        { num: 2, x: 26, y: 74, title: 'Orificios de montaje estandarizados', desc: 'Permiten atornillar la unidad en bandejas verticales u horizontales de la torre.' }
      ],
      quiz: {
        q: '¿Cuántos cables necesita una unidad SSD SATA de 2.5" para funcionar?',
        options: ['Ninguno, va pinchada en la placa', 'Uno solo (datos y energía juntos)', 'Dos: cable de datos SATA a la placa y cable de alimentación SATA desde la fuente'],
        correct: 2,
        explain: 'A diferencia de M.2, las unidades SATA requieren cable de datos hacia la placa base y cable de alimentación desde la PSU.'
      }
    },
    {
      id: 'exp_case',
      title: 'Torre ATX y Flujo de Aire',
      shortTitle: 'Torre ATX',
      category: 'Chasis',
      thumb: 'assets/parts/side_panel.png',
      stageImg: 'assets/stages/stage_case_interior.jpg',
      isFullScene: true,
      summary: 'El chasis protege los componentes, proporciona puesta a tierra estructural, organiza el cableado y canaliza el flujo de aire frío hacia los componentes calientes.',
      specs: [
        ['Formato', 'Semitorre ATX (Mid-Tower)'],
        ['Separadores', 'Standoffs de latón (evitan cortocircuitos con la chapa)'],
        ['Flujo de aire', 'Entrada frontal fresca → salida trasera/superior caliente'],
        ['Compartimento PSU', 'Cubierta inferior (PSU shroud) para ocultar cables']
      ],
      tips: [
        'Verifica que solo estén puestos los separadores (standoffs) que coinciden con los orificios de tu placa; un separador sobrante debajo del PCB provoca un cortocircuito.',
        'Usa los pasacables de goma para pasar los cables por detrás de la bandeja y no obstruir el aire.'
      ],
      hotspots: [
        { num: 1, x: 30.8, y: 29.0, title: 'Ventilador trasero de extracción (SYS_FAN)', desc: 'Expulsa el aire caliente acumulado alrededor de la CPU y los VRM hacia la parte trasera.' },
        { num: 2, x: 47.4, y: 46.2, title: 'Bandeja con separadores de latón (Standoffs)', desc: 'Mantienen la placa base elevada unos milímetros sobre el acero del chasis para que las soldaduras traseras no hagan cortocircuito.' },
        { num: 3, x: 56.2, y: 44.0, title: 'Pasacables con goma protectora', desc: 'Permiten enrutar ATX 24p, USB 3.0 y SATA por la parte trasera, dejando un interior limpio y bien ventilado.' },
        { num: 4, x: 61.5, y: 35.0, title: 'Soporte vertical para SSD 2.5"', desc: 'Aprovecha la pared interior para montar discos SATA de 2.5" sin ocupar espacio de la gráfica.' },
        { num: 5, x: 36.2, y: 81.5, title: 'Compartimento inferior PSU (Shroud)', desc: 'Aísla térmicamente la fuente de alimentación y oculta el manojo de cables sobrantes.' }
      ],
      quiz: {
        q: '¿Por qué es imprescindible montar la placa base sobre los separadores de latón (standoffs)?',
        options: ['Para que la placa haga contacto eléctrico directo con la chapa', 'Para evitar que las soldaduras traseras toquen la chapa y provoquen un cortocircuito', 'Solo por estética'],
        correct: 1,
        explain: 'Sin separadores, los puntos de soldadura traseros del PCB harían cortocircuito contra el chasis metálico.'
      }
    },
    {
      id: 'exp_rear',
      title: 'Panel Trasero I/O y Periféricos',
      shortTitle: 'Panel Trasero',
      category: 'Conectividad',
      thumb: 'assets/parts/cable_dp.png',
      stageImg: 'assets/stages/stage_case_rear.jpg',
      isFullScene: true,
      summary: 'Agrupa todas las interfaces externas del ordenador: periféricos de entrada/salida, red cableada, salidas de vídeo de la GPU dedicada y acometida eléctrica principal.',
      specs: [
        ['Vídeo GPU', 'DisplayPort / HDMI (salidas principales con GPU dedicada)'],
        ['Periféricos', 'USB-A / USB-C para teclado, ratón y almacenamiento externo'],
        ['Red', 'Puerto RJ-45 Gigabit Ethernet (hasta 1/2.5 Gbps)'],
        ['Energía', 'Conector IEC C14 + interruptor basculante I/O']
      ],
      tips: [
        'Conecta el cable de alimentación AC siempre en último lugar, tras haber enchufado monitor, USB y Ethernet.',
        'Si el PC no hace nada al pulsar el botón frontal, revisa primero el interruptor trasero de la fuente (debe estar en "I").'
      ],
      hotspots: [
        { num: 1, x: 41.8, y: 22.0, title: 'HDMI integrado (Placa base)', desc: 'Solo funciona con gráficos integrados en la CPU. Si tienes tarjeta gráfica dedicada, NO conectes aquí el monitor principal.' },
        { num: 2, x: 42.8, y: 30.8, title: 'Puertos USB-A traseros', desc: 'Conectan teclado, ratón, impresoras o pendrives USB (como el instalador del sistema operativo).' },
        { num: 3, x: 45.8, y: 38.2, title: 'Puerto RJ-45 Ethernet (LAN)', desc: 'Conexión de red cableada mediante cable de par trenzado (Cat5e/Cat6) con pestaña de retención.' },
        { num: 4, x: 49.0, y: 50.6, title: 'Salidas de Vídeo de la GPU dedicada', desc: 'DisplayPort y HDMI directos de la tarjeta gráfica: es el destino correcto para el monitor.' },
        { num: 5, x: 45.0, y: 83.2, title: 'Toma IEC C14 e Interruptor I/O', desc: 'Entrada de corriente alterna 230 V con toma de tierra y llave física de corte (0 = apagado, I = encendido).' }
      ],
      quiz: {
        q: 'Por seguridad eléctrica de taller (ASIR), ¿en qué orden conviene conectar el cable de corriente AC?',
        options: ['El primero de todos, con la fuente en I', 'El último, una vez conectados el resto de periféricos y con el interruptor en 0', 'Da exactamente igual'],
        correct: 1,
        explain: 'Dejar el cable de alimentación para el final (con el interruptor en 0) minimiza riesgos de descargas o cortocircuitos al manipular cables.'
      }
    },
    {
      id: 'exp_cables',
      viewer3d: 'connectors',
      examples: ['ATX 24-pin (20+4)', 'EPS 12V 4+4 (CPU)', 'PCIe 6+2 y 12V-2x6 (GPU)'],
      title: 'Cableado Interno y F_PANEL',
      shortTitle: 'Cables Internos',
      category: 'Conectividad',
      thumb: 'assets/parts/cable_atx24.png',
      stageImg: 'assets/parts/cable_atx24.png',
      summary: 'El cableado interno distribuye la energía de la PSU y enlaza los puertos y botones frontales de la caja con la placa base. Todos los conectores modernos llevan guías físicas para evitar errores.',
      specs: [
        ['ATX 24 pines', 'Alimentación principal de la placa base'],
        ['EPS 4+4 vs PCIe 6+2', 'EPS alimenta la CPU; PCIe alimenta la GPU'],
        ['Panel frontal', 'USB 3.0 (19p), HD_AUDIO (9p con pin ciego) y F_PANEL'],
        ['Polaridad F_PANEL', 'LEDs requieren +/− correcto; botones SW no tienen polaridad']
      ],
      tips: [
        'Los pulsadores (PWR_SW y RST_SW) son simples interruptores momentáneos: funcionan en cualquier polaridad.',
        'Los LEDs (PWR_LED y HDD_LED) son diodos: si inviertes + y − no se rompen, pero no se iluminarán.'
      ],
      hotspots: [
        { num: 1, x: 30, y: 66, title: 'Conector ATX 24 pines con pestaña', desc: 'Alinea siempre el clip de bloqueo plástico con el saliente del conector de la placa hasta oír clic.' },
        { num: 2, x: 70, y: 42, title: 'Malla trenzada y gestión de cables', desc: 'Agrupar los cables con bridas tras la bandeja evita interferencias con las aspas de los ventiladores.' }
      ],
      quiz: {
        q: 'En el cabezal F_PANEL, ¿qué conectores tienen polaridad obligatoria (+ y −)?',
        options: ['PWR_SW y RST_SW', 'PWR_LED y HDD_LED', 'Todos por igual'],
        correct: 1,
        explain: 'Los LEDs son diodos emisores de luz y solo conducen en sentido directo (+ en ánodo, − en cátodo).'
      }
    },
    {
      id: 'exp_uefi',
      title: 'Firmware UEFI / BIOS',
      shortTitle: 'UEFI / BIOS',
      category: 'Firmware',
      svgThumb: PCSim.CABLE_ICONS.uefi_virt,
      isUefiDiagram: true,
      summary: 'Es el primer software que se ejecuta al encender el PC (almacenado en memoria flash de la placa). Realiza el autodiagnóstico POST, inicializa el hardware y lanza el cargador del sistema operativo.',
      specs: [
        ['POST', 'Power-On Self-Test: comprueba CPU, RAM y vídeo al arrancar'],
        ['Reloj CMOS / RTC', 'Mantenido por la pila botón CR2032 cuando el PC se apaga'],
        ['Seguridad', 'Secure Boot + TPM 2.0 + Administrator Password'],
        ['Virtualización', 'Intel VT-x / AMD-V (CPU) y VT-d / IOMMU (E/S)']
      ],
      tips: [
        'Activar VT-x / AMD-V es imprescindible en FP para usar máquinas virtuales en VirtualBox, VMware o Hyper-V.',
        'Para instalar un sistema operativo desde pendrive, sube el dispositivo UEFI USB a la 1ª posición de Boot o usa el menú rápido F8/F11/F12.'
      ],
      hotspots: [
        { num: 1, x: 11, y: 15, title: 'Reloj RTC y Pila CMOS', desc: 'Mantiene la fecha y hora reales sin corriente. Si está mal configurada, fallan certificados SSL/HTTPS y sincronizaciones de dominio.' },
        { num: 2, x: 58, y: 15, title: 'Secuencia de Arranque (Boot Priority)', desc: 'Orden en el que la UEFI busca un gestor de arranque (ej. 1º USB Instalador → 2º SSD NVMe).' },
        { num: 3, x: 11, y: 59, title: 'Seguridad: Secure Boot y TPM 2.0', desc: 'Verifica firmas del arranque (contra malware de bajo nivel) y provee cifrado por hardware para BitLocker/Windows 11.' },
        { num: 4, x: 58, y: 59, title: 'Virtualización: VT-x/AMD-V e IOMMU', desc: 'Permite al procesador ejecutar máquinas virtuales con rendimiento casi nativo y paso directo de hardware (ASIR).' }
      ],
      quiz: {
        q: '¿Qué parámetro de la UEFI debes activar para poder crear máquinas virtuales de 64 bits en VirtualBox o VMware?',
        options: ['Fast Boot', 'Intel VT-x / AMD-V (SVM Mode)', 'CSM / Legacy Support'],
        correct: 1,
        explain: 'Las extensiones de virtualización asistida por hardware (VT-x en Intel, AMD-V/SVM en AMD) habilitan los hipervisores modernos.'
      }
    },
    {
      id: 'exp_server_mobo',
      viewer3d: 'server_mobo',
      examples: ['Formato SSI-EEB (305 × 330 mm)', 'Dual-Socket Xeon Scalable / AMD EPYC', 'Chip BMC ASPEED AST2600 (iDRAC/iLO/IPMI)'],
      title: 'Placa Base Servidor Dual-Socket SSI-EEB',
      shortTitle: 'Placa Servidor 2U',
      category: 'Servidor Rack 2U',
      thumb: 'assets/parts/server_mobo.png',
      stageImg: 'assets/stages/stage_server_mobo.jpg',
      isFullScene: true,
      summary: 'Placa base profesional de gran formato (SSI-EEB) para servidores Rack 2U. Integra doble zócalo de CPU, 16 bancos DDR5 ECC RDIMM (arquitectura NUMA), doble alimentación EPS, 3 ranuras PCIe x16 para risers y controlador de gestión fuera de banda BMC/IPMI.',
      specs: [
        ['Formato y capas', 'SSI-EEB / E-ATX · PCB multicapa de 12 capas'],
        ['Procesadores', '2× Sockets LGA de servidor (Dual-Socket SMP/NUMA)'],
        ['Memoria RAM', '16× DIMM DDR5 ECC RDIMM (corrección de errores)'],
        ['Gestión remota', 'Chip BMC dedicado + puerto RJ-45 IPMI / Redfish']
      ],
      tips: [
        'Al montar dos CPUs, reparte los módulos DDR5 ECC simétricamente entre las ranuras azules de CPU 1 y CPU 2 para equilibrar los nodos NUMA.',
        'El puerto dedicado BMC/IPMI permite encender el servidor, ver la consola KVM y montar ISOs por red incluso con el equipo apagado.'
      ],
      hotspots: [
        { num: 1, x: 39.2, y: 39.9, title: 'Socket LGA CPU 1 (Nodo NUMA 0)', desc: 'Primer zócalo de servidor con bastidor de instalación (carrier) para proteger los pines LGA.' },
        { num: 2, x: 63.9, y: 39.9, title: 'Socket LGA CPU 2 (Nodo NUMA 1)', desc: 'Segundo zócalo simétrico; interconectado con CPU 1 mediante bus UPI / Infinity Fabric.' },
        { num: 3, x: 53.3, y: 38.0, title: '16 Ranuras DDR5 ECC RDIMM', desc: 'Bancos azul/negro para memoria registrada con corrección de errores; puebla primero las ranuras azules de cada CPU.' },
        { num: 4, x: 40.5, y: 69.0, title: 'Ranuras M.2 NVMe y 3× PCIe x16', desc: 'M.2 dedicado al arranque/hipervisor y 3× PCIe x16 para tarjetas Riser horizontales (RAID y Dual 10GbE).' },
        { num: 5, x: 58.5, y: 74.5, title: 'Chip BMC dedicado y Pila CMOS', desc: 'Microcontrolador independiente (ASPEED) que gestiona sensores, ventiladores N+1 y consola remota IPMI.' }
      ],
      quiz: {
        q: 'En un servidor Dual-Socket con 2 módulos DDR5 ECC, ¿cómo deben repartirse para optimizar el rendimiento NUMA?',
        options: ['Los dos módulos en el mismo socket CPU 1', 'Uno en el canal primario azul de CPU 1 y otro en el de CPU 2', 'Solo en las ranuras negras junto a los PCIe'],
        correct: 1,
        explain: 'Cada CPU gestiona su propio controlador de memoria (nodo NUMA); repartir los módulos simétricamente entre CPU 1 y CPU 2 equilibra el ancho de banda y minimiza la latencia.'
      }
    },
    {
      id: 'exp_server_psu',
      viewer3d: 'server_psu',
      examples: ['CRPS 800 W / 1100 W 80 Plus Platinum', 'Redundancia activa 1+1 (PDU A + PDU B)', 'Sustitución Hot-Swap sin corte de servicio'],
      title: 'Fuente Redundante Hot-Swap CRPS 800 W (2U)',
      shortTitle: 'PSU Servidor 1+1',
      category: 'Servidor Rack 2U',
      thumb: 'assets/parts/server_psu_redundant.png',
      stageImg: 'assets/parts/server_psu_redundant.png',
      summary: 'Módulo de alimentación estrecho estándar CRPS para servidores en rack. Se inserta por la parte trasera directamente en la placa distribuidora (PDB) sin cables manuales y trabaja en pareja 1+1 para tolerar fallos eléctricos sin apagar el servidor.',
      specs: [
        ['Formato', 'CRPS (Common Redundant Power Supply) deslizante 2U'],
        ['Potencia y eficiencia', '800 W · 80 Plus Platinum (>92 %) · +12 V (66,7 A)'],
        ['Conexión interna', 'Peine dorado Blind-Mate + telemetría PMBus hacia BMC'],
        ['Redundancia CPD', '1+1 Hot-Swap: conectar PSU 1 a PDU A y PSU 2 a PDU B']
      ],
      tips: [
        'Para lograr redundancia eléctrica real en un armario rack, cada fuente debe conectarse a una regleta PDU independiente (respaldada por fases/SAI distintos).',
        'La pestaña naranja y el asa metálica permiten extraer y sustituir una fuente averiada en caliente (Hot-Swap) mientras la otra sostiene el 100 % de la carga.'
      ],
      hotspots: [
        { num: 1, x: 10, y: 50, title: 'Peine dorado Blind-Mate + PMBus', desc: 'Conector de tarjeta de alta corriente que encaja directamente en el PDB interno e informa al BMC del consumo en vatios y estado.' },
        { num: 2, x: 48, y: 50, title: 'Chasis estrecho CRPS 80 Plus Platinum', desc: 'Diseño alargado de alta densidad energética (>92 % de eficiencia) adaptado al túnel de refrigeración de un rack 2U.' },
        { num: 3, x: 89, y: 34, title: 'Pestaña naranja Hot-Swap y Asa metálica', desc: 'Seguro de liberación rápida sin herramientas y asa plegable para extraer el módulo por la parte trasera sin abrir la tapa del servidor.' }
      ],
      quiz: {
        q: '¿Cómo deben conectarse las dos fuentes redundantes (PSU 1 y PSU 2) de un servidor Rack 2U en un CPD?',
        options: ['Ambas a la misma regleta múltiple', 'Cada fuente a una PDU independiente (PDU A y PDU B)', 'Solo se enchufa una y la otra queda desconectada'],
        correct: 1,
        explain: 'Conectar PSU 1 a PDU A y PSU 2 a PDU B evita puntos únicos de fallo ante el corte de una fase, mantenimiento de SAI o disparo de un magnetotérmico.'
      }
    }
  ];

  // Etiquetar plataforma en fichas base (PC / Servidor) y anexar fichas del Smartphone Moderno
  EXPLORE_ITEMS.forEach((it) => {
    if (!it.equipment) {
      it.equipment = it.id.startsWith('exp_server_') ? 'server' : 'pc';
    }
  });
  if (Array.isArray(PCSim.PHONE_EXPLORE_ITEMS)) {
    PCSim.PHONE_EXPLORE_ITEMS.forEach((it) => {
      EXPLORE_ITEMS.push(it);
    });
  }

  /** API pública del Modo Explorar consumida por `js/app.js` y `js/stage.js`. */
  PCSim.Explore = {
    ITEMS: EXPLORE_ITEMS,

    getFilteredItems(platformFilter) {
      if (!platformFilter || platformFilter === 'all') return EXPLORE_ITEMS;
      return EXPLORE_ITEMS.filter((it) => it.equipment === platformFilter);
    },

    /** Inicializa el estado de navegación, visitados, filtro de plataforma, transformación 2D y quizzes. */
    createInitialState() {
      return {
        selectedItemId: EXPLORE_ITEMS[0].id,
        selectedHotspotNum: 1,
        visitedIds: new Set([EXPLORE_ITEMS[0].id]),
        platformFilter: 'all', // 'all' | 'pc' | 'server' | 'phone'
        rotationDeg: 0,
        zoomed: false,
        quizAnswers: {} // { [itemId]: chosenIdx }
      };
    },

    /** Renderiza el panel visual izquierdo (con hotspots numerados) y el panel técnico derecho. */
    render(state, callbacks) {
      const container = document.getElementById('explore-layer');
      if (state.mode !== 'explore') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }

      container.classList.remove('hidden');
      const exp = state.explore;
      const item = EXPLORE_ITEMS.find((i) => i.id === exp.selectedItemId) || EXPLORE_ITEMS[0];
      const activeHs = item.hotspots.find((h) => h.num === exp.selectedHotspotNum) || item.hotspots[0];
      const answeredIdx = exp.quizAnswers[item.id];
      const hasAnswered = answeredIdx !== undefined;

      // Construir visual izquierdo (imagen real o diagrama UEFI + hotspots numerados)
      let mediaHtml = '';
      const isTransformable = !item.isFullScene && !item.isUefiDiagram;
      const frameTransformCss = isTransformable
        ? `transform: rotate(${exp.rotationDeg}deg) scale(${exp.zoomed ? 1.22 : 1}); transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);`
        : '';

      if (item.isUefiDiagram) {
        mediaHtml = `
          <div class="explore-uefi-diagram">
            <div class="uefi-diag-card"><strong>MAIN · RTC</strong><span>Fecha, hora y pila CMOS</span></div>
            <div class="uefi-diag-card"><strong>BOOT ORDER</strong><span>1º USB → 2º NVMe (UEFI)</span></div>
            <div class="uefi-diag-card"><strong>SECURITY</strong><span>Secure Boot · TPM 2.0 · Clave</span></div>
            <div class="uefi-diag-card"><strong>VIRTUALIZACIÓN</strong><span>VT-x / AMD-V · VT-d / IOMMU</span></div>
          </div>
        `;
      } else {
        mediaHtml = `
          <img class="explore-main-img${item.isFullScene ? ' full-scene' : ''}" src="${item.stageImg}" alt="${item.title}" draggable="false" />
        `;
      }

      const counterRot = isTransformable ? ` rotate(${-exp.rotationDeg}deg)` : '';
      const hotspotsHtml = item.hotspots
        .map(
          (h) => `
          <button type="button" class="exp-pin${activeHs && activeHs.num === h.num ? ' active' : ''}" style="left:${h.x}%; top:${h.y}%; transform: translate(-50%, -50%)${counterRot};" data-exp-pin="${h.num}" title="${h.title}">
            ${h.num}
          </button>`
        )
        .join('');

      const specsHtml = item.specs
        .map(([k, v]) => `<div class="exp-spec-row"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');

      const tipsHtml = item.tips.map((t) => `<li>${t}</li>`).join('');

      const quizOptsHtml = item.quiz.options
        .map((opt, idx) => {
          let cls = 'exp-quiz-opt';
          if (hasAnswered) {
            if (idx === item.quiz.correct) cls += ' correct';
            else if (idx === answeredIdx) cls += ' wrong';
          }
          return `<button type="button" class="${cls}" data-quiz-opt="${idx}">${opt}</button>`;
        })
        .join('');

      const quizFeedbackHtml = hasAnswered
        ? `<div class="exp-quiz-fb ${answeredIdx === item.quiz.correct ? 'ok' : 'err'}">
            ${answeredIdx === item.quiz.correct ? '✓ ¡Correcto! ' : '✗ Revisa este concepto: '}${item.quiz.explain}
           </div>`
        : '';

      const btn3dHtml = item.viewer3d && PCSim.Viewer3D && PCSim.Viewer3D.hasModel(item.viewer3d)
        ? `<button type="button" class="exp-ctrl-btn active" id="exp-open-3d" title="Abrir visor 3D interactivo 360°">🧊 Rotar en 3D (360°)</button>`
        : '';

      const controlsHtml = !item.isFullScene && !item.isUefiDiagram
        ? `
          <div class="exp-media-controls">
            <button type="button" class="exp-ctrl-btn" id="exp-rot-left" title="Girar izquierda">↺ Girar</button>
            <button type="button" class="exp-ctrl-btn" id="exp-rot-right" title="Girar derecha">↻ Girar</button>
            <button type="button" class="exp-ctrl-btn${exp.zoomed ? ' active' : ''}" id="exp-toggle-zoom" title="Ampliar vista">🔍 ${exp.zoomed ? '100%' : 'Zoom'}</button>
            ${btn3dHtml}
          </div>`
        : `<div class="exp-media-controls">
            <span class="exp-media-tip">Haz clic en los puntos numerados para inspeccionar</span>
            ${btn3dHtml}
           </div>`;

      const labelGuideHtml = item.labelGuide
        ? `
          <div class="exp-block exp-label-guide">
            <h3>Cómo interpretar la etiqueta de una RAM</h3>
            <div class="ram-sticker-demo">${item.labelGuide.sampleCode}</div>
            <div class="ram-guide-list">
              ${item.labelGuide.items
                .map(([k, v]) => `<div class="ram-guide-item"><strong>${k}:</strong> ${v}</div>`)
                .join('')}
            </div>
          </div>`
        : '';

      container.innerHTML = `
        <div class="explore-grid">
          <div class="explore-visual-pane">
            <div class="explore-visual-header">
              <span class="exp-cat-badge">${item.category}</span>
              <strong>${item.title}</strong>
              <span class="exp-pin-count">${item.hotspots.length} puntos interactivos</span>
            </div>
            <div class="explore-visual-box${item.isFullScene ? ' scene-mode' : ''}">
              <div class="explore-media-frame${item.isFullScene ? ' aspect-16-9' : ''}" style="${frameTransformCss}">
                ${mediaHtml}
                <div class="explore-pins-layer">${hotspotsHtml}</div>
              </div>
            </div>
            <div class="explore-visual-footer">
              ${controlsHtml}
            </div>
          </div>

          <div class="explore-info-pane">
            <div class="exp-block">
              <h3>¿Qué es y para qué sirve?</h3>
              <p>${item.summary}</p>
            </div>

            ${
              activeHs
                ? `<div class="exp-hotspot-card">
                    <div class="exp-hs-head">
                      <span class="exp-hs-num">${activeHs.num}</span>
                      <strong>${activeHs.title}</strong>
                    </div>
                    <p>${activeHs.desc}</p>
                  </div>`
                : ''
            }

            ${labelGuideHtml}

            <div class="exp-block">
              <h3>Especificaciones clave</h3>
              <div class="exp-specs-table">${specsHtml}</div>
            </div>

            <div class="exp-block exp-tips-block">
              <h3>${item.equipment === 'phone' ? 'Consejos de taller (Smartphone Moderno)' : 'Consejos de taller (FPB / SMR / ASIR)'}</h3>
              <ul>${tipsHtml}</ul>
            </div>

            <div class="exp-block exp-quiz-block">
              <h3>Comprueba lo aprendido</h3>
              <p class="exp-quiz-q">${item.quiz.q}</p>
              <div class="exp-quiz-opts">${quizOptsHtml}</div>
              ${quizFeedbackHtml}
            </div>
          </div>
        </div>
      `;

      // Bind eventos del panel Explorar
      container.querySelectorAll('[data-exp-pin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          exp.selectedHotspotNum = Number(btn.dataset.expPin);
          PCSim.Audio.rotate();
          callbacks.onExploreChanged();
        });
      });

      const rotL = document.getElementById('exp-rot-left');
      const rotR = document.getElementById('exp-rot-right');
      const zoomBtn = document.getElementById('exp-toggle-zoom');
      if (rotL) rotL.addEventListener('click', () => { exp.rotationDeg -= 90; PCSim.Audio.rotate(); callbacks.onExploreChanged(); });
      if (rotR) rotR.addEventListener('click', () => { exp.rotationDeg += 90; PCSim.Audio.rotate(); callbacks.onExploreChanged(); });
      if (zoomBtn) zoomBtn.addEventListener('click', () => { exp.zoomed = !exp.zoomed; PCSim.Audio.rotate(); callbacks.onExploreChanged(); });

      const open3dBtn = document.getElementById('exp-open-3d');
      if (open3dBtn && item.viewer3d && PCSim.Viewer3D) {
        open3dBtn.addEventListener('click', () => {
          PCSim.Viewer3D.open(item.viewer3d, { examples: item.examples });
        });
      }

      container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.dataset.quizOpt);
          exp.quizAnswers[item.id] = chosen;
          if (chosen === item.quiz.correct) PCSim.Audio.snap();
          else PCSim.Audio.error();
          callbacks.onExploreChanged();
        });
      });
    }
  };
})(window);
