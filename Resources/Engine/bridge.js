// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// HostBridge — Zero-allocation Float64Array Canvas 2D command buffer encoder
// & native macOS runtime coordinator for CatController, CatRig, and CursorStyles.
"use strict";
(function (root) {
  const { CatRig, CatClips, CatController, CursorStyles } = root;

  // Opcodes shared 1-to-1 with CanvasReplayView.swift
  const OP_SAVE = 1;
  const OP_RESTORE = 2;
  const OP_TRANSLATE = 3;
  const OP_SCALE = 4;
  const OP_ROTATE = 5;
  const OP_TRANSFORM = 6;
  const OP_BEGIN_PATH = 7;
  const OP_CLOSE_PATH = 8;
  const OP_MOVE_TO = 9;
  const OP_LINE_TO = 10;
  const OP_QUAD_TO = 11;
  const OP_BEZIER_TO = 12;
  const OP_ARC = 13;
  const OP_ELLIPSE = 14;
  const OP_RECT = 15;
  const OP_FILL = 16;
  const OP_STROKE = 17;
  const OP_CLIP = 18;

  const CAP_CODES = { butt: 0, round: 1, square: 2 };
  const JOIN_CODES = { miter: 0, round: 1, bevel: 2 };

  // Fast cached CSS color parser -> [r, g, b, a] in 0..1
  const colorCache = new Map([
    ["transparent", [0, 0, 0, 0]],
    ["#fff", [1, 1, 1, 1]],
    ["#ffffff", [1, 1, 1, 1]],
    ["#000", [0, 0, 0, 1]],
    ["#000000", [0, 0, 0, 1]],
  ]);

  function parseHexNibble(code) {
    if (code >= 48 && code <= 57) return code - 48;
    if (code >= 65 && code <= 70) return code - 55;
    if (code >= 97 && code <= 102) return code - 87;
    return 0;
  }

  function parseColor(str) {
    if (typeof str !== "string" || !str) return [0, 0, 0, 1];
    const cached = colorCache.get(str);
    if (cached) return cached;

    let out = [0, 0, 0, 1];
    if (str.charCodeAt(0) === 35) {
      // '#'
      if (str.length === 4) {
        const r = parseHexNibble(str.charCodeAt(1));
        const g = parseHexNibble(str.charCodeAt(2));
        const b = parseHexNibble(str.charCodeAt(3));
        out = [(r * 17) / 255, (g * 17) / 255, (b * 17) / 255, 1];
      } else if (str.length >= 7) {
        const r =
          (parseHexNibble(str.charCodeAt(1)) << 4) |
          parseHexNibble(str.charCodeAt(2));
        const g =
          (parseHexNibble(str.charCodeAt(3)) << 4) |
          parseHexNibble(str.charCodeAt(4));
        const b =
          (parseHexNibble(str.charCodeAt(5)) << 4) |
          parseHexNibble(str.charCodeAt(6));
        let a = 1;
        if (str.length >= 9) {
          a =
            ((parseHexNibble(str.charCodeAt(7)) << 4) |
              parseHexNibble(str.charCodeAt(8))) /
            255;
        }
        out = [r / 255, g / 255, b / 255, a];
      }
      if (colorCache.size < 512) colorCache.set(str, out);
      return out;
    }

    // rgb(...) or rgba(...)
    const lp = str.indexOf("(");
    const rp = str.lastIndexOf(")");
    if (lp > 0 && rp > lp) {
      const parts = str.slice(lp + 1, rp).split(",");
      if (parts.length >= 3) {
        const r = (+parts[0] || 0) / 255;
        const g = (+parts[1] || 0) / 255;
        const b = (+parts[2] || 0) / 255;
        const a = parts.length >= 4 ? +parts[3] : 1;
        out = [
          r < 0 ? 0 : r > 1 ? 1 : r,
          g < 0 ? 0 : g > 1 ? 1 : g,
          b < 0 ? 0 : b > 1 ? 1 : b,
          a < 0 ? 0 : a > 1 ? 1 : isNaN(a) ? 1 : a,
        ];
      }
    }
    if (colorCache.size < 512) colorCache.set(str, out);
    return out;
  }

  class CommandBufferContext {
    constructor(capacity = 32768) {
      this.buf = new Float64Array(capacity);
      this.len = 0;
      this.stack = [];
      this.reset();
    }

    ensure(extra) {
      if (this.len + extra <= this.buf.length) return;
      let nextCap = this.buf.length * 2;
      while (nextCap < this.len + extra) nextCap *= 2;
      const grown = new Float64Array(nextCap);
      grown.set(this.buf);
      this.buf = grown;
    }

    reset() {
      this.len = 0;
      this.stack.length = 0;
      this._fill = [0, 0, 0, 1];
      this._fillStr = "#000000";
      this._stroke = [0, 0, 0, 1];
      this._strokeStr = "#000000";
      this.lineWidth = 1;
      this.lineCap = "butt";
      this.lineJoin = "miter";
      this.globalAlpha = 1;
      this.a = 1;
      this.b = 0;
      this.c = 0;
      this.d = 1;
      this.e = 0;
      this.f = 0;
    }

    get fillStyle() {
      return this._fillStr;
    }
    set fillStyle(v) {
      this._fillStr = v;
      this._fill = parseColor(v);
    }

    get strokeStyle() {
      return this._strokeStr;
    }
    set strokeStyle(v) {
      this._strokeStr = v;
      this._stroke = parseColor(v);
    }

    getTransform() {
      return {
        a: this.a,
        b: this.b,
        c: this.c,
        d: this.d,
        e: this.e,
        f: this.f,
      };
    }

    save() {
      this.stack.push({
        fill: this._fill,
        fillStr: this._fillStr,
        stroke: this._stroke,
        strokeStr: this._strokeStr,
        lw: this.lineWidth,
        lc: this.lineCap,
        lj: this.lineJoin,
        ga: this.globalAlpha,
        a: this.a,
        b: this.b,
        c: this.c,
        d: this.d,
        e: this.e,
        f: this.f,
      });
      this.ensure(1);
      this.buf[this.len++] = OP_SAVE;
    }

    restore() {
      const s = this.stack.pop();
      if (s) {
        this._fill = s.fill;
        this._fillStr = s.fillStr;
        this._stroke = s.stroke;
        this._strokeStr = s.strokeStr;
        this.lineWidth = s.lw;
        this.lineCap = s.lc;
        this.lineJoin = s.lj;
        this.globalAlpha = s.ga;
        this.a = s.a;
        this.b = s.b;
        this.c = s.c;
        this.d = s.d;
        this.e = s.e;
        this.f = s.f;
      }
      this.ensure(1);
      this.buf[this.len++] = OP_RESTORE;
    }

    translate(tx, ty) {
      this.e += this.a * tx + this.c * ty;
      this.f += this.b * tx + this.d * ty;
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_TRANSLATE;
      b[i++] = tx;
      b[i++] = ty;
      this.len = i;
    }

    scale(sx, sy) {
      this.a *= sx;
      this.b *= sx;
      this.c *= sy;
      this.d *= sy;
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_SCALE;
      b[i++] = sx;
      b[i++] = sy;
      this.len = i;
    }

    rotate(ang) {
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const na = this.a * cos + this.c * sin;
      const nb = this.b * cos + this.d * sin;
      const nc = -this.a * sin + this.c * cos;
      const nd = -this.b * sin + this.d * cos;
      this.a = na;
      this.b = nb;
      this.c = nc;
      this.d = nd;
      this.ensure(2);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_ROTATE;
      b[i++] = ang;
      this.len = i;
    }

    transform(a, b, c, d, e, f) {
      const na = this.a * a + this.c * b;
      const nb = this.b * a + this.d * b;
      const nc = this.a * c + this.c * d;
      const nd = this.b * c + this.d * d;
      const ne = this.a * e + this.c * f + this.e;
      const nf = this.b * e + this.d * f + this.f;
      this.a = na;
      this.b = nb;
      this.c = nc;
      this.d = nd;
      this.e = ne;
      this.f = nf;
      this.ensure(7);
      const buf = this.buf;
      let i = this.len;
      buf[i++] = OP_TRANSFORM;
      buf[i++] = a;
      buf[i++] = b;
      buf[i++] = c;
      buf[i++] = d;
      buf[i++] = e;
      buf[i++] = f;
      this.len = i;
    }

    beginPath() {
      this.ensure(1);
      this.buf[this.len++] = OP_BEGIN_PATH;
    }

    closePath() {
      this.ensure(1);
      this.buf[this.len++] = OP_CLOSE_PATH;
    }

    moveTo(x, y) {
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_MOVE_TO;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    lineTo(x, y) {
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_LINE_TO;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    quadraticCurveTo(cpx, cpy, x, y) {
      this.ensure(5);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_QUAD_TO;
      b[i++] = cpx;
      b[i++] = cpy;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y) {
      this.ensure(7);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_BEZIER_TO;
      b[i++] = cp1x;
      b[i++] = cp1y;
      b[i++] = cp2x;
      b[i++] = cp2y;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    arc(x, y, radius, startAngle, endAngle, anticlockwise) {
      if (!(radius > 0)) return;
      this.ensure(7);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_ARC;
      b[i++] = x;
      b[i++] = y;
      b[i++] = radius;
      b[i++] = startAngle;
      b[i++] = endAngle;
      b[i++] = anticlockwise ? 1 : 0;
      this.len = i;
    }

    ellipse(x, y, rx, ry, rotation, startAngle, endAngle, anticlockwise) {
      if (!(rx > 0) || !(ry > 0)) return;
      this.ensure(9);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_ELLIPSE;
      b[i++] = x;
      b[i++] = y;
      b[i++] = rx;
      b[i++] = ry;
      b[i++] = rotation || 0;
      b[i++] = startAngle;
      b[i++] = endAngle;
      b[i++] = anticlockwise ? 1 : 0;
      this.len = i;
    }

    rect(x, y, w, h) {
      this.ensure(5);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_RECT;
      b[i++] = x;
      b[i++] = y;
      b[i++] = w;
      b[i++] = h;
      this.len = i;
    }

    fill() {
      const c = this._fill;
      const ga = isFinite(this.globalAlpha) ? this.globalAlpha : 1;
      const alpha = c[3] * ga;
      if (alpha <= 1e-4) return;
      this.ensure(5);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_FILL;
      b[i++] = c[0];
      b[i++] = c[1];
      b[i++] = c[2];
      b[i++] = alpha;
      this.len = i;
    }

    stroke() {
      const c = this._stroke;
      const ga = isFinite(this.globalAlpha) ? this.globalAlpha : 1;
      const alpha = c[3] * ga;
      if (alpha <= 1e-4 || !(this.lineWidth > 0)) return;
      this.ensure(8);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_STROKE;
      b[i++] = c[0];
      b[i++] = c[1];
      b[i++] = c[2];
      b[i++] = alpha;
      b[i++] = this.lineWidth;
      b[i++] = CAP_CODES[this.lineCap] || 0;
      b[i++] = JOIN_CODES[this.lineJoin] || 0;
      this.len = i;
    }

    clip() {
      this.ensure(1);
      this.buf[this.len++] = OP_CLIP;
    }

    clearRect() {}
    setLineDash() {}
  }

  // Dedicated encoders for companion window, cursor toy window, and settings preview
  const companionCtx = new CommandBufferContext(32768);
  const cursorCtx = new CommandBufferContext(4096);
  const previewCtx = new CommandBufferContext(32768);

  const SE = Math.sin(CatRig.ELEVATION);
  let baseScale = 0.65;
  let cursorScale = 1.0;
  let cursorStyleId = "arrow";
  let cursorState = null;
  let cursorPos = { x: 400, y: 400 };
  let isDragging = false;
  let hitRipples = [];

  function effectiveScale() {
    const animalSpec = CatRig.ANIMALS[CatRig.animal];
    return baseScale * ((animalSpec && animalSpec.scale) || 1);
  }

  const controller = CatController.create({
    x: 400,
    y: 400,
    scale: effectiveScale(),
    reducedMotion: false,
  });

  // Add subtle silent visual paw-impact ripple on swat hit!
  controller.on("hit", ({ side, x, y }) => {
    const s = effectiveScale();
    hitRipples.push({
      x,
      y,
      t: 0,
      s: side === "both" ? s * 1.35 : s,
    });
    if (hitRipples.length > 6) hitRipples.shift();
  });

  function setCursorStyle(id) {
    const spec = CursorStyles.get(id);
    cursorStyleId = spec.id;
    cursorState = spec.init ? spec.init() : {};
    return {
      id: spec.id,
      label: spec.label,
      needsOverlay: !!spec.needsOverlay,
      windowSize: spec.windowSize || 96,
    };
  }
  setCursorStyle("arrow");

  root.HostBridge = {
    companionBuffer: companionCtx.buf,
    cursorBuffer: cursorCtx.buf,
    previewBuffer: previewCtx.buf,

    getCoats() {
      return Object.entries(CatRig.COATS).map(([id, c]) => ({
        id,
        label: c.label,
        animal: c.animal || "cat",
        fur: c.fur,
      }));
    },

    getClips() {
      return CatClips.names.map((id) => ({
        id,
        label: (CatClips.clips[id] && CatClips.clips[id].label) || id,
      }));
    },

    getCursorStyles() {
      return CursorStyles.list();
    },

    setCoat(coatId) {
      if (!CatRig.COATS[coatId]) return false;
      const prevAnimal = CatRig.animal;
      CatRig.coat = coatId;
      CatClips.animal = CatRig.animal;
      if (CatRig.animal !== prevAnimal && typeof controller.refreshAnimal === "function") {
        controller.refreshAnimal();
      }
      controller.setScale(effectiveScale());
      return true;
    },

    setBaseScale(scale) {
      baseScale = Math.max(0.3, Math.min(1.6, +scale || 0.65));
      controller.setScale(effectiveScale());
      return this.getCompanionMetrics();
    },

    setCursorScale(scale) {
      cursorScale = Math.max(0.6, Math.min(2.0, +scale || 1.0));
    },

    setCursorStyle,

    setReducedMotion(flag) {
      controller.setReducedMotion(!!flag);
    },

    setDesktopBounds(minX, minY, maxX, maxY) {
      controller.setBounds(minX, minY, maxX, maxY);
    },

    getCompanionMetrics() {
      // Exact unclipped window box derived from app.js dirty-rect bounds:
      // [-118*s, -168*s] .. [+118*s, +74*s] + generous 20pt padding
      const s = effectiveScale();
      const pad = 20;
      const anchorX = Math.ceil(118 * s + pad);
      const anchorY = Math.ceil(168 * s + pad);
      const width = anchorX * 2;
      const height = anchorY + Math.ceil(74 * s + pad);
      return { width, height, anchorX, anchorY, scale: s };
    },

    pointerMove(x, y, nowMs) {
      cursorPos.x = x;
      cursorPos.y = y;
      controller.pointerMove(x, y, nowMs);
    },

    mouseDown(side, x, y, nowMs) {
      cursorPos.x = x;
      cursorPos.y = y;
      const spec = CursorStyles.get(cursorStyleId);
      if (spec && spec.click && cursorState) {
        spec.click(cursorState);
      }
      controller.press(side, x, y, nowMs);
    },

    dragStart(x, y, nowMs) {
      if (isDragging) return;
      isDragging = true;
      cursorPos.x = x;
      cursorPos.y = y;
      controller.pointerMove(x, y, nowMs);
      controller.grab({ height: 2, dy: 0 });
    },

    dragEnd() {
      if (!isDragging) return;
      isDragging = false;
      controller.drop();
    },

    scroll(dx, dy, nowMs) {
      controller.scroll(dx, dy, nowMs);
    },

    triggerAction(clipName) {
      controller.trigger(clipName);
    },

    stepFrame(dtSec, nowMs) {
      const snap = controller.update(dtSec, nowMs);
      const metrics = this.getCompanionMetrics();
      // Integer window origin + exact fractional sub-pixel drawing offset eliminates 1px window rounding jitter
      const winLeft = Math.floor(snap.x - metrics.anchorX);
      const winTop = Math.floor(snap.y - metrics.anchorY);
      const drawX = snap.x - winLeft;
      const drawY = snap.y - winTop;

      companionCtx.reset();

      // Render silent paw-impact ripples in local companion window coordinates
      for (let i = hitRipples.length - 1; i >= 0; i--) {
        const rip = hitRipples[i];
        rip.t += dtSec;
        if (rip.t >= 0.48) {
          hitRipples.splice(i, 1);
          continue;
        }
        const u = rip.t / 0.48;
        const ease = 1 - Math.pow(1 - u, 3);
        const r = rip.s * (8 + 32 * ease);
        const lx = rip.x - winLeft;
        const ly = rip.y - winTop;
        if (lx + r < 0 || lx - r > metrics.width || ly + r < 0 || ly - r > metrics.height) {
          continue;
        }
        companionCtx.beginPath();
        companionCtx.ellipse(lx, ly, r, r * SE, 0, 0, Math.PI * 2);
        companionCtx.fillStyle = `rgba(0,0,0,${(0.07 * (1 - u)).toFixed(3)})`;
        companionCtx.fill();
        companionCtx.lineWidth = 2.4 * (1 - u) + 0.5;
        companionCtx.strokeStyle = `rgba(246,246,243,${(1 - u).toFixed(3)})`;
        companionCtx.stroke();
      }

      CatRig.draw(companionCtx, snap.pose, {
        x: drawX,
        y: drawY,
        scale: snap.scale,
        coat: CatRig.coat,
        view: [0, 0, metrics.width, metrics.height],
      });

      // Keep buffer reference updated in case CommandBufferContext grew
      this.companionBuffer = companionCtx.buf;

      // Step & encode cursor toy overlay if active
      let cursorLen = 0;
      const cSpec = CursorStyles.get(cursorStyleId);
      const cWinSize = cSpec.windowSize || 96;
      const curWinLeft = Math.floor(cursorPos.x - cWinSize * 0.5);
      const curWinTop = Math.floor(cursorPos.y - cWinSize * 0.5);
      if (cSpec.needsOverlay) {
        if (!cursorState && cSpec.init) cursorState = cSpec.init();
        if (cSpec.step) cSpec.step(cursorState, dtSec, cursorPos.x, cursorPos.y);
        cursorCtx.reset();
        if (cSpec.draw) {
          cSpec.draw(
            cursorCtx,
            cursorState,
            cursorPos.x - curWinLeft,
            cursorPos.y - curWinTop,
            cursorPos.x,
            cursorPos.y,
            { scale: cursorScale }
          );
        }
        cursorLen = cursorCtx.len;
        this.cursorBuffer = cursorCtx.buf;
      }

      return {
        catX: snap.x,
        catY: snap.y,
        winLeft,
        winTop,
        winWidth: metrics.width,
        winHeight: metrics.height,
        anchorX: metrics.anchorX,
        anchorY: metrics.anchorY,
        state: snap.state,
        away: snap.away,
        companionCmdLen: companionCtx.len,
        cursorNeedsOverlay: !!cSpec.needsOverlay,
        cursorWinLeft: curWinLeft,
        cursorWinTop: curWinTop,
        cursorWinSize: cWinSize,
        cursorX: cursorPos.x,
        cursorY: cursorPos.y,
        cursorCmdLen: cursorLen,
      };
    },

    renderPreview(coatId, clipName, normTime, width, height, scale, yawArg) {
      previewCtx.reset();
      const savedCoat = CatRig.coat;
      const savedAnimal = CatClips.animal;
      if (CatRig.COATS[coatId]) {
        CatRig.coat = coatId;
        CatClips.animal = CatRig.animal;
      }
      const yaw = yawArg != null && isFinite(yawArg) ? yawArg : -Math.PI / 4;
      const clip = CatClips.clips[clipName] || CatClips.clips.idle;
      const pose = clip.pose(normTime % 1, yaw);
      pose.root.yaw += yaw;
      CatRig.draw(previewCtx, pose, {
        x: width * 0.5,
        y: height * 0.72,
        scale: (scale || 0.85) * ((CatRig.ANIMALS[CatRig.animal] && CatRig.ANIMALS[CatRig.animal].scale) || 1),
        coat: CatRig.coat,
        view: [0, 0, width, height],
      });
      CatRig.coat = savedCoat;
      CatClips.animal = savedAnimal;
      this.previewBuffer = previewCtx.buf;
      return previewCtx.len;
    },
  };
})(typeof globalThis < "u" ? globalThis : window);
