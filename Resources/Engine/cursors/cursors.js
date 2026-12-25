// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// CursorStyles — Separate mouse cursor customization registry.
// Renders optional companion toys/effects at the native macOS cursor hotspot
// while keeping the traditional Mac arrow/system cursor intact and zero-latency.
"use strict";
(function (root) {
  const TAU = Math.PI * 2;
  const ELEV = (22 * Math.PI) / 180;
  const SE = Math.sin(ELEV);
  const CE = Math.cos(ELEV);

  const styles = new Map();
  const order = [];

  function register(id, spec) {
    if (!id || !spec) return;
    const entry = Object.assign(
      {
        id,
        label: id,
        needsOverlay: false,
        windowSize: 96,
        init: null,
        step: null,
        click: null,
        draw: null,
      },
      spec
    );
    if (!styles.has(id)) order.push(id);
    styles.set(id, entry);
    return entry;
  }

  // 1. Default Mac Arrow — Pure native macOS cursor, zero overlay overhead.
  register("arrow", {
    label: "Default Arrow",
    needsOverlay: false,
  });

  // 2. Laser Pointer — Crisp red/crimson laser dot + motion comet streak + click pulse.
  register("laser", {
    label: "Laser",
    needsOverlay: true,
    windowSize: 96,
    init() {
      return {
        trail: [],
        pulses: [],
        phase: 0,
        speed: 0,
        lastX: null,
        lastY: null,
      };
    },
    click(state) {
      state.pulses.push({ t: 0 });
      if (state.pulses.length > 4) state.pulses.shift();
    },
    step(state, dt, cursorX, cursorY) {
      state.phase = (state.phase + dt * 5.5) % TAU;
      let instSpeed = 0;
      if (state.lastX != null) {
        const dx = cursorX - state.lastX;
        const dy = cursorY - state.lastY;
        const dist = Math.hypot(dx, dy);
        instSpeed = dist / Math.max(1e-3, dt);
        if (dist > 0.8) {
          state.trail.push({ x: cursorX, y: cursorY, age: 0 });
          if (state.trail.length > 10) state.trail.shift();
        }
      }
      state.speed += (instSpeed - state.speed) * (1 - Math.exp(-dt / 0.08));
      state.lastX = cursorX;
      state.lastY = cursorY;

      for (let i = state.trail.length - 1; i >= 0; i--) {
        state.trail[i].age += dt;
        if (state.trail[i].age > 0.14) state.trail.splice(i, 1);
      }
      for (let i = state.pulses.length - 1; i >= 0; i--) {
        state.pulses[i].t += dt;
        if (state.pulses[i].t > 0.32) state.pulses.splice(i, 1);
      }
    },
    draw(ctx, state, centerX, centerY, cursorX, cursorY, opts) {
      const scale = (opts && opts.scale) || 1;
      const moving = Math.min(1, (state.speed || 0) / 140);
      // Sit neatly beside the arrow tip (+9, +10 when hovering still) so neither the glow
      // nor the overlay window's NSRect ever covers the exact (cursorX, cursorY) hover hotspot!
      const off = 9.5 - 5.5 * moving;
      const tipX = centerX + off * scale;
      const tipY = centerY + (off + 0.5) * scale;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Motion streak in local coordinates
      if (state.trail.length > 1) {
        for (let i = 1; i < state.trail.length; i++) {
          const p0 = state.trail[i - 1];
          const p1 = state.trail[i];
          const alpha = Math.max(0, 1 - p1.age / 0.14) * 0.38;
          if (alpha <= 0.01) continue;
          ctx.beginPath();
          ctx.moveTo(tipX + (p0.x - cursorX), tipY + (p0.y - cursorY));
          ctx.lineTo(tipX + (p1.x - cursorX), tipY + (p1.y - cursorY));
          ctx.strokeStyle = `rgba(255, 38, 68, ${alpha.toFixed(3)})`;
          ctx.lineWidth = (2.2 + (i / state.trail.length) * 2.4) * scale;
          ctx.stroke();
        }
      }

      // Click pulse rings
      for (const p of state.pulses) {
        const u = Math.min(1, p.t / 0.32);
        const ease = 1 - Math.pow(1 - u, 3);
        const r = (5 + 18 * ease) * scale;
        ctx.beginPath();
        ctx.arc(tipX, tipY, r, 0, TAU);
        ctx.strokeStyle = `rgba(255, 48, 79, ${(0.65 * (1 - u)).toFixed(3)})`;
        ctx.lineWidth = 1.8 * (1 - u * 0.6) * scale;
        ctx.stroke();
      }

      // Subtle breathing halo (compact 5.8pt radius while hovering still, expanding dynamically in motion)
      const shimmer = 1 + 0.06 * Math.sin(state.phase);
      const outerR = (5.8 + 5.7 * moving) * shimmer;
      const midR = (4.2 + 3.4 * moving) * shimmer;
      const glows = [
        [outerR, 0.12],
        [midR, 0.24],
        [3.4, 0.48],
      ];
      for (const [rad, a] of glows) {
        ctx.beginPath();
        ctx.arc(tipX, tipY, rad * scale, 0, TAU);
        ctx.fillStyle = `rgba(255, 30, 62, ${a})`;
        ctx.fill();
      }

      // Bright laser core + white-hot center
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3.1 * scale, 0, TAU);
      ctx.fillStyle = "#FF1E42";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tipX, tipY, 1.45 * scale, 0, TAU);
      ctx.fillStyle = "#FFF7F8";
      ctx.fill();

      ctx.restore();
    },
  });

  // Precompute 3D yarn sphere strand curves (matching the website's yarn-ball aesthetic!)
  const YARN_STRANDS = (() => {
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

  function rollMatrix(mat, dx, dy, radius) {
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-3 || radius <= 0) return mat;
    const ang = Math.min(0.65, dist / radius);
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

  // 3. Furball — Fluffy 3D rolling yarn/furball dangling neatly beneath the Mac arrow tip!
  register("furball", {
    label: "Furball",
    needsOverlay: true,
    windowSize: 108,
    init() {
      return {
        mat: [0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0, -0.8, 0.6],
        lastX: null,
        lastY: null,
        ballOffX: 14,
        ballOffY: 16,
        vx: 0,
        vy: 0,
        bounce: 0,
        tail: Array.from({ length: 6 }, (_, i) => ({
          x: 14 + i * 3.2,
          y: 16 + i * 1.8,
        })),
      };
    },
    click(state) {
      state.bounce = 1;
      state.vy -= 45;
    },
    step(state, dt, cursorX, cursorY) {
      let dx = 0;
      let dy = 0;
      if (state.lastX != null) {
        dx = cursorX - state.lastX;
        dy = cursorY - state.lastY;
      }
      state.lastX = cursorX;
      state.lastY = cursorY;

      // Subtle spring lag so the furball dangles & swings naturally from the arrow tip!
      const targetX = 14 - Math.max(-10, Math.min(10, dx * 0.28));
      const targetY = 16 - Math.max(-10, Math.min(10, dy * 0.28));
      const k = 1 - Math.exp(-dt / 0.045);
      state.ballOffX += (targetX - state.ballOffX) * k;
      state.ballOffY += (targetY - state.ballOffY) * k;

      state.mat = rollMatrix(state.mat, dx * 0.65, dy * 0.65, 9.5);
      state.bounce = Math.max(0, state.bounce - dt * 4.2);

      // Update trailing yarn tail in world-ish offsets
      let leadX = state.ballOffX;
      let leadY = state.ballOffY;
      let segLen = 4.2;
      for (let i = 0; i < state.tail.length; i++) {
        const node = state.tail[i];
        node.x -= dx * 0.72;
        node.y -= dy * 0.72;
        const nx = node.x - leadX;
        const ny = node.y - leadY;
        const d = Math.hypot(nx, ny) || 1;
        if (d > segLen) {
          const ux = nx / d;
          const uy = ny / d;
          const wig = Math.min(d - segLen, segLen) * 0.35 * Math.sin(i * 0.9);
          node.x = leadX + ux * segLen - uy * wig;
          node.y = leadY + uy * segLen + ux * wig;
        }
        leadX = node.x;
        leadY = node.y;
        segLen = 3.1;
      }
    },
    draw(ctx, state, centerX, centerY, _cursorX, _cursorY, opts) {
      const scale = (opts && opts.scale) || 1;
      const R = 8.8 * scale * (1 + 0.14 * Math.sin(state.bounce * Math.PI));
      const bx = centerX + state.ballOffX * scale;
      const by =
        centerY +
        state.ballOffY * scale -
        Math.sin(state.bounce * Math.PI) * 3.5 * scale;
      const tipX = centerX + 4;
      const tipY = centerY + 5;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft ground shadow under furball
      ctx.beginPath();
      ctx.ellipse(
        bx + R * 0.25,
        centerY + state.ballOffY * scale + R * 0.78,
        R * 0.92,
        R * 0.42,
        0,
        0,
        TAU
      );
      ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
      ctx.fill();

      // Delicate tether thread to cursor tip
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(
        (tipX + bx) * 0.5 - 2 * scale,
        (tipY + by) * 0.5 + 3 * scale,
        bx,
        by
      );
      ctx.strokeStyle = "#F6F6F3";
      ctx.lineWidth = 2.8 * scale;
      ctx.stroke();
      ctx.strokeStyle = "#C99622";
      ctx.lineWidth = 1.15 * scale;
      ctx.stroke();

      // Trailing loose yarn tail with sticker outline
      const drawTail = (color, width) => {
        ctx.beginPath();
        ctx.moveTo(bx, by + R * 0.2);
        for (let i = 0; i < state.tail.length; i++) {
          const t = state.tail[i];
          ctx.lineTo(centerX + t.x * scale, centerY + t.y * scale);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      };
      drawTail("#F6F6F3", 3.8 * scale);
      drawTail("#E9B53A", 1.6 * scale);

      // Fluffy tufted sticker outline (#F6F6F3) matching CatRig's sticker style
      const tufts = 12;
      const drawFluffPath = (pad) => {
        ctx.beginPath();
        for (let i = 0; i < tufts; i++) {
          const a0 = (i / tufts) * TAU;
          const aMid = ((i + 0.5) / tufts) * TAU;
          const a1 = ((i + 1) / tufts) * TAU;
          const rIn = R + pad;
          const rOut = R * 1.11 + pad;
          const x0 = bx + Math.cos(a0) * rIn;
          const y0 = by + Math.sin(a0) * rIn;
          if (i === 0) ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(
            bx + Math.cos(aMid) * rOut,
            by + Math.sin(aMid) * rOut,
            bx + Math.cos(a1) * rIn,
            by + Math.sin(a1) * rIn
          );
        }
        ctx.closePath();
      };

      drawFluffPath(2.3 * scale);
      ctx.fillStyle = "#F6F6F3";
      ctx.fill();

      // Warm amber furball body
      drawFluffPath(0);
      ctx.fillStyle = "#E9B53A";
      ctx.fill();

      // Clip 3D rolling yarn strands inside the furball
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "#B98717";
      ctx.lineWidth = Math.max(1.05, R * 0.12);
      ctx.beginPath();
      const M = state.mat;
      for (const curve of YARN_STRANDS) {
        let penDown = false;
        for (const u of curve) {
          const kx = M[0] * u[0] + M[1] * u[1] + M[2] * u[2];
          const ny = M[3] * u[0] + M[4] * u[1] + M[5] * u[2];
          const vz = M[6] * u[0] + M[7] * u[1] + M[8] * u[2];
          if (vz * CE + ny * SE < 0) {
            penDown = false;
            continue;
          }
          const px = bx + kx * R;
          const py = by + (vz * SE - ny * CE) * R;
          if (penDown) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
          penDown = true;
        }
      }
      ctx.stroke();

      // Subtle warm highlight
      ctx.beginPath();
      ctx.arc(bx - R * 0.3, by - R * 0.32, R * 0.28, 0, TAU);
      ctx.fillStyle = "rgba(255, 248, 220, 0.38)";
      ctx.fill();
      ctx.restore();

      ctx.restore();
    },
  });

  // 4. Feather Toy — Fluttering teaser feather attached to the cursor tip.
  register("feather", {
    label: "Feather",
    needsOverlay: true,
    windowSize: 108,
    init() {
      return {
        angle: 0.65,
        angVel: 0,
        lastX: null,
        lastY: null,
        flutter: 0,
      };
    },
    click(state) {
      state.angVel += 14;
      state.flutter = 1;
    },
    step(state, dt, cursorX, cursorY) {
      let dx = 0;
      let dy = 0;
      if (state.lastX != null) {
        dx = cursorX - state.lastX;
        dy = cursorY - state.lastY;
      }
      state.lastX = cursorX;
      state.lastY = cursorY;
      const targetAngle =
        Math.hypot(dx, dy) > 1.5
          ? Math.atan2(-dy + 12, -dx + 10)
          : 0.72 + Math.sin(Date.now() * 0.003) * 0.08;
      let diff = Math.atan2(
        Math.sin(targetAngle - state.angle),
        Math.cos(targetAngle - state.angle)
      );
      state.angVel += (diff * 95 - state.angVel * 11) * dt;
      state.angle += state.angVel * dt;
      state.flutter = Math.max(0, state.flutter - dt * 3.5);
    },
    draw(ctx, state, centerX, centerY, _cx, _cy, opts) {
      const scale = (opts && opts.scale) || 1;
      const tipX = centerX + 6;
      const tipY = centerY + 7;

      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(state.angle);
      ctx.scale(scale, scale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const drawPlume = (expand, fill) => {
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.bezierCurveTo(10, -7 - expand, 22, -6 - expand, 28 + expand, 0);
        ctx.bezierCurveTo(22, 6 + expand, 10, 7 + expand, 2, 0);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };

      drawPlume(2.1, "#F6F6F3");
      drawPlume(0, "#36B5B0");

      // Accent tip & quill spine
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.bezierCurveTo(20, -4.5, 25, -4, 28, 0);
      ctx.bezierCurveTo(25, 4, 20, 4.5, 15, 0);
      ctx.closePath();
      ctx.fillStyle = "#E9B53A";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(25, 0);
      ctx.strokeStyle = "#F6F6F3";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    },
  });

  root.CursorStyles = {
    register,
    get(id) {
      return styles.get(id) || styles.get("arrow");
    },
    list() {
      return order.map((id) => {
        const s = styles.get(id);
        return { id: s.id, label: s.label, needsOverlay: !!s.needsOverlay };
      });
    },
  };
})(typeof globalThis < "u" ? globalThis : window);
