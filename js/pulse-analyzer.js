/**
 * Analizador Gráfico y Clínico del Pulso en Medicina Tradicional China
 * Fundamentado en los 9 Módulos de Pulsología Clásica y Pulsología de las Seis Conformaciones (Liu Jing):
 * 1. Tres parámetros fundamentales -> Las 8 Combinaciones del Ba Gang (Liubian ↑/↓).
 * 2. Los 28 Pulsos Clásicos contextualizados por velocidad, fuerza y posición.
 * 3. Orientación hacia las Seis Conformaciones (Taiyang, Yangming, Shaoyang, Taiyin, Shaoyin, Jueyin).
 * 4. Veredicto del Pulso ante Discordancias Pulso–Lengua / Pulso–Síntomas (Falso Calor / Fuga de Yang).
 */
window.PulseAnalyzerModule = (function () {
  const CATEGORIES = {
    calor: { label: 'Calor / Yangming', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
    frio: { label: 'Frío', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', text: '#075985' },
    xue_yin_xu: { label: 'Def. Sangre / Yin (Jueyin–Shaoyin)', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', text: '#5b21b6' },
    qi_yang_xu: { label: 'Def. Qi / Yang (Taiyin–Shaoyin)', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', text: '#115e59' },
    qi_yu: { label: 'Shaoyang / Estancamiento Qi', color: '#d97706', bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
    flema_humedad: { label: 'Humedad / Flema (Taiyin)', color: '#ca8a04', bg: '#fefce8', border: '#fef08a', text: '#854d0e' },
    xue_yu: { label: 'Estasis de Sangre (Jueyin)', color: '#be185d', bg: '#fdf2f8', border: '#fbcfe8', text: '#9d174d' },
    fuga_yang: { label: 'Fuga de Yang / Viento Interno', color: '#9333ea', bg: '#faf5ff', border: '#e9d5ff', text: '#6b21a8' },
    exterior: { label: 'Superficie / Taiyang', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af' },
    exceso: { label: 'Exceso / Plenitud (Shi)', color: '#ea580c', bg: '#fff7ed', border: '#fed7aa', text: '#9a3412' },
    normal: { label: 'Qi del Estómago / Ping Mai', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', text: '#166534' }
  };

  const PARAMETER_MEANINGS = {
    velocidad: {
      'Normal (Moderado)': {
        titulo: 'Velocidad Moderada / Normal (Huan Mai · 60–80 lpm)',
        cat: 'normal',
        significado: '4–5 pulsaciones por respiración. Indicador directo de presencia de Qi del Estómago (sustento postnatal íntegro y pronóstico favorable).',
        weights: {}
      },
      'Lento (Chi)': {
        titulo: 'Pulso Lento (Chi Mai · <60 lpm)',
        cat: 'frio',
        significado: 'Indica Frío que condensa la sangre e impide difundir el Yang: Lento con fuerza = Frío de Exceso; Lento sin fuerza = Deficiencia de Yang.',
        weights: { frio: 4, qi_yang_xu: 2 }
      },
      'Rápido (Shuo)': {
        titulo: 'Pulso Rápido (Shu Mai · 90–120 lpm)',
        cat: 'calor',
        significado: 'Indica Calor: Rápido con fuerza = Calor de Exceso (Yangming/Shaoyang); Rápido sin fuerza = Calor por Deficiencia de Yin (Shaoyin/Jueyin).',
        weights: { calor: 4.2 }
      },
      'Acelerado (Ji)': {
        titulo: 'Pulso Muy Rápido / Acelerado (Ji Mai · >120 lpm)',
        cat: 'calor',
        significado: 'Con fuerza: exuberancia extrema de Yang (Yangming visceral / alteración del Shen). Débil: agotamiento del Jing y Yuanqi con taquicardia compensatoria (Shaoyin).',
        weights: { calor: 4.8, xue_yin_xu: 2.5 }
      }
    },
    profundidad: {
      Normal: {
        titulo: 'Profundidad Escalonada Fisiológica',
        cat: 'normal',
        significado: 'Cun superficial, Guan medio y Chi profundo, conservando raíz al presionar.',
        weights: {}
      },
      'Superficial / Flotante (Fu)': {
        titulo: 'Pulso Superficial / Flotante (Fu Mai)',
        cat: 'exterior',
        significado: 'Orientado hacia las conformaciones Yang / Taiyang (capa exterior). Flotante y suave = Taiyang Zhongfeng (Gui Zhi Tang); Flotante y tenso = Taiyang Shanghan (Ma Huang Tang). Si desaparece en profundidad indica falta de raíz.',
        weights: { exterior: 4.2 }
      },
      'Profundo / Hundido (Chen)': {
        titulo: 'Pulso Profundo / Hundido (Chen Mai)',
        cat: 'qi_yang_xu',
        significado: 'Internalización del proceso hacia las conformaciones Yin (Taiyin, Shaoyin, Jueyin). Profundo con fuerza = Exceso interno; Profundo sin fuerza = Deficiencia de Qi/Yang.',
        weights: { qi_yang_xu: 2.8 }
      },
      'Escondido (Fu profundo)': {
        titulo: 'Pulso Escondido pegado al hueso (Fu Mai / Fuxie)',
        cat: 'frio',
        significado: 'Asociado a Patógeno Latente (Fuxie) alojado en membranas profundas (común en cuadros autoinmunes o infecciosos crónicos con brotes hacia Shaoyang).',
        weights: { qi_yang_xu: 3, qi_yu: 2.5 }
      }
    },
    fuerza: {
      Moderada: {
        titulo: 'Potencia Armónica (Zhengqi conservado)',
        cat: 'normal',
        significado: 'Impulso equilibrado y plástico: presencia de Qi del Estómago y Shen estable.',
        weights: {}
      },
      'Fuerte / Exceso (Shi)': {
        titulo: 'Pulso Potente / Excesivo (Shi Mai)',
        cat: 'exceso',
        significado: 'Lucha activa entre un Xieqi (patógeno) fuerte y un Zhengqi aún vigoroso en las tres profundidades.',
        weights: { exceso: 4.2 }
      },
      'Débil / Deficiente (Xu)': {
        titulo: 'Pulso Sin Fuerza / Deficiente (Xu Mai)',
        cat: 'qi_yang_xu',
        significado: 'Zhengqi disminuido (especialmente déficit de Yang cardíaco y Qi que impulsan la sangre). Cede o se ahueca al presionar.',
        weights: { qi_yang_xu: 4.2, xue_yin_xu: 2 }
      }
    },
    ritmo: {
      Regular: {
        titulo: 'Ritmo Constante (Shen estable)',
        cat: 'normal',
        significado: 'Estabilidad temporal del Yang cardíaco.',
        weights: {}
      },
      'Anudado (Jie)': {
        titulo: 'Pulso Anudado (Jie Mai · lento con pausas irregulares)',
        cat: 'xue_yu',
        significado: 'Estancamiento de Qi por exuberancia de Yin (Flema-Humedad de Taiyin + Estasis de Xue en Jueyin + Def. de Yang cardíaco en Shaoyin).',
        weights: { flema_humedad: 3, xue_yu: 3.5, qi_yang_xu: 2.5 }
      },
      'Apresurado (Cu)': {
        titulo: 'Pulso Precipitado (Cu Mai · rápido con variaciones)',
        cat: 'calor',
        significado: 'Con fuerza: Calor excesivo o Flema-Calor agitando la sangre. Débil: agotamiento del Yuanqi y Yang cardíaco.',
        weights: { calor: 3.8, exceso: 2 }
      },
      'Intermitente (Dai)': {
        titulo: 'Pulso Intermitente (Dai Mai · pausas regulares fijas)',
        cat: 'qi_yang_xu',
        significado: 'Deficiencia avanzada del Qi de los Zang (Shaoyin / incapacidad del Yang cardíaco de sostener el bombeo continuo), dolor severo o trauma.',
        weights: { qi_yang_xu: 4.6, xue_yu: 2 }
      }
    }
  };

  function getPathologicPulseMeaning(name, lp) {
    const isRapid = lp.pulsoVelocidad === 'Rápido (Shuo)' || lp.pulsoVelocidad === 'Acelerado (Ji)';
    const isWeak =
      lp.pulsoFuerza === 'Débil / Deficiente (Xu)' ||
      (lp.pulsoPatologico || []).some((x) => ['Vacío', 'Débil', 'Diminuto', 'Blando'].includes(x));
    const isDeep = lp.pulsoProfundidad === 'Profundo / Hundido (Chen)';

    switch (name) {
      case 'Vacío':
        return {
          titulo: 'Pulso Vacío / Deficiente (Xu Mai · 虛脈)',
          cat: 'qi_yang_xu',
          significado: 'Blando, amplio y sin fuerza en las tres profundidades (cede o se ahueca al presionar). Indica Deficiencia de Qi y Sangre, especialmente deficiencia de Yang/Qi cardíaco para impulsar los vasos.',
          weights: { qi_yang_xu: 4.5, xue_yin_xu: 3 },
          conf: ['Taiyin', 'Shaoyin']
        };
      case 'Lleno':
        return {
          titulo: 'Pulso Lleno / Pleno (Shi Mai · 實脈)',
          cat: 'exceso',
          significado: 'Potente, largo y firme en los tres niveles de profundidad. Indica Síndrome de Exceso / Plenitud (patógeno fuerte frente a un Zhengqi aún vigoroso).',
          weights: { exceso: 4.6, calor: 2, qi_yu: 2 },
          conf: ['Yangming']
        };
      case 'Diminuto':
        return {
          titulo: 'Pulso Diminuto / Nimio (Wei Mai · 微脈)',
          cat: 'qi_yang_xu',
          significado: 'Extremadamente fino y blando, al límite de la percepción (aparece y desaparece al presionar). Indica agotamiento severo de Yang, Qi, Yin y Sangre (Shaoyin avanzado).',
          weights: { qi_yang_xu: 5, xue_yin_xu: 4 },
          conf: ['Shaoyin']
        };
      case 'Blando':
        return {
          titulo: 'Pulso Blando / Empapado (Ru Mai · 濡脈)',
          cat: 'flema_humedad',
          significado: 'Superficial, fino y sin fuerza (como algodón flotando en agua; desaparece al profundizar). Indica Deficiencia de Qi/Yin/Sangre combinada con Humedad, o falta de anclaje del Yang.',
          weights: { flema_humedad: 3.6, qi_yang_xu: 3.4, xue_yin_xu: 2.8 },
          conf: ['Taiyin', 'Shaoyin']
        };
      case 'Moderado':
        return {
          titulo: 'Pulso Moderado / Suave (Huan Mai · 緩脈)',
          cat: isWeak ? 'flema_humedad' : 'normal',
          significado: '4 latidos/resp., suave y plástico: si es armónico indica presencia de Qi del Estómago; en contexto patológico orienta a Humedad (Bazo/Taiyin) o Taiyang Zhongfeng (ataque de viento con sudor).',
          weights: isWeak ? { flema_humedad: 2.8, qi_yang_xu: 2 } : { flema_humedad: 1.8 },
          conf: ['Taiyin', 'Taiyang']
        };
      case 'Grande':
        return {
          titulo: 'Pulso Grande / Amplio (Da Mai · 大脈)',
          cat: isWeak ? 'fuga_yang' : 'calor',
          significado: isWeak
            ? 'Amplio en superficie pero sin fuerza al centro: agotamiento del Zhengqi / Shulao o Viento interno por vacío de Xue/Yin.'
            : 'Ancho, dilatado y potente: Calor de Exceso (Yangming).',
          weights: isWeak ? { qi_yang_xu: 3.5, fuga_yang: 3 } : { calor: 4.2, exceso: 3 },
          conf: isWeak ? ['Taiyin', 'Jueyin'] : ['Yangming']
        };
      case 'Piel de Tambor':
        return {
          titulo: 'Pulso Piel de Tambor (Ge Mai · 革脈)',
          cat: 'xue_yin_xu',
          significado: 'Rígido y tenso en los bordes superficiales pero hueco y vacío en el centro (como cuero de tambor). Indica pérdida severa de Sangre (hemorragias, metrorragia) o agotamiento grave de Esencia (Jing).',
          weights: { xue_yin_xu: 4.8, fuga_yang: 3.2 },
          conf: ['Jueyin', 'Shaoyin']
        };
      case 'Escondido':
        return {
          titulo: 'Pulso Escondido / Oculto (Fu Mai · 伏脈)',
          cat: 'frio',
          significado: 'Oculto pegado al hueso (requiere presionar profundo para percibirlo). Indica Patógeno Latente (Fuxie en membranas profundas), dolor extremo o bloqueo severo del Qi/Yang.',
          weights: { frio: 3.2, qi_yu: 3, qi_yang_xu: 2.5 },
          conf: ['Shaoyin']
        };
      case 'De Cuerda':
        return {
          titulo: 'Pulso de Cuerda (Xian Mai)',
          cat: 'qi_yu',
          significado: 'Fino y tenso como cuerda de violín. Huella de simpaticotonía / estrés crónico, estancamiento de Qi del Shaoyang (Hígado/VB) y dolor. Si aparece en ambos Guan indica Madera sobredominando Tierra (colon irritable / gastritis).',
          weights: { qi_yu: 4.6 },
          conf: ['Shaoyang']
        };
      case 'Resbaladizo':
        return {
          titulo: 'Pulso Resbaladizo (Hua Mai)',
          cat: isRapid ? 'calor' : 'flema_humedad',
          significado: isRapid
            ? 'Como perlas rodando + Velocidad Rápida: indica Calor–Humedad o Calor–Flema (componente Yangming / Shaoyang).'
            : 'Como perlas rodando con velocidad normal: indica Humedad o Flema fría por insuficiencia del Taiyin (Bazo-Estómago). Fisiológico en embarazo.',
          weights: isRapid ? { flema_humedad: 3.8, calor: 3.2 } : { flema_humedad: 4.6 },
          conf: isRapid ? ['Yangming', 'Taiyin'] : ['Taiyin']
        };
      case 'Rugoso/Áspero':
        return {
          titulo: 'Pulso Rugoso / Áspero (Se Mai)',
          cat: isWeak ? 'xue_yin_xu' : 'xue_yu',
          significado: isWeak
            ? 'Raspado irregular y débil: indica Deficiencia severa de Sangre (Xue), Esencia (Jing) y consumo de líquidos.'
            : 'Como cuchillo raspando bambú con fuerza: el indicador más específico de Estancamiento de Sangre (Estasis en Jueyin / Corazón).',
          weights: isWeak ? { xue_yin_xu: 4.2, xue_yu: 2.5 } : { xue_yu: 4.8 },
          conf: ['Jueyin']
        };
      case 'Tenso':
        return {
          titulo: 'Pulso Tenso / Apretado (Jin Mai)',
          cat: 'frio',
          significado: 'Más ancho y rígido que el de cuerda. Indica Frío patógeno y dolor fijo: superficial en Cun = Taiyang Shanghan (rigidez cervical/occipital); profundo = Frío interno en Shaoyin (Riñón/Corazón) o Jueyin (Hígado).',
          weights: { frio: 4.6, qi_yu: 2 },
          conf: isDeep ? ['Shaoyin', 'Jueyin'] : ['Taiyang']
        };
      case 'Filiforme':
        return {
          titulo: 'Pulso Filiforme / Delgado (Xi Mai)',
          cat: isDeep && isWeak ? 'qi_yang_xu' : 'xue_yin_xu',
          significado: isRapid
            ? 'Hilo fino + Rápido: indica Deficiencia de Yin con Calor por Deficiencia (Shaoyin / Jueyin).'
            : isDeep && isWeak
            ? 'Fino, profundo y débil: indica Deficiencia de Yang (y sustrato sanguíneo insuficiente).'
            : 'Como hilo fino con velocidad normal: expresión directa de Deficiencia de Sangre (Xue) que no alcanza a llenar el vaso (Jueyin / Shaoyin).',
          weights: isRapid ? { xue_yin_xu: 4.8, calor: 2 } : isDeep && isWeak ? { qi_yang_xu: 4, xue_yin_xu: 3 } : { xue_yin_xu: 4.8 },
          conf: ['Jueyin', 'Shaoyin']
        };
      case 'Débil':
        return {
          titulo: 'Pulso Débil (Ruo Mai)',
          cat: 'qi_yang_xu',
          significado: 'Profundo, blando, fino y sin potencia (desaparece al presionar más). Indica Deficiencia profunda de Yang, Qi o Sangre en las conformaciones Yin (Shaoyin / Taiyin / Jueyin).',
          weights: { qi_yang_xu: 4.5, xue_yin_xu: 2.8 },
          conf: ['Shaoyin', 'Taiyin']
        };
      case 'Rebosante':
        return {
          titulo: 'Pulso Desbordante / En Oleadas (Hong Mai)',
          cat: 'calor',
          significado: 'Amplio y potente en superficie (llega con fuerza y se retira suave). Pulso cardinal del Yangming de canal ("Cuatro Grandes": calor intenso, sudoración, sed y pulso grande).',
          weights: { calor: 4.8, exceso: 3.5 },
          conf: ['Yangming']
        };
      case 'Hueco':
        return {
          titulo: 'Pulso Hueco / Cebolleta (Kou Mai)',
          cat: 'fuga_yang',
          significado: 'Abombado en superficie pero vacío en el centro al presionar. En Guan Izq.: Viento Interno por Deficiencia de Sangre/Yin del Jueyin (sofoco seco, vértigo, tinnitus). En Guan Der.: agotamiento del postnatal (Shulao / Taiyin).',
          weights: { fuga_yang: 4.6, xue_yin_xu: 3.8 },
          conf: ['Jueyin', 'Taiyin']
        };
      case 'Disperso':
        return {
          titulo: 'Pulso Disperso sin Raíz (San Mai)',
          cat: 'fuga_yang',
          significado: 'Superficial y suave que desaparece por completo al profundizar 1 mm (sin raíz). Indica agotamiento del Yin/Jing y Shaoyin que no pivotea -> Fuga ascendente del Yang (sofocos con sudor, pies fríos).',
          weights: { fuga_yang: 4.8, qi_yang_xu: 3.5 },
          conf: ['Shaoyin']
        };
      case 'Largo':
        return {
          titulo: 'Pulso Largo (Chang Mai)',
          cat: 'exterior',
          significado: 'Se extiende recto de Cun a Chi: compromiso de toda la capa exterior (Taiyang) o exceso de Yang/Calor (si es suave en Chi de ancianos es signo de longevidad y buen Qi renal).',
          weights: { exterior: 3, exceso: 2.2 },
          conf: ['Taiyang']
        };
      case 'Corto':
        return {
          titulo: 'Pulso Corto (Duan Mai)',
          cat: isWeak ? 'qi_yang_xu' : 'xue_yu',
          significado: isWeak
            ? 'No alcanza Cun ni Chi y es débil: Deficiencia de Qi y Sangre.'
            : 'Concentrado en Guan con fuerza: Glomus/bloqueo en Jiao Medio (Guan der. Yangming visceral) o Estasis de Sangre en Jueyin (Guan izq.: miomas, quistes, dismenorrea).',
          weights: isWeak ? { qi_yang_xu: 3.6 } : { xue_yu: 3.8, qi_yu: 3 },
          conf: ['Jueyin', 'Yangming']
        };
      case 'Rodante':
        return {
          titulo: 'Pulso Rodante (hacia eminencia tenar)',
          cat: 'fuga_yang',
          significado: 'El pulso escapa hacia el tendón tenar: Fuga de Yang hacia arriba. En Cun Izq.: Yang cardíaco a contracorriente (palpitaciones, ansiedad, insomnio). En Cun Der.: Qi pulmonar a contracorriente (disnea, tos).',
          weights: { fuga_yang: 4.5 },
          conf: ['Taiyang', 'Shaoyin']
        };
      case 'Agitado':
        return {
          titulo: 'Pulso Agitado / Interposicional (Dong Mai)',
          cat: 'qi_yu',
          significado: 'Como un frijol entre posiciones: Bloqueo entre Calentadores (Jiao). Entre Cun–Guan: bloqueo torácico/cardiorrespiratorio; entre Guan–Chi: bloqueo digestivo/intestinal.',
          weights: { qi_yu: 3.8, flema_humedad: 2.2 },
          conf: ['Shaoyang', 'Taiyin']
        };
      case 'Confinado':
        return {
          titulo: 'Pulso Confinado / Fijo al hueso (Lao Mai)',
          cat: 'xue_yu',
          significado: 'Muy profundo, duro, largo y tenso. Indica Frío interno severo condensando Estasis de Sangre y masas fijas (Jueyin: miomas, placas vasculares, rigidez arterial).',
          weights: { frio: 4, xue_yu: 4.5 },
          conf: ['Jueyin']
        };
      default:
        return null;
    }
  }

  /**
   * Las 8 Combinaciones del Ba Gang aplicadas al pulso (Módulo IV, sección 9.1: Liubian ↑/↓)
   */
  function computeEightPulseCombinations(lp) {
    const prof = lp.pulsoProfundidad || '';
    const vel = lp.pulsoVelocidad || '';
    const fza = lp.pulsoFuerza || '';

    const pYang = prof === 'Superficial / Flotante (Fu)';
    const pYin = prof === 'Profundo / Hundido (Chen)' || prof === 'Escondido (Fu profundo)';
    const vYang = vel === 'Rápido (Shuo)' || vel === 'Acelerado (Ji)';
    const vYin = vel === 'Lento (Chi)';
    const fYang = fza === 'Fuerte / Exceso (Shi)';
    const fYin = fza === 'Débil / Deficiente (Xu)';

    if ((pYang || pYin) && (vYang || vYin) && (fYang || fYin)) {
      if (pYang && vYang && fYang) {
        return { code: '↑ ↑ ↑ (Tres Yang)', title: 'Calor de Exceso en el Exterior', detail: 'Máxima expresión Yang: patógeno caliente intenso con Zhengqi potente.' };
      }
      if (pYin && vYang && fYang) {
        return { code: '↓ ↑ ↑', title: 'Calor de Exceso en el Interior', detail: 'Calor pleno internalizado (Yangming visceral, estreñimiento por calor o calor en la sangre).' };
      }
      if (pYang && vYang && fYin) {
        return { code: '↑ ↑ ↓', title: 'Calor Deficiente en el Exterior', detail: 'Dos Yang con un Yin (sin fuerza): calor superficial sobre debilidad defensiva o Yin insuficiente.' };
      }
      if (pYin && vYang && fYin) {
        return { code: '↓ ↑ ↓', title: 'Calor Deficiente en el Interior (Vacío de Yin)', detail: 'Deficiencia de Yin con calor latente (Shaoyin / Jueyin: sudor nocturno, calor vespertino, despertar 3–5 AM).' };
      }
      if (pYang && vYin && fYang) {
        return { code: '↑ ↓ ↑', title: 'Frío de Exceso en el Exterior', detail: 'Frío patógeno bloqueando la capa superficial (patrón Taiyang Shanghan / rigidez y ausencia de sudor).' };
      }
      if (pYin && vYin && fYang) {
        return { code: '↓ ↓ ↑', title: 'Frío de Exceso en el Interior', detail: 'Frío excesivo internalizado que congela y estanca la sangre (patrón Lao Mai / Jueyin).' };
      }
      if (pYang && vYin && fYin) {
        return { code: '↑ ↓ ↓', title: 'Frío Deficiente en el Exterior', detail: 'Deficiencia de Yang externa / apertura excesiva del Taiyang con Weiqi débil.' };
      }
      if (pYin && vYin && fYin) {
        return { code: '↓ ↓ ↓ (Tres Yin)', title: 'Frío Deficiente en el Interior', detail: 'Máxima expresión Yin: deficiencia profunda de Yang propia de Shaoyin y Taiyin avanzados.' };
      }
    }
    return null;
  }

  const SYNDROME_AXES = [
    { key: 'xue_yin_xu', label: 'Deficiencia de Sangre (Xue) / Yin', color: '#7c3aed' },
    { key: 'qi_yang_xu', label: 'Deficiencia de Qi / Yang Interno', color: '#0d9488' },
    { key: 'qi_yu', label: 'Estancamiento de Qi / Hígado–VB (Shaoyang)', color: '#d97706' },
    { key: 'flema_humedad', label: 'Humedad / Flema (Taiyin)', color: '#ca8a04' },
    { key: 'calor', label: 'Síndrome de Calor / Fuego (Yangming)', color: '#dc2626' },
    { key: 'frio', label: 'Síndrome de Frío (Taiyang / Shaoyin)', color: '#0284c7' },
    { key: 'xue_yu', label: 'Estasis de Sangre (Jueyin)', color: '#be185d' },
    { key: 'fuga_yang', label: 'Yang No Anclado / Viento Interno', color: '#9333ea' },
    { key: 'exceso', label: 'Exceso / Plenitud (Shi)', color: '#ea580c' },
    { key: 'exterior', label: 'Compromiso Exterior (Taiyang)', color: '#2563eb' }
  ];

  function analyzePulse(lp = {}, fullRecord = null) {
    const items = [];
    const conformations = new Set();
    const totals = {
      xue_yin_xu: 0,
      qi_yang_xu: 0,
      qi_yu: 0,
      flema_humedad: 0,
      calor: 0,
      frio: 0,
      xue_yu: 0,
      fuga_yang: 0,
      exterior: 0,
      exceso: 0
    };

    const addItem = (entry) => {
      if (!entry) return;
      items.push({
        ...entry,
        catMeta: CATEGORIES[entry.cat] || CATEGORIES.normal
      });
      if (entry.weights) {
        for (const [k, v] of Object.entries(entry.weights)) {
          if (totals[k] !== undefined) totals[k] += v;
        }
      }
      if (Array.isArray(entry.conf)) {
        entry.conf.forEach((c) => conformations.add(c));
      }
    };

    if (lp.pulsoVelocidad && PARAMETER_MEANINGS.velocidad[lp.pulsoVelocidad]) {
      addItem(PARAMETER_MEANINGS.velocidad[lp.pulsoVelocidad]);
    }
    if (lp.pulsoProfundidad && PARAMETER_MEANINGS.profundidad[lp.pulsoProfundidad]) {
      addItem(PARAMETER_MEANINGS.profundidad[lp.pulsoProfundidad]);
      if (lp.pulsoProfundidad === 'Superficial / Flotante (Fu)') conformations.add('Taiyang');
    }
    if (lp.pulsoFuerza && PARAMETER_MEANINGS.fuerza[lp.pulsoFuerza]) {
      addItem(PARAMETER_MEANINGS.fuerza[lp.pulsoFuerza]);
    }
    if (lp.pulsoRitmo && PARAMETER_MEANINGS.ritmo[lp.pulsoRitmo]) {
      addItem(PARAMETER_MEANINGS.ritmo[lp.pulsoRitmo]);
    }

    const patList = Array.isArray(lp.pulsoPatologico) ? lp.pulsoPatologico : [];
    patList.forEach((p) => {
      const m = getPathologicPulseMeaning(p, lp);
      if (m) addItem(m);
    });

    // Comparación Bimanual (Módulo V y VIII: Derecha postnatal vs Izquierda prenatal)
    if (lp.pulsoBalanceManos === 'izq_dominante') {
      addItem({
        titulo: 'Inversión Bimanual: Mano Izquierda > Mano Derecha',
        cat: 'qi_yang_xu',
        significado: 'El sustento Postnatal (derecha/Tierra) es insuficiente para nutrir y reponer el Prenatal (izquierda), consumiendo reservas profundas (Shulao).',
        weights: { qi_yang_xu: 3.5, xue_yin_xu: 2.5 },
        conf: ['Taiyin', 'Shaoyin']
      });
    } else if (lp.pulsoBalanceManos === 'seis_yin') {
      addItem({
        titulo: 'Seis Pulsos Yin (Profundos y Débiles en las 6 regiones)',
        cat: 'qi_yang_xu',
        significado: 'Compromiso global de las conformaciones Yin con deficiencia profunda de Yang y Qi.',
        weights: { qi_yang_xu: 4.8, frio: 2.5 },
        conf: ['Shaoyin', 'Taiyin', 'Jueyin']
      });
    } else if (lp.pulsoBalanceManos === 'seis_yang') {
      addItem({
        titulo: 'Seis Pulsos Yang (Fuertes y Desbordantes en las 6 regiones)',
        cat: 'calor',
        significado: 'Exuberancia plena de Calor afectando el sistema Yangming de manera generalizada.',
        weights: { calor: 4.8, exceso: 3.5 },
        conf: ['Yangming']
      });
    }

    const posFindings = analyzePositionsText(lp, totals, conformations);
    const eightCombo = computeEightPulseCombinations(lp);
    const combinedFormula = detectCombinedPulseSyndrome(lp, patList, posFindings);
    const discordance = detectPulseDiscordance(lp, patList, fullRecord);

    const maxScore = Math.max(5.5, ...Object.values(totals));
    const bars = SYNDROME_AXES.map((axis) => {
      const val = totals[axis.key] || 0;
      const pct = val > 0 ? Math.min(98, Math.round((val / maxScore) * 100)) : 0;
      return { ...axis, score: Number(val.toFixed(1)), pct };
    })
      .filter((b) => b.score > 0)
      .sort((a, b) => b.score - a.score);

    return {
      hasAnySelection: items.length > 0 || posFindings.length > 0,
      items,
      posFindings,
      eightCombo,
      combinedFormula,
      discordance,
      conformations: Array.from(conformations),
      bars,
      svgMarkup: buildPulseWaveformSvg(lp, patList)
    };
  }

  function analyzePositionsText(lp, totals, conformations) {
    const rows = [
      { key: 'derCun', val: lp.pulsoDerCun, pos: 'Cun Derecho (Pulmón / IG · Estructura)', conf: 'Taiyang / Taiyin' },
      { key: 'izqCun', val: lp.pulsoIzqCun, pos: 'Cun Izquierdo (Corazón / ID · Función y Shen)', conf: 'Taiyang / Shaoyin' },
      { key: 'derGuan', val: lp.pulsoDerGuan, pos: 'Guan Derecho (Bazo / Estómago)', conf: 'Taiyin / Yangming' },
      { key: 'izqGuan', val: lp.pulsoIzqGuan, pos: 'Guan Izquierdo (Hígado / VB)', conf: 'Shaoyang / Jueyin' },
      { key: 'derChi', val: lp.pulsoDerChi, pos: 'Chi Derecho (Riñón Yang / Sanjiao)', conf: 'Shaoyin (Mingmen)' },
      { key: 'izqChi', val: lp.pulsoIzqChi, pos: 'Chi Izquierdo (Riñón Yin / Vejiga)', conf: 'Shaoyin / Taiyang' }
    ];

    const findings = [];
    for (const r of rows) {
      const txt = (r.val || '').trim();
      if (!txt) continue;
      const low = txt.toLowerCase();
      let interp = `Hallazgo específico en ${r.conf}`;
      let cat = 'qi_yu';

      if (r.key === 'izqGuan' && /cuerda/.test(low) && /resbalad/.test(low)) {
        interp = 'Patrón cardinal Shaoyang: estancamiento de Qi en superficie + congestión del Fuego Ministerial en profundidad (simpaticotonía).';
        cat = 'qi_yu';
        totals.qi_yu += 3.5;
        totals.flema_humedad += 2;
        conformations.add('Shaoyang');
      } else if (r.key === 'izqGuan' && /hueco|abombad|vacio|vacío|kou/.test(low)) {
        interp = 'Jueyin: Viento interno del Hígado por deficiencia de Sangre/Yin en profundidad.';
        cat = 'fuga_yang';
        totals.fuga_yang += 3.5;
        totals.xue_yin_xu += 2.5;
        conformations.add('Jueyin');
      } else if (r.key === 'derCun' && /tens/.test(low)) {
        interp = 'Taiyang estructural / Taiyin pulmonar: rigidez tisular cervicodorsal establecida o frío bloqueando el descenso del Pulmón.';
        cat = 'frio';
        totals.frio += 2.8;
        conformations.add('Taiyang');
      } else if (r.key === 'izqCun' && /tens/.test(low) && /superf|flot/.test(low)) {
        interp = 'Taiyang funcional (Shanghan): frío atrapado en la capa exterior sin sudor (dolor cervical/occipital funcional).';
        cat = 'frio';
        totals.frio += 2.8;
        totals.exterior += 2.5;
        conformations.add('Taiyang');
      } else if (r.key === 'izqCun' && /profund|debil|débil|impercept/.test(low)) {
        interp = 'Shaoyin: Deficiencia de Yang cardíaco (asociado a insomnio crónico, fatiga mental y falta de descanso reparador).';
        cat = 'qi_yang_xu';
        totals.qi_yang_xu += 3.2;
        conformations.add('Shaoyin');
      } else if (/rodant/.test(low)) {
        interp = r.key === 'izqCun'
          ? 'Fuga ascendente del Yang cardíaco (palpitaciones, ansiedad, insomnio).'
          : 'Qi contracorriente de Pulmón (disnea, opresión torácica, tos).';
        cat = 'fuga_yang';
        totals.fuga_yang += 3.2;
      } else if (/deficiencia/.test(low)) {
        interp = r.key.startsWith('der')
          ? `Deficiencia energética (Xu) en sistema ${r.pos.split('(')[1]?.replace(')', '') || r.pos}`
          : `Deficiencia de Sangre / Yin (Xu) en sistema ${r.pos.split('(')[1]?.replace(')', '') || r.pos}`;
        cat = r.key.startsWith('der') ? 'qi_yang_xu' : 'xue_yin_xu';
        totals[cat] += 2.6;
      } else if (/exceso|bloqueo/.test(low)) {
        interp = `Exceso / Estancamiento (Shi) en sistema ${r.pos.split('(')[1]?.replace(')', '') || r.pos}`;
        cat = r.key === 'izqGuan' ? 'qi_yu' : 'exceso';
        totals[cat] += 2.6;
      } else if (/blando|ru\b/.test(low)) {
        interp = `Deficiencia de Qi/Yin combinada con Humedad en ${r.pos}`;
        cat = 'flema_humedad';
        totals.flema_humedad += 2.2;
        totals.qi_yang_xu += 2;
      } else if (/debil|débil|vacio|vacío|xu|impercept|diminut/.test(low)) {
        interp = r.key.startsWith('der')
          ? `Deficiencia de Qi / Yang postnatal en ${r.pos}`
          : `Deficiencia de Sangre / Yin / Yang en ${r.pos}`;
        cat = r.key.startsWith('der') ? 'qi_yang_xu' : 'xue_yin_xu';
        totals[cat] += 2.5;
      } else if (/lleno|fuerte|desbordant|rápid|rapid/.test(low)) {
        interp = `Exceso / Plenitud o Calor localizado en ${r.pos}`;
        cat = 'calor';
        totals.calor += 2.6;
        totals.exceso += 2;
      } else if (/filiforme|fino|xi/.test(low)) {
        interp = `Deficiencia de Sangre (Xue) o Yin en ${r.pos}`;
        cat = 'xue_yin_xu';
        totals.xue_yin_xu += 2.6;
      } else if (/resbaladiz|hua/.test(low)) {
        interp = /fuerte|rápid|rapid/.test(low)
          ? `Calor visceral / Calor-Humedad (Yangming) en ${r.pos}`
          : `Humedad interna (Taiyin) en ${r.pos}`;
        cat = /fuerte|rápid|rapid/.test(low) ? 'calor' : 'flema_humedad';
        totals[cat] += 2.6;
      } else if (/cuerda|xian/.test(low)) {
        interp = r.key === 'derGuan' ? 'Madera sobredominando la Tierra (bloqueo digestivo / colon irritable)' : `Estancamiento de Qi (${r.conf})`;
        cat = 'qi_yu';
        totals.qi_yu += 2.6;
      } else if (/tens|frio|frío/.test(low)) {
        interp = `Estancamiento por Frío en ${r.pos}`;
        cat = 'frio';
        totals.frio += 2.6;
      } else if (/rugos|corto|estasis/.test(low)) {
        interp = `Estancamiento sanguíneo / acumulación en ${r.pos}`;
        cat = 'xue_yu';
        totals.xue_yu += 2.6;
      }

      findings.push({ pos: r.pos, raw: txt, interp, catMeta: CATEGORIES[cat] });
    }
    return findings;
  }

  /**
   * Detecta discordancia entre Calor visible / Lengua roja vs. Pulso débil/sin raíz (Módulo II y VIII)
   */
  function detectPulseDiscordance(lp, patList, fullRecord) {
    if (!fullRecord) return null;
    const isPulseWeakOrRootless =
      lp.pulsoFuerza === 'Débil / Deficiente (Xu)' ||
      patList.includes('Vacío') ||
      patList.includes('Débil') ||
      patList.includes('Diminuto') ||
      patList.includes('Blando') ||
      patList.includes('Disperso') ||
      patList.includes('Hueco') ||
      lp.pulsoBalanceManos === 'seis_yin';

    if (!isPulseWeakOrRootless) return null;

    const s = fullRecord.sintomas || {};
    const hasHeatSigns =
      s.frioCalor === 'Calor' ||
      lp.lenguaColor === 'Roja' ||
      lp.lenguaColor === 'Roja oscura / Carmesí' ||
      lp.lenguaColor === 'Punta roja';

    if (hasHeatSigns) {
      return 'Veredicto del Pulso (Discordancia Clínica): Se registran signos aparentes de Calor (en lengua o síntomas), pero el pulso es débil / vacío en profundidad. Según la pulsología clásica, el pulso predomina: oriente hacia Falso Calor por Deficiencia o Yang no anclado (Shaoyin / Jueyin) y evite dispersar o enfriar en exceso.';
    }
    return null;
  }

  function detectCombinedPulseSyndrome(lp, patList) {
    const has = (p) => patList.includes(p);
    const vel = lp.pulsoVelocidad || '';
    const prof = lp.pulsoProfundidad || '';
    const fza = lp.pulsoFuerza || '';

    const isRapid = vel === 'Rápido (Shuo)' || vel === 'Acelerado (Ji)';
    const isSlow = vel === 'Lento (Chi)';
    const isSuperficial = prof === 'Superficial / Flotante (Fu)';
    const isDeep = prof === 'Profundo / Hundido (Chen)';
    const isWeak = fza === 'Débil / Deficiente (Xu)' || has('Débil');

    if (has('De Cuerda') && has('Resbaladizo')) {
      return {
        titulo: 'Cuerda + Resbaladizo (Patrón Shaoyang / Fuego Ministerial congestionado)',
        lectura: isRapid
          ? 'Estancamiento de Qi del Shaoyang con Calor–Humedad / Fuego Ministerial activo (referencia clásica: eje Xiao Chai Hu Tang).'
          : 'Estancamiento de Qi por estrés/simpaticotonía con congestión interna de Humedad o Fuego Ministerial en el Sanjiao.'
      };
    }
    if (has('De Cuerda') && has('Rugoso/Áspero')) {
      return {
        titulo: 'Cuerda + Rugoso (Estancamiento de Qi que progresó a Estasis de Sangre)',
        lectura: 'El bloqueo funcional del Qi (cuerda) ha comprometido la fluidez vascular generando Estasis de Sangre en Jueyin.'
      };
    }
    if (has('Hueco')) {
      return {
        titulo: 'Pulso Hueco / Cebolleta (Kou Mai)',
        lectura: 'Falta de sustrato Yin/Sangre en el centro que impide anclar el Yang: en Guan Izq. indica Viento Interno del Jueyin; en Guan Der. agotamiento postnatal (Shulao).'
      };
    }
    if (has('Disperso')) {
      return {
        titulo: 'Pulso Disperso sin Raíz (San Mai · Shaoyin no pivotea)',
        lectura: 'Agotamiento de líquidos/Jing en la raíz renal: el Yang pierde su anclaje y escapa hacia la superficie (sofocos arriba, frío abajo).'
      };
    }
    if (isSuperficial && has('Tenso')) {
      return {
        titulo: 'Superficial y Tenso (Patrón Taiyang Shanghan · Cierre excesivo)',
        lectura: 'Frío atrapado en la capa exterior con poros cerrados, ausencia de sudor y dolor/rigidez cervical u occipital (referencia: Ma Huang Tang / Ge Gen Tang).'
      };
    }
    if (isSuperficial && !has('Tenso') && (isWeak || vel === 'Normal (Moderado)')) {
      return {
        titulo: 'Superficial y Suave / Vacío en profundidad (Patrón Taiyang Zhongfeng)',
        lectura: 'Apertura excesiva de los poros con desarmonía Yingqi–Weiqi, sudoración fácil y sensibilidad al frío (referencia: Gui Zhi Tang).'
      };
    }
    if (has('Filiforme') && isRapid) {
      return {
        titulo: 'Pulso Filiforme y Rápido (Xi Shuo · Shaoyin / Jueyin)',
        lectura: 'Deficiencia de Yin con Calor por Deficiencia (calor vespertino, cinco huecos, despertar precoz).'
      };
    }
    if (isDeep && (has('Filiforme') || isWeak) && isSlow) {
      return {
        titulo: 'Profundo, Fino/Débil y Lento (Patrón Shaoyin / Taiyin)',
        lectura: 'Insuficiencia profunda del Yang primordial (Corazón–Riñón o Bazo) con Frío interno.'
      };
    }
    if (has('Rebosante') && (isRapid || fza === 'Fuerte / Exceso (Shi)')) {
      return {
        titulo: 'Pulso Desbordante y Rápido/Fuerte (Yangming de Canal · "Cuatro Grandes")',
        lectura: 'Exceso pleno de Calor Yangming expandiendo los vasos, con tendencia a calor intenso, sudoración y sed.'
      };
    }
    if (patList.length === 1) {
      const m = getPathologicPulseMeaning(patList[0], lp);
      if (m) return { titulo: m.titulo, lectura: m.significado };
    }
    if (patList.length >= 2) {
      const titles = patList
        .map((p) => getPathologicPulseMeaning(p, lp)?.titulo?.split('(')[0]?.trim() || p)
        .join(' + ');
      return {
        titulo: `Combinación Seleccionada: ${titles}`,
        lectura: 'Revise abajo el desglose individual de cada cualidad marcada y la tendencia resultante en el gráfico.'
      };
    }
    return null;
  }

  function buildPulseWaveformSvg(lp, patList) {
    const has = (p) => patList.includes(p);
    const vel = lp.pulsoVelocidad || '';
    const prof = lp.pulsoProfundidad || '';
    const fza = lp.pulsoFuerza || '';
    const ritmo = lp.pulsoRitmo || '';

    const W = 420;
    const H = 132;

    let baseY = 68;
    if (prof === 'Superficial / Flotante (Fu)' || has('Disperso') || has('Hueco')) baseY = 38;
    else if (prof === 'Profundo / Hundido (Chen)' || has('Confinado')) baseY = 96;
    else if (prof === 'Escondido (Fu profundo)') baseY = 108;

    let cycles = 4.5;
    if (vel === 'Lento (Chi)') cycles = 3;
    else if (vel === 'Rápido (Shuo)') cycles = 6.6;
    else if (vel === 'Acelerado (Ji)') cycles = 8.4;

    let amp = 20;
    let strokeW = 2.6;
    if (fza === 'Fuerte / Exceso (Shi)' || has('Confinado')) {
      amp = 27;
      strokeW = 3.8;
    } else if (fza === 'Débil / Deficiente (Xu)' || has('Débil') || has('Disperso')) {
      amp = 12;
      strokeW = 1.6;
    }
    if (has('Rebosante')) {
      amp = 30;
      strokeW = 4.2;
    }
    if (has('Filiforme')) {
      strokeW = 1.35;
      amp = Math.min(amp, 15);
    }

    let strokeColor = '#14533c';
    if (vel === 'Rápido (Shuo)' || vel === 'Acelerado (Ji)' || has('Rebosante') || ritmo === 'Apresurado (Cu)') strokeColor = '#dc2626';
    else if (vel === 'Lento (Chi)' || has('Tenso')) strokeColor = '#0284c7';
    else if (has('Hueco') || has('Disperso') || has('Rodante')) strokeColor = '#9333ea';
    else if (has('Filiforme')) strokeColor = '#7c3aed';
    else if (has('De Cuerda')) strokeColor = '#d97706';
    else if (has('Resbaladizo')) strokeColor = '#ca8a04';
    else if (has('Rugoso/Áspero') || has('Confinado') || ritmo === 'Anudado (Jie)') strokeColor = '#be185d';

    const usableStart = has('Corto') ? 86 : 48;
    const endX = has('Corto') ? W - 56 : W - 14;
    const totalW = endX - usableStart;

    const samples = 210;
    const pts = [];
    const isWirish = has('De Cuerda') || has('Tenso') || has('Confinado');
    const isSlippery = has('Resbaladizo');
    const isChoppy = has('Rugoso/Áspero');
    const isHollow = has('Hueco');
    const hasPause = ritmo === 'Anudado (Jie)' || ritmo === 'Apresurado (Cu)' || ritmo === 'Intermitente (Dai)';

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const x = usableStart + t * totalW;
      const phase = (t * cycles) % 1;

      let beatSuppression = 1;
      if (hasPause && t > 0.44 && t < 0.64) beatSuppression = 0.08;

      let wave = 0;
      if (isWirish) {
        if (phase < 0.22) wave = phase / 0.22;
        else if (phase < 0.5) wave = 1 - ((phase - 0.22) / 0.28) * 0.72;
        else wave = 0.28 * (1 - (phase - 0.5) / 0.5);
      } else if (isSlippery || isHollow) {
        wave = Math.pow(Math.max(0, Math.sin(phase * Math.PI)), 0.82);
      } else {
        const sys = Math.exp(-Math.pow((phase - 0.22) / 0.1, 2));
        const dic = 0.34 * Math.exp(-Math.pow((phase - 0.44) / 0.12, 2));
        wave = sys + dic;
      }

      if (isChoppy) wave += 0.14 * Math.sin(i * 1.9) * (wave > 0.15 ? 1 : 0.2);

      const y = Math.max(12, Math.min(H - 10, baseY - wave * amp * beatSuppression));
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }

    const dashAttr = has('Disperso') || isHollow ? 'stroke-dasharray="6 3"' : '';

    return `
      <svg viewBox="0 0 ${W} ${H}" class="pulse-wave-svg" role="img" aria-label="Esfigmograma ilustrativo del pulso MTC">
        <rect x="42" y="8" width="${W - 50}" height="38" rx="4" fill="#f0f9ff" opacity="0.55" />
        <rect x="42" y="47" width="${W - 50}" height="38" rx="4" fill="#f3f9f6" opacity="0.7" />
        <rect x="42" y="86" width="${W - 50}" height="38" rx="4" fill="#fefce8" opacity="0.55" />

        <text x="5" y="30" class="wave-lvl-txt">Superf.</text>
        <text x="5" y="69" class="wave-lvl-txt">Medio</text>
        <text x="5" y="108" class="wave-lvl-txt">Prof.</text>

        <line x1="42" y1="${baseY}" x2="${W - 8}" y2="${baseY}" stroke="#cbd5e1" stroke-dasharray="3 3" stroke-width="1" />
        <polyline fill="none" stroke="${strokeColor}" stroke-width="${strokeW}" ${dashAttr} stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
      </svg>
    `;
  }

  return {
    CATEGORIES,
    analyzePulse
  };
})();
