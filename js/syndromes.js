/**
 * Motor Clínico de Diferenciación de Síndromes en Medicina Tradicional China (Bian Zheng)
 * Basado en los criterios clásicos de Zang-Fu, Sustancias Vitales y Ocho Principios (G. Maciocia).
 * Cruza en tiempo real: 3. Síntomas + 2. Lengua y Pulso + 4. Carácter del dolor.
 */
window.TcmSyndromeEngine = (function () {
  /**
   * Evalúa el estado completo de la ficha y devuelve:
   * - totalSignals: número total de signos/síntomas clínicos marcados
   * - eightPrinciples: balance de Ocho Principios (Frío/Calor, Xu/Shi, factores patógenos)
   * - topSyndromes: lista ordenada de síndromes compatibles con evidencia detallada
   */
  function analyzeRecord(record) {
    const lp = record?.lenguaPulso || {};
    const s = record?.sintomas || {};
    const zd = record?.zonasDolor || {};

    const hasArr = (arr, val) => Array.isArray(arr) && arr.includes(val);
    const hasPinType = (type) =>
      Array.isArray(zd?.mapaCorporal?.pins) && zd.mapaCorporal.pins.some((p) => p.type === type);

    // Conteo de señales activas para saber si hay datos suficientes
    const totalSignals = countActiveSignals(lp, s, zd);
    if (totalSignals === 0) {
      return {
        totalSignals: 0,
        eightPrinciples: null,
        topSyndromes: []
      };
    }

    // ==================== 1. OCHO PRINCIPIOS (BA GANG) ====================
    const eightPrinciples = computeEightPrinciples(lp, s, zd, hasArr, hasPinType);

    // ==================== 2. SÍNDROMES ZANG-FU Y SUSTANCIAS ====================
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

      // Se requiere al menos 2 hallazgos compatibles (o 1 hallazgo patognomónico fuerte >= 4 pts + otro)
      // y superar el umbral mínimo clínico para evitar falsos positivos con 1 solo clic aislado.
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
    const addIf = (v) => {
      if (Array.isArray(v)) count += v.length;
      else if (v && v !== 'Normal' && v !== 'Normal (Moderado)' && v !== 'Regular' && v !== 'Moderada' && v !== 'Rosada pálida (Normal)' && v !== 'Delgada (Normal)' && v !== 'Sin dolor') {
        count += 1;
      }
    };

    Object.values(s).forEach(addIf);
    addIf(lp.lenguaColor);
    addIf(lp.lenguaForma);
    addIf(lp.lenguaLubricacion);
    addIf(lp.lenguaMovimiento);
    addIf(lp.saburraColor);
    addIf(lp.saburraEspesor);
    addIf(lp.saburraNaturaleza);
    addIf(lp.pulsoVelocidad);
    addIf(lp.pulsoProfundidad);
    addIf(lp.pulsoFuerza);
    addIf(lp.pulsoRitmo);
    addIf(lp.pulsoPatologico);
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
    if (hasArr(s.sedTemp, 'Calientes')) coldPts += 2;
    if (hasArr(s.sedTemp, 'Fríos')) heatPts += 2;
    if (hasArr(s.sed, 'Ausencia') || hasArr(s.sed, 'Poca')) coldPts += 1.5;
    if (hasArr(s.sed, 'Insaciable') || hasArr(s.sed, 'Boca seca')) heatPts += 1.5;
    if (hasArr(s.orina, 'Abundante')) coldPts += 1.5;
    if (hasArr(s.orina, 'Escasa') || hasArr(s.orina, 'Con dolor')) heatPts += 1.5;
    if (hasArr(s.heces, 'No digeridas') || hasArr(s.heces, 'Diarrea')) coldPts += 1;
    if (hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Duras') || hasArr(s.heces, 'Olor fuerte')) heatPts += 1.5;
    if (lp.lenguaColor === 'Pálida' || lp.lenguaColor === 'Azulada / Cianótica') coldPts += 2;
    if (['Roja', 'Roja oscura / Carmesí', 'Punta roja', 'Bordes rojos'].includes(lp.lenguaColor)) heatPts += 2.5;
    if (lp.saburraColor === 'Blanca') coldPts += 1;
    if (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') heatPts += 2;
    if (lp.pulsoVelocidad === 'Lento (Chi)') coldPts += 2;
    if (lp.pulsoVelocidad === 'Rápido (Shuo)') heatPts += 2;
    if (hasPinType('parestesia')) coldPts += 1;

    // Deficiencia (Xu) vs Exceso (Shi)
    if (s.energiaDescanso === 'Mejora') xuPts += 2;
    if (s.energiaDescanso === 'Empeora') shiPts += 2;
    if (Array.isArray(s.energiaHorario) && s.energiaHorario.length > 0) xuPts += 1.5;
    if (hasArr(s.sudor, 'En reposo') || hasArr(s.sudor, 'De noche')) xuPts += 2;
    if (hasArr(s.apetito, 'Poco')) xuPts += 1;
    if (hasArr(s.apetito, 'Distensión') || hasArr(s.apetito, 'Pesadez')) shiPts += 1.5;
    if (lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Débil') || hasArr(lp.pulsoPatologico, 'Filiforme')) xuPts += 2.5;
    if (lp.pulsoFuerza === 'Fuerte / Exceso (Shi)' || hasArr(lp.pulsoPatologico, 'Rebosante') || hasArr(lp.pulsoPatologico, 'De Cuerda') || hasArr(lp.pulsoPatologico, 'Tenso')) shiPts += 2.5;
    if (hasArr(lp.lenguaForma, 'Dentada') || hasArr(lp.lenguaForma, 'Delgada') || lp.saburraColor === 'Sin saburra (Pelada)') xuPts += 2;
    if (lp.saburraEspesor === 'Espesa / Gruesa') shiPts += 2;

    // Factores patógenos asociados
    if (
      hasArr(s.apetito, 'Pesadez') ||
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
      hasArr(s.emociones, 'Frustración') ||
      hasArr(s.emociones, 'Rabia') ||
      hasArr(s.menstOtros, 'SPM') ||
      hasArr(lp.pulsoPatologico, 'De Cuerda')
    ) {
      pathogens.add('Estancamiento de Qi');
    }
    if (
      hasArr(s.menstColor, 'Morado y coágulos') ||
      lp.lenguaColor === 'Púrpura / Violácea' ||
      hasArr(lp.pulsoPatologico, 'Rugoso/Áspero') ||
      hasPinType('agudo')
    ) {
      pathogens.add('Estasis de Sangre (Xue)');
    }
    if (
      lp.lenguaLubricacion === 'Seca' ||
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
    else if (xuPts >= 2.5 && shiPts >= 2.5) natureLabel = 'Cuadro Mixto: Deficiencia de raíz + Exceso/Estancamiento (Ben Xu Biao Shi)';

    return {
      thermalLabel,
      natureLabel,
      pathogens: Array.from(pathogens)
    };
  }

  function buildSyndromeCatalog(lp, s, zd, hasArr, hasPinType) {
    return [
      {
        id: 'gan_qi_yu',
        nombre: 'Estancamiento de Qi de Hígado',
        pinyin: 'Gan Qi Yu Jie',
        organo: 'Hígado / VB',
        refMax: 16,
        resumen: 'Bloqueo de la libre circulación del Qi por tensión emocional, estrés o frustración sostenida.',
        principio: 'Movilizar el Qi de Hígado, desbloquear el mecanismo del Qi y armonizar las emociones (Shu Gan Li Qi).',
        puntos: 'H3 (Taichong), IG4 (Hegu), SJ6 (Zhigou), MC6 (Neiguan), VB34 (Yanglingquan), H14 (Qimen)',
        rules: [
          { when: hasArr(s.emociones, 'Frustración'), weight: 3, core: true, label: 'Frustración' },
          { when: hasArr(s.emociones, 'Rabia'), weight: 2.8, core: true, label: 'Rabia / Irritabilidad' },
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 1.5, label: 'Ansiedad tensional' },
          { when: hasArr(s.apetito, 'Distensión'), weight: 3, core: true, label: 'Distensión epigástrica/abdominal' },
          { when: hasArr(s.menstCiclo, 'Irregular'), weight: 2.5, core: true, label: 'Ciclo menstrual irregular' },
          { when: hasArr(s.menstOtros, 'SPM'), weight: 2.8, core: true, label: 'Síndrome premenstrual (SPM)' },
          { when: hasArr(s.menstOtros, 'Dismenorrea'), weight: 2, label: 'Dismenorrea' },
          { when: s.energiaDescanso === 'Empeora', weight: 2, label: 'Cansancio que no alivia con reposo' },
          { when: hasArr(s.saborPref, 'Ácido'), weight: 1.2, label: 'Afinidad por sabor ácido (Madera)' },
          { when: lp.lenguaColor === 'Bordes rojos', weight: 2.8, core: true, source: 'lengua', label: 'Lengua con bordes rojos' },
          { when: Boolean(lp.zonaBordes), weight: 1.8, source: 'lengua', label: 'Hallazgos en bordes linguales (H/VB)' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 3.5, core: true, source: 'pulso', label: 'Pulso de Cuerda (Xian)' }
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
          { when: hasArr(s.emociones, 'Frustración') || hasArr(s.emociones, 'Rabia'), weight: 2.8, core: true, label: 'Irritabilidad / Frustración' },
          { when: hasArr(s.emociones, 'Preocupación excesiva'), weight: 2, label: 'Preocupación / Rumia' },
          { when: hasArr(s.apetito, 'Distensión'), weight: 3, core: true, label: 'Distensión abdominal' },
          { when: hasArr(s.apetito, 'Poco'), weight: 2, label: 'Poco apetito' },
          { when: (hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'Blandas') || hasArr(s.heces, 'Pastosas')) && hasArr(s.heces, 'Estreñimiento'), weight: 3.5, core: true, label: 'Alternancia diarrea / estreñimiento' },
          { when: hasArr(s.heces, 'Pastosas') || hasArr(s.heces, 'Blandas'), weight: 2.2, core: true, label: 'Heces blandas o pastosas' },
          { when: s.energiaComidas === 'Empeora', weight: 2, label: 'Energía empeora tras las comidas' },
          { when: hasArr(lp.lenguaForma, 'Dentada') && lp.lenguaColor === 'Bordes rojos', weight: 3.5, core: true, source: 'lengua', label: 'Lengua dentada con bordes rojos' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 2.5, source: 'pulso', label: 'Pulso de Cuerda' }
        ]
      },
      {
        id: 'gan_huo_shang_yan',
        nombre: 'Ascenso de Fuego de Hígado',
        pinyin: 'Gan Huo Shang Yan',
        organo: 'Hígado / VB',
        refMax: 17,
        resumen: 'Calor pleno que asciende a la cabeza y agita la Sangre y el Shen.',
        principio: 'Drenar el Fuego de Hígado, aclarar el Calor y calmar la mente (Xie Gan Huo).',
        puntos: 'H2 (Xingjian), H3 (Taichong), VB20 (Fengchi), Taiyang, VB13 (Benshen), B6 (Sanyinjiao)',
        rules: [
          { when: s.frioCalor === 'Calor', weight: 2.5, core: true, label: 'Sensación de Calor' },
          { when: hasArr(s.emociones, 'Rabia'), weight: 3, core: true, label: 'Rabia / Irritabilidad marcada' },
          { when: hasArr(s.ojos, 'Rojos'), weight: 3.2, core: true, label: 'Ojos rojos' },
          { when: hasArr(s.oidos, 'Tinnitus'), weight: 2.2, label: 'Tinnitus agudo' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2, label: 'Vértigo / Mareos' },
          { when: hasArr(s.sueno, 'Inquieto, pesadillas'), weight: 2.5, label: 'Sueño inquieto con pesadillas' },
          { when: hasArr(s.saborPref, 'Amargo'), weight: 1.8, label: 'Sabor amargo' },
          { when: hasArr(s.heces, 'Estreñimiento') || hasArr(s.heces, 'Secas'), weight: 1.8, label: 'Estreñimiento con heces secas' },
          { when: hasArr(s.orina, 'Escasa'), weight: 1.5, label: 'Orina escasa/concentrada' },
          { when: hasArr(s.sedTemp, 'Fríos') || hasArr(s.sed, 'Insaciable'), weight: 1.8, label: 'Sed con preferencia por bebidas frías' },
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
        refMax: 15,
        resumen: 'Hiperactividad del Yang en la parte superior sobre una base de deficiencia de Yin o Sangre de Hígado/Riñón.',
        principio: 'Subyugar el Yang de Hígado y nutrir el Yin de Hígado y Riñón (Ping Gan Qian Yang).',
        puntos: 'H3 (Taichong), VB20 (Fengchi), IG4 (Hegu), SJ5 (Waiguan), B6 (Sanyinjiao), R3 (Taixi), H8 (Ququan)',
        rules: [
          { when: hasArr(s.ojos, 'Vértigo'), weight: 3, core: true, label: 'Vértigo / Mareos' },
          { when: hasArr(s.oidos, 'Tinnitus'), weight: 2.5, core: true, label: 'Tinnitus / Acúfenos' },
          { when: hasArr(s.emociones, 'Rabia') || hasArr(s.emociones, 'Frustración'), weight: 2.5, label: 'Irritabilidad / Tensión' },
          { when: hasArr(s.ojos, 'Secos') || hasArr(s.ojos, 'Visión borrosa'), weight: 2, label: 'Ojos secos o visión borrosa' },
          { when: hasArr(s.sueno, 'Despierta fácil') || hasArr(s.sueno, 'Dificultad p/dormir'), weight: 1.8, label: 'Insomnio / Sueño superficial' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Escasa', weight: 2.2, source: 'lengua', label: 'Saburra escasa o ausente' },
          { when: hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 2.8, core: true, source: 'pulso', label: 'Pulso de Cuerda' }
        ]
      },
      {
        id: 'gan_xue_xu',
        nombre: 'Deficiencia de Sangre de Hígado',
        pinyin: 'Gan Xue Xu',
        organo: 'Hígado',
        refMax: 15,
        resumen: 'Insuficiencia de Xue de Hígado para nutrir ojos, tendones, útero y enraizar el Hun.',
        principio: 'Nutrir la Sangre de Hígado y tonificar el Bazo para generar Xue (Bu Gan Yang Xue).',
        puntos: 'H8 (Ququan), E36 (Zusanli), B6 (Sanyinjiao), V17 (Geshu), V18 (Ganshu), V20 (Pishu), RM4 (Guanyuan)',
        rules: [
          { when: hasArr(s.ojos, 'Visión borrosa'), weight: 3, core: true, label: 'Visión borrosa' },
          { when: hasArr(s.ojos, 'Secos'), weight: 2.6, core: true, label: 'Ojos secos' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2.2, label: 'Mareos posturales' },
          { when: hasArr(s.menstCantidad, 'Hipomenorrea') || hasArr(s.menstCantidad, 'Amenorrea'), weight: 3, core: true, label: 'Hipomenorrea / Amenorrea' },
          { when: hasArr(s.menstCiclo, 'Retrasada'), weight: 2.2, label: 'Ciclo menstrual retrasado' },
          { when: hasArr(s.menstColor, 'Pálido y fino'), weight: 2.5, label: 'Sangre menstrual pálida y fluida' },
          { when: hasArr(s.sueno, 'Dificultad p/dormir') || hasArr(s.sueno, 'Inquieto, pesadillas'), weight: 1.8, label: 'Dificultad para conciliar sueño / ensueños' },
          { when: lp.lenguaColor === 'Pálida' && hasArr(lp.lenguaForma, 'Delgada'), weight: 3.5, core: true, source: 'lengua', label: 'Lengua pálida y delgada' },
          { when: lp.lenguaColor === 'Pálida', weight: 2, source: 'lengua', label: 'Lengua pálida' },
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
          { when: s.energiaComidas === 'Empeora', weight: 3, core: true, label: 'Somnolencia / baja energía tras comer' },
          { when: s.energiaDescanso === 'Mejora', weight: 1.8, label: 'Energía mejora con el descanso' },
          { when: hasArr(s.energiaHorario, 'En la mañana') || hasArr(s.energiaHorario, 'Durante todo el día'), weight: 2.2, label: 'Baja energía matinal o continua' },
          { when: hasArr(s.emociones, 'Preocupación excesiva'), weight: 2, label: 'Preocupación / pensamiento excesivo' },
          { when: hasArr(s.saborPref, 'Dulce'), weight: 1.8, label: 'Preferencia por sabor dulce' },
          { when: hasArr(lp.lenguaForma, 'Dentada'), weight: 3.4, core: true, source: 'lengua', label: 'Lengua con marcas dentales' },
          { when: lp.lenguaColor === 'Pálida' || hasArr(lp.lenguaForma, 'Hinchada/Obesa'), weight: 2, source: 'lengua', label: 'Lengua pálida o hinchada' },
          { when: lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.5, source: 'pulso', label: 'Pulso Débil / Vacío' }
        ]
      },
      {
        id: 'pi_yang_xu',
        nombre: 'Deficiencia de Yang de Bazo',
        pinyin: 'Pi Yang Xu',
        organo: 'Bazo / Estómago',
        refMax: 17,
        resumen: 'Deficiencia del Qi de Bazo con Frío interno que impide calentar y transformar alimentos y líquidos.',
        principio: 'Calentar y tonificar el Yang de Bazo (Wen Zhong Jian Pi) — ideal complementar con Moxibustión.',
        puntos: 'E36 (Zusanli), B3 (Taibai), RM12 (Zhongwan), B9 (Yinlingquan), V20 (Pishu), RM4 (Guanyuan) + Moxa',
        rules: [
          { when: s.frioCalor === 'Frío', weight: 3, core: true, label: 'Sensación de Frío' },
          { when: hasArr(s.sedTemp, 'Calientes'), weight: 2.4, core: true, label: 'Preferencia por bebidas calientes' },
          { when: hasArr(s.sed, 'Ausencia') || hasArr(s.sed, 'Poca'), weight: 1.8, label: 'Ausencia o poca sed' },
          { when: hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'No digeridas'), weight: 3.2, core: true, label: 'Diarrea o alimentos no digeridos en heces' },
          { when: hasArr(s.apetito, 'Poco') || hasArr(s.apetito, 'Distensión'), weight: 2, label: 'Poco apetito / distensión fría' },
          { when: hasArr(s.energiaHorario, 'Durante todo el día'), weight: 1.8, label: 'Cansancio durante todo el día' },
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
        refMax: 16,
        resumen: 'Acumulación de Humedad o Flema que entorpece el ascenso del Yang claro y genera pesadez.',
        principio: 'Resolver la Humedad y transformar la Flema, activar el Bazo y armonizar el Centro (Hua Shi He Wei).',
        puntos: 'B9 (Yinlingquan), E40 (Fenglong), RM12 (Zhongwan), RM9 (Shuifen), B6 (Sanyinjiao), E36 (Zusanli), MC6',
        rules: [
          { when: hasArr(s.apetito, 'Pesadez'), weight: 3.2, core: true, label: 'Sensación de pesadez digestiva/corporal' },
          { when: hasArr(s.sueno, 'Inquieto, pesadez'), weight: 2.8, core: true, label: 'Sueño pesado / letargo y embotamiento' },
          { when: hasArr(s.sed, 'Sed sin deseo') || hasArr(s.sed, 'Ausencia'), weight: 2.6, core: true, label: 'Sed sin deseo de beber o ausencia de sed' },
          { when: hasArr(s.heces, 'Pastosas'), weight: 2.8, core: true, label: 'Heces pastosas / adherentes' },
          { when: s.energiaComidas === 'Empeora', weight: 2, label: 'Pesadez/somnolencia postprandial' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 1.8, label: 'Mareo con pesadez cefálica' },
          { when: hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa'), weight: 3.5, core: true, source: 'lengua', label: 'Saburra grasosa o pegajosa' },
          { when: lp.saburraEspesor === 'Espesa / Gruesa', weight: 2.4, source: 'lengua', label: 'Saburra espesa' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo'), weight: 3.2, core: true, source: 'pulso', label: 'Pulso Resbaladizo (Hua)' }
        ]
      },
      {
        id: 'wei_re',
        nombre: 'Calor / Fuego de Estómago',
        pinyin: 'Wei Re / Wei Huo',
        organo: 'Estómago',
        refMax: 15,
        resumen: 'Exceso de Calor en el Estómago que acelera la digestión y consume los líquidos.',
        principio: 'Aclarar el Calor de Estómago, drenar el Fuego y proteger los líquidos (Qing Wei Xie Huo).',
        puntos: 'E44 (Neiting), E34 (Liangqiu), RM12 (Zhongwan), IG11 (Quchi), IG4 (Hegu), E25 (Tianshu)',
        rules: [
          { when: hasArr(s.apetito, 'Mucho') || hasArr(s.apetito, 'Hambre con apetito'), weight: 3.4, core: true, label: 'Hambre excesiva / apetito voraz' },
          { when: hasArr(s.sed, 'Insaciable'), weight: 3, core: true, label: 'Sed intensa / insaciable' },
          { when: hasArr(s.sedTemp, 'Fríos'), weight: 2.6, core: true, label: 'Preferencia por bebidas frías' },
          { when: s.frioCalor === 'Calor', weight: 2, label: 'Sensación de Calor' },
          { when: hasArr(s.heces, 'Estreñimiento') || hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Olor fuerte'), weight: 2.2, label: 'Estreñimiento / heces secas o fétidas' },
          { when: lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura', weight: 2.6, source: 'lengua', label: 'Saburra amarilla' },
          { when: hasArr(lp.pulsoPatologico, 'Rebosante') || lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.4, source: 'pulso', label: 'Pulso Rebosante o Rápido' }
        ]
      },
      {
        id: 'wei_yin_xu',
        nombre: 'Deficiencia de Yin de Estómago',
        pinyin: 'Wei Yin Xu',
        organo: 'Estómago',
        refMax: 15,
        resumen: 'Agotamiento de los Líquidos y el Yin del Estómago, generando sequedad y hambre paradójica sin deseo de comer.',
        principio: 'Nutrir el Yin de Estómago y regenerar los Líquidos Orgánicos (Yang Wei Sheng Jin).',
        puntos: 'RM12 (Zhongwan), E36 (Zusanli), B6 (Sanyinjiao), B3 (Taibai), R6 (Zhaohai)',
        rules: [
          { when: hasArr(s.apetito, 'Hambre sin apetito'), weight: 4.2, core: true, label: 'Hambre sin apetito (signo clave)' },
          { when: hasArr(s.sed, 'Boca seca'), weight: 2.5, core: true, label: 'Boca y garganta secas' },
          { when: hasArr(s.sed, 'Beber a sorbos'), weight: 3, core: true, label: 'Deseo de beber en pequeños sorbos' },
          { when: hasArr(s.heces, 'Secas') || hasArr(s.heces, 'Estreñimiento'), weight: 2, label: 'Heces secas por déficit de líquidos' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Geográfica / Parcheada', weight: 3.5, core: true, source: 'lengua', label: 'Lengua pelada o saburra geográfica' },
          { when: hasArr(lp.lenguaForma, 'Agrietada') || lp.lenguaLubricacion === 'Seca', weight: 2.4, source: 'lengua', label: 'Lengua seca o agrietada en el centro' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      },
      {
        id: 'shen_yin_xu',
        nombre: 'Deficiencia de Yin de Riñón',
        pinyin: 'Shen Yin Xu',
        organo: 'Riñón',
        refMax: 18,
        resumen: 'Insuficiencia de Yin y Esencia de Riñón, pudiendo generar Calor por Deficiencia vespertino/nocturno.',
        principio: 'Nutrir el Yin de Riñón y aclarar el Calor vacío si está presente (Zi Bu Shen Yin).',
        puntos: 'R3 (Taixi), R6 (Zhaohai), B6 (Sanyinjiao), RM4 (Guanyuan), R10 (Yingu), V23 (Shenshu)',
        rules: [
          { when: hasArr(s.sudor, 'De noche'), weight: 3.5, core: true, label: 'Sudoración nocturna' },
          { when: hasArr(s.sudor, 'Manos') && hasArr(s.sudor, 'Pies'), weight: 2.2, label: 'Calor/sudor en palmas y plantas (5 centros)' },
          { when: hasArr(s.oidos, 'Tinnitus') || hasArr(s.oidos, 'Pérdida Audición'), weight: 3, core: true, label: 'Tinnitus crónico o hipoacusia' },
          { when: hasArr(s.ojos, 'Vértigo') || hasArr(s.ojos, 'Secos'), weight: 2, label: 'Mareos u ojos secos' },
          { when: hasArr(s.sed, 'Boca seca') || hasArr(s.sed, 'Beber a sorbos'), weight: 2.2, label: 'Boca seca / beber a sorbos' },
          { when: hasArr(s.sueno, 'Despierta fácil') || hasArr(s.sueno, 'No puede volver a dormir'), weight: 2.2, label: 'Despertares nocturnos frecuentes' },
          { when: hasArr(s.energiaHorario, 'En la tarde-noche'), weight: 2, label: 'Agotamiento en la tarde-noche' },
          { when: hasArr(s.orina, 'Escasa') || hasArr(s.heces, 'Secas'), weight: 1.5, label: 'Orina escasa o heces secas' },
          { when: lp.lenguaColor === 'Roja' && (lp.saburraColor === 'Sin saburra (Pelada)' || lp.saburraEspesor === 'Escasa'), weight: 3.8, core: true, source: 'lengua', label: 'Lengua roja con saburra pelada/escasa' },
          { when: hasArr(lp.lenguaForma, 'Agrietada') || lp.lenguaLubricacion === 'Seca', weight: 2.2, source: 'lengua', label: 'Lengua seca o agrietada' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2.5, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      },
      {
        id: 'shen_yang_xu',
        nombre: 'Deficiencia de Yang de Riñón',
        pinyin: 'Shen Yang Xu',
        organo: 'Riñón',
        refMax: 18,
        resumen: 'Declive del Fuego de Mingmen que impide calentar el cuerpo, impulsar el Qi y metabolizar el Agua.',
        principio: 'Calentar y tonificar el Yang de Riñón y fortalecer el Mingmen (Wen Bu Shen Yang).',
        puntos: 'R3 (Taixi), R7 (Fuliu), V23 (Shenshu), DM4 (Mingmen), RM4 (Guanyuan), RM6 (Qihai) + Moxibustión',
        rules: [
          { when: s.frioCalor === 'Frío', weight: 3.2, core: true, label: 'Sensación marcada de Frío / aversión al frío' },
          { when: hasArr(s.orina, 'Abundante') || hasArr(s.orina, 'Frecuente'), weight: 3, core: true, label: 'Orina abundante o frecuente / nicturia' },
          { when: hasArr(s.orina, 'Incontinencia') || hasArr(s.orina, 'Goteo'), weight: 2.4, label: 'Incontinencia o goteo postmiccional' },
          { when: hasArr(s.emociones, 'Miedo'), weight: 2.4, label: 'Emoción de Miedo / inseguridad' },
          { when: hasArr(s.energiaHorario, 'Durante todo el día') || hasArr(s.energiaHorario, 'En la mañana'), weight: 2.2, label: 'Agotamiento profundo desde la mañana' },
          { when: hasArr(s.heces, 'Diarrea') || hasArr(s.heces, 'No digeridas'), weight: 2.4, label: 'Diarrea matinal / heces no digeridas' },
          { when: hasArr(s.oidos, 'Tinnitus') || hasArr(s.oidos, 'Pérdida Audición') || hasArr(s.oidos, 'Sordera'), weight: 2, label: 'Tinnitus / disminución auditiva' },
          { when: hasArr(s.sedTemp, 'Calientes'), weight: 1.8, label: 'Preferencia por bebidas calientes' },
          { when: lp.lenguaColor === 'Pálida' && (hasArr(lp.lenguaForma, 'Hinchada/Obesa') || lp.lenguaLubricacion === 'Muy Lubricada'), weight: 3.5, core: true, source: 'lengua', label: 'Lengua pálida, hinchada y húmeda' },
          { when: lp.pulsoProfundidad === 'Profundo / Hundido (Chen)' && (lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || lp.pulsoVelocidad === 'Lento (Chi)'), weight: 3.2, core: true, source: 'pulso', label: 'Pulso Profundo, Lento y Débil' }
        ]
      },
      {
        id: 'xin_shen_bu_jiao',
        nombre: 'Desarmonía Corazón – Riñón (Agua y Fuego no se comunican)',
        pinyin: 'Xin Shen Bu Jiao',
        organo: 'Corazón + Riñón',
        refMax: 16,
        resumen: 'El Agua de Riñón insuficiente no asciende para nutrir y moderar el Fuego de Corazón, perturbando el Shen.',
        principio: 'Nutrir el Yin de Riñón, aclarar el Calor vacío de Corazón y calmar el Shen (Jiao Tong Xin Shen).',
        puntos: 'C7 (Shenmen), C6 (Yinxi), MC6 (Neiguan), R3 (Taixi), R6 (Zhaohai), B6 (Sanyinjiao), RM15 (Jiuwei)',
        rules: [
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 2.8, core: true, label: 'Ansiedad e intranquilidad mental' },
          { when: hasArr(s.sueno, 'Inquieto, no duerme') || hasArr(s.sueno, 'Despierta fácil') || hasArr(s.sueno, 'No puede volver a dormir'), weight: 3.2, core: true, label: 'Insomnio con despertares e inquietud' },
          { when: hasArr(s.sudor, 'De noche'), weight: 2.8, core: true, label: 'Sudoración nocturna' },
          { when: hasArr(s.oidos, 'Tinnitus'), weight: 2.4, core: true, label: 'Tinnitus' },
          { when: hasArr(s.sed, 'Boca seca'), weight: 1.8, label: 'Boca y garganta secas' },
          { when: lp.lenguaColor === 'Punta roja', weight: 3.4, core: true, source: 'lengua', label: 'Lengua con punta roja (Corazón)' },
          { when: lp.saburraColor === 'Sin saburra (Pelada)' || hasArr(lp.lenguaForma, 'Agrietada'), weight: 2.4, source: 'lengua', label: 'Lengua pelada o con grieta central' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme') && lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.8, source: 'pulso', label: 'Pulso Filiforme y Rápido' }
        ]
      },
      {
        id: 'xin_pi_liang_xu',
        nombre: 'Deficiencia Conjunta de Corazón y Bazo',
        pinyin: 'Xin Pi Liang Xu',
        organo: 'Corazón + Bazo',
        refMax: 16,
        resumen: 'Deficiencia de Qi de Bazo que no genera suficiente Sangre para nutrir el Corazón y albergar el Shen.',
        principio: 'Tonificar el Qi de Bazo, nutrir la Sangre de Corazón y calmar la mente (Bu Yi Xin Pi).',
        puntos: 'C7 (Shenmen), MC6 (Neiguan), E36 (Zusanli), B6 (Sanyinjiao), V15 (Xinshu), V20 (Pishu), RM12',
        rules: [
          { when: hasArr(s.sueno, 'Dificultad p/dormir'), weight: 3.2, core: true, label: 'Insomnio de conciliación (cuesta dormirse)' },
          { when: hasArr(s.emociones, 'Preocupación excesiva') || hasArr(s.emociones, 'Ansiedad'), weight: 2.8, core: true, label: 'Preocupación excesiva / Ansiedad' },
          { when: hasArr(s.apetito, 'Poco'), weight: 2.4, core: true, label: 'Poco apetito' },
          { when: hasArr(s.heces, 'Blandas') || hasArr(s.heces, 'Pastosas'), weight: 2, label: 'Heces blandas o pastosas' },
          { when: hasArr(s.energiaHorario, 'Durante todo el día') || s.energiaDescanso === 'Mejora', weight: 2, label: 'Fatiga generalizada que mejora al reposar' },
          { when: (hasArr(s.menstCantidad, 'Hipermenorrea') || hasArr(s.menstCantidad, 'Metrorragia') || hasArr(s.menstCantidad, 'Hipomenorrea')) && hasArr(s.menstColor, 'Pálido y fino'), weight: 2.6, label: 'Alteración menstrual con sangre pálida y fina' },
          { when: lp.lenguaColor === 'Pálida', weight: 2.6, core: true, source: 'lengua', label: 'Lengua pálida' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme') || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.4, source: 'pulso', label: 'Pulso Filiforme o Débil' }
        ]
      },
      {
        id: 'fei_qi_xu',
        nombre: 'Deficiencia de Qi de Pulmón (y Wei Qi)',
        pinyin: 'Fei Qi Xu',
        organo: 'Pulmón',
        refMax: 14,
        resumen: 'Debilidad del Qi de Pulmón y del Qi Defensivo (Wei Qi) que regula la apertura de los poros.',
        principio: 'Tonificar el Qi de Pulmón y consolidar la superficie / Wei Qi (Bu Fei Gu Biao).',
        puntos: 'P9 (Taiyuan), P7 (Lieque), V13 (Feishu), E36 (Zusanli), RM6 (Qihai), RM17 (Danzhong)',
        rules: [
          { when: hasArr(s.sudor, 'De día') || hasArr(s.sudor, 'En reposo'), weight: 3.4, core: true, label: 'Sudoración espontánea diurna o en reposo' },
          { when: hasArr(s.sudor, 'En actividad'), weight: 1.8, label: 'Sudor fácil al mínimo esfuerzo' },
          { when: hasArr(s.emociones, 'Pena'), weight: 3.2, core: true, label: 'Emoción de Pena / Tristeza' },
          { when: hasArr(s.saborPref, 'Picante'), weight: 1.5, label: 'Preferencia por sabor picante (Metal)' },
          { when: hasArr(s.energiaHorario, 'En la mañana') || hasArr(s.energiaHorario, 'Durante todo el día'), weight: 2, label: 'Bajo nivel de energía vital' },
          { when: s.frioCalor === 'Frío', weight: 1.5, label: 'Propensión al frío' },
          { when: lp.lenguaColor === 'Pálida', weight: 2, source: 'lengua', label: 'Lengua pálida' },
          { when: lp.pulsoFuerza === 'Débil / Deficiente (Xu)' || hasArr(lp.pulsoPatologico, 'Débil'), weight: 2.2, source: 'pulso', label: 'Pulso Débil' }
        ]
      },
      {
        id: 'shao_yang',
        nombre: 'Síndrome Shao Yang (Desarmonía Medio-Exterior / Medio-Interior)',
        pinyin: 'Shao Yang Zheng',
        organo: 'VB / San Jiao',
        refMax: 13,
        resumen: 'Factor patógeno atrapado en la bisagra Shao Yang entre el Exterior y el Interior.',
        principio: 'Armonizar y despejar Shao Yang (He Jie Shao Yang).',
        puntos: 'SJ5 (Waiguan), VB41 (Zulinqi), VB34 (Yanglingquan), MC6 (Neiguan)',
        rules: [
          { when: s.frioCalor === 'Calor y frío', weight: 4.8, core: true, label: 'Alternancia de escalofríos y calor (signo cardinal)' },
          { when: hasArr(s.saborPref, 'Amargo'), weight: 2.2, label: 'Sabor amargo' },
          { when: hasArr(s.sed, 'Boca seca'), weight: 2, label: 'Boca y garganta secas' },
          { when: hasArr(s.ojos, 'Vértigo'), weight: 2, label: 'Mareo / visión borrosa' },
          { when: hasArr(s.apetito, 'Poco'), weight: 1.6, label: 'Disminución del apetito' },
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
          { when: hasArr(s.menstColor, 'Parduzco espeso'), weight: 2, label: 'Flujo parduzco espeso' },
          { when: hasPinType('agudo'), weight: 2.5, core: true, source: 'dolor', label: 'Dolor agudo / punzante localizado en mapa' },
          { when: hasArr(s.sed, 'Sed sin deseo') || hasArr(s.sed, 'Boca seca'), weight: 1.5, label: 'Boca seca sin deseo de tragar' },
          { when: lp.lenguaColor === 'Púrpura / Violácea' || lp.lenguaColor === 'Azulada / Cianótica', weight: 4.2, core: true, source: 'lengua', label: 'Lengua púrpura, violácea o azulada' },
          { when: hasArr(lp.pulsoPatologico, 'Rugoso/Áspero') || lp.pulsoRitmo === 'Anudado (Jie)', weight: 3.4, core: true, source: 'pulso', label: 'Pulso Rugoso (Se) o Anudado' }
        ]
      },
      {
        id: 'pang_guang_shi_re',
        nombre: 'Calor – Humedad en Vejiga / Jiao Inferior',
        pinyin: 'Pang Guang Shi Re',
        organo: 'Vejiga / Riñón',
        refMax: 14,
        resumen: 'Acumulación de Calor-Humedad en la Vejiga que altera la transformación urinaria (Síndrome Lin).',
        principio: 'Aclarar el Calor, drenar la Humedad y permeabilizar la micción (Qing Re Li Shi Tong Lin).',
        puntos: 'B9 (Yinlingquan), B6 (Sanyinjiao), RM3 (Zhongji), V28 (Pangguangshu), V66 (Tonggu)',
        rules: [
          { when: hasArr(s.orina, 'Con dolor'), weight: 4, core: true, label: 'Micción con dolor o ardor' },
          { when: hasArr(s.orina, 'Frecuente') && hasArr(s.orina, 'Escasa'), weight: 3.4, core: true, label: 'Polaquiuria (frecuente y escasa)' },
          { when: hasArr(s.orina, 'Dificultad') || hasArr(s.orina, 'Suspensión') || hasArr(s.orina, 'Goteo'), weight: 2.6, core: true, label: 'Dificultad miccional / goteo' },
          { when: s.frioCalor === 'Calor', weight: 1.6, label: 'Sensación de Calor' },
          { when: (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') && (hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa')), weight: 3.2, core: true, source: 'lengua', label: 'Saburra amarilla y grasosa/pegajosa' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo') && lp.pulsoVelocidad === 'Rápido (Shuo)', weight: 2.8, source: 'pulso', label: 'Pulso Resbaladizo y Rápido' }
        ]
      },
      {
        id: 'gan_dan_shi_re',
        nombre: 'Calor – Humedad en Hígado y Vesícula Biliar',
        pinyin: 'Gan Dan Shi Re',
        organo: 'Hígado / VB',
        refMax: 15,
        resumen: 'Obstrucción de Hígado y Vesícula Biliar por Calor y Humedad en el Jiao Medio/Inferior.',
        principio: 'Aclarar el Calor y drenar la Humedad de Hígado y Vesícula Biliar (Qing Li Gan Dan Shi Re).',
        puntos: 'VB34 (Yanglingquan), VB24 (Riyue), H14 (Qimen), B9 (Yinlingquan), H2 (Xingjian), SJ6 (Zhigou)',
        rules: [
          { when: hasArr(s.apetito, 'Pesadez') && hasArr(s.apetito, 'Distensión'), weight: 3, core: true, label: 'Pesadez y distensión' },
          { when: hasArr(s.saborPref, 'Amargo') || hasArr(s.saborPref, 'Grasoso'), weight: 2.2, label: 'Alteración con sabor amargo / comidas grasas' },
          { when: s.frioCalor === 'Calor' || s.frioCalor === 'Calor y frío', weight: 2, label: 'Sensación de Calor' },
          { when: hasArr(s.emociones, 'Rabia') || hasArr(s.emociones, 'Frustración'), weight: 2, label: 'Irritabilidad' },
          { when: hasArr(s.orina, 'Escasa') || hasArr(s.heces, 'Olor fuerte'), weight: 2, label: 'Orina oscura/escasa o heces de olor fuerte' },
          { when: (lp.saburraColor === 'Amarilla clara' || lp.saburraColor === 'Amarilla oscura') && (hasArr(lp.saburraNaturaleza, 'Grasosa') || hasArr(lp.saburraNaturaleza, 'Pegajosa')), weight: 3.6, core: true, source: 'lengua', label: 'Saburra amarilla grasosa/pegajosa' },
          { when: hasArr(lp.pulsoPatologico, 'Resbaladizo') && hasArr(lp.pulsoPatologico, 'De Cuerda'), weight: 3.4, core: true, source: 'pulso', label: 'Pulso de Cuerda y Resbaladizo' }
        ]
      },
      {
        id: 'xin_huo_kang_sheng',
        nombre: 'Exceso de Fuego de Corazón',
        pinyin: 'Xin Huo Kang Sheng',
        organo: 'Corazón / ID',
        refMax: 15,
        resumen: 'Calor pleno en Corazón que agita gravemente el Shen y puede transmitirse al Intestino Delgado / Vejiga.',
        principio: 'Drenar el Fuego de Corazón, aclarar el Calor y calmar el Espíritu (Qing Xin Xie Huo).',
        puntos: 'C8 (Shaofu), C7 (Shenmen), MC8 (Laogong), MC7 (Daling), RM15 (Jiuwei), B6 (Sanyinjiao)',
        rules: [
          { when: hasArr(s.emociones, 'Ansiedad'), weight: 2.4, core: true, label: 'Ansiedad / agitación mental' },
          { when: hasArr(s.sueno, 'Inquieto, no duerme') || hasArr(s.sueno, 'Inquieto, pesadillas'), weight: 3, core: true, label: 'Insomnio severo o pesadillas vívidas' },
          { when: s.frioCalor === 'Calor', weight: 2.2, label: 'Sensación de Calor' },
          { when: hasArr(s.sed, 'Insaciable') || hasArr(s.sedTemp, 'Fríos'), weight: 2.2, label: 'Sed intensa de bebidas frías' },
          { when: hasArr(s.saborPref, 'Amargo'), weight: 1.8, label: 'Sabor amargo matinal' },
          { when: hasArr(s.orina, 'Con dolor') || hasArr(s.orina, 'Escasa'), weight: 2.2, label: 'Orina oscura o con ardor (paso a ID)' },
          { when: lp.lenguaColor === 'Punta roja' || lp.lenguaColor === 'Roja', weight: 3.4, core: true, source: 'lengua', label: 'Lengua roja / punta roja intensa' },
          { when: lp.pulsoVelocidad === 'Rápido (Shuo)' && hasArr(lp.pulsoPatologico, 'Rebosante'), weight: 3, source: 'pulso', label: 'Pulso Rápido y Rebosante' }
        ]
      },
      {
        id: 'fei_yin_xu',
        nombre: 'Deficiencia de Yin de Pulmón',
        pinyin: 'Fei Yin Xu',
        organo: 'Pulmón',
        refMax: 14,
        resumen: 'Insuficiencia de líquidos y Yin pulmonar con sequedad en vías altas y posible Calor vacío.',
        principio: 'Nutrir el Yin de Pulmón, humedecer la Sequedad y aclarar el Calor vacío (Yang Yin Run Fei).',
        puntos: 'P9 (Taiyuan), P7 (Lieque) + R6 (Zhaohai), V13 (Feishu), V43 (Gaohuangshu), RM12 (Zhongwan)',
        rules: [
          { when: hasArr(s.emociones, 'Pena'), weight: 2.8, core: true, label: 'Pena / Tristeza mantenida' },
          { when: hasArr(s.sed, 'Boca seca') || hasArr(s.sed, 'Beber a sorbos'), weight: 2.6, core: true, label: 'Sequedad de boca/garganta, bebe a sorbos' },
          { when: hasArr(s.sudor, 'De noche'), weight: 2.6, core: true, label: 'Sudoración nocturna' },
          { when: hasArr(s.sudor, 'Manos') || hasArr(s.sudor, 'Tórax'), weight: 1.8, label: 'Calor/sudor en palmas o tórax' },
          { when: hasArr(s.energiaHorario, 'En la tarde-noche'), weight: 1.8, label: 'Decaimiento vespertino' },
          { when: lp.lenguaLubricacion === 'Seca' || hasArr(lp.lenguaForma, 'Agrietada'), weight: 2.6, source: 'lengua', label: 'Lengua seca o agrietada en zona anterior' },
          { when: hasArr(lp.pulsoPatologico, 'Filiforme'), weight: 2.2, source: 'pulso', label: 'Pulso Filiforme (Xi)' }
        ]
      }
    ];
  }

  return {
    analyzeRecord
  };
})();
