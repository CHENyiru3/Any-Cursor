// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// CatPose — Skeletal pose representation, rest state, and angular-aware interpolation.
"use strict";
(function (JA) {
    const Rq = Math.PI / 180,
      nV = () => ({
        root: {
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          pitch: 0,
          roll: 0,
          pivotY: 0,
          squash: 1,
        },
        pelvis: { x: 0, y: 25, z: -15, roll: 0 },
        chest: { x: 0, y: 27, z: 13, roll: 0 },
        head: { x: 0, y: 50, z: 22, yaw: 0, pitch: 0, roll: 0 },
        earL: { pitch: 0, splay: 0 },
        earR: { pitch: 0, splay: 0 },
        legFL: { x: 10, y: 0, z: 17, curl: 0 },
        legFR: { x: -10, y: 0, z: 17, curl: 0 },
        legBL: { x: 10, y: 0, z: -17, curl: 0 },
        legBR: { x: -10, y: 0, z: -17, curl: 0 },
        tail: {
          lift: 35 * Rq,
          side: 0,
          curlUp: 40 * Rq,
          curlSide: 0,
          wave: 0,
          phase: 0,
          ground: 1,
        },
        eyes: { open: 1, lookX: 0, lookY: 0, happy: 0, dizzy: 0, phase: 0 },
        mouth: { open: 0 },
        spinner: { alpha: 0, phase: 0 },
        shadow: { alpha: 1, scale: 1 },
        fx: {
          zzz: 0,
          hearts: 0,
          stars: 0,
          impactL: 0,
          impactR: 0,
          purr: 0,
          meow: 0,
          loud: 1,
          boil: 0,
          phase: 0,
        },
      }),
      B = new Set([
        "root.yaw",
        "root.roll",
        "root.pitch",
        "head.yaw",
        "tail.phase",
      ]),
      $ = (Vq, gA) => {
        for (const eA in gA) Vq[eA] && Object.assign(Vq[eA], gA[eA]);
        return Vq;
      },
      z = (Vq) => $(nV(), Vq || {}),
      aA = (Vq) => Math.atan2(Math.sin(Vq), Math.cos(Vq)),
      rq = (Vq, gA, eA) => {
        const vA = {};
        for (const uA in Vq) {
          vA[uA] = {};
          for (const NA in Vq[uA]) {
            const HA = Vq[uA][NA],
              Uq = gA[uA][NA];
            vA[uA][NA] = B.has(uA + "." + NA)
              ? HA + aA(Uq - HA) * eA
              : HA + (Uq - HA) * eA;
          }
        }
        return vA;
      };
    ((JA.CatPose = {
      rest: nV,
      make: z,
      merge: $,
      lerp: rq,
      wrap: aA,
      DEG: Rq,
    }),
      typeof module < "u" && (module.exports = JA.CatPose));
  })(typeof globalThis < "u" ? globalThis : window);
