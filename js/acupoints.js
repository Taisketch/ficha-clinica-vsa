/**
 * Módulo 5: Plan de Tratamiento Acupuntural — Recorrido de los 12 Canales y los 5 Puntos Shu Antiguos (5 Elementos)
 * Centro Salud Vida Sana Austral
 *
 * Incluye:
 * - Recorrido anatómico SVG de los 12 Meridianos Principales distribuido limpiamente entre ambas extremidades.
 * - Exclusivamente los 60 Puntos Shu Antiguos / de los 5 Elementos (Jing-Pozo, Ying-Manantial, Shu-Arroyo, Jing-Río y He-Mar).
 * - Algoritmo anticolisión de etiquetas en abanico con líneas guía (leader lines) y Zoom anatómico a Manos o Pies.
 */
window.TreatmentModule = (function () {
  const FIVE_ELEMENT_COLORS = {
    madera: { label: 'Madera', dot: '#16a34a', ring: '#14532d', text: '#ffffff', cellBg: '#dcfce7', cellText: '#14532d' },
    fuego: { label: 'Fuego', dot: '#dc2626', ring: '#7f1d1d', text: '#ffffff', cellBg: '#fee2e2', cellText: '#7f1d1d' },
    tierra: { label: 'Tierra', dot: '#eab308', ring: '#854d0e', text: '#1e293b', cellBg: '#fef9c3', cellText: '#713f12' },
    metal: { label: 'Metal', dot: '#f8fafc', ring: '#475569', text: '#0f172a', cellBg: '#f1f5f9', cellText: '#1e293b' },
    agua: { label: 'Agua', dot: '#0284c7', ring: '#0c4a6e', text: '#ffffff', cellBg: '#e0f2fe', cellText: '#0c4a6e' },
    extra: { label: 'Extra / Comando', dot: '#6d28d9', ring: '#4c1d95', text: '#ffffff', cellBg: '#ede9fe', cellText: '#4c1d95' }
  };

  // Recorrido de los 12 Canales Principales con separación limpia en extremidades superiores e inferiores
  const MERIDIANS_INFO = {
    P: {
      id: 'P',
      nombre: 'Pulmón (Taiyin de Mano)',
      element: 'metal',
      polarity: 'yin',
      limbGroup: 'hands',
      stroke: '#334155',
      hora: '03:00 – 05:00',
      trayecto: 'Nace en el Jiao Medio, sube al Pulmón y garganta, emerge en P-1 infraclavicular y desciende por el borde anterorradial del brazo hasta el pulgar (P-11).',
      segments: [
        { dashed: true, pts: [[25.2, 38.0], [25.2, 28.5], [25.2, 20.8], [30.6, 23.2]] },
        { pts: [[30.6, 23.2], [33.5, 29.5], [35.2, 37.8], [36.8, 44.8], [37.8, 48.2], [39.5, 50.8], [41.1, 53.4]] }
      ],
      labelPos: { x: 34.4, y: 31.2 }
    },
    IG: {
      id: 'IG',
      nombre: 'Intestino Grueso (Yangming de Mano)',
      element: 'metal',
      polarity: 'yang',
      limbGroup: 'hands',
      stroke: '#64748b',
      hora: '05:00 – 07:00',
      trayecto: 'Nace en el dedo índice (IG-1), asciende por el borde radial dorsal de mano, antebrazo y codo (IG-11) hacia el hombro, cuello y ala nasal contralateral.',
      segments: [
        { pts: [[59.6, 57.4], [60.4, 54.5], [61.3, 51.6], [62.4, 48.4], [63.8, 43.2], [65.2, 37.8], [65.8, 29.8], [66.8, 22.4], [71.5, 20.2], [74.8, 19.8]] },
        { pts: [[21.8, 20.5], [23.2, 16.5], [24.2, 12.6], [26.0, 11.4]] }
      ],
      labelPos: { x: 64.2, y: 31.5 }
    },
    E: {
      id: 'E',
      nombre: 'Estómago (Yangming del Pie)',
      element: 'tierra',
      polarity: 'yang',
      limbGroup: 'feet',
      stroke: '#d97706',
      hora: '07:00 – 09:00',
      trayecto: 'Inicia bajo el ojo, recorre cara y mandíbula, desciende por tórax (4 cun) y abdomen (2 cun), cara anterolateral de muslo y tibia (E-36) hasta el 2.º ortejo (E-45).',
      segments: [
        { pts: [[23.8, 9.8], [23.8, 12.2], [22.8, 13.5], [22.2, 8.6]] },
        { pts: [[23.2, 14.0], [23.4, 18.0], [21.2, 21.2], [21.0, 29.5], [22.8, 36.5], [22.8, 43.0], [22.6, 50.0], [20.9, 62.0], [20.2, 77.2], [20.5, 84.5], [21.0, 90.4], [20.6, 92.8], [20.3, 95.0], [20.0, 97.1]] }
      ],
      labelPos: { x: 20.1, y: 63.0 }
    },
    B: {
      id: 'B',
      nombre: 'Bazo (Taiyin del Pie)',
      element: 'tierra',
      polarity: 'yin',
      limbGroup: 'feet',
      stroke: '#ca8a04',
      hora: '09:00 – 11:00',
      trayecto: 'Nace en el lado medial del 1.er ortejo (B-1), sube por el borde medial del pie, tobillo y tibia (B-9), muslo anteromedial, abdomen (4 cun) y tórax lateral.',
      segments: [
        { pts: [[22.3, 96.9], [22.5, 94.7], [22.7, 92.5], [22.8, 90.0], [22.9, 83.0], [23.0, 75.8], [23.2, 65.0], [23.4, 51.0], [21.4, 43.0], [21.4, 36.0], [19.2, 25.5], [17.8, 32.0]] }
      ],
      labelPos: { x: 23.4, y: 83.0 }
    },
    C: {
      id: 'C',
      nombre: 'Corazón (Shaoyin de Mano)',
      element: 'fuego',
      polarity: 'yin',
      limbGroup: 'hands',
      stroke: '#dc2626',
      hora: '11:00 – 13:00',
      trayecto: 'Nace en el Corazón, emerge en el hueco axilar y desciende por el borde anteromedial (cubital) del brazo, codo (C-3) y muñeca (C-7) hasta el meñique (C-9).',
      segments: [
        { dashed: true, pts: [[26.2, 28.5], [31.6, 25.8]] },
        { pts: [[31.6, 25.8], [32.8, 32.0], [33.2, 38.2], [34.8, 45.0], [35.6, 48.8], [36.3, 53.0], [36.9, 57.2]] }
      ],
      labelPos: { x: 32.6, y: 42.2 }
    },
    ID: {
      id: 'ID',
      nombre: 'Intestino Delgado (Taiyang de Mano)',
      element: 'fuego',
      polarity: 'yang',
      limbGroup: 'hands',
      stroke: '#ef4444',
      hora: '13:00 – 15:00',
      trayecto: 'Nace en el meñique (ID-1), asciende por el borde cubital de mano (ID-3), muñeca (ID-5) y codo (ID-8), zigzaguea en la escápula y sube al cuello, pómulo y oído.',
      segments: [
        { pts: [[86.4, 57.2], [85.8, 54.4], [85.4, 51.5], [84.9, 48.4], [83.9, 43.4], [82.8, 38.2], [82.0, 31.5], [81.5, 26.8], [78.4, 24.8], [79.8, 21.6], [74.8, 19.8], [77.0, 16.2], [77.8, 12.2]] }
      ],
      labelPos: { x: 82.0, y: 43.0 }
    },
    V: {
      id: 'V',
      nombre: 'Vejiga (Taiyang del Pie)',
      element: 'agua',
      polarity: 'yang',
      limbGroup: 'feet',
      stroke: '#0284c7',
      hora: '15:00 – 17:00',
      trayecto: 'Inicia en el canto interno del ojo, cruza el cráneo hacia la nuca, desciende paralelo a la columna dorsal/lumbar/sacra, fosa poplítea (V-40) y maléolo externo (V-60) hasta el 5.º ortejo (V-67).',
      segments: [
        { pts: [[24.5, 9.5], [24.6, 5.2]] },
        { pts: [[74.0, 5.0], [73.4, 15.0], [72.6, 22.0], [72.6, 48.5], [71.4, 61.5], [71.4, 73.2], [70.5, 82.5], [69.9, 90.4], [69.2, 92.8], [68.8, 95.0], [69.4, 97.0]] },
        { dashed: true, pts: [[73.4, 19.5], [70.8, 23.0], [70.8, 48.5], [71.4, 73.2]] }
      ],
      labelPos: { x: 72.2, y: 31.0 }
    },
    R: {
      id: 'R',
      nombre: 'Riñón (Shaoyin del Pie)',
      element: 'agua',
      polarity: 'yin',
      limbGroup: 'feet',
      stroke: '#0369a1',
      hora: '17:00 – 19:00',
      trayecto: 'Nace en la planta del pie (R-1), bordea el arco medial (R-2) y maléolo interno (R-3), sube por cara posteromedial de pierna (R-7) y fosa poplítea medial (R-10), ascendiendo junto a la línea media abdominal hasta la clavícula.',
      segments: [
        { pts: [[78.8, 96.2], [78.0, 93.8], [77.5, 91.2], [77.5, 87.8], [77.4, 80.5], [77.2, 73.2], [76.8, 61.0], [75.8, 50.5]] },
        { dashed: true, pts: [[26.0, 50.0], [26.0, 36.0], [26.8, 30.5], [26.8, 22.2]] }
      ],
      labelPos: { x: 78.2, y: 80.5 }
    },
    Pc: {
      id: 'Pc',
      nombre: 'Pericardio (Jueyin de Mano)',
      element: 'fuego_min',
      polarity: 'yin',
      limbGroup: 'hands',
      stroke: '#be123c',
      hora: '19:00 – 21:00',
      trayecto: 'Nace en el centro del pecho, emerge lateral al pezón y recorre el eje central anterior del brazo, pliegue del codo (Pc-3), antebrazo (Pc-5), muñeca (Pc-7) y palma (Pc-8) hasta el dedo medio (Pc-9).',
      segments: [
        { dashed: true, pts: [[24.8, 29.2], [19.8, 29.6], [18.4, 25.4]] },
        { pts: [[18.4, 25.4], [16.4, 31.8], [16.0, 38.0], [14.6, 44.6], [13.6, 48.8], [12.5, 53.4], [11.3, 58.6]] }
      ],
      labelPos: { x: 15.6, y: 31.8 }
    },
    SJ: {
      id: 'SJ',
      nombre: 'San Jiao (Shaoyang de Mano)',
      element: 'fuego_min',
      polarity: 'yang',
      limbGroup: 'hands',
      stroke: '#e11d48',
      hora: '21:00 – 23:00',
      trayecto: 'Nace en el dedo anular (SJ-1), sube por el dorso de la mano (SJ-2, SJ-3), centro dorsal del antebrazo (SJ-6), olécranon (SJ-10), hombro posterior, cuello retroauricular y sien.',
      segments: [
        { pts: [[88.3, 58.4], [87.9, 55.4], [87.4, 52.4], [86.8, 49.0], [86.2, 44.8], [85.1, 40.8], [84.2, 36.8], [83.6, 29.8], [82.2, 23.0], [78.8, 19.6], [77.8, 13.0], [78.0, 9.6]] }
      ],
      labelPos: { x: 85.0, y: 30.2 }
    },
    VB: {
      id: 'VB',
      nombre: 'Vesícula Biliar (Shaoyang del Pie)',
      element: 'madera',
      polarity: 'yang',
      limbGroup: 'feet',
      stroke: '#16a34a',
      hora: '23:00 – 01:00',
      trayecto: 'Nace en el canto externo del ojo, recorre región temporal y nuca, desciende por el flanco costal, cadera lateral, peroné (VB-34, VB-38) y dorso lateral del pie hasta el 4.º ortejo (VB-44).',
      segments: [
        { pts: [[27.0, 9.6], [28.0, 8.2], [28.0, 12.2], [28.4, 20.6], [30.8, 34.5], [30.4, 40.5], [31.6, 49.2], [31.1, 63.0], [30.8, 75.6], [30.3, 85.4], [30.6, 92.4], [31.1, 94.7], [31.5, 96.8]] },
        { pts: [[77.8, 10.2], [77.8, 14.2], [79.8, 19.6]] }
      ],
      labelPos: { x: 31.4, y: 62.5 }
    },
    H: {
      id: 'H',
      nombre: 'Hígado (Jueyin del Pie)',
      element: 'madera',
      polarity: 'yin',
      limbGroup: 'feet',
      stroke: '#15803d',
      hora: '01:00 – 03:00',
      trayecto: 'Nace en el 1.er ortejo (H-1), sube por el dorso del pie (H-2, H-3), maléolo interno (H-4), tibia y rodilla medial (H-8), muslo interno e ingle hasta el hipocondrio (H-14).',
      segments: [
        { pts: [[29.0, 96.9], [28.8, 94.8], [28.5, 92.6], [28.1, 90.1], [28.0, 82.5], [27.8, 74.6], [28.1, 63.0], [26.8, 50.2], [30.2, 39.2], [28.6, 33.8]] }
      ],
      labelPos: { x: 28.0, y: 82.5 }
    }
  };

  const SHU_ANTIGUOS_MATRIX = {
    yin: [
      { mer: 'P', nombre: 'Pulmón (Metal)', pozo: 'P-11', manantial: 'P-10', arroyo: 'P-9', rio: 'P-8', mar: 'P-5', tonif: 'P-9', sed: 'P-5' },
      { mer: 'B', nombre: 'Bazo (Tierra)', pozo: 'B-1', manantial: 'B-2', arroyo: 'B-3', rio: 'B-5', mar: 'B-9', tonif: 'B-2', sed: 'B-5' },
      { mer: 'C', nombre: 'Corazón (Fuego)', pozo: 'C-9', manantial: 'C-8', arroyo: 'C-7', rio: 'C-4', mar: 'C-3', tonif: 'C-9', sed: 'C-7' },
      { mer: 'R', nombre: 'Riñón (Agua)', pozo: 'R-1', manantial: 'R-2', arroyo: 'R-3', rio: 'R-7', mar: 'R-10', tonif: 'R-7', sed: 'R-1' },
      { mer: 'Pc', nombre: 'Pericardio (Fuego Min.)', pozo: 'Pc-9', manantial: 'Pc-8', arroyo: 'Pc-7', rio: 'Pc-5', mar: 'Pc-3', tonif: 'Pc-9', sed: 'Pc-7' },
      { mer: 'H', nombre: 'Hígado (Madera)', pozo: 'H-1', manantial: 'H-2', arroyo: 'H-3', rio: 'H-4', mar: 'H-8', tonif: 'H-8', sed: 'H-2' }
    ],
    yang: [
      { mer: 'IG', nombre: 'Int. Grueso (Metal)', pozo: 'IG-1', manantial: 'IG-2', arroyo: 'IG-3', rio: 'IG-5', mar: 'IG-11', tonif: 'IG-11', sed: 'IG-2' },
      { mer: 'E', nombre: 'Estómago (Tierra)', pozo: 'E-45', manantial: 'E-44', arroyo: 'E-43', rio: 'E-41', mar: 'E-36', tonif: 'E-41', sed: 'E-45' },
      { mer: 'ID', nombre: 'Int. Delgado (Fuego)', pozo: 'ID-1', manantial: 'ID-2', arroyo: 'ID-3', rio: 'ID-5', mar: 'ID-8', tonif: 'ID-3', sed: 'ID-8' },
      { mer: 'V', nombre: 'Vejiga (Agua)', pozo: 'V-67', manantial: 'V-66', arroyo: 'V-65', rio: 'V-60', mar: 'V-40', tonif: 'V-67', sed: 'V-65' },
      { mer: 'SJ', nombre: 'San Jiao (Fuego Min.)', pozo: 'SJ-1', manantial: 'SJ-2', arroyo: 'SJ-3', rio: 'SJ-6', mar: 'SJ-10', tonif: 'SJ-3', sed: 'SJ-10' },
      { mer: 'VB', nombre: 'Vesícula Biliar (Madera)', pozo: 'VB-44', manantial: 'VB-43', arroyo: 'VB-41', rio: 'VB-38', mar: 'VB-34', tonif: 'VB-43', sed: 'VB-38' }
    ]
  };

  // Coordenadas espaciadas sobre cada canal para los 60 Puntos Shu Antiguos (5 Elementos)
  const SHU_POINTS_DB = {
    // --- PULMÓN (Yin · Metal) ---
    'P-11': {
      code: 'P-11', name: 'Shaoshang', meridian: 'P', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: '',
      x: 41.1, y: 53.4,
      loc: 'Ángulo ungueal radial del dedo pulgar (0.1 cun proximal).',
      accion: 'Despeja Calor agudo de garganta/amigdalitis, fiebre alta, tos espasmódica y reanima en síncope.'
    },
    'P-10': {
      code: 'P-10', name: 'Yuji', meridian: 'P', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: '',
      x: 39.5, y: 50.8,
      loc: 'Centro de la eminencia tenar, en la unión de la piel palmar y dorsal del 1.er metacarpiano.',
      accion: 'Aclara Calor de Pulmón: faringitis, afonía, tos seca con ardor bronquial y calor en las palmas.'
    },
    'P-9': {
      code: 'P-9', name: 'Taiyuan', meridian: 'P', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: 'tonif',
      x: 37.8, y: 48.2,
      loc: 'Pliegue ventral de la muñeca, en la depresión radial a la arteria radial.',
      accion: 'Punto Madre (Tonificación): tonifica Qi y Yin de Pulmón, refuerza defensas (Wei Qi), transforma Flema y reúne los vasos.'
    },
    'P-8': {
      code: 'P-8', name: 'Jingqu', meridian: 'P', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: 'estacional',
      x: 36.8, y: 44.8,
      loc: '1 cun por encima del pliegue de la muñeca, medial a la apófisis estiloides radial.',
      accion: 'Punto Metal del Metal: hace descender el Qi pulmonar en tos, asma, disnea y dolor de muñeca radial.'
    },
    'P-5': {
      code: 'P-5', name: 'Chize', meridian: 'P', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: 'sed',
      x: 35.2, y: 37.8,
      loc: 'Pliegue del codo, depresión radial al tendón del bíceps braquial.',
      accion: 'Punto Hijo (Sedación): drena Flema-Calor de Pulmón, crisis de tos/asma y relaja tendones del codo.'
    },

    // --- INTESTINO GRUESO (Yang · Metal) ---
    'IG-1': {
      code: 'IG-1', name: 'Shangyang', meridian: 'IG', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: 'estacional',
      x: 59.6, y: 57.4,
      loc: 'Ángulo ungueal radial del dedo índice (2.º dedo).',
      accion: 'Despeja Calor intenso en garganta, odontalgia aguda, inflamación submandibular y fiebre.'
    },
    'IG-2': {
      code: 'IG-2', name: 'Erjian', meridian: 'IG', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: 'sed',
      x: 60.4, y: 54.5,
      loc: 'Borde radial del dedo índice, depresión distal a la articulación metacarpofalángica.',
      accion: 'Punto Hijo (Sedación): enfría Calor de Intestino Grueso, dolor dental, epistaxis y faringitis.'
    },
    'IG-3': {
      code: 'IG-3', name: 'Sanjian', meridian: 'IG', shuCat: 'Shu-Arroyo', ptElement: 'madera', wuXingMod: '',
      x: 61.3, y: 51.6,
      loc: 'Borde radial de la mano, proximal a la cabeza del 2.º metacarpiano.',
      accion: 'Trata dolor/artritis de los dedos y dorso de la mano, dolor ocular/faríngeo y pesadez somática.'
    },
    'IG-5': {
      code: 'IG-5', name: 'Yangxi', meridian: 'IG', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: '',
      x: 62.4, y: 48.4,
      loc: 'Centro de la tabaquera anatómica en el borde radial de la muñeca.',
      accion: 'Punto local maestro en tendinitis de De Quervain/muñeca radial; aclara Fuego en ojos, oídos y cefalea.'
    },
    'IG-11': {
      code: 'IG-11', name: 'Quchi', meridian: 'IG', shuCat: 'He-Mar', ptElement: 'tierra', wuXingMod: 'tonif',
      x: 65.2, y: 37.8,
      loc: 'Extremo lateral del pliegue del codo con el brazo flexionado.',
      accion: 'Punto Madre (Tonificación): regula Qi/Sangre del miembro superior (epicondilitis, hombro), aclara Calor-Humedad y prurito.'
    },

    // --- ESTÓMAGO (Yang · Tierra) ---
    'E-45': {
      code: 'E-45', name: 'Lidui', meridian: 'E', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: 'sed',
      x: 20.0, y: 97.1,
      loc: 'Ángulo ungueal lateral del 2.º ortejo del pie.',
      accion: 'Punto Hijo (Sedación): descarga exceso de Calor en Estómago y mente (insomnio con pesadillas, bruxismo, sinusitis).'
    },
    'E-44': {
      code: 'E-44', name: 'Neiting', meridian: 'E', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: '',
      x: 20.3, y: 95.0,
      loc: 'Comisura interdigital entre el 2.º y 3.er ortejo del pie.',
      accion: 'Enfría Fuego de Estómago: reflujo ácido, gastritis ardiente, aftas, gingivitis, odontalgia, bruxismo y cefalea frontal.'
    },
    'E-43': {
      code: 'E-43', name: 'Xiangu', meridian: 'E', shuCat: 'Shu-Arroyo', ptElement: 'madera', wuXingMod: '',
      x: 20.6, y: 92.8,
      loc: 'Dorso del pie, depresión proximal a la unión entre el 2.º y 3.er metatarsiano.',
      accion: 'Mueve Madera dentro de Tierra: distensión abdominal/gases, borborigmos, edema facial y dolor dorsal del pie.'
    },
    'E-41': {
      code: 'E-41', name: 'Jiexi', meridian: 'E', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: 'tonif',
      x: 21.0, y: 90.4,
      loc: 'Centro del pliegue anterior del tobillo, entre los tendones extensor del hallux y común de los dedos.',
      accion: 'Punto Madre (Tonificación): libera tobillo y pie caído, despeja cefalea frontal/mareo y activa el tránsito intestinal.'
    },
    'E-36': {
      code: 'E-36', name: 'Zusanli', meridian: 'E', shuCat: 'He-Mar', ptElement: 'tierra', wuXingMod: 'estacional',
      x: 20.2, y: 77.2,
      loc: '3 cun bajo la rótula, un través de dedo lateral a la cresta tibial anterior.',
      accion: 'Gran tonificador de Qi y Sangre, comanda todo el abdomen/digestión, eleva inmunidad (Wei Qi) y trata rodilla y fatiga.'
    },

    // --- BAZO (Yin · Tierra) ---
    'B-1': {
      code: 'B-1', name: 'Yinbai', meridian: 'B', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: '',
      x: 22.3, y: 96.9,
      loc: 'Ángulo ungueal medial del 1.er ortejo (dedo gordo del pie).',
      accion: 'Fortalece al Bazo para contener la Sangre (menorragia/sangrados), calma la rumia mental y pesadillas.'
    },
    'B-2': {
      code: 'B-2', name: 'Dadu', meridian: 'B', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: 'tonif',
      x: 22.5, y: 94.7,
      loc: 'Borde medial del 1.er ortejo, depresión distal e inferior a la 1.ª articulación metatarsofalángica.',
      accion: 'Punto Madre (Tonificación): calienta y tonifica Bazo, resuelve distensión abdominal, pesadez y dolor en hallux.'
    },
    'B-3': {
      code: 'B-3', name: 'Taibai', meridian: 'B', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: 'estacional',
      x: 22.7, y: 92.5,
      loc: 'Borde medial del pie, depresión proximal e inferior a la cabeza del 1.er metatarsiano.',
      accion: 'Tonifica Qi y Yang de Bazo, disuelve Humedad, mejora digestión lenta, memoria/concentración y pesadez articular.'
    },
    'B-5': {
      code: 'B-5', name: 'Shangqiu', meridian: 'B', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: 'sed',
      x: 22.8, y: 90.0,
      loc: 'Depresión anterior e inferior al maléolo medial.',
      accion: 'Punto Hijo (Sedación): drena Humedad en articulaciones/tejido conectivo, distensión intestinal, rigidez lingual y tobillo.'
    },
    'B-9': {
      code: 'B-9', name: 'Yinlingquan', meridian: 'B', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: '',
      x: 23.0, y: 75.8,
      loc: 'Depresión en el borde posteroinferior del cóndilo medial de la tibia.',
      accion: 'Maestro de la Humedad: elimina edema, retención de líquidos, diarrea, leucorrea, disuria y gonalgia medial.'
    },

    // --- CORAZÓN (Yin · Fuego) ---
    'C-9': {
      code: 'C-9', name: 'Shaochong', meridian: 'C', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: 'tonif',
      x: 36.9, y: 57.2,
      loc: 'Ángulo ungueal radial del dedo meñique (5.º dedo).',
      accion: 'Punto Madre (Tonificación): reanima el Shen, alivia palpitaciones, dolor precordial y ansiedad aguda.'
    },
    'C-8': {
      code: 'C-8', name: 'Shaofu', meridian: 'C', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: 'estacional',
      x: 36.3, y: 53.0,
      loc: 'Palma de la mano, entre el 4.º y 5.º metacarpiano.',
      accion: 'Drena Fuego pleno de Corazón e Intestino Delgado: insomnio agitado, aftas linguales, prurito y disuria ardiente.'
    },
    'C-7': {
      code: 'C-7', name: 'Shenmen', meridian: 'C', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: 'sed',
      x: 35.6, y: 48.8,
      loc: 'Pliegue ventral de la muñeca, depresión radial al hueso pisiforme.',
      accion: 'Punto Hijo (Sedación) y Yuan: gran pacificador del Shen en insomnio, ansiedad, estrés, palpitaciones y mala memoria.'
    },
    'C-4': {
      code: 'C-4', name: 'Lingdao', meridian: 'C', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: '',
      x: 34.8, y: 45.0,
      loc: 'Cara anterocubital del antebrazo, 1.5 cun proximal a C-7.',
      accion: 'Calma tristeza/congoja súbita, afonía repentina, opresión cardíaca y dolor cubital de muñeca/codo.'
    },
    'C-3': {
      code: 'C-3', name: 'Shaohai', meridian: 'C', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: '',
      x: 33.2, y: 38.2,
      loc: 'Extremo medial del pliegue del codo con el codo flexionado (epitrocleítis).',
      accion: 'Refresca Calor de Corazón por medio del Agua, serena la mente y es punto clave en epitrocleítis (codo de golfista).'
    },

    // --- INTESTINO DELGADO (Yang · Fuego) ---
    'ID-1': {
      code: 'ID-1', name: 'Shaoze', meridian: 'ID', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: '',
      x: 86.4, y: 57.2,
      loc: 'Ángulo ungueal cubital del dedo meñique (5.º dedo).',
      accion: 'Despeja Calor-Viento cefálico, rigidez de nuca, faringitis y promueve la lactancia.'
    },
    'ID-2': {
      code: 'ID-2', name: 'Qiangu', meridian: 'ID', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: '',
      x: 85.8, y: 54.4,
      loc: 'Borde cubital de la mano, depresión distal a la 5.ª articulación metacarpofalángica.',
      accion: 'Aclara Calor en cabeza, ojos, oídos (tinnitus), garganta y alivia parestesia del meñique.'
    },
    'ID-3': {
      code: 'ID-3', name: 'Houxi', meridian: 'ID', shuCat: 'Shu-Arroyo · Apertura Du Mai', ptElement: 'madera', wuXingMod: 'tonif',
      x: 85.4, y: 51.5,
      loc: 'Borde cubital de la mano, depresión proximal a la cabeza del 5.º metacarpiano.',
      accion: 'Punto Madre (Tonificación) y Apertura de Du Mai: relaja toda la columna (cervicalgia, tortícolis, dorsalgia y lumbalgia).'
    },
    'ID-5': {
      code: 'ID-5', name: 'Yanggu', meridian: 'ID', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: 'estacional',
      x: 84.9, y: 48.4,
      loc: 'Borde cubital de la muñeca, entre la estiloides cubital y el hueso piramidal.',
      accion: 'Trata dolor cubital de muñeca (complejo fibrocartílago triangular), dolor mandibular/ATM, tinnitus y rigidez cervical.'
    },
    'ID-8': {
      code: 'ID-8', name: 'Xiaohai', meridian: 'ID', shuCat: 'He-Mar', ptElement: 'tierra', wuXingMod: 'sed',
      x: 82.8, y: 38.2,
      loc: 'Canal epitrocleo-olecraneano en la cara posteromedial del codo.',
      accion: 'Punto Hijo (Sedación): libera atrapamiento cubital, dolor de codo/escápula/cuello y dispersa Calor agitado.'
    },

    // --- VEJIGA (Yang · Agua) ---
    'V-67': {
      code: 'V-67', name: 'Zhiyin', meridian: 'V', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: 'tonif',
      x: 69.4, y: 97.0,
      loc: 'Ángulo ungueal lateral del 5.º ortejo (dedo pequeño del pie).',
      accion: 'Punto Madre (Tonificación): despeja cefalea occipital/vértice, congestión nasal y corrige malposición fetal (con moxa).'
    },
    'V-66': {
      code: 'V-66', name: 'Zutonggu', meridian: 'V', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: 'estacional',
      x: 68.8, y: 95.0,
      loc: 'Borde lateral del pie, depresión distal e inferior a la 5.ª articulación metatarsofalángica.',
      accion: 'Enfría Calor en Vejiga (cistitis/ardor urinario) y descarga pesadez/cefalea occipital y cervical.'
    },
    'V-65': {
      code: 'V-65', name: 'Shugu', meridian: 'V', shuCat: 'Shu-Arroyo', ptElement: 'madera', wuXingMod: 'sed',
      x: 69.2, y: 92.8,
      loc: 'Borde lateral del pie, depresión proximal e inferior a la cabeza del 5.º metatarsiano.',
      accion: 'Punto Hijo (Sedación): alivia dolor agudo a lo largo de todo el canal Taiyang (nuca rígida, espalda, lumbociática).'
    },
    'V-60': {
      code: 'V-60', name: 'Kunlun', meridian: 'V', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: '',
      x: 69.9, y: 90.4,
      loc: 'Depresión entre la prominencia del maléolo externo y el tendón de Aquiles.',
      accion: 'Gran analgésico de todo el eje raquídeo: cefalea tensional, cervicalgia, lumbalgia, ciática y esguince/Aquiles.'
    },
    'V-40': {
      code: 'V-40', name: 'Weizhong', meridian: 'V', shuCat: 'He-Mar · Comando Lumbar', ptElement: 'tierra', wuXingMod: '',
      x: 71.4, y: 73.2,
      loc: 'Punto medio exacto del pliegue transversal del hueco poplíteo.',
      accion: 'Punto Comando de la región lumbar: indispensable en lumbalgia aguda/crónica, lumbociática, rodilla y afecciones cutáneas.'
    },

    // --- RIÑÓN (Yin · Agua — en Pierna Derecha Posterior/Plantar para máxima claridad visual) ---
    'R-1': {
      code: 'R-1', name: 'Yongquan', meridian: 'R', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: 'sed',
      x: 78.8, y: 96.2,
      loc: 'Planta del pie, en la depresión central del tercio anterior al flexionar los ortejos.',
      accion: 'Punto Hijo (Sedación): hace descender el Yang y el Fuego de la cabeza (insomnio, vértigo, cefalea, crisis de ansiedad).'
    },
    'R-2': {
      code: 'R-2', name: 'Rangu', meridian: 'R', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: '',
      x: 78.0, y: 93.8,
      loc: 'Borde medial del pie, depresión inferior a la tuberosidad del hueso escafoides.',
      accion: 'Punto principal para aclarar Calor por Deficiencia de Yin: bochornos, calor en 5 centros, sudor nocturno y cistitis.'
    },
    'R-3': {
      code: 'R-3', name: 'Taixi', meridian: 'R', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: '',
      x: 77.5, y: 91.2,
      loc: 'Depresión entre el maléolo medial y el tendón de Aquiles.',
      accion: 'Nutre profundamente Yin, Yang y Jing de Riñón: lumbalgia crónica, rodillas débiles, tinnitus, fatiga, líbido e insomnio.'
    },
    'R-7': {
      code: 'R-7', name: 'Fuliu', meridian: 'R', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: 'tonif',
      x: 77.5, y: 87.8,
      loc: 'Cara posteromedial de la pierna, 2 cun por encima de R-3 delante del tendón de Aquiles.',
      accion: 'Punto Madre (Tonificación): tonifica Riñón, resuelve edema en piernas y regula de forma maestra la sudoración.'
    },
    'R-10': {
      code: 'R-10', name: 'Yingu', meridian: 'R', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: 'estacional',
      x: 77.2, y: 73.2,
      loc: 'Extremo medial del pliegue poplíteo, entre los tendones semitendinoso y semimembranoso.',
      accion: 'Nutre el Agua renal, drena Humedad-Calor del Jiao Inferior (urinario/ginecológico) y trata dolor posteromedial de rodilla.'
    },

    // --- PERICARDIO (Yin · Fuego Ministerial) ---
    'Pc-9': {
      code: 'Pc-9', name: 'Zhongchong', meridian: 'Pc', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: 'tonif',
      x: 11.3, y: 58.6,
      loc: 'Centro de la punta del dedo medio (3.er dedo de la mano).',
      accion: 'Punto Madre (Tonificación): despeja Calor del Pericardio, restaura claridad mental, calma ansiedad e hipertensión aguda.'
    },
    'Pc-8': {
      code: 'Pc-8', name: 'Laogong', meridian: 'Pc', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: 'estacional',
      x: 12.5, y: 53.4,
      loc: 'Centro de la palma de la mano, entre el 2.º y 3.er metacarpiano.',
      accion: 'Enfría Fuego de Corazón y Estómago: aftas bucales, halitosis, ansiedad intensa, insomnio y sudoración palmar.'
    },
    'Pc-7': {
      code: 'Pc-7', name: 'Daling', meridian: 'Pc', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: 'sed',
      x: 13.6, y: 48.8,
      loc: 'Centro del pliegue ventral de la muñeca, entre los tendones palmar largo y flexor radial.',
      accion: 'Punto Hijo (Sedación) y Yuan: pacifica el Shen (estrés, insomnio, opresión emocional) y descomprime el túnel carpiano.'
    },
    'Pc-5': {
      code: 'Pc-5', name: 'Jianshi', meridian: 'Pc', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: '',
      x: 14.6, y: 44.6,
      loc: 'Cara anterior del antebrazo, 3 cun sobre el pliegue de la muñeca entre ambos tendones palmares.',
      accion: 'Disuelve Flema que nubla el Shen (niebla mental, nudo en garganta, angustia), calma náuseas y regula palpitaciones.'
    },
    'Pc-3': {
      code: 'Pc-3', name: 'Quze', meridian: 'Pc', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: '',
      x: 16.0, y: 38.0,
      loc: 'Pliegue anterior del codo, en el borde cubital del tendón del bíceps braquial.',
      accion: 'Refresca Calor en la Sangre, armoniza Estómago (gastritis aguda/náuseas), abre el pecho y relaja dolor anterior de codo.'
    },

    // --- SAN JIAO (Yang · Fuego Ministerial) ---
    'SJ-1': {
      code: 'SJ-1', name: 'Guanchong', meridian: 'SJ', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: '',
      x: 88.3, y: 58.4,
      loc: 'Ángulo ungueal cubital del 4.º dedo (anular).',
      accion: 'Despeja Calor de Shaoyang en cabeza, oídos (otalgia/tinnitus agudo), faringe y cefalea temporal.'
    },
    'SJ-2': {
      code: 'SJ-2', name: 'Yemen', meridian: 'SJ', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: '',
      x: 87.9, y: 55.4,
      loc: 'Dorso de la mano, comisura entre el 4.º y 5.º dedo.',
      accion: 'Puerta de los Líquidos: humedece ojos secos y boca seca, alivia tinnitus/migraña y dolor de mano/dedos.'
    },
    'SJ-3': {
      code: 'SJ-3', name: 'Zhongzhu', meridian: 'SJ', shuCat: 'Shu-Arroyo', ptElement: 'madera', wuXingMod: 'tonif',
      x: 87.4, y: 52.4,
      loc: 'Dorso de la mano, depresión entre el 4.º y 5.º metacarpiano proximal a los nudillos.',
      accion: 'Punto Madre (Tonificación): mueve el Qi estancado de Shaoyang en migraña temporal, tinnitus, vértigo, cervicalgia y hombro.'
    },
    'SJ-6': {
      code: 'SJ-6', name: 'Zhigou', meridian: 'SJ', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: 'estacional',
      x: 86.2, y: 44.8,
      loc: 'Cara dorsal del antebrazo, 3 cun sobre el pliegue dorsal de la muñeca entre radio y cúbito.',
      accion: 'Desbloquea el mecanismo del Qi en los 3 Jiao: punto cardinal en estreñimiento, dolor costal/intercostal y hombro.'
    },
    'SJ-10': {
      code: 'SJ-10', name: 'Tianjing', meridian: 'SJ', shuCat: 'He-Mar', ptElement: 'tierra', wuXingMod: 'sed',
      x: 84.2, y: 36.8,
      loc: 'Depresión 1 cun por encima de la punta del olécranon con el codo semiflexionado.',
      accion: 'Punto Hijo (Sedación): transforma Flema-Nódulos cervicales, calma ansiedad/opresión y trata tendinitis tricipital y hombro.'
    },

    // --- VESÍCULA BILIAR (Yang · Madera) ---
    'VB-44': {
      code: 'VB-44', name: 'Zuqiaoyin', meridian: 'VB', shuCat: 'Jing-Pozo', ptElement: 'metal', wuXingMod: '',
      x: 31.5, y: 96.8,
      loc: 'Ángulo ungueal lateral del 4.º ortejo del pie.',
      accion: 'Desciende Yang de Hígado/VB en migraña intensa, dolor ocular, tinnitus agudo e insomnio con ensueños excesivos.'
    },
    'VB-43': {
      code: 'VB-43', name: 'Xiaxi', meridian: 'VB', shuCat: 'Ying-Manantial', ptElement: 'agua', wuXingMod: 'tonif',
      x: 31.1, y: 94.7,
      loc: 'Comisura interdigital entre el 4.º y 5.º ortejo del pie.',
      accion: 'Punto Madre (Tonificación): nutre el Agua para calmar Madera en cefalea temporal, vértigo, ojos rojos, tinnitus y bruxismo.'
    },
    'VB-41': {
      code: 'VB-41', name: 'Zulinqi', meridian: 'VB', shuCat: 'Shu-Arroyo · Apertura Dai Mai', ptElement: 'madera', wuXingMod: 'estacional',
      x: 30.6, y: 92.4,
      loc: 'Dorso lateral del pie, depresión proximal a la unión del 4.º y 5.º metatarsiano.',
      accion: 'Abre Dai Mai: específico en migraña, SPM/tensión mamaria, dolor hipocondrial, ciática lateral y lumbalgia en cinturón.'
    },
    'VB-38': {
      code: 'VB-38', name: 'Yangfu', meridian: 'VB', shuCat: 'Jing-Río', ptElement: 'fuego', wuXingMod: 'sed',
      x: 30.3, y: 85.4,
      loc: 'Cara lateral de la pierna, 4 cun sobre el maléolo externo en el borde anterior del peroné.',
      accion: 'Punto Hijo (Sedación): drena Fuego de VB e Hígado, boca amarga, suspiros, migraña hemicraneal y dolor errático articular.'
    },
    'VB-34': {
      code: 'VB-34', name: 'Yanglingquan', meridian: 'VB', shuCat: 'He-Mar · Maestro Tendones', ptElement: 'tierra', wuXingMod: '',
      x: 30.8, y: 75.6,
      loc: 'Depresión anterior e inferior a la cabeza del peroné.',
      accion: 'Punto Maestro de Tendones y Músculos: relaja contracturas/espasmos en todo el cuerpo, ciática, rodilla y moviliza Qi hepático.'
    },

    // --- HÍGADO (Yin · Madera) ---
    'H-1': {
      code: 'H-1', name: 'Dadun', meridian: 'H', shuCat: 'Jing-Pozo', ptElement: 'madera', wuXingMod: 'estacional',
      x: 29.0, y: 96.9,
      loc: 'Ángulo ungueal lateral del 1.er ortejo (dedo gordo del pie).',
      accion: 'Desbloquea Qi de Hígado en el Jiao Inferior: dolor pélvico/inguinal, sangrado uterino disfuncional y urgencia urinaria.'
    },
    'H-2': {
      code: 'H-2', name: 'Xingjian', meridian: 'H', shuCat: 'Ying-Manantial', ptElement: 'fuego', wuXingMod: 'sed',
      x: 28.8, y: 94.8,
      loc: 'Comisura interdigital entre el 1.er y 2.º ortejo del pie.',
      accion: 'Punto Hijo (Sedación): apaga el Fuego y Yang de Hígado (rabia/irritabilidad, cefalea pulsátil, ojos rojos, insomnio, bruxismo).'
    },
    'H-3': {
      code: 'H-3', name: 'Taichong', meridian: 'H', shuCat: 'Shu-Arroyo · Yuan', ptElement: 'tierra', wuXingMod: '',
      x: 28.5, y: 92.6,
      loc: 'Dorso del pie, depresión distal a la unión de las bases del 1.er y 2.º metatarsiano.',
      accion: 'Gran regulador del Qi y Sangre de Hígado: estrés, frustración, contracturas, cefalea, distensión digestiva y ciclo menstrual.'
    },
    'H-4': {
      code: 'H-4', name: 'Zhongfeng', meridian: 'H', shuCat: 'Jing-Río', ptElement: 'metal', wuXingMod: '',
      x: 28.1, y: 90.1,
      loc: 'Cara anterior del tobillo, depresión medial al tendón del músculo tibial anterior.',
      accion: 'Moviliza Qi hepático estancado (suspiros, dolor hipocondrial/lumbar al erguirse) y trata esguince medial de tobillo.'
    },
    'H-8': {
      code: 'H-8', name: 'Ququan', meridian: 'H', shuCat: 'He-Mar', ptElement: 'agua', wuXingMod: 'tonif',
      x: 27.8, y: 74.6,
      loc: 'Extremo medial del pliegue de la rodilla, anterior a los tendones semitendinoso/semimembranoso.',
      accion: 'Punto Madre (Tonificación): nutre Sangre y Yin de Hígado (calambres, uñas frágiles, ojos/piel seca) y trata rodilla medial.'
    }
  };

  // Tabla de Puntos Comando por los 12 Meridianos Principales + Horario circadiano
  const COMMAND_TABLE = [
    { mer: 'P', nombre: 'Pulmón', element: 'metal', xi: 'P-6', luo: 'P-7', yuan: 'P-9', mu: 'P-1', shu: 'V-13', hora: '03–05' },
    { mer: 'IG', nombre: 'Int. Grueso', element: 'metal', xi: 'IG-7', luo: 'IG-6', yuan: 'IG-4', mu: 'E-25', shu: 'V-25', hora: '05–07' },
    { mer: 'E', nombre: 'Estómago', element: 'tierra', xi: 'E-34', luo: 'E-40', yuan: 'E-42', mu: 'Ren-12', shu: 'V-21', hora: '07–09' },
    { mer: 'B', nombre: 'Bazo', element: 'tierra', xi: 'B-8', luo: 'B-4', yuan: 'B-3', mu: 'H-13', shu: 'V-20', hora: '09–11' },
    { mer: 'C', nombre: 'Corazón', element: 'fuego', xi: 'C-6', luo: 'C-5', yuan: 'C-7', mu: 'Ren-14', shu: 'V-15', hora: '11–13' },
    { mer: 'ID', nombre: 'Int. Delgado', element: 'fuego', xi: 'ID-6', luo: 'ID-7', yuan: 'ID-4', mu: 'Ren-4', shu: 'V-27', hora: '13–15' },
    { mer: 'V', nombre: 'Vejiga', element: 'agua', xi: 'V-63', luo: 'V-58', yuan: 'V-64', mu: 'Ren-3', shu: 'V-28', hora: '15–17' },
    { mer: 'R', nombre: 'Riñón', element: 'agua', xi: 'R-5', luo: 'R-4', yuan: 'R-3', mu: 'VB-25', shu: 'V-23', hora: '17–19' },
    { mer: 'Pc', nombre: 'Pericardio', element: 'fuego_min', xi: 'Pc-4', luo: 'Pc-6', yuan: 'Pc-7', mu: 'Ren-17', shu: 'V-14', hora: '19–21' },
    { mer: 'SJ', nombre: 'San Jiao', element: 'fuego_min', xi: 'SJ-7', luo: 'SJ-5', yuan: 'SJ-4', mu: 'Ren-5', shu: 'V-22', hora: '21–23' },
    { mer: 'VB', nombre: 'Vesícula Biliar', element: 'madera', xi: 'VB-36', luo: 'VB-37', yuan: 'VB-40', mu: 'VB-24', shu: 'V-19', hora: '23–01' },
    { mer: 'H', nombre: 'Hígado', element: 'madera', xi: 'H-6', luo: 'H-5', yuan: 'H-3', mu: 'H-14', shu: 'V-18', hora: '01–03' }
  ];

  const EXTRA_COMMAND_POINTS = {
    luoExtra: [
      { label: 'Luo Ren Mai', code: 'Ren-15' },
      { label: 'Luo Du Mai', code: 'Du-1' },
      { label: 'Gran Luo Bazo', code: 'B-21' },
      { label: 'Gran Luo Estómago', code: 'E-18' }
    ],
    xiExtra: [
      { label: 'Xi Yin Wei Mai', code: 'R-9' },
      { label: 'Xi Yang Wei Mai', code: 'VB-35' },
      { label: 'Xi Yin Qiao Mai', code: 'R-8' },
      { label: 'Xi Yang Qiao Mai', code: 'V-59' }
    ]
  };

  // Base completa de Puntos Comando (Xi, Luo, Yuan, Mu, Shu dorsales y Vasos Extraordinarios)
  const EXTRA_REFERENCE_POINTS = {
    // XI (Hendidura)
    'P-6': { code: 'P-6', name: 'Kongzui', meridian: 'P', shuCat: 'Xi (Hendidura) de Pulmón', ptElement: 'metal', loc: 'Cara anterorradial del antebrazo, 7 cun sobre el pliegue de la muñeca.', accion: 'Punto de urgencia pulmonar: detiene tos intensa, crisis asmática, afonía aguda y hemoptisis.' },
    'IG-7': { code: 'IG-7', name: 'Wenliu', meridian: 'IG', shuCat: 'Xi (Hendidura) de Int. Grueso', ptElement: 'metal', loc: 'Cara posterorradial del antebrazo, 5 cun sobre la tabaquera anatómica.', accion: 'Desbloquea dolor agudo del canal (antebrazo, hombro, boca/encías) y armoniza Estómago e Intestinos.' },
    'E-34': { code: 'E-34', name: 'Liangqiu', meridian: 'E', shuCat: 'Xi (Hendidura) de Estómago', ptElement: 'tierra', loc: 'Muslo anterolateral, 2 cun por encima del borde superolateral de la rótula.', accion: 'Calma epigastralgia aguda/acidez y trata dolor agudo anterior de rodilla y cuádriceps.' },
    'B-8': { code: 'B-8', name: 'Diji', meridian: 'B', shuCat: 'Xi (Hendidura) de Bazo', ptElement: 'tierra', loc: 'Cara medial de la pierna, 3 cun bajo B-9 tras el borde posterior de la tibia.', accion: 'Punto de elección en dismenorrea aguda con coágulos, cólico abdominal y estasis uterina.' },
    'C-6': { code: 'C-6', name: 'Yinxi', meridian: 'C', shuCat: 'Xi (Hendidura) de Corazón', ptElement: 'fuego', loc: 'Cara anteromedial del antebrazo, 0.5 cun proximal al pliegue de la muñeca (C-7).', accion: 'Nutre el Yin, frena de forma específica la sudoración nocturna/bochornos y alivia precordalgia aguda.' },
    'ID-6': { code: 'ID-6', name: 'Yanglao', meridian: 'ID', shuCat: 'Xi (Hendidura) de Int. Delgado', ptElement: 'fuego', loc: 'Cara dorsal de la cabeza del cúbito al supinar ligeramente la palma.', accion: 'Desbloquea dolor agudo cervical, escapular y lumbar (esguince agudo) e ilumina la visión.' },
    'V-63': { code: 'V-63', name: 'Jinmen', meridian: 'V', shuCat: 'Xi (Hendidura) de Vejiga', ptElement: 'agua', loc: 'Cara lateral del pie, depresión anteroinferior al maléolo externo tras el cuboides.', accion: 'Calma crisis agudas de lumbago, espasmos musculares y dolor en el trayecto de Vejiga.' },
    'R-5': { code: 'R-5', name: 'Shuiquan', meridian: 'R', shuCat: 'Xi (Hendidura) de Riñón', ptElement: 'agua', loc: '1 cun directamente debajo de R-3, en la depresión medial del calcáneo.', accion: 'Regula Chong y Ren Mai en dismenorrea, ciclos irregulares, amenorrea y alteraciones urinarias.' },
    'Pc-4': { code: 'Pc-4', name: 'Ximen', meridian: 'Pc', shuCat: 'Xi (Hendidura) de Pericardio', ptElement: 'fuego', loc: 'Cara anterior del antebrazo, 5 cun sobre la muñeca entre ambos tendones palmares.', accion: 'Calma crisis agudas de angustia, taquicardia/palpitaciones, opresión precordial e insomnio.' },
    'SJ-7': { code: 'SJ-7', name: 'Huizong', meridian: 'SJ', shuCat: 'Xi (Hendidura) de San Jiao', ptElement: 'fuego', loc: 'Cara dorsal del antebrazo, 3 cun sobre la muñeca un través de dedo cubital a SJ-6.', accion: 'Trata otalgia, tinnitus/hipoacusia súbita y dolor agudo en el miembro superior.' },
    'VB-36': { code: 'VB-36', name: 'Waiqiu', meridian: 'VB', shuCat: 'Xi (Hendidura) de Vesícula Biliar', ptElement: 'madera', loc: '7 cun sobre el maléolo externo, en el borde anterior del peroné.', accion: 'Desbloquea dolor agudo cervical, hipocondrial y lateral de pierna.' },
    'H-6': { code: 'H-6', name: 'Zhongdu', meridian: 'H', shuCat: 'Xi (Hendidura) de Hígado', ptElement: 'madera', loc: 'Cara anteromedial de la tibia, 7 cun por encima del maléolo medial.', accion: 'Mueve Sangre y Qi de Hígado en dolor hipogástrico/uterino agudo y metrorragia.' },

    // LUO (Enlace)
    'P-7': { code: 'P-7', name: 'Lieque', meridian: 'P', shuCat: 'Luo de Pulmón · Apertura Ren Mai · Comando Cabeza/Nuca', ptElement: 'metal', loc: '1.5 cun sobre el pliegue radial de la muñeca (sobre estiloides radial).', accion: 'Libera el Exterior (resfríos, rinitis), comanda cabeza y nuca y abre Ren Mai.' },
    'IG-6': { code: 'IG-6', name: 'Pianli', meridian: 'IG', shuCat: 'Luo de Intestino Grueso', ptElement: 'metal', loc: 'Borde posterorradial del antebrazo, 3 cun sobre el pliegue dorsal de la muñeca.', accion: 'Abre la vía de las aguas (edema facial/superior), despeja Calor de oído/nariz y trata muñeca radial.' },
    'E-40': { code: 'E-40', name: 'Fenglong', meridian: 'E', shuCat: 'Luo de Estómago · Maestro de la Flema', ptElement: 'tierra', loc: '8 cun bajo la rodilla, 2 traveses de dedo lateral a la cresta tibial.', accion: 'Transforma Flema visible e invisible (mucosidad, sinusitis, vértigo, pesadez cefálica, nódulos).' },
    'B-4': { code: 'B-4', name: 'Gongsun', meridian: 'B', shuCat: 'Luo de Bazo · Apertura Chong Mai', ptElement: 'tierra', loc: 'Borde medial del pie, depresión distal a la base del 1.er metatarsiano.', accion: 'Armoniza Estómago/Intestinos (reflujo, náuseas, distensión) y regula Chong Mai y ciclo menstrual.' },
    'C-5': { code: 'C-5', name: 'Tongli', meridian: 'C', shuCat: 'Luo de Corazón', ptElement: 'fuego', loc: 'Cara anteromedial del antebrazo, 1 cun proximal a C-7.', accion: 'Tonifica Qi de Corazón, regula palpitaciones, calma ansiedad y beneficia lengua y habla.' },
    'ID-7': { code: 'ID-7', name: 'Zhizheng', meridian: 'ID', shuCat: 'Luo de Intestino Delgado', ptElement: 'fuego', loc: 'Borde posterocubital del antebrazo, 5 cun sobre la muñeca.', accion: 'Relaja cuello y hombro y estabiliza ansiedad/temor por su conexión Luo con Corazón.' },
    'V-58': { code: 'V-58', name: 'Feiyang', meridian: 'V', shuCat: 'Luo de Vejiga', ptElement: 'agua', loc: 'Pantorrilla posterolateral, 7 cun sobre V-60.', accion: 'Desbloquea ciática posterior/lateral, alivia calambres gemelares y despeja cefalea y congestión.' },
    'R-4': { code: 'R-4', name: 'Dazhong', meridian: 'R', shuCat: 'Luo de Riñón', ptElement: 'agua', loc: '0.5 cun posteroinferior a R-3, delante de la inserción del tendón de Aquiles.', accion: 'Refuerza la zona lumbar, trata talalgia, miedo/inseguridad y disnea por deficiencia renal.' },
    'Pc-6': { code: 'Pc-6', name: 'Neiguan', meridian: 'Pc', shuCat: 'Luo de Pericardio · Apertura Yin Wei · Comando Tórax/Epigastrio', ptElement: 'fuego', loc: '2 cun sobre el pliegue ventral de la muñeca entre ambos tendones palmares.', accion: 'Abre el pecho, calma ansiedad/insomnio, controla náuseas/reflujo/hipo y libera túnel carpiano.' },
    'SJ-5': { code: 'SJ-5', name: 'Waiguan', meridian: 'SJ', shuCat: 'Luo de San Jiao · Apertura Yang Wei Mai', ptElement: 'fuego', loc: '2 cun sobre el pliegue dorsal de la muñeca entre radio y cúbito.', accion: 'Desbloquea Shaoyang en migraña temporal, tinnitus, tortícolis y dolor de hombro/brazo.' },
    'VB-37': { code: 'VB-37', name: 'Guangming', meridian: 'VB', shuCat: 'Luo de Vesícula Biliar · Maestro Ocular', ptElement: 'madera', loc: 'Cara lateral de la pierna, 5 cun sobre el maléolo externo en el borde anterior del peroné.', accion: 'Ilumina los ojos (visión borrosa, migraña con aura) y despeja Calor-Humedad hepatobiliar.' },
    'H-5': { code: 'H-5', name: 'Ligou', meridian: 'H', shuCat: 'Luo de Hígado', ptElement: 'madera', loc: 'Cara anteromedial de la tibia, 5 cun por encima del maléolo medial.', accion: 'Específico para nudo en garganta (Mei He Qi), dismenorrea, afecciones urogenitales y estrés.' },

    // YUAN DE CANALES YANG (los Yuan Yin ya están en SHU_POINTS_DB: P-9, B-3, C-7, R-3, Pc-7, H-3)
    'IG-4': { code: 'IG-4', name: 'Hegu', meridian: 'IG', shuCat: 'Yuan de IG · Comando Cara y Boca', ptElement: 'metal', loc: 'Dorso de la mano, entre el 1.er y 2.º metacarpiano.', accion: 'Gran analgésico general, comanda cara/boca/ATM/cefaleas, libera el Exterior y junto a H-3 mueve el Qi.' },
    'E-42': { code: 'E-42', name: 'Chongyang', meridian: 'E', shuCat: 'Yuan de Estómago', ptElement: 'tierra', loc: 'Cima del dorso del pie, entre 2.º y 3.er metatarsiano y cuneiforme.', accion: 'Armoniza Estómago, despeja Calor Yangming facial y alivia dolor dorsal del pie.' },
    'ID-4': { code: 'ID-4', name: 'Wangu', meridian: 'ID', shuCat: 'Yuan de Intestino Delgado', ptElement: 'fuego', loc: 'Borde cubital de la mano, entre base del 5.º metacarpiano y hueso ganchoso.', accion: 'Alivia dolor cubital de muñeca/dedos, rigidez cervical y despeja Calor-Humedad hepatobiliar.' },
    'V-64': { code: 'V-64', name: 'Jinggu', meridian: 'V', shuCat: 'Yuan de Vejiga', ptElement: 'agua', loc: 'Borde lateral del pie, bajo la tuberosidad del 5.º metatarsiano.', accion: 'Despeja viento-calor cefálico, rigidez de nuca, lumbalgia y calma el espíritu.' },
    'SJ-4': { code: 'SJ-4', name: 'Yangchi', meridian: 'SJ', shuCat: 'Yuan de San Jiao', ptElement: 'fuego', loc: 'Pliegue dorsal de la muñeca, depresión cubital al extensor común de los dedos.', accion: 'Relaja la muñeca, regula el Yuan Qi a través de San Jiao y alivia sequedad bucal.' },
    'VB-40': { code: 'VB-40', name: 'Qiuxu', meridian: 'VB', shuCat: 'Yuan de Vesícula Biliar', ptElement: 'madera', loc: 'Depresión anterior e inferior al maléolo lateral.', accion: 'Moviliza Qi de VB e Hígado (suspiros, dolor costal) y es punto clave en esguince lateral de tobillo.' },

    // MU (Alarma Anterior)
    'P-1': { code: 'P-1', name: 'Zhongfu', meridian: 'P', shuCat: 'Mu de Pulmón', ptElement: 'metal', loc: 'Región infraclavicular lateral, 1.er espacio intercostal a 6 cun de la línea media.', accion: 'Despeja y hace descender el Qi de Pulmón, alivia tos, disnea, asma y opresión torácica.' },
    'E-25': { code: 'E-25', name: 'Tianshu', meridian: 'E', shuCat: 'Mu de Intestino Grueso', ptElement: 'tierra', loc: 'Abdomen medio, 2 cun lateral al centro del ombligo.', accion: 'Regula tránsito intestinal (estreñimiento y diarrea), distensión, gases y colon irritable.' },
    'Ren-12': { code: 'Ren-12', name: 'Zhongwan', meridian: 'Ren', shuCat: 'Mu de Estómago · Maestro de los Fu', ptElement: 'tierra', loc: 'Línea media epigástrica, 4 cun sobre el ombligo.', accion: 'Eje central digestivo: gastritis, reflujo, distensión, náuseas y transformación de Humedad-Flema.' },
    'H-13': { code: 'H-13', name: 'Zhangmen', meridian: 'H', shuCat: 'Mu de Bazo · Maestro de los Zang', ptElement: 'tierra', loc: 'Flanco abdominal, justo bajo el extremo libre de la 11.ª costilla.', accion: 'Armoniza Hígado-Bazo: distensión abdominal, gases/borborigmos y colon irritable por estrés.' },
    'Ren-14': { code: 'Ren-14', name: 'Juque', meridian: 'Ren', shuCat: 'Mu de Corazón', ptElement: 'fuego', loc: 'Línea media epigástrica alta, 6 cun sobre el ombligo.', accion: 'Calma ansiedad/palpitaciones de origen emocional y desciende el Qi rebelde de Estómago.' },
    'Ren-4': { code: 'Ren-4', name: 'Guanyuan', meridian: 'Ren', shuCat: 'Mu de Intestino Delgado · Cruce 3 Yin', ptElement: 'fuego', loc: 'Línea media infraumbilical, 3 cun bajo el ombligo.', accion: 'Tonifica profundamente Yuan Qi, Riñón (Yin/Yang) y Sangre: agotamiento, frío interno y ginecología.' },
    'Ren-3': { code: 'Ren-3', name: 'Zhongji', meridian: 'Ren', shuCat: 'Mu de Vejiga · Cruce 3 Yin', ptElement: 'agua', loc: 'Línea media infraumbilical, 4 cun bajo el ombligo.', accion: 'Regula Vejiga y Útero: cistitis, incontinencia, nocturia, leucorrea y dismenorrea.' },
    'VB-25': { code: 'VB-25', name: 'Jingmen', meridian: 'VB', shuCat: 'Mu de Riñón', ptElement: 'agua', loc: 'Flanco posterolateral, bajo el extremo libre de la 12.ª costilla.', accion: 'Tonifica Riñón, regula vías del agua, alivia dolor lumbar lateral y diarrea fría.' },
    'Ren-17': { code: 'Ren-17', name: 'Danzhong', meridian: 'Ren', shuCat: 'Mu de Pericardio · Maestro del Qi', ptElement: 'fuego', loc: 'Centro esternal, 4.º espacio intercostal (línea intermamilar).', accion: 'Desbloquea el Qi torácico: angustia, opresión en el pecho, suspiros, ansiedad y disnea.' },
    'Ren-5': { code: 'Ren-5', name: 'Shimen', meridian: 'Ren', shuCat: 'Mu de San Jiao', ptElement: 'fuego', loc: 'Línea media infraumbilical, 2 cun bajo el ombligo.', accion: 'Activa el Yuan Qi y la transformación de líquidos en el Jiao Inferior.' },
    'VB-24': { code: 'VB-24', name: 'Riyue', meridian: 'VB', shuCat: 'Mu de Vesícula Biliar', ptElement: 'madera', loc: 'Hipocondrio anterior, 7.º espacio intercostal sobre la línea mamilar.', accion: 'Drena Calor-Humedad de Hígado y VB, alivia dolor hipocondrial, boca amarga y náuseas.' },
    'H-14': { code: 'H-14', name: 'Qimen', meridian: 'H', shuCat: 'Mu de Hígado', ptElement: 'madera', loc: 'Tórax inferior, 6.º espacio intercostal sobre la línea mamilar.', accion: 'Desbloquea Qi de Hígado invadiendo Estómago (reflujo, eructos, opresión costal y suspiros).' },

    // SHU DORSALES (Asentimiento)
    'V-13': { code: 'V-13', name: 'Feishu', meridian: 'V', shuCat: 'Shu Dorsal de Pulmón (T3)', ptElement: 'metal', loc: 'Espalda alta, 1.5 cun lateral al borde inferior de T3.', accion: 'Tonifica Qi y Yin de Pulmón, refuerza defensas (rinitis, asma, tos crónica) y alivia pena.' },
    'V-14': { code: 'V-14', name: 'Jueyinshu', meridian: 'V', shuCat: 'Shu Dorsal de Pericardio (T4)', ptElement: 'fuego', loc: 'Espalda alta, 1.5 cun lateral al borde inferior de T4.', accion: 'Desahoga opresión torácica emocional, regula palpitaciones y calma ansiedad.' },
    'V-15': { code: 'V-15', name: 'Xinshu', meridian: 'V', shuCat: 'Shu Dorsal de Corazón (T5)', ptElement: 'fuego', loc: 'Región interescapular, 1.5 cun lateral al borde inferior de T5.', accion: 'Nutre Corazón, calma el Shen, mejora sueño/memoria y alivia dorsalgia interescapular.' },
    'V-17': { code: 'V-17', name: 'Geshu', meridian: 'V', shuCat: 'Maestro de la Sangre y Diafragma (T7)', ptElement: 'fuego', loc: '1.5 cun lateral al borde inferior de T7.', accion: 'Nutre y aviva la Sangre y relaja el diafragma (hipo, reflujo, suspiros).' },
    'V-18': { code: 'V-18', name: 'Ganshu', meridian: 'V', shuCat: 'Shu Dorsal de Hígado (T9)', ptElement: 'madera', loc: 'Región dorsal media, 1.5 cun lateral al borde inferior de T9.', accion: 'Moviliza Qi de Hígado, nutre Sangre hepática, beneficia ojos/tendones y contracturas dorsales.' },
    'V-19': { code: 'V-19', name: 'Danshu', meridian: 'V', shuCat: 'Shu Dorsal de Vesícula Biliar (T10)', ptElement: 'madera', loc: '1.5 cun lateral al borde inferior de T10.', accion: 'Despeja Calor-Humedad hepatobiliar (boca amarga) y armoniza Shaoyang.' },
    'V-20': { code: 'V-20', name: 'Pishu', meridian: 'V', shuCat: 'Shu Dorsal de Bazo (T11)', ptElement: 'tierra', loc: 'Región dorsolumbar, 1.5 cun lateral al borde inferior de T11.', accion: 'Tonifica Qi y Yang de Bazo, mejora digestión/energía, transforma Humedad y genera Sangre.' },
    'V-21': { code: 'V-21', name: 'Weishu', meridian: 'V', shuCat: 'Shu Dorsal de Estómago (T12)', ptElement: 'tierra', loc: 'Unión toracolumbar, 1.5 cun lateral al borde inferior de T12.', accion: 'Armoniza Estómago, desciende el Qi rebelde (gastritis, reflujo, pesadez) y alivia dorsolumbalgia.' },
    'V-22': { code: 'V-22', name: 'Sanjiaoshu', meridian: 'V', shuCat: 'Shu Dorsal de San Jiao (L1)', ptElement: 'fuego', loc: 'Región lumbar alta, 1.5 cun lateral al borde inferior de L1.', accion: 'Regula los tres calentadores, el metabolismo del agua (edema, distensión) y zona lumbar.' },
    'V-23': { code: 'V-23', name: 'Shenshu', meridian: 'V', shuCat: 'Shu Dorsal de Riñón (L2)', ptElement: 'agua', loc: 'Región lumbar, 1.5 cun lateral al borde inferior de L2.', accion: 'Tonifica Yin, Yang y Jing de Riñón; pilar en lumbalgia crónica, agotamiento, tinnitus y nocturia.' },
    'V-25': { code: 'V-25', name: 'Dachangshu', meridian: 'V', shuCat: 'Shu Dorsal de Int. Grueso (L4)', ptElement: 'metal', loc: 'Región lumbar baja (cresta ilíaca), 1.5 cun lateral a L4.', accion: 'Punto local clave en lumbalgia baja, discopatía L4–L5, ciática y tránsito intestinal.' },
    'V-27': { code: 'V-27', name: 'Xiaochangshu', meridian: 'V', shuCat: 'Shu Dorsal de Int. Delgado (S1)', ptElement: 'fuego', loc: 'Región sacra, 1.5 cun lateral a nivel del 1.er agujero sacro.', accion: 'Trata sacroileítis, dolor lumbosacro, leucorrea y alteraciones urinarias.' },
    'V-28': { code: 'V-28', name: 'Pangguangshu', meridian: 'V', shuCat: 'Shu Dorsal de Vejiga (S2)', ptElement: 'agua', loc: 'Región sacra, 1.5 cun lateral a nivel del 2.º agujero sacro.', accion: 'Regula micción (cistitis, incontinencia, nocturia), Calor-Humedad inferior y dolor sacro.' },

    // LUO EXTRAORDINARIOS Y XI DE VASOS MARAVILLOSOS + APOYO CLÍNICO
    'Ren-15': { code: 'Ren-15', name: 'Jiuwei', meridian: 'Ren', shuCat: 'Luo de Ren Mai', ptElement: 'extra', loc: 'Línea media, 1 cun bajo la unión xifoesternal.', accion: 'Abre el pecho, serena profundamente el Shen y nutre los órganos Yin.' },
    'Du-1': { code: 'Du-1', name: 'Changqiang', meridian: 'Du', shuCat: 'Luo de Du Mai', ptElement: 'extra', loc: 'Punto medio entre la punta del cóccix y el ano.', accion: 'Comunica Du y Ren Mai, trata coccigodinia, hemorroides y regula la base de la columna.' },
    'B-21': { code: 'B-21', name: 'Dabao', meridian: 'B', shuCat: 'Gran Luo del Bazo', ptElement: 'tierra', loc: 'Línea axilar media, 6.º espacio intercostal.', accion: 'Gobierna todos los Luo sanguíneos: alivia dolor muscular generalizado (fibromialgia).' },
    'E-18': { code: 'E-18', name: 'Rugen', meridian: 'E', shuCat: 'Salida del Gran Luo de Estómago (Xuli)', ptElement: 'tierra', loc: '5.º espacio intercostal sobre la línea mamilar.', accion: 'Descongestiona tórax y diafragma, regula Zong Qi y alivia opresión costal.' },
    'R-9': { code: 'R-9', name: 'Zhubin', meridian: 'R', shuCat: 'Xi de Yin Wei Mai', ptElement: 'agua', loc: 'Cara medial de la pierna, 5 cun sobre R-3.', accion: 'Despeja Flema del Corazón, calma fuerte ansiedad/angustia emocional.' },
    'VB-35': { code: 'VB-35', name: 'Yangjiao', meridian: 'VB', shuCat: 'Xi de Yang Wei Mai', ptElement: 'madera', loc: 'Cara lateral de la pierna, 7 cun sobre el maléolo externo tras el peroné.', accion: 'Alivia dolor agudo en el canal Shaoyang (ciática lateral) y opresión hipocondrial.' },
    'R-8': { code: 'R-8', name: 'Jiaoxin', meridian: 'R', shuCat: 'Xi de Yin Qiao Mai', ptElement: 'agua', loc: '2 cun sobre R-3, 0.5 cun anterior a R-7 tras el borde tibial.', accion: 'Regula sangrados uterinos funcionales, menstruación irregular y dolor pélvico.' },
    'V-59': { code: 'V-59', name: 'Fuyang', meridian: 'V', shuCat: 'Xi de Yang Qiao Mai', ptElement: 'agua', loc: 'Pierna posterolateral, 3 cun directamente sobre V-60.', accion: 'Activa Yang Qiao Mai en lumbociática unilateral, pesadez de piernas y tobillo externo.' },
    'B-6': { code: 'B-6', name: 'Sanyinjiao', meridian: 'B', shuCat: 'Cruce de los 3 Yin de Pierna', ptElement: 'tierra', loc: '3 cun sobre la punta del maléolo medial.', accion: 'Fortalece Bazo, nutre Sangre/Yin de Hígado y Riñón, regula ginecología y calma el Shen.' },
    'B-10': { code: 'B-10', name: 'Xuehai', meridian: 'B', shuCat: 'Mar de la Sangre', ptElement: 'tierra', loc: '2 cun sobre el borde superomedial de la rótula.', accion: 'Nutre, aviva y refresca la Sangre (ginecología, piel y rodilla).' },
    'R-6': { code: 'R-6', name: 'Zhaohai', meridian: 'R', shuCat: 'Apertura Yin Qiao Mai', ptElement: 'agua', loc: '1 cun bajo el maléolo medial.', accion: 'Nutre el Yin renal, humedece garganta y regula el sueño.' },
    'VB-20': { code: 'VB-20', name: 'Fengchi', meridian: 'VB', shuCat: 'Punto Maestro Occipital / Viento', ptElement: 'madera', loc: 'Base occipital entre ECOM y trapecio.', accion: 'Elimina Viento, subyuga Yang de Hígado y trata cefalea, vértigo, hipertensión y cervicalgia.' },
    'VB-21': { code: 'VB-21', name: 'Jianjing', meridian: 'VB', shuCat: 'Punto Maestro Trapecio Superior', ptElement: 'madera', loc: 'Punto más alto del hombro entre Du-14 y acromion.', accion: 'Descontractura trapecios/cuello y hace descender el Qi (precaución en embarazo).' },
    'VB-30': { code: 'VB-30', name: 'Huantiao', meridian: 'VB', shuCat: 'Punto Maestro Cadera y Ciática', ptElement: 'madera', loc: 'Región glútea profunda entre trocánter mayor y hiato sacro.', accion: 'Libera nervio ciático/piriforme, desbloquea cadera y lumbociática irradiada.' },
    'VB-39': { code: 'VB-39', name: 'Xuanzhong', meridian: 'VB', shuCat: 'Maestro de la Médula', ptElement: 'madera', loc: '3 cun sobre el maléolo externo en el borde anterior del peroné.', accion: 'Nutre Médula, cerebro y huesos; trata rigidez cervical, memoria y debilidad articular.' },
    'V-10': { code: 'V-10', name: 'Tianzhu', meridian: 'V', shuCat: 'Ventana del Cielo · Suboccipital', ptElement: 'agua', loc: 'Nuca, 1.3 cun lateral a la línea media en borde externo del trapecio.', accion: 'Descomprime musculatura suboccipital, cefalea tensional y pesadez cefálica.' },
    'IG-10': { code: 'IG-10', name: 'Shousanli', meridian: 'IG', shuCat: 'Punto Clave Antebrazo / Epicóndilo', ptElement: 'metal', loc: '2 cun distal a IG-11 en el borde posterorradial del antebrazo.', accion: 'Desinflama extensores en epicondilitis, hombro doloroso y tonifica el Qi.' },
    'IG-15': { code: 'IG-15', name: 'Jianyu', meridian: 'IG', shuCat: 'Punto Maestro Anterior de Hombro', ptElement: 'metal', loc: 'Depresión anteroinferior al acromion al abducir el brazo.', accion: 'Libera articulación glenohumeral en manguito rotador, bursitis y hombro congelado.' },
    'IG-20': { code: 'IG-20', name: 'Yingxiang', meridian: 'IG', shuCat: 'Cruce IG–Estómago (Fosas Nasales)', ptElement: 'metal', loc: 'Surco nasogeniano junto al borde lateral del ala nasal.', accion: 'Ventila nariz y senos paranasales en rinitis alérgica, congestión y sinusitis.' },
    'SJ-14': { code: 'SJ-14', name: 'Jianliao', meridian: 'SJ', shuCat: 'Punto Posterolateral de Hombro', ptElement: 'fuego', loc: 'Depresión posteroinferior al acromion.', accion: 'Desinflama tendones posteriores/laterales del manguito rotador y mejora abducción.' },
    'SJ-17': { code: 'SJ-17', name: 'Yifeng', meridian: 'SJ', shuCat: 'Cruce SJ–VB (Oído y ATM)', ptElement: 'fuego', loc: 'Detrás del lóbulo auricular entre mastoides y rama mandibular.', accion: 'Trata tinnitus, otalgia, bruxismo/ATM y parálisis facial.' },
    'ID-9': { code: 'ID-9', name: 'Jianzhen', meridian: 'ID', shuCat: 'Punto Posterior de Hombro', ptElement: 'fuego', loc: '1 cun sobre el extremo del pliegue axilar posterior.', accion: 'Libera infraespinoso, redondo menor y dolor escapulohumeral posterior.' },
    'E-6': { code: 'E-6', name: 'Jiache', meridian: 'E', shuCat: 'Punto Local Masetero', ptElement: 'tierra', loc: 'Sobre el vientre del músculo masetero, anterosuperior al ángulo mandibular.', accion: 'Relaja contractura mandibular en bruxismo, trismus y odontalgia inferior.' },
    'E-7': { code: 'E-7', name: 'Xiaguan', meridian: 'E', shuCat: 'Punto Local Articulación ATM', ptElement: 'tierra', loc: 'Depresión inferior al arco cigomático y anterior al cóndilo mandibular.', accion: 'Descomprime directamente la articulación temporomandibular (ATM) y neuralgia facial.' },
    'E-29': { code: 'E-29', name: 'Guilai', meridian: 'E', shuCat: 'Punto Ginecológico Hipogástrico', ptElement: 'tierra', loc: '4 cun bajo el ombligo y 2 cun lateral a Ren-3.', accion: 'Calienta y mueve la Sangre en el Útero: dismenorrea, amenorrea y dolor pélvico.' },
    'E-35': { code: 'E-35', name: 'Dubi', meridian: 'E', shuCat: 'Ojo Lateral de la Rodilla', ptElement: 'tierra', loc: 'Depresión lateral al ligamento rotuliano.', accion: 'Lubrica y desinflama directamente la cápsula articular en gonalgia y artrosis.' },
    'E-38': { code: 'E-38', name: 'Tiaokou', meridian: 'E', shuCat: 'Punto Distal Empírico de Hombro', ptElement: 'tierra', loc: '8 cun bajo la rodilla sobre la cara anterolateral tibial.', accion: 'Libera a distancia la movilidad aguda en hombro congelado y tendinopatía de hombro.' },
    'Ren-6': { code: 'Ren-6', name: 'Qihai', meridian: 'Ren', shuCat: 'Mar del Qi', ptElement: 'extra', loc: '1.5 cun bajo el ombligo.', accion: 'Tonifica y moviliza el Qi original y eleva el Qi hundido.' },
    'Du-4': { code: 'Du-4', name: 'Mingmen', meridian: 'Du', shuCat: 'Puerta de la Vida (L2)', ptElement: 'fuego', loc: 'Bajo la apófisis espinosa de L2.', accion: 'Calienta el Yang de Riñón (ideal con Moxa) y fortalece la columna lumbar.' },
    'Du-14': { code: 'Du-14', name: 'Dazhui', meridian: 'Du', shuCat: 'Reunión de todos los Meridianos Yang (C7)', ptElement: 'extra', loc: 'Bajo la apófisis espinosa de C7.', accion: 'Regula el Yang defensivo (Wei Qi), despeja Calor o tonifica con Moxa y libera cuello.' },
    'Du-20': { code: 'Du-20', name: 'Baihui', meridian: 'Du', shuCat: 'Cima del Yang · Mar de la Médula', ptElement: 'extra', loc: 'Vértice craneal en la línea media.', accion: 'Calma el Shen, eleva el Qi hundido y despeja memoria/concentración y vértigo.' },
    'Yintang': { code: 'Yintang', name: 'Yintang (Ex-CC-3)', meridian: 'Extra', shuCat: 'Punto Extra · Calmar el Shen y Nariz', ptElement: 'extra', loc: 'Entrecejo, punto medio entre ambas cejas.', accion: 'Sedante inmediato en ansiedad/insomnio, alivia cefalea frontal y descongestiona rinitis.' },
    'Taiyang': { code: 'Taiyang', name: 'Taiyang (Ex-CC-9)', meridian: 'Extra', shuCat: 'Punto Extra · Sienes / Migraña', ptElement: 'extra', loc: 'Depresión temporal 1 cun tras el canto externo y ceja.', accion: 'Alivia migraña hemicraneal, cefalea tensional temporal y fatiga ocular.' }
  };

  // ==================== PROTOCOLOS MULTICANAL PARA LOS 24 SÍNDROMES MTC ====================
  // Cada síndrome combina:
  // 1) puntosShu: Puntos Shu Antiguos multicanal (canal afectado + Madre/Hijo Wu Xing + Biao-Li + ejes inter-orgánicos) -> se iluminan en la figura.
  // 2) puntosOtros: Puntos Comando (Shu, Mu, Luo, Yuan, Xi), Vasos Maravillosos y puntos maestros sinérgicos.
  const SYNDROME_PROTOCOLS = {
    gan_qi_yu: {
      id: 'gan_qi_yu',
      nombre: 'Estancamiento de Qi de Hígado',
      pinyin: 'Gan Qi Yu Jie',
      organo: 'Hígado / VB',
      logicaMulticanal: 'Desbloquea Madera (Hígado + cupla VB), moviliza el pivote Shaoyang/Jueyin de mano (SJ-6, Pc-7), protege a la Tierra para evitar que la Madera invada al Bazo (B-3, E-36) y regula el descenso con Metal (P-8).',
      puntosShu: ['H-3', 'VB-34', 'VB-41', 'SJ-6', 'Pc-7', 'B-3', 'E-36', 'P-8'],
      puntosOtros: ['IG-4', 'Pc-6', 'Ren-17', 'H-14', 'V-18', 'H-5', 'Yintang']
    },
    wei_qi_shang_ni: {
      id: 'wei_qi_shang_ni',
      nombre: 'Rebeldía de Qi de Estómago / Hígado invadiendo Estómago',
      pinyin: 'Wei Qi Shang Ni / Gan Fan Wei',
      organo: 'Estómago + Hígado',
      logicaMulticanal: 'Restaura el descenso de Yangming (E-36, E-44), frena la agresión de Madera sobre Tierra (H-3, VB-34), sostiene Bazo (B-3) y relaja tórax/diafragma por Jueyin de mano (Pc-3) y cupla Chong–Yin Wei.',
      puntosShu: ['E-36', 'E-44', 'H-3', 'VB-34', 'B-3', 'Pc-3'],
      puntosOtros: ['Pc-6', 'B-4', 'Ren-12', 'V-21', 'H-14', 'V-17']
    },
    gan_pi_bu_he: {
      id: 'gan_pi_bu_he',
      nombre: 'Desarmonía Hígado – Bazo (Madera invade Tierra)',
      pinyin: 'Gan Pi Bu He',
      organo: 'Hígado + Bazo',
      logicaMulticanal: 'Serena el exceso de Madera (H-3, VB-34) mientras tonifica y seca la Tierra agredida (B-3, B-9, E-36) usando E-43 (punto Madera dentro de Estómago) para cortar distensión, gases y colon irritable.',
      puntosShu: ['H-3', 'VB-34', 'B-3', 'B-9', 'E-36', 'E-43'],
      puntosOtros: ['H-13', 'E-25', 'V-18', 'V-20', 'Pc-6', 'B-6']
    },
    gan_huo_shang_yan: {
      id: 'gan_huo_shang_yan',
      nombre: 'Ascenso de Fuego de Hígado',
      pinyin: 'Gan Huo Shang Yan',
      organo: 'Hígado / VB',
      logicaMulticanal: 'Drena al Hijo Fuego en Hígado y VB (H-2, VB-38, VB-43), atrae el calor hacia abajo por Riñón (R-1, R-2), pacifica el Shen en Corazón (C-7) y descarga el exceso cefálico vía Yangming (E-44, IG-4).',
      puntosShu: ['H-2', 'VB-38', 'VB-43', 'R-1', 'R-2', 'C-7', 'E-44'],
      puntosOtros: ['VB-20', 'Taiyang', 'IG-4', 'V-18', 'V-19', 'B-6']
    },
    gan_yang_shang_kang: {
      id: 'gan_yang_shang_kang',
      nombre: 'Ascenso de Yang de Hígado',
      pinyin: 'Gan Yang Shang Kang',
      organo: 'Hígado / Riñón',
      logicaMulticanal: 'No solo baja el Yang en Madera (H-3, VB-41, VB-43): nutre el Agua Madre en Riñón e Hígado (R-3, R-7, H-8), apoya desde Metal (P-9 genera Agua y modera Madera) y nutre Sangre desde Bazo (B-3).',
      puntosShu: ['H-3', 'H-8', 'R-3', 'R-7', 'VB-43', 'VB-41', 'P-9', 'B-3'],
      puntosOtros: ['VB-20', 'SJ-5', 'IG-4', 'B-6', 'R-6', 'V-18', 'V-23']
    },
    gan_xue_xu: {
      id: 'gan_xue_xu',
      nombre: 'Deficiencia de Sangre de Hígado',
      pinyin: 'Gan Xue Xu',
      organo: 'Hígado + Bazo + Riñón',
      logicaMulticanal: 'Tonifica el Agua Madre de Hígado (H-8, R-3, R-10 — Hígado y Riñón comparten origen), activa la fábrica postnatal de Sangre en Bazo-Estómago (E-36, B-3) y armoniza con Corazón que gobierna Xue (C-7).',
      puntosShu: ['H-8', 'H-3', 'E-36', 'B-3', 'R-3', 'R-10', 'C-7'],
      puntosOtros: ['B-10', 'V-17', 'B-6', 'V-18', 'V-20', 'Ren-4']
    },
    pi_qi_xu: {
      id: 'pi_qi_xu',
      nombre: 'Deficiencia de Qi de Bazo',
      pinyin: 'Pi Qi Xu',
      organo: 'Bazo / Estómago',
      logicaMulticanal: 'Aplica tonificación Madre Fuego -> Tierra en Bazo y Estómago (B-2, B-3, E-41, E-36), apoya desde Fuego Ministerial (Pc-7), conecta el eje Taiyin con Pulmón (P-9) y contiene a la Madera (H-3).',
      puntosShu: ['B-2', 'B-3', 'E-36', 'E-41', 'P-9', 'Pc-7', 'H-3'],
      puntosOtros: ['Ren-12', 'H-13', 'V-20', 'V-21', 'Ren-6', 'B-6']
    },
    pi_yang_xu: {
      id: 'pi_yang_xu',
      nombre: 'Deficiencia de Yang de Bazo',
      pinyin: 'Pi Yang Xu',
      organo: 'Bazo + Riñón',
      logicaMulticanal: 'Calienta la Tierra con sus puntos Fuego (B-2, E-41, B-3, E-36), drena Humedad fría (B-9) y enciende la base de Fuego de Riñón (R-7, R-3 + Mingmen) que calienta el caldero digestivo.',
      puntosShu: ['B-2', 'B-3', 'B-9', 'E-36', 'E-41', 'R-7', 'R-3'],
      puntosOtros: ['Du-4', 'Ren-4', 'Ren-6', 'Ren-12', 'V-20', 'V-23', 'E-25']
    },
    shi_kun_pi: {
      id: 'shi_kun_pi',
      nombre: 'Humedad / Flema-Humedad obstruyendo el Bazo',
      pinyin: 'Shi Kun Pi / Tan Shi',
      organo: 'Bazo / Triple Recalentador',
      logicaMulticanal: 'Drena Humedad en Tierra (B-9, B-5 Hijo Metal, B-3, E-36) y abre simultáneamente los tres niveles del metabolismo del agua: Pulmón arriba (P-5), San Jiao al medio (SJ-6) y movimiento de Madera (VB-34).',
      puntosShu: ['B-9', 'B-5', 'B-3', 'E-36', 'P-5', 'SJ-6', 'VB-34'],
      puntosOtros: ['E-40', 'Ren-12', 'B-6', 'V-20', 'V-22', 'Pc-6']
    },
    tan_zu_fei: {
      id: 'tan_zu_fei',
      nombre: 'Flema – Humedad o Flema – Calor en Pulmón',
      pinyin: 'Tan Zu Fei',
      organo: 'Pulmón + Bazo',
      logicaMulticanal: '«El Bazo genera la Flema y el Pulmón la almacena»: despeja Pulmón y su cupla IG (P-5, P-8, IG-11), corta la raíz productora de mucosidad en Bazo-Estómago (E-36, B-3, B-9) y abre el tórax (Pc-5).',
      puntosShu: ['P-5', 'P-8', 'IG-11', 'E-36', 'B-3', 'B-9', 'Pc-5'],
      puntosOtros: ['E-40', 'P-7', 'P-1', 'V-13', 'V-20', 'Ren-17', 'Ren-12']
    },
    wei_re: {
      id: 'wei_re',
      nombre: 'Calor / Fuego de Estómago',
      pinyin: 'Wei Re / Wei Huo',
      organo: 'Estómago / IG',
      logicaMulticanal: 'Enfría ambos tramos del canal Yangming (E-44 Agua, E-45 Sedación Metal, E-36, IG-11, IG-2), eleva el Agua renal para proteger líquidos (R-2, R-3) y drena Fuego hepático asociado (H-2).',
      puntosShu: ['E-44', 'E-45', 'E-36', 'IG-11', 'IG-2', 'R-2', 'H-2'],
      puntosOtros: ['E-34', 'Ren-12', 'E-25', 'Pc-6', 'B-6']
    },
    wei_yin_xu: {
      id: 'wei_yin_xu',
      nombre: 'Deficiencia de Yin de Estómago',
      pinyin: 'Wei Yin Xu',
      organo: 'Estómago + Riñón + Bazo',
      logicaMulticanal: 'Regenera líquidos gástricos combinando Tierra (E-36, B-3), irrigación profunda desde el Agua de Riñón (R-3, R-10), humectación desde Taiyin Pulmón (P-9, P-5) y apertura de líquidos (SJ-2).',
      puntosShu: ['E-36', 'B-3', 'R-3', 'R-10', 'P-9', 'P-5', 'SJ-2'],
      puntosOtros: ['Ren-12', 'B-6', 'R-6', 'Ren-4']
    },
    shen_yin_xu: {
      id: 'shen_yin_xu',
      nombre: 'Deficiencia de Yin de Riñón',
      pinyin: 'Shen Yin Xu',
      organo: 'Riñón + Pulmón + Hígado',
      logicaMulticanal: 'Además del canal de Riñón (R-7 Madre Metal, R-3, R-10 y R-2 si hay calor vacío), tonifica su Madre en Pulmón («Metal genera Agua»: P-8, P-9, P-5), nutre el eje Agua–Madera (H-8), modera el Fuego (C-3) y sostiene desde Tierra (B-3).',
      puntosShu: ['R-7', 'R-3', 'R-10', 'R-2', 'P-8', 'P-9', 'P-5', 'H-8', 'C-3', 'B-3'],
      puntosOtros: ['P-7', 'R-6', 'B-6', 'V-23', 'VB-25', 'Ren-4', 'C-6']
    },
    shen_yang_xu: {
      id: 'shen_yang_xu',
      nombre: 'Deficiencia de Yang de Riñón',
      pinyin: 'Shen Yang Xu',
      organo: 'Riñón + Bazo + Pulmón',
      logicaMulticanal: 'Tonifica Riñón y su Madre Metal (R-7, R-3, P-9), refuerza el Yang postnatal de Tierra (E-36, B-2, B-3) que sostiene al prenatal, activa el Yang de la cupla Vejiga (V-67, V-40) y calienta Du/Ren Mai.',
      puntosShu: ['R-7', 'R-3', 'P-9', 'E-36', 'B-2', 'B-3', 'V-67', 'V-40'],
      puntosOtros: ['Du-4', 'Ren-4', 'Ren-6', 'V-23', 'V-20', 'B-6']
    },
    shen_jing_bu_zu: {
      id: 'shen_jing_bu_zu',
      nombre: 'Deficiencia de Esencia (Jing) de Riñón',
      pinyin: 'Shen Jing Bu Zu',
      organo: 'Riñón + Médula + Bazo/Hígado',
      logicaMulticanal: 'Consolida Riñón y su Madre Pulmón (R-3, R-7, P-9), repone el Jing prenatal desde el Qi/Sangre postnatal de Tierra (E-36, B-3), nutre Sangre hepática («Jing y Xue tienen la misma fuente»: H-8) y nutre cerebro/Shen (C-7).',
      puntosShu: ['R-3', 'R-7', 'P-9', 'E-36', 'B-3', 'H-8', 'C-7'],
      puntosOtros: ['VB-39', 'Du-20', 'V-23', 'V-17', 'Ren-4', 'B-6']
    },
    xin_shen_bu_jiao: {
      id: 'xin_shen_bu_jiao',
      nombre: 'Desarmonía Corazón – Riñón (Agua y Fuego)',
      pinyin: 'Xin Shen Bu Jiao',
      organo: 'Corazón + Riñón',
      logicaMulticanal: 'Hace descender el Fuego de Corazón/Pericardio (C-7, C-3 punto Agua dentro del Fuego, Pc-7) mientras eleva el Agua de Riñón apoyada por Metal (R-3, R-7, R-2, R-1, P-9) y destraba el puente Madera (H-3).',
      puntosShu: ['C-7', 'C-3', 'Pc-7', 'R-3', 'R-7', 'R-2', 'R-1', 'P-9', 'H-3'],
      puntosOtros: ['Pc-6', 'C-6', 'R-6', 'B-6', 'V-15', 'V-23', 'Ren-15', 'Ren-4', 'Yintang']
    },
    xin_pi_liang_xu: {
      id: 'xin_pi_liang_xu',
      nombre: 'Deficiencia Conjunta de Corazón y Bazo',
      pinyin: 'Xin Pi Liang Xu',
      organo: 'Corazón + Bazo',
      logicaMulticanal: 'Tonifica Fuego y Tierra en cadena generativa (C-9 Madre de C, C-7, B-2 Madre Fuego de B, B-3, E-36) y suma reserva de Sangre hepática (H-8) para nutrir el Corazón y estabilizar sueño y memoria.',
      puntosShu: ['C-9', 'C-7', 'B-2', 'B-3', 'E-36', 'Pc-7', 'H-8'],
      puntosOtros: ['V-15', 'V-20', 'V-17', 'Ren-12', 'Ren-14', 'B-6', 'Pc-6', 'Du-20']
    },
    xin_huo_kang_sheng: {
      id: 'xin_huo_kang_sheng',
      nombre: 'Exceso de Fuego de Corazón',
      pinyin: 'Xin Huo Kang Sheng',
      organo: 'Corazón / ID + Riñón',
      logicaMulticanal: 'Drena Fuego en Corazón, Pericardio e Int. Delgado (C-8, C-7 Hijo Tierra, C-3 Agua, Pc-8, ID-2), eleva el Agua de Riñón para controlar el Fuego (R-1, R-2, R-10) y drena la Madre Madera (H-2).',
      puntosShu: ['C-8', 'C-7', 'C-3', 'Pc-8', 'ID-2', 'R-2', 'R-1', 'H-2'],
      puntosOtros: ['Pc-6', 'Ren-15', 'B-6', 'Ren-3', 'V-15']
    },
    fei_qi_xu: {
      id: 'fei_qi_xu',
      nombre: 'Deficiencia de Qi de Pulmón (y Wei Qi)',
      pinyin: 'Fei Qi Xu',
      organo: 'Pulmón + Bazo + Riñón',
      logicaMulticanal: 'Aplica «Tonificar la Tierra para engendrar el Metal» (E-36, B-3, B-2 -> P-9, IG-11) y consolida la raíz en Riñón (R-7, R-3) para captar el Qi respiratorio y cerrar los poros (sudor espontáneo/rinitis).',
      puntosShu: ['P-9', 'IG-11', 'E-36', 'B-3', 'B-2', 'R-7', 'R-3'],
      puntosOtros: ['P-7', 'IG-4', 'IG-20', 'V-13', 'V-20', 'V-23', 'Ren-6', 'Ren-17', 'Du-14']
    },
    fei_yin_xu: {
      id: 'fei_yin_xu',
      nombre: 'Deficiencia de Yin de Pulmón',
      pinyin: 'Fei Yin Xu',
      organo: 'Pulmón + Riñón',
      logicaMulticanal: 'Generación mutua Metal–Agua («Jin Shui Xiang Sheng»): humedece Pulmón (P-9, P-5, P-10), nutre el Agua renal (R-3, R-7, R-10), genera líquidos desde Tierra (E-36, B-3) y frena el Fuego que reseca al Metal (C-3).',
      puntosShu: ['P-9', 'P-5', 'P-10', 'R-3', 'R-7', 'R-10', 'E-36', 'B-3', 'C-3'],
      puntosOtros: ['P-7', 'R-6', 'V-13', 'V-23', 'B-6', 'Ren-12', 'Ren-4', 'C-6']
    },
    shao_yang: {
      id: 'shao_yang',
      nombre: 'Síndrome Shao Yang (Bisagra Exterior-Interior)',
      pinyin: 'Shao Yang Zheng',
      organo: 'VB + San Jiao',
      logicaMulticanal: 'Armoniza los dos tramos del eje Shaoyang de mano y pie (SJ-3, SJ-6 + VB-41, VB-34, VB-43) apoyándose en su cupla interna Jueyin (H-3, Pc-5) y protegiendo el Estómago (E-36).',
      puntosShu: ['SJ-3', 'SJ-6', 'VB-41', 'VB-34', 'VB-43', 'H-3', 'Pc-5', 'E-36'],
      puntosOtros: ['SJ-5', 'Pc-6', 'VB-20', 'Du-14', 'H-14']
    },
    xue_yu: {
      id: 'xue_yu',
      nombre: 'Estasis de Sangre (Xue Yu)',
      pinyin: 'Xue Yu Zheng',
      organo: 'Corazón + Hígado + Bazo',
      logicaMulticanal: '«Si el Qi se mueve, la Sangre se mueve»: moviliza Madera (H-3, VB-34), impulsa los canales ricos en Qi y Sangre (E-36, IG-11, B-3), activa los vasos desde Corazón/Pericardio (C-7, Pc-3) y desbloquea con V-40.',
      puntosShu: ['H-3', 'VB-34', 'E-36', 'IG-11', 'B-3', 'C-7', 'Pc-3', 'V-40'],
      puntosOtros: ['IG-4', 'B-10', 'V-17', 'B-6', 'B-8', 'Pc-6']
    },
    pang_guang_shi_re: {
      id: 'pang_guang_shi_re',
      nombre: 'Calor – Humedad en Vejiga / Jiao Inferior',
      pinyin: 'Pang Guang Shi Re',
      organo: 'Vejiga + Bazo + Hígado/ID',
      logicaMulticanal: 'Despeja Vejiga y Riñón (V-66, V-65, V-40, R-2, R-10), drena la Humedad desde Bazo (B-9, B-5), limpia el canal de Hígado que rodea la uretra (H-2, H-8) y enfría el paso de Fuego desde Corazón/ID (C-8, ID-2).',
      puntosShu: ['V-66', 'V-65', 'V-40', 'B-9', 'B-5', 'R-2', 'R-10', 'H-2', 'C-8', 'ID-2'],
      puntosOtros: ['Ren-3', 'V-28', 'B-6', 'V-22', 'H-5']
    },
    gan_dan_shi_re: {
      id: 'gan_dan_shi_re',
      nombre: 'Calor – Humedad en Hígado y Vesícula Biliar',
      pinyin: 'Gan Dan Shi Re',
      organo: 'Hígado / VB + Bazo/Estómago',
      logicaMulticanal: 'Purga Calor-Humedad de Madera (VB-34, VB-38, H-2, H-8), drena la Humedad generada en Tierra (B-9, E-36, E-44) y abre la vía de eliminación por San Jiao y Yangming (SJ-6, IG-11).',
      puntosShu: ['VB-34', 'VB-38', 'H-2', 'H-8', 'B-9', 'E-36', 'E-44', 'SJ-6', 'IG-11'],
      puntosOtros: ['VB-24', 'H-14', 'V-18', 'V-19', 'B-6', 'E-40', 'Pc-6']
    }
  };

  // Protocolos por Patología enriquecidos con visión multicanal (Shu Antiguos + Otros Puntos Sinérgicos)
  const PATHOLOGY_PROTOCOLS = [
    {
      id: 'lumbalgia_ciatica',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Lumbalgia y Lumbociática (Taiyang / Shaoyang / Raíz Renal)',
      objetivo: 'Desbloquear el eje Taiyang mano-pie (ID–Vejiga) y Shaoyang (SJ–VB), relajar tendones y sostener Riñón-Pulmón.',
      puntos: ['V-40', 'V-60', 'V-65', 'ID-3', 'VB-34', 'VB-41', 'R-3', 'R-7', 'P-5'],
      puntosOtros: ['V-23', 'V-25', 'Du-4', 'VB-30', 'V-58', 'SJ-5'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Ventosas', 'Moxibustión'],
      explicacion: 'Integra el eje completo Taiyang mano-pie (ID-3 abre Du Mai + V-40, V-60, V-65), Shaoyang para irradiación y tendones (VB-34, VB-41), tonificación Agua-Metal (R-3, R-7 + P-5 que relaja reflejo dorsolumbar) y puntos locales clave.'
    },
    {
      id: 'cervicalgia_trapecios',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Cervicalgia, Tortícolis y Tensión de Trapecios',
      objetivo: 'Abrir Du Mai y Ren Mai, liberar cadenas Taiyang/Shaoyang mano-pie y relajar tendones desde Madera.',
      puntos: ['ID-3', 'V-60', 'V-65', 'SJ-3', 'VB-34', 'VB-38', 'H-3'],
      puntosOtros: ['VB-20', 'VB-21', 'V-10', 'Du-14', 'P-7', 'SJ-5'],
      tecnicas: ['Acupuntura corporal', 'Ventosas', 'Tuina / Terapia Manual'],
      explicacion: 'Combina canales homólogos mano-pie: Taiyang (ID-3 + V-60/V-65) para nuca/columna y Shaoyang (SJ-3 + VB-34/VB-38) para cuello lateral/trapecios, H-3 para contracturas por estrés y locales suboccipitales + P-7 (Comando de nuca).'
    },
    {
      id: 'hombro_codo_mano',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Hombro Doloroso, Epicondilitis y Miembro Superior',
      objetivo: 'Permeabilizar los tres Yang de mano apoyados en sus pares homólogos de pierna (Yangming, Shaoyang, Taiyang).',
      puntos: ['IG-11', 'IG-5', 'SJ-10', 'SJ-6', 'ID-8', 'E-36', 'VB-34'],
      puntosOtros: ['IG-15', 'SJ-14', 'ID-9', 'E-38', 'IG-10', 'IG-4'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Kinesiología / Ejercicio'],
      explicacion: 'Une los He-Mar de codo (IG-11, SJ-10, ID-8) con sus canales homólogos inferiores (E-36 Yangming y VB-34 Shaoyang/tendones), además de los "Tres Hombros" locales (IG-15, SJ-14, ID-9) y el empírico distal E-38.'
    },
    {
      id: 'tunel_carpiano',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Túnel Carpiano y Dolor Palmar / Muñeca',
      objetivo: 'Descomprimir Jueyin/Taiyin de mano en sinergia con sus pares inferiores (Hígado y Bazo) para desinflamar vainas.',
      puntos: ['Pc-7', 'Pc-5', 'Pc-3', 'P-9', 'C-7', 'H-3', 'B-5'],
      puntosOtros: ['Pc-6', 'SJ-4', 'SJ-5', 'IG-4'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Kinesiología / Ejercicio'],
      explicacion: 'Descomprime localmente con Pc-7 y P-9/C-7, abre el eje Jueyin mano-pie (Pc-7 + H-3) para nutrir tendones y suma B-5 (drena Humedad/edema del tejido conectivo carpiano).'
    },
    {
      id: 'gonalgia_tobillo',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Gonalgia (Rodilla), Artrosis y Esguince de Tobillo',
      objetivo: 'Nutrir hueso (Riñón) y tendón (Hígado/VB), drenar derrame sinovial (Bazo) y activar Qi-Sangre (Yangming).',
      puntos: ['E-36', 'B-9', 'VB-34', 'H-8', 'V-40', 'R-3', 'E-41', 'B-5'],
      puntosOtros: ['E-35', 'E-34', 'B-10', 'VB-40', 'VB-39'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Moxibustión'],
      explicacion: 'Abordaje integral de los 5 sistemas articulares: Bazo drena líquido inflamatorio (B-9, B-5), Hígado/VB nutren ligamentos y meniscos (H-8, VB-34), Riñón fortalece hueso/cartílago (R-3) y Estómago/IG aportan irrigación (E-36, E-41).'
    },
    {
      id: 'cefalea_migrana',
      categoria: 'Cráneo-mandibular y Cefaleas',
      nombre: 'Cefalea Tensional y Migraña (Shaoyang / Jueyin / Yangming)',
      objetivo: 'Hacer descender el Yang cefálico combinando Shaoyang mano-pie, drenaje de Madera y anclaje en Agua renal.',
      puntos: ['VB-41', 'VB-43', 'SJ-3', 'H-2', 'H-3', 'E-44', 'R-1', 'R-3'],
      puntosOtros: ['VB-20', 'Taiyang', 'Du-20', 'IG-4', 'SJ-5', 'P-7'],
      tecnicas: ['Acupuntura corporal', 'Auriculoterapia', 'Tuina / Terapia Manual'],
      explicacion: 'Coordina Shaoyang mano-pie (SJ-3 + VB-41/VB-43) para sien/ojo, Jueyin (H-2, H-3) para coronilla/estrés, Yangming (E-44 + IG-4) para frente y Shaoyin (R-1, R-3) para atraer el exceso vascular hacia los pies.'
    },
    {
      id: 'bruxismo_atm',
      categoria: 'Cráneo-mandibular y Cefaleas',
      nombre: 'Bruxismo, Disfunción ATM y Tensión Mandibular',
      objetivo: 'Enfriar tensión de Yangming (Estómago + IG), relajar tendones (Madera) y serenar la descarga nocturna del Shen.',
      puntos: ['E-44', 'E-45', 'IG-2', 'IG-5', 'H-2', 'H-3', 'VB-34', 'C-7'],
      puntosOtros: ['E-7', 'E-6', 'SJ-17', 'IG-4', 'VB-20'],
      tecnicas: ['Acupuntura corporal', 'Tuina / Terapia Manual', 'Auriculoterapia'],
      explicacion: 'Cruza los canales que atraviesan la mandíbula (Estómago E-44/E-45 + Int. Grueso IG-2/IG-5/IG-4) con la raíz tensional nocturna en Hígado/VB (H-2, H-3, VB-34), calma del sueño (C-7) y descompresión local ATM (E-7, E-6, SJ-17).'
    },
    {
      id: 'ansiedad_insomnio',
      categoria: 'Emocional, Sueño y Sistémico',
      nombre: 'Ansiedad, Estrés e Insomnio (Comunicar Fuego, Madera, Tierra y Agua)',
      objetivo: 'Serenar Corazón/Pericardio, desbloquear el Hun (Hígado), calmar la rumia (Bazo) y anclar en el Yin de Riñón.',
      puntos: ['C-7', 'C-3', 'Pc-7', 'H-3', 'R-3', 'R-1', 'B-3', 'P-9'],
      puntosOtros: ['Du-20', 'Yintang', 'Pc-6', 'Ren-17', 'B-6', 'R-6', 'V-15'],
      tecnicas: ['Acupuntura corporal', 'Auriculoterapia'],
      explicacion: 'Integra los 4 ejes del sueño: Fuego (C-7, C-3, Pc-7 calman Shen), Agua-Metal (R-3, R-1, P-9 nutren el Yin que abraza al Yang de noche), Madera (H-3 enraíza el Hun) y Tierra (B-3 frena el pensamiento obsesivo).'
    },
    {
      id: 'fatiga_energia',
      categoria: 'Emocional, Sueño y Sistémico',
      nombre: 'Fatiga Crónica, Agotamiento y Niebla Mental',
      objetivo: 'Cadena generativa completa Fuego -> Tierra -> Metal -> Agua para recargar Qi postnatal y Yuan Qi.',
      puntos: ['B-2', 'B-3', 'E-36', 'P-9', 'IG-11', 'R-7', 'R-3', 'C-7'],
      puntosOtros: ['Ren-6', 'Ren-4', 'Ren-12', 'Du-20', 'V-20', 'V-23', 'B-6'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión'],
      explicacion: 'Activa en cascada los 5 Elementos: Tierra postnatal (B-2, B-3, E-36) -> Metal respiratorio/defensivo (P-9, IG-11) -> Agua constitucional (R-7, R-3) + claridad del Shen/cerebro (C-7, Du-20).'
    },
    {
      id: 'digestivo_gastritis',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Gastritis, Reflujo, Distensión y Colon Irritable',
      objetivo: 'Armonizar Tierra (Estómago-Bazo), regular Madera (Hígado-VB) y permeabilizar San Jiao / Chong Mai.',
      puntos: ['E-36', 'E-44', 'E-43', 'B-3', 'B-9', 'H-3', 'VB-34', 'SJ-6'],
      puntosOtros: ['Ren-12', 'Pc-6', 'B-4', 'E-25', 'H-13', 'V-20', 'V-21'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión'],
      explicacion: 'No se limita a Estómago: combina Tierra (E-36, E-44, B-3, B-9) con el control emocional/autonómico de Madera (H-3, VB-34, E-43), el tránsito de San Jiao (SJ-6) y la cupla maestra Pc-6 + B-4.'
    },
    {
      id: 'respiratorio_defensas',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Tos, Asma, Rinitis Alérgica y Defensas (Wei Qi)',
      objetivo: 'Tríada Pulmón (difusión) + Bazo-Estómago (Madre Tierra, corta Flema) + Riñón (captación del Qi).',
      puntos: ['P-9', 'P-5', 'P-8', 'IG-11', 'E-36', 'B-3', 'R-7', 'R-3'],
      puntosOtros: ['P-7', 'IG-4', 'IG-20', 'Yintang', 'E-40', 'V-13', 'Du-14'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión', 'Ventosas'],
      explicacion: 'Trata simultáneamente los tres órganos de la inmunidad y respiración en MTC: Metal (P-9, P-5, IG-11), su Madre Tierra (E-36, B-3 + E-40) y la raíz de captación en Agua (R-7, R-3).'
    },
    {
      id: 'ginecologia_climaterio',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Dismenorrea, Regulación Menstrual y Bochornos / Climaterio',
      objetivo: 'Coordinar Riñón (Tiangui), Hígado (almacén de Xue), Bazo (fuente de Xue), Pulmón (Madre del Yin) y Corazón (Bao Mai).',
      puntos: ['R-3', 'R-7', 'R-2', 'H-8', 'H-3', 'VB-41', 'B-3', 'P-9', 'C-7'],
      puntosOtros: ['Ren-4', 'B-6', 'B-8', 'B-10', 'B-4', 'Pc-6', 'R-6', 'C-6', 'E-29'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión', 'Auriculoterapia'],
      explicacion: 'El Útero se conecta al Corazón por el Bao Mai y al Riñón por el Bao Luo: armoniza Agua-Metal (R-3, R-7, R-2, P-9), Madera (H-8, H-3, VB-41), Tierra (B-3) y Fuego (C-7, C-6) junto a Chong/Ren Mai.'
    }
  ];

  const TECHNIQUES_LIST = [
    'Acupuntura corporal',
    'Tonificación (A favor del canal)',
    'Sedación / Dispersión (Contra el canal)',
    'Electroacupuntura',
    'Moxibustión',
    'Ventosas',
    'Auriculoterapia',
    'Tuina / Terapia Manual',
    'Kinesiología / Ejercicio'
  ];

  function getPointInfo(code) {
    return SHU_POINTS_DB[code] || EXTRA_REFERENCE_POINTS[code] || null;
  }

  function normalizePointCode(raw) {
    if (!raw) return null;
    let t = String(raw).trim().replace(/\(.*?\)/g, '').trim();
    if (!t) return null;
    const m = t.match(/^([a-zA-Z]+)\s*-?\s*(\d+)$/);
    if (!m) return getPointInfo(t) ? t : null;

    const prefix = m[1].toUpperCase();
    const num = m[2];
    const mapPrefix = {
      P: 'P', LU: 'P',
      IG: 'IG', LI: 'IG',
      E: 'E', ST: 'E',
      B: 'B', BP: 'B', SP: 'B',
      C: 'C', HT: 'C',
      ID: 'ID', SI: 'ID',
      V: 'V', BL: 'V',
      R: 'R', KI: 'R',
      PC: 'Pc', MC: 'Pc', CS: 'Pc',
      SJ: 'SJ', TR: 'SJ', TW: 'SJ', TB: 'SJ',
      VB: 'VB', GB: 'VB',
      H: 'H', LIV: 'H', LR: 'H',
      REN: 'Ren', RM: 'Ren', VC: 'Ren', CV: 'Ren',
      DU: 'Du', DM: 'Du', VG: 'Du', GV: 'Du'
    };
    const canonPrefix = mapPrefix[prefix];
    if (!canonPrefix) return null;
    const candidate = `${canonPrefix}-${num}`;
    return getPointInfo(candidate) ? candidate : null;
  }

  function extractPointsFromString(str) {
    if (!str) return [];
    const found = [];
    const parts = String(str).split(/[,;+/\n]+/);
    parts.forEach((chunk) => {
      const clean = chunk.trim().split(/\s+/)[0];
      const norm = normalizePointCode(clean);
      if (norm && !found.includes(norm)) found.push(norm);
    });
    return found;
  }

  function buildSvgPathFromPct(pts) {
    if (!pts || pts.length === 0) return '';
    const scaled = pts.map(([xp, yp]) => [Number((xp * 12).toFixed(1)), Number((yp * 8.96).toFixed(1))]);
    return scaled.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  }

  /**
   * Calcula posiciones de etiquetas en abanico (sin colisión vertical) a izquierda/derecha de cada extremidad,
   * retornando coordenadas de la pastilla + línea guía hacia el punto exacto.
   */
  function resolveCalloutLayout(pointsToLabel, isZoomed) {
    const minGapY = isZoomed ? 2.15 : 3.9;
    const offsetX = isZoomed ? 2.1 : 3.4;

    const buckets = {
      antLeft: [],
      antRight: [],
      postLeft: [],
      postRight: []
    };

    pointsToLabel.forEach((pt) => {
      // Decidir hacia qué lado proyectar la etiqueta para no tapar el cuerpo ni cruzar otro canal
      if (pt.x < 25.2) {
        buckets.antLeft.push({ pt, side: 'left', minX: 1.5, maxX: 23.5 });
      } else if (pt.x < 50.0) {
        buckets.antRight.push({ pt, side: 'right', minX: 26.8, maxX: 48.5 });
      } else if (pt.x < 74.8) {
        buckets.postLeft.push({ pt, side: 'left', minX: 51.5, maxX: 73.2 });
      } else {
        buckets.postRight.push({ pt, side: 'right', minX: 76.4, maxX: 98.5 });
      }
    });

    const results = [];
    Object.values(buckets).forEach((list) => {
      if (list.length === 0) return;
      list.sort((a, b) => a.pt.y - b.pt.y);

      // Inicializar posición en columna limpia fuera del contorno de mano/pie
      const items = list.map((entry) => {
        const { pt, side, minX, maxX } = entry;
        let rawLx = side === 'left' ? pt.x - offsetX : pt.x + offsetX;

        if (side === 'left' && pt.x < 25.2) {
          if (pt.y >= 42 && pt.y <= 61) rawLx = Math.min(rawLx, isZoomed ? 9.4 : 8.8);
          else if (pt.y >= 70) rawLx = Math.min(rawLx, isZoomed ? 18.0 : 17.2);
        } else if (side === 'right' && pt.x < 50.0) {
          if (pt.y >= 42 && pt.y <= 61) rawLx = Math.max(rawLx, isZoomed ? 41.8 : 42.5);
          else if (pt.y >= 70) rawLx = Math.max(rawLx, isZoomed ? 32.6 : 33.4);
        } else if (side === 'left' && pt.x >= 50.0) {
          if (pt.y >= 42 && pt.y <= 61) rawLx = Math.min(rawLx, isZoomed ? 58.2 : 57.5);
          else if (pt.y >= 70) rawLx = Math.min(rawLx, isZoomed ? 67.2 : 66.5);
        } else if (side === 'right' && pt.x >= 74.8) {
          if (pt.y >= 42 && pt.y <= 61) rawLx = Math.max(rawLx, isZoomed ? 90.8 : 91.4);
          else if (pt.y >= 70) rawLx = Math.max(rawLx, isZoomed ? 82.0 : 82.6);
        }

        const lx = Math.max(minX, Math.min(maxX, rawLx));
        return {
          pt,
          side,
          lx,
          ly: pt.y
        };
      });

      // Pasadas iterativas de separación simétrica (empuja arriba y abajo por igual sin apilar todo al fondo)
      for (let iter = 0; iter < 12; iter++) {
        let moved = false;
        for (let i = 0; i < items.length - 1; i++) {
          const curr = items[i];
          const next = items[i + 1];
          const diff = next.ly - curr.ly;
          if (diff < minGapY) {
            const push = (minGapY - diff) / 2;
            curr.ly -= push;
            next.ly += push;
            moved = true;
          }
        }
        // Mantener dentro del margen superior e inferior visible
        if (items[0].ly < 4.5) {
          items[0].ly = 4.5;
          for (let i = 1; i < items.length; i++) {
            if (items[i].ly - items[i - 1].ly < minGapY) {
              items[i].ly = items[i - 1].ly + minGapY;
            }
          }
        }
        const lastIdx = items.length - 1;
        if (items[lastIdx].ly > 97.6) {
          items[lastIdx].ly = 97.6;
          for (let i = lastIdx - 1; i >= 0; i--) {
            if (items[i + 1].ly - items[i].ly < minGapY) {
              items[i].ly = items[i + 1].ly - minGapY;
            }
          }
        }
        if (!moved) break;
      }

      items.forEach((it) => results.push(it));
    });

    return results;
  }

  function createController(options = {}) {
    const onChange = options.onChange || (() => {});
    const onSendToSession = options.onSendToSession || (() => {});

    let state = {
      sindromesManuales: [],
      protocoloId: '',
      puntosSeleccionados: [],
      puntosPersonalizados: [],
      tecnicas: ['Acupuntura corporal'],
      notasPlan: ''
    };

    let activeChannelFilter = 'selected';
    let zoomRegion = 'full'; // 'full' | 'hands' | 'feet'
    let zoomScale = 1;
    let panX = 0;
    let panY = 0;
    let activePointerId = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let originPanX = 0;
    let originPanY = 0;
    let hasDragged = false;
    let suppressClickUntil = 0;
    let hoveredCode = null;
    let focusedCode = null;

    const els = {
      syndromeSyncBox: document.getElementById('treatSyndromeSyncBox'),
      protocolSelect: document.getElementById('treatProtocolSelect'),
      btnApplyProtocol: document.getElementById('btnApplyProtocol'),
      btnAppendProtocol: document.getElementById('btnAppendProtocol'),
      protocolInfoCard: document.getElementById('treatProtocolInfoCard'),
      filterBar: document.getElementById('treatMapFilterBar'),
      zoomBtnsWrap: document.getElementById('treatZoomBtns'),
      figureFrame: document.getElementById('treatFigureFrame'),
      zoomStage: document.getElementById('treatZoomStage'),
      zoomPanPill: document.getElementById('treatZoomPanPill'),
      btnResetZoomPan: document.getElementById('btnResetZoomPan'),
      channelDetailStrip: document.getElementById('treatChannelDetailStrip'),
      svgPathsContainer: document.getElementById('treatMeridianSvg'),
      markersLayer: document.getElementById('treatAcupointsLayer'),
      pointSearchInput: document.getElementById('treatPointSearch'),
      pointSearchDropdown: document.getElementById('treatPointSearchDropdown'),
      selectedCountBadge: document.getElementById('treatSelectedCountBadge'),
      btnClearPoints: document.getElementById('btnClearTreatPoints'),
      selectedPointsList: document.getElementById('treatSelectedPointsList'),
      commandTableBody: document.getElementById('treatCommandTableBody'),
      extraCommandContainer: document.getElementById('treatExtraCommandContainer'),
      techniquesContainer: document.getElementById('treatTechniquesChips'),
      notesTextarea: document.getElementById('treatNotasPlan'),
      btnSendToSession: document.getElementById('btnSendTreatToSession'),
      btnCopyToDiag: document.getElementById('btnCopyTreatToDiag'),
      printSummaryBox: document.getElementById('treatPrintSummary')
    };

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function init() {
      if (!els.markersLayer) return;
      renderProtocolOptions();
      renderCommandTable();
      renderTechniquesChips();
      bindUIEvents();
      renderAll();
    }

    function renderProtocolOptions() {
      if (!els.protocolSelect) return;
      const groups = {};
      PATHOLOGY_PROTOCOLS.forEach((p) => {
        if (!groups[p.categoria]) groups[p.categoria] = [];
        groups[p.categoria].push(p);
      });
      let html = '<option value="">— Seleccionar patología / motivo frecuente —</option>';
      Object.keys(groups).forEach((cat) => {
        html += `<optgroup label="${escapeHtml(cat)}">`;
        groups[cat].forEach((p) => {
          html += `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)} (${p.puntos.join(', ')})</option>`;
        });
        html += '</optgroup>';
      });
      els.protocolSelect.innerHTML = html;
    }

    function renderCommandTable() {
      if (!els.commandTableBody) return;
      const rowsMeta = [
        { key: 'xi', label: 'XI (Urgencia / Agudo)' },
        { key: 'luo', label: 'LUO (Enlace / Cupla)' },
        { key: 'yuan', label: 'YUAN (Fuente)' },
        { key: 'mu', label: 'MU (Alarma Anterior)' },
        { key: 'shu', label: 'SHU (Asentimiento Dorsal)' },
        { key: 'hora', label: 'HORARIO MÁXIMO', isStatic: true }
      ];

      let html = '';
      rowsMeta.forEach((rm) => {
        html += '<tr>';
        html += `<th class="cmd-row-head">${escapeHtml(rm.label)}</th>`;
        COMMAND_TABLE.forEach((col) => {
          const val = col[rm.key];
          if (rm.isStatic) {
            html += `<td class="cmd-hour-cell">${escapeHtml(val)}</td>`;
          } else {
            const pInfo = getPointInfo(val);
            html += `<td class="cmd-el-${col.element}"><button type="button" class="cmd-pt-btn" data-pt="${escapeHtml(val)}" title="${escapeHtml(pInfo?.name || '')} (${escapeHtml(pInfo?.shuCat || '')}) — ${escapeHtml(pInfo?.accion || '')}">${escapeHtml(val)}</button></td>`;
          }
        });
        html += '</tr>';
      });
      els.commandTableBody.innerHTML = html;

      if (els.extraCommandContainer) {
        const makeGroup = (title, items) => `
          <div class="cmd-extra-group">
            <span class="cmd-extra-title">${escapeHtml(title)}:</span>
            ${items
              .map((it) => {
                const pInfo = getPointInfo(it.code);
                return `
                  <button type="button" class="cmd-pt-btn cmd-extra-btn" data-pt="${escapeHtml(it.code)}" title="${escapeHtml(pInfo?.name || '')} — ${escapeHtml(pInfo?.accion || '')}">
                    <strong>${escapeHtml(it.code)}</strong> <small>${escapeHtml(it.label)}</small>
                  </button>`;
              })
              .join('')}
          </div>
        `;
        els.extraCommandContainer.innerHTML =
          makeGroup('Luo Extraordinarios', EXTRA_COMMAND_POINTS.luoExtra) +
          makeGroup('Xi Vasos Maravillosos', EXTRA_COMMAND_POINTS.xiExtra);
      }
    }

    function renderTechniquesChips() {
      if (!els.techniquesContainer) return;
      els.techniquesContainer.innerHTML = TECHNIQUES_LIST.map(
        (t) => `<button type="button" class="treat-tech-chip" data-tech="${escapeHtml(t)}">${escapeHtml(t)}</button>`
      ).join('');
    }

    function getPanLimits() {
      if (!els.figureFrame || zoomScale <= 1) return { maxX: 0, maxY: 0, w: 600, h: 450 };
      const rect = els.figureFrame.getBoundingClientRect();
      const w = rect.width || 600;
      const h = rect.height || 450;
      const maxX = ((zoomScale - 1) * w) / 2 + 44;
      const maxY = ((zoomScale - 1) * h) / 2 + 34;
      return { maxX, maxY, w, h };
    }

    function applyPanZoomTransform() {
      if (!els.zoomStage) return;
      if (zoomRegion === 'full') {
        zoomScale = 1;
        panX = 0;
        panY = 0;
      } else {
        const { maxX, maxY } = getPanLimits();
        panX = Math.max(-maxX, Math.min(maxX, panX));
        panY = Math.max(-maxY, Math.min(maxY, panY));
      }
      els.zoomStage.style.setProperty('--zoom-scale', String(zoomScale));
      els.zoomStage.style.setProperty('--pan-x', `${panX.toFixed(1)}px`);
      els.zoomStage.style.setProperty('--pan-y', `${panY.toFixed(1)}px`);
    }

    function resetZoomPanForRegion(regionKey) {
      if (regionKey === 'hands') {
        zoomScale = 1.82;
        const { maxY, h } = getPanLimits();
        panX = 0;
        panY = Math.max(-maxY, Math.min(maxY, h * 0.04));
      } else if (regionKey === 'feet') {
        zoomScale = 1.92;
        const { maxY, h } = getPanLimits();
        panX = 0;
        panY = Math.max(-maxY, Math.min(maxY, -h * 0.62));
      } else {
        zoomScale = 1;
        panX = 0;
        panY = 0;
      }
      applyPanZoomTransform();
    }

    function setZoomRegion(regionKey) {
      zoomRegion = regionKey;
      const isZoomed = regionKey === 'hands' || regionKey === 'feet';
      if (els.figureFrame) {
        els.figureFrame.classList.remove('zoom-hands', 'zoom-feet', 'is-zoomed', 'is-dragging');
        if (regionKey === 'hands') els.figureFrame.classList.add('zoom-hands', 'is-zoomed');
        if (regionKey === 'feet') els.figureFrame.classList.add('zoom-feet', 'is-zoomed');
      }
      if (els.zoomPanPill) {
        els.zoomPanPill.hidden = !isZoomed;
      }
      if (els.zoomBtnsWrap) {
        els.zoomBtnsWrap.querySelectorAll('[data-zoom-region]').forEach((b) => {
          b.classList.toggle('active', b.dataset.zoomRegion === regionKey);
        });
      }
      resetZoomPanForRegion(regionKey);
      renderMeridianPathsAndMarkers();
    }

    function togglePoint(code) {
      if (!code) return;
      const idx = state.puntosSeleccionados.indexOf(code);
      if (idx >= 0) {
        state.puntosSeleccionados.splice(idx, 1);
        if (focusedCode === code) focusedCode = null;
      } else {
        state.puntosSeleccionados.push(code);
        focusedCode = code;
      }
      renderAll();
      onChange(getData());
    }

    function applyProtocol(protoId, append = false) {
      const proto = PATHOLOGY_PROTOCOLS.find((p) => p.id === protoId);
      if (!proto) return;
      state.protocoloId = proto.id;
      if (!append) {
        state.puntosSeleccionados = [...proto.puntos];
        state.tecnicas = [...proto.tecnicas];
      } else {
        proto.puntos.forEach((pt) => {
          if (!state.puntosSeleccionados.includes(pt)) state.puntosSeleccionados.push(pt);
        });
        proto.tecnicas.forEach((tc) => {
          if (!state.tecnicas.includes(tc)) state.tecnicas.push(tc);
        });
      }
      focusedCode = proto.puntos[0] || null;
      renderAll();
      onChange(getData());
    }

    function setChannelFilter(filterKey) {
      activeChannelFilter = filterKey;
      if (els.filterBar) {
        els.filterBar.querySelectorAll('[data-map-filter]').forEach((b) => {
          b.classList.toggle('active', b.dataset.mapFilter === filterKey);
        });
      }
      renderMeridianPathsAndMarkers();
    }

    function bindUIEvents() {
      els.protocolSelect?.addEventListener('change', () => {
        const val = els.protocolSelect.value;
        state.protocoloId = val;
        if (val) {
          applyProtocol(val, false);
        } else {
          renderProtocolBanner();
          renderPrintSummary();
          onChange(getData());
        }
      });

      els.btnApplyProtocol?.addEventListener('click', () => {
        if (els.protocolSelect?.value) applyProtocol(els.protocolSelect.value, false);
      });

      els.btnAppendProtocol?.addEventListener('click', () => {
        if (els.protocolSelect?.value) applyProtocol(els.protocolSelect.value, true);
      });

      els.filterBar?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-map-filter]');
        if (!btn) return;
        setChannelFilter(btn.dataset.mapFilter);
      });

      els.zoomBtnsWrap?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-zoom-region]');
        if (!btn) return;
        setZoomRegion(btn.dataset.zoomRegion);
      });

      els.btnResetZoomPan?.addEventListener('click', (e) => {
        e.stopPropagation();
        resetZoomPanForRegion(zoomRegion);
      });

      // Arrastre táctil / mouse EXCLUSIVAMENTE cuando está activo el zoom de Brazos/Manos o Piernas/Pies
      if (els.figureFrame) {
        els.figureFrame.addEventListener(
          'click',
          (e) => {
            if (Date.now() < suppressClickUntil) {
              e.preventDefault();
              e.stopPropagation();
              suppressClickUntil = 0;
            }
          },
          true
        );

        els.figureFrame.addEventListener('pointerdown', (e) => {
          if (zoomRegion !== 'hands' && zoomRegion !== 'feet') return;
          if (e.button !== undefined && e.button !== 0) return;
          if (e.target.closest('#treatZoomPanPill')) return;

          activePointerId = e.pointerId;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          originPanX = panX;
          originPanY = panY;
          hasDragged = false;
        });

        window.addEventListener(
          'pointermove',
          (e) => {
            if (activePointerId === null || e.pointerId !== activePointerId) return;
            if (zoomRegion !== 'hands' && zoomRegion !== 'feet') {
              activePointerId = null;
              return;
            }
            const dx = e.clientX - dragStartX;
            const dy = e.clientY - dragStartY;
            if (!hasDragged && Math.hypot(dx, dy) > 6) {
              hasDragged = true;
              els.figureFrame?.classList.add('is-dragging');
            }
            if (hasDragged) {
              e.preventDefault();
              panX = originPanX + dx;
              panY = originPanY + dy;
              applyPanZoomTransform();
            }
          },
          { passive: false }
        );

        const finishPan = (e) => {
          if (activePointerId === null || e.pointerId !== activePointerId) return;
          activePointerId = null;
          els.figureFrame?.classList.remove('is-dragging');
          if (hasDragged) {
            suppressClickUntil = Date.now() + 340;
            hasDragged = false;
          }
        };

        window.addEventListener('pointerup', finishPan);
        window.addEventListener('pointercancel', finishPan);
      }

      els.markersLayer?.addEventListener('click', (e) => {
        const hit = e.target.closest('[data-pt-marker]');
        if (!hit) return;
        togglePoint(hit.dataset.ptMarker);
      });

      els.markersLayer?.addEventListener('mouseover', (e) => {
        const hit = e.target.closest('[data-pt-marker]');
        const code = hit ? hit.dataset.ptMarker : null;
        if (code !== hoveredCode) {
          hoveredCode = code;
          renderMeridianPathsAndMarkers();
        }
      });

      els.markersLayer?.addEventListener('mouseleave', () => {
        if (hoveredCode !== null) {
          hoveredCode = null;
          renderMeridianPathsAndMarkers();
        }
      });

      els.svgPathsContainer?.addEventListener('click', (e) => {
        const merGroup = e.target.closest('[data-mer-line]');
        if (!merGroup) return;
        const mer = merGroup.dataset.merLine;
        setChannelFilter(activeChannelFilter === mer ? 'selected' : mer);
      });

      document.getElementById('tab-5')?.addEventListener('click', (e) => {
        const batchBtn = e.target.closest('[data-load-pts-batch]');
        if (batchBtn) {
          const codes = batchBtn.dataset.loadPtsBatch.split(',').filter(Boolean);
          codes.forEach((c) => {
            if (!state.puntosSeleccionados.includes(c)) state.puntosSeleccionados.push(c);
          });
          const firstShu = codes.find((c) => SHU_POINTS_DB[c]);
          if (firstShu) focusedCode = firstShu;
          renderAll();
          onChange(getData(), 'syndrome_loaded');
          return;
        }
        const cmdBtn = e.target.closest('.cmd-pt-btn');
        if (cmdBtn) {
          togglePoint(cmdBtn.dataset.pt);
          return;
        }
        const jumpBtn = e.target.closest('[data-jump-mer]');
        if (jumpBtn) {
          const mer = jumpBtn.dataset.jumpMer;
          setChannelFilter(activeChannelFilter === mer ? 'selected' : mer);
          document.querySelector('.treat-figure-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }
        const techBtn = e.target.closest('.treat-tech-chip');
        if (techBtn) {
          const t = techBtn.dataset.tech;
          const idx = state.tecnicas.indexOf(t);
          if (idx >= 0) state.tecnicas.splice(idx, 1);
          else state.tecnicas.push(t);
          syncTechniquesUI();
          renderPrintSummary();
          onChange(getData());
        }
      });

      els.btnClearPoints?.addEventListener('click', () => {
        state.puntosSeleccionados = [];
        state.puntosPersonalizados = [];
        focusedCode = null;
        renderAll();
        onChange(getData());
      });

      if (els.pointSearchInput && els.pointSearchDropdown) {
        const updateDropdown = () => {
          const q = els.pointSearchInput.value.trim().toLowerCase();
          if (!q) {
            els.pointSearchDropdown.hidden = true;
            return;
          }
          const matches = Object.values({ ...EXTRA_REFERENCE_POINTS, ...SHU_POINTS_DB })
            .filter(
              (p) =>
                p.code.toLowerCase().includes(q) ||
                p.code.toLowerCase().replace('-', '').includes(q.replace('-', '')) ||
                p.name.toLowerCase().includes(q) ||
                p.shuCat.toLowerCase().includes(q) ||
                p.accion.toLowerCase().includes(q)
            )
            .slice(0, 8);

          let html = matches
            .map((p) => {
              const isSel = state.puntosSeleccionados.includes(p.code);
              const modTxt = p.wuXingMod === 'tonif' ? ' · ▲ Tonificación' : p.wuXingMod === 'sed' ? ' · ▼ Sedación' : '';
              return `
                <button type="button" class="pt-search-option ${isSel ? 'selected' : ''}" data-pick-pt="${escapeHtml(p.code)}">
                  <div>
                    <strong>${escapeHtml(p.code)} · ${escapeHtml(p.name)}</strong>
                    <span class="pt-search-role">${escapeHtml(p.shuCat)} (${escapeHtml(FIVE_ELEMENT_COLORS[p.ptElement].label)}${modTxt})</span>
                  </div>
                  <small>${escapeHtml(p.accion)}</small>
                </button>`;
            })
            .join('');

          const normExact = normalizePointCode(els.pointSearchInput.value.trim());
          if (!normExact && els.pointSearchInput.value.trim().length >= 2) {
            const rawCustom = normExact || els.pointSearchInput.value.trim();
            html += `
              <button type="button" class="pt-search-option" data-pick-custom="${escapeHtml(rawCustom)}">
                <div><strong>+ Agregar "${escapeHtml(rawCustom)}" a la lista</strong></div>
                <small>Se registrará en la receta de la sesión (la figura muestra solo los 5 Puntos Shu Antiguos).</small>
              </button>`;
          }

          els.pointSearchDropdown.innerHTML = html || '<div class="pt-search-empty">Sin coincidencias</div>';
          els.pointSearchDropdown.hidden = false;
        };

        els.pointSearchInput.addEventListener('input', updateDropdown);
        els.pointSearchInput.addEventListener('focus', updateDropdown);

        els.pointSearchDropdown.addEventListener('click', (e) => {
          const pick = e.target.closest('[data-pick-pt]');
          if (pick) {
            const code = pick.dataset.pickPt;
            if (!state.puntosSeleccionados.includes(code)) state.puntosSeleccionados.push(code);
            focusedCode = code;
            els.pointSearchInput.value = '';
            els.pointSearchDropdown.hidden = true;
            renderAll();
            onChange(getData());
            return;
          }
          const customBtn = e.target.closest('[data-pick-custom]');
          if (customBtn) {
            const raw = customBtn.dataset.pickCustom;
            if (EXTRA_REFERENCE_POINTS[raw]) {
              if (!state.puntosSeleccionados.includes(raw)) state.puntosSeleccionados.push(raw);
            } else if (!state.puntosPersonalizados.some((c) => c.code.toLowerCase() === raw.toLowerCase())) {
              state.puntosPersonalizados.push({ code: raw });
            }
            els.pointSearchInput.value = '';
            els.pointSearchDropdown.hidden = true;
            renderAll();
            onChange(getData());
          }
        });

        document.addEventListener('click', (e) => {
          if (!e.target.closest('.treat-search-wrap')) {
            els.pointSearchDropdown.hidden = true;
          }
        });
      }

      els.notesTextarea?.addEventListener('input', () => {
        state.notasPlan = els.notesTextarea.value;
        renderPrintSummary();
        onChange(getData());
      });

      els.btnSendToSession?.addEventListener('click', () => {
        onSendToSession(buildSessionExportObject());
      });

      els.btnCopyToDiag?.addEventListener('click', () => {
        const diagEl = document.getElementById('diagnosticoMtc');
        if (!diagEl) return;
        const summary = buildSessionExportObject();
        if (!summary.tratamientoTexto) return;
        diagEl.value = diagEl.value.trim()
          ? `${diagEl.value.trim()}\n\n• Plan de Tratamiento: ${summary.tratamientoTexto}`
          : `• Plan de Tratamiento: ${summary.tratamientoTexto}`;
        onChange(getData(), 'copied_to_diag');
      });
    }

    function buildSessionExportObject() {
      const proto = PATHOLOGY_PROTOCOLS.find((p) => p.id === state.protocoloId);
      const synNames = (state.sindromesManuales || [])
        .map((id) => SYNDROME_PROTOCOLS[id]?.nombre)
        .filter(Boolean);
      const allPts = [
        ...state.puntosSeleccionados,
        ...state.puntosPersonalizados.map((c) => c.code)
      ];
      const parts = [];
      if (synNames.length > 0) parts.push(`Síndrome(s): ${synNames.join(' + ')}`);
      if (proto) parts.push(`Protocolo: ${proto.nombre}`);
      if (allPts.length > 0) parts.push(`Puntos: ${allPts.join(', ')}`);
      if (state.tecnicas.length > 0) parts.push(`Técnicas: ${state.tecnicas.join(' · ')}`);
      if (state.notasPlan.trim()) parts.push(`Obs: ${state.notasPlan.trim()}`);
      return {
        hasContent: allPts.length > 0 || synNames.length > 0 || Boolean(proto) || Boolean(state.notasPlan.trim()),
        protocoloNombre: proto ? proto.nombre : '',
        puntos: allPts,
        tecnicas: [...state.tecnicas],
        tratamientoTexto: parts.join(' | ')
      };
    }

    function renderPointChipHtml(code, isOther = false) {
      const pInfo = getPointInfo(code);
      if (!pInfo) return '';
      const isActive = state.puntosSeleccionados.includes(code);
      return `
        <button
          type="button"
          class="cmd-pt-btn syn-pt-chip ${isOther ? 'syn-other-chip' : ''} ${isActive ? 'active' : ''}"
          data-pt="${escapeHtml(code)}"
          title="${escapeHtml(pInfo.name)} (${escapeHtml(pInfo.shuCat)}) — ${escapeHtml(pInfo.accion)}"
        >
          <strong>${escapeHtml(code)}</strong>
          <small>${escapeHtml(pInfo.name)}</small>
        </button>`;
    }

    function renderProtocolBanner() {
      if (!els.protocolInfoCard) return;
      if (els.protocolSelect && els.protocolSelect.value !== state.protocoloId) {
        els.protocolSelect.value = state.protocoloId || '';
      }
      const proto = PATHOLOGY_PROTOCOLS.find((p) => p.id === state.protocoloId);
      if (!proto) {
        els.protocolInfoCard.hidden = true;
        return;
      }
      els.protocolInfoCard.hidden = false;
      const shuChips = (proto.puntos || []).map((c) => renderPointChipHtml(c, false)).join('');
      const otherChips = (proto.puntosOtros || []).map((c) => renderPointChipHtml(c, true)).join('');

      els.protocolInfoCard.innerHTML = `
        <div class="proto-banner-head">
          <div>
            <span class="proto-cat-tag">${escapeHtml(proto.categoria)}</span>
            <h4>${escapeHtml(proto.nombre)}</h4>
          </div>
          ${
            proto.puntosOtros?.length
              ? `<button type="button" class="btn btn-outline btn-sm" data-load-pts-batch="${escapeAttr(proto.puntosOtros.join(','))}" style="padding:0.22rem 0.6rem; font-size:0.73rem;">+ Sumar puntos complementarios</button>`
              : `<span class="proto-pts-pill">${proto.puntos.length} puntos Shu</span>`
          }
        </div>
        <div class="proto-banner-goal"><strong>Objetivo terapéutico:</strong> ${escapeHtml(proto.objetivo)}</div>
        <div class="proto-banner-exp">${escapeHtml(proto.explicacion)}</div>
        <div class="syn-pts-group" style="margin-top:0.55rem;">
          <span class="syn-pts-group-label">Puntos Shu Antiguos multicanal (en figura):</span>
          <div class="syn-pts-chips-wrap">${shuChips}</div>
        </div>
        ${
          otherChips
            ? `<div class="syn-pts-group" style="margin-top:0.4rem;">
                <span class="syn-pts-group-label">Otros puntos Comando / locales que ayudan:</span>
                <div class="syn-pts-chips-wrap">${otherChips}</div>
              </div>`
            : ''
        }
      `;
    }

    function escapeAttr(str) {
      return escapeHtml(str);
    }

    function renderManualSyndromesBox() {
      if (!els.syndromeSyncBox) return;
      const chosenIds = Array.isArray(state.sindromesManuales) ? state.sindromesManuales : [];

      const optionsHtml = Object.values(SYNDROME_PROTOCOLS)
        .map((sp) => {
          const added = chosenIds.includes(sp.id) ? '✓ ' : '';
          return `<option value="${escapeAttr(sp.id)}">${added}${escapeHtml(sp.nombre)} (${escapeHtml(sp.organo)})</option>`;
        })
        .join('');

      let cardsHtml = '';
      if (chosenIds.length === 0) {
        cardsHtml = `
          <div class="syn-sync-empty">
            En <strong>3. Síntomas</strong>, haga clic en <strong>«+ Usar en Diagnóstico y Tratamiento»</strong> sobre el síndrome que confirme para el paciente (o agréguelo manualmente arriba) para desplegar aquí sus <strong>Puntos Shu Antiguos multicanal</strong> y <strong>otros puntos sinérgicos</strong>.
          </div>`;
      } else {
        cardsHtml = `<div class="manual-syn-cards-list">${chosenIds
          .map((id) => {
            const sp = SYNDROME_PROTOCOLS[id];
            if (!sp) return '';
            const shuChips = sp.puntosShu.map((c) => renderPointChipHtml(c, false)).join('');
            const otherChips = sp.puntosOtros.map((c) => renderPointChipHtml(c, true)).join('');
            const allCombo = [...sp.puntosShu, ...sp.puntosOtros].join(',');

            return `
              <div class="manual-syn-card">
                <div class="manual-syn-card-top">
                  <div>
                    <h5>${escapeHtml(sp.nombre)}</h5>
                    <span class="manual-syn-sub">${escapeHtml(sp.pinyin)} · Eje terapéutico: ${escapeHtml(sp.organo)}</span>
                  </div>
                  <div class="manual-syn-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-load-pts-batch="${escapeAttr(sp.puntosShu.join(','))}" style="padding:0.22rem 0.6rem; font-size:0.73rem;">
                      + Cargar Shu Antiguos
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" data-load-pts-batch="${escapeAttr(allCombo)}" style="padding:0.22rem 0.6rem; font-size:0.73rem;">
                      + Cargar Todo
                    </button>
                    <button type="button" class="treat-pt-remove" data-remove-manual-syn="${escapeAttr(sp.id)}" title="Quitar síndrome de Tratamiento">✕</button>
                  </div>
                </div>
                <div class="syn-multichannel-note">
                  <strong>Lógica multicanal MTC:</strong> ${escapeHtml(sp.logicaMulticanal)}
                </div>
                <div class="syn-pts-group">
                  <span class="syn-pts-group-label">Puntos Shu Antiguos multicanal (en figura):</span>
                  <div class="syn-pts-chips-wrap">${shuChips}</div>
                </div>
                <div class="syn-pts-group">
                  <span class="syn-pts-group-label">Otros puntos Comando / Vasos que también ayudan:</span>
                  <div class="syn-pts-chips-wrap">${otherChips}</div>
                </div>
              </div>`;
          })
          .join('')}</div>`;
      }

      els.syndromeSyncBox.innerHTML = `
        <div class="manual-syn-header">
          <span class="syn-sync-label">Síndromes seleccionados para este paciente (${chosenIds.length})</span>
          <select class="manual-syn-select" id="treatManualSyndromeSelect" aria-label="Agregar síndrome manualmente">
            <option value="">+ Agregar síndrome manualmente...</option>
            ${optionsHtml}
          </select>
        </div>
        ${cardsHtml}
      `;

      const selEl = els.syndromeSyncBox.querySelector('#treatManualSyndromeSelect');
      selEl?.addEventListener('change', () => {
        if (selEl.value) {
          addManualSyndrome(selEl.value);
          selEl.value = '';
        }
      });

      els.syndromeSyncBox.querySelectorAll('[data-remove-manual-syn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          removeManualSyndrome(btn.dataset.removeManualSyn);
        });
      });
    }

    function addManualSyndrome(synId) {
      if (!synId || !SYNDROME_PROTOCOLS[synId]) return false;
      if (!Array.isArray(state.sindromesManuales)) state.sindromesManuales = [];
      const already = state.sindromesManuales.includes(synId);
      if (!already) {
        state.sindromesManuales.push(synId);
      }
      renderManualSyndromesBox();
      renderPrintSummary();
      onChange(getData(), 'manual_syndrome_changed');
      return !already;
    }

    function removeManualSyndrome(synId) {
      if (!Array.isArray(state.sindromesManuales)) return;
      state.sindromesManuales = state.sindromesManuales.filter((id) => id !== synId);
      renderManualSyndromesBox();
      renderPrintSummary();
      onChange(getData(), 'manual_syndrome_changed');
    }

    function hasManualSyndrome(synId) {
      return Array.isArray(state.sindromesManuales) && state.sindromesManuales.includes(synId);
    }

    function renderMeridianPathsAndMarkers() {
      if (!els.markersLayer || !els.svgPathsContainer) return;

      const selectedSet = new Set(state.puntosSeleccionados);
      const selectedMeridians = new Set(
        state.puntosSeleccionados.map((c) => SHU_POINTS_DB[c]?.meridian).filter(Boolean)
      );
      const isSingleMer = Boolean(MERIDIANS_INFO[activeChannelFilter]);
      const isZoomed = zoomRegion !== 'full';

      if (els.channelDetailStrip) {
        if (isSingleMer) {
          const mInfo = MERIDIANS_INFO[activeChannelFilter];
          els.channelDetailStrip.hidden = false;
          els.channelDetailStrip.style.borderLeftColor = mInfo.stroke;
          els.channelDetailStrip.innerHTML = `
            <div>
              <strong>Canal de ${escapeHtml(mInfo.nombre)}</strong>
              <span class="mer-hour-pill">Horario máx.: ${escapeHtml(mInfo.hora)}</span>
            </div>
            <div style="margin-top:0.18rem;">${escapeHtml(mInfo.trayecto)}</div>
          `;
        } else {
          els.channelDetailStrip.hidden = true;
        }
      }

      // Determinar puntos visibles y cuáles llevan etiqueta en abanico
      const visiblePoints = Object.values(SHU_POINTS_DB).filter((pt) => {
        if (selectedSet.has(pt.code)) return true;
        if (activeChannelFilter === 'selected') return false;
        if (isSingleMer) return pt.meridian === activeChannelFilter;
        return true;
      });

      const pointsWithCallout = visiblePoints.filter(
        (pt) => selectedSet.has(pt.code) || isSingleMer || hoveredCode === pt.code
      );
      const callouts = resolveCalloutLayout(pointsWithCallout, isZoomed);

      // 1. Renderizar canales + líneas guía (leader lines) en SVG 1200x896
      let defsHtml = `
        <defs>
          ${Object.values(MERIDIANS_INFO)
            .map(
              (m) => `
            <marker id="arrow-${m.id}" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,1 L7,4 L0,7 Z" fill="${m.stroke}" />
            </marker>`
            )
            .join('')}
        </defs>
      `;

      let pathsHtml = Object.values(MERIDIANS_INFO)
        .map((m) => {
          let opacity = 0.62;
          let width = isZoomed ? 2.0 : 2.5;
          if (isSingleMer) {
            if (m.id === activeChannelFilter) {
              opacity = 1;
              width = isZoomed ? 2.8 : 4.0;
            } else {
              opacity = 0.13;
              width = 1.6;
            }
          } else if (activeChannelFilter === 'selected') {
            opacity = selectedMeridians.has(m.id) ? 0.92 : 0.14;
            width = selectedMeridians.has(m.id) ? (isZoomed ? 2.5 : 3.3) : 1.6;
          } else if (selectedMeridians.has(m.id)) {
            opacity = 0.92;
            width = isZoomed ? 2.4 : 3.1;
          }

          const segsSvg = m.segments
            .map((seg, sIdx) => {
              const d = buildSvgPathFromPct(seg.pts);
              const dash = seg.dashed ? 'stroke-dasharray="5,5"' : '';
              const markerEnd = !seg.dashed && sIdx === m.segments.length - 1 ? `marker-end="url(#arrow-${m.id})"` : '';
              return `<path d="${d}" fill="none" stroke="${m.stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash} ${markerEnd} />`;
            })
            .join('');

          const lx = (m.labelPos.x * 12).toFixed(1);
          const ly = (m.labelPos.y * 8.96).toFixed(1);
          const showLabel = isSingleMer ? m.id === activeChannelFilter : activeChannelFilter !== 'selected' || selectedMeridians.has(m.id);
          const badgeSvg = showLabel
            ? `<g transform="translate(${lx},${ly})">
                <rect x="-14" y="-8.5" width="28" height="16" rx="5" fill="#ffffff" stroke="${m.stroke}" stroke-width="1.4" opacity="0.93" />
                <text x="0" y="3.5" text-anchor="middle" font-size="10" font-weight="800" fill="${m.stroke}" font-family="Plus Jakarta Sans, sans-serif">${m.id}</text>
              </g>`
            : '';

          return `<g class="mer-svg-group" data-mer-line="${m.id}" style="opacity:${opacity}; cursor:pointer;">${segsSvg}${badgeSvg}</g>`;
        })
        .join('');

      // Líneas guía en abanico desde cada punto a su etiqueta desplazada
      const leaderLinesSvg = callouts
        .map((c) => {
          const x1 = (c.pt.x * 12).toFixed(1);
          const y1 = (c.pt.y * 8.96).toFixed(1);
          const x2 = (c.lx * 12).toFixed(1);
          const y2 = (c.ly * 8.96).toFixed(1);
          const strokeCol = MERIDIANS_INFO[c.pt.meridian]?.stroke || '#14533c';
          const midX = (((c.pt.x + c.lx) / 2) * 12).toFixed(1);
          return `<polyline points="${x1},${y1} ${midX},${y2} ${x2},${y2}" fill="none" stroke="${strokeCol}" stroke-width="${isZoomed ? 1.1 : 1.45}" stroke-opacity="0.82" pointer-events="none" />`;
        })
        .join('');

      els.svgPathsContainer.innerHTML = defsHtml + pathsHtml + leaderLinesSvg;

      // 2. Renderizar puntos + etiquetas desplazadas sin superposición
      const dotsHtml = visiblePoints
        .map((pt, idx) => {
          const isSelected = selectedSet.has(pt.code);
          const isFocused = focusedCode === pt.code;
          const elColor = FIVE_ELEMENT_COLORS[pt.ptElement] || FIVE_ELEMENT_COLORS.tierra;
          const modLabel = pt.wuXingMod === 'tonif' ? ' [▲ Tonificación]' : pt.wuXingMod === 'sed' ? ' [▼ Sedación]' : '';

          return `
            <button
              type="button"
              class="acupoint-marker ${isSelected ? 'selected' : 'unselected'} ${isFocused ? 'focused' : ''}"
              data-pt-marker="${escapeHtml(pt.code)}"
              style="left:${pt.x}%; top:${pt.y}%; --pt-dot:${elColor.dot}; --pt-ring:${elColor.ring}; z-index:${isFocused ? 45 : isSelected ? 30 + (idx % 6) : 14};"
              title="${escapeHtml(pt.code)} (${escapeHtml(pt.name)}) · ${escapeHtml(pt.shuCat)} [${escapeHtml(elColor.label)}]${modLabel} — ${escapeHtml(pt.accion)}"
            >
              <span class="acupoint-dot"></span>
            </button>
          `;
        })
        .join('');

      const pillsHtml = callouts
        .map((c) => {
          const pt = c.pt;
          const tagBg = MERIDIANS_INFO[pt.meridian]?.stroke || '#14533c';
          const alignClass = c.side === 'left' ? 'align-left' : 'align-right';
          return `
            <button
              type="button"
              class="acupoint-callout-pill ${alignClass}"
              data-pt-marker="${escapeHtml(pt.code)}"
              style="left:${c.lx}%; top:${c.ly}%; --pt-tag-bg:${tagBg};"
              title="${escapeHtml(pt.code)} (${escapeHtml(pt.name)}) — ${escapeHtml(pt.accion)}"
            >
              ${escapeHtml(pt.code)}
            </button>
          `;
        })
        .join('');

      els.markersLayer.innerHTML = dotsHtml + pillsHtml;
    }

    function renderSelectedPointsCards() {
      if (!els.selectedPointsList || !els.selectedCountBadge) return;
      const total = state.puntosSeleccionados.length + state.puntosPersonalizados.length;
      els.selectedCountBadge.textContent = `${total} ${total === 1 ? 'punto activo' : 'puntos activos'}`;

      if (total === 0) {
        els.selectedPointsList.innerHTML = `
          <div class="treat-empty-points">
            <strong>Seleccione puntos para armar la fórmula del paciente.</strong>
            <span>Puede cargar puntos desde el <strong>síndrome confirmado</strong> arriba, elegir una <strong>patología</strong>, tocar los <strong>5 Puntos Shu Antiguos</strong> en la figura o marcar celdas de la <strong>Tabla de Puntos Comando</strong>.</span>
          </div>`;
        return;
      }

      const cardsHtml = state.puntosSeleccionados
        .map((code, i) => {
          const pt = getPointInfo(code);
          if (!pt) return '';
          const elColor = FIVE_ELEMENT_COLORS[pt.ptElement] || FIVE_ELEMENT_COLORS.extra;
          const isFocused = focusedCode === code;
          const modPill =
            pt.wuXingMod === 'tonif'
              ? '<span class="pt-mod-pill tonif">▲ Tonificación (Madre)</span>'
              : pt.wuXingMod === 'sed'
                ? '<span class="pt-mod-pill sed">▼ Sedación (Hijo)</span>'
                : '';

          return `
            <div class="treat-pt-card ${isFocused ? 'focused' : ''}" data-card-pt="${escapeHtml(code)}" style="border-left-color:${elColor.ring};">
              <div class="treat-pt-card-head">
                <div class="treat-pt-title-wrap">
                  <span class="treat-pt-num">${i + 1}</span>
                  <span class="treat-pt-code" style="background:${elColor.cellBg}; color:${elColor.cellText}; border-color:${elColor.ring}40;">
                    ${escapeHtml(pt.code)}
                  </span>
                  <strong class="treat-pt-name">${escapeHtml(pt.name)}</strong>
                  <span class="treat-pt-role">${escapeHtml(pt.shuCat)} · Elem. ${escapeHtml(elColor.label)}</span>
                  ${modPill}
                </div>
                <button type="button" class="treat-pt-remove no-print" data-remove-pt="${escapeHtml(code)}" title="Quitar punto">✕</button>
              </div>
              <div class="treat-pt-loc"><strong>Ubicación:</strong> ${escapeHtml(pt.loc)}</div>
              <div class="treat-pt-action"><strong>Qué hace:</strong> ${escapeHtml(pt.accion)}</div>
            </div>
          `;
        })
        .join('');

      const customHtml = state.puntosPersonalizados
        .map(
          (c, idx) => `
          <div class="treat-pt-card" style="border-left-color:#6d28d9;">
            <div class="treat-pt-card-head">
              <div class="treat-pt-title-wrap">
                <span class="treat-pt-code" style="background:#ede9fe; color:#4c1d95;">Extra</span>
                <strong class="treat-pt-name">${escapeHtml(c.code)}</strong>
              </div>
              <button type="button" class="treat-pt-remove no-print" data-remove-custom="${idx}" title="Quitar punto">✕</button>
            </div>
            <div class="treat-pt-action">Punto complementario agregado manualmente a la sesión.</div>
          </div>`
        )
        .join('');

      els.selectedPointsList.innerHTML = cardsHtml + customHtml;

      els.selectedPointsList.querySelectorAll('[data-remove-pt]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          togglePoint(btn.dataset.removePt);
        });
      });
      els.selectedPointsList.querySelectorAll('[data-remove-custom]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = Number(btn.dataset.removeCustom);
          state.puntosPersonalizados.splice(idx, 1);
          renderAll();
          onChange(getData());
        });
      });
      els.selectedPointsList.querySelectorAll('[data-card-pt]').forEach((card) => {
        card.addEventListener('click', () => {
          focusedCode = card.dataset.cardPt;
          renderMeridianPathsAndMarkers();
          els.selectedPointsList.querySelectorAll('[data-card-pt]').forEach((c) => c.classList.toggle('focused', c === card));
        });
      });
    }

    function syncShuMatrixButtonsUI() {
      const selectedSet = new Set(state.puntosSeleccionados);
      document.querySelectorAll('#tab-5 .cmd-pt-btn').forEach((btn) => {
        btn.classList.toggle('active', selectedSet.has(btn.dataset.pt));
      });
    }

    function syncTechniquesUI() {
      if (!els.techniquesContainer) return;
      const set = new Set(state.tecnicas);
      els.techniquesContainer.querySelectorAll('.treat-tech-chip').forEach((btn) => {
        btn.classList.toggle('active', set.has(btn.dataset.tech));
      });
    }

    function renderPrintSummary() {
      if (!els.printSummaryBox) return;
      const proto = PATHOLOGY_PROTOCOLS.find((p) => p.id === state.protocoloId);
      const synNames = (state.sindromesManuales || [])
        .map((id) => SYNDROME_PROTOCOLS[id]?.nombre)
        .filter(Boolean);
      const total = state.puntosSeleccionados.length + state.puntosPersonalizados.length;
      if (!proto && synNames.length === 0 && total === 0 && !state.notasPlan.trim()) {
        els.printSummaryBox.innerHTML = '<p style="color:#64748b; font-size:0.85rem; margin:0;">Sin protocolo acupuntural registrado aún.</p>';
        return;
      }

      const ptsDetails = state.puntosSeleccionados
        .map((c) => {
          const p = getPointInfo(c);
          return p ? `<li><strong>${escapeHtml(p.code)} (${escapeHtml(p.name)} · ${escapeHtml(p.shuCat)})</strong> — ${escapeHtml(p.accion)}</li>` : '';
        })
        .join('');
      const customDetails = state.puntosPersonalizados
        .map((c) => `<li><strong>${escapeHtml(c.code)}</strong> (Punto complementario)</li>`)
        .join('');

      els.printSummaryBox.innerHTML = `
        ${synNames.length ? `<div style="margin-bottom:0.4rem;"><strong>Síndrome(s) MTC seleccionados:</strong> ${escapeHtml(synNames.join(' · '))}</div>` : ''}
        ${proto ? `<div style="margin-bottom:0.4rem;"><strong>Protocolo Clínico:</strong> ${escapeHtml(proto.nombre)} — ${escapeHtml(proto.objetivo)}</div>` : ''}
        ${state.tecnicas.length ? `<div style="margin-bottom:0.4rem;"><strong>Técnicas Terapéuticas:</strong> ${escapeHtml(state.tecnicas.join(' · '))}</div>` : ''}
        ${total > 0 ? `<div style="margin-bottom:0.35rem;"><strong>Puntos Seleccionados (${total}):</strong></div><ul style="margin:0 0 0.5rem 1.2rem; padding:0; font-size:0.83rem; line-height:1.45;">${ptsDetails}${customDetails}</ul>` : ''}
        ${state.notasPlan.trim() ? `<div><strong>Indicaciones / Notas del Tratamiento:</strong> ${escapeHtml(state.notasPlan.trim())}</div>` : ''}
      `;
    }

    function renderAll() {
      renderManualSyndromesBox();
      renderProtocolBanner();
      renderMeridianPathsAndMarkers();
      renderSelectedPointsCards();
      syncShuMatrixButtonsUI();
      syncTechniquesUI();
      if (els.notesTextarea && els.notesTextarea.value !== state.notasPlan) {
        els.notesTextarea.value = state.notasPlan;
      }
      renderPrintSummary();
    }

    function getData() {
      return {
        sindromesManuales: Array.isArray(state.sindromesManuales) ? [...state.sindromesManuales] : [],
        protocoloId: state.protocoloId || '',
        puntosSeleccionados: [...state.puntosSeleccionados],
        puntosPersonalizados: JSON.parse(JSON.stringify(state.puntosPersonalizados)),
        tecnicas: [...state.tecnicas],
        notasPlan: state.notasPlan || ''
      };
    }

    function setData(raw) {
      const d = raw || {};
      state = {
        sindromesManuales: Array.isArray(d.sindromesManuales) ? d.sindromesManuales.filter((id) => SYNDROME_PROTOCOLS[id]) : [],
        protocoloId: d.protocoloId || '',
        puntosSeleccionados: Array.isArray(d.puntosSeleccionados) ? d.puntosSeleccionados.filter((c) => getPointInfo(c)) : [],
        puntosPersonalizados: Array.isArray(d.puntosPersonalizados) ? d.puntosPersonalizados : [],
        tecnicas: Array.isArray(d.tecnicas) ? d.tecnicas : ['Acupuntura corporal'],
        notasPlan: d.notasPlan || ''
      };
      focusedCode = state.puntosSeleccionados.find((c) => SHU_POINTS_DB[c]) || null;
      renderAll();
    }

    init();

    return {
      getData,
      setData,
      addManualSyndrome,
      removeManualSyndrome,
      hasManualSyndrome,
      buildSessionExportObject
    };
  }

  return {
    SHU_POINTS_DB,
    MERIDIANS_INFO,
    SHU_ANTIGUOS_MATRIX,
    COMMAND_TABLE,
    EXTRA_COMMAND_POINTS,
    SYNDROME_PROTOCOLS,
    PATHOLOGY_PROTOCOLS,
    resolveCalloutLayout,
    normalizePointCode,
    extractPointsFromString,
    createController
  };
})();
