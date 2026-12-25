// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// CatClips — 16 procedural & monotone-cubic-Hermite animation clips + per-animal overrides.
"use strict";
(function (JA) {
      const Rq =
          JA.CatPose || (typeof require < "u" ? require("./pose.js") : null),
        { make: nV, DEG: B } = Rq,
        $ = Math.PI * 2,
        z = (q) => Math.sin(q * $),
        aA = (q) => Math.cos(q * $),
        rq = (q, V = 0, c = 1) => (q < V ? V : q > c ? c : q),
        Vq = (q, V, c) => q + (V - q) * c,
        gA = (q, V, c) => ((c = rq((c - q) / (V - q))), c * c * (3 - 2 * c)),
        eA = (q) => q - Math.floor(q),
        vA = (q, V, c) => {
          const a = Math.abs(q - V) / c;
          return a >= 1 ? 0 : (1 + Math.cos(a * Math.PI)) / 2;
        },
        uA = (q, V, c, a) => gA(V, V + a, q) * (1 - gA(c - a, c, q)),
        NA = (q) => {
          const V = {};
          for (const c in q) V[c] = Object.assign({}, q[c]);
          return V;
        },
        HA = (q, V) => Rq.merge(NA(q), V),
        Uq = (q, V) => {
          for (const c in V) for (const a in V[c]) q[c][a] += V[c][a];
          return q;
        };
      function Iq(q, V = {}) {
        const c = q.length,
          a = q.map((j) => j[0]),
          C = Object.keys(q[0][1]),
          I = {};
        for (const j of C) {
          I[j] = {};
          for (const EA in q[0][1][j]) {
            const Z = q.map((lA) => lA[1][j][EA]),
              QA = [],
              FA = new Array(c).fill(0),
              Qq = new Array(c).fill(0);
            for (let lA = 0; lA < c - 1; lA++)
              QA.push((Z[lA + 1] - Z[lA]) / (a[lA + 1] - a[lA]));
            for (let lA = 1; lA < c - 1; lA++) {
              if (q[lA][2] === "hit") {
                ((FA[lA] = 2 * QA[lA - 1]), (Qq[lA] = 0));
                continue;
              }
              if (QA[lA - 1] * QA[lA] > 0) {
                const _A = a[lA] - a[lA - 1],
                  P = a[lA + 1] - a[lA],
                  Zq = 2 * P + _A,
                  fq = P + 2 * _A;
                FA[lA] = Qq[lA] = (Zq + fq) / (Zq / QA[lA - 1] + fq / QA[lA]);
              }
            }
            I[j][EA] = { v: Z, mi: FA, mo: Qq };
          }
        }
        const L = (j, EA) => {
          let Z = 0;
          for (; Z < c - 2 && EA >= a[Z + 1];) Z++;
          const QA = a[Z + 1] - a[Z],
            FA = rq((EA - a[Z]) / QA),
            Qq = FA * FA,
            lA = Qq * FA;
          return (
            (2 * lA - 3 * Qq + 1) * j.v[Z] +
            (lA - 2 * Qq + FA) * QA * j.mo[Z] +
            (3 * Qq - 2 * lA) * j.v[Z + 1] +
            (lA - Qq) * QA * j.mi[Z + 1]
          );
        };
        return (j) => {
          const EA = {};
          for (const Z of C) {
            const QA = V[Z] || 0,
              FA = QA
                ? rq(j - QA * gA(0, 3 * QA, j) * (1 - gA(1 - 3 * QA, 1, j)))
                : j;
            EA[Z] = {};
            for (const Qq in I[Z]) EA[Z][Qq] = L(I[Z][Qq], FA);
          }
          return EA;
        };
      }
      const QV = (q) =>
          Rq.merge(
            nV({
              pelvis: { y: 28, z: -16.5 },
              chest: { y: 29.5, z: 14 },
              head: { y: 53, z: 23 },
            }),
            q || {},
          ),
        mq = QV({
          tail: { lift: 50 * B, curlUp: 55 * B, side: 0, curlSide: 0 },
        });
      function wV(q) {
        const V = NA(mq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.9 * c),
          (V.pelvis.y += 0.5 * c),
          (V.head.y += 1.4 * (0.5 - 0.5 * aA(2 * q - 0.08))),
          (V.head.x += 0.9 * z(q)),
          (V.head.yaw += 6 * B * vA(q, 0.62, 0.2)),
          (V.head.roll += 4 * B * vA(q, 0.62, 0.22)),
          (V.pelvis.x += 0.7 * z(q)),
          (V.chest.x += 0.7 * z(q)),
          (V.tail.side += 14 * B * z(q)),
          (V.tail.curlSide += 30 * B * z(q - 0.14)),
          (V.tail.curlUp += 8 * B * z(2 * q - 0.2)),
          (V.eyes.open = 1 - vA(q, 0.3, 0.035) - 0));
        const a = vA(q, 0.545, 0.022) + 0.7 * vA(q, 0.6, 0.022);
        return ((V.earL.splay += 24 * B * a), (V.earL.pitch += 14 * B * a), V);
      }
      const Jq = wV(0),
        jA = { stride: 40, duty: 0.62 },
        iq = { legBL: 0, legFL: 0.25, legBR: 0.5, legFR: 0.75 };
      function OA(q, V, c, a) {
        q = eA(q);
        const C = (V * c) / 2;
        if (q < c) return { z: C - V * q, y: 0, curl: 0, swing: 0 };
        const I = (q - c) / (1 - c),
          L = 1 - c,
          j = -V * L,
          EA = I * I,
          Z = EA * I,
          QA =
            (2 * Z - 3 * EA + 1) * -C +
            (Z - 2 * EA + I) * j +
            (3 * EA - 2 * Z) * C +
            (Z - EA) * j,
          FA = a * Math.pow(Math.sin(Math.PI * Math.pow(I, 0.85)), 1.25);
        return {
          z: QA,
          y: FA,
          curl: Math.pow(Math.sin(Math.PI * Math.pow(I, 0.7)), 2),
          swing: Math.sin(Math.PI * I),
        };
      }
      function Eq(q) {
        const V = QV();
        for (const c in iq) {
          const a = OA(q - iq[c], jA.stride, jA.duty, c[3] === "F" ? 10.5 : 9),
            C = c[4] === "L" ? 1 : -1,
            I = V[c];
          ((I.z += a.z),
            (I.y = a.y),
            (I.curl = 0.8 * a.curl),
            (I.x = C * (8.6 - 1.4 * a.swing)));
        }
        return (
          (V.pelvis.y = 27.4 + 1.3 * aA(2 * q - 0.62)),
          (V.chest.y = 29 + 1.3 * aA(2 * q - 0.62 - 0.5)),
          (V.pelvis.x = 1.6 * aA(q - 0.31)),
          (V.chest.x = 1.4 * aA(q - 0.56)),
          (V.pelvis.roll = 6 * B * aA(q - 0.31)),
          (V.chest.roll = 5 * B * aA(q - 0.56)),
          (V.head.y = 52 + 1.2 * aA(2 * q - 1.28)),
          (V.head.z = 24.5 + 0.8 * aA(2 * q - 0.3)),
          (V.head.x = 1 * aA(q - 0.62)),
          (V.head.pitch = 3 * B + 2.2 * B * aA(2 * q - 0.2)),
          (V.head.roll = -2 * B * aA(q - 0.6)),
          (V.earL.pitch = V.earR.pitch = 5 * B + 3 * B * aA(2 * q - 0.45)),
          Object.assign(V.tail, {
            lift: 48 * B + 4 * B * aA(2 * q - 0.8),
            curlUp: 62 * B + 9 * B * aA(2 * q - 1.05),
            side: 12 * B * aA(q - 0.45),
            curlSide: 30 * B * aA(q - 0.68),
          }),
          V
        );
      }
      const XA = { stride: 100, duty: 0.27 },
        tq = { legBL: 0, legBR: 0.07, legFR: 0.43, legFL: 0.51 };
      function DA(q) {
        const V = QV(),
          c = aA(q - 0.36),
          a = 0.5 + 0.5 * aA(2 * q - 0.74);
        for (const C in tq) {
          const I = C[3] === "F",
            L = C[4] === "L" ? 1 : -1,
            j = OA(q - tq[C], XA.stride, XA.duty, I ? 13 : 12),
            EA = V[C];
          ((EA.z = (I ? 22 : -16) + j.z),
            (EA.y = j.y),
            (EA.curl = 0.9 * j.curl),
            (EA.x = L * (I ? 7.5 : 9)));
        }
        return (
          (V.pelvis.y = 26 + 4 * a + 4.5 * aA(q - 0.86)),
          (V.chest.y = 27 + 4 * a + 4 * aA(q - 0.3)),
          (V.pelvis.z = -16 - 4.5 * c),
          (V.chest.z = 14 + 5 * c),
          (V.head.y = 47 + 4 * a + 2.6 * aA(q - 0.36)),
          (V.head.z = 27 + 5 * c),
          (V.head.pitch = 7 * B - 6 * B * aA(q - 0.42)),
          (V.earL.pitch = V.earR.pitch = 18 * B + 7 * B * aA(q - 0.62)),
          (V.earL.splay = V.earR.splay = 6 * B),
          Object.assign(V.tail, {
            lift: 20 * B + 13 * B * aA(q - 0.16),
            curlUp: 12 * B + 28 * B * aA(q - 0.42),
            side: 5 * B * z(q),
            curlSide: 10 * B * z(q - 0.15),
            wave: 0.1,
            phase: -$ * q,
          }),
          (V.shadow.scale = 1 - 0.1 * a),
          (V.shadow.alpha = 1 - 0.15 * a),
          V
        );
      }
      const Bq = nV({
        pelvis: { y: 14, z: -6 },
        chest: { y: 33, z: 3.5 },
        head: { y: 62.5, z: 12, yaw: 0.47, roll: 0.15, pitch: -0.04 },
        legFL: { x: 7.5, z: 18 },
        legFR: { x: -7.5, z: 18 },
        legBL: { x: 16, z: 8 },
        legBR: { x: -16, z: 8 },
        tail: { lift: 0, side: 2.35, curlUp: 0, curlSide: -2.1 },
      });
      function dA(q) {
        const V = NA(Bq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.9 * c),
          (V.head.y += 1.3 * (0.5 - 0.5 * aA(2 * q - 0.08))),
          (V.head.x += 0.5 * z(q)),
          (V.head.roll += 3 * B * z(q)),
          (V.tail.curlSide += 16 * B * z(q - 0.1)),
          (V.tail.side += 4 * B * z(q)),
          (V.tail.curlUp += 14 * B * vA(q, 0.55, 0.13)),
          (V.eyes.open = 1 - vA(q, 0.4, 0.035)));
        const a = vA(q, 0.7, 0.025);
        return ((V.earR.splay += 22 * B * a), (V.earR.pitch += 12 * B * a), V);
      }
      function yq(q) {
        const V = NA(Bq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.8 * c),
          (V.head.y += 1.3 * (0.5 - 0.5 * aA(2 * q - 0.08))));
        const a = uA(q, 0.12, 0.46, 0.09),
          C = uA(q, 0.58, 0.92, 0.09);
        return (
          (V.head.roll += 9 * B * a - 8 * B * C),
          (V.head.x += 1.6 * a - 1.4 * C),
          (V.earL.splay += 5 * B * a),
          (V.earR.splay += 5 * B * C),
          (V.eyes.lookX = 0),
          (V.eyes.open = 1 - vA(q, 0.53, 0.03)),
          (V.tail.curlSide += 16 * B * z(q - 0.1)),
          (V.tail.side += 4 * B * z(q)),
          (V.spinner.alpha = 1),
          (V.spinner.phase = eA(0.75 + 4 * q)),
          V
        );
      }
      const pA = nV({
        pelvis: { x: 6, y: 12, z: -15 },
        chest: { x: -2, y: 12, z: 5 },
        head: { x: 4, y: 14, z: 22, yaw: 52 * B, pitch: 10 * B, roll: 14 * B },
        earL: { pitch: 8 * B, splay: 6 * B },
        earR: { pitch: 8 * B, splay: 4 * B },
        legFL: { x: 13, z: 9, curl: 1 },
        legFR: { x: -4, z: 16, curl: 1 },
        legBL: { x: 17, z: 1, curl: 0.6 },
        legBR: { x: -9, z: -10, curl: 0.6 },
        tail: { lift: -10 * B, side: 84 * B, curlUp: 0, curlSide: 140 * B },
        eyes: { open: 0 },
        shadow: { scale: 1.05 },
      });
      function Wq(q) {
        const V = NA(pA),
          c = 0.5 - 0.5 * aA(q);
        ((V.root.squash = 1 + 0.035 * c),
          (V.chest.y += 1.3 * c),
          (V.pelvis.y += 1 * c),
          (V.head.y += 0.7 * (0.5 - 0.5 * aA(q - 0.08))),
          (V.tail.curlSide += 5 * B * c));
        const a = vA(q, 0.72, 0.03) + 0.6 * vA(q, 0.79, 0.03);
        return (
          (V.earL.splay += 14 * B * a),
          (V.fx.zzz = 1),
          (V.fx.phase = q),
          V
        );
      }
      const EV = Wq(0),
        Fq = (() => {
          const q = HA(Bq, { eyes: { open: 1 }, head: { pitch: 3 * B } }),
            V = HA(Bq, {
              pelvis: { y: 11, z: -12 },
              chest: { y: 12, z: 6 },
              head: { y: 32, z: 16, pitch: 6 * B, yaw: 8 * B },
              legFL: { x: 8, z: 24 },
              legFR: { x: -8, z: 24 },
              legBL: { x: 13, z: -5 },
              legBR: { x: -12, z: -6 },
              tail: { side: 112 * B, curlSide: 0 },
              eyes: { open: 0.78 },
            }),
            c = HA(pA, {
              pelvis: { y: 13 },
              head: {
                y: 22,
                x: 5,
                z: 21,
                yaw: 36 * B,
                roll: 5 * B,
                pitch: 2 * B,
              },
              chest: { y: 13 },
              legFL: { z: 19, curl: 0.6 },
              legFR: { z: 19, curl: 0.6 },
              tail: { curlSide: 100 * B },
              eyes: { open: 0.08 },
            }),
            a = HA(EV, {
              root: { squash: 0.95 },
              head: { y: 13.2 },
              fx: { zzz: 0 },
            });
          return Iq(
            [
              [0, Jq],
              [0.26, q],
              [0.36, HA(q, { head: { y: 61 } })],
              [0.58, V],
              [0.78, c],
              [0.9, a],
              [1, EV],
            ],
            { tail: 0.05, earL: 0.03, earR: 0.03, head: 0.02 },
          );
        })();
      function Oq(q) {
        const V = Fq(q);
        return (
          (V.eyes.open *= 1 - vA(q, 0.33, 0.045)),
          (V.legBL.y += 3.5 * vA(q, 0.12, 0.07)),
          (V.legBR.y += 3.5 * vA(q, 0.19, 0.07)),
          (V.legFL.y += 3 * vA(q, 0.43, 0.05)),
          (V.legFR.y += 3 * vA(q, 0.5, 0.05)),
          (V.fx.zzz = gA(0.92, 1, q)),
          (V.fx.phase = 0),
          V
        );
      }
      const hV = (() => {
        const q = HA(pA, {
            head: { y: 24, x: 8, yaw: 26 * B, roll: 4 * B, pitch: 0 },
            eyes: { open: 0.55 },
            fx: { zzz: 0 },
          }),
          V = HA(Jq, {
            pelvis: { y: 21, z: -14 },
            chest: { y: 19, z: 7 },
            head: { y: 40, z: 18, pitch: 4 * B },
            legFL: { z: 20 },
            legFR: { z: 20 },
            tail: { lift: 30 * B, side: 20 * B, curlSide: 30 * B },
            eyes: { open: 0.6 },
          }),
          c = HA(Jq, {
            pelvis: { y: 32, z: -18 },
            chest: { y: 13, z: 7 },
            head: { y: 27, z: 21, pitch: -8 * B },
            legFL: { x: 11, z: 38 },
            legFR: { x: -11, z: 38 },
            legBL: { x: 11, z: -18 },
            legBR: { x: -11, z: -18 },
            earL: { pitch: 13 * B, splay: 10 * B },
            earR: { pitch: 13 * B, splay: 10 * B },
            tail: { lift: 88 * B, curlUp: 55 * B },
            eyes: { open: 0 },
          }),
          a = HA(c, {
            pelvis: { y: 33.5, z: -19 },
            chest: { y: 11.5 },
            head: { y: 25, pitch: -14 * B },
            legFL: { z: 40 },
            legFR: { z: 40 },
            tail: { lift: 96 * B, curlUp: 40 * B },
          }),
          C = HA(Jq, {
            pelvis: { y: 27 },
            chest: { y: 31, z: 15 },
            head: { y: 55, z: 24, pitch: -3 * B },
            eyes: { open: 0.35 },
          });
        return Iq(
          [
            [0, EV],
            [0.13, q],
            [0.2, HA(q, { head: { y: 24.6 } })],
            [0.34, V],
            [0.46, c],
            [0.6, a],
            [0.74, C],
            [0.9, HA(Jq, {})],
            [1, Jq],
          ],
          { tail: 0.035, earL: 0.025, earR: 0.025 },
        );
      })();
      function VV(q) {
        const V = hV(q);
        ((V.fx.zzz = 1 - gA(0, 0.09, q)),
          (V.fx.phase = 0),
          (V.legFL.y +=
            4 * vA(q, 0.27, 0.05) +
            3 * vA(q, 0.4, 0.05) +
            5 * vA(q, 0.66, 0.05)),
          (V.legFR.y +=
            4 * vA(q, 0.31, 0.05) +
            3 * vA(q, 0.43, 0.05) +
            5 * vA(q, 0.7, 0.05)));
        const c = uA(q, 0.44, 0.62, 0.05) * Math.sin(q * 230);
        return (
          (V.tail.curlSide += 8 * B * c),
          lV(V, q, 0.76, 0.93, 3.5),
          (V.eyes.open *= 1 - vA(q, 0.17, 0.03)),
          V
        );
      }
      function lV(q, V, c, a, C) {
        if (V <= c || V >= a) return;
        const I = (V - c) / (a - c),
          L = Math.pow(Math.sin(Math.PI * I), 1.2),
          j = z(C * I),
          EA = z(C * I - 0.16);
        ((q.head.roll += 15 * B * L * j),
          (q.head.yaw += 13 * B * L * j),
          (q.earL.splay += 20 * B * L * (0.6 - EA)),
          (q.earR.splay += 20 * B * L * (0.6 + EA)),
          (q.chest.roll += 4 * B * L * z(C * I - 0.1)),
          (q.tail.curlSide -= 14 * B * L * z(C * I - 0.3)),
          (q.eyes.open *= 1 - 0.95 * gA(0, 0.2, I) * (1 - gA(0.8, 1, I))));
      }
      const dq = 0.4,
        aq = { x: 5, z: 40 };
      function YV(q) {
        const V = NA(q);
        for (const a of ["ear", "leg"])
          for (const C in q)
            if (C.startsWith(a) && C.endsWith("L")) {
              const I = C.slice(0, -1) + "R";
              ((V[C] = Object.assign({}, q[I])),
                (V[I] = Object.assign({}, q[C])));
            }
        for (const a in V)
          for (const C of ["x", "yaw", "roll", "side", "curlSide", "lookX"])
            C in V[a] && (V[a][C] = -V[a][C] || 0);
        const c = V.fx.impactL;
        return ((V.fx.impactL = V.fx.impactR), (V.fx.impactR = c), V);
      }
      const fA = (q, V) => {
          const c = V
            ? HA(q, {
                root: { yaw: 24 * B },
                pelvis: { x: 0, y: 21, z: -13 },
                chest: { x: -4, y: 36, z: 7, roll: 10 * B },
                head: {
                  x: -9,
                  y: 57,
                  z: 14,
                  yaw: 2 * B,
                  pitch: 2 * B,
                  roll: -16 * B,
                },
                legFL: { x: 38, y: 55, z: 10, curl: 0.1 },
              })
            : HA(q, {
                root: { yaw: 0 },
                pelvis: { x: 0, y: 21, z: -15 },
                chest: { x: -4, y: 36, z: 2, roll: 10 * B },
                head: {
                  x: -9,
                  y: 57,
                  z: 6,
                  yaw: 4 * B,
                  pitch: 2 * B,
                  roll: -14 * B,
                },
                legFL: { x: 27, y: 47, z: 26, curl: 0.15 },
              });
          Rq.merge(c, {
            legFR: { z: 16 },
            earL: { pitch: 10 * B },
            earR: { pitch: 10 * B },
            tail: { side: -10 * B, curlSide: -24 * B },
          });
          const a = HA(q, {
              pelvis: { x: 0, y: 26.5, z: -12 },
              chest: { x: 2, y: 20.5, z: 18, roll: 7 * B },
              head: {
                x: 0,
                y: 39,
                z: 25,
                yaw: 6 * B,
                pitch: 14 * B,
                roll: 5 * B,
              },
              legFL: { x: aq.x, y: 0, z: aq.z, curl: 0 },
              legFR: { z: 16 },
              earL: { pitch: 24 * B, splay: 6 * B },
              earR: { pitch: 24 * B, splay: 6 * B },
              tail: { lift: 60 * B, side: 4 * B, curlSide: 4 * B },
            }),
            C = HA(a, {
              chest: { y: 19.8 },
              head: { y: 38 },
              legFL: { z: aq.z + 0.6 },
            }),
            I = HA(q, {
              chest: { y: 28, z: 14.5 },
              head: { y: 50, z: 23.5, pitch: 4 * B },
              legFL: { x: 9, y: 7, z: 25, curl: 0.5 },
            });
          return Iq(
            [
              [0, q],
              [0.24, c],
              [dq, a, "hit"],
              [0.55, C],
              [0.76, I],
              [1, q],
            ],
            { tail: 0.07, earL: 0.03, earR: 0.03 },
          );
        },
        ZA = (q) => {
          const V = fA(q, !0),
            c = fA(q, !1);
          return (a, C) => Rq.lerp(c(a), V(a), C);
        },
        eq = ZA(Jq),
        CA = ZA(YV(Jq)),
        LA = -45 * B;
      function IA(q, V, c) {
        let a = (c > 0 ? eq : CA)(q, V);
        const C = Math.cos(a.root.yaw),
          I = Math.sin(a.root.yaw);
        for (const L of ["legFR", "legBL", "legBR"]) {
          const j = a[L],
            EA = j.x,
            Z = j.z;
          ((j.x = EA * C - Z * I), (j.z = Z * C + EA * I));
        }
        return (
          (a.fx.impactL = q < dq ? 0 : Math.pow(rq(1 - (q - dq) / 0.36), 1.4)),
          q >= dq && (a.fx.phase = q < 1 ? rq((q - dq) / 0.36) : 0),
          c > 0 ? a : YV(a)
        );
      }
      const UA = (q, V) =>
          Math.max(
            gA(-0.6, 0.6, -V * Math.sin(q)),
            gA(-0.1, 0.6, -Math.cos(q)),
          ),
        mA = (q, V = LA) => IA(q, UA(V, 1), 1),
        lq = (q, V = LA) => IA(q, UA(V, -1), -1),
        xq = (() => {
          const q = (L, j) =>
              HA(
                Jq,
                Object.assign(L, {
                  legFL: j,
                  legFR: Object.assign({}, j, { x: -j.x }),
                }),
              ),
            V = q(
              {
                pelvis: { y: 22, z: -15 },
                chest: { y: 25, z: 9 },
                head: { x: 0, y: 46, z: 19, pitch: 6 * B },
                earL: { pitch: 8 * B },
                earR: { pitch: 8 * B },
              },
              { x: 11, y: 4, z: 19, curl: 0.5 },
            ),
            c = q(
              {
                pelvis: { x: 0, y: 21, z: -13 },
                chest: { x: 0, y: 43, z: 0 },
                head: { x: 0, y: 65, z: 6, yaw: 0, pitch: -4 * B, roll: 0 },
                earL: { pitch: 10 * B, splay: 8 * B },
                earR: { pitch: 10 * B, splay: 8 * B },
                tail: { lift: 25 * B, curlUp: 50 * B, side: 0, curlSide: 0 },
                eyes: { open: 1.12 },
              },
              { x: 39, y: 58, z: 9, curl: 0.1 },
            ),
            a = q(
              {
                pelvis: { x: 0, y: 28, z: -11 },
                chest: { x: 0, y: 19.5, z: 18 },
                head: { x: 0, y: 37, z: 26, yaw: 0, pitch: 16 * B, roll: 0 },
                earL: { pitch: 28 * B, splay: 10 * B },
                earR: { pitch: 28 * B, splay: 10 * B },
                tail: { lift: 72 * B, side: 0, curlSide: 0 },
              },
              { x: 7.5, y: 0, z: aq.z, curl: 0 },
            ),
            C = HA(a, { chest: { y: 18.6 }, head: { y: 35.5 } }),
            I = q(
              {
                chest: { y: 28, z: 14.5 },
                head: { x: 0, y: 50, z: 23.5, pitch: 4 * B },
              },
              { x: 9.5, y: 6, z: 25, curl: 0.5 },
            );
          return Iq(
            [
              [0, Jq],
              [0.07, V],
              [0.27, c],
              [dq, a, "hit"],
              [0.56, C],
              [0.78, I],
              [1, Jq],
            ],
            { tail: 0.07, earL: 0.03, earR: 0.03 },
          );
        })();
      function Mq(q, V = LA) {
        const c = xq(q),
          a = -38 * B * Math.sin(V) * gA(0.04, 0.24, q) * (1 - gA(0.28, dq, q));
        c.root.yaw += a;
        for (const C of ["legBL", "legBR"]) {
          const I = c[C],
            L = I.x,
            j = I.z;
          ((I.x = L * Math.cos(a) - j * Math.sin(a)),
            (I.z = j * Math.cos(a) + L * Math.sin(a)));
        }
        return (
          (c.fx.impactL = c.fx.impactR =
            q < dq ? 0 : Math.pow(rq(1 - (q - dq) / 0.36), 1.4)),
          q >= dq && (c.fx.phase = q < 1 ? rq((q - dq) / 0.36) : 0),
          c
        );
      }
      function vq(q, V, c, a, C, I, L) {
        for (const j in L) {
          const EA = eA(V / c - L[j]),
            Z = q[j];
          let QA,
            FA = 0,
            Qq = 0;
          if (EA < a) QA = c * (a / 2 - EA);
          else {
            const P = (EA - a) / (1 - a);
            ((QA = c * a * (gA(0, 1, P) - 0.5)),
              (FA = Math.sin(Math.PI * P)),
              (Qq = FA * FA));
          }
          QA *= I;
          const lA = Z.x,
            _A = Z.z;
          ((Z.x = lA * Math.cos(QA) + _A * Math.sin(QA)),
            (Z.z = _A * Math.cos(QA) - lA * Math.sin(QA)),
            (Z.y += C * I * FA),
            (Z.curl = Math.max(Z.curl, 0.9 * I * Qq)));
        }
      }
      const pq = { legFL: 0, legBR: 0.04, legFR: 0.5, legBL: 0.54 },
        oq = (() => {
          const q = HA(Jq, {
              chest: { y: 27 },
              head: { y: 49, pitch: 6 * B },
              pelvis: { y: 26 },
              tail: { lift: 60 * B },
            }),
            V = HA(Jq, {
              chest: { y: 32, z: 14 },
              pelvis: { y: 29.5 },
              head: { y: 57, z: 22, pitch: -7 * B },
              tail: { lift: 90 * B, curlUp: 6 * B },
            });
          return Iq(
            [
              [0, Jq],
              [0.07, q],
              [0.17, V],
              [0.84, V],
              [0.93, HA(Jq, { chest: { y: 28.5 }, head: { y: 51 } })],
              [1, Jq],
            ],
            { tail: 0.03, earL: 0.02, earR: 0.02 },
          );
        })();
      function Hq(q) {
        const V = oq(q),
          c = uA(q, 0.07, 0.95, 0.1),
          a = rq((q - 0.09) / 0.8),
          C = 0.16,
          I =
            ($ *
              (a < C
                ? (a * a) / (2 * C)
                : a > 1 - C
                  ? 1 - C - ((1 - a) * (1 - a)) / (2 * C)
                  : a - C / 2)) /
            (1 - C);
        V.root.yaw = q >= 0.89 ? $ : I;
        const L = 6,
          j = (V.root.yaw / $) * L;
        vq(V, V.root.yaw, $ / L, 0.56, 12, uA(q, 0.08, 0.92, 0.07), pq);
        const EA = 0.5 - 0.5 * aA(2 * j - 0.05);
        return (
          (V.chest.y += 1.9 * c * EA),
          (V.pelvis.y += 1.6 * c * (0.5 - 0.5 * aA(2 * j - 0.12))),
          (V.head.y += 2 * c * (0.5 - 0.5 * aA(2 * j - 0.16))),
          (V.head.roll += 7 * B * c * z(j - 0.1)),
          (V.head.yaw += 14 * B * c),
          (V.chest.roll += 4 * B * c * z(j)),
          (V.pelvis.roll -= 4 * B * c * z(j)),
          (V.tail.wave += 0.1 * c),
          (V.tail.phase = -$ * 9 * q),
          (V.tail.curlSide +=
            9 * B * c * Math.sin($ * 17 * q) -
            10 * B * c * uA(q, 0.1, 0.9, 0.15)),
          (V.eyes.happy = gA(0.09, 0.14, q) * (1 - gA(0.9, 0.95, q))),
          (V.fx.purr = c),
          (V.fx.hearts = uA(q, 0.16, 0.97, 0.1)),
          (V.fx.phase = q < 1 ? eA(q * 2) : 0),
          V
        );
      }
      const jq = { a: 0.05, b: 0.4, turns: 3 },
        GA = (() => {
          const V = (a) => Math.min(1, a / 0.14) * Math.pow(1 - a, 0.75),
            c = [0];
          for (let a = 0; a < 200; a++) c.push(c[a] + V((a + 0.5) / 200));
          return (a) => {
            const C = rq((a - jq.a) / (jq.b - jq.a)) * 200,
              I = Math.min(199, Math.floor(C));
            return (jq.turns * $ * Vq(c[I], c[I + 1], C - I)) / c[200];
          };
        })(),
        rV = (() => {
          const q = {
              legFL: { x: 14, z: 19 },
              legFR: { x: -14, z: 19 },
              legBL: { x: 14, z: -19 },
              legBR: { x: -14, z: -19 },
            },
            V = HA(Jq, {
              root: { yaw: -26 * B },
              chest: { y: 22 },
              pelvis: { y: 21 },
              head: { y: 42, yaw: -14 * B },
              tail: { side: 20 * B, curlSide: 40 * B },
              earL: { pitch: 8 * B },
              earR: { pitch: 8 * B },
            }),
            c = HA(HA(Jq, q), {
              chest: { y: 26 },
              pelvis: { y: 24 },
              head: { y: 48, pitch: -2 * B },
              earL: { pitch: 8 * B, splay: 14 * B },
              earR: { pitch: 8 * B, splay: 14 * B },
              tail: {
                lift: 30 * B,
                curlUp: 10 * B,
                side: -25 * B,
                curlSide: -95 * B,
              },
              eyes: { dizzy: 0.7 },
            }),
            a = HA(HA(Jq, q), {
              root: { roll: -10 * B },
              chest: { x: 6, y: 24 },
              pelvis: { x: 3, y: 22 },
              head: { x: 12, y: 44, roll: -18 * B, pitch: 4 * B },
              tail: { lift: 45 * B, side: 25 * B, curlSide: 60 * B },
              eyes: { dizzy: 1 },
              legFR: { y: 9, x: -14, z: 21, curl: 0.3 },
              legBR: { y: 4 },
            }),
            C = HA(HA(Jq, q), {
              root: { roll: 13 * B, yaw: -10 * B },
              chest: { x: -6, y: 25 },
              pelvis: { x: -4, y: 22 },
              head: { x: -14, y: 45, roll: 20 * B, pitch: -6 * B },
              tail: { lift: 60 * B, side: -20 * B, curlSide: -50 * B },
              eyes: { dizzy: 1 },
              legFL: { y: 17, x: 18, z: 22, curl: 0.2 },
              legBL: { y: 9, x: 17 },
            }),
            I = HA(Jq, {
              root: { roll: 90 * B, yaw: -30 * B, x: 24, z: 6, y: 7 },
              chest: { y: 25, z: 11 },
              pelvis: { y: 25 },
              head: { x: -2, y: 38, z: 27, yaw: 8 * B, pitch: 40 * B },
              legFL: { x: 12, y: -6, z: 18 },
              legFR: { x: -6, y: -8, z: 23 },
              legBL: { x: 12, y: -6, z: -18 },
              legBR: { x: -6, y: -8, z: -23 },
              tail: {
                lift: 25 * B,
                side: -10 * B,
                curlUp: 25 * B,
                curlSide: 0,
              },
              eyes: { dizzy: 1 },
            }),
            L = HA(I, {
              root: { roll: 150 * B, yaw: -35 * B, x: 12, z: 9, y: 9 },
              head: { y: 34, yaw: -25 * B, pitch: 62 * B },
              legFL: { x: 24, y: -13, z: 13 },
              legFR: { x: -24, y: -9, z: 12 },
              legBL: { x: 26, y: -8, z: -22 },
              legBR: { x: -18, y: -13, z: -22 },
              tail: { side: 0, curlUp: -20 * B, curlSide: -55 * B },
            }),
            j = HA(L, {
              root: { roll: 162 * B, y: 13 },
              head: { pitch: 50 * B },
              legFL: { x: 28, y: -14, z: 18 },
              legBL: { x: 30, y: -8, z: -28 },
              legFR: { x: -23, y: -10 },
              legBR: { x: -21, y: -14 },
              tail: { curlUp: 20 * B },
            }),
            EA = HA(Jq, {
              root: { roll: 34 * B, yaw: -14 * B, x: 8, y: 3 },
              chest: { y: 18 },
              pelvis: { y: 17 },
              head: { x: 5, y: 37, z: 21, pitch: 14 * B, roll: -16 * B },
              eyes: { dizzy: 0.5 },
              legFL: { x: 15, z: 20 },
              legFR: { x: -6, z: 17 },
              legBL: { x: 14 },
              legBR: { x: -7 },
            }),
            Z = HA(HA(Jq, q), {
              chest: { y: 25 },
              pelvis: { y: 23.5 },
              head: { y: 46, pitch: 5 * B },
            });
          return Iq(
            [
              [0, Jq],
              [0.05, V],
              [0.13, c],
              [0.34, c],
              [0.43, a],
              [0.51, C],
              [0.57, I, "hit"],
              [0.61, j],
              [0.65, L],
              [0.82, L],
              [0.885, EA],
              [0.925, Z],
              [1, Jq],
            ],
            { tail: 0.02, earL: 0.012, earR: 0.012 },
          );
        })();
      function aV(q) {
        const V = q.root.x,
          c = q.root.z,
          a = Math.cos(q.root.roll),
          C = Math.sin(q.root.roll);
        q.root.x = q.root.z = 0;
        for (const I of [
          "pelvis",
          "chest",
          "head",
          "legFL",
          "legFR",
          "legBL",
          "legBR",
        ])
          ((q[I].x += V * a), (q[I].y -= V * C), (q[I].z += c));
        return q;
      }
      function mV(q) {
        const V = aV(rV(q)),
          c = rq((q - jq.a) / (jq.b - jq.a)),
          a = GA(q),
          C = uA(q, 0.07, 0.43, 0.05);
        ((V.root.yaw += a),
          vq(V, a, $ * 0.42, 0.5, 12, C, pq),
          (V.root.x += 3.5 * C * z(a / $)),
          (V.root.z += 3.5 * C * aA(a / $)),
          (V.root.roll += 6 * B * C * z(c * 3)),
          (V.head.roll += 9 * B * C * z(c * 3 - 0.12)));
        const I = uA(q, 0.64, 0.85, 0.05),
          L = (q - 0.64) / 0.115;
        return (
          (V.legFL.z += 3.5 * I * z(L)),
          (V.legBL.z += 3 * I * z(L - 0.3)),
          (V.legFR.z += 2 * I * z(L - 0.5)),
          (V.legBR.y += 2 * I * z(L - 0.2)),
          (V.head.roll += 7 * B * I * z(L * 0.5)),
          (V.tail.curlUp += 40 * B * vA(q, 0.745, 0.05)),
          (V.eyes.dizzy = gA(0.12, 0.2, q) * (1 - gA(0.885, 0.9, q))),
          lV(V, q, 0.885, 0.985, 3),
          (V.eyes.phase = q < 0.92 ? 3 * q * $ : 0),
          (V.fx.stars = gA(0.52, 0.6, q) * (1 - gA(0.85, 0.9, q))),
          (V.fx.phase = q < 0.95 ? eA(q * 3) : 0),
          V
        );
      }
      function $A(q, V) {
        const c = rq(V / 34),
          a = 0.5 - 0.5 * aA(2 * q),
          C = 0.5 - 0.5 * aA(q),
          I = HA(Jq, {
            pelvis: { x: 0, y: 32 - 2 * c, z: -20 - 1.5 * C },
            chest: { x: 0, y: 15.5 + 8 * c + 0.6 * a, z: 11 - C },
            head: {
              x: 0,
              y: 32 + 27 * c + 0.8 * a,
              z: 21 - 9 * c - C,
              yaw: 0,
              roll: 3 * B * z(q),
              pitch: (4 - 2 * c) * B,
            },
            earL: { pitch: 14 * B, splay: 8 * B },
            earR: { pitch: 14 * B, splay: 8 * B },
            tail: {
              lift: 74 * B,
              curlUp: 34 * B,
              side: 12 * B * z(q),
              curlSide: 34 * B * z(q - 0.14),
            },
          });
        for (const L of [1, -1]) {
          const j = I[L > 0 ? "legFL" : "legFR"],
            EA = I[L > 0 ? "legBL" : "legBR"];
          ((j.x = L * (6.5 - c)),
            (j.y = V),
            (j.z = aq.z),
            (j.curl = 0),
            (EA.z = -22));
        }
        return ((I.eyes.open = 1 - vA(q, 0.5, 0.05)), I);
      }
      const MV = (q) => $A(q, 0),
        w = {
          pelvis: { y: -1.5 },
          chest: { y: 3, z: 1.5 },
          head: { y: 6, z: 3, pitch: -19 * B },
          earL: { pitch: 20 * B, splay: 16 * B },
          earR: { pitch: 20 * B, splay: 16 * B },
          tail: { lift: 16 * B, curlUp: -22 * B },
        },
        H = { up: 0.17, down: 0.72, end: 0.95 },
        rA = (q) =>
          gA(0.03, H.up, q) * (1 - gA(H.down, H.end, q)) -
          0.16 * vA(q, 0.03, 0.05);
      function f(q, V, c, a) {
        const C = V * (0.6 + 0.4 * c),
          I = rq(V),
          L = Math.max(0, V) * c;
        for (const j in w) for (const EA in w[j]) q[j][EA] += w[j][EA] * C;
        return (
          (q.mouth.open = Math.max(
            q.mouth.open,
            I * (0.62 + 0.38 * c) * (1 + 0.07 * Math.sin(a * 41)),
          )),
          (q.head.x += 0.5 * L * Math.sin(a * 67)),
          (q.head.roll += 1.6 * B * L * Math.sin(a * 53)),
          (q.eyes.happy = Math.max(q.eyes.happy, gA(0.3, 0.7, V))),
          (q.fx.meow = Math.max(q.fx.meow, I)),
          (q.fx.loud = c),
          (q.fx.boil = Math.floor(a * 7) % 3),
          q
        );
      }
      function wA(q) {
        return f(NA(Jq), rA(q), 1, q * 1.1);
      }
      const l = nV({
        root: { pivotY: 22 },
        pelvis: { y: 18, z: -10 },
        chest: { y: 26, z: 0 },
        head: { y: 21, z: 14, pitch: 32 * B },
        legFL: { x: 7, y: 3, z: 6, curl: 1 },
        legFR: { x: -7, y: 3, z: 6, curl: 1 },
        legBL: { x: 9, y: 2, z: -2, curl: 1 },
        legBR: { x: -9, y: 2, z: -2, curl: 1 },
        tail: { lift: -115 * B, curlUp: -120 * B, ground: 0 },
      });
      function Y(q) {
        const V = NA(l),
          c = $ * q;
        V.root.pitch = c;
        const a = Math.pow(0.5 + 0.5 * Math.cos(c - 130 * B), 1.5);
        return (
          (V.earL.pitch = V.earR.pitch = (10 + 85 * a) * B),
          (V.root.y = 2 * a),
          (V.shadow.scale = 1 - 0.06 * a),
          V
        );
      }
      const s = {
          idle: { label: "Idle", duration: 4, loop: !0, frames: 32, pose: wV },
          walk: {
            label: "Walk",
            duration: 0.72,
            loop: !0,
            frames: 16,
            pose: Eq,
            strideLength: jA.stride,
          },
          run: {
            label: "Run",
            duration: 0.44,
            loop: !0,
            frames: 12,
            pose: DA,
            strideLength: XA.stride,
          },
          sit: { label: "Sit", duration: 4, loop: !0, frames: 32, pose: dA },
          loading: {
            label: "Loading",
            duration: 3.2,
            loop: !0,
            frames: 32,
            pose: yq,
          },
          lieDown: {
            label: "Lie down",
            duration: 2.1,
            loop: !1,
            frames: 32,
            pose: Oq,
            next: "sleep",
          },
          sleep: {
            label: "Sleep",
            duration: 3.6,
            loop: !0,
            frames: 32,
            pose: Wq,
          },
          wake: {
            label: "Wake up",
            duration: 2.8,
            loop: !1,
            frames: 42,
            pose: VV,
            next: "idle",
          },
          pawLeft: {
            label: "Left paw",
            duration: 0.42,
            loop: !1,
            frames: 16,
            pose: mA,
            next: "idle",
            hit: dq,
            reach: { x: aq.x, z: aq.z },
          },
          pawRight: {
            label: "Right paw",
            duration: 0.42,
            loop: !1,
            frames: 16,
            pose: lq,
            next: "idle",
            hit: dq,
            reach: { x: -aq.x, z: aq.z },
          },
          pawBoth: {
            label: "Both paws",
            duration: 0.52,
            loop: !1,
            frames: 20,
            pose: Mq,
            next: "idle",
            hit: dq,
            reach: { x: 0, z: aq.z },
          },
          spinFall: {
            label: "Spin and fall",
            duration: 3.6,
            loop: !1,
            frames: 48,
            pose: mV,
            next: "idle",
          },
          purr360: {
            label: "Purr and turn",
            duration: 2.6,
            loop: !1,
            frames: 40,
            pose: Hq,
            next: "idle",
          },
          stretch: {
            label: "Stretch",
            duration: 2.8,
            loop: !0,
            frames: 24,
            pose: MV,
          },
          meow: {
            label: "Meow",
            duration: 1.1,
            loop: !1,
            frames: 28,
            pose: wA,
            next: "idle",
          },
          roll: {
            label: "Roll",
            duration: 0.64,
            loop: !0,
            frames: 24,
            pose: Y,
          },
          typing: {
            label: "Typing wand play",
            duration: 0.8,
            loop: !0,
            frames: 24,
            pose: function typingPose(q) {
              const V = NA(Bq),
                ang = q * $,
                sw = Math.sin(ang),
                cw = Math.cos(ang),
                b2 = 0.5 - 0.5 * Math.cos(2 * ang),
                sp = n;

              // Asymmetric reaching wave profile for each front arm:
              // u > 0 during the active reach-and-wave half-cycle, peaking high & way out in front,
              // with a lively mid-air paw-wave flutter at the apex as it tries to hook the dangling lure!
              const reachL = Math.max(0, sw),
                reachR = Math.max(0, -sw),
                liftL = Math.pow(reachL, 0.62),
                liftR = Math.pow(reachR, 0.62),
                // Swipe inward from wide (+x) toward the lure as the arm reaches peak extension
                swipeL = reachL > 0 ? Math.sin(Math.min(1, q * 2) * Math.PI * 2) : 0,
                swipeR = reachR > 0 ? Math.sin(Math.min(1, (q - 0.5) * 2) * Math.PI * 2) : 0,
                // Rapid double-wave bap at the top of the reach
                flutterL = liftL * Math.sin(ang * 3),
                flutterR = liftR * Math.sin(ang * 3);

              const maxY =
                  sp === "dachshund"
                    ? 34
                    : sp === "hamster"
                      ? 35
                      : sp === "rabbit"
                        ? 42
                        : sp === "dog" || sp === "pug"
                          ? 45
                          : 48,
                restY = sp === "hamster" ? 12 : 4,
                maxZ =
                  sp === "hamster"
                    ? 27
                    : sp === "dachshund"
                      ? 32
                      : sp === "rabbit"
                        ? 33
                        : 41,
                restZ = sp === "hamster" ? 13 : 15;

              // Reared-up hunting/play stance: head leans slightly back & tilts UP so BOTH wide-open eyes
              // stay 100% visible while each front arm stretches WAY FORWARD (+z = 41) into open air!
              V.root.yaw = -6 * B * sw;
              V.pelvis.y = 15.5 + 1.0 * b2;
              V.pelvis.z = -11.5;
              V.chest.y = 35.0 + 2.4 * b2;
              V.chest.z = 6.5 + 2.0 * b2;
              V.chest.x = 1.4 * sw;
              V.chest.roll = -8 * B * sw;

              // Head tilted UPWARD & tracking the darting lure with WIDE-OPEN focused hunting eyes!
              V.head.y = 61.5 + 2.0 * b2;
              V.head.z = 11.0 + 1.2 * b2;
              V.head.x = 1.0 * sw;
              V.head.yaw = 0.06 + 11 * B * cw;
              V.head.roll = -8 * B * cw;
              V.head.pitch = (-18 - 5 * b2) * B;

              // Left arm: reaches WAY FORWARD (+z = 41) across in front of the chest toward the dangling lure!
              V.legFL.x =
                (1 - liftL) * 9.5 +
                liftL * (2.2 - 3.5 * Math.max(0, -swipeL) + 3.0 * flutterL);
              V.legFL.y = restY + (maxY - restY) * liftL + 3.6 * flutterL * liftL;
              V.legFL.z = restZ + (maxZ - restZ) * liftL + 2.2 * Math.max(0, -swipeL);
              V.legFL.curl = 0.45 - 0.42 * liftL + 0.18 * Math.max(0, -swipeL);

              // Right arm: alternates reaching WAY FORWARD (+z = 41) & high into open air on the opposite beat!
              V.legFR.x =
                -((1 - liftR) * 9.5 +
                  liftR * (5.2 - 3.5 * Math.max(0, -swipeR) - 3.0 * flutterR));
              V.legFR.y = restY + (maxY + 2.5 - restY) * liftR - 3.6 * flutterR * liftR;
              V.legFR.z = restZ + (maxZ - restZ) * liftR + 2.2 * Math.max(0, -swipeR);
              V.legFR.curl = 0.45 - 0.42 * liftR + 0.18 * Math.max(0, -swipeR);

              // WIDE-OPEN, dilated/alert eyes locked UP-FORWARD onto the fluttering lure (zero squint!)
              V.eyes.open = 1.1;
              V.eyes.happy = 0;
              V.eyes.lookX = 0.58 * cw;
              V.eyes.lookY = -0.68;

              // Alert forward-perked hunting ears
              V.earL.pitch = (14 + 7 * liftL) * B;
              V.earR.pitch = (14 + 7 * liftR) * B;
              V.earL.splay = (5 + 4 * liftR) * B;
              V.earR.splay = (5 + 4 * liftL) * B;

              // Animated counterbalance tail swish
              V.tail.lift = (22 + 12 * b2) * B;
              V.tail.side = -36 * B * sw;
              V.tail.curlSide = -52 * B * Math.sin(ang - 0.45);
              V.tail.curlUp = 34 * B;

              if (sp === "dog" || sp === "pug" || sp === "dachshund") {
                V.tail.lift = (46 + 10 * b2) * B;
                V.tail.side = 44 * B * z(2 * q);
                V.tail.curlSide = 54 * B * z(2 * q - 0.12);
                V.mouth.open = 0.26 + 0.12 * b2;
              } else if (sp === "hamster") {
                V.tail.wave = 0.78 + 0.16 * b2;
                V.tail.phase = 2 * $ * q;
              } else if (sp === "rabbit") {
                V.earL.pitch = (20 + 13 * sw) * B;
                V.earR.pitch = (20 - 13 * sw) * B;
                V.earL.splay = (-4 + 9 * sw) * B;
                V.earR.splay = (-4 - 9 * sw) * B;
                V.tail.wave = 0.35 + 0.25 * b2;
                V.tail.phase = 2 * $ * q;
              }
              return V;
            },
          },
        },
        o = {};
      let n = "cat";
      for (const q in s) {
        const V = s[q].pose;
        s[q].pose = (c, a) => {
          const C = o[n] && o[n][q];
          return C ? C(c, a, V) : V(c, a);
        };
      }
      ((JA.CatClips = {
        own: o,
        get animal() {
          return n;
        },
        set animal(q) {
          n = q;
        },
        tools: {
          sin: z,
          cos: aA,
          clamp: rq,
          mix: Vq,
          ss: gA,
          frac: eA,
          bump: vA,
          win: uA,
          clone: NA,
          over: HA,
          add: Uq,
          seq: Iq,
          DEG: B,
          TAU: $,
        },
        clips: s,
        addClip(name, def) {
          if (!name || !def || typeof def.pose !== "function") return null;
          const basePose = def.pose;
          const wrapped = Object.assign({}, def, {
            pose: (c, a) => {
              const C = o[n] && o[n][name];
              return C ? C(c, a, basePose) : basePose(c, a);
            },
          });
          s[name] = wrapped;
          if (!this.names.includes(name)) this.names.push(name);
          return wrapped;
        },
        scream: f,
        meowAt: rA,
        MEOW: H,
        stretchAt: $A,
        names: Object.keys(s),
        strideLength: { walk: jA.stride, run: XA.stride },
      }),
        typeof module < "u" && (module.exports = JA.CatClips));
    })(typeof globalThis < "u" ? globalThis : window);
