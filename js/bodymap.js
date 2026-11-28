/**
 * Mapa Corporal Anatómico Interactivo (Vista Anterior y Posterior)
 * Trabaja sobre coordenadas normalizadas (0..1) encima de assets/body-map.jpg
 * con detección automática de región anatómica y lateralidad real del paciente.
 */
window.BodyMapModule = (function () {
  const PAIN_TYPES = {
    agudo: {
      id: 'agudo',
      label: 'Dolor agudo / punzante',
      short: 'Agudo',
      color: '#dc2626',
      fill: 'rgba(220, 38, 38, 0.28)'
    },
    sordo: {
      id: 'sordo',
      label: 'Contractura / dolor sordo',
      short: 'Contractura',
      color: '#ea580c',
      fill: 'rgba(234, 88, 12, 0.28)'
    },
    irradiado: {
      id: 'irradiado',
      label: 'Irradiación / eléctrico',
      short: 'Irradiado',
      color: '#9333ea',
      fill: 'rgba(147, 51, 234, 0.26)'
    },
    parestesia: {
      id: 'parestesia',
      label: 'Adormecimiento / frío',
      short: 'Parestesia',
      color: '#0284c7',
      fill: 'rgba(2, 132, 199, 0.26)'
    },
    punto: {
      id: 'punto',
      label: 'Punto Ashi / Acupuntura',
      short: 'Punto Ashi',
      color: '#15803d',
      fill: 'rgba(21, 128, 61, 0.28)'
    }
  };

  /**
   * Detecta región anatómica aproximada según (nx, ny) en la lámina doble:
   * Mitad izquierda (nx < 0.50): Vista Anterior (eje central ~ 0.252)
   *   - nx < 0.252 => Lado Derecho del paciente
   *   - nx > 0.252 => Lado Izquierdo del paciente
   * Mitad derecha (nx >= 0.50): Vista Posterior (eje central ~ 0.748)
   *   - nx < 0.748 => Lado Izquierdo del paciente
   *   - nx > 0.748 => Lado Derecho del paciente
   */
  function detectAnatomicalRegion(nx, ny) {
    const isAnterior = nx < 0.5;
    const centerX = isAnterior ? 0.252 : 0.748;
    const dx = nx - centerX;
    const absDx = Math.abs(dx);
    const centralBand = absDx < 0.022;

    let side = '';
    if (!centralBand) {
      if (isAnterior) {
        side = dx < 0 ? 'derecho' : 'izquierdo';
      } else {
        side = dx < 0 ? 'izquierdo' : 'derecho';
      }
    }
    const sideFem = side === 'derecho' ? 'derecha' : side === 'izquierdo' ? 'izquierda' : '';

    // Cabeza y cara / cráneo
    if (ny < 0.155) {
      if (isAnterior) {
        if (ny < 0.085) return 'Región frontal / cefálica anterior';
        if (centralBand) return 'Rostro central / nasal-mentoniano';
        return `Región facial / ATM ${sideFem}`;
      } else {
        if (ny < 0.095) return 'Región parietal / vértice craneal';
        return centralBand ? 'Región occipital' : `Región suboccipital ${sideFem}`;
      }
    }

    // Cuello / Cervical
    if (ny < 0.205) {
      if (isAnterior) {
        return centralBand ? 'Cuello anterior / garganta' : `Cuello anterolateral ${side}`;
      }
      return centralBand ? 'Columna cervical (C1–C7)' : `Trapecio superior / paravertebral cervical ${side}`;
    }

    // Extremidad superior (brazos quedan por fuera del tronco absDx > 0.075 en tórax o > 0.085 más abajo)
    const isUpperLimb =
      (ny >= 0.205 && ny < 0.27 && absDx > 0.068) ||
      (ny >= 0.27 && ny < 0.42 && absDx > 0.072) ||
      (ny >= 0.42 && ny < 0.60 && absDx > 0.085);

    if (isUpperLimb) {
      if (ny < 0.265) return `Hombro / deltoides ${side}`;
      if (ny < 0.355) return isAnterior ? `Brazo anterior (bíceps) ${side}` : `Brazo posterior (tríceps) ${side}`;
      if (ny < 0.405) return isAnterior ? `Pliegue del codo ${side}` : `Codo / olécranon ${side}`;
      if (ny < 0.495) return isAnterior ? `Antebrazo anterior ${side}` : `Antebrazo posterior ${side}`;
      if (ny < 0.53) return `Muñeca ${sideFem}`;
      return isAnterior ? `Mano / palma ${sideFem}` : `Mano / dorso ${side}`;
    }

    // Tronco superior (tórax / dorsal-escapular)
    if (ny < 0.355) {
      if (isAnterior) {
        if (ny < 0.24) return centralBand ? 'Manubrio esternal' : `Región infraclavicular ${sideFem}`;
        return centralBand ? 'Región esternal / precordial' : `Tórax / pectoral ${side}`;
      } else {
        if (centralBand) return 'Columna dorsal alta (T1–T7)';
        return ny < 0.31 ? `Región escapular / interescapular ${sideFem}` : `Región dorsal media ${sideFem}`;
      }
    }

    // Tronco medio-inferior (abdomen / lumbar)
    if (ny < 0.46) {
      if (isAnterior) {
        if (ny < 0.40) return centralBand ? 'Epigastrio' : `Hipocondrio ${side}`;
        return centralBand ? 'Mesogastrio / periumbilical' : `Flanco abdominal ${side}`;
      } else {
        if (ny < 0.395) return centralBand ? 'Columna dorsolumbar (T8–L1)' : `Zona dorsolumbar ${sideFem}`;
        return centralBand ? 'Columna lumbar (L1–L5)' : `Región lumbar / cuadrado lumbar ${side}`;
      }
    }

    // Pelvis / Cadera / Glúteo
    if (ny < 0.555) {
      if (isAnterior) {
        if (centralBand) return 'Hipogastrio / sínfisis púbica';
        return absDx > 0.055 ? `Cadera / región trocantérea ${sideFem}` : `Fosa ilíaca / ingle ${sideFem}`;
      } else {
        if (centralBand) return 'Región lumbosacra / sacrococcígea';
        return absDx > 0.058 ? `Cadera posterolateral ${sideFem}` : `Región glútea / piriforme ${side}`;
      }
    }

    // Muslo
    if (ny < 0.695) {
      const latSide = side || (isAnterior ? (dx < 0 ? 'derecho' : 'izquierdo') : (dx < 0 ? 'izquierdo' : 'derecho'));
      return isAnterior ? `Muslo anterior (cuádriceps) ${latSide}` : `Muslo posterior (isquiotibial) ${latSide}`;
    }

    // Rodilla / Hueco poplíteo
    if (ny < 0.76) {
      const latFem = sideFem || (isAnterior ? (dx < 0 ? 'derecha' : 'izquierda') : (dx < 0 ? 'izquierda' : 'derecha'));
      return isAnterior ? `Rodilla anterior ${latFem}` : `Hueco poplíteo / rodilla posterior ${latFem}`;
    }

    // Pierna / Pantorrilla
    if (ny < 0.91) {
      const latFem = sideFem || (isAnterior ? (dx < 0 ? 'derecha' : 'izquierda') : (dx < 0 ? 'izquierda' : 'derecha'));
      return isAnterior ? `Pierna / región tibial ${latFem}` : `Pantorrilla / gemelos ${latFem}`;
    }

    // Tobillo y Pie
    const latSide = side || (isAnterior ? (dx < 0 ? 'derecho' : 'izquierdo') : (dx < 0 ? 'izquierdo' : 'derecho'));
    if (ny < 0.945) {
      return isAnterior ? `Tobillo anterior ${latSide}` : `Tobillo / tendón de Aquiles ${latSide}`;
    }
    return isAnterior ? `Dorso del pie / ortejos ${latSide}` : `Talón / planta del pie ${latSide}`;
  }

  class BodyMapController {
    constructor(options) {
      this.container = options.container;
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.bgImage = options.bgImage;
      this.onChange = options.onChange || (() => {});

      this.mode = 'pin'; // 'pin' | 'brush'
      this.activeType = 'agudo';
      this.pins = []; // [{ id, nx, ny, type, region, note }]
      this.strokes = []; // [{ type, points: [{nx, ny}] }]
      this.history = []; // ['pin', 'stroke']

      this.isPainting = false;
      this.currentStroke = null;
      this.hoveredPinId = null;

      this._bindEvents();
      if (this.bgImage.complete) {
        this.resize();
      } else {
        this.bgImage.addEventListener('load', () => this.resize());
      }
    }

    _bindEvents() {
      const getNorm = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const w = rect.width || 1;
        const h = rect.height || 1;
        return {
          nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / w)),
          ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / h)),
          w,
          h
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        const { nx, ny, w, h } = getNorm(e);

        if (this.mode === 'pin') {
          // Check if clicking an existing pin to focus/edit it, or add a new pin
          const hit = this._findPinNear(nx, ny, w, h);
          if (hit) {
            this.onChange(this.getData(), hit.id);
            return;
          }
          const region = detectAnatomicalRegion(nx, ny);
          const newPin = {
            id: 'pin_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
            nx: Number(nx.toFixed(4)),
            ny: Number(ny.toFixed(4)),
            type: this.activeType,
            region,
            note: ''
          };
          this.pins.push(newPin);
          this.history.push({ kind: 'pin', id: newPin.id });
          this.redraw();
          this.onChange(this.getData(), newPin.id);
        } else {
          this.canvas.setPointerCapture?.(e.pointerId);
          this.isPainting = true;
          this.currentStroke = {
            id: 'str_' + Date.now(),
            type: this.activeType,
            points: [{ nx: Number(nx.toFixed(4)), ny: Number(ny.toFixed(4)) }]
          };
          this.strokes.push(this.currentStroke);
          this.history.push({ kind: 'stroke', id: this.currentStroke.id });
          this.redraw();
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const { nx, ny, w, h } = getNorm(e);
        if (this.mode === 'brush' && this.isPainting && this.currentStroke) {
          e.preventDefault();
          const pts = this.currentStroke.points;
          const last = pts[pts.length - 1];
          const dx = nx - last.nx;
          const dy = ny - last.ny;
          if (dx * dx + dy * dy > 0.000015) {
            pts.push({ nx: Number(nx.toFixed(4)), ny: Number(ny.toFixed(4)) });
            this.redraw();
          }
        } else if (this.mode === 'pin') {
          const hit = this._findPinNear(nx, ny, w, h);
          const nextHover = hit ? hit.id : null;
          if (nextHover !== this.hoveredPinId) {
            this.hoveredPinId = nextHover;
            this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';
            this.redraw();
          }
        }
      });

      const stopPaint = (e) => {
        if (!this.isPainting) return;
        e.preventDefault();
        this.isPainting = false;
        this.currentStroke = null;
        this.redraw();
        this.onChange(this.getData());
      };

      this.canvas.addEventListener('pointerup', stopPaint);
      this.canvas.addEventListener('pointercancel', stopPaint);
      window.addEventListener('resize', () => this.resize());
    }

    _findPinNear(nx, ny, w, h) {
      const radiusPx = 15;
      for (let i = this.pins.length - 1; i >= 0; i--) {
        const p = this.pins[i];
        const dx = (p.nx - nx) * w;
        const dy = (p.ny - ny) * h;
        if (dx * dx + dy * dy <= radiusPx * radiusPx) {
          return p;
        }
      }
      return null;
    }

    setMode(mode) {
      this.mode = mode === 'brush' ? 'brush' : 'pin';
      this.canvas.style.cursor = 'crosshair';
    }

    setActiveType(type) {
      if (PAIN_TYPES[type]) {
        this.activeType = type;
      }
    }

    resize() {
      const rect = this.bgImage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.max(window.devicePixelRatio || 1, 1);
      this.canvas.style.width = rect.width + 'px';
      this.canvas.style.height = rect.height + 'px';
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.redraw();
    }

    redraw(targetCtx = null, customW = null, customH = null) {
      const ctx = targetCtx || this.ctx;
      const rect = this.bgImage.getBoundingClientRect();
      const w = customW || rect.width || 1;
      const h = customH || rect.height || 1;

      if (!targetCtx) {
        ctx.clearRect(0, 0, w, h);
      }

      // 1. Draw brush strokes (zones / radiations)
      for (const stroke of this.strokes) {
        const meta = PAIN_TYPES[stroke.type] || PAIN_TYPES.agudo;
        const pts = stroke.points || [];
        if (pts.length === 0) continue;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = meta.fill;
        ctx.lineWidth = Math.max(14, w * 0.024);

        if (pts.length === 1) {
          ctx.fillStyle = meta.fill;
          ctx.beginPath();
          ctx.arc(pts[0].nx * w, pts[0].ny * h, Math.max(8, w * 0.012), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(pts[0].nx * w, pts[0].ny * h);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = ((pts[i].nx + pts[i + 1].nx) / 2) * w;
            const my = ((pts[i].ny + pts[i + 1].ny) / 2) * h;
            ctx.quadraticCurveTo(pts[i].nx * w, pts[i].ny * h, mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.nx * w, last.ny * h);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Draw numbered pins
      this.pins.forEach((pin, idx) => {
        const meta = PAIN_TYPES[pin.type] || PAIN_TYPES.agudo;
        const x = pin.nx * w;
        const y = pin.ny * h;
        const isHovered = pin.id === this.hoveredPinId;
        const r = Math.max(10, Math.min(13, w * 0.016)) + (isHovered ? 2 : 0);

        ctx.save();
        // Soft outer pulse ring
        ctx.beginPath();
        ctx.fillStyle = meta.fill;
        ctx.arc(x, y, r + 5, 0, Math.PI * 2);
        ctx.fill();

        // Crisp circle with white border
        ctx.beginPath();
        ctx.fillStyle = meta.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
        ctx.shadowBlur = 4;
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Pin index number
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(r * 1.02)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), x, y + 0.5);
        ctx.restore();
      });
    }

    updatePinNote(pinId, note) {
      const p = this.pins.find((item) => item.id === pinId);
      if (p) {
        p.note = note;
        this.onChange(this.getData());
      }
    }

    removePin(pinId) {
      this.pins = this.pins.filter((p) => p.id !== pinId);
      this.history = this.history.filter((h) => !(h.kind === 'pin' && h.id === pinId));
      this.redraw();
      this.onChange(this.getData());
    }

    undo() {
      const last = this.history.pop();
      if (!last) {
        if (this.pins.length > 0) this.pins.pop();
        else if (this.strokes.length > 0) this.strokes.pop();
      } else if (last.kind === 'pin') {
        this.pins = this.pins.filter((p) => p.id !== last.id);
      } else if (last.kind === 'stroke') {
        this.strokes = this.strokes.filter((s) => s.id !== last.id);
      }
      this.redraw();
      this.onChange(this.getData());
    }

    clear() {
      this.pins = [];
      this.strokes = [];
      this.history = [];
      this.redraw();
      this.onChange(this.getData());
    }

    getData() {
      return {
        pins: JSON.parse(JSON.stringify(this.pins)),
        strokes: JSON.parse(JSON.stringify(this.strokes))
      };
    }

    setData(data) {
      this.pins = Array.isArray(data?.pins) ? JSON.parse(JSON.stringify(data.pins)) : [];
      this.strokes = Array.isArray(data?.strokes) ? JSON.parse(JSON.stringify(data.strokes)) : [];
      this.history = [
        ...this.strokes.map((s) => ({ kind: 'stroke', id: s.id })),
        ...this.pins.map((p) => ({ kind: 'pin', id: p.id }))
      ];
      this.resize();
      this.redraw();
    }

    /**
     * Genera una imagen combinada (fondo anatómico + trazos + pines) lista para impresión / PDF.
     */
    renderCompositeDataUrl() {
      try {
        const natW = this.bgImage.naturalWidth || 1200;
        const natH = this.bgImage.naturalHeight || 900;
        const off = document.createElement('canvas');
        off.width = natW;
        off.height = natH;
        const octx = off.getContext('2d');
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, natW, natH);
        octx.drawImage(this.bgImage, 0, 0, natW, natH);
        this.redraw(octx, natW, natH);
        return off.toDataURL('image/jpeg', 0.92);
      } catch (_) {
        return '';
      }
    }
  }

  return {
    PAIN_TYPES,
    detectAnatomicalRegion,
    BodyMapController
  };
})();
