/**
 * Módulo de Firma Digital en Pantalla (Mouse, Touch y Stylus)
 * Soporta pantallas Retina (devicePixelRatio), suavizado Bezier, deshacer y sello de tiempo.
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

    redraw() {
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width || this.canvas.width;
      const h = rect.height || this.canvas.height;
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

      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.strokeStyle = this.strokeColor;

      for (const stroke of this.strokes) {
        if (!stroke || stroke.length === 0) continue;
        if (stroke.length === 1) {
          const p0 = stroke[0];
          this.ctx.fillStyle = this.strokeColor;
          this.ctx.beginPath();
          this.ctx.arc(p0.nx * w, p0.ny * h, 1.8, 0, Math.PI * 2);
          this.ctx.fill();
          continue;
        }

        this.ctx.beginPath();
        this.ctx.lineWidth = 2.2;
        this.ctx.moveTo(stroke[0].nx * w, stroke[0].ny * h);

        for (let i = 1; i < stroke.length - 1; i++) {
          const curr = stroke[i];
          const next = stroke[i + 1];
          const midX = ((curr.nx + next.nx) / 2) * w;
          const midY = ((curr.ny + next.ny) / 2) * h;
          this.ctx.quadraticCurveTo(curr.nx * w, curr.ny * h, midX, midY);
        }

        const last = stroke[stroke.length - 1];
        this.ctx.lineTo(last.nx * w, last.ny * h);
        this.ctx.stroke();
      }
    }

    undo() {
      if (this.strokes.length > 0) {
        this.strokes.pop();
        if (this.strokes.length === 0) {
          this.signedAt = null;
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
      this._cachedImg = null;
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
      let dataUrl = this.externalDataUrl || '';
      try {
        if (this.canvas.width > 0 && this.canvas.height > 0 && this.strokes.length > 0) {
          dataUrl = this.canvas.toDataURL('image/png');
        }
      } catch (_) {}

      return {
        hasSignature: true,
        signedAt: this.signedAt,
        strokes: this.strokes,
        dataUrl
      };
    }

    setData(data) {
      if (!data || !data.hasSignature) {
        this.strokes = [];
        this.signedAt = null;
        this.externalDataUrl = null;
        this._cachedImg = null;
        this.redraw();
        return;
      }
      this.strokes = Array.isArray(data.strokes) ? JSON.parse(JSON.stringify(data.strokes)) : [];
      this.signedAt = data.signedAt || null;
      this.externalDataUrl = this.strokes.length === 0 ? data.dataUrl || null : null;
      this.resize();
      this.redraw();
    }
  }

  return { SignaturePad };
})();
