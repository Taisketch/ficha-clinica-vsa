/**
 * Motor Clínico de Diferenciación de Síndromes en Medicina Tradicional China (Bian Zheng)
 * Basado en las Diez Preguntas (Shi Wen), Zang-Fu, Sustancias Vitales y Ocho Principios (G. Maciocia).
 * Cruza en tiempo real: 3. Síntomas + 2. Lengua y Pulso + 4. Carácter del dolor.
 */
window.TcmSyndromeEngine = (function () {
  function analyzeRecord(record) {
    const lp = record?.lenguaPulso || {};
    const s = record?.sintomas || {};
    const zd = record?.zonasDolor || {};

    const hasArr = (arr, val) => Array.isArray(arr) && arr.includes(val);
    const hasPinType = (type) =>
      Array.isArray(zd?.mapaCorporal?.pins) && zd.mapaCorporal.pins.some((p) => p.type === type);

    const totalSignals = countActiveSignals(lp, s, zd);
    if (totalSignals === 0) {
      return {
        totalSignals: 0,
        eightPrinciples: null,
        topSyndromes: []
      };
    }

    const eightPrinciples = computeEightPrinciples(lp, s, zd, hasArr, hasPinType);
    const definitions = buildSyndromeCatalog(lp, s, zd, hasArr, hasPinType);

    const scored = [];
    for (const def of definitions) {
      let score = 0;
      let coreHits = 0;
      const matched = [];

      for (const rule of def.rules) {
        if (rule.when) {
          score += rule.weight;
          if (rule.core) coreHits++;
          matched.push({
            label: rule.label,
            source: rule.source || 'sintoma',
            weight: rule.weight
          });
        }
      }

      const minThreshold = totalSignals <= 2 ? 3.5 : 4.5;
      if (matched.length >= 2 && score >= minThreshold && (coreHits >= 1 || score >= 6.5)) {
        const confidencePct = Math.min(96, Math.round((score / def.refMax) * 100));
        let affinityLabel = 'Posible orientación';
        let affinityTier = 'low';
        if (confidencePct >= 68 || score >= 11) {
          affinityLabel = 'Alta coincidencia clínica';
          affinityTier = 'high';
        } else if (confidencePct >= 42 || score >= 7) {
          affinityLabel = 'Coincidencia moderada';
          affinityTier = 'medium';
        }

        scored.push({
          id: def.id,
          nombre: def.nombre,
          pinyin: def.pinyin,
          organo: def.organo,
          resumen: def.resumen,
          principio: def.principio,
          puntos: def.puntos,
          score: Number(score.toFixed(1)),
          confidencePct,
          affinityLabel,
          affinityTier,
          matched
        });
      }
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.matched.length - a.matched.length;
    });

    return {
      totalSignals,
      eightPrinciples,
      topSyndromes: scored.slice(0, 5)
    };
  }

  function countActiveSignals(lp, s, zd) {
    let count = 0;
    const ignoreValues = new Set([
      'Normal',
      'Normal (Moderado)',
      'Regular',
      'Moderada',
      'Rosada pálida (Normal)',
      'Delgada (Normal)',
      'Sin dolor'
    ]);
    const addIf = (v) => {
      if (Array.isArray(v)) count += v.length;
      else if (v && !ignoreValues.has(v)) count += 1;
    };

    Object.values(s).forEach(addIf);
    addIf(lp.lenguaColor);
    addIf(lp.lenguaForma);
    addIf(lp.lenguaLubricacion);
    addIf(lp.lenguaMovimiento);
    if (Array.isArray(lp.venasSublinguales)) {
      count += lp.venasSublinguales.filter((v) => v !== 'Normales').length;
    }
    addIf(lp.saburraColor);
    addIf(lp.saburraEspesor);
    addIf(lp.saburraNaturaleza);
    addIf(lp.pulsoVelocidad);
    addIf(lp.pulsoProfundidad);
    addIf(lp.pulsoFuerza);
    addIf(lp.pulsoRitmo);
    addIf(lp.pulsoPatologico);
    if (lp.wristMap) {
      Object.values(lp.wristMap).forEach((p) => {
        if (p && ((Array.isArray(p.qualities) && p.qualities.length > 0) || p.note)) count += 1;
      });
    }
    if (Array.isArray(zd?.mapaCorporal?.pins) && zd.mapaCorporal.pins.length > 0) count += 1;
    return count;
  }

  function computeEightPrinciples(lp, s, zd, hasArr, hasPinType) {
    let coldPts = 0;
    let heatPts = 0;
    let xuPts = 0;
    let shiPts = 0;
    const pathogens = new Set();

    // Frío vs Calor
    if (s.frioCalor === 'Frío') coldPts += 3;
    if (s.frioCalor === 'Calor') heatPts += 3;
    if (hasArr(s.constitucional, 'Manos y pies fríos')) coldPts += 2;
    if (hasArr(s.menstOtros, 'Leucorrea clara/blanca') || hasArr(s.toraxResp, 'Tos con flema clara')) coldPts += 1.8;
    if (hasArr(s.menstOtros, 'Leucorrea amarilla/densa') || hasArr(s.toraxResp, 'Tos con flema amarilla') || hasArr(s.bocaEstomago, 'Boca amarga') || hasArr(s.bocaEstomago, 'Reflujo / Acidez')) heatPts += 1.8;
    if (hasArr(s.sedTemp, 'Calientes')) coldPts += 2;
    if (hasArr(s.sedTemp, 'Fríos')) heatPts += 2;
    if (hasArr(s.sed, 'Ausencia') || hasArr(s.sed, 'Poca')) coldPts += 1.5;
    if (hasArr(s.sed, 'Insaciable') || hasArr(s.sed, 'Boca seca')) heatPts += 1.5;
    if (hasArr(s.orina, 'Abundante') || hasArr(s.orina, 'Nocturia')) coldPts += 1.5;
    if (hasArr(s.orina, 'Escasa') || hasArr(s.orina, 'Con dolor')) heatPts += 1.5;
    if (hasArr(s.heces, 'No digeridas') || hasArr(s.heces, 'Diarrea')) coldPts += 1;
    if (hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Duras') || hasArr(s.heces, 'Olor fuerte')) heatPts += 1.5;
    if (lp.lenguaColor === 'Pálida' || lp.lenguaColor === 'Azulada / Cianótica' || hasArr(lp.saburraNaturaleza, 'Resbaladiza / Acuosa')) coldPts += 2;
    if (['Roja', 'Roja oscura / Carmesí', 'Punta roja', 'Bordes rojos'].includes(lp.lenguaColor) || hasArr(lp.lenguaForma, 'Puntos rojos') || hasArr(lp.saburraNaturaleza, 'Seca / Áspera')) heatPts += 2.5;
    if (lp.saburraColor === 'Blanca') coldPts += 1;
    if (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') heatPts += 2;
    if (lp.pulsoVelocidad === 'Lento (Chi)') coldPts += 2;
    if (lp.pulsoVelocidad === 'Rápido (Shuo)') heatPts += 2;
    if (hasPinType('parestesia')) coldPts += 1;
    if (hasArr(s.frioCalorDetalles, 'Bochornos / Sofocos') || hasArr(s.frioCalorDetalles, 'Calor en 5 centros')) {
      heatPts += 2.2;
      xuPts += 1.5;
    }
    if (hasArr(s.frioCalorDetalles, 'Calor arriba / Frío abajo')) {
      heatPts += 2;
      coldPts += 2;
    }
    if (hasArr(s.bocaEstomago, 'Aftas / Encías sangrantes') || hasArr(s.bocaEstomago, 'Mal aliento')) heatPts += 2;
    if (hasArr(s.toraxResp, 'Rinitis / Rinorrea clara')) coldPts += 1.6;
    if (hasArr(s.toraxResp, 'Resfríos frecuentes') || hasArr(s.sueno, 'Mala memoria / Niebla mental') || hasArr(s.constitucional, 'Baja líbido')) xuPts += 1.8;
    if (hasArr(s.constitucional, 'Piel seca / Picazón')) pathogens.add('Sequedad / Déficit de Yin-JinYe');
    if (hasArr(s.sueno, 'Somnolencia diurna') || hasArr(s.toraxResp, 'Congestión / Sinusitis')) pathogens.add('Humedad / Flema');
    if (hasArr(s.sueno, 'Bruxismo')) pathogens.add('Estancamiento de Qi');

    // Deficiencia (Xu) vs Exceso (Shi)
    if (s.energiaDescanso === 'Mejora') xuPts += 2;
    if (s.energiaDescanso === 'Empeora') shiPts += 2;
    if (Array.isArray(s.energiaHorario) && s.energiaHorario.length > 0) xuPts += 1.5;
    if (hasArr(s.sudor, 'En reposo') || hasArr(s.sudor, 'De noche')) xuPts += 2;
    if (hasArr(s.toraxResp, 'Voz débil') || hasArr(s.cefalea, 'Cefalea sorda') || hasArr(s.constitucional, 'Debilidad lumbar/rodillas') || hasArr(s.constitucional, 'Caída de cabello') || hasArr(s.constitucional, 'Uñas frágiles') || hasArr(s.orina, 'Nocturia')) xuPts += 2;
    if (hasArr(s.apetito, 'Poco')) xuPts += 1;
    if (hasArr(s.apetito, 'Distensión') || hasArr(s.apetito, 'Pesadez') || hasArr(s.cefalea, 'Cefalea pulsátil') || hasArr(s.toraxResp, 'Opresión torácica')) shiPts += 1.8;
    if (lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Vacío') || hasArr(lp.pulsoPatologico, 'Débil') || hasArr(lp.pulsoPatologico, 'Diminuto') || hasArr(lp.pulsoPatologico, 'Filiforme') || hasArr(lp.pulsoPatologico, 'Blando')) xuPts += 2.5;
    if (lp.pulsoFuerza === 'Fuerte / Exceso (Shi)' || hasArr(lp.pulsoPatologico, 'Lleno') || hasArr(lp.pulsoPatologico, 'Rebosante') || hasArr(lp.pulsoPatologico, 'Grande') || hasArr(lp.pulsoPatologico, 'De Cuerda') || hasArr(lp.pulsoPatologico, 'Tenso')) shiPts += 2.5;
    if (hasArr(lp.lenguaForma, 'Dentada') || hasArr(lp.lenguaForma, 'Delgada') || lp.saburraColor === 'Sin saburra (Pelada)' || hasArr(lp.saburraNaturaleza, 'Sin raíz') || hasArr(lp.venasSublinguales, 'Finas / Pálidas')) xuPts += 2;
    if (lp.saburraEspesor === 'Espesa / Gruesa') shiPts += 2;

    // Factores patógenos asociados
    if (
      hasArr(s.apetito, 'Pesadez') ||
      hasArr(s.cefalea, 'Cabeza pesada') ||
      hasArr(s.bocaEstomago, 'Boca pastosa') ||
      hasArr(s.toraxResp, 'Tos con flema clara') ||
      hasArr(s.toraxResp, 'Tos con flema amarilla') ||
      hasArr(s.constitucional, 'Edema tobillos/piernas') ||
      hasArr(s.constitucional, 'Edema facial/manos') ||
      hasArr(s.sueno, 'Inquieto, pesadez') ||
      hasArr(s.heces, 'Pastosas') ||
      hasArr(lp.saburraNaturaleza, 'Grasosa') ||
      hasArr(lp.saburraNaturaleza, 'Pegajosa') ||
      hasArr(lp.pulsoPatologico, 'Resbaladizo')
    ) {
      pathogens.add('Humedad / Flema');
    }
    if (
      hasArr(s.apetito, 'Distensión') ||
      hasArr(s.toraxResp, 'Suspiros frecuentes') ||
      hasArr(s.toraxResp, 'Nudo en garganta') ||
      hasArr(s.toraxResp, 'Opresión torácica') ||
      hasArr(s.emociones, 'Frustración') ||
      hasArr(s.emociones, 'Rabia') ||
      hasArr(s.menstOtros, 'SPM') ||
      hasArr(lp.pulsoPatologico, 'De Cuerda')
    ) {
      pathogens.add('Estancamiento de Qi');
    }
    if (
      hasArr(s.bocaEstomago, 'Reflujo / Acidez') ||
      hasArr(s.bocaEstomago, 'Náuseas') ||
      hasArr(s.bocaEstomago, 'Eructos') ||
      hasArr(s.bocaEstomago, 'Hipo')
    ) {
      pathogens.add('Rebeldía de Qi (Qi Ni)');
    }
    if (
      hasArr(s.menstColor, 'Morado y coágulos') ||
      lp.lenguaColor === 'Púrpura / Violácea' ||
      hasArr(lp.lenguaForma, 'Manchas púrpuras') ||
      hasArr(lp.venasSublinguales, 'Oscuras / Violáceas') ||
      hasArr(lp.pulsoPatologico, 'Rugoso/Áspero') ||
      hasPinType('agudo')
    ) {
      pathogens.add('Estasis de Sangre (Xue)');
    }
    if (
      lp.lenguaLubricacion === 'Seca' ||
      hasArr(s.toraxResp, 'Tos seca') ||
      hasArr(s.ojos, 'Secos') ||
      hasArr(s.sed, 'Boca seca') ||
      hasArr(lp.lenguaForma, 'Agrietada')
    ) {
      pathogens.add('Sequedad / Déficit de Yin-JinYe');
    }

    let thermalLabel = 'Equilibrado / Sin predominio térmico';
    if (s.frioCalor === 'Calor y frío') {
      thermalLabel = 'Alternancia Frío-Calor (Complejo / Shao Yang)';
    } else if (heatPts >= coldPts + 2.5 && xuPts > shiPts && (hasArr(s.sudor, 'De noche') || lp.saburraColor === 'Sin saburra (Pelada)' || hasArr(s.sed, 'Beber a sorbos'))) {
      thermalLabel = 'Calor por Deficiencia (Vacío de Yin)';
    } else if (heatPts >= coldPts + 2) {
      thermalLabel = 'Predominio de Calor';
    } else if (coldPts >= heatPts + 2) {
      thermalLabel = xuPts >= shiPts ? 'Frío por Deficiencia (Vacío de Yang)' : 'Predominio de Frío';
    } else if (coldPts >= 3 && heatPts >= 3) {
      thermalLabel = 'Cuadro mixto de Frío y Calor';
    }

    let natureLabel = 'Sin predominio Xu/Shi definido';
    if (xuPts >= shiPts + 2.5) natureLabel = 'Tendencia a Deficiencia (Xu)';
    else if (shiPts >= xuPts + 2.5) natureLabel = 'Tendencia a Exceso / Estancamiento (Shi)';
    else if (xuPts >= 2.5 && shiPts >= 2.5) natureLabel = 'Cuadro Mixto: Deficiencia de raíz + Estancamiento/Exceso (Ben Xu Biao Shi)';

    return {
      thermalLabel,
      natureLabel,
      pathogens: Array.from(pathogens)
    };
  }

  function buildSyndromeCatalog(lp, s, zd, hasArr, hasPinType) {
    const wm = lp.wristMap || {};
    const mapCode = {
      debil: ['Deficiencia', 'Vacío', 'Débil', 'Diminuto', 'Blando'],
      filiforme: ['Deficiencia', 'Filiforme', 'Blando'],
      profundo: ['Deficiencia', 'Profundo'],
      superficial: ['Superficial', 'Hueco'],
      cuerda: ['Exceso / Bloqueo', 'De Cuerda', 'Tenso'],
      calor: ['Exceso / Bloqueo', 'Lleno / Fuerte', 'Fuerte', 'Rápido', 'Desbordante'],
      resbaladizo: ['Exceso / Bloqueo', 'Resbaladizo', 'Suave / Moderado'],
      rugoso: ['Exceso / Bloqueo', 'Rugoso', 'Corto']
    };
    const posMatch = (posKey, _allowedScopes, states) => {
      const cell = wm[posKey];
      if (!cell || !Array.isArray(cell.qualities) || cell.qualities.length === 0) return false;
      return states.some((st) => (mapCode[st] || []).some((q) => cell.qualities.includes(q)));
    };

    return [
      {
        id: 'gan_qi_yu',
        nombre: 'Estancamiento de Qi de Hígado',
        pinyin: 'Gan Qi Yu Jie',
        organo: 'Hígado / VB',
        refMax: 18,
        resumen: 'Bloqueo de la libre circulación del Qi por tensión emocional, estrés o frustración sostenida.',
        principio: 'Movilizar el Qi de Hígado, desbloquear el mecanismo del Qi y armonizar las emociones (Shu Gan Li Qi).',
        puntos: 'H3 (Taichong), IG4 (Hegu), SJ6 (Zhigou), MC6 (Neiguan), VB34 (Yanglingquan), H14 (Qimen)',
        rules: [
          { when: hasArr(s.toraxResp, 'Suspiros frecuentes'), weight: 3.4, core: true, label: 'Suspiros frecuentes' },
          { when: hasArr(s.toraxResp, 'Nudo en garganta'), weight: 3.8, core: true, label: 'Sensación de nudo en garganta (Mei He Qi)' },
          { when: hasArr(s.toraxResp, 'Opresión torácica'), weight: 2.2, label: 'Opresión torácica / hipocondrial' },
          { when: hasArr(s.emociones, 'Frustración'), weight: 3, core: true, label: 'Frustración' },
          { when: hasArr(s.emociones, 'Rabia'), weight: 2.8, core: true, label: 'Rabia / Irritabilidad' },
          { when: hasArr(s.sueno, 'Bruxismo'), weight: 2.4, label: 'Bruxismo / tensión mandibular nocturna' },
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 1.5, label: 'Ansiedad tensional' },
          { when: hasArr(s.apetito, 'Distensión'), weight: 2.8, core: true, label: 'Distensión epigástrica/abdominal' },
          { when: hasArr(s.menstCiclo, 'Irregular'), weight: 2.4, core: true, label: 'Ciclo menstrual irregular' },
          { when: hasArr(s.menstOtros, 'SPM'), weight: 2.8, core: true, label: 'Síndrome premenstrual (SPM)' },
          { when: hasArr(s.menstOtros, 'Dismenorrea'), weight: 2, label: 'Dismenorrea' },
          { when: hasArr(s.constitucional, 'Manos y pies fríos') && s.frioCalor !== 'Frío', weight: 1.8, label: 'Manos y pies fríos por bloqueo distal de Qi' },
          { when: s.energiaDescanso === 'Empeora', weight: 2, label: 'Cansancio que no alivia con reposo' },
          { when: lp.lenguaColor === 'Bordes rojos', weight: 2.8, core: true, source: 'lengua', label: 'Lengua con bordes rojos' },
          { when: hasArr(lp.venasSublinguales, 'Distendidas / Gruesas'), weight: 2.2, source: 'lengua', label: 'Venas sublinguales distendidas' },
          { when: Boolean(lp.zonaBordes), weight: 1.8, source: 'lengua', label: 'Hallazgos en bordes linguales (H/VB)' },
          { when: posMatch('izqGuan', ['zang'], ['cuerda']), weight: 3.4, core: true, source: 'pulso', label: 'Guan Izq. (Zang Hígado) en Cuerda' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 3.5, core: true, source: 'pulso', label: 'Pulso de Cuerda (Xian)' }
        ]
      },
      {
        id: 'wei_qi_shang_ni',
        nombre: 'Rebeldía de Qi de Estómago / Hígado invadiendo Estómago',
        pinyin: 'Wei Qi Shang Ni / Gan Fan Wei',
        organo: 'Estómago + Hígado',
        refMax: 16,
        resumen: 'Fallo en el descenso fisiológico del Qi de Estómago (a menudo disparado por Qi de Hígado estancado).',
        principio: 'Armonizar el Estómago, hacer descender el Qi rebelde y calmar el Hígado (He Wei Jiang Ni).',
        puntos: 'MC6 (Neiguan), RM12 (Zhongwan), RM13 (Shangwan), E36 (Zusanli), H3 (Taichong), B4 (Gongsun)',
        rules: [
          { when: hasArr(s.bocaEstomago, 'Reflujo / Acidez'), weight: 4, core: true, label: 'Reflujo ácido / regurgitación o acidez' },
          { when: hasArr(s.bocaEstomago, 'Eructos'), weight: 3.2, core: true, label: 'Eructos frecuentes' },
          { when: hasArr(s.bocaEstomago, 'Hipo'), weight: 3.2, core: true, label: 'Hipo (rebeldía diafragmática/gástrica)' },
          { when: hasArr(s.bocaEstomago, 'Náuseas'), weight: 3.4, core: true, label: 'Náuseas' },
          { when: hasArr(s.apetito, 'Distensión'), weight: 2.4, label: 'Distensión epigástrica' },
          { when: hasArr(s.emociones, 'Frustración') || hasArr(s.emociones, 'Rabia') || hasArr(s.emociones, 'Ansiedad'), weight: 2, label: 'Componente emocional / estrés asociado' },
          { when: hasArr(s.toraxResp, 'Suspiros frecuentes'), weight: 1.6, label: 'Suspiros frecuentes' },
          { when: posMatch('derGuan', ['fu'], ['cuerda', 'calor', 'resbaladizo']), weight: 3, core: true, source: 'pulso', label: 'Guan Der. (Fu Estómago) tenso/exceso' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda') || hasArr(lp.pulsoPatologico, 'Resbaladizo'), weight: 2.5, source: 'pulso', label: 'Pulso de Cuerda o Resbaladizo en Guan' }
        ]
      },
      {
        id: 'gan_pi_bu_he',
        nombre: 'Desarmonía Hígado – Bazo (Madera invade Tierra)',
        pinyin: 'Gan Pi Bu He',
        organo: 'Hígado + Bazo',
        refMax: 17,
        resumen: 'El Qi de Hígado estancado altera la función de transporte y transformación del Bazo.',
        principio: 'Armonizar el Hígado, desbloquear el Qi y fortalecer el Bazo (Shu Gan Jian Pi).',
        puntos: 'H3 (Taichong), H13 (Zhangmen), E36 (Zusanli), B6 (Sanyinjiao), RM12 (Zhongwan), VB34 (Yanglingquan)',
        rules: [
          { when: hasArr(s.emociones, 'Frustración') || hasArr(s.emociones, 'Rabia') || hasArr(s.toraxResp, 'Suspiros frecuentes'), weight: 2.8, core: true, label: 'Irritabilidad / Frustración / Suspiros' },
          { when: hasArr(s.emociones, 'Preocupación excesiva'), weight: 2, label: 'Preocupación / Rumia' },
          { when: hasArr(s.apetito, 'Distensión'), weight: 3, core: true, label: 'Distensión abdominal' },
          { when: hasArr(s.apetito, 'Poco'), weight: 2, label: 'Poco apetito' },
          { when: (hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'Blandas') || hasArr(s.heces, 'Pastosas')) && hasArr(s.heces, 'Estreñimiento'), weight: 3.6, core: true, label: 'Alternancia diarrea / estreñimiento' },
          { when: hasArr(s.heces, 'Gases / Borborigmos') || hasArr(s.heces, 'Evacuación incompleta'), weight: 2.6, core: true, label: 'Meteorismo/borborigmos o evacuación incompleta' },
          { when: hasArr(s.heces, 'Pastosas') || hasArr(s.heces, 'Blandas'), weight: 2.2, core: true, label: 'Heces blandas o pastosas' },
          { when: s.energiaComidas === 'Empeora', weight: 2, label: 'Energía empeora tras las comidas' },
          { when: hasArr(lp.lenguaForma, 'Dentada') && lp.lenguaColor === 'Bordes rojos', weight: 3.5, core: true, source: 'lengua', label: 'Lengua dentada con bordes rojos' },
          { when: posMatch('izqGuan', ['zang'], ['cuerda']) && posMatch('derGuan', ['zang'], ['debil', 'profundo', 'cuerda']), weight: 4.2, core: true, source: 'pulso', label: 'Guan Izq. (Hígado) en Cuerda + Guan Der. (Bazo) Débil' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 2.5, source: 'pulso', label: 'Pulso de Cuerda' }
        ]
      },
      {
        id: 'gan_huo_shang_yan',
        nombre: 'Ascenso de Fuego de Hígado',
        pinyin: 'Gan Huo Shang Yan',
        organo: 'Hígado / VB',
        refMax: 18,
        resumen: 'Calor pleno que asciende a la cabeza y agita la Sangre y el Shen.',
        principio: 'Drenar el Fuego de Hígado, aclarar el Calor y calmar la mente (Xie Gan Huo).',
        puntos: 'H2 (Xingjian), H3 (Taichong), VB20 (Fengchi), Taiyang, VB13 (Benshen), B6 (Sanyinjiao)',
        rules: [
          { when: s.frioCalor === 'Calor', weight: 2.5, core: true, label: 'Sensación de Calor' },
          { when: hasArr(s.emociones, 'Rabia'), weight: 3, core: true, label: 'Rabia / Irritabilidad marcada' },
          { when: hasArr(s.ojos, 'Rojos'), weight: 3.2, core: true, label: 'Ojos rojos' },
          { when: hasArr(s.cefalea, 'Sienes / Hemicránea') || hasArr(s.cefalea, 'Cefalea pulsátil'), weight: 3, core: true, label: 'Cefalea temporal/sienes o pulsátil intensa' },
          { when: hasArr(s.bocaEstomago, 'Boca amarga'), weight: 2.6, core: true, label: 'Boca amarga al despertar' },
          { when: hasArr(s.oidos, 'Tinnitus'), weight: 2.2, label: 'Tinnitus agudo' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2, label: 'Vértigo / Mareos' },
          { when: hasArr(s.sueno, 'Inquieto, pesadillas'), weight: 2.4, label: 'Sueño inquieto con pesadillas' },
          { when: hasArr(s.heces, 'Estreñimiento') || hasArr(s.heces, 'Secas'), weight: 1.8, label: 'Estreñimiento con heces secas' },
          { when: hasArr(s.orina, 'Escasa'), weight: 1.5, label: 'Orina escasa/concentrada' },
          { when: lp.lenguaColor === 'Roja' || lp.lenguaColor === 'Bordes rojos', weight: 2.8, core: true, source: 'lengua', label: 'Lengua roja / bordes rojos' },
          { when: lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura', weight: 2.2, source: 'lengua', label: 'Saburra amarilla' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda') && lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 3.5, core: true, source: 'pulso', label: 'Pulso de Cuerda y Rápido' }
        ]
      },
      {
        id: 'gan_yang_shang_kang',
        nombre: 'Ascenso de Yang de Hígado',
        pinyin: 'Gan Yang Shang Kang',
        organo: 'Hígado / Riñón',
        refMax: 16,
        resumen: 'Hiperactividad del Yang en la parte superior sobre una base de deficiencia de Yin o Sangre de Hígado/Riñón.',
        principio: 'Subyugar el Yang de Hígado y nutrir el Yin de Hígado y Riñón (Ping Gan Qian Yang).',
        puntos: 'H3 (Taichong), VB20 (Fengchi), IG4 (Hegu), SJ5 (Waiguan), B6 (Sanyinjiao), R3 (Taixi), H8 (Ququan)',
        rules: [
          { when: hasArr(s.cefalea, 'Sienes / Hemicránea') || hasArr(s.cefalea, 'Cefalea pulsátil'), weight: 3.2, core: true, label: 'Cefalea en sienes / hemicránea o pulsátil' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2.8, core: true, label: 'Vértigo / Mareos' },
          { when: hasArr(s.oidos, 'Tinnitus'), weight: 2.5, core: true, label: 'Tinnitus / Acúfenos' },
          { when: hasArr(s.emociones, 'Rabia') || hasArr(s.emociones, 'Frustración'), weight: 2.2, label: 'Irritabilidad / Tensión' },
          { when: hasArr(s.ojos, 'Secos') || hasArr(s.ojos, 'Visión borrosa'), weight: 2, label: 'Ojos secos o visión borrosa' },
          { when: hasArr(s.constitucional, 'Debilidad lumbar/rodillas'), weight: 1.8, label: 'Debilidad lumbar/rodillas (raíz Yin Xu)' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Escasa', weight: 2.2, source: 'lengua', label: 'Saburra escasa o ausente' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 2.8, core: true, source: 'pulso', label: 'Pulso de Cuerda' }
        ]
      },
      {
        id: 'gan_xue_xu',
        nombre: 'Deficiencia de Sangre de Hígado',
        pinyin: 'Gan Xue Xu',
        organo: 'Hígado',
        refMax: 17,
        resumen: 'Insuficiencia de Xue de Hígado para nutrir ojos, tendones, uñas, cabello, útero y enraizar el Hun.',
        principio: 'Nutrir la Sangre de Hígado y tonificar el Bazo para generar Xue (Bu Gan Yang Xue).',
        puntos: 'H8 (Ququan), E36 (Zusanli), B6 (Sanyinjiao), V17 (Geshu), V18 (Ganshu), V20 (Pishu), RM4 (Guanyuan)',
        rules: [
          { when: hasArr(s.constitucional, 'Calambres musculares'), weight: 3.2, core: true, label: 'Calambres musculares o tics (tendones)' },
          { when: hasArr(s.constitucional, 'Uñas frágiles'), weight: 3, core: true, label: 'Uñas frágiles / quebradizas (Hígado)' },
          { when: hasArr(s.constitucional, 'Piel seca / Picazón'), weight: 2.4, label: 'Piel seca o prurito por déficit de Xue' },
          { when: hasArr(s.constitucional, 'Caída de cabello'), weight: 2, label: 'Caída de cabello por déficit de Xue' },
          { when: hasArr(s.cefalea, 'Coronilla / Vértice') || hasArr(s.cefalea, 'Cefalea sorda'), weight: 2.6, core: true, label: 'Cefalea en coronilla (Jue Yin) o sorda' },
          { when: hasArr(s.ojos, 'Visión borrosa'), weight: 2.8, core: true, label: 'Visión borrosa' },
          { when: hasArr(s.ojos, 'Secos'), weight: 2.5, core: true, label: 'Ojos secos' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2, label: 'Mareos posturales' },
          { when: hasArr(s.menstCantidad, 'Hipomenorrea') || hasArr(s.menstCantidad, 'Amenorrea'), weight: 3, core: true, label: 'Hipomenorrea / Amenorrea' },
          { when: hasArr(s.menstCiclo, 'Retrasada') || hasArr(s.menstColor, 'Pálido y fino'), weight: 2.4, label: 'Ciclo retrasado o sangre pálida y fluida' },
          { when: lp.lenguaColor === 'Pálida' && hasArr(lp.lenguaForma, 'Delgada'), weight: 3.5, core: true, source: 'lengua', label: 'Lengua pálida y delgada' },
          { when: hasArr(lp.venasSublinguales, 'Finas / Pálidas'), weight: 2.4, source: 'lengua', label: 'Venas sublinguales finas y pálidas' },
          { when: lp.lenguaColor === 'Pálida', weight: 2, source: 'lengua', label: 'Lengua pálida' },
          { when: posMatch('izqGuan', ['zang'], ['filiforme', 'debil', 'rugoso']), weight: 3.2, core: true, source: 'pulso', label: 'Guan Izq. (Zang Hígado) Filiforme / Débil' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme') || hasArr(lp.pulsoPatologico, 'Rugoso/Áspero'), weight: 2.8, core: true, source: 'pulso', label: 'Pulso Filiforme o Rugoso (Se)' }
        ]
      },
      {
        id: 'pi_qi_xu',
        nombre: 'Deficiencia de Qi de Bazo',
        pinyin: 'Pi Qi Xu',
        organo: 'Bazo / Estómago',
        refMax: 17,
        resumen: 'Disminución de la función de transporte y transformación (Yun Hua) del Jiao Medio.',
        principio: 'Tonificar el Qi de Bazo y armonizar el Estómago (Jian Pi Yi Qi).',
        puntos: 'E36 (Zusanli), B3 (Taibai), B6 (Sanyinjiao), RM12 (Zhongwan), V20 (Pishu), V21 (Weishu)',
        rules: [
          { when: hasArr(s.apetito, 'Poco'), weight: 3, core: true, label: 'Poco apetito' },
          { when: hasArr(s.apetito, 'Distensión') || hasArr(s.apetito, 'Pesadez'), weight: 2.2, label: 'Distensión / pesadez postprandial' },
          { when: hasArr(s.heces, 'Blandas') || hasArr(s.heces, 'Pastosas') || hasArr(s.heces, 'Diarrea'), weight: 3, core: true, label: 'Heces blandas, pastosas o diarrea' },
          { when: s.energiaComidas === 'Empeora' || hasArr(s.sueno, 'Somnolencia diurna'), weight: 3, core: true, label: 'Somnolencia diurna o baja energía tras comer' },
          { when: hasArr(s.heces, 'Gases / Borborigmos'), weight: 2, label: 'Gases / borborigmos abdominales' },
          { when: s.energiaDescanso === 'Mejora', weight: 1.8, label: 'Energía mejora con el descanso' },
          { when: hasArr(s.energiaHorario, 'En la mañana') || hasArr(s.energiaHorario, 'Durante todo el día'), weight: 2.2, label: 'Baja energía matinal o continua' },
          { when: hasArr(s.cefalea, 'Frontal') || hasArr(s.cefalea, 'Cefalea sorda'), weight: 1.8, label: 'Cefalea frontal o sorda por fatiga' },
          { when: hasArr(s.emociones, 'Preocupación excesiva'), weight: 2, label: 'Preocupación / pensamiento excesivo' },
          { when: hasArr(s.saborPref, 'Dulce'), weight: 1.6, label: 'Preferencia por sabor dulce' },
          { when: hasArr(lp.lenguaForma, 'Dentada'), weight: 3.4, core: true, source: 'lengua', label: 'Lengua con marcas dentales' },
          { when: lp.lenguaColor === 'Pálida' || hasArr(lp.lenguaForma, 'Hinchada/Obesa'), weight: 2, source: 'lengua', label: 'Lengua pálida o hinchada' },
          { when: posMatch('derGuan', ['zang'], ['debil']), weight: 3.4, core: true, source: 'pulso', label: 'Guan Der. (Zang Bazo) Débil / Vacío' },
          { when: lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.5, source: 'pulso', label: 'Pulso Débil / Vacío' }
        ]
      },
      {
        id: 'pi_yang_xu',
        nombre: 'Deficiencia de Yang de Bazo',
        pinyin: 'Pi Yang Xu',
        organo: 'Bazo / Estómago',
        refMax: 18,
        resumen: 'Deficiencia del Qi de Bazo con Frío interno que impide calentar alimentos y movilizar líquidos.',
        principio: 'Calentar y tonificar el Yang de Bazo y eliminar la Humedad fría (Wen Zhong Jian Pi) + Moxibustión.',
        puntos: 'E36 (Zusanli), B3 (Taibai), RM12 (Zhongwan), B9 (Yinlingquan), V20 (Pishu), RM4 (Guanyuan) + Moxa',
        rules: [
          { when: s.frioCalor === 'Frío' || hasArr(s.constitucional, 'Manos y pies fríos'), weight: 3, core: true, label: 'Sensación de Frío / manos y pies fríos' },
          { when: hasArr(s.sedTemp, 'Calientes'), weight: 2.4, core: true, label: 'Preferencia por bebidas calientes' },
          { when: hasArr(s.constitucional, 'Edema tobillos/piernas'), weight: 2.8, core: true, label: 'Edema en miembros inferiores' },
          { when: hasArr(s.menstOtros, 'Leucorrea clara/blanca'), weight: 2.4, label: 'Leucorrea blanca/clara fluida' },
          { when: hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'No digeridas'), weight: 3.2, core: true, label: 'Diarrea o alimentos no digeridos en heces' },
          { when: hasArr(s.apetito, 'Poco') || hasArr(s.apetito, 'Distensión'), weight: 2, label: 'Poco apetito / distensión fría' },
          { when: lp.lenguaColor === 'Pálida' && lp.lenguaLubricacion === 'Muy Lubricada', weight: 3.5, core: true, source: 'lengua', label: 'Lengua pálida y muy húmeda' },
          { when: hasArr(lp.lenguaForma, 'Hinchada/Obesa') || hasArr(lp.lenguaForma, 'Dentada'), weight: 2, source: 'lengua', label: 'Lengua hinchada / dentada' },
          { when: lp.pulsoProfundidad === 'Profundo / Hundido (Chen)' && lp.pulsoVelocidad === 'Lento (Chi)', weight: 3, core: true, source: 'pulso', label: 'Pulso Profundo y Lento' }
        ]
      },
      {
        id: 'shi_kun_pi',
        nombre: 'Humedad / Flema-Humedad obstruyendo el Bazo',
        pinyin: 'Shi Kun Pi / Tan Shi',
        organo: 'Bazo / Estómago',
        refMax: 18,
        resumen: 'Acumulación de Humedad o Flema que entorpece el ascenso del Yang claro y genera pesadez.',
        principio: 'Resolver la Humedad y transformar la Flema, activar el Bazo y armonizar el Centro (Hua Shi He Wei).',
        puntos: 'B9 (Yinlingquan), E40 (Fenglong), RM12 (Zhongwan), RM9 (Shuifen), B6 (Sanyinjiao), E36 (Zusanli), MC6',
        rules: [
          { when: hasArr(s.cefalea, 'Cabeza pesada') || hasArr(s.cefalea, 'Frontal'), weight: 3.2, core: true, label: 'Cabeza pesada / embotada o cefalea frontal' },
          { when: hasArr(s.bocaEstomago, 'Boca pastosa'), weight: 3, core: true, label: 'Boca pastosa / pegajosa' },
          { when: hasArr(s.apetito, 'Pesadez'), weight: 3, core: true, label: 'Sensación de pesadez digestiva/corporal' },
          { when: hasArr(s.sueno, 'Inquieto, pesadez'), weight: 2.6, core: true, label: 'Sueño pesado / letargo' },
          { when: hasArr(s.sed, 'Sed sin deseo') || hasArr(s.sed, 'Ausencia'), weight: 2.5, core: true, label: 'Sed sin deseo de beber o ausencia de sed' },
          { when: hasArr(s.heces, 'Pastosas') || hasArr(s.heces, 'Evacuación incompleta'), weight: 2.6, core: true, label: 'Heces pastosas/adherentes o evacuación incompleta' },
          { when: hasArr(s.sueno, 'Somnolencia diurna') || hasArr(s.sueno, 'Mala memoria / Niebla mental'), weight: 2.2, label: 'Somnolencia diurna o niebla mental (Yang claro bloqueado)' },
          { when: hasArr(s.bocaEstomago, 'Náuseas') || hasArr(s.toraxResp, 'Opresión torácica'), weight: 2, label: 'Náuseas u opresión torácica/epigástrica' },
          { when: hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa'), weight: 3.5, core: true, source: 'lengua', label: 'Saburra grasosa o pegajosa' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo'), weight: 3.2, core: true, source: 'pulso', label: 'Pulso Resbaladizo (Hua)' }
        ]
      },
      {
        id: 'tan_zu_fei',
        nombre: 'Flema – Humedad o Flema – Calor en Pulmón',
        pinyin: 'Tan Zu Fei',
        organo: 'Pulmón / Bazo',
        refMax: 16,
        resumen: 'Obstrucción broncopulmonar por Flema que impide la difusión y descenso del Qi de Pulmón.',
        principio: 'Transformar la Flema, despejar el Pulmón y restaurar el descenso del Qi pulmonar (Hua Tan Xuan Fei).',
        puntos: 'E40 (Fenglong), P5 (Chize), P7 (Lieque), RM17 (Danzhong), RM12 (Zhongwan), V13 (Feishu)',
        rules: [
          { when: hasArr(s.toraxResp, 'Tos con flema clara'), weight: 3.8, core: true, label: 'Tos con expectoración blanca/clara (Flema-Humedad)' },
          { when: hasArr(s.toraxResp, 'Tos con flema amarilla'), weight: 3.8, core: true, label: 'Tos con flema amarilla/densa (Flema-Calor)' },
          { when: hasArr(s.toraxResp, 'Opresión torácica'), weight: 2.8, core: true, label: 'Opresión en el pecho' },
          { when: hasArr(s.toraxResp, 'Disnea'), weight: 2.6, core: true, label: 'Falta de aire / Disnea' },
          { when: hasArr(s.toraxResp, 'Congestión / Sinusitis'), weight: 2.6, core: true, label: 'Congestión nasal crónica o sinusitis (Flema en orificio de Pulmón)' },
          { when: hasArr(s.cefalea, 'Cabeza pesada') || hasArr(s.bocaEstomago, 'Boca pastosa'), weight: 2, label: 'Embotamiento cefálico o boca pastosa' },
          { when: lp.saburraEspesor === 'Espesa / Gruesa' || hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa'), weight: 3, core: true, source: 'lengua', label: 'Saburra espesa o grasosa' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo'), weight: 3, core: true, source: 'pulso', label: 'Pulso Resbaladizo (Hua)' }
        ]
      },
      {
        id: 'wei_re',
        nombre: 'Calor / Fuego de Estómago',
        pinyin: 'Wei Re / Wei Huo',
        organo: 'Estómago',
        refMax: 16,
        resumen: 'Exceso de Calor en el Estómago que acelera la digestión, provoca reflujo ardiente y consume líquidos.',
        principio: 'Aclarar el Calor de Estómago, drenar el Fuego y proteger los líquidos (Qing Wei Xie Huo).',
        puntos: 'E44 (Neiting), E34 (Liangqiu), RM12 (Zhongwan), IG11 (Quchi), IG4 (Hegu), E25 (Tianshu)',
        rules: [
          { when: hasArr(s.apetito, 'Mucho') || hasArr(s.apetito, 'Hambre con apetito'), weight: 3.4, core: true, label: 'Hambre excesiva / apetito voraz' },
          { when: hasArr(s.bocaEstomago, 'Aftas / Encías sangrantes') || hasArr(s.bocaEstomago, 'Mal aliento'), weight: 3.4, core: true, label: 'Aftas, encías inflamadas/sangrantes o halitosis (Yangming)' },
          { when: hasArr(s.sueno, 'Bruxismo'), weight: 2, label: 'Bruxismo (calor/tensión en canal Yangming)' },
          { when: hasArr(s.bocaEstomago, 'Reflujo / Acidez'), weight: 2.8, core: true, label: 'Reflujo ácido ardiente' },
          { when: hasArr(s.sed, 'Insaciable') || hasArr(s.sedTemp, 'Fríos'), weight: 3, core: true, label: 'Sed intensa de bebidas frías' },
          { when: hasArr(s.cefalea, 'Frontal'), weight: 2, label: 'Cefalea frontal (Yang Ming)' },
          { when: s.frioCalor === 'Calor', weight: 2, label: 'Sensación de Calor' },
          { when: hasArr(s.heces, 'Estreñimiento') || hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Olor fuerte'), weight: 2.2, label: 'Estreñimiento / heces secas o fétidas' },
          { when: lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura', weight: 2.6, source: 'lengua', label: 'Saburra amarilla' },
          { when: posMatch('derGuan', ['fu'], ['calor']), weight: 3.4, core: true, source: 'pulso', label: 'Guan Der. (Fu Estómago) Fuerte / Rápido' },
          { when: hasArr(lp.pulsoPatologico, 'Rebosante') || lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.4, source: 'pulso', label: 'Pulso Rebosante o Rápido' }
        ]
      },
      {
        id: 'wei_yin_xu',
        nombre: 'Deficiencia de Yin de Estómago',
        pinyin: 'Wei Yin Xu',
        organo: 'Estómago',
        refMax: 15,
        resumen: 'Agotamiento de los Líquidos y el Yin del Estómago, generando sequedad y hambre sin deseo de comer.',
        principio: 'Nutrir el Yin de Estómago y regenerar los Líquidos Orgánicos (Yang Wei Sheng Jin).',
        puntos: 'RM12 (Zhongwan), E36 (Zusanli), B6 (Sanyinjiao), B3 (Taibai), R6 (Zhaohai)',
        rules: [
          { when: hasArr(s.apetito, 'Hambre sin apetito'), weight: 4.2, core: true, label: 'Hambre sin apetito (signo clave)' },
          { when: hasArr(s.sed, 'Boca seca'), weight: 2.5, core: true, label: 'Boca y garganta secas' },
          { when: hasArr(s.sed, 'Beber a sorbos'), weight: 3, core: true, label: 'Deseo de beber en pequeños sorbos' },
          { when: hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Estreñimiento'), weight: 2, label: 'Heces secas por déficit de líquidos' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Geográfica / Parcheada' || hasArr(lp.saburraNaturaleza, 'Sin raíz'), weight: 3.5, core: true, source: 'lengua', label: 'Lengua pelada, geográfica o saburra sin raíz' },
          { when: hasArr(lp.lenguaForma, 'Agrietada') || lp.lenguaLubricacion === 'Seca', weight: 2.4, source: 'lengua', label: 'Lengua seca o agrietada en el centro' },
          { when: posMatch('derGuan', ['fu'], ['filiforme', 'superficial']), weight: 3, core: true, source: 'pulso', label: 'Guan Der. (Fu Estómago) Filiforme / Flotante-vacío' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      },
      {
        id: 'shen_yin_xu',
        nombre: 'Deficiencia de Yin de Riñón',
        pinyin: 'Shen Yin Xu',
        organo: 'Riñón',
        refMax: 19,
        resumen: 'Insuficiencia de Yin de Riñón, pudiendo generar Calor por Deficiencia vespertino/nocturno.',
        principio: 'Nutrir el Yin de Riñón y aclarar el Calor vacío si está presente (Zi Bu Shen Yin).',
        puntos: 'R3 (Taixi), R6 (Zhaohai), B6 (Sanyinjiao), RM4 (Guanyuan), R10 (Yingu), V23 (Shenshu)',
        rules: [
          { when: hasArr(s.sudor, 'De noche'), weight: 3.5, core: true, label: 'Sudoración nocturna' },
          { when: hasArr(s.frioCalorDetalles, 'Bochornos / Sofocos') || hasArr(s.frioCalorDetalles, 'Calor en 5 centros'), weight: 3.4, core: true, label: 'Bochornos/sofocos o calor en los 5 centros' },
          { when: hasArr(s.constitucional, 'Debilidad lumbar/rodillas'), weight: 3, core: true, label: 'Debilidad o dolor sordo lumbar y de rodillas' },
          { when: hasArr(s.sudor, 'Manos') && hasArr(s.sudor, 'Pies'), weight: 2.2, label: 'Calor/sudor en palmas y plantas (5 centros)' },
          { when: hasArr(s.oidos, 'Tinnitus') || hasArr(s.oidos, 'Pérdida Audición'), weight: 3, core: true, label: 'Tinnitus crónico o hipoacusia' },
          { when: hasArr(s.ojos, 'Vértigo') || hasArr(s.ojos, 'Secos'), weight: 2, label: 'Mareos u ojos secos' },
          { when: hasArr(s.sed, 'Boca seca') || hasArr(s.sed, 'Beber a sorbos'), weight: 2.2, label: 'Boca seca / beber a sorbos' },
          { when: hasArr(s.constitucional, 'Piel seca / Picazón') || hasArr(s.sueno, 'Mala memoria / Niebla mental'), weight: 2, label: 'Sequedad de piel/mucosas o mala memoria (Yin/Jing de Riñón)' },
          { when: hasArr(s.sueno, 'Despierta fácil') || hasArr(s.sueno, 'No puede volver a dormir'), weight: 2.2, label: 'Despertares nocturnos frecuentes' },
          { when: hasArr(s.energiaHorario, 'En la tarde-noche'), weight: 2, label: 'Agotamiento en la tarde-noche' },
          { when: lp.lenguaColor === 'Roja' && (lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Escasa'), weight: 3.8, core: true, source: 'lengua', label: 'Lengua roja con saburra pelada/escasa' },
          { when: hasArr(lp.lenguaForma, 'Agrietada') || lp.lenguaLubricacion === 'Seca', weight: 2.2, source: 'lengua', label: 'Lengua seca o agrietada' },
          { when: posMatch('izqChi', ['zang'], ['filiforme', 'debil', 'superficial']), weight: 3.5, core: true, source: 'pulso', label: 'Chi Izq. (Zang Riñón Yin) Filiforme / Vacío' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2.5, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      },
      {
        id: 'shen_yang_xu',
        nombre: 'Deficiencia de Yang de Riñón',
        pinyin: 'Shen Yang Xu',
        organo: 'Riñón',
        refMax: 19,
        resumen: 'Declive del Fuego de Mingmen que impide calentar el cuerpo, impulsar el Qi y metabolizar el Agua.',
        principio: 'Calentar y tonificar el Yang de Riñón y fortalecer el Mingmen (Wen Bu Shen Yang) + Moxibustión.',
        puntos: 'R3 (Taixi), R7 (Fuliu), V23 (Shenshu), DM4 (Mingmen), RM4 (Guanyuan), RM6 (Qihai) + Moxibustión',
        rules: [
          { when: s.frioCalor === 'Frío', weight: 3.2, core: true, label: 'Sensación marcada de Frío' },
          { when: hasArr(s.constitucional, 'Manos y pies fríos'), weight: 2.8, core: true, label: 'Manos y pies fríos (especialmente rodillas/pies)' },
          { when: hasArr(s.constitucional, 'Debilidad lumbar/rodillas'), weight: 3, core: true, label: 'Debilidad y frío lumbar / rodillas' },
          { when: hasArr(s.constitucional, 'Baja líbido'), weight: 2.4, label: 'Disminución de la líbido (Mingmen)' },
          { when: hasArr(s.sueno, 'Somnolencia diurna'), weight: 2.2, label: 'Somnolencia diurna / agotamiento (Shaoyin)' },
          { when: hasArr(s.constitucional, 'Edema tobillos/piernas'), weight: 2.8, core: true, label: 'Edema en tobillos y piernas' },
          { when: hasArr(s.orina, 'Nocturia'), weight: 3.4, core: true, label: 'Nocturia (orina nocturna)' },
          { when: hasArr(s.orina, 'Abundante') || hasArr(s.orina, 'Frecuente') || hasArr(s.orina, 'Incontinencia'), weight: 2.8, core: true, label: 'Orina abundante, frecuente o incontinencia' },
          { when: hasArr(s.menstOtros, 'Leucorrea clara/blanca'), weight: 2, label: 'Leucorrea blanca/acuosa' },
          { when: hasArr(s.emociones, 'Miedo'), weight: 2.2, label: 'Emoción de Miedo / inseguridad' },
          { when: hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'No digeridas'), weight: 2.4, label: 'Diarrea matinal / heces no digeridas' },
          { when: lp.lenguaColor === 'Pálida' && (hasArr(lp.lenguaForma, 'Hinchada/Obesa') || lp.lenguaLubricacion === 'Muy Lubricada'), weight: 3.5, core: true, source: 'lengua', label: 'Lengua pálida, hinchada y húmeda' },
          { when: posMatch('derChi', ['zang'], ['debil', 'profundo']), weight: 3.6, core: true, source: 'pulso', label: 'Chi Der. (Zang Riñón Yang / Mingmen) Profundo y Débil' },
          { when: lp.pulsoProfundidad === 'Profundo / Hundido (Chen)' && (lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || lp.pulsoVelocidad === 'Lento (Chi)'), weight: 3.2, core: true, source: 'pulso', label: 'Pulso Profundo, Lento y Débil' }
        ]
      },
      {
        id: 'shen_jing_bu_zu',
        nombre: 'Deficiencia de Esencia (Jing) de Riñón',
        pinyin: 'Shen Jing Bu Zu',
        organo: 'Riñón (Esencia)',
        refMax: 15,
        resumen: 'Desgaste constitucional o crónico del Jing de Riñón que nutre huesos, médula, cerebro, oído y cabello.',
        principio: 'Nutrir la Esencia (Jing) de Riñón y tonificar Yin/Sangre (Tian Jing Bu Sui).',
        puntos: 'R3 (Taixi), R6 (Zhaohai), V23 (Shenshu), RM4 (Guanyuan), VB39 (Xuanzhong), DM20 (Baihui)',
        rules: [
          { when: hasArr(s.constitucional, 'Caída de cabello'), weight: 3.4, core: true, label: 'Caída prematura de cabello (Riñón)' },
          { when: hasArr(s.constitucional, 'Debilidad lumbar/rodillas'), weight: 3.2, core: true, label: 'Debilidad ósea lumbar y de rodillas' },
          { when: hasArr(s.oidos, 'Pérdida Audición') || hasArr(s.oidos, 'Sordera') || hasArr(s.oidos, 'Tinnitus'), weight: 3, core: true, label: 'Hipoacusia / disminución auditiva o tinnitus' },
          { when: hasArr(s.sueno, 'Mala memoria / Niebla mental'), weight: 2.8, core: true, label: 'Mala memoria / déficit de concentración (mar de la médula)' },
          { when: hasArr(s.constitucional, 'Baja líbido'), weight: 2.4, label: 'Disminución de líbido / vitalidad reproductiva' },
          { when: hasArr(s.cefalea, 'Cefalea sorda') || hasArr(s.ojos, 'Vértigo'), weight: 2.4, label: 'Cefalea vacía/sorda o mareo crónico' },
          { when: hasArr(s.menstCantidad, 'Amenorrea'), weight: 2.2, label: 'Amenorrea / agotamiento reproductivo' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || lp.pulsoProfundidad === 'Profundo / Hundido (Chen)', weight: 2.2, source: 'pulso', label: 'Lengua pelada o pulso profundo y débil en Chi' }
        ]
      },
      {
        id: 'xin_shen_bu_jiao',
        nombre: 'Desarmonía Corazón – Riñón (Agua y Fuego no se comunican)',
        pinyin: 'Xin Shen Bu Jiao',
        organo: 'Corazón + Riñón',
        refMax: 17,
        resumen: 'El Agua de Riñón insuficiente no asciende para moderar el Fuego de Corazón, causando palpitaciones e insomnio.',
        principio: 'Nutrir el Yin de Riñón, aclarar el Calor vacío de Corazón y calmar el Shen (Jiao Tong Xin Shen).',
        puntos: 'C7 (Shenmen), C6 (Yinxi), MC6 (Neiguan), R3 (Taixi), R6 (Zhaohai), B6 (Sanyinjiao), RM15 (Jiuwei)',
        rules: [
          { when: hasArr(s.toraxResp, 'Palpitaciones'), weight: 3.4, core: true, label: 'Palpitaciones' },
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 2.6, core: true, label: 'Ansiedad e intranquilidad mental' },
          { when: hasArr(s.sueno, 'Inquieto, no duerme') || hasArr(s.sueno, 'Despierta fácil') || hasArr(s.sueno, 'No puede volver a dormir'), weight: 3.2, core: true, label: 'Insomnio con despertares e inquietud' },
          { when: hasArr(s.sudor, 'De noche'), weight: 2.8, core: true, label: 'Sudoración nocturna' },
          { when: hasArr(s.oidos, 'Tinnitus') || hasArr(s.constitucional, 'Debilidad lumbar/rodillas'), weight: 2.4, core: true, label: 'Tinnitus o debilidad lumbar (eje Riñón)' },
          { when: hasArr(s.frioCalorDetalles, 'Calor arriba / Frío abajo') || hasArr(s.frioCalorDetalles, 'Bochornos / Sofocos'), weight: 3.4, core: true, label: 'Calor superior / bochornos con frío inferior' },
          { when: lp.lenguaColor === 'Punta roja', weight: 3.4, core: true, source: 'lengua', label: 'Lengua con punta roja (Corazón)' },
          { when: posMatch('izqCun', ['zang'], ['calor', 'superficial']) && posMatch('izqChi', ['zang'], ['filiforme', 'debil']), weight: 4.2, core: true, source: 'pulso', label: 'Cun Izq. (Corazón) en exceso + Chi Izq. (Riñón Yin) débil/filiforme' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme') && lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.8, source: 'pulso', label: 'Pulso Filiforme y Rápido' }
        ]
      },
      {
        id: 'xin_pi_liang_xu',
        nombre: 'Deficiencia Conjunta de Corazón y Bazo',
        pinyin: 'Xin Pi Liang Xu',
        organo: 'Corazón + Bazo',
        refMax: 17,
        resumen: 'Deficiencia de Qi de Bazo que no genera suficiente Sangre para nutrir el Corazón y albergar el Shen.',
        principio: 'Tonificar el Qi de Bazo, nutrir la Sangre de Corazón y calmar la mente (Bu Yi Xin Pi).',
        puntos: 'C7 (Shenmen), MC6 (Neiguan), E36 (Zusanli), B6 (Sanyinjiao), V15 (Xinshu), V20 (Pishu), RM12',
        rules: [
          { when: hasArr(s.toraxResp, 'Palpitaciones'), weight: 3.2, core: true, label: 'Palpitaciones leves/frecuentes' },
          { when: hasArr(s.sueno, 'Dificultad p/dormir'), weight: 3.2, core: true, label: 'Insomnio de conciliación (cuesta dormirse)' },
          { when: hasArr(s.sueno, 'Mala memoria / Niebla mental'), weight: 2.8, core: true, label: 'Mala memoria / falta de concentración' },
          { when: hasArr(s.emociones, 'Preocupación excesiva') || hasArr(s.emociones, 'Ansiedad'), weight: 2.8, core: true, label: 'Preocupación excesiva / Ansiedad' },
          { when: hasArr(s.apetito, 'Poco'), weight: 2.4, core: true, label: 'Poco apetito' },
          { when: hasArr(s.heces, 'Blandas') || hasArr(s.heces, 'Pastosas'), weight: 2, label: 'Heces blandas o pastosas' },
          { when: hasArr(s.energiaHorario, 'Durante todo el día') || s.energiaDescanso === 'Mejora', weight: 2, label: 'Fatiga generalizada que mejora al reposar' },
          { when: lp.lenguaColor === 'Pálida', weight: 2.6, core: true, source: 'lengua', label: 'Lengua pálida' },
          { when: posMatch('izqCun', ['zang'], ['debil', 'filiforme']) || posMatch('derGuan', ['zang'], ['debil']), weight: 3, core: true, source: 'pulso', label: 'Cun Izq. (Corazón) o Guan Der. (Bazo) Débil / Filiforme' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme') || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.4, source: 'pulso', label: 'Pulso Filiforme o Débil' }
        ]
      },
      {
        id: 'xin_huo_kang_sheng',
        nombre: 'Exceso de Fuego de Corazón',
        pinyin: 'Xin Huo Kang Sheng',
        organo: 'Corazón / ID',
        refMax: 16,
        resumen: 'Calor pleno en Corazón que agita gravemente el Shen y puede transmitirse al Intestino Delgado / Vejiga.',
        principio: 'Drenar el Fuego de Corazón, aclarar el Calor y calmar el Espíritu (Qing Xin Xie Huo).',
        puntos: 'C8 (Shaofu), C7 (Shenmen), MC8 (Laogong), MC7 (Daling), RM15 (Jiuwei), B6 (Sanyinjiao)',
        rules: [
          { when: hasArr(s.toraxResp, 'Palpitaciones'), weight: 3, core: true, label: 'Palpitaciones intensas' },
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 2.2, core: true, label: 'Ansiedad / agitación mental' },
          { when: hasArr(s.sueno, 'Inquieto, no duerme') || hasArr(s.sueno, 'Inquieto, pesadillas'), weight: 3, core: true, label: 'Insomnio severo o pesadillas vívidas' },
          { when: hasArr(s.bocaEstomago, 'Boca amarga') || hasArr(s.saborPref, 'Amargo'), weight: 2, label: 'Boca amarga matinal' },
          { when: hasArr(s.bocaEstomago, 'Aftas / Encías sangrantes'), weight: 3, core: true, label: 'Aftas o úlceras bucales/linguales dolorosas' },
          { when: s.frioCalor === 'Calor', weight: 2, label: 'Sensación de Calor' },
          { when: hasArr(s.orina, 'Con dolor') || hasArr(s.orina, 'Escasa'), weight: 2.4, label: 'Orina oscura o con ardor (paso a ID)' },
          { when: lp.lenguaColor === 'Punta roja' || lp.lenguaColor === 'Roja', weight: 3.4, core: true, source: 'lengua', label: 'Lengua roja / punta roja intensa' },
          { when: posMatch('izqCun', ['zang', 'fu'], ['calor']), weight: 3.4, core: true, source: 'pulso', label: 'Cun Izq. (Corazón / ID) Fuerte y Rápido' },
          { when: lp.pulsoVelocidad === 'Rápido (Shuo)' && hasArr(lp.pulsoPatologico, 'Rebosante'), weight: 3, source: 'pulso', label: 'Pulso Rápido y Rebosante' }
        ]
      },
      {
        id: 'fei_qi_xu',
        nombre: 'Deficiencia de Qi de Pulmón (y Wei Qi)',
        pinyin: 'Fei Qi Xu',
        organo: 'Pulmón',
        refMax: 16,
        resumen: 'Debilidad del Qi de Pulmón y del Qi Defensivo (Wei Qi) que regula la respiración y la apertura de los poros.',
        principio: 'Tonificar el Qi de Pulmón y consolidar la superficie / Wei Qi (Bu Fei Gu Biao).',
        puntos: 'P9 (Taiyuan), P7 (Lieque), V13 (Feishu), E36 (Zusanli), RM6 (Qihai), RM17 (Danzhong)',
        rules: [
          { when: hasArr(s.toraxResp, 'Disnea'), weight: 3.2, core: true, label: 'Falta de aire / Disnea de esfuerzo' },
          { when: hasArr(s.toraxResp, 'Voz débil'), weight: 3, core: true, label: 'Voz débil / deseo de no hablar' },
          { when: hasArr(s.sudor, 'De día') || hasArr(s.sudor, 'En reposo'), weight: 3.2, core: true, label: 'Sudoración espontánea diurna o en reposo' },
          { when: hasArr(s.toraxResp, 'Resfríos frecuentes') || hasArr(s.toraxResp, 'Rinitis / Rinorrea clara'), weight: 3.2, core: true, label: 'Resfríos frecuentes o rinitis alérgica (Wei Qi débil)' },
          { when: hasArr(s.constitucional, 'Edema facial/manos'), weight: 2, label: 'Edema facial / manos (Jiao Superior)' },
          { when: hasArr(s.emociones, 'Pena'), weight: 2.8, core: true, label: 'Emoción de Pena / Tristeza' },
          { when: hasArr(s.energiaHorario, 'En la mañana') || hasArr(s.energiaHorario, 'Durante todo el día'), weight: 2, label: 'Bajo nivel de energía vital' },
          { when: lp.lenguaColor === 'Pálida', weight: 2, source: 'lengua', label: 'Lengua pálida' },
          { when: posMatch('derCun', ['zang'], ['debil']), weight: 3.4, core: true, source: 'pulso', label: 'Cun Der. (Zang Pulmón) Débil / Vacío' },
          { when: lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.2, source: 'pulso', label: 'Pulso Débil en Cun' }
        ]
      },
      {
        id: 'fei_yin_xu',
        nombre: 'Deficiencia de Yin de Pulmón',
        pinyin: 'Fei Yin Xu',
        organo: 'Pulmón',
        refMax: 15,
        resumen: 'Insuficiencia de líquidos y Yin pulmonar con tos seca, sequedad en vías altas y posible Calor vacío.',
        principio: 'Nutrir el Yin de Pulmón, humedecer la Sequedad y aclarar el Calor vacío (Yang Yin Run Fei).',
        puntos: 'P9 (Taiyuan), P7 (Lieque) + R6 (Zhaohai), V13 (Feishu), V43 (Gaohuangshu), RM12 (Zhongwan)',
        rules: [
          { when: hasArr(s.toraxResp, 'Tos seca'), weight: 3.8, core: true, label: 'Tos seca o con escasa mucosidad' },
          { when: hasArr(s.emociones, 'Pena'), weight: 2.5, core: true, label: 'Pena / Tristeza mantenida' },
          { when: hasArr(s.sed, 'Boca seca') || hasArr(s.sed, 'Beber a sorbos'), weight: 2.5, core: true, label: 'Sequedad de boca/garganta, bebe a sorbos' },
          { when: hasArr(s.sudor, 'De noche') || hasArr(s.frioCalorDetalles, 'Bochornos / Sofocos') || hasArr(s.frioCalorDetalles, 'Calor en 5 centros'), weight: 2.6, label: 'Sudoración nocturna o calor en 5 centros' },
          { when: hasArr(s.constitucional, 'Piel seca / Picazón'), weight: 2.2, label: 'Sequedad de piel (Pulmón gobierna la piel)' },
          { when: lp.lenguaLubricacion === 'Seca' || hasArr(lp.lenguaForma, 'Agrietada'), weight: 2.6, source: 'lengua', label: 'Lengua seca o agrietada en zona anterior' },
          { when: posMatch('derCun', ['zang'], ['filiforme', 'superficial']), weight: 3, core: true, source: 'pulso', label: 'Cun Der. (Zang Pulmón) Filiforme / Flotante-vacío' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2.2, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      },
      {
        id: 'shao_yang',
        nombre: 'Síndrome Shao Yang (Desarmonía Medio-Exterior / Medio-Interior)',
        pinyin: 'Shao Yang Zheng',
        organo: 'VB / San Jiao',
        refMax: 15,
        resumen: 'Factor patógeno atrapado en la bisagra Shao Yang entre el Exterior y el Interior.',
        principio: 'Armonizar y despejar Shao Yang (He Jie Shao Yang).',
        puntos: 'SJ5 (Waiguan), VB41 (Zulinqi), VB34 (Yanglingquan), MC6 (Neiguan)',
        rules: [
          { when: s.frioCalor === 'Calor y frío', weight: 4.8, core: true, label: 'Alternancia de escalofríos y calor (signo cardinal)' },
          { when: hasArr(s.bocaEstomago, 'Boca amarga') || hasArr(s.saborPref, 'Amargo'), weight: 2.8, core: true, label: 'Boca amarga' },
          { when: hasArr(s.cefalea, 'Sienes / Hemicránea'), weight: 2.6, core: true, label: 'Cefalea en sienes / lateral (Shao Yang)' },
          { when: hasArr(s.sed, 'Boca seca') || hasArr(s.bocaEstomago, 'Náuseas'), weight: 2, label: 'Garganta seca o náuseas' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2, label: 'Mareo / visión borrosa' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 2.6, core: true, source: 'pulso', label: 'Pulso de Cuerda (Xian)' }
        ]
      },
      {
        id: 'xue_yu',
        nombre: 'Estasis de Sangre (Xue Yu)',
        pinyin: 'Xue Yu Zheng',
        organo: 'Sangre (Xue) / Hígado',
        refMax: 15,
        resumen: 'Estancamiento de la circulación de la Sangre con dolor fijo/punzante o coágulos oscuros.',
        principio: 'Avivar la Sangre, disolver la Estasis y aliviar el dolor (Huo Xue Hua Yu Zhi Tong).',
        puntos: 'B10 (Xuehai), B6 (Sanyinjiao), V17 (Geshu), H3 (Taichong), IG4 (Hegu), B8 (Diji)',
        rules: [
          { when: hasArr(s.menstColor, 'Morado y coágulos'), weight: 4, core: true, label: 'Menstruación oscura/morada con coágulos' },
          { when: hasArr(s.menstOtros, 'Dismenorrea'), weight: 2.6, core: true, label: 'Dismenorrea' },
          { when: hasArr(s.toraxResp, 'Opresión torácica') && hasPinType('agudo'), weight: 2.2, label: 'Dolor/opresión punzante localizada' },
          { when: hasPinType('agudo'), weight: 2.5, core: true, source: 'dolor', label: 'Dolor agudo / punzante localizado en mapa' },
          { when: lp.lenguaColor === 'Púrpura / Violácea' || lp.lenguaColor === 'Azulada / Cianótica', weight: 4.2, core: true, source: 'lengua', label: 'Lengua púrpura, violácea o azulada' },
          { when: hasArr(lp.venasSublinguales, 'Oscuras / Violáceas') || hasArr(lp.lenguaForma, 'Manchas púrpuras'), weight: 4, core: true, source: 'lengua', label: 'Venas sublinguales oscuras/violáceas o manchas púrpuras' },
          { when: hasArr(lp.pulsoPatologico, 'Rugoso/Áspero') || lp.pulsoRitmo === 'Anudado (Jie)', weight: 3.4, core: true, source: 'pulso', label: 'Pulso Rugoso (Se) o Anudado' }
        ]
      },
      {
        id: 'pang_guang_shi_re',
        nombre: 'Calor – Humedad en Vejiga / Jiao Inferior',
        pinyin: 'Pang Guang Shi Re / Xia Jiao Shi Re',
        organo: 'Vejiga / Jiao Inferior',
        refMax: 15,
        resumen: 'Acumulación de Calor-Humedad en el Jiao Inferior que altera la micción o genera flujo denso.',
        principio: 'Aclarar el Calor, drenar la Humedad y permeabilizar el Jiao Inferior (Qing Re Li Shi).',
        puntos: 'B9 (Yinlingquan), B6 (Sanyinjiao), RM3 (Zhongji), V28 (Pangguangshu), V66 (Tonggu)',
        rules: [
          { when: hasArr(s.orina, 'Con dolor'), weight: 4, core: true, label: 'Micción con dolor o ardor' },
          { when: hasArr(s.orina, 'Frecuente') && hasArr(s.orina, 'Escasa'), weight: 3.4, core: true, label: 'Polaquiuria (frecuente y escasa)' },
          { when: hasArr(s.menstOtros, 'Leucorrea amarilla/densa'), weight: 3.2, core: true, label: 'Leucorrea amarilla/densa' },
          { when: hasArr(s.orina, 'Dificultad') || hasArr(s.orina, 'Suspensión') || hasArr(s.orina, 'Goteo'), weight: 2.4, label: 'Dificultad miccional / goteo' },
          { when: (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') && (hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa')), weight: 3.2, core: true, source: 'lengua', label: 'Saburra amarilla y grasosa/pegajosa' },
          { when: posMatch('izqChi', ['fu'], ['calor', 'resbaladizo']), weight: 3.4, core: true, source: 'pulso', label: 'Chi Izq. (Fu Vejiga) Rápido / Resbaladizo' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo') && lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.8, source: 'pulso', label: 'Pulso Resbaladizo y Rápido' }
        ]
      },
      {
        id: 'gan_dan_shi_re',
        nombre: 'Calor – Humedad en Hígado y Vesícula Biliar',
        pinyin: 'Gan Dan Shi Re',
        organo: 'Hígado / VB',
        refMax: 16,
        resumen: 'Obstrucción de Hígado y Vesícula Biliar por Calor y Humedad en el Jiao Medio/Inferior.',
        principio: 'Aclarar el Calor y drenar la Humedad de Hígado y Vesícula Biliar (Qing Li Gan Dan Shi Re).',
        puntos: 'VB34 (Yanglingquan), VB24 (Riyue), H14 (Qimen), B9 (Yinlingquan), H2 (Xingjian), SJ6 (Zhigou)',
        rules: [
          { when: hasArr(s.bocaEstomago, 'Boca amarga') && hasArr(s.bocaEstomago, 'Boca pastosa'), weight: 3.6, core: true, label: 'Boca amarga y pastosa' },
          { when: hasArr(s.bocaEstomago, 'Boca amarga'), weight: 2.4, core: true, label: 'Boca amarga al despertar' },
          { when: hasArr(s.apetito, 'Pesadez') && hasArr(s.apetito, 'Distensión'), weight: 2.8, core: true, label: 'Pesadez y distensión' },
          { when: hasArr(s.menstOtros, 'Leucorrea amarilla/densa'), weight: 2.6, label: 'Leucorrea amarilla/densa' },
          { when: hasArr(s.bocaEstomago, 'Náuseas'), weight: 1.8, label: 'Náuseas ante grasas' },
          { when: (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') && (hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa')), weight: 3.6, core: true, source: 'lengua', label: 'Saburra amarilla grasosa/pegajosa' },
          { when: posMatch('izqGuan', ['fu', 'zang'], ['resbaladizo', 'calor']), weight: 3.2, core: true, source: 'pulso', label: 'Guan Izq. (VB / Hígado) Resbaladizo / Calor' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo') && hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 3.4, core: true, source: 'pulso', label: 'Pulso de Cuerda y Resbaladizo' }
        ]
      }
    ];
  }

  return {
    analyzeRecord
  };
})();
