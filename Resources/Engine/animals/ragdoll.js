// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Ragdoll cat pack — Adds two signature Ragdoll companions using exact 3D ray-cast SDF markings:
//   1. Coco (Colorpoint Ragdoll) — Seal Colorpoint Ragdoll with warm cream body, deep seal face mask,
//      ears, fluffy plume tail & stockings, and luminous sapphire-blue eyes.
//   2. Putao (Bicolor Ragdoll) — Purebred Seal Bicolor Ragdoll with snowy white chest ruff, tummy &
//      four white mittens, warm cocoa dorsal saddle, symmetrical inverted-V bicolor mask,
//      rosy baby-pink nose, and vivid sapphire-blue eyes.
"use strict";
(function (root) {
  const CatRig = root.CatRig;
  if (!CatRig || typeof CatRig.addAnimal !== "function") return;

  const LEGS = ["legFL", "legFR", "legBL", "legBR"];

  // Inverts the 3x3 head basis [ax, ay, az] so (hx, hy, hz) stays invariant under squash, roll, pitch, and yaw.
  function invertAxes3x3(axes) {
    const x = axes.x, y = axes.y, z = axes.z;
    const c00 = y.y * z.z - y.z * z.y;
    const c01 = y.z * z.x - y.x * z.z;
    const c02 = y.x * z.y - y.y * z.x;

    const c10 = z.y * x.z - z.z * x.y;
    const c11 = z.z * x.x - z.x * x.z;
    const c12 = z.x * x.y - z.y * x.x;

    const c20 = x.y * y.z - x.z * y.y;
    const c21 = x.z * y.x - x.x * y.z;
    const c22 = x.x * y.y - x.y * y.x;

    const det = x.x * c00 + x.y * c01 + x.z * c02;
    if (Math.abs(det) < 1e-8) {
      return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    }
    const inv = 1 / det;
    return [
      c00 * inv, c01 * inv, c02 * inv,
      c10 * inv, c11 * inv, c12 * inv,
      c20 * inv, c21 * inv, c22 * inv,
    ];
  }

  function paintRagdoll(ctx, solved, _pose, g, { coat }) {
    if (typeof g.paintFields !== "function") return;

    const isBicolor = coat.pattern === "bicolor";
    const headOrigin = solved.head;
    const invH = invertAxes3x3(solved.headAxes);

    const headLocal = (wx, wy, wz) => {
      const dx = wx - headOrigin.x;
      const dy = wy - headOrigin.y;
      const dz = wz - headOrigin.z;
      return {
        x: invH[0] * dx + invH[1] * dy + invH[2] * dz,
        y: invH[3] * dx + invH[4] * dy + invH[5] * dz,
        z: invH[6] * dx + invH[7] * dy + invH[8] * dz,
      };
    };

    if (!isBicolor) {
      // --- COCO (Colorpoint Ragdoll): Smooth 3D ray-cast Seal Colorpoint SDF ---
      const legRatioAt = (legIdx, wx, wy, wz) => {
        const leg = solved[LEGS[legIdx]];
        const dHip = Math.hypot(wx - leg.hip.x, wy - leg.hip.y, wz - leg.hip.z);
        const dPaw = Math.min(
          Math.hypot(wx - leg.paw.x, wy - leg.paw.y, wz - leg.paw.z),
          Math.hypot(wx - leg.foot.x, wy - leg.foot.y, wz - leg.foot.z)
        );
        return dHip / (dHip + dPaw + 1e-4);
      };

      const pointSDF = (wx, wy, wz, winPart, maskScale, legThreshold) => {
        // Ears & Tail are 100% rich seal-brown colorpoints
        if (winPart === g.EARL || winPart === g.EARR || winPart === g.TAIL) {
          return -6.0;
        }
        // Four lower stockings & paws (strictly below knee/thigh so hip & belly stay clean in spinFall!)
        if (winPart >= 1 && winPart <= 4) {
          const ratio = legRatioAt(winPart - 1, wx, wy, wz);
          return (legThreshold - ratio) * 24.0;
        }
        // 3D front face mask + seamless ear-root blend on upper temples
        if (winPart === g.SKULL) {
          const h = headLocal(wx, wy, wz);
          const rx = 15.8 * maskScale;
          const ry = 12.2 * maskScale;
          const rz = 11.8 * maskScale;
          const faceMask = (Math.hypot(h.x / rx, (h.y + 1.8) / ry, (h.z - 19.0) / rz) - 1.0) * 14.0;
          const earRoot = (Math.hypot((Math.abs(h.x) - 15.2) / 6.2, (h.y - 16.5) / 5.5, (h.z + 2.0) / 7.2) - 1.0) * 12.0;
          return Math.min(faceMask, earRoot);
        }
        return 14.0;
      };

      g.paintFields(ctx, [
        {
          color: coat.pointMid,
          sdf: (wx, wy, wz, part) => pointSDF(wx, wy, wz, part, 1.16, 0.57),
        },
        {
          color: coat.point,
          sdf: (wx, wy, wz, part) => pointSDF(wx, wy, wz, part, 1.0, 0.67),
        },
      ]);
    } else {
      // --- PUTAO (Bicolor Ragdoll): Smooth 3D ray-cast Inverted-V Bicolor SDF ---
      const pelvis = solved.pelvis;
      const chest = solved.chest;
      const sx = chest.x - pelvis.x;
      const sy = chest.y - pelvis.y;
      const sz = chest.z - pelvis.z;
      const sLenSq = Math.max(1, sx * sx + sy * sy + sz * sz);
      const backDir = g.back(solved);
      const chestAt = (solved._ && solved._.chestAt) || 5;

      // Layer 1: Warm cocoa-taupe dorsal saddle blanket (leaves chest ruff, belly & all 4 legs snowy white!)
      const saddleSDF = (wx, wy, wz, winPart, primIdx) => {
        if (winPart !== g.BODY || primIdx > chestAt) return 14.0;
        const dx = wx - pelvis.x;
        const dy = wy - pelvis.y;
        const dz = wz - pelvis.z;
        const u = Math.max(0, Math.min(1, (dx * sx + dy * sy + dz * sz) / sLenSq));
        const spPt = g.spine(solved, u);
        const dorsalH =
          (wx - spPt.x) * backDir.x +
          (wy - spPt.y) * backDir.y +
          (wz - spPt.z) * backDir.z;
        // Saddle ends before chest bib (u < 0.72) and stays on dorsal half (dorsalH > 1.8)
        return Math.max((u - 0.72) * 26.0, 1.8 - dorsalH);
      };

      // Layer 2: Rich cocoa-seal ears, fluffy plume tail, & symmetrical Inverted-V ("Bicolor") head hood
      const bicolorPointSDF = (wx, wy, wz, winPart) => {
        if (winPart === g.TAIL || winPart === g.EARL || winPart === g.EARR) {
          return -6.0;
        }
        if (winPart === g.SKULL) {
          const h = headLocal(wx, wy, wz);
          // Upper/back skull cap & cheek hood
          const hood = (-4.2 - 0.08 * h.z) - h.y;
          // Symmetrical white Inverted-V blaze on the front face (h.z > 5.0):
          // Apex at forehead (hx=0, hy=12.6), passing cleanly along the inner eyes down across both whisker pads & chin
          const blazeEdgeY = 12.6 - 1.12 * Math.abs(h.x);
          const inWhiteBlaze = Math.max(h.y - blazeEdgeY, 5.0 - h.z);
          return Math.max(hood, -inWhiteBlaze);
        }
        return 14.0;
      };

      g.paintFields(ctx, [
        { color: coat.saddle, sdf: saddleSDF },
        { color: coat.point, sdf: bicolorPointSDF },
      ]);
    }
  }

  function fillSmoothDecalPolygon(ctx, pts, color) {
    if (pts.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    const n = pts.length;
    ctx.moveTo((pts[n - 1].u + pts[0].u) * 0.5, (pts[n - 1].v + pts[0].v) * 0.5);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      ctx.quadraticCurveTo(curr.u, curr.v, (curr.u + next.u) * 0.5, (curr.v + next.v) * 0.5);
    }
    ctx.closePath();
    ctx.fill();
  }

  function paintRagdollNose(ctx, solved, _pose, g, { coat }) {
    if (!coat.nose) return;
    const d = g.decal(solved, 0, -0.17, 0.45);
    const vis = g.smooth(d(0, 0).f, 0.08, 0.28);
    if (vis <= 0) return;

    const pts = [
      [-2.1, 0.85],
      [2.1, 0.85],
      [2.3, 0.15],
      [0.0, -1.65],
      [-2.3, 0.15],
    ]
      .map(([x, y]) => d(x, y))
      .filter((p) => p.ok);

    if (pts.length >= 3) {
      ctx.save();
      ctx.globalAlpha *= vis;
      fillSmoothDecalPolygon(ctx, pts, coat.nose);
      ctx.restore();
    }
  }

  CatRig.addAnimal("ragdoll", {
    kind: "cat",
    scale: 1,
    word: "MEOW",
    dim: {
      tailN: 12,
      tailLen: 53,
      tailR0: 5.5,
      tailR1: 4.5,
    },
    body: {
      pelvis: [15.2, 19.4],
      mid: [14.9, 19.4],
      chest: [15.4, 17.4],
      neck: [11.6, 13.6],
    },
    paint: paintRagdoll,
    face: paintRagdollNose,
    coats: {
      coco: {
        label: "Coco (Colorpoint Ragdoll)",
        pattern: "colorpoint",
        fur: "#F2E7D5",
        pointMid: "#75523F",
        point: "#382218",
        rim: "#8B7562",
        eye: "#6EC8FF",
        lid: "#2B1810",
        pupil: "#0B233D",
        nose: "#1F110B",
        mouth: "#9B3B48",
        spin: [
          [255, 255, 255],
          [88, 158, 224],
        ],
      },
      putao: {
        label: "Putao (Bicolor Ragdoll)",
        pattern: "bicolor",
        fur: "#FAF8F5",
        saddle: "#8A6A57",
        point: "#664839",
        rim: "#9A877B",
        eye: "#58B8FF",
        lid: "#4B3226",
        pupil: "#0B2442",
        nose: "#F297A6",
        mouth: "#C85A6B",
        spin: [
          [255, 255, 255],
          [88, 168, 235],
        ],
      },
    },
  });
})(typeof globalThis < "u" ? globalThis : window);
