/**
 * Módulo de Firma Digital en Pantalla (Mouse, Touch y Stylus)
 * Soporta pantallas Retina (devicePixelRatio), suavizado Bezier, deshacer,
 * renderizado offscreen cuando la pestaña está oculta y sello de tiempo.
 */
window.SignaturePadModule = (function () {
  class SignaturePad {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onChange = options.onChange || (() => {});
      this.strokeColor = options.strokeColor || '#0f2942';
      this.minWidth = options.minWidth || 1.6;
      this.maxWidth = options.maxWidth || 3.1;

      this.strokes = []; // Array of arrays of normalized points { nx, ny }
      this.currentStroke = null;
      this.isDrawing = false;
      this.signedAt = null;
      this.externalDataUrl = null; // Used if loaded from legacy image only
      this.cachedDataUrl = '';

      this._bindEvents();
      this.resize();
    }

    _bindEvents() {
      const start = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        this.canvas.setPointerCapture?.(e.pointerId);
        const pt = this._getNormalizedPoint(e);
        this.isDrawing = true;
        this.externalDataUrl = null;
        this.currentStroke = [pt];
        this.strokes.push(this.currentStroke);
        if (!this.signedAt) {
          this.signedAt = new Date().toISOString();
        }
        this.redraw();
      };

      const move = (e) => {
        if (!this.isDrawing || !this.currentStroke) return;
        e.preventDefault();
        const pt = this._getNormalizedPoint(e);
        const last = this.currentStroke[this.currentStroke.length - 1];
        const dx = pt.nx - last.nx;
        const dy = pt.ny - last.ny;
        if (dx * dx + dy * dy > 0.000004) {
          this.currentStroke.push(pt);
          this.redraw();
        }
      };

      const end = (e) => {
        if (!this.isDrawing) return;
        e.preventDefault();
        this.isDrawing = false;
        this.currentStroke = null;
        this.signedAt = new Date().toISOString();
        this.redraw();
        this.cachedDataUrl = this._exportDataUrl();
        this.onChange(this.getData());
      };

      this.canvas.addEventListener('pointerdown', start);
      this.canvas.addEventListener('pointermove', move);
      this.canvas.addEventListener('pointerup', end);
      this.canvas.addEventListener('pointercancel', end);

      window.addEventListener('resize', () => this.resize());
    }

    _getNormalizedPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width || 1;
      const h = rect.height || 1;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / w));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / h));
      const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
      return { nx, ny, p: pressure };
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.max(window.devicePixelRatio || 1, 1);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.redraw();
    }

    _drawStrokesOnContext(ctx, w, h) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = this.strokeColor;

      for (const stroke of this.strokes) {
        if (!stroke || stroke.length === 0) continue;
        if (stroke.length === 1) {
          const p0 = stroke[0];
          ctx.fillStyle = this.strokeColor;
          ctx.beginPath();
          ctx.arc(p0.nx * w, p0.ny * h, 1.8, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        ctx.beginPath();
        ctx.lineWidth = 2.2;
        ctx.moveTo(stroke[0].nx * w, stroke[0].ny * h);

        for (let i = 1; i < stroke.length - 1; i++) {
          const curr = stroke[i];
          const next = stroke[i + 1];
          const midX = ((curr.nx + next.nx) / 2) * w;
          const midY = ((curr.ny + next.ny) / 2) * h;
          ctx.quadraticCurveTo(curr.nx * w, curr.ny * h, midX, midY);
        }

        const last = stroke[stroke.length - 1];
        ctx.lineTo(last.nx * w, last.ny * h);
        ctx.stroke();
      }
    }

    redraw() {
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) {
        return;
      }
      this.ctx.clearRect(0, 0, w, h);

      if (this.externalDataUrl && this.strokes.length === 0) {
        if (this._cachedImg && this._cachedImg.src === this.externalDataUrl) {
          this.ctx.drawImage(this._cachedImg, 0, 0, w, h);
        } else {
          const img = new Image();
          img.onload = () => {
            this._cachedImg = img;
            this.ctx.clearRect(0, 0, w, h);
            this.ctx.drawImage(img, 0, 0, w, h);
          };
          img.src = this.externalDataUrl;
        }
        return;
      }

      this._drawStrokesOnContext(this.ctx, w, h);
    }

    _exportDataUrl() {
      if (this.isEmpty()) return '';
      if (this.strokes.length === 0 && this.externalDataUrl) {
        return this.externalDataUrl;
      }
      try {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && this.canvas.width > 0 && this.canvas.height > 0) {
          return this.canvas.toDataURL('image/png');
        }
        // Si la pestaña 1 está oculta (width=0), renderizar en un canvas offscreen de alta resolución
        const off = document.createElement('canvas');
        const dpr = 2;
        const w = 640;
        const h = 190;
        off.width = w * dpr;
        off.height = h * dpr;
        const octx = off.getContext('2d');
        octx.scale(dpr, dpr);
        this._drawStrokesOnContext(octx, w, h);
        return off.toDataURL('image/png');
      } catch (_) {
        return this.cachedDataUrl || '';
      }
    }

    undo() {
      if (this.strokes.length > 0) {
        this.strokes.pop();
        if (this.strokes.length === 0) {
          this.signedAt = null;
          this.cachedDataUrl = '';
        } else {
          this.cachedDataUrl = this._exportDataUrl();
        }
        this.redraw();
        this.onChange(this.getData());
      } else if (this.externalDataUrl) {
        this.clear();
      }
    }

    clear() {
      this.strokes = [];
      this.currentStroke = null;
      this.signedAt = null;
      this.externalDataUrl = null;
      this.cachedDataUrl = '';
      this._cachedImg = null;
      this.ctx.clearRect(0, 0, this.canvas.width || 1, this.canvas.height || 1);
      this.redraw();
      this.onChange(this.getData());
    }

    isEmpty() {
      return this.strokes.length === 0 && !this.externalDataUrl;
    }

    getData() {
      if (this.isEmpty()) {
        return {
          hasSignature: false,
          signedAt: null,
          strokes: [],
          dataUrl: ''
        };
      }
      const dataUrl = this._exportDataUrl() || this.cachedDataUrl || this.externalDataUrl || '';
      this.cachedDataUrl = dataUrl;
      return {
        hasSignature: true,
        signedAt: this.signedAt,
        strokes: this.strokes,
        dataUrl
      };
    }

    setData(data) {
      // Limpiar siempre el buffer físico previo aunque la pestaña 1 esté oculta
      this.ctx.save();
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width || 1, this.canvas.height || 1);
      this.ctx.restore();

      if (!data || !data.hasSignature) {
        this.strokes = [];
        this.signedAt = null;
        this.externalDataUrl = null;
        this.cachedDataUrl = '';
        this._cachedImg = null;
        this.redraw();
        return;
      }
      this.strokes = Array.isArray(data.strokes) ? JSON.parse(JSON.stringify(data.strokes)) : [];
      this.signedAt = data.signedAt || null;
      this.externalDataUrl = this.strokes.length === 0 ? data.dataUrl || null : null;
      this.cachedDataUrl = data.dataUrl || this._exportDataUrl();
      this.resize();
      this.redraw();
    }
  }

  return { SignaturePad };
})();
