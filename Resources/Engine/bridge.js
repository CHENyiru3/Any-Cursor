// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// HostBridge — Zero-allocation Float64Array Canvas 2D command buffer encoder,
// cursor-clear tight window bounds solver, & 2-minute Giant Pet Screen Protection Scene.
"use strict";
(function (root) {
  const { CatPose, CatRig, CatClips, CatController, CursorStyles } = root;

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
  const TAU = Math.PI * 2;
  const SE = Math.sin(CatRig.ELEVATION);
  const CE = Math.cos(CatRig.ELEVATION);

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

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
      this.minX = 1e9;
      this.minY = 1e9;
      this.maxX = -1e9;
      this.maxY = -1e9;
      this._pMinX = 1e9;
      this._pMinY = 1e9;
      this._pMaxX = -1e9;
      this._pMaxY = -1e9;
      this._hasRootSlot = false;
    }

    beginRootOffset() {
      this.ensure(3);
      this.buf[0] = OP_TRANSLATE;
      this.buf[1] = 0;
      this.buf[2] = 0;
      this.len = 3;
      this._hasRootSlot = true;
    }

    rebaseRoot(dx, dy) {
      if (this._hasRootSlot) {
        this.buf[1] = dx;
        this.buf[2] = dy;
      }
    }

    markLocal(lx, ly) {
      const wx = this.a * lx + this.c * ly + this.e;
      const wy = this.b * lx + this.d * ly + this.f;
      if (wx < this._pMinX) this._pMinX = wx;
      if (wx > this._pMaxX) this._pMaxX = wx;
      if (wy < this._pMinY) this._pMinY = wy;
      if (wy > this._pMaxY) this._pMaxY = wy;
    }

    commitBounds(pad) {
      if (this._pMinX > this._pMaxX) return;
      const x0 = this._pMinX - pad;
      const y0 = this._pMinY - pad;
      const x1 = this._pMaxX + pad;
      const y1 = this._pMaxY + pad;
      if (x0 < this.minX) this.minX = x0;
      if (y0 < this.minY) this.minY = y0;
      if (x1 > this.maxX) this.maxX = x1;
      if (y1 > this.maxY) this.maxY = y1;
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
      this._pMinX = 1e9;
      this._pMinY = 1e9;
      this._pMaxX = -1e9;
      this._pMaxY = -1e9;
      this.ensure(1);
      this.buf[this.len++] = OP_BEGIN_PATH;
    }

    closePath() {
      this.ensure(1);
      this.buf[this.len++] = OP_CLOSE_PATH;
    }

    moveTo(x, y) {
      this.markLocal(x, y);
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_MOVE_TO;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    lineTo(x, y) {
      this.markLocal(x, y);
      this.ensure(3);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_LINE_TO;
      b[i++] = x;
      b[i++] = y;
      this.len = i;
    }

    quadraticCurveTo(cpx, cpy, x, y) {
      this.markLocal(cpx, cpy);
      this.markLocal(x, y);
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
      this.markLocal(cp1x, cp1y);
      this.markLocal(cp2x, cp2y);
      this.markLocal(x, y);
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
      this.markLocal(x - radius, y - radius);
      this.markLocal(x + radius, y - radius);
      this.markLocal(x - radius, y + radius);
      this.markLocal(x + radius, y + radius);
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
      const rot = rotation || 0;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const ex = Math.hypot(rx * cr, ry * sr);
      const ey = Math.hypot(rx * sr, ry * cr);
      this.markLocal(x - ex, y - ey);
      this.markLocal(x + ex, y - ey);
      this.markLocal(x - ex, y + ey);
      this.markLocal(x + ex, y + ey);
      this.ensure(9);
      const b = this.buf;
      let i = this.len;
      b[i++] = OP_ELLIPSE;
      b[i++] = x;
      b[i++] = y;
      b[i++] = rx;
      b[i++] = ry;
      b[i++] = rot;
      b[i++] = startAngle;
      b[i++] = endAngle;
      b[i++] = anticlockwise ? 1 : 0;
      this.len = i;
    }

    rect(x, y, w, h) {
      this.markLocal(x, y);
      this.markLocal(x + w, y);
      this.markLocal(x, y + h);
      this.markLocal(x + w, y + h);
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
      if (alpha > 0.032) this.commitBounds(0.5);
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
      const ctmScale = Math.max(
        Math.hypot(this.a, this.b),
        Math.hypot(this.c, this.d)
      );
      this.commitBounds(this.lineWidth * 0.6 * (ctmScale || 1) + 1.5);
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

  // Precomputed 3D yarn sphere curves for the giant Screen Scene virtual ball
  const SCENE_YARN_STRANDS = (() => {
    const curves = [];
    for (let axis = 0; axis < 3; axis++) {
      for (const sign of [1, -1]) {
        for (let band = -2; band <= 2; band++) {
          const pAxis = (axis + 1) % 3;
          const off = band * 0.27;
          const rad = Math.sqrt(1 - off * off);
          const pts = [];
          for (let step = -7; step <= 7; step++) {
            const ang = (step / 7) * 0.86;
            const v = [0, 0, 0];
            v[pAxis] = off;
            v[axis] = sign * rad * Math.cos(ang);
            v[3 - axis - pAxis] = rad * Math.sin(ang);
            if (
              Math.abs(v[axis]) >=
              Math.max(Math.abs(v[pAxis]), Math.abs(v[3 - axis - pAxis])) - 0.03
            ) {
              pts.push(v);
            }
          }
          if (pts.length > 1) curves.push(pts);
        }
      }
    }
    return curves;
  })();

  function rollBallMatrix(mat, dx, dy, radius) {
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-3 || radius <= 0) return mat;
    const ang = Math.min(0.6, dist / radius);
    const ax = dy / dist;
    const ay = -dx / dist;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const k = 1 - c;
    const rot = [
      k * ax * ax + c,
      -s * ay,
      k * ax * ay,
      s * ay,
      c,
      -s * ax,
      k * ax * ay,
      s * ax,
      k * ay * ay + c,
    ];
    const out = new Array(9);
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        out[r * 3 + col] =
          rot[r * 3] * mat[col] +
          rot[r * 3 + 1] * mat[3 + col] +
          rot[r * 3 + 2] * mat[6 + col];
      }
    }
    return out;
  }

  function clonePose(p) {
    const out = {};
    for (const k in p) out[k] = Object.assign({}, p[k]);
    return out;
  }

  function blendPoses(a, b, w) {
    if (!a || w >= 0.999) return b;
    if (w <= 0.001) return clonePose(a);
    const out = {};
    const angularKeys = {
      "root.yaw": 1,
      "root.roll": 1,
      "root.pitch": 1,
      "head.yaw": 1,
      "tail.phase": 1,
    };
    for (const grp in b) {
      out[grp] = {};
      const ga = a[grp] || b[grp];
      const gb = b[grp];
      for (const prop in gb) {
        const va = ga[prop] != null ? ga[prop] : gb[prop];
        const vb = gb[prop];
        if (angularKeys[grp + "." + prop]) {
          out[grp][prop] = va + wrapAngle(vb - va) * w;
        } else {
          out[grp][prop] = va + (vb - va) * w;
        }
      }
    }
    return out;
  }

  // Dedicated encoders for companion window, cursor toy window, and settings preview
  const companionCtx = new CommandBufferContext(32768);
  const cursorCtx = new CommandBufferContext(4096);
  const previewCtx = new CommandBufferContext(32768);

  let baseScale = 0.65;
  let cursorScale = 1.0;
  let cursorStyleId = "arrow";
  let cursorState = null;
  let cursorPos = { x: 400, y: 400 };
  let isDragging = false;
  let hitRipples = [];
  let lastSnap = null;

  // Active monitor bounds (top-down world coordinates) for the 2-minute Screen Scene
  let activeScreen = { left: 0, top: 0, width: 1440, height: 900 };

  // Hysteresis window caches so stationary idle breathing causes 0 setFrame churn!
  const compBox = { x0: 0, y0: 0, x1: 0, y1: 0, valid: false };
  const curBox = { x0: 0, y0: 0, x1: 0, y1: 0, valid: false };

  function solveTightWindowBox(ctx, cache, curX, curY, fallbackX, fallbackY) {
    if (ctx.minX > ctx.maxX || ctx.minY > ctx.maxY) {
      return {
        left: Math.floor(fallbackX - 16),
        top: Math.floor(fallbackY - 16),
        width: 32,
        height: 32,
      };
    }
    const rawMinX = ctx.minX;
    const rawMinY = ctx.minY;
    const rawMaxX = ctx.maxX;
    const rawMaxY = ctx.maxY;

    // 8pt quantized hysteresis box prevents window frame resizing during 1-2pt idle breathing
    const grid = 8;
    const pad = 14;
    if (
      !cache.valid ||
      rawMinX < cache.x0 + 1 ||
      rawMinY < cache.y0 + 1 ||
      rawMaxX > cache.x1 - 1 ||
      rawMaxY > cache.y1 - 1 ||
      rawMinX - cache.x0 > 42 ||
      rawMinY - cache.y0 > 42 ||
      cache.x1 - rawMaxX > 42 ||
      cache.y1 - rawMaxY > 42
    ) {
      cache.x0 = Math.floor((rawMinX - pad) / grid) * grid;
      cache.y0 = Math.floor((rawMinY - pad) / grid) * grid;
      cache.x1 = Math.ceil((rawMaxX + pad) / grid) * grid;
      cache.y1 = Math.ceil((rawMaxY + pad) / grid) * grid;
      cache.valid = true;
    }

    let x0 = cache.x0;
    let y0 = cache.y0;
    let x1 = cache.x1;
    let y1 = cache.y1;

    // Strict Cursor Hotspot Non-Overlap Guarantee:
    // Whenever the drawn graphics do NOT actually touch (curX, curY), trim the padded margin facing
    // the cursor so (curX, curY) sits completely OUTSIDE the window's NSRect!
    const clearMargin = 2;
    const cursorOutsideRaw =
      curX < rawMinX - 1 ||
      curX > rawMaxX + 1 ||
      curY < rawMinY - 1 ||
      curY > rawMaxY + 1;

    if (
      cursorOutsideRaw &&
      curX >= x0 - 1 &&
      curX <= x1 + 1 &&
      curY >= y0 - 1 &&
      curY <= y1 + 1
    ) {
      const candidates = [];
      if (curX >= rawMaxX + 1) {
        candidates.push({ side: "x1", val: Math.floor(curX - clearMargin), cost: x1 - Math.floor(curX - clearMargin) });
      }
      if (curX <= rawMinX - 1) {
        candidates.push({ side: "x0", val: Math.ceil(curX + clearMargin), cost: Math.ceil(curX + clearMargin) - x0 });
      }
      if (curY >= rawMaxY + 1) {
        candidates.push({ side: "y1", val: Math.floor(curY - clearMargin), cost: y1 - Math.floor(curY - clearMargin) });
      }
      if (curY <= rawMinY - 1) {
        candidates.push({ side: "y0", val: Math.ceil(curY + clearMargin), cost: Math.ceil(curY + clearMargin) - y0 });
      }
      if (candidates.length) {
        candidates.sort((a, b) => a.cost - b.cost);
        const best = candidates[0];
        if (best.side === "x1") x1 = Math.max(Math.ceil(rawMaxX), best.val);
        else if (best.side === "x0") x0 = Math.min(Math.floor(rawMinX), best.val);
        else if (best.side === "y1") y1 = Math.max(Math.ceil(rawMaxY), best.val);
        else if (best.side === "y0") y0 = Math.min(Math.floor(rawMinY), best.val);
      }
    }

    return {
      left: x0,
      top: y0,
      width: Math.max(16, x1 - x0),
      height: Math.max(16, y1 - y0),
    };
  }

  function animalBaseMult() {
    const animalSpec = CatRig.ANIMALS[CatRig.animal];
    return (animalSpec && animalSpec.scale) || 1;
  }

  function effectiveScale() {
    return baseScale * animalBaseMult();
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

  // ============================================================================
  // 2-Minute Giant Pet & Virtual Ball Screen Protection Scene
  // ============================================================================
  const scene = {
    active: false,
    stage: "off", // "off" | "waking" | "walkToCenter" | "bloom" | "play" | "returning"
    t: 0,
    x: 400,
    y: 400,
    scale: 0.65,
    yaw: -Math.PI / 4,
    fromX: 400,
    fromY: 400,
    fromScale: 0.65,
    fromYaw: -Math.PI / 4,
    targetX: 720,
    targetY: 500,
    giantScale: 6.0,
    walkDist: 0,
    walkPhase: 0,
    prevStagePose: null,
    crossFade: 1,
    crossDur: 0.25,
    volleyCount: 0,
    trick: { name: "idle", t: 0, dur: 1.8, hitDone: false },
    lookYaw: 0,
    lookX: 0,
    lookY: 0,
    fxPhase: 0,
    ball: null,
  };

  function computeGiantLayout() {
    const sw = Math.max(640, activeScreen.width);
    const sh = Math.max(480, activeScreen.height);
    // Crowd & fill ~78% of screen height with crisp vector geometry
    const rawGiant = clamp(Math.min(sw / 168, sh / 146), 3.2, 7.6);
    const gScale = rawGiant * animalBaseMult();
    const cx = activeScreen.left + sw * 0.5;
    // Root sits below visual center because head/ears rise ~92 rig units above root while paws sit ~30 below
    const cySmall = activeScreen.top + sh * 0.5 + 24 * effectiveScale();
    const cyGiant = activeScreen.top + sh * 0.5 + 28 * gScale;
    return { cx, cySmall, cyGiant, gScale, sw, sh };
  }

  function createVirtualBall(layout) {
    const r = clamp(Math.min(layout.sw, layout.sh) * 0.068, 36, 76);
    return {
      x: layout.cx + layout.sw * 0.22,
      y: layout.cyGiant + r * 0.25,
      vx: -175,
      vy: 65,
      hopZ: r * 1.9,
      hopVz: 0,
      r,
      alpha: 0,
      squash: 0,
      mat: [0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0, -0.8, 0.6],
      tail: Array.from({ length: 7 }, (_, i) => ({
        x: layout.cx + layout.sw * 0.22 + (i + 1) * r * 0.36,
        y: layout.cyGiant + r * 0.25 + i * 4,
      })),
    };
  }

  function transitionSceneStage(nextStage, crossDur = 0.24, currentPose = null) {
    if (currentPose) {
      scene.prevStagePose = clonePose(currentPose);
      scene.crossFade = 0;
      scene.crossDur = crossDur;
    }
    scene.stage = nextStage;
    scene.t = 0;
  }

  function startScreenScene() {
    if (scene.active && scene.stage !== "returning") return;
    const layout = computeGiantLayout();
    const curSnap = lastSnap || controller.update(1 / 60);
    scene.active = true;
    scene.x = curSnap.x;
    scene.y = curSnap.y;
    scene.scale = curSnap.scale || effectiveScale();
    scene.yaw = wrapAngle((curSnap.pose && curSnap.pose.root && curSnap.pose.root.yaw) || -Math.PI / 4);
    scene.fromX = scene.x;
    scene.fromY = scene.y;
    scene.fromScale = scene.scale;
    scene.fromYaw = scene.yaw;
    scene.targetX = layout.cx;
    scene.targetY = layout.cySmall;
    scene.giantScale = layout.gScale;
    scene.walkPhase = 0;
    scene.volleyCount = 0;
    scene.lookYaw = 0;
    scene.lookX = 0;
    scene.lookY = 0;
    scene.ball = createVirtualBall(layout);
    scene.trick = { name: "idle", t: 0, dur: 1.2, hitDone: false };
    transitionSceneStage("waking", 0.22, curSnap.pose);
  }

  function dismissScreenScene() {
    if (!scene.active || scene.stage === "returning") return;
    scene.fromX = scene.x;
    scene.fromY = scene.y;
    scene.fromScale = scene.scale;
    scene.fromYaw = scene.yaw;
    scene.stage = "returning";
    scene.t = 0;
    scene.crossFade = 0;
    scene.crossDur = 0.16;
  }

  function stepVirtualBall(ball, dt, layout, shrinking) {
    if (!ball) return;
    if (shrinking) {
      ball.alpha = Math.max(0, ball.alpha - dt * 3.2);
      ball.hopZ += 180 * dt;
      return;
    }
    ball.alpha = Math.min(1, ball.alpha + dt * 2.4);

    // Hop gravity & bouncy floor squish
    if (ball.hopZ > 0 || ball.hopVz !== 0) {
      ball.hopVz -= 980 * dt;
      ball.hopZ += ball.hopVz * dt;
      if (ball.hopZ <= 0) {
        ball.hopZ = 0;
        if (Math.abs(ball.hopVz) > 95) {
          ball.squash = Math.min(0.28, Math.abs(ball.hopVz) / 1400);
          ball.hopVz = -ball.hopVz * 0.52;
        } else {
          ball.hopVz = 0;
        }
      }
    }
    ball.squash = Math.max(0, ball.squash - dt * 2.6);

    // Gentle play-zone homing force so the ball always arcs back toward the giant pet's paws!
    const homeX = layout.cx;
    const homeY = Math.min(
      activeScreen.top + layout.sh - ball.r * 1.35,
      layout.cyGiant + scene.scale * 18
    );
    const toHomeX = homeX - ball.x;
    const toHomeY = homeY - ball.y;
    ball.vx += toHomeX * 0.55 * dt;
    ball.vy += toHomeY * 0.72 * dt;

    // Soft air drag + minimum lively speed
    const drag = Math.exp(-dt * 0.48);
    ball.vx *= drag;
    ball.vy *= drag;

    const dx = ball.vx * dt;
    const dy = ball.vy * dt;
    ball.x += dx;
    ball.y += dy;

    // Bounce cleanly off all 4 screen edges
    const margin = ball.r * 1.18 + 12;
    const minX = activeScreen.left + margin;
    const maxX = activeScreen.left + layout.sw - margin;
    const minY = activeScreen.top + margin + 28;
    const maxY = activeScreen.top + layout.sh - margin;

    if (ball.x < minX) {
      ball.x = minX;
      ball.vx = Math.abs(ball.vx) * 0.88 + 90;
      ball.squash = 0.2;
    } else if (ball.x > maxX) {
      ball.x = maxX;
      ball.vx = -Math.abs(ball.vx) * 0.88 - 90;
      ball.squash = 0.2;
    }
    if (ball.y < minY) {
      ball.y = minY;
      ball.vy = Math.abs(ball.vy) * 0.86 + 80;
      ball.squash = 0.2;
    } else if (ball.y > maxY) {
      ball.y = maxY;
      ball.vy = -Math.abs(ball.vy) * 0.86 - 70;
      ball.squash = 0.2;
    }

    ball.mat = rollBallMatrix(ball.mat, dx * 0.85, dy * 0.85, ball.r);

    // Trailing giant yarn ribbon
    let leadX = ball.x;
    let leadY = ball.y - ball.hopZ * 0.65;
    let segLen = ball.r * 0.38;
    for (let i = 0; i < ball.tail.length; i++) {
      const node = ball.tail[i];
      const nx = node.x - leadX;
      const ny = node.y - leadY;
      const d = Math.hypot(nx, ny) || 1;
      if (d > segLen) {
        const ux = nx / d;
        const uy = ny / d;
        const wig = Math.min(d - segLen, segLen) * 0.25 * Math.sin(scene.t * 4 + i);
        node.x = leadX + ux * segLen - uy * wig;
        node.y = leadY + uy * segLen + ux * wig;
      }
      leadX = node.x;
      leadY = node.y;
      segLen = ball.r * 0.3;
    }
  }

  function drawVirtualBall(ctx, ball) {
    if (!ball || ball.alpha <= 0.01) return;
    const a = ball.alpha;
    const R = ball.r * a;
    const bx = ball.x;
    const by = ball.y - ball.hopZ * 0.72;
    const sx = 1 + ball.squash;
    const sy = 1 - ball.squash * 0.75;

    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Ground shadow scales with hop height
    const hopScale = clamp(1 - ball.hopZ / (ball.r * 4.5), 0.42, 1);
    ctx.beginPath();
    ctx.ellipse(
      bx + R * 0.16,
      ball.y + R * 0.78,
      R * 0.95 * hopScale,
      R * 0.38 * hopScale,
      0,
      0,
      TAU
    );
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.16 * hopScale).toFixed(3)})`;
    ctx.fill();

    // Trailing yarn ribbon with crisp sticker border
    const drawRibbon = (col, lw) => {
      ctx.beginPath();
      ctx.moveTo(bx, by + R * 0.15);
      for (let i = 0; i < ball.tail.length; i++) {
        ctx.lineTo(ball.tail[i].x, ball.tail[i].y);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    drawRibbon("#F6F6F3", Math.max(4, R * 0.28));
    drawRibbon("#FF7A59", Math.max(2, R * 0.14));

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sx, sy);

    // Fluffy 14-tuft sticker outline + coral-amber plush yarn sphere
    const tufts = 14;
    const buildBallFluff = (pad) => {
      ctx.beginPath();
      for (let i = 0; i < tufts; i++) {
        const a0 = (i / tufts) * TAU;
        const aMid = ((i + 0.5) / tufts) * TAU;
        const a1 = ((i + 1) / tufts) * TAU;
        const rIn = R + pad;
        const rOut = R * 1.09 + pad;
        const x0 = Math.cos(a0) * rIn;
        const y0 = Math.sin(a0) * rIn;
        if (i === 0) ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(
          Math.cos(aMid) * rOut,
          Math.sin(aMid) * rOut,
          Math.cos(a1) * rIn,
          Math.sin(a1) * rIn
        );
      }
      ctx.closePath();
    };

    buildBallFluff(Math.max(3.2, R * 0.11));
    ctx.fillStyle = "#F6F6F3";
    ctx.fill();

    buildBallFluff(0);
    ctx.fillStyle = "#FF7A59";
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Warm golden secondary yarn bands + deep terracotta strand lines
    ctx.strokeStyle = "#FFD166";
    ctx.lineWidth = Math.max(2.0, R * 0.12);
    ctx.beginPath();
    const M = ball.mat;
    for (let idx = 0; idx < SCENE_YARN_STRANDS.length; idx++) {
      if (idx % 3 !== 0) continue;
      const curve = SCENE_YARN_STRANDS[idx];
      let down = false;
      for (const u of curve) {
        const kx = M[0] * u[0] + M[1] * u[1] + M[2] * u[2];
        const ny = M[3] * u[0] + M[4] * u[1] + M[5] * u[2];
        const vz = M[6] * u[0] + M[7] * u[1] + M[8] * u[2];
        if (vz * CE + ny * SE < 0) {
          down = false;
          continue;
        }
        const px = kx * R;
        const py = (vz * SE - ny * CE) * R;
        down ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        down = true;
      }
    }
    ctx.stroke();

    ctx.strokeStyle = "#C84628";
    ctx.lineWidth = Math.max(1.5, R * 0.085);
    ctx.beginPath();
    for (let idx = 0; idx < SCENE_YARN_STRANDS.length; idx++) {
      if (idx % 3 === 0) continue;
      const curve = SCENE_YARN_STRANDS[idx];
      let down = false;
      for (const u of curve) {
        const kx = M[0] * u[0] + M[1] * u[1] + M[2] * u[2];
        const ny = M[3] * u[0] + M[4] * u[1] + M[5] * u[2];
        const vz = M[6] * u[0] + M[7] * u[1] + M[8] * u[2];
        if (vz * CE + ny * SE < 0) {
          down = false;
          continue;
        }
        const px = kx * R;
        const py = (vz * SE - ny * CE) * R;
        down ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        down = true;
      }
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-R * 0.3, -R * 0.32, R * 0.26, 0, TAU);
    ctx.fillStyle = "rgba(255, 248, 235, 0.36)";
    ctx.fill();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  // ============================================================================
  // Species-Specific Typing-Pace Wand & Toy Props (All Built-in + Plugin Animals!)
  // ============================================================================
  const customTypingToys = new Map();

  function drawFeatherCharm(ctx, s, swingAng, b2) {
    ctx.save();
    ctx.rotate(swingAng * 0.75);
    ctx.scale(s, s);

    // 1. Dual splayed teaser feathers fluttering out from the fluff ball
    for (const [fAng, fScale, mainCol, tipCol] of [
      [0.36, 0.88, "#FF7A8A", "#FFD166"],
      [-0.12, 1.0, "#36B5B0", "#E9B53A"],
    ]) {
      ctx.save();
      ctx.translate(0, 2.5);
      ctx.rotate(Math.PI * 0.5 + fAng);
      ctx.scale(fScale, fScale);
      const plume = (pad, col) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(5.5, -4.8 - pad, 14.5, -4.2 - pad, 19.5 + pad, 0);
        ctx.bezierCurveTo(14.5, 4.2 + pad, 5.5, 4.8 + pad, 0, 0);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      };
      plume(1.8, "#F6F6F3");
      plume(0, mainCol);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.bezierCurveTo(13.8, -3.2, 17.4, -2.8, 19.5, 0);
      ctx.bezierCurveTo(17.4, 2.8, 13.8, 3.2, 10, 0);
      ctx.closePath();
      ctx.fillStyle = tipCol;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(17, 0);
      ctx.strokeStyle = "#F6F6F3";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Fluffy marabou fur pom-pom tuft ("flur") that the cat reaches out to grab!
    const puffs = 10;
    const furR = 4.6 + 0.35 * b2;
    const drawFurPuff = (pad, col) => {
      ctx.beginPath();
      for (let i = 0; i < puffs; i++) {
        const a0 = (i / puffs) * TAU;
        const aMid = ((i + 0.5) / puffs) * TAU;
        const a1 = ((i + 1) / puffs) * TAU;
        const rIn = furR + pad;
        const rOut = furR * 1.24 + pad;
        const x0 = Math.cos(a0) * rIn;
        const y0 = 1.2 + Math.sin(a0) * rIn;
        if (i === 0) ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(
          Math.cos(aMid) * rOut,
          1.2 + Math.sin(aMid) * rOut,
          Math.cos(a1) * rIn,
          1.2 + Math.sin(a1) * rIn
        );
      }
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    drawFurPuff(1.6, "#F6F6F3");
    drawFurPuff(0, "#FF9EB1");
    ctx.beginPath();
    ctx.arc(-1.2, 0.2, 1.8, 0, TAU);
    ctx.fillStyle = "rgba(255, 250, 252, 0.65)";
    ctx.fill();

    // 3. Tiny golden jingle bell above the fluff tuft
    ctx.beginPath();
    ctx.arc(0, -3.4, 3.3, 0, TAU);
    ctx.fillStyle = "#F6F6F3";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -3.4, 2.2, 0, TAU);
    ctx.fillStyle = "#FFD166";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.3, -2.9, 0.7, 0, TAU);
    ctx.fillStyle = "#5C3D0E";
    ctx.fill();

    ctx.restore();
  }

  function drawDogBoneCharm(ctx, s, swingAng) {
    // Classic squeaky chew-bone on a playful tug cord!
    ctx.save();
    ctx.translate(0, 4.5 * s);
    ctx.rotate(swingAng * 0.65 - 0.18);
    ctx.scale(s, s);
    const boneShape = (pad, fillCol) => {
      const hw = 7.4 + pad * 0.4;
      const sh = 2.6 + pad;
      const kr = 3.3 + pad;
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.rect(-hw, -sh, hw * 2, sh * 2);
      ctx.fill();
      for (const sxSign of [-1, 1]) {
        for (const sySign of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(sxSign * hw, sySign * 2.2, kr, 0, TAU);
          ctx.fill();
        }
      }
    };
    boneShape(1.9, "#F6F6F3");
    boneShape(0.5, "#D9B382");
    boneShape(0, "#FFF5E1");
    // Cute crimson squeaker band in center of bone
    ctx.beginPath();
    ctx.rect(-2.2, -2.8, 4.4, 5.6);
    ctx.fillStyle = "#FF5D73";
    ctx.fill();
    ctx.restore();
  }

  function drawHamsterAcornCharm(ctx, s, swingAng) {
    // Plump Golden Acorn / Nut snack bobbing between hamster paws!
    ctx.save();
    ctx.translate(0, 5.2 * s);
    ctx.rotate(swingAng * 0.55);
    ctx.scale(s, s);
    // Crisp sticker border
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 6.9, 8.1, 0, 0, TAU);
    ctx.fillStyle = "#F6F6F3";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -3.2, 7.6, 4.5, 0, 0, TAU);
    ctx.fill();
    // Glossy golden nut body
    ctx.beginPath();
    ctx.ellipse(0, 2.6, 5.1, 6.1, 0, 0, TAU);
    ctx.fillStyle = "#DF9242";
    ctx.fill();
    // Highlight
    ctx.beginPath();
    ctx.ellipse(-1.8, 2.0, 1.4, 2.5, -0.2, 0, TAU);
    ctx.fillStyle = "rgba(255, 245, 220, 0.45)";
    ctx.fill();
    // Rich cocoa acorn cap + little stem
    ctx.beginPath();
    ctx.ellipse(0, -3.0, 5.8, 3.0, 0, Math.PI, TAU);
    ctx.ellipse(0, -2.8, 5.8, 1.6, 0, 0, Math.PI);
    ctx.fillStyle = "#6E3F19";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -5.8);
    ctx.lineTo(0.8, -8.0);
    ctx.strokeStyle = "#6E3F19";
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.restore();
  }

  function drawRabbitCarrotCharm(ctx, s, swingAng) {
    // Crunchy bright-orange Baby Carrot with dual leafy green tops!
    ctx.save();
    ctx.translate(0, 3.2 * s);
    ctx.rotate(swingAng * 0.6);
    ctx.scale(s, s);
    // Leafy green sprouts + sticker outline
    const drawLeaves = (pad, col) => {
      ctx.fillStyle = col;
      for (const ang of [-0.45, 0.05, 0.5]) {
        ctx.save();
        ctx.translate(0, -1.5);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -4.5, 2.1 + pad, 4.8 + pad, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    };
    drawLeaves(1.7, "#F6F6F3");
    // Tapered carrot body + sticker outline
    const drawCarrotBody = (pad, col) => {
      ctx.beginPath();
      ctx.moveTo(-4.4 - pad, -1.0 - pad * 0.6);
      ctx.quadraticCurveTo(0, -3.2 - pad, 4.4 + pad, -1.0 - pad * 0.6);
      ctx.quadraticCurveTo(3.4 + pad, 7.5, 0, 14.2 + pad * 1.2);
      ctx.quadraticCurveTo(-3.4 - pad, 7.5, -4.4 - pad, -1.0 - pad * 0.6);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    drawCarrotBody(1.8, "#F6F6F3");
    drawLeaves(0, "#4EB853");
    drawCarrotBody(0, "#FF7F2A");
    // Subtle crunchy carrot ridges
    ctx.strokeStyle = "#D45510";
    ctx.lineWidth = 1.15;
    for (const [yy, hw] of [[2.2, 2.4], [5.8, 1.9], [9.2, 1.2]]) {
      ctx.beginPath();
      ctx.moveTo(-hw, yy);
      ctx.lineTo(hw * 0.7, yy + 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  root.TypingToys = {
    register(animalId, drawFn) {
      if (animalId && typeof drawFn === "function") {
        customTypingToys.set(animalId, drawFn);
      }
    },
  };

  function drawTypingToy(ctx, solved, originX, originY, scale, typingInfo, awayDir) {
    if (!solved || !typingInfo || typingInfo.alpha <= 0.01) return;
    const alpha = clamp(typingInfo.alpha, 0, 1);
    const phase = typingInfo.phase || 0;
    const rateHz = typingInfo.rateHz || 3.5;
    const s = scale;

    const proj = (p3) => ({
      x: originX + p3.x * s,
      y: originY + (p3.z * SE - p3.y * CE) * s,
    });
    const pawL = proj(solved.legFL.paw);
    const pawR = proj(solved.legFR.paw);
    const headPt = proj(solved.head);
    const activePaw = Math.sin(phase * TAU) >= 0 ? pawL : pawR;

    const sw = Math.sin(phase * TAU);
    const cw = Math.cos(phase * TAU);
    const b2 = 0.5 - 0.5 * Math.cos(phase * 2 * TAU);
    const paceAmp = 0.85 + 0.35 * clamp((rateHz - 2.0) / 7.5, 0, 1);

    // Determine which horizontal direction the animal's chest/head is facing
    const faceDelta = headPt.x - originX;
    const frontDir =
      Math.abs(faceDelta) > 0.8
        ? (faceDelta < 0 ? -1 : 1)
        : -(awayDir || 1);

    const animal = CatRig.animal || "cat";
    const isDog = animal === "dog" || animal === "pug" || animal === "dachshund";

    // Dangle the fluffy lure OUT IN OPEN AIR above & in front of the upturned wide-eyed face —
    // completely clear of both eyes & snout on all species, tantalizingly just beyond the outstretched paws!
    const reachOut = isDog ? 26.5 : animal === "hamster" ? 20.5 : animal === "rabbit" ? 21.5 : 23.5;
    const liftUp = isDog ? 11.5 : animal === "hamster" ? 6.5 : animal === "rabbit" ? 7.5 : 8.0;
    const anchorX = headPt.x + frontDir * reachOut * s;
    const anchorY = headPt.y - liftUp * s;
    const charmX = anchorX + cw * 3.5 * s * paceAmp;
    const charmY = anchorY - (2.2 + 4.2 * b2 * paceAmp) * s;

    // Wand stick arcs down cleanly from ABOVE-FRONT, completely clear of the face/eyes AND cursor hotspot!
    const rodTipX = anchorX + frontDir * 0.8 * s + cw * 1.5 * s;
    const rodTipY = charmY - 11.5 * s;
    const rodBaseX = anchorX + frontDir * 3.5 * s;
    const rodBaseY = rodTipY - 12.5 * s;
    const rodCtrlX = (rodBaseX + rodTipX) * 0.5 - frontDir * 2.2 * s;
    const rodCtrlY = (rodBaseY + rodTipY) * 0.5 - 2.0 * s;

    const rodColor =
      isDog
        ? "#4DA3FF"
        : animal === "hamster"
          ? "#7A5230"
          : animal === "rabbit"
            ? "#7AB85C"
            : "#9C6644";

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Elastic string from wand tip to swaying charm
    const strCtrlX = (rodTipX + charmX) * 0.5 - sw * 2.5 * s;
    const strCtrlY = (rodTipY + charmY) * 0.5 + 2.0 * s;
    const strokeCord = (col, lw) => {
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      ctx.quadraticCurveTo(strCtrlX, strCtrlY, charmX, charmY);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    strokeCord("#F6F6F3", Math.max(2.2, 3.0 * s));
    strokeCord("#6E6A64", Math.max(0.95, 1.25 * s));

    // 2. Flexible curved teaser wand rod (with crisp #F6F6F3 sticker outline)
    const strokeRod = (col, lw) => {
      ctx.beginPath();
      ctx.moveTo(rodBaseX, rodBaseY);
      ctx.quadraticCurveTo(rodCtrlX, rodCtrlY, rodTipX, rodTipY);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    strokeRod("#F6F6F3", Math.max(3.6, 5.2 * s));
    strokeRod(rodColor, Math.max(1.8, 2.5 * s));

    // Small rounded handle cap at rod base
    ctx.beginPath();
    ctx.arc(rodBaseX, rodBaseY, Math.max(2.2, 3.0 * s), 0, TAU);
    ctx.fillStyle = "#F6F6F3";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rodBaseX, rodBaseY, Math.max(1.3, 1.8 * s), 0, TAU);
    ctx.fillStyle = "#E9B53A";
    ctx.fill();

    // 3. Species-specific swaying charm tantalizingly above the outstretched waving paw!
    const swingAng = cw * 0.52 * paceAmp - frontDir * 0.16;
    ctx.save();
    ctx.translate(charmX, charmY);
    const customFn = customTypingToys.get(animal);
    if (customFn) {
      customFn(ctx, s, swingAng, b2, typingInfo);
    } else if (isDog) {
      drawDogBoneCharm(ctx, s, swingAng);
    } else if (animal === "hamster") {
      drawHamsterAcornCharm(ctx, s, swingAng);
    } else if (animal === "rabbit") {
      drawRabbitCarrotCharm(ctx, s, swingAng);
    } else {
      drawFeatherCharm(ctx, s, swingAng, b2);
    }
    ctx.restore();

    ctx.restore();
  }

  function stepScreenScene(dt) {
    const layout = computeGiantLayout();
    scene.giantScale = layout.gScale;
    scene.t += dt;
    scene.fxPhase = (scene.fxPhase + dt * 0.42) % 1;
    if (scene.crossFade < 1) {
      scene.crossFade = Math.min(1, scene.crossFade + dt / Math.max(0.05, scene.crossDur));
    }

    const clips = CatClips.clips;
    let rawPose = null;
    let stateLabel = "screenScene";

    // Stage 1: Wake up from sleeping at the cursor position
    if (scene.stage === "waking") {
      const wakeDur = 1.45;
      const u = clamp(scene.t / wakeDur, 0, 1);
      rawPose = clips.wake.pose(u, scene.yaw);
      stateLabel = "wake";
      if (scene.t >= wakeDur) {
        scene.fromX = scene.x;
        scene.fromY = scene.y;
        scene.fromYaw = scene.yaw;
        scene.targetX = layout.cx;
        scene.targetY = layout.cySmall;
        scene.walkDist = Math.hypot(scene.targetX - scene.fromX, scene.targetY - scene.fromY);
        transitionSceneStage("walkToCenter", 0.22, rawPose);
      }
    }
    // Stage 2: Walk/trot away from cursor to the center of the screen
    else if (scene.stage === "walkToCenter") {
      const speedPt = Math.max(210, Math.min(480, scene.walkDist * 0.85));
      const travelDur = clamp(scene.walkDist / speedPt, 0.55, 1.9);
      const u = clamp(scene.t / travelDur, 0, 1);
      const ease = smoothstep(0, 1, u);
      const prevX = scene.x;
      const prevY = scene.y;
      scene.x = lerp(scene.fromX, scene.targetX, ease);
      scene.y = lerp(scene.fromY, scene.targetY, ease);
      const stepPx = Math.hypot(scene.x - prevX, (scene.y - prevY) / Math.max(0.35, SE));
      const dxGoal = scene.targetX - scene.fromX;
      const dzGoal = (scene.targetY - scene.fromY) / SE;
      const moveHeading =
        scene.walkDist > 8 ? Math.atan2(dxGoal, dzGoal) : -Math.PI * 0.22;
      const frontHeading = -Math.PI * 0.2;
      const goalYaw = u > 0.78 ? lerp(moveHeading, frontHeading, smoothstep(0.78, 1, u)) : moveHeading;
      scene.yaw = wrapAngle(scene.yaw + wrapAngle(goalYaw - scene.yaw) * (1 - Math.exp(-dt / 0.08)));

      const useRun = speedPt > 310 && u > 0.1 && u < 0.86;
      const gaitClip = useRun ? clips.run : clips.walk;
      const stride = (gaitClip.strideLength || 48) * Math.max(0.45, scene.scale);
      scene.walkPhase = (scene.walkPhase + stepPx / Math.max(12, stride)) % 1;
      rawPose = u > 0.94 ? clips.idle.pose(0, scene.yaw) : gaitClip.pose(scene.walkPhase, scene.yaw);
      stateLabel = useRun ? "run" : "walk";

      if (u >= 1) {
        scene.fromX = scene.x;
        scene.fromY = scene.y;
        scene.fromScale = scene.scale;
        transitionSceneStage("bloom", 0.24, rawPose);
      }
    }
    // Stage 3: Bloom smoothly to giant size crowding/filling the screen!
    else if (scene.stage === "bloom") {
      const bloomDur = 1.3;
      const u = clamp(scene.t / bloomDur, 0, 1);
      // Smooth spring-bloom with gentle plush overshoot
      const sEase =
        u < 1
          ? 1 - Math.pow(1 - u, 3) * Math.cos(u * Math.PI * 1.35)
          : 1;
      scene.scale = lerp(scene.fromScale, layout.gScale, sEase);
      scene.x = lerp(scene.fromX, layout.cx, smoothstep(0, 1, u));
      scene.y = lerp(scene.fromY, layout.cyGiant, smoothstep(0, 1, u));
      const frontHeading = -Math.PI * 0.18;
      scene.yaw = wrapAngle(scene.yaw + wrapAngle(frontHeading - scene.yaw) * (1 - Math.exp(-dt / 0.12)));

      rawPose = clips.purr360.pose(u * 0.85, scene.yaw);
      rawPose.eyes.happy = 1;
      rawPose.fx.hearts = smoothstep(0.15, 0.5, u);
      rawPose.fx.phase = scene.fxPhase;
      stepVirtualBall(scene.ball, dt, layout, false);
      stateLabel = "bloom";

      if (u >= 1) {
        scene.scale = layout.gScale;
        scene.x = layout.cx;
        scene.y = layout.cyGiant;
        scene.trick = { name: "idle", t: 0, dur: 0.9, hitDone: false };
        transitionSceneStage("play", 0.28, rawPose);
      }
    }
    // Stage 4: Full-screen giant pet plays with the virtual bouncing 3D yarn ball & does cute tricks!
    else if (scene.stage === "play") {
      scene.scale += (layout.gScale - scene.scale) * (1 - Math.exp(-dt / 0.15));
      scene.x += (layout.cx - scene.x) * (1 - Math.exp(-dt / 0.25));
      scene.y += (layout.cyGiant - scene.y) * (1 - Math.exp(-dt / 0.25));

      const ball = scene.ball;
      stepVirtualBall(ball, dt, layout, false);

      // Turn body subtly toward ball & track ball with head + eyes!
      const relX = ball.x - scene.x;
      const relY = ball.y - scene.y;
      const desiredYaw = clamp(-relX / Math.max(200, layout.sw * 0.55), -0.55, 0.55) - 0.14;
      scene.yaw = wrapAngle(scene.yaw + wrapAngle(desiredYaw - scene.yaw) * (1 - Math.exp(-dt / 0.22)));

      const tr = scene.trick;
      tr.t += dt;

      // Trigger paw swat / double pounce when the ball rolls within giant paw reach, or cute tricks between volleys!
      const pawReachX = scene.scale * 46 + ball.r * 1.15;
      const pawReachY = scene.scale * 38 + ball.r * 1.15;
      const ballNearPaws =
        Math.abs(relX) < pawReachX &&
        relY > -pawReachY * 0.7 &&
        relY < pawReachY * 1.15 &&
        ball.hopZ < ball.r * 1.4;

      if (tr.t >= tr.dur) {
        if (ballNearPaws) {
          scene.volleyCount++;
          let swatName = "pawBoth";
          if (relX < -scene.scale * 10) swatName = "pawLeft";
          else if (relX > scene.scale * 10) swatName = "pawRight";
          else if (scene.volleyCount % 3 === 1) swatName = "pawLeft";
          const swatClip = clips[swatName];
          scene.prevStagePose = lastSnap ? clonePose(lastSnap.pose) : null;
          scene.crossFade = 0;
          scene.crossDur = 0.14;
          scene.trick = {
            name: swatName,
            t: 0,
            dur: swatClip.duration * 1.25,
            hitDone: false,
          };
        } else {
          // Cute idle antics while waiting for the ball to bounce back!
          const pool = ["idle", "sit", "roll", "stretch", "purr360", "idle"];
          const pick = pool[scene.volleyCount % pool.length];
          scene.volleyCount++;
          const durMap = {
            idle: 1.5,
            sit: 2.1,
            roll: 1.15,
            stretch: 1.9,
            purr360: 2.4,
          };
          scene.prevStagePose = lastSnap ? clonePose(lastSnap.pose) : null;
          scene.crossFade = 0;
          scene.crossDur = 0.24;
          scene.trick = { name: pick, t: 0, dur: durMap[pick] || 1.6, hitDone: false };
        }
      } else if (
        (tr.name === "idle" || tr.name === "sit") &&
        tr.t > 0.35 &&
        ballNearPaws
      ) {
        // React promptly when the ball rolls right up to the giant paws!
        tr.t = tr.dur;
      }

      const activeTrick = scene.trick;
      const tClip = clips[activeTrick.name] || clips.idle;
      const normT = tClip.loop
        ? (activeTrick.t / tClip.duration) % 1
        : clamp(activeTrick.t / activeTrick.dur, 0, 1);
      rawPose = tClip.pose(normT, scene.yaw);

      // Launch the virtual ball across the screen at exact paw impact!
      if (
        (activeTrick.name === "pawLeft" ||
          activeTrick.name === "pawRight" ||
          activeTrick.name === "pawBoth") &&
        !activeTrick.hitDone &&
        normT >= (tClip.hit || 0.4)
      ) {
        activeTrick.hitDone = true;
        const dirSign =
          activeTrick.name === "pawLeft"
            ? -1
            : activeTrick.name === "pawRight"
              ? 1
              : (scene.volleyCount % 2 === 0 ? 1 : -1);
        const speed = clamp(layout.sw * 0.42, 420, 760);
        ball.vx = dirSign * speed * (0.78 + 0.22 * Math.cos(scene.volleyCount * 1.7));
        ball.vy = (scene.volleyCount % 2 === 0 ? -1 : 1) * speed * 0.46;
        ball.hopVz = clamp(ball.r * 6.2, 260, 440);
        ball.squash = 0.26;
        hitRipples.push({
          x: ball.x,
          y: ball.y,
          t: 0,
          s: scene.scale * 1.1,
        });
        if (hitRipples.length > 6) hitRipples.shift();
      }

      // Expressive head & eye tracking toward the bouncing virtual ball
      const gazeX = clamp(relX / Math.max(160, layout.sw * 0.35), -1, 1);
      const gazeY = clamp(relY / Math.max(140, layout.sh * 0.35), -0.8, 0.8);
      const kGaze = 1 - Math.exp(-dt / 0.08);
      scene.lookX += (gazeX - scene.lookX) * kGaze;
      scene.lookY += (gazeY - scene.lookY) * kGaze;
      scene.lookYaw += (-gazeX * 0.38 - scene.lookYaw) * kGaze;
      if (activeTrick.name !== "purr360" && activeTrick.name !== "roll") {
        rawPose.head.yaw += scene.lookYaw;
        rawPose.eyes.lookX = clamp(rawPose.eyes.lookX + scene.lookX, -1, 1);
        rawPose.eyes.lookY = clamp(rawPose.eyes.lookY + scene.lookY, -1, 1);
      }
      rawPose.fx.phase = scene.fxPhase;
      stateLabel = activeTrick.name;
    }
    // Stage 5: User returns! Full-screen Happy Spin -> shrink back to normal size -> trot back to live cursor!
    else if (scene.stage === "returning") {
      const totalDur = 1.5;
      const u = clamp(scene.t / totalDur, 0, 1);
      stepVirtualBall(scene.ball, dt, layout, true);

      const normalS = effectiveScale();
      const reach = (controller._ && controller._.facts && controller._.facts.reach) || 38;
      const toCurDx = cursorPos.x - scene.fromX;
      const toCurDz = (cursorPos.y - scene.fromY) / SE;
      const approachHeading =
        Math.hypot(toCurDx, toCurDz) > 8
          ? Math.atan2(toCurDx, toCurDz)
          : -Math.PI / 4;
      const destX = cursorPos.x - reach * normalS * Math.sin(approachHeading);
      const destY = cursorPos.y - reach * normalS * SE * Math.cos(approachHeading);

      // 0.00..0.42: Exuberant giant Happy Spin ("Yay, you're back!"); 0.30..1.00: smooth shrink & sprint to cursor!
      const shrinkU = smoothstep(0.26, 0.96, u);
      const moveU = smoothstep(0.34, 1.0, u);
      const prevX = scene.x;
      const prevY = scene.y;
      scene.scale = lerp(scene.fromScale, normalS, shrinkU);
      scene.x = lerp(scene.fromX, destX, moveU);
      scene.y = lerp(scene.fromY, destY, moveU);
      scene.yaw = wrapAngle(
        scene.yaw + wrapAngle(approachHeading - scene.yaw) * (1 - Math.exp(-dt / 0.09))
      );

      const spinPose = clips.purr360.pose(clamp(u / 0.72, 0, 1), scene.yaw);
      spinPose.eyes.happy = 1;
      spinPose.fx.hearts = 1 - smoothstep(0.55, 0.95, u);
      spinPose.fx.phase = scene.fxPhase;

      const stepPx = Math.hypot(scene.x - prevX, (scene.y - prevY) / SE);
      const stride = (clips.run.strideLength || 64) * Math.max(0.45, scene.scale);
      scene.walkPhase = (scene.walkPhase + stepPx / Math.max(10, stride)) % 1;
      const runPose = clips.run.pose(scene.walkPhase, scene.yaw);
      runPose.eyes.happy = 0.7;

      const runMix = smoothstep(0.46, 0.78, u);
      rawPose = blendPoses(spinPose, runPose, runMix);
      stateLabel = u < 0.6 ? "purr360" : "run";

      if (u >= 1) {
        controller.pointerMove(cursorPos.x, cursorPos.y);
        if (typeof controller.snapTo === "function") {
          controller.snapTo(scene.x, scene.y, scene.yaw);
        }
        scene.active = false;
        scene.stage = "off";
        scene.ball = null;
        compBox.valid = false;
      }
    }

    if (!rawPose) rawPose = clips.idle.pose(0, scene.yaw);
    let finalPose =
      scene.crossFade < 1 && scene.prevStagePose
        ? blendPoses(scene.prevStagePose, rawPose, smoothstep(0, 1, scene.crossFade))
        : rawPose;
    finalPose = clonePose(finalPose);
    finalPose.root.yaw += scene.yaw;

    return {
      pose: finalPose,
      x: scene.x,
      y: scene.y,
      scale: scene.scale,
      state: stateLabel,
      away: Math.hypot(scene.x - cursorPos.x, scene.y - cursorPos.y),
    };
  }

  function setCursorStyle(id) {
    const spec = CursorStyles.get(id);
    cursorStyleId = spec.id;
    cursorState = spec.init ? spec.init() : {};
    curBox.valid = false;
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
      compBox.valid = false;
      return true;
    },

    setBaseScale(scale) {
      baseScale = Math.max(0.3, Math.min(1.6, +scale || 0.65));
      controller.setScale(effectiveScale());
      compBox.valid = false;
      return this.getCompanionMetrics();
    },

    setCursorScale(scale) {
      cursorScale = Math.max(0.6, Math.min(2.0, +scale || 1.0));
      curBox.valid = false;
    },

    setCursorStyle,

    setReducedMotion(flag) {
      controller.setReducedMotion(!!flag);
    },

    setDesktopBounds(minX, minY, maxX, maxY) {
      controller.setBounds(minX, minY, maxX, maxY);
    },

    setActiveScreenBounds(left, top, width, height) {
      if (width > 100 && height > 100) {
        activeScreen = { left, top, width, height };
      }
    },

    startScreenScene() {
      startScreenScene();
    },

    dismissScreenScene() {
      dismissScreenScene();
    },

    isScreenSceneActive() {
      return scene.active;
    },

    getCompanionMetrics() {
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

    mouseDown(side, x, y, nowMs, clickCount) {
      cursorPos.x = x;
      cursorPos.y = y;
      if (scene.active) dismissScreenScene();
      const spec = CursorStyles.get(cursorStyleId);
      if (spec && spec.click && cursorState) {
        spec.click(cursorState);
      }
      controller.press(side, x, y, nowMs, clickCount);
    },

    dragStart(x, y, nowMs) {
      if (isDragging) return;
      isDragging = true;
      cursorPos.x = x;
      cursorPos.y = y;
      if (scene.active) dismissScreenScene();
      controller.pointerMove(x, y, nowMs);
      controller.grab({ height: 2, dy: 0 });
    },

    dragEnd() {
      if (!isDragging) return;
      isDragging = false;
      controller.drop();
    },

    scroll(dx, dy, nowMs) {
      if (scene.active) dismissScreenScene();
      controller.scroll(dx, dy, nowMs);
    },

    onKeystrokes(count, nowMs) {
      if (scene.active) {
        dismissScreenScene();
        return;
      }
      if (typeof controller.typeKey === "function") {
        controller.typeKey(count, nowMs);
      }
    },

    triggerAction(clipName) {
      if (clipName === "screenScene") {
        startScreenScene();
        return;
      }
      if (scene.active) {
        scene.active = false;
        scene.stage = "off";
        scene.ball = null;
      }
      controller.trigger(clipName);
    },

    stepFrame(dtSec, nowMs) {
      const inScene = scene.active;
      const snap = inScene ? stepScreenScene(dtSec) : controller.update(dtSec, nowMs);
      lastSnap = snap;

      companionCtx.reset();
      companionCtx.beginRootOffset();

      // Render silent paw-impact ripples in world coordinates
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
        companionCtx.beginPath();
        companionCtx.ellipse(rip.x, rip.y, r, r * SE, 0, 0, TAU);
        companionCtx.fillStyle = `rgba(0,0,0,${(0.07 * (1 - u)).toFixed(3)})`;
        companionCtx.fill();
        companionCtx.lineWidth = 2.4 * (1 - u) + 0.5;
        companionCtx.strokeStyle = `rgba(246,246,243,${(1 - u).toFixed(3)})`;
        companionCtx.stroke();
      }

      // Draw virtual ball behind companion when higher up on screen (2.5D depth sorting!)
      const ball = inScene ? scene.ball : null;
      const ballInFront = ball && ball.y >= snap.y + snap.scale * 10;
      if (ball && !ballInFront) {
        drawVirtualBall(companionCtx, ball);
      }

      const viewBox = inScene
        ? [
            activeScreen.left,
            activeScreen.top,
            activeScreen.left + activeScreen.width,
            activeScreen.top + activeScreen.height,
          ]
        : [snap.x - 240, snap.y - 260, snap.x + 240, snap.y + 180];

      const solved = CatRig.draw(companionCtx, snap.pose, {
        x: snap.x,
        y: snap.y,
        scale: snap.scale,
        coat: CatRig.coat,
        view: viewBox,
      });

      if (!inScene && snap.typing && snap.typing.alpha > 0.01) {
        const awayDir = snap.x >= cursorPos.x ? 1 : -1;
        drawTypingToy(
          companionCtx,
          solved,
          snap.x,
          snap.y,
          snap.scale,
          snap.typing,
          awayDir
        );
      }

      if (ball && ballInFront) {
        drawVirtualBall(companionCtx, ball);
      }

      let winLeft, winTop, winWidth, winHeight;
      if (inScene) {
        // Single fixed screen frame during Screen Scene -> zero per-frame Metal backing reallocations!
        winLeft = Math.floor(activeScreen.left);
        winTop = Math.floor(activeScreen.top);
        winWidth = Math.ceil(activeScreen.width);
        winHeight = Math.ceil(activeScreen.height);
      } else {
        const tight = solveTightWindowBox(
          companionCtx,
          compBox,
          cursorPos.x,
          cursorPos.y,
          snap.x,
          snap.y
        );
        winLeft = tight.left;
        winTop = tight.top;
        winWidth = tight.width;
        winHeight = tight.height;
      }
      companionCtx.rebaseRoot(-winLeft, -winTop);
      this.companionBuffer = companionCtx.buf;

      // Step & encode separate cursor toy overlay (paused while giant Screen Scene is playing!)
      let cursorLen = 0;
      const cSpec = CursorStyles.get(cursorStyleId);
      const showCursorOverlay =
        !!cSpec.needsOverlay && (!inScene || scene.stage === "returning");
      let curWinLeft = Math.floor(cursorPos.x + 4);
      let curWinTop = Math.floor(cursorPos.y + 4);
      let curWinWidth = 48;
      let curWinHeight = 48;

      if (showCursorOverlay) {
        if (!cursorState && cSpec.init) cursorState = cSpec.init();
        if (cSpec.step) cSpec.step(cursorState, dtSec, cursorPos.x, cursorPos.y);
        cursorCtx.reset();
        cursorCtx.beginRootOffset();
        if (cSpec.draw) {
          cSpec.draw(
            cursorCtx,
            cursorState,
            cursorPos.x,
            cursorPos.y,
            cursorPos.x,
            cursorPos.y,
            { scale: cursorScale }
          );
        }
        const curTight = solveTightWindowBox(
          cursorCtx,
          curBox,
          cursorPos.x,
          cursorPos.y,
          cursorPos.x + 12,
          cursorPos.y + 12
        );
        curWinLeft = curTight.left;
        curWinTop = curTight.top;
        curWinWidth = curTight.width;
        curWinHeight = curTight.height;
        cursorCtx.rebaseRoot(-curWinLeft, -curWinTop);
        cursorLen = cursorCtx.len;
        this.cursorBuffer = cursorCtx.buf;
      }

      return {
        catX: snap.x,
        catY: snap.y,
        winLeft,
        winTop,
        winWidth,
        winHeight,
        anchorX: snap.x - winLeft,
        anchorY: snap.y - winTop,
        state: snap.state,
        away: snap.away,
        isScreenScene: inScene,
        elevateScreenScene: scene.active && scene.stage !== "returning",
        companionCmdLen: companionCtx.len,
        cursorNeedsOverlay: showCursorOverlay,
        cursorWinLeft: curWinLeft,
        cursorWinTop: curWinTop,
        cursorWinWidth: curWinWidth,
        cursorWinHeight: curWinHeight,
        cursorWinSize: Math.max(curWinWidth, curWinHeight),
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
      const previewScale =
        (scale || 0.85) *
        ((CatRig.ANIMALS[CatRig.animal] && CatRig.ANIMALS[CatRig.animal].scale) || 1);
      const solved = CatRig.draw(previewCtx, pose, {
        x: width * 0.5,
        y: height * 0.72,
        scale: previewScale,
        coat: CatRig.coat,
        view: [0, 0, width, height],
      });
      if (clipName === "typing") {
        drawTypingToy(
          previewCtx,
          solved,
          width * 0.5,
          height * 0.72,
          previewScale,
          { alpha: 1, phase: normTime % 1, rateHz: 5.0 },
          1
        );
      }
      CatRig.coat = savedCoat;
      CatClips.animal = savedAnimal;
      this.previewBuffer = previewCtx.buf;
      return previewCtx.len;
    },
  };
})(typeof globalThis < "u" ? globalThis : window);
