/**
 * Analizador Gráfico y Clínico del Pulso en Medicina Tradicional China (Esfigmología MTC)
 * - Traduce cada cualidad y tipo de pulso seleccionado a su significado clínico exacto con código de color.
 * - Calcula el gráfico de barras de orientación sindrómica exclusiva del pulso y detecta pulsos combinados clásicos.
 * - Dibuja un esfigmograma dinámico en SVG (niveles Superficial / Medio / Profundo, frecuencia, amplitud, forma y ritmo).
 */
window.PulseAnalyzerModule = (function () {
  // Paleta cromática clínica por naturaleza en MTC
  const CATEGORIES = {
    calor: { label: 'Calor / Fuego', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
    frio: { label: 'Frío', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', text: '#075985' },
    xue_yin_xu: { label: 'Deficiencia de Sangre / Yin', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', text: '#5b21b6' },
    qi_yang_xu: { label: 'Deficiencia de Qi / Yang', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', text: '#115e59' },
    qi_yu: { label: 'Estancamiento / Hígado / Dolor', color: '#d97706', bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
    flema_humedad: { label: 'Flema / Humedad', color: '#ca8a04', bg: '#fefce8', border: '#fef08a', text: '#854d0e' },
    xue_yu: { label: 'Estasis de Sangre (Xue Yu)', color: '#be185d', bg: '#fdf2f8', border: '#fbcfe8', text: '#9d174d' },
    exterior: { label: 'Exterior / Superficie', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af' },
    exceso: { label: 'Exceso / Plenitud (Shi)', color: '#ea580c', bg: '#fff7ed', border: '#fed7aa', text: '#9a3412' },
    normal: { label: 'Fisiológico / Armónico', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', text: '#166534' }
  };

  // Diccionario clínico de cada parámetro individual
  const PARAMETER_MEANINGS = {
    velocidad: {
      'Normal (Moderado)': {
        titulo: 'Velocidad Normal (Huan / Moderado)',
        cat: 'normal',
        significado: '4–5 latidos por ciclo respiratorio. Indica armonía del Qi de Corazón y Qi de Estómago conservado.',
        weights: {}
      },
      'Lento (Chi)': {
        titulo: 'Pulso Lento (Chi · < 4 lat/resp)',
        cat: 'frio',
        significado: 'Indica Síndrome de Frío que ralentiza el movimiento del Qi y la Sangre (Frío Pleno si es fuerte; Deficiencia de Yang si es débil).',
        weights: { frio: 4, qi_yang_xu: 2 }
      },
      'Rápido (Shuo)': {
        titulo: 'Pulso Rápido (Shuo · > 5 lat/resp)',
        cat: 'calor',
        significado: 'Indica Síndrome de Calor acelerando la Sangre (Calor por Exceso si es lleno/fuerte; Calor por Deficiencia de Yin si es filiforme/vacío).',
        weights: { calor: 4.2 }
      }
    },
    profundidad: {
      Normal: {
        titulo: 'Profundidad Media (Normal)',
        cat: 'normal',
        significado: 'Perceptible suavemente en el nivel intermedio (Hombre). Distribución equilibrada del Qi y la Sangre entre Interior y Exterior.',
        weights: {}
      },
      'Superficial / Flotante (Fu)': {
        titulo: 'Pulso Superficial / Flotante (Fu)',
        cat: 'exterior',
        significado: 'Se percibe al contacto leve con la piel. Indica Síndrome Exterior (invasión de Viento externo); si es flotante y vacío sugiere Deficiencia de Yin/Xue.',
        weights: { exterior: 4 }
      },
      'Profundo / Hundido (Chen)': {
        titulo: 'Pulso Profundo / Hundido (Chen)',
        cat: 'qi_yang_xu',
        significado: 'Solo se percibe presionando cerca del hueso. Indica Síndrome Interior (si es profundo y débil: Deficiencia de Qi/Yang; si es profundo y fuerte: Estancamiento interno o Frío/Calor interno).',
        weights: { qi_yang_xu: 2.5, qi_yu: 1.5 }
      }
    },
    fuerza: {
      Moderada: {
        titulo: 'Fuerza Moderada',
        cat: 'normal',
        significado: 'Impulso con vigor equilibrado: Zheng Qi (energía defensiva y nutritiva) íntegro.',
        weights: {}
      },
      'Fuerte / Exceso (Shi)': {
        titulo: 'Pulso Fuerte / Exceso (Shi)',
        cat: 'exceso',
        significado: 'Golpea con fuerza en los tres niveles. Indica Síndrome de Exceso/Plenitud (factor patógeno intenso frente a un Zheng Qi aún vigoroso, Calor pleno o Estancamiento).',
        weights: { exceso: 4, calor: 1.5, qi_yu: 1.5 }
      },
      'Débil / Deficiente (Xu)': {
        titulo: 'Pulso Débil / Deficiente (Xu)',
        cat: 'qi_yang_xu',
        significado: 'Sin fuerza al presionar. Indica Síndrome de Deficiencia (Vacío) de Qi, Sangre, Yin o Yang.',
        weights: { qi_yang_xu: 3.8, xue_yin_xu: 2.2 }
      }
    },
    ritmo: {
      Regular: {
        titulo: 'Ritmo Regular',
        cat: 'normal',
        significado: 'Intervalos constantes entre latidos: Qi y Sangre de Corazón fluyen regularmente.',
        weights: {}
      },
      'Anudado (Jie)': {
        titulo: 'Pulso Anudado (Jie · lento con pausas irregulares)',
        cat: 'xue_yu',
        significado: 'Indica Frío obstruyendo el Qi/Yang, Estasis de Sangre de Corazón o acumulación de Flema-Frío.',
        weights: { frio: 3, xue_yu: 3.5, qi_yu: 2 }
      },
      'Apresurado (Cu)': {
        titulo: 'Pulso Apresurado (Cu · rápido con pausas irregulares)',
        cat: 'calor',
        significado: 'Indica Calor extremo o Fuego agitando Qi y Sangre, Flema-Fuego o agotamiento del Qi de Corazón con Calor.',
        weights: { calor: 3.8, exceso: 2.5 }
      },
      'Intermitente (Dai)': {
        titulo: 'Pulso Intermitente (Dai · pausas regulares fijas)',
        cat: 'qi_yang_xu',
        significado: 'Indica agotamiento profundo del Qi de los Zang-Fu (especialmente Corazón, Bazo y Riñón), o secuela de shock/miedo intenso.',
        weights: { qi_yang_xu: 4.5 }
      }
    },
    patologicos: {
      'De Cuerda': {
        titulo: 'Pulso de Cuerda (Xian)',
        cat: 'qi_yu',
        significado: 'Tenso y recto como cuerda de guitarra. Indica Desarmonía de Hígado y Vesícula Biliar (Estancamiento de Qi, Ascenso de Yang/Fuego), cuadros de Dolor o Flema.',
        weights: { qi_yu: 4.5 }
      },
      Resbaladizo: {
        titulo: 'Pulso Resbaladizo (Hua)',
        cat: 'flema_humedad',
        significado: 'Fluido y redondeado ("como perlas rodando"). Indica Flema, Humedad, Retención de alimentos o Calor pleno (fisiológico en embarazo por abundancia de Xue).',
        weights: { flema_humedad: 4.5, calor: 1 }
      },
      'Rugoso/Áspero': {
        titulo: 'Pulso Rugoso / Áspero (Se)',
        cat: 'xue_yu',
        significado: 'Irregular, rasposo y poco fluido. Si es débil indica Deficiencia severa de Sangre (Xue) o Líquidos/Esencia; si tiene fuerza indica Estasis de Sangre (Xue Yu).',
        weights: { xue_yu: 3.8, xue_yin_xu: 3.2 }
      },
      Tenso: {
        titulo: 'Pulso Tenso / Apretado (Jin)',
        cat: 'frio',
        significado: 'Fuerte y vibrante como una cuerda retorcida. Indica Síndrome de Frío intenso (Exterior o Interior) y Dolor agudo por contracción.',
        weights: { frio: 4.2, qi_yu: 2, exceso: 2 }
      },
      Largo: {
        titulo: 'Pulso Largo (Chang)',
        cat: 'exceso',
        significado: 'Se extiende más allá de Cun y Chi. Con fuerza/dureza indica Exceso, Calor interno o Ascenso de Yang de Hígado (si es suave y flexible refleja buena vitalidad).',
        weights: { exceso: 2.8, calor: 2, qi_yu: 1.8 }
      },
      Corto: {
        titulo: 'Pulso Corto (Duan)',
        cat: 'qi_yang_xu',
        significado: 'No llena completamente las posiciones Cun/Chi. Sin fuerza indica Deficiencia grave de Qi (Pulmón/Estómago/Corazón); con fuerza indica Estancamiento de Qi o Flema.',
        weights: { qi_yang_xu: 3.5, qi_yu: 1.8 }
      },
      Rebosante: {
        titulo: 'Pulso Rebosante / Amplio (Hong)',
        cat: 'calor',
        significado: 'Llega como una ola grande con subida vigorosa y bajada más suave. Indica Calor Extremo / Fuego Pleno (Yang Ming) que consume los líquidos.',
        weights: { calor: 4.6, exceso: 3 }
      },
      Filiforme: {
        titulo: 'Pulso Filiforme / Fino (Xi)',
        cat: 'xue_yin_xu',
        significado: 'Delgado como un hilo de seda pero nítido bajo el dedo. Indica Deficiencia de Sangre (Xue) y/o Deficiencia de Yin (también Humedad interna severa comprimiendo los vasos).',
        weights: { xue_yin_xu: 4.6, qi_yang_xu: 1.5 }
      },
      Débil: {
        titulo: 'Pulso Débil (Ruo)',
        cat: 'qi_yang_xu',
        significado: 'Profundo, fino y sin fuerza. Indica Deficiencia crónica de Yang y Qi, o agotamiento conjunto de Qi y Sangre.',
        weights: { qi_yang_xu: 4.2, xue_yin_xu: 2.8 }
      }
    }
  };

  const SYNDROME_AXES = [
    { key: 'xue_yin_xu', label: 'Deficiencia de Sangre (Xue) / Yin', color: '#7c3aed' },
    { key: 'qi_yang_xu', label: 'Deficiencia de Qi / Yang', color: '#0d9488' },
    { key: 'qi_yu', label: 'Estancamiento de Qi / Hígado – Dolor', color: '#d97706' },
    { key: 'calor', label: 'Síndrome de Calor / Fuego', color: '#dc2626' },
    { key: 'frio', label: 'Síndrome de Frío', color: '#0284c7' },
    { key: 'flema_humedad', label: 'Flema / Humedad / Retención', color: '#ca8a04' },
    { key: 'xue_yu', label: 'Estasis de Sangre (Xue Yu)', color: '#be185d' },
    { key: 'exceso', label: 'Exceso / Plenitud (Shi)', color: '#ea580c' },
    { key: 'exterior', label: 'Síndrome Exterior (Superficie)', color: '#2563eb' }
  ];

  function analyzePulse(lp = {}) {
    const items = [];
    const totals = {
      xue_yin_xu: 0,
      qi_yang_xu: 0,
      qi_yu: 0,
      calor: 0,
      frio: 0,
      flema_humedad: 0,
      xue_yu: 0,
      exceso: 0,
      exterior: 0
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
    };

    if (lp.pulsoVelocidad && PARAMETER_MEANINGS.velocidad[lp.pulsoVelocidad]) {
      addItem(PARAMETER_MEANINGS.velocidad[lp.pulsoVelocidad]);
    }
    if (lp.pulsoProfundidad && PARAMETER_MEANINGS.profundidad[lp.pulsoProfundidad]) {
      addItem(PARAMETER_MEANINGS.profundidad[lp.pulsoProfundidad]);
    }
    if (lp.pulsoFuerza && PARAMETER_MEANINGS.fuerza[lp.pulsoFuerza]) {
      addItem(PARAMETER_MEANINGS.fuerza[lp.pulsoFuerza]);
    }
    if (lp.pulsoRitmo && PARAMETER_MEANINGS.ritmo[lp.pulsoRitmo]) {
      addItem(PARAMETER_MEANINGS.ritmo[lp.pulsoRitmo]);
    }

    const patList = Array.isArray(lp.pulsoPatologico) ? lp.pulsoPatologico : [];
    patList.forEach((p) => {
      if (PARAMETER_MEANINGS.patologicos[p]) {
        addItem(PARAMETER_MEANINGS.patologicos[p]);
      }
    });

    // Analizar texto de posiciones Cun / Guan / Chi si el clínico anotó algo específico
    const posFindings = analyzePositions(lp, totals);

    // Detectar fórmula combinada clásica del pulso
    const combinedFormula = detectCombinedPulseSyndrome(lp, patList, posFindings);

    // Construir barras ordenadas de tendencia sindrómica
    const maxScore = Math.max(5.5, ...Object.values(totals));
    const bars = SYNDROME_AXES.map((axis) => {
      const val = totals[axis.key] || 0;
      const pct = val > 0 ? Math.min(98, Math.round((val / maxScore) * 100)) : 0;
      return {
        ...axis,
        score: Number(val.toFixed(1)),
        pct
      };
    })
      .filter((b) => b.score > 0)
      .sort((a, b) => b.score - a.score);

    const svgMarkup = buildPulseWaveformSvg(lp, patList);

    return {
      hasAnySelection: items.length > 0 || posFindings.length > 0,
      items,
      posFindings,
      combinedFormula,
      bars,
      svgMarkup
    };
  }

  function analyzePositions(lp, totals) {
    const map = [
      { val: lp.pulsoDerCun, pos: 'Cun Derecho (Pulmón / IG)', zang: 'Pulmón' },
      { val: lp.pulsoIzqCun, pos: 'Cun Izquierdo (Corazón / ID)', zang: 'Corazón' },
      { val: lp.pulsoDerGuan, pos: 'Guan Derecho (Bazo / Estómago)', zang: 'Bazo / Estómago' },
      { val: lp.pulsoIzqGuan, pos: 'Guan Izquierdo (Hígado / VB)', zang: 'Hígado / VB' },
      { val: lp.pulsoDerChi, pos: 'Chi Derecho (Riñón Yang / Mingmen)', zang: 'Riñón Yang (Mingmen)' },
      { val: lp.pulsoIzqChi, pos: 'Chi Izquierdo (Riñón Yin / Vejiga)', zang: 'Riñón Yin' }
    ];

    const findings = [];
    for (const row of map) {
      const txt = (row.val || '').trim();
      if (!txt) continue;
      const low = txt.toLowerCase();
      let interp = `Hallazgo localizado en sistema ${row.zang}`;
      let cat = 'qi_yu';

      if (/debil|débil|vacio|vacío|xu|hundid|profund|ausent/.test(low)) {
        if (row.zang.includes('Yang') || row.zang.includes('Bazo') || row.zang.includes('Pulmón')) {
          interp = `Deficiencia de Qi / Yang en ${row.zang}`;
          cat = 'qi_yang_xu';
          totals.qi_yang_xu += 2;
        } else {
          interp = `Deficiencia de Sangre / Yin en ${row.zang}`;
          cat = 'xue_yin_xu';
          totals.xue_yin_xu += 2;
        }
      } else if (/filiforme|fino|xi/.test(low)) {
        interp = `Deficiencia de Sangre (Xue) o Yin en ${row.zang}`;
        cat = 'xue_yin_xu';
        totals.xue_yin_xu += 2.2;
      } else if (/cuerda|xian|tens/.test(low)) {
        interp = `Estancamiento de Qi o exceso en ${row.zang}`;
        cat = 'qi_yu';
        totals.qi_yu += 2.2;
      } else if (/resbaladiz|hua/.test(low)) {
        interp = `Flema / Humedad o retención en ${row.zang}`;
        cat = 'flema_humedad';
        totals.flema_humedad += 2.2;
      } else if (/rápid|rapid|rebosant|fuerte|exceso|shi/.test(low)) {
        interp = `Calor o Exceso localizado en ${row.zang}`;
        cat = 'calor';
        totals.calor += 2;
      }

      findings.push({
        pos: row.pos,
        raw: txt,
        interp,
        catMeta: CATEGORIES[cat]
      });
    }
    return findings;
  }

  function detectCombinedPulseSyndrome(lp, patList, posFindings) {
    const has = (p) => patList.includes(p);
    const vel = lp.pulsoVelocidad || '';
    const prof = lp.pulsoProfundidad || '';
    const fza = lp.pulsoFuerza || '';

    const isRapid = vel === 'Rápido (Shuo)';
    const isSlow = vel === 'Lento (Chi)';
    const isSuperficial = prof === 'Superficial / Flotante (Fu)';
    const isDeep = prof === 'Profundo / Hundido (Chen)';
    const isWeak = fza === 'Débil / Deficiente (Xu)' || has('Débil');
    const isStrong = fza === 'Fuerte / Exceso (Shi)';

    if (has('Filiforme') && isRapid) {
      return {
        titulo: 'Pulso Filiforme y Rápido (Xi Shuo)',
        lectura: 'Orientación clásica de Deficiencia de Yin con Calor por Deficiencia (Riñón, Corazón o Pulmón).'
      };
    }
    if (has('Filiforme') && (isWeak || isDeep)) {
      return {
        titulo: 'Pulso Filiforme y Débil / Profundo (Xi Ruo)',
        lectura: 'Orientación clásica de Deficiencia conjunta de Qi y Sangre (Xue), frecuente en Deficiencia Corazón-Bazo o Hígado-Riñón.'
      };
    }
    if (has('De Cuerda') && isRapid) {
      return {
        titulo: 'Pulso de Cuerda y Rápido (Xian Shuo)',
        lectura: 'Orientación clásica de Ascenso de Fuego de Hígado, Calor en Hígado/VB o Ascenso de Yang con Calor.'
      };
    }
    if (has('De Cuerda') && has('Resbaladizo')) {
      return {
        titulo: 'Pulso de Cuerda y Resbaladizo (Xian Hua)',
        lectura: 'Orientación clásica de Flema–Humedad combinada con Estancamiento de Hígado, o Calor–Humedad en Hígado y Vesícula Biliar.'
      };
    }
    if (has('De Cuerda') && has('Filiforme')) {
      return {
        titulo: 'Pulso de Cuerda y Filiforme (Xian Xi)',
        lectura: 'Orientación clásica de Deficiencia de Sangre (Xue) o Yin de Hígado con Estancamiento, o Desarmonía Hígado–Bazo.'
      };
    }
    if ((has('De Cuerda') || has('Tenso')) && isSlow) {
      return {
        titulo: 'Pulso Tenso / de Cuerda y Lento',
        lectura: 'Orientación clásica de Estancamiento de Frío en los meridianos (especialmente Hígado) o síndrome doloroso por Frío.'
      };
    }
    if (isDeep && isSlow && isWeak) {
      return {
        titulo: 'Pulso Profundo, Lento y Débil (Chen Chi Wu Li)',
        lectura: 'Orientación cardinal de Deficiencia de Yang Interno (Yang de Riñón y/o Yang de Bazo) con Frío por Deficiencia.'
      };
    }
    if (isDeep && isStrong) {
      return {
        titulo: 'Pulso Profundo y Fuerte (Chen Shi)',
        lectura: 'Orientación de Exceso Interno: acumulación interna de Frío/Calor o estancamiento interno de Qi y Sangre.'
      };
    }
    if (has('Resbaladizo') && isRapid) {
      return {
        titulo: 'Pulso Resbaladizo y Rápido (Hua Shuo)',
        lectura: 'Orientación clásica de Flema–Calor, Calor–Humedad o retención alimentaria con Calor.'
      };
    }
    if (has('Resbaladizo') && isWeak) {
      return {
        titulo: 'Pulso Resbaladizo y Débil',
        lectura: 'Orientación de Deficiencia de Qi de Bazo con acumulación secundaria de Humedad o Flema.'
      };
    }
    if (has('Rugoso/Áspero') && (has('De Cuerda') || isStrong)) {
      return {
        titulo: 'Pulso Rugoso y de Cuerda / Fuerte',
        lectura: 'Orientación clásica de Estasis de Sangre (Xue Yu) secundaria a Estancamiento de Qi.'
      };
    }
    if (has('Rugoso/Áspero') && (has('Filiforme') || isWeak)) {
      return {
        titulo: 'Pulso Rugoso y Filiforme / Débil',
        lectura: 'Orientación de agotamiento severo de Sangre (Xue), Esencia (Jing) o Líquidos Orgánicos.'
      };
    }
    if (has('Rebosante') && isRapid) {
      return {
        titulo: 'Pulso Rebosante y Rápido (Hong Shuo)',
        lectura: 'Orientación de Calor Extremo / Fuego Pleno en nivel Qi o Yang Ming.'
      };
    }
    if (isSuperficial && isRapid) {
      return {
        titulo: 'Pulso Superficial y Rápido (Fu Shuo)',
        lectura: 'Orientación clásica de Síndrome Exterior de Viento–Calor.'
      };
    }
    if (isSuperficial && (has('Tenso') || isSlow)) {
      return {
        titulo: 'Pulso Superficial y Tenso (Fu Jin)',
        lectura: 'Orientación clásica de Síndrome Exterior de Viento–Frío.'
      };
    }
    if (isSuperficial && isWeak) {
      return {
        titulo: 'Pulso Superficial y Débil (Fu Xu)',
        lectura: 'Orientación de Deficiencia de Qi Defensivo (Wei Qi) o Vacío severo de Yin/Sangre con Yang flotante.'
      };
    }
    if (patList.length === 1) {
      const m = PARAMETER_MEANINGS.patologicos[patList[0]];
      if (m) {
        return {
          titulo: m.titulo,
          lectura: m.significado
        };
      }
    }
    if (posFindings.length > 0) {
      return {
        titulo: 'Hallazgo Topográfico por Posiciones (Cun / Guan / Chi)',
        lectura: posFindings.map((f) => `${f.pos}: ${f.interp}`).join(' · ')
      };
    }
    return null;
  }

  /**
   * Dibuja un Esfigmograma SVG ilustrativo de la onda del pulso en los 3 niveles (Cielo / Hombre / Tierra)
   */
  function buildPulseWaveformSvg(lp, patList) {
    const has = (p) => patList.includes(p);
    const vel = lp.pulsoVelocidad || '';
    const prof = lp.pulsoProfundidad || '';
    const fza = lp.pulsoFuerza || '';
    const ritmo = lp.pulsoRitmo || '';

    const W = 420;
    const H = 132;

    // Línea base según profundidad (Superficial y=36, Medio y=68, Profundo y=98)
    let baseY = 68;
    if (prof === 'Superficial / Flotante (Fu)') baseY = 38;
    else if (prof === 'Profundo / Hundido (Chen)') baseY = 96;

    // Frecuencia (número de latidos visibles)
    let cycles = 4.5;
    if (vel === 'Lento (Chi)') cycles = 3;
    else if (vel === 'Rápido (Shuo)') cycles = 6.8;

    // Amplitud y grosor según fuerza y forma
    let amp = 20;
    let strokeW = 2.6;
    if (fza === 'Fuerte / Exceso (Shi)') {
      amp = 27;
      strokeW = 3.8;
    } else if (fza === 'Débil / Deficiente (Xu)' || has('Débil')) {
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

    // Color de la onda según temperatura/naturaleza dominante
    let strokeColor = '#14533c';
    if (vel === 'Rápido (Shuo)' || has('Rebosante') || ritmo === 'Apresurado (Cu)') strokeColor = '#dc2626';
    else if (vel === 'Lento (Chi)' || has('Tenso')) strokeColor = '#0284c7';
    else if (has('Filiforme')) strokeColor = '#7c3aed';
    else if (has('De Cuerda')) strokeColor = '#d97706';
    else if (has('Resbaladizo')) strokeColor = '#ca8a04';
    else if (has('Rugoso/Áspero') || ritmo === 'Anudado (Jie)') strokeColor = '#be185d';

    const startX = 48;
    const endX = has('Corto') ? W - 52 : W - 14;
    const usableStart = has('Corto') ? 82 : startX;
    const totalW = endX - usableStart;

    const samples = 210;
    const pts = [];
    const isWirish = has('De Cuerda') || has('Tenso');
    const isSlippery = has('Resbaladizo');
    const isChoppy = has('Rugoso/Áspero');
    const hasPause = ritmo === 'Anudado (Jie)' || ritmo === 'Apresurado (Cu)' || ritmo === 'Intermitente (Dai)';

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const x = usableStart + t * totalW;
      const phase = (t * cycles) % 1;

      // Pausa arrítmica en el ciclo central si corresponde
      let beatSuppression = 1;
      if (hasPause && t > 0.44 && t < 0.64) {
        beatSuppression = 0.08;
      }

      let wave = 0;
      if (isWirish) {
        // Onda tensa triangular/angulosa
        if (phase < 0.22) wave = phase / 0.22;
        else if (phase < 0.5) wave = 1 - ((phase - 0.22) / 0.28) * 0.72;
        else wave = 0.28 * (1 - (phase - 0.5) / 0.5);
      } else if (isSlippery) {
        // Onda redondeada suave tipo perla
        wave = Math.pow(Math.max(0, Math.sin(phase * Math.PI)), 0.85);
      } else {
        // Onda esfigmográfica fisiológica (pico sistólico + incisura dícrota suave)
        const sys = Math.exp(-Math.pow((phase - 0.22) / 0.1, 2));
        const dic = 0.34 * Math.exp(-Math.pow((phase - 0.44) / 0.12, 2));
        wave = sys + dic;
      }

      if (isChoppy) {
        // Micro-irregularidad áspera
        wave += 0.14 * Math.sin(i * 1.9) * (wave > 0.15 ? 1 : 0.2);
      }

      const y = Math.max(12, Math.min(H - 10, baseY - wave * amp * beatSuppression));
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" class="pulse-wave-svg" role="img" aria-label="Esfigmograma ilustrativo del pulso MTC">
        <rect x="42" y="8" width="${W - 50}" height="38" rx="4" fill="#f0f9ff" opacity="0.55" />
        <rect x="42" y="47" width="${W - 50}" height="38" rx="4" fill="#f3f9f6" opacity="0.7" />
        <rect x="42" y="86" width="${W - 50}" height="38" rx="4" fill="#fefce8" opacity="0.55" />

        <text x="6" y="30" class="wave-lvl-txt">Superf.</text>
        <text x="6" y="69" class="wave-lvl-txt">Medio</text>
        <text x="6" y="108" class="wave-lvl-txt">Prof.</text>

        <line x1="42" y1="${baseY}" x2="${W - 8}" y2="${baseY}" stroke="#cbd5e1" stroke-dasharray="3 3" stroke-width="1" />
        <polyline fill="none" stroke="${strokeColor}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
      </svg>
    `;
  }

  return {
    CATEGORIES,
    PARAMETER_MEANINGS,
    analyzePulse
  };
})();
