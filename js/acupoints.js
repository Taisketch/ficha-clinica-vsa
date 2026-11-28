/**
 * Módulo 5: Plan de Tratamiento Acupuntural, Puntos Comando y Protocolos Clínicos
 * Centro Salud Vida Sana Austral
 *
 * Incluye:
 * - Tabla completa de Puntos Comando (Xi, Luo, Yuan, Mu, Shu dorsal y Horario circadiano)
 *   con nomenclatura clínica hispana (P, IG, E, B, C, ID, V, R, Pc, SJ, VB, H, Ren, Du).
 * - Coordenadas anatómicas calibradas sobre assets/body-map.jpg (Vista Anterior y Posterior).
 * - Protocolos clínicos por patología (Músculo-esquelético, Dolor, Emocional, Medicina Interna).
 * - Sincronización directa con el Motor Bian Zheng (Pestaña 3) y traspaso a Seguimiento (Pestaña 6).
 */
window.TreatmentModule = (function () {
  const ELEMENTS_META = {
    metal: { label: 'Metal (P · IG)', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
    tierra: { label: 'Tierra (E · B)', color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
    fuego: { label: 'Fuego (C · ID)', color: '#dc2626', bg: '#fee2e2', border: '#fca5a5' },
    agua: { label: 'Agua (V · R)', color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc' },
    fuego_min: { label: 'Fuego Min. (Pc · SJ)', color: '#be123c', bg: '#ffe4e6', border: '#fda4af' },
    madera: { label: 'Madera (VB · H)', color: '#15803d', bg: '#dcfce7', border: '#86efac' },
    extra: { label: 'Ren · Du · Extra', color: '#6d28d9', bg: '#ede9fe', border: '#c4b5fd' }
  };

  // Tabla exacta de Puntos Comando por los 12 Meridianos Principales + Horario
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

  // Base de datos anatómica y clínica de puntos (coordenadas x,y en % sobre assets/body-map.jpg)
  const POINTS_DB = {
    // ==================== PULMÓN (Metal) ====================
    'P-1': {
      code: 'P-1', name: 'Zhongfu', meridian: 'P', element: 'metal',
      role: 'Mu de Pulmón', view: 'anterior', x: 19.8, y: 23.2, master: true,
      loc: 'Región infraclavicular lateral, 1.er espacio intercostal a 6 cun de la línea media.',
      accion: 'Despeja y hace descender el Qi de Pulmón, alivia tos, disnea, asma y opresión torácica.'
    },
    'P-5': {
      code: 'P-5', name: 'Chize', meridian: 'P', element: 'metal',
      role: 'He-Mar (Agua · Sedación)', view: 'anterior', x: 35.1, y: 37.8, master: true,
      loc: 'Pliegue del codo, en la depresión radial del tendón del bíceps braquial.',
      accion: 'Aclara Calor y Flema de Pulmón, desciende el Qi rebelde (tos aguda) y relaja tendones del codo.'
    },
    'P-6': {
      code: 'P-6', name: 'Kongzui', meridian: 'P', element: 'metal',
      role: 'Xi (Hendidura) de Pulmón', view: 'anterior', x: 36.2, y: 42.6,
      loc: 'Cara anterorradial del antebrazo, 7 cun por encima del pliegue de la muñeca.',
      accion: 'Punto de urgencia pulmonar: detiene tos intensa, crisis asmática, afonía aguda y hemoptisis.'
    },
    'P-7': {
      code: 'P-7', name: 'Lieque', meridian: 'P', element: 'metal',
      role: 'Luo · Apertura Ren Mai · Comando Cabeza/Nuca', view: 'anterior', x: 37.1, y: 46.8, master: true,
      loc: 'Borde radial del antebrazo, 1.5 cun sobre el pliegue de la muñeca (sobre estiloides radial).',
      accion: 'Libera el Exterior (resfríos, rinitis), comanda cabeza y nuca, abre Ren Mai y regula vías respiratorias.'
    },
    'P-9': {
      code: 'P-9', name: 'Taiyuan', meridian: 'P', element: 'metal',
      role: 'Yuan · Shu-Arroyo (Tierra · Tonificación) · Maestro Vasos', view: 'anterior', x: 37.5, y: 48.8, master: true,
      loc: 'Pliegue ventral de la muñeca, en la depresión radial a la arteria radial.',
      accion: 'Tonifica Qi y Yin de Pulmón, fortalece el Wei Qi defensivo, transforma Flema y armoniza los vasos.'
    },

    // ==================== INTESTINO GRUESO (Metal) ====================
    'IG-4': {
      code: 'IG-4', name: 'Hegu', meridian: 'IG', element: 'metal',
      role: 'Yuan de IG · Comando Cara y Boca', view: 'posterior', x: 88.4, y: 51.8, master: true,
      loc: 'Dorso de la mano, entre el 1.er y 2.º metacarpiano (a nivel de la mitad del 2.º metacarpiano).',
      accion: 'Gran punto analgésico general, comanda cara/boca/ATM/cefaleas, libera el Exterior y junto a H-3 mueve el Qi.'
    },
    'IG-6': {
      code: 'IG-6', name: 'Pianli', meridian: 'IG', element: 'metal',
      role: 'Luo de Intestino Grueso', view: 'posterior', x: 86.8, y: 46.2,
      loc: 'Borde posterorradial del antebrazo, 3 cun por encima del pliegue dorsal de la muñeca.',
      accion: 'Abre la vía de las aguas (edema facial/superior), despeja Calor de oído/nariz y alivia dolor radial de muñeca.'
    },
    'IG-7': {
      code: 'IG-7', name: 'Wenliu', meridian: 'IG', element: 'metal',
      role: 'Xi (Hendidura) de IG', view: 'posterior', x: 85.6, y: 43.4,
      loc: 'Cara posterorradial del antebrazo, 5 cun por encima de la tabaquera anatómica.',
      accion: 'Desbloquea dolor agudo del canal (antebrazo, hombro, boca/encías) y armoniza Estómago e Intestinos.'
    },
    'IG-10': {
      code: 'IG-10', name: 'Shousanli', meridian: 'IG', element: 'metal',
      role: 'Punto Local/Distal Miembro Superior', view: 'posterior', x: 84.7, y: 40.2,
      loc: 'Cara posterorradial del antebrazo, 2 cun distal al pliegue del codo (IG-11).',
      accion: 'Esencial en epicondilitis, dolor de antebrazo, hombro y paresia braquial; tonifica Qi y armoniza intestinos.'
    },
    'IG-11': {
      code: 'IG-11', name: 'Quchi', meridian: 'IG', element: 'metal',
      role: 'He-Mar (Tierra · Tonificación)', view: 'posterior', x: 84.0, y: 37.8, master: true,
      loc: 'Extremo lateral del pliegue del codo, entre la epífisis humeral y el pliegue.',
      accion: 'Aclara Calor y Humedad, alivia prurito/piel, modula presión arterial y trata epicondilitis y hombro.'
    },
    'IG-15': {
      code: 'IG-15', name: 'Jianyu', meridian: 'IG', element: 'metal',
      role: 'Punto Maestro Local del Hombro', view: 'anterior', x: 17.2, y: 22.8, master: true,
      loc: 'Depresión anteroinferior al acromion al abducir el brazo.',
      accion: 'Desbloquea tendones y articulación glenohumeral en manguito rotador, bursitis y hombro congelado.'
    },
    'IG-20': {
      code: 'IG-20', name: 'Yingxiang', meridian: 'IG', element: 'metal',
      role: 'Cruce IG – Estómago (Nariz)', view: 'anterior', x: 24.2, y: 11.4, master: true,
      loc: 'En el surco nasogeniano, junto al punto medio del borde lateral del ala nasal.',
      accion: 'Permeabiliza fosas nasales y senos paranasales en rinitis alérgica, congestión, sinusitis y anosmia.'
    },

    // ==================== ESTÓMAGO (Tierra) ====================
    'E-6': {
      code: 'E-6', name: 'Jiache', meridian: 'E', element: 'tierra',
      role: 'Punto Local Masetero / Mandíbula', view: 'anterior', x: 22.8, y: 13.5,
      loc: 'Un través de dedo anterosuperior al ángulo mandibular, sobre el vientre del músculo masetero.',
      accion: 'Relaja hipertonía del masetero en bruxismo, trismus, dolor dental inferior y parálisis facial.'
    },
    'E-7': {
      code: 'E-7', name: 'Xiaguan', meridian: 'E', element: 'tierra',
      role: 'Punto Local Articulación ATM', view: 'anterior', x: 22.3, y: 11.8,
      loc: 'Depresión inferior al arco cigomático y anterior al cóndilo mandibular (se cierra al abrir la boca).',
      accion: 'Punto clave en disfunción temporomandibular (ATM), bruxismo, otalgia refleja y neuralgia del trigémino.'
    },
    'E-18': {
      code: 'E-18', name: 'Rugen', meridian: 'E', element: 'tierra',
      role: 'Salida del Gran Luo de Estómago (Xuli)', view: 'anterior', x: 20.8, y: 31.4,
      loc: '5.º espacio intercostal, en la línea mamilar (4 cun lateral a la línea media).',
      accion: 'Descongestiona tórax y diafragma, regula el Zong Qi y alivia opresión costal.'
    },
    'E-25': {
      code: 'E-25', name: 'Tianshu', meridian: 'E', element: 'tierra',
      role: 'Mu de Intestino Grueso', view: 'anterior', x: 22.8, y: 43.0, master: true,
      loc: 'Abdomen medio, 2 cun lateral al centro del ombligo.',
      accion: 'Regula de forma bidireccional el tránsito intestinal (estreñimiento y diarrea), distensión, gases y colon irritable.'
    },
    'E-29': {
      code: 'E-29', name: 'Guilai', meridian: 'E', element: 'tierra',
      role: 'Punto Ginecológico / Hipogastrio', view: 'anterior', x: 23.2, y: 48.0,
      loc: 'Hipogastrio, 4 cun bajo el ombligo y 2 cun lateral a Ren-3.',
      accion: 'Calienta el Jiao Inferior, mueve Sangre en el Útero y alivia dismenorrea, amenorrea y dolor pélvico.'
    },
    'E-34': {
      code: 'E-34', name: 'Liangqiu', meridian: 'E', element: 'tierra',
      role: 'Xi (Hendidura) de Estómago', view: 'anterior', x: 19.9, y: 69.2,
      loc: 'Muslo anterolateral, 2 cun por encima del borde superolateral de la rótula.',
      accion: 'Calma epigastralgia aguda/acidez y trata dolor agudo anterior de rodilla y cuádriceps.'
    },
    'E-35': {
      code: 'E-35', name: 'Dubi', meridian: 'E', element: 'tierra',
      role: 'Ojo Lateral de la Rodilla (Xiyan)', view: 'anterior', x: 20.2, y: 72.8,
      loc: 'Depresión lateral al ligamento rotuliano con la rodilla semiflexionada.',
      accion: 'Lubrica y desinflama la articulación de la rodilla en gonalgia, artrosis, meniscopatía y rigidez.'
    },
    'E-36': {
      code: 'E-36', name: 'Zusanli', meridian: 'E', element: 'tierra',
      role: 'He-Mar (Tierra) · Comando Abdomen', view: 'anterior', x: 20.3, y: 77.2, master: true,
      loc: '3 cun bajo E-35 y un través de dedo lateral a la cresta anterior de la tibia.',
      accion: 'Gran tonificador de Qi y Sangre, fortalece Bazo-Estómago, eleva inmunidad (Wei Qi) y trata todo trastorno digestivo.'
    },
    'E-38': {
      code: 'E-38', name: 'Tiaokou', meridian: 'E', element: 'tierra',
      role: 'Punto Distal Empírico de Hombro', view: 'anterior', x: 20.3, y: 82.6,
      loc: 'Cara anterolateral de la pierna, 8 cun bajo E-35 (mitad entre rodilla y maléolo lateral).',
      accion: 'Desbloquea de forma inmediata la abducción y movilidad en capsulitis adhesiva y dolor agudo de hombro.'
    },
    'E-40': {
      code: 'E-40', name: 'Fenglong', meridian: 'E', element: 'tierra',
      role: 'Luo de Estómago · Maestro de la Flema', view: 'anterior', x: 19.6, y: 83.8, master: true,
      loc: '8 cun bajo E-35, dos traveses de dedo lateral a la cresta tibial (1 cun lateral a E-38).',
      accion: 'Punto cardinal para transformar Flema visible e invisible (mucosidad, sinusitis, vértigo, pesadez cefálica, nódulos).'
    },
    'E-42': {
      code: 'E-42', name: 'Chongyang', meridian: 'E', element: 'tierra',
      role: 'Yuan de Estómago', view: 'anterior', x: 21.2, y: 93.4,
      loc: 'Cima del dorso del pie, entre 2.º y 3.er metatarsiano y hueso cuneiforme.',
      accion: 'Armoniza Estómago, despeja Calor Yangming facial y alivia dolor dorsal del pie.'
    },
    'E-44': {
      code: 'E-44', name: 'Neiting', meridian: 'E', element: 'tierra',
      role: 'Ying-Manantial (Agua)', view: 'anterior', x: 20.8, y: 95.6, master: true,
      loc: 'Comisura interdigital entre el 2.º y 3.er ortejo del pie.',
      accion: 'Enfría el Fuego de Estómago: reflujo ardiente, aftas, gingivitis, halitosis, odontalgia, bruxismo y cefalea frontal.'
    },

    // ==================== BAZO (Tierra) ====================
    'B-3': {
      code: 'B-3', name: 'Taibai', meridian: 'B', element: 'tierra',
      role: 'Yuan · Shu-Arroyo (Tierra)', view: 'anterior', x: 27.4, y: 95.2, master: true,
      loc: 'Borde medial del pie, depresión proximal e inferior a la cabeza del 1.er metatarsiano.',
      accion: 'Tonifica la raíz del Qi y Yang de Bazo, estimula función digestiva/cognitiva y resuelve Humedad.'
    },
    'B-4': {
      code: 'B-4', name: 'Gongsun', meridian: 'B', element: 'tierra',
      role: 'Luo de Bazo · Apertura Chong Mai', view: 'anterior', x: 27.2, y: 94.2, master: true,
      loc: 'Borde medial del pie, depresión distal e inferior a la base del 1.er metatarsiano.',
      accion: 'Armoniza Estómago e Intestinos (reflujo, náuseas, distensión), regula Chong Mai y ciclo menstrual (cupla con Pc-6).'
    },
    'B-6': {
      code: 'B-6', name: 'Sanyinjiao', meridian: 'B', element: 'tierra',
      role: 'Cruce de los 3 Yin de Pierna (B · H · R)', view: 'anterior', x: 27.6, y: 88.2, master: true,
      loc: 'Cara medial de la pierna, 3 cun por encima de la punta del maléolo medial, tras el borde tibial.',
      accion: 'Fortalece Bazo, nutre Sangre y Yin de Hígado/Riñón, regula menstruación/ginecología, elimina Humedad y calma el Shen.'
    },
    'B-8': {
      code: 'B-8', name: 'Diji', meridian: 'B', element: 'tierra',
      role: 'Xi (Hendidura) de Bazo', view: 'anterior', x: 27.8, y: 79.8,
      loc: 'Cara medial de la pierna, 3 cun por debajo de B-9 tras el borde posterior de la tibia.',
      accion: 'Punto de elección en dismenorrea aguda con coágulos, cólico abdominal y estasis de Sangre uterina.'
    },
    'B-9': {
      code: 'B-9', name: 'Yinlingquan', meridian: 'B', element: 'tierra',
      role: 'He-Mar (Agua) · Maestro de Humedad', view: 'anterior', x: 27.8, y: 76.0, master: true,
      loc: 'Depresión en el borde posteroinferior del cóndilo medial de la tibia.',
      accion: 'Drena Humedad y Humedad-Calor (edema, pesadez, diarrea, disuria/cistitis) y trata dolor medial de rodilla.'
    },
    'B-10': {
      code: 'B-10', name: 'Xuehai', meridian: 'B', element: 'tierra',
      role: 'Mar de la Sangre', view: 'anterior', x: 23.5, y: 69.5, master: true,
      loc: 'Muslo anteromedial, 2 cun sobre el borde superomedial de la rótula (vasto medial).',
      accion: 'Aviva, nutre y refresca la Sangre: trastornos menstruales, prurito/eccema/piel seca y gonalgia anterior.'
    },
    'B-21': {
      code: 'B-21', name: 'Dabao', meridian: 'B', element: 'tierra',
      role: 'Gran Luo del Bazo', view: 'anterior', x: 17.8, y: 32.0,
      loc: 'Línea axilar media, en el 6.º espacio intercostal.',
      accion: 'Gobierna todos los Luo sanguíneos: alivia dolor muscular generalizado (fibromialgia) o flacidez articular.'
    },

    // ==================== CORAZÓN (Fuego) ====================
    'C-5': {
      code: 'C-5', name: 'Tongli', meridian: 'C', element: 'fuego',
      role: 'Luo de Corazón', view: 'anterior', x: 35.2, y: 47.0,
      loc: 'Cara anteromedial del antebrazo, 1 cun proximal a C-7 radial al tendón cubital anterior.',
      accion: 'Tonifica Qi de Corazón, regula el ritmo cardíaco (palpitaciones), calma la ansiedad y beneficia lengua/habla.'
    },
    'C-6': {
      code: 'C-6', name: 'Yinxi', meridian: 'C', element: 'fuego',
      role: 'Xi (Hendidura) de Corazón', view: 'anterior', x: 35.4, y: 48.0,
      loc: 'Cara anteromedial del antebrazo, 0.5 cun proximal al pliegue de la muñeca (C-7).',
      accion: 'Nutre el Yin, frena de forma específica la sudoración nocturna/bochornos y alivia precordalgia aguda.'
    },
    'C-7': {
      code: 'C-7', name: 'Shenmen', meridian: 'C', element: 'fuego',
      role: 'Yuan · Shu-Arroyo (Tierra · Sedación)', view: 'anterior', x: 35.6, y: 49.0, master: true,
      loc: 'Pliegue ventral de la muñeca, depresión radial al hueso pisiforme y tendón flexor cubital.',
      accion: 'Puerta del Espíritu: calma profundamente el Shen en insomnio, ansiedad, palpitaciones, estrés y mala memoria.'
    },
    'C-8': {
      code: 'C-8', name: 'Shaofu', meridian: 'C', element: 'fuego',
      role: 'Ying-Manantial (Fuego)', view: 'anterior', x: 37.8, y: 53.2,
      loc: 'Palma de la mano, entre el 4.º y 5.º metacarpiano (donde toca el meñique al cerrar el puño).',
      accion: 'Drena el Fuego pleno de Corazón: agitación severa, insomnio intenso, aftas linguales y ardor urinario.'
    },

    // ==================== INTESTINO DELGADO (Fuego) ====================
    'ID-3': {
      code: 'ID-3', name: 'Houxi', meridian: 'ID', element: 'fuego',
      role: 'Shu-Arroyo (Madera · Tonif.) · Apertura Du Mai', view: 'posterior', x: 85.5, y: 52.0, master: true,
      loc: 'Borde cubital de la mano, proximal a la cabeza del 5.º metacarpiano.',
      accion: 'Abre Du Mai: relaja toda la columna vertebral, cervicalgia aguda (tortícolis), dorsalgia y lumbalgia central.'
    },
    'ID-4': {
      code: 'ID-4', name: 'Wangu', meridian: 'ID', element: 'fuego',
      role: 'Yuan de Intestino Delgado', view: 'posterior', x: 85.8, y: 49.6,
      loc: 'Borde cubital de la mano, depresión entre la base del 5.º metacarpiano y el hueso ganchoso.',
      accion: 'Alivia dolor cubital de muñeca/dedos, rigidez cervical y despeja Calor-Humedad hepatobiliar.'
    },
    'ID-6': {
      code: 'ID-6', name: 'Yanglao', meridian: 'ID', element: 'fuego',
      role: 'Xi (Hendidura) de ID', view: 'posterior', x: 85.6, y: 48.0,
      loc: 'Cara dorsal de la cabeza del cúbito, en la hendidura ósea al supinar ligeramente la palma.',
      accion: 'Desbloquea dolor agudo cervical, escapular y lumbar (esguince agudo) e ilumina la visión.'
    },
    'ID-7': {
      code: 'ID-7', name: 'Zhizheng', meridian: 'ID', element: 'fuego',
      role: 'Luo de Intestino Delgado', view: 'posterior', x: 84.8, y: 44.2,
      loc: 'Borde posterocubital del antebrazo, 5 cun sobre la muñeca en la línea ID-5 a ID-8.',
      accion: 'Relaja cuello y hombro y estabiliza ansiedad/temor por su conexión Luo con el Corazón.'
    },
    'ID-9': {
      code: 'ID-9', name: 'Jianzhen', meridian: 'ID', element: 'fuego',
      role: 'Punto Local Posterior del Hombro', view: 'posterior', x: 81.5, y: 26.8,
      loc: 'Cara posterior del hombro, 1 cun por encima del extremo del pliegue axilar posterior.',
      accion: 'Libera manguito rotador posterior (infraespinoso/redondo menor) y dolor irradiado al brazo.'
    },

    // ==================== VEJIGA (Agua) + SHU DORSALES ====================
    'V-10': {
      code: 'V-10', name: 'Tianzhu', meridian: 'V', element: 'agua',
      role: 'Ventana del Cielo · Cervical', view: 'posterior', x: 73.5, y: 15.2, master: true,
      loc: 'Nuca, a 1.3 cun lateral de la línea media en el borde externo del músculo trapecio.',
      accion: 'Descomprime musculatura suboccipital y cervical, cefalea occipital, pesadez cefálica y congestión nasal.'
    },
    'V-13': {
      code: 'V-13', name: 'Feishu', meridian: 'V', element: 'metal',
      role: 'Shu Dorsal de Pulmón (T3)', view: 'posterior', x: 72.6, y: 23.6, master: true,
      loc: 'Espalda alta, 1.5 cun lateral al borde inferior de la apófisis espinosa de T3.',
      accion: 'Tonifica Qi y Yin de Pulmón, refuerza defensas (rinitis/asma/tos crónica) y libera tristeza retenida.'
    },
    'V-14': {
      code: 'V-14', name: 'Jueyinshu', meridian: 'V', element: 'fuego_min',
      role: 'Shu Dorsal de Pericardio (T4)', view: 'posterior', x: 77.0, y: 25.0,
      loc: 'Espalda alta, 1.5 cun lateral al borde inferior de la apófisis espinosa de T4.',
      accion: 'Desahoga la opresión torácica emocional, regula palpitaciones y calma la ansiedad.'
    },
    'V-15': {
      code: 'V-15', name: 'Xinshu', meridian: 'V', element: 'fuego',
      role: 'Shu Dorsal de Corazón (T5)', view: 'posterior', x: 72.6, y: 26.5, master: true,
      loc: 'Región interescapular, 1.5 cun lateral al borde inferior de la espinosa de T5.',
      accion: 'Nutre Sangre y Qi de Corazón, calma el Shen, mejora el sueño, la memoria y alivia dorsalgia interescapular.'
    },
    'V-17': {
      code: 'V-17', name: 'Geshu', meridian: 'V', element: 'fuego',
      role: 'Maestro de la Sangre y Diafragma (T7)', view: 'posterior', x: 77.0, y: 29.2, master: true,
      loc: 'Ángulo inferior de la escápula, 1.5 cun lateral al borde inferior de T7.',
      accion: 'Nutre y mueve la Sangre (anemia, estasis, piel seca), relaja el diafragma (hipo, reflujo, suspiros).'
    },
    'V-18': {
      code: 'V-18', name: 'Ganshu', meridian: 'V', element: 'madera',
      role: 'Shu Dorsal de Hígado (T9)', view: 'posterior', x: 72.6, y: 32.0, master: true,
      loc: 'Región dorsal media, 1.5 cun lateral al borde inferior de la espinosa de T9.',
      accion: 'Moviliza Qi de Hígado, nutre Sangre hepática, beneficia ojos y tendones y alivia contracturas dorsales.'
    },
    'V-19': {
      code: 'V-19', name: 'Danshu', meridian: 'V', element: 'madera',
      role: 'Shu Dorsal de Vesícula Biliar (T10)', view: 'posterior', x: 77.0, y: 33.5,
      loc: 'Región dorsal baja, 1.5 cun lateral al borde inferior de la espinosa de T10.',
      accion: 'Despeja Calor-Humedad hepatobiliar (boca amarga), armoniza Shaoyang y fortalece la toma de decisiones.'
    },
    'V-20': {
      code: 'V-20', name: 'Pishu', meridian: 'V', element: 'tierra',
      role: 'Shu Dorsal de Bazo (T11)', view: 'posterior', x: 72.6, y: 35.0, master: true,
      loc: 'Región dorsolumbar, 1.5 cun lateral al borde inferior de la espinosa de T11.',
      accion: 'Tonifica profundamente Qi y Yang de Bazo, mejora digestión/energía, transforma Humedad y genera Sangre.'
    },
    'V-21': {
      code: 'V-21', name: 'Weishu', meridian: 'V', element: 'tierra',
      role: 'Shu Dorsal de Estómago (T12)', view: 'posterior', x: 77.0, y: 36.5,
      loc: 'Unión toracolumbar, 1.5 cun lateral al borde inferior de la espinosa de T12.',
      accion: 'Armoniza Estómago, hace descender el Qi rebelde (gastritis, reflujo, pesadez) y alivia dolor dorsolumbar.'
    },
    'V-22': {
      code: 'V-22', name: 'Sanjiaoshu', meridian: 'V', element: 'fuego_min',
      role: 'Shu Dorsal de San Jiao (L1)', view: 'posterior', x: 72.6, y: 38.2,
      loc: 'Región lumbar alta, 1.5 cun lateral al borde inferior de la espinosa de L1.',
      accion: 'Regula los tres calentadores y el metabolismo del agua (edema, retención líquida, distensión) y zona lumbar.'
    },
    'V-23': {
      code: 'V-23', name: 'Shenshu', meridian: 'V', element: 'agua',
      role: 'Shu Dorsal de Riñón (L2)', view: 'posterior', x: 77.0, y: 39.8, master: true,
      loc: 'Región lumbar, 1.5 cun lateral al borde inferior de la espinosa de L2 (nivel umbilical).',
      accion: 'Tonifica Yin, Yang y Jing de Riñón; pilar en lumbalgia crónica, agotamiento, tinnitus, nocturia y fertilidad.'
    },
    'V-25': {
      code: 'V-25', name: 'Dachangshu', meridian: 'V', element: 'metal',
      role: 'Shu Dorsal de Intestino Grueso (L4)', view: 'posterior', x: 72.6, y: 42.6, master: true,
      loc: 'Región lumbar baja (cresta ilíaca), 1.5 cun lateral al borde inferior de L4.',
      accion: 'Punto local clave en lumbalgia baja, hernia/discopatía L4-L5, ciática y regulación intestinal.'
    },
    'V-27': {
      code: 'V-27', name: 'Xiaochangshu', meridian: 'V', element: 'fuego',
      role: 'Shu Dorsal de Intestino Delgado (S1)', view: 'posterior', x: 77.0, y: 45.6,
      loc: 'Región sacra, 1.5 cun lateral a la cresta sacra media a nivel del 1.er agujero sacro.',
      accion: 'Trata sacroileítis, dolor lumbosacro, leucorrea y separa lo puro de lo turbio.'
    },
    'V-28': {
      code: 'V-28', name: 'Pangguangshu', meridian: 'V', element: 'agua',
      role: 'Shu Dorsal de Vejiga (S2)', view: 'posterior', x: 72.6, y: 47.0,
      loc: 'Región sacra, 1.5 cun lateral a la línea media a nivel del 2.º agujero sacro.',
      accion: 'Regula la micción (cistitis, incontinencia, nocturia), despeja Calor-Humedad inferior y alivia dolor sacro.'
    },
    'V-40': {
      code: 'V-40', name: 'Weizhong', meridian: 'V', element: 'agua',
      role: 'He-Mar (Tierra) · Comando Región Lumbar', view: 'posterior', x: 71.6, y: 73.2, master: true,
      loc: 'Punto medio exacto del pliegue transversal del hueco poplíteo.',
      accion: 'Punto Comando de toda la espalda baja: indispensable en lumbalgia aguda/crónica, ciática y dolor de rodilla.'
    },
    'V-58': {
      code: 'V-58', name: 'Feiyang', meridian: 'V', element: 'agua',
      role: 'Luo de Vejiga', view: 'posterior', x: 70.4, y: 84.0,
      loc: 'Pantorrilla posterolateral, 7 cun sobre V-60 en el borde inferolateral del gastrocnemio.',
      accion: 'Desbloquea ciática posterior/lateral, alivia calambres gemelares y despeja cefalea y congestión.'
    },
    'V-59': {
      code: 'V-59', name: 'Fuyang', meridian: 'V', element: 'agua',
      role: 'Xi de Yang Qiao Mai', view: 'posterior', x: 70.4, y: 88.8,
      loc: 'Pierna posterolateral, 3 cun directamente por encima de V-60.',
      accion: 'Activa Yang Qiao Mai en lumbociática unilateral, pesadez de piernas y esguince lateral de tobillo.'
    },
    'V-60': {
      code: 'V-60', name: 'Kunlun', meridian: 'V', element: 'agua',
      role: 'Jing-Río (Fuego) · Analgésico Raquis', view: 'posterior', x: 70.2, y: 91.8, master: true,
      loc: 'Depresión entre el vértice del maléolo lateral y el tendón de Aquiles.',
      accion: 'Gran analgésico de todo el eje vertebral (occipucio, cervicales, zona lumbar, ciática y talalgia); contraindicado en embarazo.'
    },
    'V-63': {
      code: 'V-63', name: 'Jinmen', meridian: 'V', element: 'agua',
      role: 'Xi (Hendidura) de Vejiga', view: 'posterior', x: 69.6, y: 93.4,
      loc: 'Cara lateral del pie, depresión anterior e inferior al maléolo externo tras el cuboides.',
      accion: 'Calma crisis agudas de lumbago, espasmos musculares y dolor en el trayecto de Vejiga.'
    },
    'V-64': {
      code: 'V-64', name: 'Jinggu', meridian: 'V', element: 'agua',
      role: 'Yuan de Vejiga', view: 'posterior', x: 69.2, y: 94.4,
      loc: 'Borde lateral del pie, bajo la tuberosidad del 5.º metatarsiano.',
      accion: 'Despeja viento-calor cefálico, rigidez de nuca, lumbalgia y calma el espíritu.'
    },

    // ==================== RIÑÓN (Agua) ====================
    'R-3': {
      code: 'R-3', name: 'Taixi', meridian: 'R', element: 'agua',
      role: 'Yuan · Shu-Arroyo (Tierra)', view: 'anterior', x: 27.6, y: 92.2, master: true,
      loc: 'Depresión entre la prominencia del maléolo medial y el tendón de Aquiles.',
      accion: 'Nutre la raíz de Riñón (Yin, Yang y Jing): lumbalgia crónica, rodillas débiles, tinnitus, insomnio, asma y agotamiento.'
    },
    'R-4': {
      code: 'R-4', name: 'Dazhong', meridian: 'R', element: 'agua',
      role: 'Luo de Riñón', view: 'anterior', x: 27.4, y: 93.2,
      loc: '0.5 cun posteroinferior a R-3, delante de la inserción calcánea del tendón de Aquiles.',
      accion: 'Refuerza la zona lumbar, trata talalgia, miedo/inseguridad y disnea por deficiencia de Riñón.'
    },
    'R-5': {
      code: 'R-5', name: 'Shuiquan', meridian: 'R', element: 'agua',
      role: 'Xi (Hendidura) de Riñón', view: 'anterior', x: 27.7, y: 93.8,
      loc: '1 cun directamente debajo de R-3, en la depresión medial del calcáneo.',
      accion: 'Regula Chong y Ren Mai en dismenorrea, ciclos irregulares, amenorrea y alteraciones urinarias.'
    },
    'R-6': {
      code: 'R-6', name: 'Zhaohai', meridian: 'R', element: 'agua',
      role: 'Apertura de Yin Qiao Mai', view: 'anterior', x: 27.9, y: 92.8, master: true,
      loc: 'Depresión 1 cun directamente por debajo del borde inferior del maléolo medial.',
      accion: 'Nutre el Yin, humedece garganta seca, regula el sueño (insomnio con despertares) y ciclo femenino (cupla con P-7).'
    },
    'R-7': {
      code: 'R-7', name: 'Fuliu', meridian: 'R', element: 'agua',
      role: 'Jing-Río (Metal · Tonificación)', view: 'anterior', x: 27.5, y: 89.6,
      loc: 'Cara medial de la pierna, 2 cun sobre R-3 en el borde anterior del tendón de Aquiles.',
      accion: 'Tonifica Yang de Riñón, resuelve edema inferior y regula la sudoración (con IG-4 detiene o induce sudor).'
    },
    'R-8': {
      code: 'R-8', name: 'Jiaoxin', meridian: 'R', element: 'agua',
      role: 'Xi de Yin Qiao Mai', view: 'anterior', x: 28.0, y: 89.8,
      loc: '2 cun sobre R-3, 0.5 cun anterior a R-7 tras el borde medial de la tibia.',
      accion: 'Regula sangrados uterinos funcionales, menstruación irregular y dolor pélvico.'
    },
    'R-9': {
      code: 'R-9', name: 'Zhubin', meridian: 'R', element: 'agua',
      role: 'Xi de Yin Wei Mai', view: 'anterior', x: 27.7, y: 85.8,
      loc: 'Cara medial de la pierna, 5 cun sobre R-3 en la unión miotendinosa del sóleo.',
      accion: 'Despeja Flema del Corazón, calma fuerte ansiedad/angustia emocional y protege en embarazo (punto "bello bebé").'
    },

    // ==================== PERICARDIO (Fuego Ministerial) ====================
    'Pc-4': {
      code: 'Pc-4', name: 'Ximen', meridian: 'Pc', element: 'fuego_min',
      role: 'Xi (Hendidura) de Pericardio', view: 'anterior', x: 35.6, y: 43.6,
      loc: 'Cara anterior del antebrazo, 5 cun sobre la muñeca entre los tendones palmar largo y flexor radial.',
      accion: 'Calma crisis agudas de angustia, taquicardia/palpitaciones, opresión precordial e insomnio.'
    },
    'Pc-6': {
      code: 'Pc-6', name: 'Neiguan', meridian: 'Pc', element: 'fuego_min',
      role: 'Luo · Apertura Yin Wei · Comando Tórax/Epigastrio', view: 'anterior', x: 36.2, y: 46.4, master: true,
      loc: 'Cara ventral del antebrazo, 2 cun sobre el pliegue de la muñeca entre ambos tendones palmares.',
      accion: 'Abre el pecho, calma el Shen (ansiedad, insomnio), armoniza Estómago (náuseas, reflujo, hipo) y libera túnel carpiano.'
    },
    'Pc-7': {
      code: 'Pc-7', name: 'Daling', meridian: 'Pc', element: 'fuego_min',
      role: 'Yuan · Shu-Arroyo (Tierra · Sedación)', view: 'anterior', x: 36.6, y: 48.8, master: true,
      loc: 'Centro del pliegue ventral de la muñeca, entre los tendones palmar largo y flexor radial.',
      accion: 'Enfría Calor de Corazón/Pericardio (insomnio, ansiedad, halitosis) y es punto local clave en síndrome de túnel carpiano.'
    },
    'Pc-8': {
      code: 'Pc-8', name: 'Laogong', meridian: 'Pc', element: 'fuego_min',
      role: 'Ying-Manantial (Fuego)', view: 'anterior', x: 36.8, y: 53.0,
      loc: 'Centro de la palma de la mano, entre el 2.º y 3.er metacarpiano.',
      accion: 'Drena Fuego de Corazón y Estómago: aftas bucales, calor/sudor palmar, ansiedad aguda e insomnio.'
    },

    // ==================== SAN JIAO (Fuego Ministerial) ====================
    'SJ-4': {
      code: 'SJ-4', name: 'Yangchi', meridian: 'SJ', element: 'fuego_min',
      role: 'Yuan de San Jiao', view: 'posterior', x: 86.8, y: 49.0,
      loc: 'Pliegue dorsal de la muñeca, depresión cubital al tendón extensor común de los dedos.',
      accion: 'Relaja la articulación de la muñeca, regula el Yuan Qi a través de San Jiao y alivia sequedad bucal.'
    },
    'SJ-5': {
      code: 'SJ-5', name: 'Waiguan', meridian: 'SJ', element: 'fuego_min',
      role: 'Luo · Apertura Yang Wei Mai', view: 'posterior', x: 86.2, y: 46.8, master: true,
      loc: 'Cara dorsal del antebrazo, 2 cun proximal al pliegue dorsal de la muñeca entre radio y cúbito.',
      accion: 'Desbloquea Shaoyang: migraña/cefalea temporal, tinnitus, tortícolis, dolor de hombro/brazo y cuadros febriles.'
    },
    'SJ-6': {
      code: 'SJ-6', name: 'Zhigou', meridian: 'SJ', element: 'fuego_min',
      role: 'Jing-Río (Fuego)', view: 'posterior', x: 85.9, y: 45.8,
      loc: 'Cara dorsal del antebrazo, 3 cun sobre el pliegue dorsal de la muñeca.',
      accion: 'Mueve el Qi en el Triple Recalentador: punto específico para estreñimiento por estancamiento/calor y dolor costal.'
    },
    'SJ-7': {
      code: 'SJ-7', name: 'Huizong', meridian: 'SJ', element: 'fuego_min',
      role: 'Xi (Hendidura) de San Jiao', view: 'posterior', x: 86.5, y: 45.8,
      loc: '3 cun sobre la muñeca, un través de dedo cubital a SJ-6.',
      accion: 'Trata otalgia, tinnitus/hipoacusia súbita y dolor agudo en el miembro superior.'
    },
    'SJ-14': {
      code: 'SJ-14', name: 'Jianliao', meridian: 'SJ', element: 'fuego_min',
      role: 'Punto Local Posterolateral del Hombro', view: 'posterior', x: 82.2, y: 23.0,
      loc: 'Depresión posteroinferior al acromion al abducir el brazo (posterior a IG-15).',
      accion: 'Complementa IG-15 en tendinopatía del manguito rotador, dolor a la abducción/rotación externa y rigidez de hombro.'
    },
    'SJ-17': {
      code: 'SJ-17', name: 'Yifeng', meridian: 'SJ', element: 'fuego_min',
      role: 'Cruce SJ – Vesícula Biliar (Oído/ATM)', view: 'posterior', x: 71.6, y: 13.2,
      loc: 'Detrás del lóbulo auricular, en la depresión entre la apófisis mastoides y la rama mandibular.',
      accion: 'Expulsa el Viento local: tinnitus, otalgia, parálisis facial, neuralgia y tensión retroauricular/ATM.'
    },

    // ==================== VESÍCULA BILIAR (Madera) ====================
    'VB-20': {
      code: 'VB-20', name: 'Fengchi', meridian: 'VB', element: 'madera',
      role: 'Estanque del Viento · Maestro Cefalea/Nuca', view: 'posterior', x: 72.1, y: 14.2, master: true,
      loc: 'Base occipital, depresión entre el origen del esternocleidomastoideo y el trapecio.',
      accion: 'Elimina Viento interno y externo, subyuga Yang de Hígado: cefalea, migraña, vértigo, hipertensión, cervicalgia e insomnio.'
    },
    'VB-21': {
      code: 'VB-21', name: 'Jianjing', meridian: 'VB', element: 'madera',
      role: 'Punto Maestro del Trapecio Superior', view: 'posterior', x: 70.2, y: 19.6, master: true,
      loc: 'Punto más alto del hombro, a mitad de camino entre Du-14 (C7) y el acromion.',
      accion: 'Descontractura de inmediato trapecios y cuello, hace descender el Qi (estrés tensional); contraindicado en embarazo.'
    },
    'VB-24': {
      code: 'VB-24', name: 'Riyue', meridian: 'VB', element: 'madera',
      role: 'Mu de Vesícula Biliar', view: 'anterior', x: 21.4, y: 35.2,
      loc: 'Hipocondrio anterior, en el 7.º espacio intercostal sobre la línea mamilar.',
      accion: 'Drena Calor-Humedad de Hígado y Vesícula Biliar, alivia dolor hipocondrial, boca amarga, náuseas y reflujo biliar.'
    },
    'VB-25': {
      code: 'VB-25', name: 'Jingmen', meridian: 'VB', element: 'agua',
      role: 'Mu de Riñón', view: 'posterior', x: 70.2, y: 40.5,
      loc: 'Flanco posterolateral del tronco, bajo el extremo libre de la 12.ª costilla.',
      accion: 'Tonifica Riñón, regula vías del agua, alivia dolor lumbar lateral (cuadrado lumbar) y borborigmos/diarrea fría.'
    },
    'VB-30': {
      code: 'VB-30', name: 'Huantiao', meridian: 'VB', element: 'madera',
      role: 'Punto Maestro de Cadera y Ciática', view: 'posterior', x: 70.2, y: 49.2, master: true,
      loc: 'Región glútea profunda, unión del tercio externo y dos tercios internos entre trocánter mayor y hiato sacro.',
      accion: 'Libera el nervio ciático/piriforme, desbloquea cadera, lumbociática irradiada y hemiparesia de miembro inferior.'
    },
    'VB-34': {
      code: 'VB-34', name: 'Yanglingquan', meridian: 'VB', element: 'madera',
      role: 'He-Mar (Tierra) · Maestro de Tendones y Músculos', view: 'anterior', x: 19.5, y: 75.6, master: true,
      loc: 'Cara lateral de la pierna, en la depresión anterior e inferior a la cabeza del peroné.',
      accion: 'Relaja tendones, ligamentos y contracturas en todo el cuerpo; moviliza Qi de Hígado y trata ciática y rodilla.'
    },
    'VB-35': {
      code: 'VB-35', name: 'Yangjiao', meridian: 'VB', element: 'madera',
      role: 'Xi de Yang Wei Mai', view: 'anterior', x: 30.2, y: 84.3,
      loc: 'Cara lateral de la pierna, 7 cun sobre el maléolo externo en el borde posterior del peroné.',
      accion: 'Alivia dolor agudo a lo largo del canal Shaoyang (ciática lateral), opresión hipocondrial y sobresalto.'
    },
    'VB-36': {
      code: 'VB-36', name: 'Waiqiu', meridian: 'VB', element: 'madera',
      role: 'Xi (Hendidura) de Vesícula Biliar', view: 'anterior', x: 29.8, y: 83.2,
      loc: '7 cun sobre el maléolo externo, en el borde anterior del peroné.',
      accion: 'Desbloquea dolor agudo cervical, hipocondrial y lateral de pierna.'
    },
    'VB-37': {
      code: 'VB-37', name: 'Guangming', meridian: 'VB', element: 'madera',
      role: 'Luo de Vesícula Biliar · Maestro Ocular', view: 'anterior', x: 30.0, y: 85.4,
      loc: 'Cara lateral de la pierna, 5 cun sobre el maléolo externo en el borde anterior del peroné.',
      accion: 'Ilumina los ojos (visión borrosa, fatiga visual, migraña con aura) y despeja Calor-Humedad hepatobiliar.'
    },
    'VB-39': {
      code: 'VB-39', name: 'Xuanzhong', meridian: 'VB', element: 'madera',
      role: 'Maestro de la Médula', view: 'anterior', x: 30.0, y: 87.8,
      loc: '3 cun por encima de la punta del maléolo externo, en el borde anterior del peroné.',
      accion: 'Nutre la Médula y huesos, trata rigidez cervical aguda, debilidad neurológica/articular y memoria.'
    },
    'VB-40': {
      code: 'VB-40', name: 'Qiuxu', meridian: 'VB', element: 'madera',
      role: 'Yuan de Vesícula Biliar', view: 'anterior', x: 30.2, y: 92.4,
      loc: 'Depresión anterior e inferior al maléolo lateral, lateral al extensor largo de los dedos.',
      accion: 'Moviliza Qi de VB e Hígado (suspiros, dolor costal, indecisión) y es punto clave en esguince lateral de tobillo.'
    },
    'VB-41': {
      code: 'VB-41', name: 'Zulinqi', meridian: 'VB', element: 'madera',
      role: 'Shu-Arroyo (Madera) · Apertura Dai Mai', view: 'anterior', x: 30.6, y: 94.8, master: true,
      loc: 'Dorso lateral del pie, depresión proximal a la unión del 4.º y 5.º metatarsiano.',
      accion: 'Abre Dai Mai, despeja migrañas temporales/oculares, tensión mamaria/SPM y lumbalgia en cinturón (cupla con SJ-5).'
    },

    // ==================== HÍGADO (Madera) ====================
    'H-2': {
      code: 'H-2', name: 'Xingjian', meridian: 'H', element: 'madera',
      role: 'Ying-Manantial (Fuego · Sedación)', view: 'anterior', x: 28.9, y: 95.8,
      loc: 'Dorso del pie, pliegue interdigital entre el 1.er y 2.º ortejo.',
      accion: 'Drena el Fuego y Yang de Hígado: rabia/irritabilidad intensa, ojos rojos, cefalea pulsátil, insomnio y boca amarga.'
    },
    'H-3': {
      code: 'H-3', name: 'Taichong', meridian: 'H', element: 'madera',
      role: 'Yuan · Shu-Arroyo (Tierra)', view: 'anterior', x: 28.8, y: 94.6, master: true,
      loc: 'Dorso del pie, depresión distal a la unión de las bases del 1.er y 2.º metatarsiano.',
      accion: 'Desbloquea el Qi de Hígado (estrés, frustración, bruxismo, distensión, SPM/dismenorrea), nutre Sangre y calma espasmos.'
    },
    'H-5': {
      code: 'H-5', name: 'Ligou', meridian: 'H', element: 'madera',
      role: 'Luo de Hígado', view: 'anterior', x: 27.9, y: 85.4,
      loc: 'Cara anteromedial de la tibia, 5 cun por encima del maléolo medial.',
      accion: 'Específico para sensación de nudo en garganta (Mei He Qi), dismenorrea, prurito/afecciones urogenitales y tensión emocional.'
    },
    'H-6': {
      code: 'H-6', name: 'Zhongdu', meridian: 'H', element: 'madera',
      role: 'Xi (Hendidura) de Hígado', view: 'anterior', x: 27.9, y: 83.2,
      loc: 'Cara anteromedial de la tibia, 7 cun por encima del maléolo medial.',
      accion: 'Mueve Sangre y Qi de Hígado en dolor hipogástrico/uterino agudo y metrorragia.'
    },
    'H-8': {
      code: 'H-8', name: 'Ququan', meridian: 'H', element: 'madera',
      role: 'He-Mar (Agua · Tonificación)', view: 'anterior', x: 28.0, y: 73.0, master: true,
      loc: 'Extremo medial del pliegue de la rodilla, depresión anterior a los tendones semitendinoso/semimembranoso.',
      accion: 'Nutre Sangre y Yin de Hígado (calambres, ojos secos, uñas frágiles, piel seca), relaja tendones y trata rodilla medial.'
    },
    'H-13': {
      code: 'H-13', name: 'Zhangmen', meridian: 'H', element: 'tierra',
      role: 'Mu de Bazo · Maestro de los Zang', view: 'anterior', x: 19.8, y: 39.2,
      loc: 'Flanco abdominal, justo debajo del extremo libre de la 11.ª costilla flotante.',
      accion: 'Armoniza la desarmonía Hígado-Bazo: distensión abdominal, gases/borborigmos, diarrea/colon irritable por estrés.'
    },
    'H-14': {
      code: 'H-14', name: 'Qimen', meridian: 'H', element: 'madera',
      role: 'Mu de Hígado', view: 'anterior', x: 21.8, y: 33.8,
      loc: 'Tórax inferior, 6.º espacio intercostal sobre la línea mamilar.',
      accion: 'Desbloquea el Qi de Hígado cuando invade Estómago (reflujo, eructos, opresión costal y suspiros).'
    },

    // ==================== REN MAI, DU MAI Y PUNTOS EXTRA ====================
    'Ren-3': {
      code: 'Ren-3', name: 'Zhongji', meridian: 'Ren', element: 'agua',
      role: 'Mu de Vejiga · Cruce 3 Yin', view: 'anterior', x: 25.2, y: 49.2,
      loc: 'Línea media abdominal, 4 cun por debajo del ombligo (1 cun sobre sínfisis púbica).',
      accion: 'Regula Vejiga y Útero: cistitis, incontinencia, nocturia, leucorrea y dismenorrea.'
    },
    'Ren-4': {
      code: 'Ren-4', name: 'Guanyuan', meridian: 'Ren', element: 'fuego',
      role: 'Mu de Intestino Delgado · Cruce 3 Yin', view: 'anterior', x: 25.2, y: 47.8, master: true,
      loc: 'Línea media infraumbilical, 3 cun por debajo del ombligo.',
      accion: 'Tonifica profundamente Yuan Qi, Riñón (Yin/Yang) y Sangre: agotamiento, frío interno, baja líbido y ginecología.'
    },
    'Ren-5': {
      code: 'Ren-5', name: 'Shimen', meridian: 'Ren', element: 'fuego_min',
      role: 'Mu de San Jiao', view: 'anterior', x: 25.2, y: 46.5,
      loc: 'Línea media infraumbilical, 2 cun por debajo del ombligo.',
      accion: 'Activa el Yuan Qi y la transformación de líquidos en el Jiao Inferior.'
    },
    'Ren-6': {
      code: 'Ren-6', name: 'Qihai', meridian: 'Ren', element: 'extra',
      role: 'Mar del Qi', view: 'anterior', x: 25.2, y: 45.2, master: true,
      loc: 'Línea media infraumbilical, 1.5 cun por debajo del ombligo.',
      accion: 'Tonifica y moviliza el Qi original, eleva el Qi hundido (fatiga crónica, prolapsos, diarrea) y fortalece con Moxa.'
    },
    'Ren-12': {
      code: 'Ren-12', name: 'Zhongwan', meridian: 'Ren', element: 'tierra',
      role: 'Mu de Estómago · Maestro de los Fu', view: 'anterior', x: 25.2, y: 38.2, master: true,
      loc: 'Línea media epigástrica, 4 cun sobre el ombligo (mitad entre ombligo y unión xifoesternal).',
      accion: 'Eje central digestivo: gastritis, reflujo, distensión, digestión lenta, náuseas y transformación de Humedad-Flema.'
    },
    'Ren-14': {
      code: 'Ren-14', name: 'Juque', meridian: 'Ren', element: 'fuego',
      role: 'Mu de Corazón', view: 'anterior', x: 25.2, y: 34.8,
      loc: 'Línea media epigástrica alta, 6 cun sobre el ombligo (2 cun bajo apéndice xifoides).',
      accion: 'Calma ansiedad/palpitaciones de origen emocional y desciende el Qi rebelde de Estómago.'
    },
    'Ren-15': {
      code: 'Ren-15', name: 'Jiuwei', meridian: 'Ren', element: 'extra',
      role: 'Luo de Ren Mai', view: 'anterior', x: 25.2, y: 33.4,
      loc: 'Línea media, 1 cun bajo la unión xifoesternal (bajo la punta del xifoides).',
      accion: 'Abre el pecho, serena profundamente el Shen y nutre los órganos Yin.'
    },
    'Ren-17': {
      code: 'Ren-17', name: 'Danzhong', meridian: 'Ren', element: 'fuego_min',
      role: 'Mu de Pericardio · Maestro del Qi', view: 'anterior', x: 25.2, y: 29.2, master: true,
      loc: 'Centro del esternón, a nivel del 4.º espacio intercostal (línea intermamilar).',
      accion: 'Desbloquea el Qi torácico: angustia, opresión en el pecho, suspiros, ansiedad, disnea y tos.'
    },
    'Du-1': {
      code: 'Du-1', name: 'Changqiang', meridian: 'Du', element: 'extra',
      role: 'Luo de Du Mai', view: 'posterior', x: 74.8, y: 50.8,
      loc: 'Punto medio entre la punta del cóccix y el ano.',
      accion: 'Comunica Du y Ren Mai, trata coccigodinia, hemorroides, prolapso y regula la base de la columna.'
    },
    'Du-4': {
      code: 'Du-4', name: 'Mingmen', meridian: 'Du', element: 'extra',
      role: 'Puerta de la Vida (Fuego Ministerial)', view: 'posterior', x: 74.8, y: 39.8, master: true,
      loc: 'Línea media lumbar, bajo la apófisis espinosa de L2 (entre ambos V-23).',
      accion: 'Calienta el Yang de Riñón (ideal con Moxa), fortalece columna lumbar, vitalidad, líbido y combate el frío interno.'
    },
    'Du-14': {
      code: 'Du-14', name: 'Dazhui', meridian: 'Du', element: 'extra',
      role: 'Reunión de todos los Meridianos Yang', view: 'posterior', x: 74.8, y: 19.8, master: true,
      loc: 'Base posterior del cuello, depresión bajo la apófisis espinosa de C7.',
      accion: 'Regula el Yang defensivo (resfríos, fiebre, rinitis), despeja Calor o tonifica con Moxa, y libera transición cervicodorsal.'
    },
    'Du-20': {
      code: 'Du-20', name: 'Baihui', meridian: 'Du', element: 'extra',
      role: 'Cien Reuniones · Cima del Yang', view: 'anterior', x: 25.2, y: 3.8, master: true,
      loc: 'Vértice craneal en la línea media, 5 cun tras la línea anterior del cabello (línea entre ápices auriculares).',
      accion: 'Calma el Shen (ansiedad, insomnio), despeja niebla mental/memoria, eleva el Qi hundido y trata cefalea/vértigo.'
    },
    'Yintang': {
      code: 'Yintang', name: 'Yintang (Ex-CC-3)', meridian: 'Extra', element: 'extra',
      role: 'Punto Extra · Calmar el Shen y Nariz', view: 'anterior', x: 25.2, y: 8.6, master: true,
      loc: 'Entrecejo, punto medio exacto entre los extremos internos de ambas cejas.',
      accion: 'Sedante inmediato del sistema nervioso (ansiedad, estrés, insomnio), alivia cefalea frontal y descongestiona rinitis/sinusitis.'
    },
    'Taiyang': {
      code: 'Taiyang', name: 'Taiyang (Ex-CC-9)', meridian: 'Extra', element: 'extra',
      role: 'Punto Extra · Sienes / Migraña', view: 'anterior', x: 22.3, y: 9.2, master: true,
      loc: 'Región temporal (sien), depresión 1 cun posterior al punto medio entre extremo de ceja y canto externo.',
      accion: 'Alivia migraña hemicraneal, cefalea tensional temporal, fatiga ocular y tensión mandibular alta.'
    }
  };

  // Catálogo de Protocolos Clínicos por Patología
  const PATHOLOGY_PROTOCOLS = [
    {
      id: 'lumbalgia',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Lumbalgia Aguda / Crónica',
      objetivo: 'Desbloquear meridianos Vejiga y Du Mai, relajar fascia toracolumbar y nutrir Riñón.',
      puntos: ['V-23', 'V-25', 'Du-4', 'V-40', 'V-60', 'VB-34', 'R-3'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Ventosas', 'Moxibustión'],
      explicacion: 'Combina los puntos locales lumbares (V-23, V-25, Du-4) con el punto Comando lumbar (V-40), el analgésico raquídeo (V-60), el Maestro de tendones (VB-34) y el refuerzo de raíz renal (R-3).'
    },
    {
      id: 'ciatica',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Lumbociática (Taiyang / Shaoyang)',
      objetivo: 'Descomprimir emergencia lumbosacra/piriforme y permeabilizar el trayecto posterior o lateral de la pierna.',
      puntos: ['V-25', 'V-28', 'VB-30', 'V-40', 'VB-34', 'V-58', 'V-60'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Kinesiología / Ejercicio'],
      explicacion: 'VB-30 libera directamente el paso ciático/piriforme; V-25 y V-28 tratan el origen radicular L4–S2, mientras V-40, VB-34, V-58 y V-60 despejan la irradiación distal.'
    },
    {
      id: 'cervicalgia',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Cervicalgia y Contractura de Trapecios',
      objetivo: 'Liberar tensión suboccipital y escapular, abrir Du Mai y movilizar Qi y Sangre cervical.',
      puntos: ['VB-20', 'VB-21', 'V-10', 'Du-14', 'ID-3', 'SJ-5', 'VB-34'],
      tecnicas: ['Acupuntura corporal', 'Ventosas', 'Guasha', 'Tuina / Terapia Manual'],
      explicacion: 'VB-20, V-10 y VB-21 sueltan la musculatura suboccipital y trapecio superior; ID-3 abre Du Mai para toda la columna cervical y SJ-5 + VB-34 relajan tendones laterales.'
    },
    {
      id: 'hombro',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Hombro Doloroso / Manguito Rotador',
      objetivo: 'Desinflamar los tres canales Yang del hombro (IG, SJ, ID) y restaurar rango articular.',
      puntos: ['IG-15', 'SJ-14', 'ID-9', 'IG-11', 'IG-4', 'E-38', 'VB-34'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Moxibustión', 'Kinesiología / Ejercicio'],
      explicacion: 'Los "Tres Hombros" (IG-15, SJ-14, ID-9) cubren las caras anterior, lateral y posterior del manguito; E-38 y VB-34 actúan a distancia liberando la cápsula articular.'
    },
    {
      id: 'gonalgia',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Gonalgia / Dolor y Artrosis de Rodilla',
      objetivo: 'Nutrir tendones y articulación, drenar derrame/humedad local y aliviar el dolor al cargar peso.',
      puntos: ['E-35', 'E-34', 'E-36', 'B-9', 'B-10', 'VB-34', 'H-8'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Moxibustión'],
      explicacion: 'Rodea la articulación combinando nutrición sanguínea/tendinosa (B-10, VB-34, H-8), drenaje de líquido sinovial inflamatorio (B-9) y analgesia local directa (E-35, E-34, E-36).'
    },
    {
      id: 'miembro_sup',
      categoria: 'Músculo-esquelético y Dolor',
      nombre: 'Epicondilitis y Túnel Carpiano',
      objetivo: 'Descongestionar correderas tendinosas del antebrazo y descompresión del túnel mediano.',
      puntos: ['IG-11', 'IG-10', 'IG-4', 'SJ-5', 'Pc-6', 'Pc-7'],
      tecnicas: ['Acupuntura corporal', 'Electroacupuntura', 'Kinesiología / Ejercicio'],
      explicacion: 'IG-11 e IG-10 desinflaman los extensores epicondíleos; Pc-6 y Pc-7 descomprimen directamente el nervio mediano en la muñeca junto con la acción analgésica de IG-4 y SJ-5.'
    },
    {
      id: 'bruxismo_atm',
      categoria: 'Cráneo-mandibular y Cefaleas',
      nombre: 'Bruxismo y Disfunción ATM',
      objetivo: 'Relajar masetero/pterigoideos, descomprimir ATM, drenar tensión Yangming y mover Qi de Hígado.',
      puntos: ['E-7', 'E-6', 'SJ-17', 'VB-20', 'IG-4', 'H-3', 'E-44'],
      tecnicas: ['Acupuntura corporal', 'Tuina / Terapia Manual', 'Auriculoterapia'],
      explicacion: 'E-7 y E-6 liberan localmente la ATM y el masetero; IG-4 (Comando de cara/boca) y E-44 enfrían la tensión del canal Estómago, mientras H-3 descarga el estrés nocturno.'
    },
    {
      id: 'cefalea_migrana',
      categoria: 'Cráneo-mandibular y Cefaleas',
      nombre: 'Cefalea Tensional y Migraña',
      objetivo: 'Subyugar el ascenso de Yang/Viento, despejar Shaoyang y aliviar el dolor craneal.',
      puntos: ['VB-20', 'Taiyang', 'Du-20', 'SJ-5', 'VB-41', 'IG-4', 'H-3'],
      tecnicas: ['Acupuntura corporal', 'Auriculoterapia', 'Tuina / Terapia Manual'],
      explicacion: 'VB-20 y Taiyang descomprimen nuca y sienes; la cupla SJ-5 + VB-41 despeja la migraña lateral Shaoyang, y las "Cuatro Puertas" (IG-4 + H-3) descienden el Qi de la cabeza.'
    },
    {
      id: 'ansiedad_insomnio',
      categoria: 'Emocional, Sueño y Sistémico',
      nombre: 'Ansiedad, Estrés e Insomnio (Calmar el Shen)',
      objetivo: 'Serenar el Espíritu (Shen), abrir el centro emocional del pecho y armonizar Corazón, Hígado y Riñón.',
      puntos: ['Du-20', 'Yintang', 'C-7', 'Pc-6', 'Ren-17', 'B-6', 'H-3', 'R-3'],
      tecnicas: ['Acupuntura corporal', 'Auriculoterapia'],
      explicacion: 'Du-20, Yintang y C-7 inducen calma parasimpática inmediata; Ren-17 y Pc-6 liberan la angustia torácica, H-3 drena el estrés y B-6 + R-3 anclan el Yin para sostener el sueño.'
    },
    {
      id: 'fatiga_agotamiento',
      categoria: 'Emocional, Sueño y Sistémico',
      nombre: 'Fatiga Crónica y Baja Energía Vital',
      objetivo: 'Tonificar el Qi postnatal (Bazo/Estómago) y consolidar el Yuan Qi (Riñón) y el cerebro.',
      puntos: ['E-36', 'B-3', 'B-6', 'Ren-6', 'Ren-4', 'R-3', 'Du-20'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión'],
      explicacion: 'E-36 y B-3 reactivan la producción digestiva de Qi y Sangre; Ren-6, Ren-4 y R-3 recargan la batería energética profunda (Yuan Qi) y Du-20 despeja la niebla mental.'
    },
    {
      id: 'digestivo',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Gastritis, Reflujo, Distensión y Colon Irritable',
      objetivo: 'Armonizar Estómago-Bazo, hacer descender el Qi gástrico y regular el tránsito intestinal.',
      puntos: ['Ren-12', 'Pc-6', 'E-36', 'B-4', 'E-25', 'H-13', 'H-3'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión'],
      explicacion: 'La cupla Pc-6 + B-4 junto a Ren-12 y E-36 controla reflujo, acidez y pesadez; E-25 regula el colon, mientras H-3 y H-13 corrigen el componente tensional Hígado-Bazo.'
    },
    {
      id: 'respiratorio_orl',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Rinitis Alérgica, Sinusitis y Defensas (Wei Qi)',
      objetivo: 'Despejar fosas nasales, transformar mucosidad/Flema y fortalecer el Qi defensivo pulmonar.',
      puntos: ['IG-20', 'Yintang', 'P-7', 'IG-4', 'P-9', 'E-36', 'E-40'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión'],
      explicacion: 'IG-20 y Yintang ventilan nariz y senos paranasales; P-7 e IG-4 expulsan factores externos, E-40 disuelve la mucosidad y P-9 + E-36 elevan la inmunidad (Wei Qi).'
    },
    {
      id: 'dismenorrea_gine',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Dismenorrea, SPM y Regulación Menstrual',
      objetivo: 'Armonizar Chong y Ren Mai, movilizar Qi y Sangre uterina y aliviar el dolor pélvico.',
      puntos: ['Ren-4', 'E-29', 'B-6', 'B-8', 'B-10', 'H-3', 'B-4'],
      tecnicas: ['Acupuntura corporal', 'Moxibustión', 'Auriculoterapia'],
      explicacion: 'B-8 (Xi de Bazo) calma el cólico menstrual agudo; B-6, B-10, Ren-4 y E-29 nutren y movilizan la Sangre del Útero, mientras H-3 y B-4 regulan el ciclo y el SPM.'
    },
    {
      id: 'climaterio_bochornos',
      categoria: 'Medicina Interna y Ginecología',
      nombre: 'Bochornos, Climaterio y Sudoración Nocturna',
      objetivo: 'Nutrir el Yin de Riñón e Hígado, aclarar el Calor vacío y estabilizar la sudoración y el sueño.',
      puntos: ['R-3', 'R-6', 'B-6', 'C-6', 'C-7', 'H-3', 'Ren-4'],
      tecnicas: ['Acupuntura corporal', 'Auriculoterapia'],
      explicacion: 'R-3, R-6, B-6 y Ren-4 nutren el Yin profundo; C-6 (Xi de Corazón) frena de forma específica los bochornos y el sudor nocturno, y C-7 + H-3 equilibran sueño y ánimo.'
    }
  ];

  const TECHNIQUES_LIST = [
    'Acupuntura corporal',
    'Electroacupuntura',
    'Moxibustión',
    'Ventosas',
    'Auriculoterapia',
    'Guasha',
    'Tuina / Terapia Manual',
    'Kinesiología / Ejercicio',
    'Quiropraxia'
  ];

  // Normaliza códigos escritos como "H3", "MC6", "RM12", "DM20", "Vb-34", etc. al código canónico de POINTS_DB
  function normalizePointCode(raw) {
    if (!raw) return null;
    let t = String(raw).trim().replace(/\(.*?\)/g, '').trim();
    if (!t) return null;
    if (/^yintang$/i.test(t)) return 'Yintang';
    if (/^taiyang$/i.test(t)) return 'Taiyang';

    const m = t.match(/^([a-zA-Z]+)\s*-?\s*(\d+)$/);
    if (!m) return POINTS_DB[t] ? t : null;

    let prefix = m[1].toUpperCase();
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
    return POINTS_DB[candidate] ? candidate : null;
  }

  function extractPointsFromString(str) {
    if (!str) return [];
    const found = [];
    const parts = String(str).split(/[,;+/\n]+/);
    parts.forEach((chunk) => {
      // Extraer primer token antes de espacio/paréntesis ej. "MC6 (Neiguan)" -> "MC6"
      const clean = chunk.trim().split(/\s+/)[0];
      const norm = normalizePointCode(clean);
      if (norm && !found.includes(norm)) found.push(norm);
    });
    return found;
  }

  function createController(options = {}) {
    const onChange = options.onChange || (() => {});
    const onSendToSession = options.onSendToSession || (() => {});

    let state = {
      protocoloId: '',
      puntosSeleccionados: [], // array ordenado de códigos ej. ['IG-4', 'H-3']
      puntosPersonalizados: [], // [{ code, note }] por si agregan puntos fuera del atlas
      tecnicas: ['Acupuntura corporal'],
      notasPlan: ''
    };

    let mapFilter = 'selected_or_master'; // 'selected' | 'selected_or_master' | 'all' | element key
    let focusedCode = null;

    const els = {
      syndromeSyncBox: document.getElementById('treatSyndromeSyncBox'),
      protocolSelect: document.getElementById('treatProtocolSelect'),
      btnApplyProtocol: document.getElementById('btnApplyProtocol'),
      btnAppendProtocol: document.getElementById('btnAppendProtocol'),
      protocolInfoCard: document.getElementById('treatProtocolInfoCard'),
      filterBar: document.getElementById('treatMapFilterBar'),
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
            html += `<td class="cmd-el-${col.element}"><button type="button" class="cmd-pt-btn" data-pt="${escapeHtml(val)}" title="${escapeHtml(POINTS_DB[val]?.name || '')} — ${escapeHtml(POINTS_DB[val]?.accion || '')}">${escapeHtml(val)}</button></td>`;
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
              .map(
                (it) => `
              <button type="button" class="cmd-pt-btn cmd-extra-btn" data-pt="${escapeHtml(it.code)}" title="${escapeHtml(POINTS_DB[it.code]?.accion || '')}">
                <strong>${escapeHtml(it.code)}</strong> <small>${escapeHtml(it.label)}</small>
              </button>`
              )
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
        mapFilter = btn.dataset.mapFilter;
        els.filterBar.querySelectorAll('[data-map-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        renderBodyMarkers();
      });

      els.markersLayer?.addEventListener('click', (e) => {
        const marker = e.target.closest('[data-pt-marker]');
        if (!marker) return;
        const code = marker.dataset.ptMarker;
        togglePoint(code);
      });

      document.getElementById('tab-5')?.addEventListener('click', (e) => {
        const cmdBtn = e.target.closest('.cmd-pt-btn');
        if (cmdBtn) {
          togglePoint(cmdBtn.dataset.pt);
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

      // Buscador rápido de puntos
      if (els.pointSearchInput && els.pointSearchDropdown) {
        const updateDropdown = () => {
          const q = els.pointSearchInput.value.trim().toLowerCase();
          if (!q) {
            els.pointSearchDropdown.hidden = true;
            return;
          }
          const matches = Object.values(POINTS_DB)
            .filter(
              (p) =>
                p.code.toLowerCase().includes(q) ||
                p.code.toLowerCase().replace('-', '').includes(q.replace('-', '')) ||
                p.name.toLowerCase().includes(q) ||
                p.role.toLowerCase().includes(q) ||
                p.accion.toLowerCase().includes(q)
            )
            .slice(0, 8);

          let html = matches
            .map((p) => {
              const isSel = state.puntosSeleccionados.includes(p.code);
              return `
                <button type="button" class="pt-search-option ${isSel ? 'selected' : ''}" data-pick-pt="${escapeHtml(p.code)}">
                  <div>
                    <strong>${escapeHtml(p.code)} · ${escapeHtml(p.name)}</strong>
                    <span class="pt-search-role">${escapeHtml(p.role)}</span>
                  </div>
                  <small>${escapeHtml(p.accion)}</small>
                </button>`;
            })
            .join('');

          const normExact = normalizePointCode(els.pointSearchInput.value.trim());
          if (!normExact && els.pointSearchInput.value.trim().length >= 2) {
            const rawCustom = els.pointSearchInput.value.trim();
            html += `
              <button type="button" class="pt-search-option" data-pick-custom="${escapeHtml(rawCustom)}">
                <div><strong>+ Agregar punto extra "${escapeHtml(rawCustom)}"</strong></div>
                <small>Se sumará a la prescripción del paciente aunque no esté en el mapa estándar.</small>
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
            if (!state.puntosSeleccionados.includes(code)) {
              state.puntosSeleccionados.push(code);
            }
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
            if (!state.puntosPersonalizados.some((c) => c.code.toLowerCase() === raw.toLowerCase())) {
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
        const summary = buildSessionExportObject();
        onSendToSession(summary);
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
      const allPts = [
        ...state.puntosSeleccionados,
        ...state.puntosPersonalizados.map((c) => c.code)
      ];
      const parts = [];
      if (proto) parts.push(`Protocolo: ${proto.nombre}`);
      if (allPts.length > 0) parts.push(`Puntos: ${allPts.join(', ')}`);
      if (state.tecnicas.length > 0) parts.push(`Técnicas: ${state.tecnicas.join(' · ')}`);
      if (state.notasPlan.trim()) parts.push(`Obs: ${state.notasPlan.trim()}`);
      return {
        hasContent: allPts.length > 0 || Boolean(proto) || Boolean(state.notasPlan.trim()),
        protocoloNombre: proto ? proto.nombre : '',
        puntos: allPts,
        tecnicas: [...state.tecnicas],
        tratamientoTexto: parts.join(' | ')
      };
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
      els.protocolInfoCard.innerHTML = `
        <div class="proto-banner-head">
          <div>
            <span class="proto-cat-tag">${escapeHtml(proto.categoria)}</span>
            <h4>${escapeHtml(proto.nombre)}</h4>
          </div>
          <span class="proto-pts-pill">${proto.puntos.length} puntos base</span>
        </div>
        <div class="proto-banner-goal"><strong>Objetivo terapéutico:</strong> ${escapeHtml(proto.objetivo)}</div>
        <div class="proto-banner-exp">${escapeHtml(proto.explicacion)}</div>
      `;
    }

    function renderBodyMarkers() {
      if (!els.markersLayer) return;
      const selectedSet = new Set(state.puntosSeleccionados);
      const visiblePoints = Object.values(POINTS_DB).filter((pt) => {
        if (selectedSet.has(pt.code)) return true;
        if (mapFilter === 'selected') return false;
        if (mapFilter === 'selected_or_master') return Boolean(pt.master);
        if (mapFilter === 'all') return true;
        return pt.element === mapFilter;
      });

      els.markersLayer.innerHTML = visiblePoints
        .map((pt, idx) => {
          const isSelected = selectedSet.has(pt.code);
          const isFocused = focusedCode === pt.code;
          const elMeta = ELEMENTS_META[pt.element] || ELEMENTS_META.extra;
          // Alternar posición de la etiqueta según cuadrante para máxima legibilidad
          const labelDir = pt.x < 24 || (pt.x >= 50 && pt.x < 74) ? 'dir-left' : 'dir-right';
          return `
            <button
              type="button"
              class="acupoint-marker ${isSelected ? 'selected' : 'unselected'} ${isFocused ? 'focused' : ''} ${labelDir}"
              data-pt-marker="${escapeHtml(pt.code)}"
              style="left:${pt.x}%; top:${pt.y}%; --pt-color:${elMeta.color}; --pt-bg:${elMeta.bg}; z-index:${isFocused ? 40 : isSelected ? 25 + (idx % 5) : 5};"
              title="${escapeHtml(pt.code)} (${escapeHtml(pt.name)}) — ${escapeHtml(pt.role)}: ${escapeHtml(pt.accion)}"
            >
              <span class="acupoint-dot"></span>
              <span class="acupoint-tag">${escapeHtml(pt.code)}</span>
            </button>
          `;
        })
        .join('');
    }

    function renderSelectedPointsCards() {
      if (!els.selectedPointsList || !els.selectedCountBadge) return;
      const total = state.puntosSeleccionados.length + state.puntosPersonalizados.length;
      els.selectedCountBadge.textContent = `${total} ${total === 1 ? 'punto activo' : 'puntos activos'}`;

      if (total === 0) {
        els.selectedPointsList.innerHTML = `
          <div class="treat-empty-points">
            <strong>Aún no hay puntos en la prescripción.</strong>
            <span>Elija una <strong>patología</strong> arriba, cargue los puntos del <strong>síndrome MTC</strong> detectado, haga clic sobre la <strong>figura humana</strong> o seleccione cualquier celda en la <strong>Tabla de Puntos Comando</strong>.</span>
          </div>`;
        return;
      }

      const cardsHtml = state.puntosSeleccionados
        .map((code, i) => {
          const pt = POINTS_DB[code];
          if (!pt) return '';
          const elMeta = ELEMENTS_META[pt.element] || ELEMENTS_META.extra;
          const isFocused = focusedCode === code;
          return `
            <div class="treat-pt-card ${isFocused ? 'focused' : ''}" data-card-pt="${escapeHtml(code)}" style="border-left-color:${elMeta.color};">
              <div class="treat-pt-card-head">
                <div class="treat-pt-title-wrap">
                  <span class="treat-pt-num">${i + 1}</span>
                  <span class="treat-pt-code" style="background:${elMeta.bg}; color:${elMeta.color}; border-color:${elMeta.border};">${escapeHtml(pt.code)}</span>
                  <strong class="treat-pt-name">${escapeHtml(pt.name)}</strong>
                  <span class="treat-pt-role">${escapeHtml(pt.role)}</span>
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
                <span class="treat-pt-code" style="background:#ede9fe; color:#6d28d9; border-color:#c4b5fd;">Extra</span>
                <strong class="treat-pt-name">${escapeHtml(c.code)}</strong>
              </div>
              <button type="button" class="treat-pt-remove no-print" data-remove-custom="${idx}" title="Quitar punto">✕</button>
            </div>
            <div class="treat-pt-action">Punto complementario agregado manualmente por el terapeuta.</div>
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
          renderBodyMarkers();
          els.selectedPointsList.querySelectorAll('[data-card-pt]').forEach((c) => c.classList.toggle('focused', c === card));
        });
      });
    }

    function syncCommandButtonsUI() {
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
      const total = state.puntosSeleccionados.length + state.puntosPersonalizados.length;
      if (!proto && total === 0 && !state.notasPlan.trim()) {
        els.printSummaryBox.innerHTML = '<p style="color:#64748b; font-size:0.85rem; margin:0;">Sin protocolo acupuntural registrado aún.</p>';
        return;
      }

      const ptsDetails = state.puntosSeleccionados
        .map((c) => {
          const p = POINTS_DB[c];
          return p ? `<li><strong>${escapeHtml(p.code)} (${escapeHtml(p.name)})</strong> — ${escapeHtml(p.accion)}</li>` : '';
        })
        .join('');
      const customDetails = state.puntosPersonalizados
        .map((c) => `<li><strong>${escapeHtml(c.code)}</strong> (Punto complementario)</li>`)
        .join('');

      els.printSummaryBox.innerHTML = `
        ${proto ? `<div style="margin-bottom:0.4rem;"><strong>Protocolo Clínico:</strong> ${escapeHtml(proto.nombre)} — ${escapeHtml(proto.objetivo)}</div>` : ''}
        ${state.tecnicas.length ? `<div style="margin-bottom:0.4rem;"><strong>Técnicas Terapéuticas:</strong> ${escapeHtml(state.tecnicas.join(' · '))}</div>` : ''}
        ${total > 0 ? `<div style="margin-bottom:0.35rem;"><strong>Fórmula de Puntos Seleccionados (${total}):</strong></div><ul style="margin:0 0 0.5rem 1.2rem; padding:0; font-size:0.83rem; line-height:1.45;">${ptsDetails}${customDetails}</ul>` : ''}
        ${state.notasPlan.trim() ? `<div><strong>Indicaciones / Notas del Tratamiento:</strong> ${escapeHtml(state.notasPlan.trim())}</div>` : ''}
      `;
    }

    function renderAll() {
      renderProtocolBanner();
      renderBodyMarkers();
      renderSelectedPointsCards();
      syncCommandButtonsUI();
      syncTechniquesUI();
      if (els.notesTextarea && els.notesTextarea.value !== state.notasPlan) {
        els.notesTextarea.value = state.notasPlan;
      }
      renderPrintSummary();
    }

    function updateSyndromeSuggestions(analysis) {
      if (!els.syndromeSyncBox) return;
      if (!analysis || !Array.isArray(analysis.topSyndromes) || analysis.topSyndromes.length === 0) {
        els.syndromeSyncBox.innerHTML = `
          <span class="syn-sync-empty">
            💡 Cuando marque síntomas o pulso/lengua en las pestañas 2 y 3, aquí aparecerán botones directos para cargar los puntos del síndrome del paciente en la figura.
          </span>`;
        return;
      }

      let html = '<span class="syn-sync-label">Síndromes detectados en este paciente:</span><div class="syn-sync-btns">';
      analysis.topSyndromes.slice(0, 3).forEach((syn) => {
        const codes = extractPointsFromString(syn.puntos);
        if (codes.length === 0) return;
        html += `
          <button type="button" class="syn-load-pts-btn" data-syn-pts="${escapeHtml(codes.join(','))}" title="Puntos clásicos: ${escapeHtml(codes.join(', '))}">
            <strong>+ ${escapeHtml(syn.nombre)}</strong>
            <small>(${codes.join(', ')})</small>
          </button>`;
      });
      html += '</div>';
      els.syndromeSyncBox.innerHTML = html;

      els.syndromeSyncBox.querySelectorAll('[data-syn-pts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const codes = btn.dataset.synPts.split(',').filter(Boolean);
          codes.forEach((c) => {
            if (!state.puntosSeleccionados.includes(c)) state.puntosSeleccionados.push(c);
          });
          if (codes[0]) focusedCode = codes[0];
          renderAll();
          onChange(getData(), 'syndrome_loaded');
        });
      });
    }

    function getData() {
      return {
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
        protocoloId: d.protocoloId || '',
        puntosSeleccionados: Array.isArray(d.puntosSeleccionados) ? d.puntosSeleccionados.filter((c) => POINTS_DB[c]) : [],
        puntosPersonalizados: Array.isArray(d.puntosPersonalizados) ? d.puntosPersonalizados : [],
        tecnicas: Array.isArray(d.tecnicas) ? d.tecnicas : ['Acupuntura corporal'],
        notasPlan: d.notasPlan || ''
      };
      focusedCode = state.puntosSeleccionados[0] || null;
      renderAll();
    }

    init();

    return {
      getData,
      setData,
      updateSyndromeSuggestions,
      buildSessionExportObject
    };
  }

  return {
    POINTS_DB,
    COMMAND_TABLE,
    PATHOLOGY_PROTOCOLS,
    normalizePointCode,
    extractPointsFromString,
    createController
  };
})();
