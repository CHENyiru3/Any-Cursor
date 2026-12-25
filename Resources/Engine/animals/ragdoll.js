// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Ragdoll cat pack — Adds two signature Ragdoll companions:
//   1. Coco (重点色布偶) — Seal Colorpoint Ragdoll with warm cream body, deep seal face mask,
//      ears, plume tail & stockings, and luminous sapphire-blue eyes.
//   2. Putao (纯血布偶) — Purebred Seal Bicolor Ragdoll with snowy white chest ruff, tummy & four
//      white mittens, warm cocoa dorsal saddle, iconic symmetrical inverted-V ("八字开脸") mask,
//      rosy baby-pink nose, and vivid sapphire-blue eyes.
"use strict";
(function (root) {
  const CatRig = root.CatRig;
  if (!CatRig || typeof CatRig.addAnimal !== "function") return;

  const TAU = Math.PI * 2;
  const LEGS = ["legFL", "legFR", "legBL", "legBR"];

  // Replicates CatRig's ear cross-section kinematics (LA in rig.js) so ear color caps fit 1:1
  function earWidthCurve(e, scale, power) {
    return scale * Math.pow(1 - Math.pow(1 - Math.min(e / 34, 1), power), 0.86);
  }

  function solveCatEarSection(side, earPose, distFromTip, g) {
    const o = 1 + earWidthCurve(distFromTip, 10.4, 1.9);
    const inn = 1 + earWidthCurve(distFromTip, 12.5, 1.6);
    const th = 1 + earWidthCurve(distFromTip, 9.5, 1.5);
    const bend = g.smooth(-distFromTip, -34, -10);

    const ax = 15.5 + (o - inn) * 0.5;
    const ay = 41 - distFromTip;
    const az = -2.5 + 0.06 * distFromTip;

    const px = 15, py = 13, pz = -2;
    const pitch = -(earPose.pitch || 0) * bend;
    const splay = -(earPose.splay || 0) * bend;

    let wx = ax - px;
    let wy = ay - py;
    let wz = az - pz;

    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let tmp = wy * cp - wz * sp;
    wz = wy * sp + wz * cp;
    wy = tmp;

    const cs = Math.cos(splay), ss = Math.sin(splay);
    tmp = wx * cs - wy * ss;
    wy = wx * ss + wy * cs;
    wx = tmp;

    return {
      x: side * (px + wx),
      y: py + wy,
      z: pz + wz,
      r: (o + inn) * 0.26 + th * 0.24,
    };
  }

  function fillCapsule2D(ctx, p0, r0, p1, r1, color) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const d = Math.hypot(dx, dy);
    ctx.fillStyle = color;
    ctx.beginPath();
    if (d < 1e-3) {
      ctx.arc(p0.x, p0.y, Math.max(r0, r1), 0, TAU);
      ctx.fill();
      return;
    }
    const cos = Math.max(-0.999, Math.min(0.999, (r0 - r1) / d));
    const base = Math.atan2(dy, dx);
    const a = Math.acos(cos);
    ctx.arc(p0.x, p0.y, r0, base + a, base - a + TAU, false);
    ctx.arc(p1.x, p1.y, r1, base - a, base + a, false);
    ctx.closePath();
    ctx.fill();
  }

  function fillSmoothDecalPolygon(ctx, pts, color) {
    if (pts.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    const n = pts.length;
    const mid0x = (pts[n - 1].u + pts[0].u) * 0.5;
    const mid0y = (pts[n - 1].v + pts[0].v) * 0.5;
    ctx.moveTo(mid0x, mid0y);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      ctx.quadraticCurveTo(curr.u, curr.v, (curr.u + next.u) * 0.5, (curr.v + next.v) * 0.5);
    }
    ctx.closePath();
    ctx.fill();
  }

  function sampleSkullCurve(solved, g, polarPts) {
    const out = [];
    for (let i = 0; i < polarPts.length; i++) {
      const [az, el] = polarPts[i];
      const d = g.decal(solved, az, el, 1.8);
      const p = d(0, 0);
      // Project even near-horizon skull points smoothly so masks wrap cleanly around the cheek contour
      out.push(p);
    }
    return out;
  }

  function paintRagdoll(ctx, solved, pose, g, { coat }) {
    const isBicolor = coat.pattern === "bicolor";
    const up = g.up(solved);
    const bodySpec = CatRig.ANIMALS.ragdoll.body;
    const sk = g.DIM.skull;
    const items = [];

    // 1. Spine / Torso spheres (with fluffy ruff & saddle shading)
    const spineSteps = 8;
    const pelvisR = g.mix(bodySpec.pelvis[0], bodySpec.pelvis[1], up);
    const midR = g.mix(bodySpec.mid[0], bodySpec.mid[1], up);
    const chestR = g.mix(bodySpec.chest[0], bodySpec.chest[1], up);
    const neckR = g.mix(bodySpec.neck[0], bodySpec.neck[1], up);
    const backDir = g.back(solved);

    for (let i = 0; i <= spineSteps; i++) {
      const t = i / spineSteps;
      const pt = g.spine(solved, t);
      const rad = (1 - t) * (1 - t) * pelvisR + 2 * t * (1 - t) * midR + t * t * chestR;
      const proj = g.project(pt);
      items.push({
        depth: proj.depth,
        draw() {
          ctx.fillStyle = coat.fur;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, rad * 1.04, 0, TAU);
          ctx.fill();

          // Dorsal saddle patch (offset toward back normal so belly & chest ruff stay light/white!)
          if (coat.saddle && t <= (isBicolor ? 0.72 : 0.82)) {
            const dorsalFacing = backDir.y * g.SE + backDir.z * g.CE;
            if (dorsalFacing > -0.22) {
              const alpha = g.smooth(dorsalFacing, -0.22, 0.35) * (isBicolor ? (1 - g.smooth(t, 0.52, 0.74)) : 0.55);
              if (alpha > 0.02) {
                const sPt = g.project(g.add(pt, backDir, rad * (isBicolor ? 0.34 : 0.25)));
                ctx.save();
                ctx.globalAlpha *= alpha;
                ctx.fillStyle = coat.saddle;
                ctx.beginPath();
                ctx.arc(sPt.x, sPt.y, rad * (isBicolor ? 0.84 : 0.9), 0, TAU);
                ctx.fill();
                ctx.restore();
              }
            }
          }
        },
      });
    }

    // Fluffy chest ruff / neck bib spheres (always bright snowy white on Putao, soft ivory on Coco)
    for (const t of [0.32, 0.65]) {
      const pt = g.bez(solved.chest, solved._.neckCtl, solved.head, t);
      const rad = g.mix(chestR, neckR, Math.sqrt(t));
      const proj = g.project(pt);
      items.push({
        depth: proj.depth + 0.4,
        draw() {
          ctx.fillStyle = coat.ruff || coat.fur;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, rad * 1.03, 0, TAU);
          ctx.fill();
        },
      });
    }

    // 2. Fluffy Ragdoll Plume Tail segments
    const tailN = g.DIM.tailN;
    for (let i = 0; i < tailN; i++) {
      const a3 = solved.tail[i];
      const b3 = solved.tail[i + 1];
      const pa = g.project(a3);
      const pb = g.project(b3);
      const ra = solved._.tr(i) + 0.8;
      const rb = solved._.tr(i + 1) + 0.8;
      const segColor = i === 0 && isBicolor ? coat.saddle : coat.point;
      items.push({
        depth: (pa.depth + pb.depth) * 0.5,
        draw() {
          fillCapsule2D(ctx, pa, ra, pb, rb, segColor);
        },
      });
    }

    // 3. Four Legs (Coco: dark seal stockings & paws; Putao: snowy white mittens & boots!)
    for (const legName of LEGS) {
      const leg = solved[legName];
      const hip = g.lerpV(leg.hip, leg._front ? solved.chest : solved.pelvis, 0.22);
      const kneeCtl = g.V(
        leg.knee.x * 1.7 - (leg.hip.x + leg.paw.x) * 0.35,
        leg.knee.y * 1.7 - (leg.hip.y + leg.paw.y) * 0.35,
        leg.knee.z * 1.7 - (leg.hip.z + leg.paw.z) * 0.35
      );
      const rTop = leg._front ? bodySpec.front[0] : g.mix(bodySpec.back[0][0], bodySpec.back[0][1], up);
      const rMid = leg._front ? bodySpec.front[1] : g.mix(bodySpec.back[1][0], bodySpec.back[1][1], up);
      const rPaw = bodySpec.paw;

      const samples = [0, 0.28, 0.54, 0.78, 1.0].map((u) => ({
        u,
        p: g.project(g.bez(hip, kneeCtl, leg.paw, u)),
        r: ((1 - u) * (1 - u) * rTop + 2 * u * (1 - u) * rMid + u * u * rPaw) * 1.03,
      }));

      for (let s = 0; s < samples.length - 1; s++) {
        const s0 = samples[s];
        const s1 = samples[s + 1];
        const col = isBicolor
          ? coat.mitten
          : s1.u <= 0.48
            ? coat.fur
            : s1.u <= 0.72
              ? coat.pointMid
              : coat.point;
        items.push({
          depth: (s0.p.depth + s1.p.depth) * 0.5,
          draw() {
            fillCapsule2D(ctx, s0.p, s0.r, s1.p, s1.r, col);
          },
        });
      }

      const pPaw = g.project(leg.paw);
      const pFoot = g.project(leg.foot);
      const pawColor = isBicolor ? coat.mitten : coat.point;
      items.push({
        depth: Math.max(pPaw.depth, pFoot.depth) + 0.3,
        draw() {
          fillCapsule2D(ctx, pPaw, rPaw * 1.02, pFoot, bodySpec.foot[1] * 0.88, pawColor);
        },
      });
    }

    // 4. Head / Skull + Authentic Ragdoll Face Markings
    const headProj = g.project(solved.head);
    const faceForward =
      (solved.headAxes.z.y * g.SE + solved.headAxes.z.z * g.CE) /
      (CatRig.ANIMALS.ragdoll.head || 0.8);

    items.push({
      depth: headProj.depth,
      draw() {
        ctx.save();
        ctx.beginPath();
        g.lump(ctx, solved, 0, 0, 0, sk[0] * 1.05, sk[1] * 1.05, sk[2] * 1.05);
        ctx.fillStyle = coat.headBase || coat.fur;
        ctx.fill();
        ctx.clip();

        if (!isBicolor) {
          // --- COCO (重点色布偶): Full Seal Colorpoint Face Mask ---
          // Soft outer toasted-cocoa halo blending cream cheeks into deep seal mask
          if (faceForward > -0.35) {
            const outerMask = [];
            const innerMask = [];
            const N = 24;
            for (let i = 0; i < N; i++) {
              const ang = (i / N) * TAU;
              const ca = Math.cos(ang);
              const sa = Math.sin(ang);
              outerMask.push([ca * 0.92, -0.08 + sa * 0.64]);
              innerMask.push([ca * 0.72, -0.10 + sa * 0.50]);
            }
            fillSmoothDecalPolygon(ctx, sampleSkullCurve(solved, g, outerMask), coat.pointMid);
            fillSmoothDecalPolygon(ctx, sampleSkullCurve(solved, g, innerMask), coat.point);
          }
        } else {
          // --- PUTAO (纯血布偶): Show-Standard Bicolor Inverted-V ("八字开脸") Mask ---
          // Step A: Paint rich cocoa-seal crown, temples & upper outer cheek hood on the skull.
          // First fill back/top of skull cap so from behind/side Putao's crown & upper cheeks are cocoa-seal:
          ctx.beginPath();
          g.lump(ctx, solved, 0, 5.2, -2.5, sk[0] * 1.04, sk[1] * 0.92, sk[2] * 1.02);
          ctx.fillStyle = coat.point;
          ctx.fill();

          // Left & Right symmetric cocoa-seal cheek/eye-hood patches
          for (const side of [1, -1]) {
            const patch = [
              [side * 0.02, 0.95],
              [side * 0.55, 0.92],
              [side * 1.18, 0.62],
              [side * 1.32, 0.12],
              [side * 1.12, -0.22],
              [side * 0.74, -0.26],
              [side * 0.44, -0.02],
              [side * 0.14, 0.36],
              [side * 0.02, 0.58],
            ];
            fillSmoothDecalPolygon(ctx, sampleSkullCurve(solved, g, patch), coat.point);
          }

          // Step B: Carve the crisp snowy-white symmetrical Inverted-V ("八字开脸") blaze
          // from upper forehead point down across inner eyes, whisker pads, muzzle & chin!
          if (faceForward > -0.25) {
            const whiteBlaze = [
              [0.0, 0.62],       // Crisp apex of the inverted "V" on the forehead
              [0.13, 0.34],
              [0.34, 0.02],
              [0.64, -0.28],     // Flares past outer whisker pad
              [0.82, -0.58],
              [0.45, -0.88],
              [0.0, -0.95],      // Snowy white chin
              [-0.45, -0.88],
              [-0.82, -0.58],
              [-0.64, -0.28],
              [-0.34, 0.02],
              [-0.13, 0.34],
            ];
            fillSmoothDecalPolygon(ctx, sampleSkullCurve(solved, g, whiteBlaze), coat.mitten);
          }
        }

        ctx.restore();
      },
    });

    // 5. Left & Right Dark Seal/Cocoa Ears (sorted accurately in 3D against skull & body!)
    for (const side of [1, -1]) {
      const earPose = side > 0 ? pose.earL : pose.earR;
      const secs = [0, 5, 11, 17, 23].map((d) => {
        const loc = solveCatEarSection(side, earPose, d, g);
        const wPt = g.hp(solved, loc.x, loc.y, loc.z);
        return { p: g.project(wPt), r: loc.r };
      });
      const avgDepth =
        secs.reduce((acc, s) => acc + s.p.depth, 0) / secs.length;

      items.push({
        depth: avgDepth,
        draw() {
          for (let i = 0; i < secs.length - 1; i++) {
            fillCapsule2D(
              ctx,
              secs[i].p,
              secs[i].r * 0.92,
              secs[i + 1].p,
              secs[i + 1].r * 0.95,
              coat.ear
            );
          }
          // Subtle inner-ear fluff highlight when facing forward
          if (faceForward > 0.18 && coat.innerEar) {
            ctx.save();
            ctx.globalAlpha *= g.smooth(faceForward, 0.18, 0.65) * 0.55;
            fillCapsule2D(
              ctx,
              secs[1].p,
              secs[1].r * 0.42,
              secs[3].p,
              secs[3].r * 0.52,
              coat.innerEar
            );
            ctx.restore();
          }
        },
      });
    }

    items.sort((a, b) => a.depth - b.depth);
    for (let i = 0; i < items.length; i++) {
      items[i].draw();
    }
  }

  // Cute tiny feline triangle nose rendered on top of the muzzle!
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

  // Register Ragdoll with slightly fluffier tail plume & neck ruff while keeping 100% cat gait & clips!
  CatRig.addAnimal("ragdoll", {
    kind: "cat",
    scale: 1,
    word: "MEOW",
    dim: {
      tailN: 12,
      tailLen: 53,
      tailR0: 5.5,
      tailR1: 4.5, // Fluffy plume tail!
    },
    body: {
      pelvis: [15.2, 19.4],
      mid: [14.9, 19.4],
      chest: [15.4, 17.4], // Plump fluffy ruff
      neck: [11.6, 13.6],
    },
    paint: paintRagdoll,
    face: paintRagdollNose,
    coats: {
      coco: {
        label: "Coco (重点色布偶)",
        pattern: "colorpoint",
        fur: "#F2E7D5",       // Warm ivory-fawn body
        ruff: "#F7EFE1",      // Creamy neck ruff
        headBase: "#EFE3CE",
        saddle: "#DFCCB2",    // Soft toasted fawn back shading
        pointMid: "#6D4B39",  // Soft seal transition
        point: "#382218",     // Deep rich seal-brown mask, paws & tail
        ear: "#321D14",       // Deep seal ears
        innerEar: "#9B7B6B",
        rim: "#8B7562",
        eye: "#6EC8FF",       // Luminous sapphire-blue iris ring
        lid: "#2B1810",
        pupil: "#0B233D",     // Deep sapphire-navy pupil
        nose: "#1F110B",      // Tiny dark seal nose
        mouth: "#9B3B48",
        spin: [
          [255, 255, 255],
          [88, 158, 224],
        ],
      },
      putao: {
        label: "Putao (纯血布偶)",
        pattern: "bicolor",
        fur: "#FAF8F5",       // Porcelain white tummy & chest
        ruff: "#FFFFFF",      // Snowy white ruff
        mitten: "#FAF8F5",    // Four snowy white legs/mittens & inverted-V blaze
        headBase: "#FAF8F5",
        saddle: "#8A6A57",    // Warm cocoa-taupe dorsal saddle blanket
        point: "#684A3A",     // Rich seal-cocoa bicolor mask & fluffy tail
        ear: "#5C3F31",       // Rich cocoa ears
        innerEar: "#E8B7BE",  // Soft rosy inner ear fluff
        rim: "#9A877B",
        eye: "#58B8FF",       // Crystal sapphire-blue iris ring
        lid: "#4B3226",
        pupil: "#0B2442",     // Deep sapphire pupil
        nose: "#F297A6",      // Signature rosy baby-pink nose!
        mouth: "#C85A6B",
        spin: [
          [255, 255, 255],
          [88, 168, 235],
        ],
      },
    },
  });
})(typeof globalThis < "u" ? globalThis : window);
