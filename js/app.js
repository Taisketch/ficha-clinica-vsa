/**
 * Controlador Principal — Ficha Clínica de Acupuntura VSA
 */
(function () {
  const DEFAULT_SESSIONS_COUNT = 10;

  let currentRecordId = null;
  let currentCreatedAt = null;
  let isDirty = false;
  let allSavedRecords = [];

  let patientPhotoDataUrl = '';
  let tonguePhotoDataUrl = '';

  let signaturePad = null;
  let bodyMap = null;
  let treatmentCtrl = null;

  // Referencias DOM
  const form = document.getElementById('clinicalForm');
  const dirtyDot = document.getElementById('dirtyDot');
  const currentRecordLabel = document.getElementById('currentRecordLabel');
  const savedCountBadge = document.getElementById('savedCountBadge');
  const recordsListEl = document.getElementById('recordsList');
  const searchRecordsInput = document.getElementById('searchRecordsInput');

  const rutInput = document.getElementById('rut');
  const rutStatusBadge = document.getElementById('rutStatusBadge');
  const fechaNacInput = document.getElementById('fechaNacimiento');
  const edadInput = document.getElementById('edad');
  const edadAutoHint = document.getElementById('edadAutoHint');
  const nombreInput = document.getElementById('nombre');

  const signatureWrap = document.getElementById('signatureWrap');
  const signedStamp = document.getElementById('signedStamp');
  const signatureCaption = document.getElementById('signatureCaption');

  const nivelDolorInput = document.getElementById('nivelDolor');
  const evaScoreBadge = document.getElementById('evaScoreBadge');
  const pinsListContainer = document.getElementById('pinsListContainer');
  const pinCountBadge = document.getElementById('pinCountBadge');
  const sessionsTbody = document.getElementById('sessionsTbody');

  // ==================== INICIALIZACIÓN ====================
  document.addEventListener('DOMContentLoaded', async () => {
    initTabs();
    initRutAndAge();
    initPhotos();
    initSignature();
    initBodyMap();
    initTongueTopography();
    initWristPulseMap();
    initPulseStopwatch();
    initEvaSlider();
    initTreatmentModule();
    renderSessionRows(DEFAULT_SESSIONS_COUNT);
    bindActions();

    setTodayIfEmpty();
    await refreshSavedRecordsList();
    syncClinicalAlertsAndSexUI();
    refreshSyndromeSuggestions();
    markClean();

    // Protección contra recarga o cierre accidental en tablet / navegador cuando hay cambios sin guardar
    window.addEventListener('beforeunload', (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // Sincronizar mapa corporal, firma digital y limpieza de tarjetas vacías antes de cualquier impresión (incluyendo Ctrl+P)
    window.addEventListener('beforeprint', prepareForPrint);
  });

  function initTreatmentModule() {
    if (!window.TreatmentModule) return;
    treatmentCtrl = TreatmentModule.createController({
      onChange: (_data, reason) => {
        markDirty();
        if (reason === 'syndrome_loaded') {
          showToast('✓ Puntos cargados en la prescripción y figura humana');
        } else if (reason === 'copied_to_diag') {
          showToast('✓ Plan de tratamiento copiado al Diagnóstico MTC');
        } else if (reason === 'manual_syndrome_changed') {
          refreshSyndromeSuggestions();
        }
      },
      onSendToSession: (summary) => {
        if (!summary || !summary.hasContent) {
          showToast('Seleccione primero un protocolo o puntos antes de pasar a Seguimiento');
          return;
        }
        sendTreatmentToNextSession(summary);
      }
    });
  }

  function sendTreatmentToNextSession(summary) {
    const rows = Array.from(sessionsTbody.querySelectorAll('.session-row'));
    let targetRow = rows.find((tr) => {
      const trat = tr.querySelector('.ses-tratamiento')?.value.trim();
      const evo = tr.querySelector('.ses-evolucion')?.value.trim();
      return !trat && !evo;
    });
    if (!targetRow) {
      targetRow = rows.find((tr) => !tr.querySelector('.ses-tratamiento')?.value.trim());
    }
    if (!targetRow) {
      const nextNum = rows.length + 1;
      appendSingleSessionRow(nextNum, {});
      const updated = sessionsTbody.querySelectorAll('.session-row');
      targetRow = updated[updated.length - 1];
    }

    const sesNum = targetRow.querySelector('.session-num-badge')?.textContent || '';
    const fechaEl = targetRow.querySelector('.ses-fecha');
    const tratEl = targetRow.querySelector('.ses-tratamiento');

    if (fechaEl && !fechaEl.value) {
      const d = new Date();
      fechaEl.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    if (tratEl) {
      tratEl.value = summary.tratamientoTexto;
    }

    markDirty();
    const tab6Btn = document.querySelector('.tab-btn[data-tab="tab-6"]');
    tab6Btn?.click();
    tratEl?.focus();
    showToast(`✓ Fórmula pasada a la Sesión #${sesNum} en Seguimiento`);
  }

  function setTodayIfEmpty() {
    const fechaIngreso = document.getElementById('fechaIngreso');
    if (fechaIngreso && !fechaIngreso.value) {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      fechaIngreso.value = `${yyyy}-${mm}-${dd}`;
    }
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function markDirty() {
    isDirty = true;
    dirtyDot.classList.add('unsaved');
  }

  function markClean() {
    isDirty = false;
    dirtyDot.classList.remove('unsaved');
  }

  // ==================== PESTAÑAS ====================
  function initTabs() {
    const buttons = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-panel');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        buttons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        panels.forEach((p) => p.classList.toggle('active', p.id === targetId));

        if (targetId === 'tab-1' && signaturePad) {
          requestAnimationFrame(() => signaturePad.resize());
        }
        if (targetId === 'tab-4' && bodyMap) {
          requestAnimationFrame(() => bodyMap.resize());
        }
      });
    });
  }

  // ==================== RUT CHILENO Y EDAD AUTOMÁTICA ====================
  function initRutAndAge() {
    const updateSignatureCaption = () => {
      const nom = nombreInput.value.trim();
      const rut = rutInput.value.trim();
      const sigData = signaturePad ? signaturePad.getData() : null;
      let parts = [];
      if (nom) parts.push(nom);
      if (rut) parts.push(`RUT ${rut}`);
      if (sigData?.signedAt) {
        const dt = new Date(sigData.signedAt);
        if (!isNaN(dt)) {
          parts.push(`Firmado el ${dt.toLocaleDateString('es-CL')} ${dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`);
        }
      }
      signatureCaption.textContent = parts.length > 0 ? parts.join(' · ') : 'Firma del Paciente';
    };

    rutInput.addEventListener('input', () => {
      const formatted = RutUtils.formatRut(rutInput.value);
      rutInput.value = formatted;
      applyRutValidationUI(formatted);
      updateSignatureCaption();
      markDirty();
    });

    nombreInput.addEventListener('input', () => {
      updateSignatureCaption();
      if (!currentRecordId) {
        currentRecordLabel.textContent = nombreInput.value.trim() || 'Nueva Ficha';
      }
      markDirty();
    });

    fechaNacInput.addEventListener('change', () => {
      recalculateAge();
      markDirty();
    });
    fechaNacInput.addEventListener('input', () => {
      recalculateAge();
      markDirty();
    });

    window._updateSignatureCaption = updateSignatureCaption;
  }

  function applyRutValidationUI(value) {
    const res = RutUtils.validateRut(value);
    rutStatusBadge.className = 'rut-badge';
    rutInput.classList.remove('input-valid', 'input-invalid');

    if (res.valid === true) {
      rutStatusBadge.textContent = '✓ ' + res.message;
      rutStatusBadge.classList.add('valid');
      rutInput.classList.add('input-valid');
    } else if (res.valid === false) {
      rutStatusBadge.textContent = res.message;
      rutStatusBadge.classList.add('invalid');
      rutInput.classList.add('input-invalid');
    } else {
      rutStatusBadge.textContent = '';
    }
  }

  function recalculateAge() {
    const calc = RutUtils.calculateAgeFromBirthdate(fechaNacInput.value);
    if (calc) {
      edadInput.value = calc.display;
      edadAutoHint.textContent = 'Calculada automáticamente';
    } else {
      edadAutoHint.textContent = '';
    }
  }

  // ==================== COMPRESIÓN Y GESTIÓN DE FOTOS ====================
  function compressImageFile(file, maxDim = 900, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function initPhotos() {
    const pFrame = document.getElementById('patientPhotoFrame');
    const pImg = document.getElementById('patientPhotoImg');
    const pInput = document.getElementById('inputPatientPhoto');
    const pUploadBtn = document.getElementById('btnUploadPatientPhoto');
    const pRemoveBtn = document.getElementById('btnRemovePatientPhoto');

    const lightbox = document.getElementById('lightboxModal');
    const lightboxImg = document.getElementById('lightboxImg');

    const openLightbox = (src) => {
      if (!src) return;
      lightboxImg.src = src;
      lightbox.classList.add('open');
    };
    lightbox.addEventListener('click', () => lightbox.classList.remove('open'));

    pUploadBtn?.addEventListener('click', () => pInput.click());
    pFrame?.addEventListener('click', () => {
      if (patientPhotoDataUrl) openLightbox(patientPhotoDataUrl);
      else pInput.click();
    });
    pInput?.addEventListener('change', async () => {
      if (pInput.files?.[0]) {
        patientPhotoDataUrl = await compressImageFile(pInput.files[0], 750, 0.84);
        updatePhotoUI(patientPhotoDataUrl);
        markDirty();
      }
      pInput.value = '';
    });
    pRemoveBtn?.addEventListener('click', () => {
      patientPhotoDataUrl = '';
      updatePhotoUI('');
      markDirty();
    });

    window._setPhotosState = (pUrl) => {
      patientPhotoDataUrl = pUrl || '';
      tonguePhotoDataUrl = '';
      updatePhotoUI(patientPhotoDataUrl);
    };

    function updatePhotoUI(url) {
      if (!pFrame || !pImg || !pRemoveBtn) return;
      if (url) {
        pImg.src = url;
        pFrame.classList.add('has-image');
        pRemoveBtn.hidden = false;
      } else {
        pImg.removeAttribute('src');
        pFrame.classList.remove('has-image');
        pRemoveBtn.hidden = true;
      }
    }
  }

  // ==================== FIRMA DIGITAL ====================
  function initSignature() {
    const canvas = document.getElementById('signatureCanvas');
    signaturePad = new SignaturePadModule.SignaturePad(canvas, {
      onChange: (data) => {
        syncSignatureStatusUI(data);
        markDirty();
      }
    });

    document.getElementById('btnUndoSignature').addEventListener('click', () => signaturePad.undo());
    document.getElementById('btnClearSignature').addEventListener('click', () => signaturePad.clear());
  }

  function syncSignatureStatusUI(data) {
    const has = Boolean(data && data.hasSignature);
    signatureWrap.classList.toggle('has-ink', has);
    signedStamp.classList.toggle('visible', has);
    window._updateSignatureCaption?.();
  }

  // ==================== MAPA CORPORAL ANATÓMICO ====================
  function initBodyMap() {
    const container = document.getElementById('bodyMapContainer');
    const canvas = document.getElementById('bodyMapCanvas');
    const bgImage = document.getElementById('bodyMapBgImg');

    bodyMap = new BodyMapModule.BodyMapController({
      container,
      canvas,
      bgImage,
      onChange: (data, focusPinId) => {
        renderPinsList(data.pins, focusPinId);
        refreshSyndromeSuggestions();
        markDirty();
      }
    });

    const btnPin = document.getElementById('btnModePin');
    const btnBrush = document.getElementById('btnModeBrush');
    btnPin.addEventListener('click', () => {
      bodyMap.setMode('pin');
      btnPin.classList.add('active');
      btnBrush.classList.remove('active');
    });
    btnBrush.addEventListener('click', () => {
      bodyMap.setMode('brush');
      btnBrush.classList.add('active');
      btnPin.classList.remove('active');
    });

    document.querySelectorAll('#painPalette .palette-swatch').forEach((swatch) => {
      swatch.addEventListener('click', () => {
        document.querySelectorAll('#painPalette .palette-swatch').forEach((s) => s.classList.remove('active'));
        swatch.classList.add('active');
        bodyMap.setActiveType(swatch.dataset.type);
      });
    });

    document.getElementById('btnUndoBodyMap').addEventListener('click', () => bodyMap.undo());
    document.getElementById('btnClearBodyMap').addEventListener('click', () => {
      if (bodyMap.getData().pins.length === 0 && bodyMap.getData().strokes.length === 0) return;
      bodyMap.clear();
    });
  }

  function renderPinsList(pins, focusPinId = null) {
    pinCountBadge.textContent = String(pins.length);
    if (!pins || pins.length === 0) {
      pinsListContainer.innerHTML = '<div class="empty-records">Aún no se han marcado puntos en el mapa corporal.</div>';
      return;
    }

    pinsListContainer.innerHTML = '';
    pins.forEach((pin, idx) => {
      const meta = BodyMapModule.PAIN_TYPES[pin.type] || BodyMapModule.PAIN_TYPES.agudo;
      const card = document.createElement('div');
      card.className = 'pin-item-card';
      card.innerHTML = `
        <div class="pin-item-top">
          <span class="pin-badge-num" style="background:${meta.color}">${idx + 1}</span>
          <span class="pin-region-title">${escapeHtml(pin.region)}</span>
          <button type="button" class="record-delete-btn" title="Eliminar marcador">✕</button>
        </div>
        <div style="font-size:0.74rem; color:var(--text-muted); font-weight:600;">${escapeHtml(meta.label)}</div>
        <input type="text" class="pin-note-input" placeholder="Detalle opcional (ej. EVA 8, irradia a pierna, punto VB30)..." value="${escapeAttr(pin.note || '')}" />
      `;

      const delBtn = card.querySelector('.record-delete-btn');
      delBtn.addEventListener('click', () => bodyMap.removePin(pin.id));

      const noteInput = card.querySelector('.pin-note-input');
      noteInput.addEventListener('input', () => {
        bodyMap.updatePinNote(pin.id, noteInput.value);
      });

      pinsListContainer.appendChild(card);

      if (focusPinId && pin.id === focusPinId) {
        setTimeout(() => noteInput.focus(), 30);
      }
    });
  }

  // ==================== TOPOGRAFÍA INTERACTIVA DE LA LENGUA ====================
  const TONGUE_ZONES_META = {
    punta: { short: 'Punta (Corazón)', full: 'Punta Extrema · Corazón y Shen (Jiao Superior)', inputId: 'zonaPunta' },
    pulmon: { short: 'Zona Ant. (Pulmón)', full: 'Tercio Anterior · Pulmón (Jiao Superior)', inputId: 'zonaPulmon' },
    bordes: { short: 'Bordes (H/VB)', full: 'Bordes Laterales · Hígado y Vesícula Biliar', inputId: 'zonaBordes' },
    centro: { short: 'Centro (B/E)', full: 'Centro · Bazo y Estómago (Jiao Medio)', inputId: 'zonaCentro' },
    raiz: { short: 'Raíz (R/V/Int.)', full: 'Raíz Posterior · Riñón, Vejiga e Intestinos (Jiao Inferior)', inputId: 'zonaRaiz' }
  };

  let activeTongueZone = null;

  function initTongueTopography() {
    const groups = document.querySelectorAll('.tongue-zone-group');
    const titleEl = document.getElementById('tongueZoneEditorTitle');
    const activeInput = document.getElementById('tongueZoneActiveInput');
    const clearBtn = document.getElementById('btnClearTongueZone');
    const summaryEl = document.getElementById('tongueZonesSummary');

    if (!groups.length || !activeInput) return;

    groups.forEach((g) => {
      g.addEventListener('click', () => {
        activeTongueZone = g.dataset.zone;
        renderTongueTopoUI(true);
        activeInput.focus();
      });
    });

    activeInput.addEventListener('input', () => {
      if (!activeTongueZone) return;
      const meta = TONGUE_ZONES_META[activeTongueZone];
      const hiddenEl = document.getElementById(meta.inputId);
      if (hiddenEl) hiddenEl.value = activeInput.value;
      renderTongueTopoUI(false);
      refreshSyndromeSuggestions();
      markDirty();
    });

    clearBtn?.addEventListener('click', () => {
      if (!activeTongueZone) return;
      const meta = TONGUE_ZONES_META[activeTongueZone];
      const hiddenEl = document.getElementById(meta.inputId);
      if (hiddenEl) hiddenEl.value = '';
      activeInput.value = '';
      renderTongueTopoUI(true);
      refreshSyndromeSuggestions();
      markDirty();
    });

    function renderTongueTopoUI(syncInputValue = true) {
      groups.forEach((g) => {
        const z = g.dataset.zone;
        const val = (document.getElementById(TONGUE_ZONES_META[z]?.inputId)?.value || '').trim();
        g.classList.toggle('selected', z === activeTongueZone);
        g.classList.toggle('has-note', Boolean(val));
      });

      if (!activeTongueZone) {
        titleEl.innerHTML = 'Haga clic en una zona de la lengua (<strong>Punta, Zona Anterior, Bordes, Centro o Raíz</strong>) para anotar hallazgos específicos:';
        activeInput.hidden = true;
        if (clearBtn) clearBtn.hidden = true;
      } else {
        const meta = TONGUE_ZONES_META[activeTongueZone];
        const curVal = document.getElementById(meta.inputId)?.value || '';
        titleEl.innerHTML = `<strong>${escapeHtml(meta.full)}</strong>`;
        activeInput.hidden = false;
        if (syncInputValue) activeInput.value = curVal;
        if (clearBtn) clearBtn.hidden = !curVal.trim();
      }

      const filled = Object.entries(TONGUE_ZONES_META).filter(([, m]) => {
        return Boolean((document.getElementById(m.inputId)?.value || '').trim());
      });

      if (filled.length === 0) {
        summaryEl.hidden = true;
        summaryEl.innerHTML = '';
      } else {
        summaryEl.hidden = false;
        summaryEl.innerHTML = filled
          .map(([, m]) => {
            const v = (document.getElementById(m.inputId)?.value || '').trim();
            return `<span class="wrist-summary-pill"><strong>${escapeHtml(m.short)}:</strong> ${escapeHtml(v)}</span>`;
          })
          .join('');
      }
    }

    window._refreshTongueTopoUI = () => {
      activeTongueZone = null;
      renderTongueTopoUI(true);
    };
    renderTongueTopoUI(true);
  }

  // ==================== MAPA INTERACTIVO DE MUÑECAS (CUN · GUAN · CHI) + 5 ELEMENTOS ====================
  const WRIST_POS_LABELS = {
    derCun: {
      short: 'Cun Der. (P/IG)',
      full: 'CUN Derecha · METAL — Zang: Pulmón · Fu: Intestino Grueso',
      element: 'metal',
      cycleHint: 'Tierra genera Metal · Metal controla Madera',
      inputId: 'pulsoDerCun'
    },
    derGuan: {
      short: 'Guan Der. (B/E)',
      full: 'GUAN Derecha · TIERRA — Zang: Bazo · Fu: Estómago',
      element: 'tierra',
      cycleHint: 'Fuego genera Tierra · Tierra controla Agua',
      inputId: 'pulsoDerGuan'
    },
    derChi: {
      short: 'Chi Der. (R.Yang/SJ)',
      full: 'CHI Derecha · FUEGO MINISTERIAL — Riñón Yang (Mingmen) · Fu: San Jiao',
      element: 'fuego',
      cycleHint: 'Raíz del Yang / Fuego Ministerial',
      inputId: 'pulsoDerChi'
    },
    izqCun: {
      short: 'Cun Izq. (C/ID)',
      full: 'CUN Izquierda · FUEGO — Zang: Corazón (MC) · Fu: Intestino Delgado (SJ)',
      element: 'fuego',
      cycleHint: 'Madera genera Fuego · Fuego controla Metal',
      inputId: 'pulsoIzqCun'
    },
    izqGuan: {
      short: 'Guan Izq. (H/VB)',
      full: 'GUAN Izquierda · MADERA — Zang: Hígado · Fu: Vesícula Biliar',
      element: 'madera',
      cycleHint: 'Agua genera Madera · Madera controla Tierra',
      inputId: 'pulsoIzqGuan'
    },
    izqChi: {
      short: 'Chi Izq. (R.Yin/V)',
      full: 'CHI Izquierda · AGUA — Zang: Riñón Yin · Fu: Vejiga',
      element: 'agua',
      cycleHint: 'Metal genera Agua · Agua controla Fuego',
      inputId: 'pulsoIzqChi'
    }
  };

  let activeWristPos = null;
  let wristPositionsState = {}; // { derCun: { qualities: [], note: '' }, ... }

  function resetWristStateObject() {
    wristPositionsState = {};
    Object.keys(WRIST_POS_LABELS).forEach((k) => {
      wristPositionsState[k] = { qualities: [], note: '' };
    });
  }

  function initWristPulseMap() {
    resetWristStateObject();
    const spots = document.querySelectorAll('.wrist-spot');
    const wxNodes = document.querySelectorAll('.wuxing-node');
    const shengLines = document.querySelectorAll('.sheng-line');
    const keLines = document.querySelectorAll('.ke-line');
    const editorTitle = document.getElementById('wristEditorTitle');
    const editorControls = document.getElementById('wristEditorControls');
    const stateBtns = document.querySelectorAll('#wristStateToggle .wrist-q-chip');
    const noteInput = document.getElementById('wristPosCustomNote');
    const clearSingleBtn = document.getElementById('btnClearSinglePos');
    const clearAllBtn = document.getElementById('btnClearWristMap');

    spots.forEach((spot) => {
      spot.addEventListener('click', () => {
        activeWristPos = spot.dataset.pos;
        renderWristMapUI();
      });
    });

    wxNodes.forEach((node) => {
      node.addEventListener('click', () => {
        const defaultPos = node.dataset.defaultPos;
        if (defaultPos) {
          activeWristPos = defaultPos;
          renderWristMapUI();
        }
      });
    });

    stateBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeWristPos) return;
        const targetState = btn.dataset.state;
        const cur = wristPositionsState[activeWristPos].qualities[0] || '';
        wristPositionsState[activeWristPos].qualities = cur === targetState ? [] : [targetState];
        syncHiddenWristInputs();
        renderWristMapUI();
        refreshSyndromeSuggestions();
        markDirty();
      });
    });

    noteInput?.addEventListener('input', () => {
      if (!activeWristPos) return;
      wristPositionsState[activeWristPos].note = noteInput.value;
      syncHiddenWristInputs();
      renderWristMapUI(false);
      refreshSyndromeSuggestions();
      markDirty();
    });

    clearSingleBtn?.addEventListener('click', () => {
      if (!activeWristPos) return;
      wristPositionsState[activeWristPos] = { qualities: [], note: '' };
      syncHiddenWristInputs();
      renderWristMapUI();
      refreshSyndromeSuggestions();
      markDirty();
    });

    clearAllBtn?.addEventListener('click', () => {
      resetWristStateObject();
      activeWristPos = null;
      syncHiddenWristInputs();
      renderWristMapUI();
      refreshSyndromeSuggestions();
      markDirty();
    });

    window._renderWristMapUI = renderWristMapUI;

    function renderWristMapUI(updateNoteField = true) {
      const activeElement = activeWristPos ? WRIST_POS_LABELS[activeWristPos]?.element : null;

      spots.forEach((spot) => {
        const k = spot.dataset.pos;
        const st = wristPositionsState[k] || { qualities: [], note: '' };
        const q0 = st.qualities[0] || '';
        const has = st.qualities.length > 0 || Boolean(st.note.trim());
        spot.classList.toggle('selected', k === activeWristPos);
        spot.classList.toggle('has-data', has);
        spot.classList.toggle('state-xu', q0 === 'Deficiencia');
        spot.classList.toggle('state-shi', q0 === 'Exceso / Bloqueo');
      });

      // Actualizar nodos y flechas del Diagrama de 5 Elementos
      wxNodes.forEach((node) => {
        const elName = node.dataset.element;
        node.classList.toggle('selected', elName === activeElement);

        // Indicador ↑ o ↓ en la esquina del nodo si alguna posición de ese elemento fue marcada
        const matchingPos = Object.entries(WRIST_POS_LABELS).filter(([, m]) => m.element === elName);
        let symbol = '';
        let fill = '#475569';
        for (const [posKey] of matchingPos) {
          const q0 = wristPositionsState[posKey]?.qualities?.[0] || '';
          if (q0 === 'Deficiencia') {
            symbol = '↓';
            fill = '#7c3aed';
          } else if (q0 === 'Exceso / Bloqueo') {
            symbol = '↑';
            fill = '#d97706';
          }
        }
        const indTxt = node.querySelector('.wx-state-ind');
        if (indTxt) {
          indTxt.textContent = symbol;
          indTxt.setAttribute('fill', fill);
        }
      });

      shengLines.forEach((line) => {
        line.classList.toggle('active-cycle', Boolean(activeElement && line.dataset.from === activeElement));
      });
      keLines.forEach((line) => {
        const isActiveKe = Boolean(activeElement && line.dataset.from === activeElement);
        line.classList.toggle('active-cycle', isActiveKe);
        line.setAttribute('marker-end', isActiveKe ? 'url(#arrowKeActive)' : 'url(#arrowKe)');
      });

      if (!activeWristPos) {
        editorTitle.innerHTML = 'Haga clic en <strong>CUN, GUAN o CHI</strong> en las manos (o en un Elemento) para marcar su estado:';
        editorControls.hidden = true;
        clearSingleBtn.hidden = true;
      } else {
        const meta = WRIST_POS_LABELS[activeWristPos];
        const st = wristPositionsState[activeWristPos];
        const q0 = st.qualities[0] || '';
        editorTitle.innerHTML = `${escapeHtml(meta.full)} <span style="font-weight:500; color:var(--text-muted); font-size:0.74rem;">(${escapeHtml(meta.cycleHint)})</span>`;
        editorControls.hidden = false;
        clearSingleBtn.hidden = !(st.qualities.length > 0 || st.note.trim());
        stateBtns.forEach((b) => {
          b.classList.toggle('active', b.dataset.state === q0);
        });
        if (updateNoteField && noteInput) {
          noteInput.value = st.note || '';
        }
      }

      const summaryEl = document.getElementById('wristFindingsSummary');
      const filled = Object.entries(WRIST_POS_LABELS).filter(([k]) => {
        const st = wristPositionsState[k];
        return st && (st.qualities.length > 0 || st.note.trim());
      });

      if (filled.length === 0) {
        summaryEl.hidden = true;
        summaryEl.innerHTML = '';
      } else {
        summaryEl.hidden = false;
        summaryEl.innerHTML = filled
          .map(([k, meta]) => {
            const st = wristPositionsState[k];
            const txt = [...st.qualities, st.note.trim()].filter(Boolean).join(' · ');
            return `<span class="wrist-summary-pill"><strong>${escapeHtml(meta.short)}:</strong> ${escapeHtml(txt)}</span>`;
          })
          .join('');
      }
    }
  }

  function syncHiddenWristInputs() {
    Object.entries(WRIST_POS_LABELS).forEach(([k, meta]) => {
      const st = wristPositionsState[k] || { qualities: [], note: '' };
      const combined = [...st.qualities, st.note.trim()].filter(Boolean).join(', ');
      const el = document.getElementById(meta.inputId);
      if (el) el.value = combined;
    });
  }

  function loadWristStateFromRecord(lp = {}) {
    resetWristStateObject();
    if (lp.wristMap && typeof lp.wristMap === 'object') {
      Object.keys(WRIST_POS_LABELS).forEach((k) => {
        if (lp.wristMap[k]) {
          wristPositionsState[k] = {
            qualities: Array.isArray(lp.wristMap[k].qualities) ? [...lp.wristMap[k].qualities] : [],
            note: lp.wristMap[k].note || ''
          };
        }
      });
    } else {
      // Compatibilidad con fichas anteriores que tenían texto libre en pulsoDerCun...
      Object.entries(WRIST_POS_LABELS).forEach(([k, meta]) => {
        const raw = (lp[meta.inputId] || '').trim();
        if (raw) {
          wristPositionsState[k] = { qualities: [], note: raw };
        }
      });
    }
    syncHiddenWristInputs();
    activeWristPos = null;
    window._renderWristMapUI?.();
  }

  // ==================== CRONÓMETRO DE PULSO 30s × 2 = LPM (CLASIFICACIÓN MTC) ====================
  function playTimerDing() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch (_) {}
  }

  function initPulseStopwatch() {
    const TARGET_SECONDS = 30;
    const CIRCUMFERENCE = 2 * Math.PI * 42; // r = 42 => ~263.89

    const ringWrap = document.getElementById('pulseTimerRingWrap');
    const arcEl = document.getElementById('pulseTimerArc');
    const secEl = document.getElementById('pulseTimerSeconds');
    const startPauseBtn = document.getElementById('btnTimerStartPause');
    const resetBtn = document.getElementById('btnTimerReset');
    const beats30Input = document.getElementById('pulsoLatidos30s');
    const lpmDisplay = document.getElementById('pulsoLpmDisplay');
    const rateBadge = document.getElementById('pulsoMtcRateBadge');
    const velSelect = document.getElementById('pulsoVelocidad');

    if (!startPauseBtn || !beats30Input) return;

    let running = false;
    let elapsedMs = 0;
    let lastTick = 0;
    let rafId = null;

    function updateDialUI() {
      const secs = Math.min(TARGET_SECONDS, elapsedMs / 1000);
      secEl.textContent = secs.toFixed(1).padStart(4, '0');
      const ratio = secs / TARGET_SECONDS;
      const offset = CIRCUMFERENCE * (1 - ratio);
      arcEl.style.strokeDashoffset = offset.toFixed(2);
      ringWrap.classList.toggle('finished', secs >= TARGET_SECONDS);
    }

    function tick(now) {
      if (!running) return;
      elapsedMs += now - lastTick;
      lastTick = now;
      if (elapsedMs >= TARGET_SECONDS * 1000) {
        elapsedMs = TARGET_SECONDS * 1000;
        running = false;
        startPauseBtn.textContent = '✓ 30 seg';
        updateDialUI();
        playTimerDing();
        showToast('⏱ 30 segundos completados — ingrese los latidos contados');
        beats30Input.focus();
        beats30Input.select();
        return;
      }
      updateDialUI();
      rafId = requestAnimationFrame(tick);
    }

    startPauseBtn.addEventListener('click', () => {
      if (elapsedMs >= TARGET_SECONDS * 1000) {
        elapsedMs = 0;
      }
      if (!running) {
        running = true;
        lastTick = performance.now();
        startPauseBtn.textContent = '⏸ Pausar';
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        startPauseBtn.textContent = '▶ Reanudar';
      }
    });

    resetBtn.addEventListener('click', () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      elapsedMs = 0;
      startPauseBtn.textContent = '▶ Iniciar';
      updateDialUI();
    });

    function evaluateBpmOnly() {
      const raw = parseFloat(beats30Input.value);
      rateBadge.className = 'mtc-rate-Classification';

      if (isNaN(raw) || raw <= 0) {
        lpmDisplay.textContent = '--';
        rateBadge.innerHTML =
          'Cuente los latidos durante 30 segundos e ingréselos arriba para clasificar según MTC (<strong>&lt;60 Lento</strong> · <strong>60–80 Normal</strong> · <strong>&ge;90 Rápido</strong>).';
        return;
      }

      const lpm = Math.round(raw * 2);
      lpmDisplay.textContent = String(lpm);

      if (lpm < 60) {
        rateBadge.classList.add('rate-slow');
        rateBadge.innerHTML = `<strong>${lpm} LPM → Lento (Chi · &lt;60 lpm):</strong> Rango de frecuencia lenta según MTC (asociado a Frío o constitución deportiva).`;
      } else if (lpm <= 80) {
        rateBadge.classList.add('rate-normal');
        rateBadge.innerHTML = `<strong>${lpm} LPM → Normal / Moderado (60–80 lpm):</strong> Rango fisiológico armónico en MTC (4–5 lat/resp).`;
      } else if (lpm < 90) {
        rateBadge.classList.add('rate-borderline');
        rateBadge.innerHTML = `<strong>${lpm} LPM → Levemente acelerado (81–89 lpm):</strong> Zona intermedia (evaluar tras reposo).`;
      } else if (lpm <= 120) {
        rateBadge.classList.add('rate-fast');
        rateBadge.innerHTML = `<strong>${lpm} LPM → Rápido (Shuo · 90–120 lpm):</strong> Rango de frecuencia rápida según MTC (asociado a Calor).`;
      } else {
        rateBadge.classList.add('rate-fast');
        rateBadge.innerHTML = `<strong>${lpm} LPM → Muy Rápido / Acelerado (Ji · &gt;120 lpm):</strong> Frecuencia muy elevada según MTC.`;
      }
    }

    beats30Input.addEventListener('input', (e) => {
      e.stopPropagation();
      evaluateBpmOnly();
      markDirty();
    });
    beats30Input.addEventListener('change', (e) => {
      e.stopPropagation();
      markDirty();
    });

    updateDialUI();
    window._evaluateBpmFromSaved = () => evaluateBpmOnly();
  }

  // ==================== ESCALA EVA ====================
  function initEvaSlider() {
    const updateEvaUI = () => {
      const val = parseInt(nivelDolorInput.value, 10) || 0;
      let desc = 'Sin dolor';
      let bg = '#dcfce7';
      let fg = '#166534';

      if (val >= 1 && val <= 3) {
        desc = 'Dolor leve';
        bg = '#ecfccb';
        fg = '#3f6212';
      } else if (val >= 4 && val <= 6) {
        desc = 'Moderado';
        bg = '#fef3c7';
        fg = '#92400e';
      } else if (val >= 7 && val <= 8) {
        desc = 'Intenso';
        bg = '#ffedd5';
        fg = '#9a3412';
      } else if (val >= 9) {
        desc = 'Severo / Insoportable';
        bg = '#fee2e2';
        fg = '#991b1b';
      }

      evaScoreBadge.textContent = `${val} / 10 — ${desc}`;
      evaScoreBadge.style.background = bg;
      evaScoreBadge.style.color = fg;
    };

    nivelDolorInput.addEventListener('input', () => {
      updateEvaUI();
      markDirty();
    });
    updateEvaUI();
    window._updateEvaUI = updateEvaUI;
  }

  // ==================== TABLA DE SESIONES ====================
  function renderSessionRows(count, sessionsData = []) {
    const total = Math.max(count, sessionsData.length, DEFAULT_SESSIONS_COUNT);
    sessionsTbody.innerHTML = '';
    for (let i = 0; i < total; i++) {
      appendSingleSessionRow(i + 1, sessionsData[i] || {});
    }
  }

  function updateSessionRowEmptyFlag(tr, idxZeroBased) {
    const fecha = tr.querySelector('.ses-fecha')?.value || '';
    const eva = tr.querySelector('.ses-eva')?.value || '';
    const evo = (tr.querySelector('.ses-evolucion')?.value || '').trim();
    const est = tr.querySelector('.ses-estado')?.value || '';
    const trat = (tr.querySelector('.ses-tratamiento')?.value || '').trim();
    const isEmpty = !fecha && !eva && !evo && !est && !trat;
    // Dejar al menos la fila #1 visible en PDF si todas están vacías, ocultando las restantes en blanco
    tr.classList.toggle('is-empty-session', isEmpty && idxZeroBased > 0);
  }

  function appendSingleSessionRow(num, rowData = {}) {
    const tr = document.createElement('tr');
    tr.className = 'session-row';
    const evaVal = rowData.eva !== undefined && rowData.eva !== null ? String(rowData.eva) : '';
    tr.innerHTML = `
      <td><span class="session-num-badge">${num}</span></td>
      <td><input type="date" class="ses-fecha" value="${escapeAttr(rowData.fecha || '')}" /></td>
      <td class="ses-eva-cell"><input type="number" class="ses-eva" min="0" max="10" step="1" placeholder="0–10" value="${escapeAttr(evaVal)}" /></td>
      <td><textarea class="ses-evolucion" rows="2" placeholder="Evolución de síntomas, sueño, movilidad...">${escapeHtml(rowData.evolucion || '')}</textarea></td>
      <td>
        <select class="ses-estado">
          <option value="">-- Seleccionar --</option>
          <option value="Mejoría significativa">Mejoría significativa</option>
          <option value="Mejoría leve">Mejoría leve</option>
          <option value="Estable / Sin cambios">Estable / Sin cambios</option>
          <option value="Exacerbación temporal">Exacerbación temporal</option>
          <option value="Alta clínica">Alta clínica</option>
        </select>
      </td>
      <td><textarea class="ses-tratamiento" rows="2" placeholder="Puntos utilizados, ventosas, moxa, indicaciones...">${escapeHtml(rowData.tratamiento || '')}</textarea></td>
    `;
    const sel = tr.querySelector('.ses-estado');
    if (rowData.estado) sel.value = rowData.estado;

    const evaInput = tr.querySelector('.ses-eva');
    evaInput?.addEventListener('change', () => {
      if (evaInput.value !== '') {
        const n = Math.max(0, Math.min(10, Math.round(Number(evaInput.value))));
        evaInput.value = Number.isFinite(n) ? String(n) : '';
      }
    });

    const syncRowState = () => {
      updateSessionRowEmptyFlag(tr, num - 1);
      markDirty();
    };
    tr.querySelectorAll('input, textarea, select').forEach((el) => {
      el.addEventListener('input', syncRowState);
      el.addEventListener('change', syncRowState);
    });
    updateSessionRowEmptyFlag(tr, num - 1);
    sessionsTbody.appendChild(tr);
  }

  function collectSessionsData() {
    const rows = Array.from(sessionsTbody.querySelectorAll('.session-row'));
    return rows.map((tr, idx) => ({
      sesion: idx + 1,
      fecha: tr.querySelector('.ses-fecha')?.value || '',
      eva: tr.querySelector('.ses-eva')?.value || '',
      evolucion: tr.querySelector('.ses-evolucion')?.value || '',
      estado: tr.querySelector('.ses-estado')?.value || '',
      tratamiento: tr.querySelector('.ses-tratamiento')?.value || ''
    }));
  }

  // ==================== ALERTAS DE SEGURIDAD ACUPUNTURAL Y SEXO ====================
  const CLINICAL_ALERT_NOTES = {
    'Embarazo / Sospecha': 'Evitar IG-4, B-6, V-60, V-67, VB-21, abdomen bajo y región lumbosacra',
    'Marcapasos / Implante eléctrico': 'NO aplicar electroacupuntura',
    'Prótesis / Órtesis': 'Precaución en zona protésica y evitar electroacupuntura sobre implante metálico',
    'Neoplasia maligna / Cáncer': 'NO puncionar sobre área tumoral o linfedema; evitar estímulo térmico/circulatorio local',
    'Infección': 'NO puncionar ni aplicar ventosas o moxa sobre tejidos infectados o cuadro infeccioso activo',
    'Anticoagulantes / Coagulación': 'Precaución con punción profunda, sangría y ventosas intensas',
    'Lipotimia / Desmayos previos': 'Puncionar en decúbito supino con estímulo suave',
    'Epilepsia / Convulsiones': 'Supervisión continua y evitar sobreestimulación',
    'Alergia metal / látex / moxa': 'Verificar insumos y evitar alérgeno reportado'
  };

  function syncClinicalAlertsAndSexUI() {
    const banner = document.getElementById('clinicalAlertsTopBanner');
    const alerts = getCheckedValues('alertasClinicas');
    if (banner) {
      if (alerts.length === 0) {
        banner.hidden = true;
        banner.innerHTML = '';
      } else {
        banner.hidden = false;
        const pills = alerts
          .map((a) => {
            const hint = CLINICAL_ALERT_NOTES[a] ? ` <small>· ${escapeHtml(CLINICAL_ALERT_NOTES[a])}</small>` : '';
            return `<span class="clinical-alert-pill">⚠️ ${escapeHtml(a)}${hint}</span>`;
          })
          .join('');
        banner.innerHTML = `<span class="clinical-alerts-title">Precaución Clínica Activa:</span>${pills}`;
      }
    }

    const sexoVal = document.getElementById('sexo')?.value || '';
    const menstCard = document.getElementById('menstruacionCard');
    if (menstCard) {
      const hasMenstData =
        getCheckedValues('menstCiclo').length > 0 ||
        getCheckedValues('menstCantidad').length > 0 ||
        getCheckedValues('menstColor').length > 0 ||
        getCheckedValues('menstOtros').length > 0 ||
        Boolean(document.getElementById('menstObs')?.value.trim());
      menstCard.hidden = sexoVal === 'Masculino' && !hasMenstData;
    }
  }

  function prepareForPrint() {
    if (bodyMap) {
      const bmData = bodyMap.getData();
      const hasMarks = (bmData?.pins?.length || 0) > 0 || (bmData?.strokes?.length || 0) > 0;
      const printImg = document.getElementById('printCompositeBodyMap');
      if (printImg) {
        if (hasMarks) {
          const composite = bodyMap.renderCompositeDataUrl();
          if (composite) printImg.src = composite;
          printImg.hidden = false;
        } else {
          printImg.hidden = true;
        }
      }
    }

    if (signaturePad) {
      const sig = signaturePad.getData();
      const printSigImg = document.getElementById('printSignatureImg');
      if (printSigImg && signatureWrap) {
        if (sig && sig.hasSignature && sig.dataUrl) {
          printSigImg.src = sig.dataUrl;
          signatureWrap.classList.add('has-print-sig');
        } else {
          printSigImg.removeAttribute('src');
          signatureWrap.classList.remove('has-print-sig');
        }
      }
    }

    // Marcar tarjetas de síntomas totalmente vacías para que el PDF solo imprima hallazgos positivos
    document.querySelectorAll('#tab-3 .symptom-card').forEach((card) => {
      if (card.hidden) {
        card.classList.add('print-empty-card');
        return;
      }
      const hasChecked = card.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked').length > 0;
      const hasText = Array.from(card.querySelectorAll('input[type="text"], textarea')).some((el) => Boolean(el.value.trim()));
      card.classList.toggle('print-empty-card', !hasChecked && !hasText);
    });

    // Actualizar visibilidad de filas de seguimiento vacías
    Array.from(sessionsTbody.querySelectorAll('.session-row')).forEach((tr, idx) => {
      updateSessionRowEmptyFlag(tr, idx);
    });
  }

  // ==================== SERIALIZACIÓN COMPLETA DE LA FICHA ====================
  function getCheckedValues(name) {
    return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((el) => el.value);
  }

  function setCheckedValues(name, values) {
    const set = new Set(Array.isArray(values) ? values : values ? [values] : []);
    form.querySelectorAll(`input[name="${name}"]`).forEach((el) => {
      el.checked = set.has(el.value);
    });
  }

  function getRadioValue(name) {
    return form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  }

  function setRadioValue(name, val) {
    form.querySelectorAll(`input[name="${name}"]`).forEach((el) => {
      el.checked = Boolean(val) && el.value === val;
    });
  }

  function collectFormRecord() {
    return {
      id: currentRecordId,
      createdAt: currentCreatedAt,
      clinica: 'Centro Salud Vida Sana Austral',
      version: '2.1',
      datosPersonales: {
        nombre: document.getElementById('nombre').value.trim(),
        rut: document.getElementById('rut').value.trim(),
        fechaNacimiento: document.getElementById('fechaNacimiento').value,
        edad: document.getElementById('edad').value.trim(),
        sexo: document.getElementById('sexo')?.value || '',
        ocupacion: document.getElementById('ocupacion').value.trim(),
        fechaIngreso: document.getElementById('fechaIngreso').value,
        telefono: document.getElementById('telefono').value.trim(),
        correo: document.getElementById('correo').value.trim(),
        motivoConsulta: document.getElementById('motivoConsulta').value.trim(),
        fotoPaciente: patientPhotoDataUrl,
        alertasClinicas: getCheckedValues('alertasClinicas'),
        antecedentesPersonales: document.getElementById('antecedentesPersonales').value.trim(),
        medicamentos: document.getElementById('medicamentos').value.trim(),
        historialFamiliar: document.getElementById('historialFamiliar').value.trim(),
        otrosAntecedentes: document.getElementById('otrosAntecedentes').value.trim(),
        consentimientoAceptado: document.getElementById('consentimientoAceptado').checked,
        firmaDigital: signaturePad ? signaturePad.getData() : null
      },
      lenguaPulso: {
        lenguaColor: document.getElementById('lenguaColor').value,
        lenguaForma: getCheckedValues('lenguaForma'),
        lenguaBrillo: getRadioValue('lenguaBrillo'),
        lenguaTextura: getRadioValue('lenguaTextura'),
        lenguaLubricacion: getRadioValue('lenguaLubricacion'),
        lenguaMovimiento: getCheckedValues('lenguaMovimiento'),
        venasSublinguales: getCheckedValues('venasSublinguales'),
        saburraColor: document.getElementById('saburraColor').value,
        saburraEspesor: document.getElementById('saburraEspesor').value,
        saburraNaturaleza: getCheckedValues('saburraNaturaleza'),
        zonaPunta: document.getElementById('zonaPunta').value.trim(),
        zonaPulmon: document.getElementById('zonaPulmon')?.value.trim() || '',
        zonaBordes: document.getElementById('zonaBordes').value.trim(),
        zonaCentro: document.getElementById('zonaCentro').value.trim(),
        zonaRaiz: document.getElementById('zonaRaiz').value.trim(),
        lenguaObsGenerales: document.getElementById('lenguaObsGenerales').value.trim(),
        fotoLengua: tonguePhotoDataUrl,
        pulsoVelocidad: document.getElementById('pulsoVelocidad').value,
        pulsoProfundidad: document.getElementById('pulsoProfundidad').value,
        pulsoFuerza: document.getElementById('pulsoFuerza').value,
        pulsoRitmo: document.getElementById('pulsoRitmo').value,
        pulsoPatologico: getCheckedValues('pulsoPatologico'),
        pulsoDerCun: document.getElementById('pulsoDerCun').value.trim(),
        pulsoIzqCun: document.getElementById('pulsoIzqCun').value.trim(),
        pulsoDerGuan: document.getElementById('pulsoDerGuan').value.trim(),
        pulsoIzqGuan: document.getElementById('pulsoIzqGuan').value.trim(),
        pulsoDerChi: document.getElementById('pulsoDerChi').value.trim(),
        pulsoIzqChi: document.getElementById('pulsoIzqChi').value.trim(),
        wristMap: JSON.parse(JSON.stringify(wristPositionsState)),
        latidos30s: document.getElementById('pulsoLatidos30s')?.value || '',
        frecuenciaLpm: document.getElementById('pulsoLpmDisplay')?.textContent !== '--' ? document.getElementById('pulsoLpmDisplay')?.textContent : '',
        pulsoNotas: document.getElementById('pulsoNotas').value.trim()
      },
      sintomas: {
        frioCalor: getRadioValue('frioCalor'),
        frioCalorDetalles: getCheckedValues('frioCalorDetalles'),
        frioCalorObs: document.getElementById('frioCalorObs').value.trim(),
        sudor: getCheckedValues('sudor'),
        sudorObs: document.getElementById('sudorObs').value.trim(),
        apetito: getCheckedValues('apetito'),
        saborPref: getCheckedValues('saborPref'),
        sed: getCheckedValues('sed'),
        sedTemp: getCheckedValues('sedTemp'),
        heces: getCheckedValues('heces'),
        hecesObs: document.getElementById('hecesObs').value.trim(),
        orina: getCheckedValues('orina'),
        orinaColor: document.getElementById('orinaColor').value.trim(),
        toraxResp: getCheckedValues('toraxResp'),
        cefalea: getCheckedValues('cefalea'),
        bocaEstomago: getCheckedValues('bocaEstomago'),
        constitucional: getCheckedValues('constitucional'),
        menstCiclo: getCheckedValues('menstCiclo'),
        menstCantidad: getCheckedValues('menstCantidad'),
        menstColor: getCheckedValues('menstColor'),
        menstOtros: getCheckedValues('menstOtros'),
        menstObs: document.getElementById('menstObs').value.trim(),
        emociones: getCheckedValues('emociones'),
        sueno: getCheckedValues('sueno'),
        horasSueno: document.getElementById('horasSueno').value.trim(),
        oidos: getCheckedValues('oidos'),
        ojos: getCheckedValues('ojos'),
        energiaHorario: getCheckedValues('energiaHorario'),
        energiaComidas: getRadioValue('energiaComidas'),
        energiaDescanso: getRadioValue('energiaDescanso')
      },
      zonasDolor: {
        mapaCorporal: bodyMap ? bodyMap.getData() : { pins: [], strokes: [] },
        nivelDolor: parseInt(nivelDolorInput.value, 10) || 0,
        descripcionDolor: document.getElementById('descripcionDolor').value.trim(),
        diagnosticoMtc: document.getElementById('diagnosticoMtc').value.trim()
      },
      tratamiento: treatmentCtrl ? treatmentCtrl.getData() : null,
      seguimiento: collectSessionsData()
    };
  }

  function populateFormRecord(rec) {
    currentRecordId = rec?.id || null;
    currentCreatedAt = rec?.createdAt || null;

    const dp = rec?.datosPersonales || {};
    document.getElementById('nombre').value = dp.nombre || '';
    document.getElementById('rut').value = dp.rut || '';
    applyRutValidationUI(dp.rut || '');
    document.getElementById('fechaNacimiento').value = dp.fechaNacimiento || '';
    document.getElementById('edad').value = dp.edad || '';
    if (dp.fechaNacimiento) recalculateAge();
    else edadAutoHint.textContent = '';

    const sexoEl = document.getElementById('sexo');
    if (sexoEl) sexoEl.value = dp.sexo || '';
    setCheckedValues('alertasClinicas', dp.alertasClinicas);

    document.getElementById('ocupacion').value = dp.ocupacion || '';
    document.getElementById('fechaIngreso').value = dp.fechaIngreso || '';
    if (!dp.fechaIngreso) setTodayIfEmpty();
    document.getElementById('telefono').value = dp.telefono || '';
    document.getElementById('correo').value = dp.correo || '';
    document.getElementById('motivoConsulta').value = dp.motivoConsulta || '';
    document.getElementById('antecedentesPersonales').value = dp.antecedentesPersonales || '';
    document.getElementById('medicamentos').value = dp.medicamentos || '';
    document.getElementById('historialFamiliar').value = dp.historialFamiliar || '';
    document.getElementById('otrosAntecedentes').value = dp.otrosAntecedentes || '';
    document.getElementById('consentimientoAceptado').checked = Boolean(dp.consentimientoAceptado);

    const lp = rec?.lenguaPulso || {};
    window._setPhotosState?.(dp.fotoPaciente || '', lp.fotoLengua || '');

    if (signaturePad) {
      signaturePad.setData(dp.firmaDigital || null);
      syncSignatureStatusUI(dp.firmaDigital || null);
    }

    document.getElementById('lenguaColor').value = lp.lenguaColor || '';
    setCheckedValues('lenguaForma', lp.lenguaForma);
    setRadioValue('lenguaBrillo', lp.lenguaBrillo);
    setRadioValue('lenguaTextura', lp.lenguaTextura);
    setRadioValue('lenguaLubricacion', lp.lenguaLubricacion);
    setCheckedValues('lenguaMovimiento', lp.lenguaMovimiento);
    setCheckedValues('venasSublinguales', lp.venasSublinguales);
    document.getElementById('saburraColor').value = lp.saburraColor || '';
    document.getElementById('saburraEspesor').value = lp.saburraEspesor || '';
    setCheckedValues('saburraNaturaleza', lp.saburraNaturaleza);
    document.getElementById('zonaPunta').value = lp.zonaPunta || '';
    if (document.getElementById('zonaPulmon')) {
      document.getElementById('zonaPulmon').value = lp.zonaPulmon || '';
    }
    document.getElementById('zonaBordes').value = lp.zonaBordes || '';
    document.getElementById('zonaCentro').value = lp.zonaCentro || '';
    document.getElementById('zonaRaiz').value = lp.zonaRaiz || '';
    window._refreshTongueTopoUI?.();
    document.getElementById('lenguaObsGenerales').value = lp.lenguaObsGenerales || '';

    document.getElementById('pulsoVelocidad').value = lp.pulsoVelocidad || '';
    document.getElementById('pulsoProfundidad').value = lp.pulsoProfundidad || '';
    document.getElementById('pulsoFuerza').value = lp.pulsoFuerza || '';
    document.getElementById('pulsoRitmo').value = lp.pulsoRitmo || '';
    setCheckedValues('pulsoPatologico', lp.pulsoPatologico);
    document.getElementById('pulsoDerCun').value = lp.pulsoDerCun || '';
    document.getElementById('pulsoIzqCun').value = lp.pulsoIzqCun || '';
    document.getElementById('pulsoDerGuan').value = lp.pulsoDerGuan || '';
    document.getElementById('pulsoIzqGuan').value = lp.pulsoIzqGuan || '';
    document.getElementById('pulsoDerChi').value = lp.pulsoDerChi || '';
    document.getElementById('pulsoIzqChi').value = lp.pulsoIzqChi || '';
    loadWristStateFromRecord(lp);
    const b30El = document.getElementById('pulsoLatidos30s');
    if (b30El) {
      b30El.value = lp.latidos30s || '';
      window._evaluateBpmFromSaved?.();
    }
    document.getElementById('pulsoNotas').value = lp.pulsoNotas || '';

    const s = rec?.sintomas || {};
    setRadioValue('frioCalor', s.frioCalor);
    setCheckedValues('frioCalorDetalles', s.frioCalorDetalles);
    document.getElementById('frioCalorObs').value = s.frioCalorObs || '';
    setCheckedValues('sudor', s.sudor);
    document.getElementById('sudorObs').value = s.sudorObs || '';
    setCheckedValues('apetito', s.apetito);
    setCheckedValues('saborPref', s.saborPref);
    setCheckedValues('sed', s.sed);
    setCheckedValues('sedTemp', s.sedTemp);
    setCheckedValues('heces', s.heces);
    document.getElementById('hecesObs').value = s.hecesObs || '';
    setCheckedValues('orina', s.orina);
    document.getElementById('orinaColor').value = s.orinaColor || '';
    setCheckedValues('toraxResp', s.toraxResp);
    setCheckedValues('cefalea', s.cefalea);
    setCheckedValues('bocaEstomago', s.bocaEstomago);
    setCheckedValues('constitucional', s.constitucional);
    setCheckedValues('menstCiclo', s.menstCiclo);
    setCheckedValues('menstCantidad', s.menstCantidad);
    setCheckedValues('menstColor', s.menstColor);
    setCheckedValues('menstOtros', s.menstOtros);
    document.getElementById('menstObs').value = s.menstObs || '';
    setCheckedValues('emociones', s.emociones);
    setCheckedValues('sueno', s.sueno);
    document.getElementById('horasSueno').value = s.horasSueno || '';
    setCheckedValues('oidos', s.oidos);
    setCheckedValues('ojos', s.ojos);
    setCheckedValues('energiaHorario', s.energiaHorario);
    setRadioValue('energiaComidas', s.energiaComidas);
    setRadioValue('energiaDescanso', s.energiaDescanso);

    const zd = rec?.zonasDolor || {};
    if (bodyMap) {
      bodyMap.setData(zd.mapaCorporal || { pins: [], strokes: [] });
      renderPinsList(zd.mapaCorporal?.pins || []);
    }
    nivelDolorInput.value = zd.nivelDolor !== undefined ? zd.nivelDolor : 5;
    window._updateEvaUI?.();
    document.getElementById('descripcionDolor').value = zd.descripcionDolor || '';
    document.getElementById('diagnosticoMtc').value = zd.diagnosticoMtc || '';

    if (treatmentCtrl) {
      treatmentCtrl.setData(rec?.tratamiento || null);
    }

    const seg = Array.isArray(rec?.seguimiento) ? rec.seguimiento : [];
    renderSessionRows(DEFAULT_SESSIONS_COUNT, seg);

    currentRecordLabel.textContent = dp.nombre || (currentRecordId ? 'Paciente sin nombre' : 'Nueva Ficha');
    window._updateSignatureCaption?.();
    syncClinicalAlertsAndSexUI();
    refreshSyndromeSuggestions();
    markClean();
  }

  // ==================== GUARDADO, LISTADO, EXPORTACIÓN E IMPRESIÓN ====================
  async function refreshSavedRecordsList() {
    allSavedRecords = await ClinicalDB.getAllRecords();
    savedCountBadge.textContent = String(allSavedRecords.length);
    renderFilteredSidebarList();
  }

  function renderFilteredSidebarList() {
    const q = (searchRecordsInput.value || '').trim().toLowerCase();
    const qCleanRut = RutUtils.cleanRut(q).toLowerCase();

    const filtered = allSavedRecords.filter((rec) => {
      if (!q) return true;
      const nom = (rec.datosPersonales?.nombre || '').toLowerCase();
      const rut = (rec.datosPersonales?.rut || '').toLowerCase();
      const rutClean = RutUtils.cleanRut(rut).toLowerCase();
      return nom.includes(q) || rut.includes(q) || (qCleanRut.length >= 3 && rutClean.includes(qCleanRut));
    });

    if (filtered.length === 0) {
      recordsListEl.innerHTML = `<div class="empty-records">${
        allSavedRecords.length === 0
          ? 'No hay fichas guardadas en este navegador aún.'
          : 'Sin coincidencias para la búsqueda.'
      }</div>`;
      return;
    }

    recordsListEl.innerHTML = '';
    filtered.forEach((rec) => {
      const item = document.createElement('div');
      item.className = 'record-item' + (rec.id === currentRecordId ? ' active' : '');
      const nombre = rec.datosPersonales?.nombre || 'Paciente sin nombre';
      const rut = rec.datosPersonales?.rut || 'Sin RUT';
      const fecha = rec.updatedAt ? new Date(rec.updatedAt).toLocaleDateString('es-CL') : '';

      item.innerHTML = `
        <div class="record-item-info">
          <div class="record-item-name">${escapeHtml(nombre)}</div>
          <div class="record-item-meta">
            <span>${escapeHtml(rut)}</span>
            <span>·</span>
            <span>${escapeHtml(fecha)}</span>
          </div>
        </div>
        <button type="button" class="record-delete-btn" title="Eliminar ficha">🗑</button>
      `;

      item.addEventListener('click', (e) => {
        if (e.target.closest('.record-delete-btn')) return;
        if (isDirty && !confirm('Hay cambios sin guardar en la ficha actual. ¿Desea cargar otra ficha de todos modos?')) {
          return;
        }
        populateFormRecord(rec);
        renderFilteredSidebarList();
      });

      item.querySelector('.record-delete-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm(`¿Eliminar permanentemente la ficha de "${nombre}"?`)) return;
        await ClinicalDB.deleteRecord(rec.id);
        if (currentRecordId === rec.id) {
          populateFormRecord({});
        }
        await refreshSavedRecordsList();
        showToast('Ficha eliminada');
      });

      recordsListEl.appendChild(item);
    });
  }

  async function handleSave() {
    const rec = collectFormRecord();
    if (!rec.datosPersonales.nombre && !rec.datosPersonales.rut) {
      showToast('Ingrese al menos el Nombre o RUT del paciente antes de guardar');
      document.getElementById('nombre').focus();
      return;
    }
    const saved = await ClinicalDB.saveRecord(rec);
    currentRecordId = saved.id;
    currentCreatedAt = saved.createdAt;
    currentRecordLabel.textContent = saved.datosPersonales.nombre || saved.datosPersonales.rut;
    markClean();
    await refreshSavedRecordsList();
    showToast('✓ Ficha clínica guardada correctamente');
  }

  function downloadJsonObject(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function bindActions() {
    form.addEventListener('input', (e) => {
      if (e.target === rutInput || e.target === nombreInput || e.target === fechaNacInput || e.target === nivelDolorInput) return;
      syncClinicalAlertsAndSexUI();
      refreshSyndromeSuggestions();
      markDirty();
    });
    form.addEventListener('change', () => {
      syncClinicalAlertsAndSexUI();
      refreshSyndromeSuggestions();
      markDirty();
    });

    const synStripLink = document.querySelector('#syndromeLiveStrip a[href="#syndromeAnalysisCard"]');
    synStripLink?.addEventListener('click', (e) => {
      const target = document.getElementById('syndromeAnalysisCard');
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    document.getElementById('btnSaveTop').addEventListener('click', handleSave);
    document.getElementById('btnSaveBottom').addEventListener('click', handleSave);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    });

    document.getElementById('btnNewRecord').addEventListener('click', () => {
      if (isDirty && !confirm('Hay cambios sin guardar. ¿Iniciar una nueva ficha en blanco?')) return;
      populateFormRecord({});
      renderFilteredSidebarList();
      showToast('Nueva ficha lista');
    });

    searchRecordsInput.addEventListener('input', renderFilteredSidebarList);

    document.getElementById('btnAddSession').addEventListener('click', () => {
      const nextNum = sessionsTbody.querySelectorAll('.session-row').length + 1;
      appendSingleSessionRow(nextNum, {});
      markDirty();
    });

    document.getElementById('btnExportJson').addEventListener('click', () => {
      const rec = collectFormRecord();
      const slug = (rec.datosPersonales.nombre || rec.datosPersonales.rut || 'paciente')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      downloadJsonObject(rec, `ficha-vsa-${slug || 'nueva'}.json`);
      showToast('Archivo JSON exportado');
    });

    document.getElementById('btnExportAllBackup').addEventListener('click', async () => {
      const list = await ClinicalDB.getAllRecords();
      if (list.length === 0) {
        showToast('No hay fichas guardadas para respaldar');
        return;
      }
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadJsonObject({ backupCentroVidaSanaAustral: true, exportedAt: new Date().toISOString(), fichas: list }, `respaldo-fichas-vsa-${dateStr}.json`);
      showToast(`Respaldo exportado (${list.length} fichas)`);
    });

    const importInput = document.getElementById('inputImportJson');
    document.getElementById('btnImportJson').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', async () => {
      const file = importInput.files?.[0];
      importInput.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);

        if (parsed && parsed.backupCentroVidaSanaAustral && Array.isArray(parsed.fichas)) {
          for (const f of parsed.fichas) {
            await ClinicalDB.saveRecord(f);
          }
          await refreshSavedRecordsList();
          showToast(`Se importaron ${parsed.fichas.length} fichas del respaldo`);
          return;
        }

        const normalized = normalizeImportedRecord(parsed);
        const saved = await ClinicalDB.saveRecord(normalized);
        populateFormRecord(saved);
        await refreshSavedRecordsList();
        showToast('Ficha importada y guardada');
      } catch (err) {
        alert('No se pudo leer el archivo JSON seleccionado: ' + err.message);
      }
    });

    document.getElementById('btnPrintPdf').addEventListener('click', () => {
      prepareForPrint();
      setTimeout(() => window.print(), 140);
    });

    const copyPulseBtn = document.getElementById('btnCopyPulseSummary');
    if (copyPulseBtn) {
      copyPulseBtn.addEventListener('click', () => {
        const res = window._latestPulseAnalysis;
        if (!res || !res.hasAnySelection) return;
        const pulsoNotas = document.getElementById('pulsoNotas');
        const parts = [];
        if (res.combinedFormula) {
          parts.push(`${res.combinedFormula.titulo}: ${res.combinedFormula.lectura}`);
        }
        if (res.bars.length > 0) {
          parts.push('Tendencia sindrómica del pulso: ' + res.bars.slice(0, 3).map((b) => `${b.label} (${b.pct}%)`).join(', ') + '.');
        }
        const summaryText = parts.join('\n');
        pulsoNotas.value = pulsoNotas.value.trim() ? `${pulsoNotas.value.trim()}\n${summaryText}` : summaryText;
        markDirty();
        showToast('✓ Lectura agregada a Síntesis del pulso');
      });
    }
  }

  /**
   * Permite importar tanto fichas v2.0 como JSON de versiones anteriores si existieran.
   */
  function normalizeImportedRecord(raw) {
    if (raw && raw.datosPersonales) {
      return { ...raw, id: raw.id || null };
    }
    return {
      datosPersonales: {
        nombre: raw.nombre || '',
        rut: raw.rut || '',
        fechaNacimiento: raw.fechaNacimiento || '',
        edad: raw.edad || '',
        ocupacion: raw.ocupacion || '',
        telefono: raw.telefono || '',
        correo: raw.correo || '',
        motivoConsulta: raw.motivoConsulta || ''
      },
      lenguaPulso: {},
      sintomas: {},
      zonasDolor: {
        nivelDolor: raw.nivelDolor ?? 5,
        descripcionDolor: raw.descripcionDolor || ''
      },
      seguimiento: Array.isArray(raw.seguimiento) ? raw.seguimiento : []
    };
  }

  // ==================== MOTOR EN TIEMPO REAL DE SÍNDROMES MTC ====================
  function refreshPulseAnalysisUI(lpData, fullRec) {
    if (!window.PulseAnalyzerModule) return;
    const emptyEl = document.getElementById('pulseAnalyzerEmpty');
    const contentEl = document.getElementById('pulseAnalyzerContent');
    const discordanceEl = document.getElementById('pulseDiscordanceAlert');
    const combinedEl = document.getElementById('pulseCombinedBanner');
    const barsEl = document.getElementById('pulseBarsContainer');
    const meaningsEl = document.getElementById('pulseMeaningsList');

    if (!emptyEl || !contentEl) return;

    const res = PulseAnalyzerModule.analyzePulse(lpData, fullRec);
    window._latestPulseAnalysis = res;

    if (!res.hasAnySelection) {
      emptyEl.hidden = false;
      contentEl.hidden = true;
      return;
    }

    emptyEl.hidden = true;
    contentEl.hidden = false;

    if (discordanceEl) {
      if (res.discordance) {
        discordanceEl.hidden = false;
        discordanceEl.innerHTML = `<strong>⚠️ ${escapeHtml(res.discordance.split(':')[0])}:</strong>${escapeHtml(res.discordance.slice(res.discordance.indexOf(':') + 1))}`;
      } else {
        discordanceEl.hidden = true;
      }
    }

    if (res.combinedFormula) {
      combinedEl.hidden = false;
      combinedEl.innerHTML = `<strong>Orientación del Pulso: ${escapeHtml(res.combinedFormula.titulo)}</strong>${escapeHtml(res.combinedFormula.lectura)}`;
    } else {
      combinedEl.hidden = true;
    }

    if (res.bars.length === 0) {
      barsEl.innerHTML = '<div style="font-size:0.81rem; color:#15803d; font-weight:600; padding:0.6rem 0;">✓ Parámetros dentro del rango fisiológico / armónico.</div>';
    } else {
      barsEl.innerHTML = res.bars
        .map(
          (b) => `
          <div class="pulse-bar-row">
            <div class="pulse-bar-label-row">
              <span>${escapeHtml(b.label)}</span>
              <span style="color:${b.color}">${b.pct}%</span>
            </div>
            <div class="pulse-bar-track">
              <div class="pulse-bar-fill" style="width:${b.pct}%; background:${b.color};"></div>
            </div>
          </div>`
        )
        .join('');
    }

    const cardsHtml = res.items
      .map(
        (it) => `
        <div class="pulse-meaning-item" style="border-left-color:${it.catMeta.color}; background:${it.catMeta.bg}45;">
          <div class="pulse-meaning-top">
            <span class="pulse-meaning-title">${escapeHtml(it.titulo)}</span>
            <span class="pulse-meaning-badge" style="background:${it.catMeta.bg}; color:${it.catMeta.text}; border:1px solid ${it.catMeta.border};">
              ${escapeHtml(it.catMeta.label)}
            </span>
          </div>
          <div class="pulse-meaning-desc">${escapeHtml(it.significado)}</div>
        </div>`
      )
      .join('');

    const posHtml = res.posFindings
      .map(
        (pf) => `
        <div class="pulse-meaning-item" style="border-left-color:${pf.catMeta.color};">
          <div class="pulse-meaning-top">
            <span class="pulse-meaning-title">${escapeHtml(pf.pos)} ("${escapeHtml(pf.raw)}")</span>
            <span class="pulse-meaning-badge" style="background:${pf.catMeta.bg}; color:${pf.catMeta.text}; border:1px solid ${pf.catMeta.border};">
              ${escapeHtml(pf.catMeta.label)}
            </span>
          </div>
          <div class="pulse-meaning-desc">${escapeHtml(pf.interp)}</div>
        </div>`
      )
      .join('');

    meaningsEl.innerHTML = cardsHtml + posHtml;
  }

  function refreshSyndromeSuggestions() {
    const rec = collectFormRecord();
    refreshPulseAnalysisUI(rec.lenguaPulso, rec);
    if (!window.TcmSyndromeEngine) return;
    const stripSummary = document.getElementById('syndromeStripSummary');
    const signalsBadge = document.getElementById('syndromeSignalsBadge');
    const eightBox = document.getElementById('eightPrinciplesBox');
    const resultsContainer = document.getElementById('syndromeResultsContainer');
    const tab4Quick = document.getElementById('tab4QuickSyndromes');

    if (!resultsContainer) return;

    const analysis = TcmSyndromeEngine.analyzeRecord(rec);
    signalsBadge.textContent = `${analysis.totalSignals} ${analysis.totalSignals === 1 ? 'hallazgo activo' : 'hallazgos activos'}`;

    if (analysis.totalSignals === 0) {
      stripSummary.innerHTML = 'Seleccione síntomas (y opcionalmente lengua/pulso) para obtener posibles síndromes MTC en tiempo real.';
      eightBox.hidden = true;
      tab4Quick.hidden = true;
      resultsContainer.innerHTML = `
        <div class="syndrome-empty-state">
          Marque al menos <strong>2 o 3 síntomas</strong> del paciente arriba para visualizar los posibles síndromes en Medicina Tradicional China, sus principios terapéuticos y puntos sugeridos.
        </div>`;
      return;
    }

    // Mostrar Ocho Principios (Ba Gang)
    if (analysis.eightPrinciples) {
      const ep = analysis.eightPrinciples;
      eightBox.hidden = false;
      let html = `
        <span class="ba-gang-pill"><strong>Termorregulación:</strong> ${escapeHtml(ep.thermalLabel)}</span>
        <span class="ba-gang-pill"><strong>Naturaleza:</strong> ${escapeHtml(ep.natureLabel)}</span>
      `;
      if (ep.pathogens.length > 0) {
        html += `<span class="ba-gang-pill"><strong>Factores asociados:</strong> ${escapeHtml(ep.pathogens.join(' · '))}</span>`;
      }
      eightBox.innerHTML = html;
    }

    if (analysis.topSyndromes.length === 0) {
      stripSummary.innerHTML = `<strong>${analysis.totalSignals} hallazgos marcados</strong> — agregue algún síntoma o parámetro de lengua/pulso adicional para perfilar un síndrome específico.`;
      tab4Quick.hidden = true;
      resultsContainer.innerHTML = `
        <div class="syndrome-empty-state">
          Se detectan <strong>${analysis.totalSignals}</strong> hallazgos aislados, pero aún faltan signos acompañantes para confirmar un patrón sindrómico específico. Continúe marcando síntomas o parámetros de lengua/pulso.
        </div>`;
      return;
    }

    const top1 = analysis.topSyndromes[0];
    stripSummary.innerHTML = `Orientación principal: <strong>${escapeHtml(top1.nombre)}</strong> (${top1.confidencePct}% afinidad)` +
      (analysis.topSyndromes[1] ? ` · 2ª opción: <strong>${escapeHtml(analysis.topSyndromes[1].nombre)}</strong>` : '');

    // Renderizar tarjetas detalladas en Pestaña 3
    resultsContainer.innerHTML = '';
    analysis.topSyndromes.forEach((syn, idx) => {
      const card = document.createElement('div');
      card.className = 'syndrome-result-card' + (idx === 0 ? ' rank-1' : '');

      const tagsHtml = syn.matched
        .map((m) => {
          const prefix = m.source === 'lengua' ? 'Lengua: ' : m.source === 'pulso' ? 'Pulso: ' : m.source === 'dolor' ? 'Mapa: ' : '';
          return `<span class="matched-tag src-${escapeAttr(m.source)}">✓ ${escapeHtml(prefix + m.label)}</span>`;
        })
        .join('');

      card.innerHTML = `
        <div class="syndrome-card-top">
          <div class="syndrome-title-group">
            <h4>#${idx + 1} · ${escapeHtml(syn.nombre)}</h4>
            <div class="syndrome-pinyin">${escapeHtml(syn.pinyin)} · Sistema: ${escapeHtml(syn.organo)}</div>
          </div>
          <span class="affinity-badge ${escapeAttr(syn.affinityTier)}">${syn.confidencePct}% · ${escapeHtml(syn.affinityLabel)}</span>
        </div>
        <div class="affinity-meter"><div class="affinity-meter-fill" style="width:${syn.confidencePct}%"></div></div>
        <div style="font-size:0.81rem; color:var(--text-secondary);">${escapeHtml(syn.resumen)}</div>
        <div class="syndrome-matched-tags">${tagsHtml}</div>
        <div class="syndrome-clinical-meta">
          <div><strong>Principio Terapéutico:</strong> ${escapeHtml(syn.principio)}</div>
          <div><strong>Puntos Clásicos Sugeridos:</strong> ${escapeHtml(syn.puntos)}</div>
        </div>
        <div class="no-print" style="display:flex; justify-content:flex-end; margin-top:auto; padding-top:0.2rem;">
          <button type="button" class="btn btn-secondary btn-sm btn-apply-syndrome ${treatmentCtrl?.hasManualSyndrome(syn.id) ? 'added' : ''}">
            ${treatmentCtrl?.hasManualSyndrome(syn.id) ? '✓ En Diagnóstico y Tratamiento' : '+ Usar en Diagnóstico y Tratamiento'}
          </button>
        </div>
      `;

      card.querySelector('.btn-apply-syndrome').addEventListener('click', () => {
        applySyndromeToDiagnosisField(syn);
      });

      resultsContainer.appendChild(card);
    });

    // Botones rápidos en Pestaña 4 junto al cuadro de Diagnóstico MTC
    tab4Quick.hidden = false;
    tab4Quick.innerHTML = '<span style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Sugeridos por síntomas:</span>';
    analysis.topSyndromes.slice(0, 3).forEach((syn) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-syn-btn';
      btn.textContent = `+ ${syn.nombre} (${syn.confidencePct}%)`;
      btn.addEventListener('click', () => applySyndromeToDiagnosisField(syn));
      tab4Quick.appendChild(btn);
    });
  }

  function applySyndromeToDiagnosisField(syn) {
    const diagArea = document.getElementById('diagnosticoMtc');
    const newlySentToTreat = treatmentCtrl ? treatmentCtrl.addManualSyndrome(syn.id) : false;

    let addedToText = false;
    if (diagArea && !diagArea.value.includes(syn.nombre)) {
      const block =
        `• Síndrome: ${syn.nombre} (${syn.pinyin})\n` +
        `  Principio terapéutico: ${syn.principio}\n` +
        `  Puntos base sugeridos: ${syn.puntos}`;
      diagArea.value = diagArea.value.trim()
        ? `${diagArea.value.trim()}\n\n${block}`
        : block;
      addedToText = true;
    }

    refreshSyndromeSuggestions();
    markDirty();

    if (newlySentToTreat || addedToText) {
      showToast(`✓ "${syn.nombre}" pasado a Diagnóstico y a 5. Tratamiento`);
    } else {
      showToast(`"${syn.nombre}" ya está activo en Diagnóstico y en 5. Tratamiento`);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }
})();
