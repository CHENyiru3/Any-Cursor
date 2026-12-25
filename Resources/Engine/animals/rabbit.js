// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Rabbit animal pack — Grey Rabbit geometry, long articulated ears, hopping gait, and custom clips.
"use strict";
(function (JA) {
      "use strict";
      const Rq = typeof require < "u",
        nV = JA.CatRig || (Rq ? require("./rig.js") : null),
        B = JA.CatClips || (Rq ? require("./clips.js") : null),
        {
          sin: $,
          cos: z,
          sqrt: aA,
          max: rq,
          min: Vq,
          abs: gA,
          PI: eA,
          hypot: vA,
        } = Math,
        uA = eA * 2,
        NA = B.tools,
        {
          clamp: HA,
          mix: Uq,
          ss: Iq,
          bump: QV,
          win: mq,
          clone: wV,
          over: Jq,
          add: jA,
          seq: iq,
          frac: OA,
          DEG: Eq,
        } = NA,
        XA = {
          head: 0.84,
          skull: [22.5, 20.5, 21.5],
          cheek: [9, 8.5, 9.5],
          cx: 12,
          cy: -8,
          cz: 8,
          earLen: 35,
          earW: 6.6,
          earT: 4,
          earX: 8.5,
          earY: 12,
          earZ: -3,
          splay: 0.2,
          fold: [0, 0],
        };
      function tq(l, Y, s) {
        const o = { x: 0, y: l.SE, z: l.CE },
          n = l.nrm(l.V(...s.map((C) => l.dot(C, o) / l.dot(C, C)))),
          q = l.nrm(l.cross(gA(n.y) < 0.9 ? l.V(0, 1, 0) : l.V(1, 0, 0), n)),
          V = l.cross(n, q),
          c = l.project(Y),
          a = s.map(l.project);
        return {
          q: n,
          e1: q,
          e2: V,
          at: (C, I, L) => [
            c.x + a[0].x * C + a[1].x * I + a[2].x * L,
            c.y + a[0].y * C + a[1].y * I + a[2].y * L,
          ],
          depth: c.depth,
          rim(C) {
            const I = z(C),
              L = $(C);
            return this.at(
              q.x * I + V.x * L,
              q.y * I + V.y * L,
              q.z * I + V.z * L,
            );
          },
        };
      }
      const DA = (l, Y) => {
          (Y.forEach((s, o) =>
            o ? l.lineTo(s[0], s[1]) : l.moveTo(s[0], s[1]),
          ),
            l.closePath());
        },
        Bq = (l, Y, s, o, n) => {
          const q = vA(o.x - Y.x, o.y - Y.y),
            V = Math.atan2(o.y - Y.y, o.x - Y.x),
            c = Math.acos(rq(-1, Vq(1, (s - n) / rq(q, 0.001))));
          if (q <= gA(s - n)) {
            const [a, C] = s > n ? [Y, s] : [o, n];
            (l.moveTo(a.x + C, a.y), l.arc(a.x, a.y, C, 0, uA));
            return;
          }
          (l.arc(Y.x, Y.y, s, V + c, V - c + uA),
            l.arc(o.x, o.y, n, V - c, V + c),
            l.closePath());
        },
        dA = (l, Y, s = 28) =>
          DA(
            l,
            Array.from({ length: s }, (o, n) => Y.rim((n / s) * uA)),
          );
      function yq(l, Y, s, o, n, q, V = 24) {
        o = Y.nrm(o);
        const c = s.q,
          a = Y.dot(o, c),
          C = aA(1 - n * n),
          I = Y.sub(c, Y.V(o.x * a, o.y * a, o.z * a)),
          L = Y.len(I),
          j = Y.nrm(I, gA(o.y) < 0.9 ? Y.nrm(Y.V(o.z, 0, -o.x)) : Y.V(1, 0, 0)),
          EA = Y.cross(o, j),
          Z = L < 1e-5 ? (a > 0 ? -2 : 2) : (-n * a) / (C * L);
        if (Z >= 1 && a < n) return;
        const QA = [],
          FA = Z >= 1 ? 0 : Z <= -1 ? eA : Math.acos(Z),
          Qq = (lA) => {
            const _A = C * z(lA),
              P = C * $(lA);
            return Y.V(
              o.x * n + j.x * _A + EA.x * P,
              o.y * n + j.y * _A + EA.y * P,
              o.z * n + j.z * _A + EA.z * P,
            );
          };
        if (((l.fillStyle = q), l.beginPath(), !FA)) dA(l, s, 40);
        else {
          const lA = rq(6, Math.ceil((V * FA) / eA));
          for (let _A = 0; _A <= lA; _A++) {
            const P = Qq(FA * ((2 * _A) / lA - 1));
            QA.push(s.at(P.x, P.y, P.z));
          }
          if (FA < eA) {
            const _A = Qq(FA),
              P = Math.atan2(Y.dot(_A, s.e2), Y.dot(_A, s.e1)),
              Zq = Math.atan2(Y.dot(o, s.e2), Y.dot(o, s.e1)) - P,
              fq = Math.atan2($(Zq), z(Zq)),
              bq = Math.ceil(gA(fq) * 6);
            for (let hq = 1; hq < 2 * bq; hq++)
              QA.push(s.rim(P + (fq * hq) / bq));
          }
          DA(l, QA);
        }
        l.fill();
      }
      const pA = (() => {
        const l = (C) => {
            const I = vA(...C);
            return C.map((L) => L / I);
          },
          Y = (C, I) => C[0] * I[0] + C[1] * I[1] + C[2] * I[2],
          o = [],
          n = [
            [l([0.3, -0.52, 0.85]), 0.86],
            [l([-0.3, -0.52, 0.85]), 0.86],
          ],
          q = l([0, -0.55, 0.9]),
          V = [1, 0, 0],
          c = [0, q[2], -q[1]],
          a = (C, I) =>
            [0, 1, 2].map(
              (L) => q[L] * z(I) + (V[L] * z(C) + c[L] * $(C)) * $(I),
            );
        for (let C = 0; C < 64; C++) {
          let I = 1.6;
          for (; I > 0.1 && !n.some(([L, j]) => Y(a((C / 64) * uA, I), L) > j);)
            I -= 0.005;
          o.push(I);
        }
        for (let C = 0; C < 6; C++) {
          const I = o.slice();
          for (let L = 0; L < 64; L++)
            o[L] = (I[(L + 64 - 1) % 64] + 2 * I[L] + I[(L + 1) % 64]) / 4;
        }
        return o.map((C, I) => {
          const L = a((I / 64) * uA, C);
          return { x: L[0], y: L[1], z: L[2] };
        });
      })();
      function Wq(l, Y, s, o) {
        const n = pA,
          q = n.length,
          V = n.map((EA) => Y.dot(EA, s.q));
        let c = 0;
        for (; c < q && V[c] > 0;) c++;
        if (c < q) {
          let EA = 0;
          for (; EA < q && V[(c + EA) % q] <= 0;) EA++;
          if (EA === q) return;
        }
        const a = [],
          C = (EA, Z) => {
            const QA = V[EA] / (V[EA] - V[Z]),
              FA = Y.lerpV(n[EA], n[Z], QA);
            return Math.atan2(Y.dot(FA, s.e2), Y.dot(FA, s.e1));
          };
        let I = null,
          L = null;
        const j = (EA, Z) => {
          let QA = (Z - EA) % uA;
          (QA < 0 && (QA += uA), QA > eA * 1.5 && (QA -= uA));
          const FA = Math.ceil(gA(QA) * 6);
          for (let Qq = 1; Qq < FA; Qq++) a.push(s.rim(EA + (QA * Qq) / FA));
        };
        for (let EA = 0; EA < q; EA++) {
          const Z = (c + EA) % q,
            QA = (Z + 1) % q;
          if (
            (V[Z] > 0 && a.push(s.at(n[Z].x, n[Z].y, n[Z].z)),
            V[Z] > 0 != V[QA] > 0)
          ) {
            const FA = C(Z, QA);
            (V[QA] > 0 ? (I != null ? j(I, FA) : (L = FA)) : (I = FA),
              a.push(s.rim(FA)));
          }
        }
        (I != null && L != null && j(I, L),
          (l.fillStyle = o),
          l.beginPath(),
          DA(l, a),
          l.fill());
      }
      const EV = (l, Y) => ({ x: l.x * Y, y: l.y * Y, z: l.z * Y }),
        Fq = { x: XA.cx, y: XA.cy, z: XA.cz, r: XA.cheek },
        Oq = () => [
          [Object.assign({}, Fq), Object.assign({}, Fq, { x: -Fq.x })],
        ],
        hV = (l) =>
          0.62 +
          0.38 * Math.sin((Math.min(1, l / 0.62) * eA) / 2) -
          0.5 * Math.pow(HA((l - 0.62) / 0.38), 2);
      function VV(l, Y, s, o) {
        const n = [],
          q = { x: l * XA.earX, y: XA.earY, z: XA.earZ },
          V = XA.earLen / o,
          c = XA.fold[l > 0 ? 0 : 1];
        for (let a = 0; a <= o; a++) {
          const C = a / o,
            I = -(
              HA(Y.pitch, -0.6, 2.4) * Uq(0.8, 1.06, C) +
              (0.12 + s) * C * C
            ),
            L =
              -(
                XA.splay +
                HA(Y.splay, -0.7, 2.2) -
                0.16 * C +
                c * Iq(0.3, 0.62, C)
              ) * l,
            j = hV(C);
          (n.push({
            x: q.x,
            y: q.y,
            z: q.z,
            a: I,
            b: L,
            hw: XA.earW * j,
            hh: 2.6 + 0.6 * j,
            th: XA.earT * j,
          }),
            (q.x += -Math.sin(L) * z(I) * V),
            (q.y += z(L) * z(I) * V),
            (q.z += $(I) * V));
        }
        return n;
      }
      let lV = 0;
      const dq = (l, Y, s) => VV(l, Y, lV, s ? 12 : 7).reverse(),
        aq = {
          T: [
            8,
            [
              [-0.2, 0.3],
              [8.3, -0.1],
            ],
            [
              [4.2, 0.2],
              [3.9, 10.3],
            ],
          ],
          H: [
            8.2,
            [
              [0.3, -0.3],
              [0.1, 10.2],
            ],
            [
              [8, -0.2],
              [8.1, 10],
            ],
            [
              [0.2, 5.2],
              [8, 4.8],
            ],
          ],
          U: [
            8.4,
            [
              [0.1, -0.2],
              [0, 4.2],
              [0.5, 7.6],
              [1.9, 9.6],
              [4.1, 10.2],
              [6.3, 9.6],
              [7.8, 7.5],
              [8.2, 4],
              [8.3, -0.4],
            ],
          ],
          M: [
            10.6,
            [
              [0.2, 10.3],
              [0.9, 0.1],
              [4.7, 6.6],
              [8.5, -0.3],
              [9.5, 10],
            ],
          ],
          P: [
            7,
            [
              [0.4, 10.3],
              [0.2, 0],
            ],
            [
              [0.1, 0.2],
              [4.4, -0.1],
              [6.6, 1.2],
              [6.8, 3.4],
              [5.2, 5.2],
              [0.4, 5.8],
            ],
          ],
        };
      function YV(l, Y) {
        for (const Z in aq) Y.LETTERS[Z] || (Y.LETTERS[Z] = aq[Z]);
        l = wV(l);
        const s = l.pelvis,
          o = l.chest,
          n = l.head,
          q = n.x - o.x,
          V = n.y - o.y,
          c = n.z - o.z,
          a = o.y - s.y;
        ((s.y = 3.5 + 0.74 * s.y),
          (o.y = s.y - 2 + 0.86 * a),
          (s.z *= 0.72),
          (o.z *= 0.74),
          (n.x = o.x + 0.85 * q),
          (n.y = o.y + 0.76 * V),
          (n.z = o.z + 0.66 * c + 2.5));
        const C = l.legFL,
          I = l.legFR,
          L = Iq(8, 34, Vq(C.y, I.y)) * Iq(28, 38, Vq(C.z, I.z));
        ((o.y += 7 * L), (o.z += 5 * L), (n.y += 7 * L), (n.z += 4 * L));
        const j = l.eyes.open;
        ((l.eyes.open =
          j < 0.42 ? 0.1 * j : Uq(0.042, rq(j, 0.6), Iq(0.42, 0.5, j))),
          (l.rab = { tip: HA(l.tail.wave, -1.6, 2.2), nose: $(l.tail.phase) }));
        const EA =
          HA(
            Math.atan2(o.y - s.y, rq(4, vA(o.x - s.x, o.z - s.z))),
            -0.6,
            0.5,
          ) *
          (1 - Iq(8, 18, a));
        return (
          Object.assign(l.tail, {
            lift:
              Uq(180, Uq(-42 - 22 * EA, 12, Iq(8, 18, a)), HA(l.tail.ground)) *
              Eq,
            curlUp: 0,
            side: 0,
            curlSide: 0,
            wave: 0,
            phase: 0,
            ground: 0,
          }),
          l
        );
      }
      const fA = (l, Y, s) =>
        ["legBL", "legBR"].map((o) => {
          const n = l[o];
          return [
            { p: s.add(n.foot, n.dir, -1), r: 4.4 },
            { p: s.add(n.foot, n.dir, 7), r: 3.9 },
          ];
        });
      function ZA(l, Y, s, o, n) {
        const q = s.headAxes,
          V = [q.x, q.y, q.z].map(Y.project),
          c = Y.project(Y.hp(s, 0, o.y * n, o.z * n)),
          a = V[0].x * o.x * n,
          C = V[0].y * o.x * n,
          I = [];
        for (let L = 0; L < 40; L++) {
          const j = (L / 40) * uA,
            EA = z(j),
            Z = $(j),
            QA = V.map((P, Zq) => (P.x * EA + P.y * Z) * o.r[Zq] * n),
            FA = vA(...QA) || 1,
            Qq = a * EA + C * Z > 0 ? 1 : -1;
          let lA = c.x + Qq * a,
            _A = c.y + Qq * C;
          (V.forEach((P, Zq) => {
            ((lA += (P.x * o.r[Zq] * n * QA[Zq]) / FA),
              (_A += (P.y * o.r[Zq] * n * QA[Zq]) / FA));
          }),
            I.push([lA, _A]));
        }
        (I.reduce((L, j, EA) => {
          const Z = I[(EA + 1) % I.length];
          return L + j[0] * Z[1] - Z[0] * j[1];
        }, 0) < 0 && I.reverse(),
          DA(l, I));
      }
      function eq(l, Y, s, o, { hi: n, coat: q }) {
        const { V, project: c, smooth: a } = o,
          C = Y.headAxes,
          I = o.DIM.skull,
          L = c(Y.head).depth,
          j = o.up(Y),
          EA = o.nrm(o.sub(Y.chest, Y.pelvis), V(0, 1, 0)),
          Z = o.back(Y),
          QA = o.cross(Z, EA),
          FA = o.len(o.sub(Y.chest, Y.pelvis)) / 2,
          Qq = 17.5,
          lA = tq(o, o.lerpV(Y.pelvis, Y.chest, 0.55), [
            EV(QA, Qq),
            EV(Z, Qq),
            EV(EA, FA + Qq),
          ]),
          _A = 1 - a(s.rab.tip, 0.75, 1.15),
          P = _A * rq(a(j, 0.5, 0.9), a(o.dot(lA.q, V(0, -1, 0.35)), 0.3, 0.6));
        P > 0 && yq(l, o, lA, V(0, -1, 0.35), Uq(1, 0.5, P), q.light);
        const Zq = ["legFL", "legFR", "legBL", "legBR"].map((hq) => {
          const Aq = Y[hq],
            qq = c(Aq._front ? o.lerpV(Aq.hip, Y.chest, 0.22) : Aq.knee),
            Gq = c(Aq.paw),
            KA = c(Aq.foot),
            hA = Aq._front
              ? rq(a(Aq.paw.y - s.root.y, 12, 24), 1 - a(j, 0.35, 0.55))
              : 1,
            kq = _A * hA * a(KA.depth - lA.depth, -16, -8);
          return {
            over: kq,
            top: Vq(kq, a(KA.depth - L, 6, 12)),
            draw(tV) {
              tV <= 0 ||
                ((l.fillStyle = q.fur),
                l.beginPath(),
                Aq._front
                  ? Bq(l, qq, 5.2 * tV, Gq, 4.8 * tV)
                  : Bq(l, qq, 9.5 * tV, Gq, 5 * tV),
                l.fill(),
                l.beginPath(),
                Bq(l, Gq, 4.8 * tV, KA, 5 * tV),
                l.fill());
            },
          };
        });
        for (const hq of Zq) hq.draw(hq.over);
        const fq = a(L - lA.depth, -8, 0);
        if (fq > 0) {
          const hq = tq(o, Y.head, [
            EV(C.x, I[0] * 1.08),
            EV(C.y, I[1] * 1.06),
            EV(C.z, I[2] * 1.05),
          ]);
          (l.save(),
            l.beginPath(),
            o.lump(l, Y, 0, 0, 0, I[0] * fq, I[1] * fq, I[2] * fq),
            ZA(l, o, Y, Fq, fq),
            (l.fillStyle = q.fur),
            l.fill(),
            l.clip(),
            Wq(l, o, hq, q.light),
            l.restore());
        }
        const bq = [1, -1]
          .map((hq) => {
            const Aq = hq > 0 ? s.earL : s.earR,
              qq = VV(hq, Aq, s.rab.tip, 12),
              Gq = [],
              KA = [];
            let hA = 0;
            return (
              qq.forEach((kq, tV) => {
                const Kq = z(kq.a),
                  SV = $(kq.a),
                  R = z(kq.b),
                  YA = $(kq.b),
                  TA = o.hp(Y, kq.x, kq.y, kq.z),
                  yA = (Xq, Lq, bA) =>
                    V(
                      C.x.x * Xq + C.y.x * Lq + C.z.x * bA,
                      C.x.y * Xq + C.y.y * Lq + C.z.y * bA,
                      C.x.z * Xq + C.y.z * Lq + C.z.z * bA,
                    ),
                  sq = yA(R, YA, 0),
                  kA = yA(YA * SV, -R * SV, Kq),
                  zA = 0.5 * hq,
                  _q = o.nrm(o.add(EV(kA, z(zA)), sq, $(zA))),
                  Pq = _q.y * o.SE + _q.z * o.CE;
                if ((KA.push([c(TA), kq.hw * XA.head]), tV > 1 && tV < 12)) {
                  const Xq =
                    Math.sin(eA * HA((tV - 1) / 11.4)) ** 0.7 *
                    0.56 *
                    a(Pq, 0.02, 0.4);
                  hA = rq(hA, Xq);
                  const Lq = o.add(
                      o.add(TA, kA, kq.th * z(zA)),
                      sq,
                      kq.hw * $(zA) * 0.7,
                    ),
                    bA = EV(sq, z(zA)),
                    zq = EV(kA, -$(zA)),
                    Tq = o.add(bA, zq);
                  Gq.push([
                    c(o.add(Lq, Tq, kq.hw * Xq)),
                    c(o.add(Lq, Tq, -kq.hw * Xq)),
                  ]);
                }
              }),
              { depth: KA[8][0].depth, P: Gq, F: KA, face: hA }
            );
          })
          .sort((hq, Aq) => hq.depth - Aq.depth);
        bq.forEach((hq, Aq) => {
          if (Aq && bq[0].face >= 0.05) {
            const KA = (hA) => hq.F[hA][1] * a(hq.F[hA][0].depth - L, -12, -4);
            l.fillStyle = q.fur;
            for (let hA = 3; hA < 12; hA++)
              KA(hA) > 0 &&
                KA(hA + 1) > 0 &&
                (l.beginPath(),
                Bq(l, hq.F[hA][0], KA(hA), hq.F[hA + 1][0], KA(hA + 1)),
                l.fill());
          }
          if (hq.face < 0.05) return;
          const qq = hq.P.map((KA) => KA[0]).concat(
              hq.P.map((KA) => KA[1]).reverse(),
            ),
            Gq = qq.length;
          ((l.fillStyle = q.pink),
            l.beginPath(),
            l.moveTo(
              (qq[Gq - 1].x + qq[0].x) / 2,
              (qq[Gq - 1].y + qq[0].y) / 2,
            ),
            qq.forEach((KA, hA) => {
              const kq = qq[(hA + 1) % Gq];
              l.quadraticCurveTo(
                KA.x,
                KA.y,
                (KA.x + kq.x) / 2,
                (KA.y + kq.y) / 2,
              );
            }),
            l.closePath(),
            l.fill());
        });
        for (const hq of Zq) hq.draw(hq.top);
        {
          const hq = Y.tail[Y.tail.length - 1],
            Aq = c(hq),
            qq =
              a(Aq.depth + 11 - o.depthAt(Aq.x, Aq.y, 1 << o.TAIL), 0, 5) *
              a(Aq.depth - c(Y.pelvis).depth, -17.5, -14);
          qq > 0 &&
            ((l.fillStyle = q.light),
            l.beginPath(),
            l.arc(Aq.x, Aq.y, 5 * qq, 0, uA),
            l.fill());
        }
      }
      function CA(l, Y, s, o, { coat: n }) {
        const q = s.rab.nose,
          V = o.decal(Y, 0, -0.17, 0.4),
          c = o.smooth(V(0, 0).f, 0.05, 0.22);
        if (c <= 0) return;
        l.globalAlpha *= c;
        const a = Array.from({ length: 16 }, (C, I) => {
          const L = (I / 16) * uA,
            j = $(L);
          return V(
            z(L) * (2.8 + 0.3 * q) * (j < 0 ? 1 + 0.6 * j : 1),
            0.6 * q + j * (j > 0 ? 1.4 : 2.3),
          );
        }).filter((C) => C.ok);
        a.length > 2 &&
          ((l.fillStyle = n.nose),
          l.beginPath(),
          DA(
            l,
            a.map((C) => [C.u, C.v]),
          ),
          l.fill());
      }
      nV.addAnimal("rabbit", {
        kind: "rabbit",
        bubble: 18,
        coats: {
          rabbit: {
            label: "Grey rabbit",
            fur: "#98A2AF",
            rim: "#78828F",
            eye: "#FFFFFF",
            lid: "#2E343C",
            pupil: "#14171B",
            spin: [
              [255, 255, 255],
              [92, 101, 112],
            ],
            mouth: "#7A1E2A",
            light: "#EDEFF2",
            pink: "#F0A9AC",
            nose: "#E07C86",
          },
        },
        dim: {
          skull: XA.skull,
          thigh: 11,
          shin: 10,
          upper: 10.5,
          fore: 10.5,
          tailN: 12,
          tailLen: 13,
          tailR0: 5.6,
          tailR1: 6,
          eyeAz: 0.52,
          eyeEl: 0.12,
          eyeR: 5.5,
          eyeW: 1.5,
          spinEl: 0.86,
          spinR: 6.4,
          spokeL: 4.7,
          spokeW: 3,
        },
        head: XA.head,
        headPull: 1,
        scale: 1,
        badge: [24, 54, 0.6],
        body: {
          pelvis: [18.5, 19.5],
          mid: [19.5, 18],
          chest: [13.8, 14.5],
          neck: [11.5, 13],
          front: [6.6, 5.4],
          back: [
            [10.5, 13],
            [8.5, 10.5],
          ],
          paw: 4.6,
          foot: [4.3, 6.8, 4.9],
        },
        earMelt: 3,
        earLoose: !0,
        word: "THUMP",
        mouth: !1,
        skull: (l) => ((lV = l.rab ? l.rab.tip : 0), Oq()),
        ears: dq,
        lumps: fA,
        pose: YV,
        paint: eq,
        face: CA,
      });
      const LA = NA.sin,
        IA = NA.cos,
        UA = (l, Y, s) => {
          if (s)
            for (const o in Y) for (const n in Y[o]) l[o][n] += Y[o][n] * s;
          return l;
        },
        mA = (l, Y) => {
          const s = {};
          for (const o in l) {
            s[o] = {};
            for (const n in l[o]) s[o][n] = l[o][n] - Y[o][n];
          }
          return s;
        },
        lq = (l) => {
          const Y = B.animal;
          B.animal = "cat";
          const s = B.clips[l].pose(0);
          return ((B.animal = Y), s);
        },
        xq = {},
        Mq = (l, Y, s = 0) => (
          (l.earL.pitch += Y),
          (l.earR.pitch += Y),
          (l.earL.splay += s),
          (l.earR.splay += s),
          l
        ),
        vq = (l, Y, s) => ((l.tail.wave = 0), (l.tail.phase = uA * s * Y), l);
      xq.idle = (l, Y, s) => {
        const o = vq(s(l), l, 14),
          n = mq(l, 0.66, 0.92, 0.06);
        return (
          (o.earR.splay += 0.3 * n),
          (o.earR.pitch += 0.2 * n),
          Mq(o, 0.04 * (1 - IA(l))),
          o
        );
      };
      const pq = B.strideLength.walk,
        oq = {
          legBL: [0, 0.44],
          legBR: [0.02, 0.44],
          legFL: [0.52, 0.4],
          legFR: [0.6, 0.4],
        };
      function Hq(l, Y, s) {
        l = OA(l);
        const o = (pq * Y) / 2;
        if (l < Y) return { z: o - pq * l, y: 0, curl: 0 };
        const n = 1 - Y,
          q = (l - Y) / n,
          V = -pq * n,
          c = q * q,
          a = c * q;
        return {
          z:
            (2 * a - 3 * c + 1) * -o +
            (a - 2 * c + q) * V +
            (3 * c - 2 * a) * o +
            (a - c) * V,
          y: s * Math.pow($(eA * Math.pow(q, 0.85)), 1.25),
          curl: Math.pow($(eA * Math.pow(q, 0.7)), 2),
        };
      }
      ((xq.walk = (l, Y, s) => {
        const o = vq(s(l), l, 2),
          n = lq("idle");
        for (const V in oq) {
          const c = Hq(l - oq[V][0], oq[V][1], V[3] === "F" ? 9 : 10),
            a = o[V];
          ((a.x = (V[4] === "L" ? 1 : -1) * 8.6),
            (a.z = (V[3] === "F" ? 17 : -17) + c.z),
            (a.y = c.y),
            (a.curl = 0.6 * c.curl));
        }
        const q = IA(l - 0.46);
        return (
          Object.assign(o.pelvis, {
            x: 0,
            y: 27.5 + 5.5 * IA(l - 0.72),
            z: -15.5 - 3 * q,
            roll: 0,
          }),
          Object.assign(o.chest, {
            x: 0,
            y: 28.5 + 5 * IA(l - 0.28),
            z: 13.5 + 3 * q,
            roll: 0,
          }),
          Object.assign(o.head, {
            x: 0,
            y: 53 + 5.5 * IA(l - 0.33),
            z: 24 + 3 * q,
            yaw: 0,
            roll: 0,
            pitch: 3 * Eq - 7 * Eq * IA(l - 0.24),
          }),
          Mq(o, 0.3 + 0.26 * IA(l - 0.4) - o.earL.pitch),
          (o.earL.splay = o.earR.splay = -0.16),
          (o.tail.wave = 0.15 + 0.4 * IA(l - 0.52)),
          (o.shadow.scale = 1 - 0.05 * (0.5 + 0.5 * q)),
          o
        );
      }),
        (xq.run = (l, Y, s) => {
          const o = vq(s(l), l, 2),
            n = IA(l - 0.36),
            q = 0.5 + 0.5 * IA(2 * l - 0.74);
          return (
            (o.pelvis.y = 25 + 5 * q + 6 * IA(l - 0.74)),
            (o.chest.y = 26 + 5 * q + 6 * IA(l - 0.22)),
            (o.pelvis.z = -16 - 5 * n),
            (o.chest.z = 14 + 6 * n),
            (o.head.y = 47 + 5 * q + 6 * IA(l - 0.27)),
            (o.head.z = 27 + 5 * n),
            (o.head.pitch = 5 * Eq - 9 * Eq * IA(l - 0.2)),
            (o.earL.pitch = o.earR.pitch = 0.95 + 0.25 * IA(l - 0.36)),
            (o.earL.splay = o.earR.splay = 0.02),
            (o.tail.wave = 0.25 + 0.35 * IA(l - 0.5)),
            o
          );
        }));
      const jq = (l) =>
        jA(l, {
          pelvis: { y: 1 },
          chest: { y: 1 },
          head: { y: 1, roll: -0.06 },
        });
      ((xq.sit = (l, Y, s) => {
        const o = vq(jq(s(l)), l, 14),
          n = mq(l, 0.14, 0.36, 0.05),
          q = mq(l, 0.58, 0.86, 0.05);
        return (
          (o.earL.splay += 0.45 * n),
          (o.earL.pitch += 0.25 * n),
          (o.earR.splay += 0.45 * q),
          (o.earR.pitch += 0.3 * q),
          (o.head.yaw += 5 * Eq * (n - q)),
          o
        );
      }),
        (xq.loading = (l, Y, s) => {
          const o = vq(jq(s(l)), l, 12);
          for (const n of [1, -1]) {
            const q = n > 0 ? o.earL : o.earR,
              V = 2 * l + (n > 0 ? 0 : 0.5);
            ((q.pitch += 0.38 - 0.38 * IA(V)),
              (q.splay += 0.1 - 0.1 * IA(V - 0.08)));
          }
          return ((o.tail.wave = 0), o);
        }));
      const GA = (l) => (
        Object.assign(l.pelvis, { x: 1, y: 20, z: -11 }),
        Object.assign(l.chest, { x: 0, y: 14.5, z: 7 }),
        Object.assign(l.head, {
          x: 1,
          y: 26,
          z: 17,
          yaw: 14 * Eq,
          pitch: 7 * Eq,
          roll: 4 * Eq,
        }),
        Object.assign(l.legFL, { x: 7, z: 14, curl: 0.4 }),
        Object.assign(l.legFR, { x: -6, z: 15, curl: 0.4 }),
        Object.assign(l.legBL, { x: 11, z: -1, curl: 0 }),
        Object.assign(l.legBR, { x: -11, z: -1, curl: 0 }),
        Object.assign(l.earL, { pitch: 1.42, splay: -0.1 }),
        Object.assign(l.earR, { pitch: 1.42, splay: -0.1 }),
        (l.tail.wave = 0.45),
        (l.tail.phase = 0),
        l
      );
      xq.sleep = (l, Y, s) => {
        const o = s(l),
          n = 0.5 - 0.5 * IA(l),
          q = QV(l, 0.72, 0.03) + 0.6 * QV(l, 0.79, 0.03);
        return (
          GA(o),
          (o.pelvis.y += 2 * n),
          (o.chest.y += 2 * n),
          (o.head.y += 1.6 * (0.5 - 0.5 * IA(l - 0.08))),
          (o.earL.pitch -= 0.25 * q),
          o
        );
      };
      const rV = mA(
          xq.sleep(0, 0, () => lq("sleep")),
          lq("sleep"),
        ),
        aV = mA(jq(lq("sit")), lq("sit"));
      ((xq.lieDown = (l, Y, s) => {
        const o = UA(
          UA(s(l), aV, Iq(0.05, 0.24, l) * (1 - Iq(0.36, 0.56, l))),
          rV,
          Iq(0.5, 0.88, l),
        );
        return (
          (o.tail.phase = uA * 6 * Vq(1, l / 0.8)),
          (o.tail.wave = 0.45 * Iq(0.5, 0.88, l)),
          o
        );
      }),
        (xq.wake = (l, Y, s) => {
          const o = UA(s(l), rV, 1 - Iq(0.04, 0.3, l));
          return (
            (o.tail.phase = uA * 9 * l),
            (o.tail.wave =
              0.45 * (1 - Iq(0.04, 0.3, l)) + 0.3 * mq(l, 0.4, 0.68, 0.1)),
            Mq(o, 0.6 * mq(l, 0.4, 0.68, 0.1)),
            o
          );
        }));
      const mV = (l, Y, s) => {
        const o = s(l, Y);
        ((o.tail.wave = 0), (o.tail.phase = uA * 2 * l));
        const n = 0.35 * QV(l, 0.3, 0.14) - 0.3 * QV(l, 0.47, 0.1);
        return (Mq(o, n), (o.tail.wave = 0.9 * n), o);
      };
      xq.pawLeft = xq.pawRight = xq.pawBoth = mV;
      const $A = (() => {
        const l = lq("idle"),
          Y = Jq(l, {
            pelvis: { y: 19 },
            chest: { y: 20 },
            head: { y: 41, pitch: 5 * Eq },
          }),
          s = Jq(l, {
            pelvis: { y: 31, z: -19 },
            chest: { y: 33, z: 17 },
            head: { y: 58, z: 26, pitch: -10 * Eq },
            legFL: { y: 7, z: 24, curl: 0.5 },
            legFR: { y: 7, z: 24, curl: 0.5 },
            legBL: { y: 3, z: -27 },
            legBR: { y: 3, z: -27 },
          }),
          o = Jq(jq(lq("sit")), {
            head: { x: 0, yaw: 0.1, roll: 0 },
            legBL: { x: 11, z: -10 },
            legBR: { x: -11, z: -10 },
            legFL: { x: 8.6, z: 17 },
            legFR: { x: -8.6, z: 17 },
            pelvis: { y: 17, z: -11 },
          });
        return iq([
          [0, l],
          [0.09, Y],
          [0.2, s],
          [0.36, Y],
          [0.42, Y],
          [0.53, s],
          [0.69, Y],
          [0.77, o],
          [0.88, o],
          [1, l],
        ]);
      })();
      ((xq.purr360 = (l, Y, s) => {
        const o = $A(l),
          n = s(l),
          q = s(l).fx;
        let V = 0,
          c = 0,
          a = 0;
        for (const I of [0.12, 0.45]) {
          const L = HA((l - I) / 0.23);
          ((V += 4 * L * (1 - L)),
            (c += eA * Iq(0, 1, L)),
            (a +=
              (I < 0.3 ? 1 : -1) *
              $(uA * L) *
              (L > 0 && L < 1 ? 1 : 0) *
              $(eA * L)));
        }
        ((o.root.yaw = c),
          (o.root.y = 27 * V),
          (o.shadow.scale = 1 - 0.3 * V),
          (o.shadow.alpha = 1 - 0.45 * V),
          (o.pelvis.roll = 0.5 * a),
          (o.chest.roll = -0.3 * a),
          (o.root.roll = 0.26 * a),
          (o.head.roll += 0.35 * a),
          (o.legBL.x += 7 * a),
          (o.legBR.x += 7 * a));
        const C = (I) => {
          let L = 0;
          for (const j of [0.12, 0.45])
            L +=
              0.55 * QV(I, j + 0.05, 0.07) -
              0.35 * QV(I, j + 0.18, 0.07) +
              0.45 * QV(I, j + 0.27, 0.05);
          return L;
        };
        return (
          Mq(o, C(l) + 0.12 * mq(l, 0.74, 0.95, 0.06), 0.25 * V),
          (o.tail.wave = 1.2 * C(l - 0.02) * mq(l, 0.02, 0.98, 0.04)),
          (o.tail.phase = uA * 8 * l),
          (o.eyes.happy = n.eyes.happy),
          Object.assign(o.fx, q),
          o
        );
      }),
        (xq.spinFall = (l, Y, s) => {
          const o = s(l),
            n = Iq(0.5, 0.57, l) * (1 - Iq(0.86, 0.91, l)),
            q = mq(l, 0.07, 0.46, 0.08),
            V = 0.3 * LA((l - 0.64) / 0.115) * mq(l, 0.62, 0.86, 0.05);
          ((o.root.pivotY = 20 * Iq(0, 0.05, l) * (1 - Iq(0.95, 1, l))),
            (o.root.y *= 1 - n));
          for (const c of ["legFL", "legFR", "legBL", "legBR"]) {
            const a = o[c];
            ((a.y = a.y < 0 ? 0.6 * a.y : a.y),
              (a.x *= 1 - 0.3 * n),
              (a.z *= 1 - 0.15 * n));
          }
          return (
            Mq(o, 0.35 * q + 0.5 * n + V, 1 * q + 0.25 * n),
            (o.tail.wave = 0.2 * q + V),
            (o.tail.phase = 0),
            (o.tail.ground = 1),
            o
          );
        }));
      const MV = Jq(lq("roll"), {
        root: { pivotY: 21, pitch: 0, y: 0 },
        pelvis: { y: 23.5, z: -4 },
        chest: { y: 25.5, z: 3 },
        head: { y: 24, z: 5, pitch: 22 * Eq },
        earL: { pitch: 1.95, splay: -0.05 },
        earR: { pitch: 1.95, splay: -0.05 },
        shadow: { scale: 1 },
        tail: { wave: 1.3, phase: 0, ground: 0 },
        legFL: { x: 7, y: 9, z: 10 },
        legFR: { x: -7, y: 9, z: 10 },
        legBL: { x: 9, y: 8, z: 0 },
        legBR: { x: -9, y: 8, z: 0 },
      });
      xq.roll = (l) => {
        const Y = wV(MV);
        return ((Y.root.pitch = uA * l), Y);
      };
      const w = (l) => {
        let Y = 0,
          s = 0;
        const o = Math.round((l - 0.12) / 0.36);
        for (let n = rq(0, o - 1); n <= o + 1; n++) {
          if (n % 3 === 2) continue;
          const q = l - 0.12 - 0.36 * n;
          (q > -0.12 &&
            q < 0 &&
            (Y +=
              q < -0.05 ? Iq(-0.12, -0.05, q) : 1 - ((q + 0.05) / 0.05) ** 2),
            q >= 0 &&
              q < 0.24 &&
              (s += Iq(0, 0.03, q) * (1 - q / 0.24) ** 2 * z(q * 26)));
        }
        return [Y, s];
      };
      function H(l, Y, s, o) {
        const n = HA(Y),
          q = Iq(0, 0.1, Y) * (0.6 + 0.4 * s),
          [V, c] = w(o);
        ((l.pelvis.y += (-2.5 * n + 7 * V - 3.5 * c) * q),
          (l.pelvis.roll += 0.14 * V * q),
          (l.chest.y += (2.5 * n - 1.6 * c) * q),
          (l.head.y += (3.5 * n - 2.4 * c) * q),
          (l.head.pitch -= 5 * Eq * n * q),
          (l.legBL.y += 22 * V * q),
          (l.legBL.z -= 5 * V * q),
          (l.legBL.x += 3 * V * q));
        for (const a of [l.earL, l.earR])
          ((a.pitch = Uq(a.pitch, 0.02 + 0.16 * c * s, n)),
            (a.splay = Uq(a.splay, -0.06 + 0.05 * c, n)));
        return (
          (l.tail.wave = Uq(l.tail.wave, 0.35 * c * s, n)),
          (l.eyes.open = rq(l.eyes.open, Uq(l.eyes.open, 1.12, n))),
          (l.fx.meow = rq(l.fx.meow, n)),
          (l.fx.loud = s),
          (l.fx.boil = Math.floor(o * 7) % 3),
          l
        );
      }
      const rA = B.scream;
      B.scream = (l, Y, s, o) =>
        B.animal === "rabbit" ? H(l, Y, s, o) : rA(l, Y, s, o);
      const f = lq("idle");
      xq.meow = (l) => {
        const Y = H(wV(f), B.meowAt(l), 1, l * 1.1);
        return ((Y.tail.phase = uA * 3 * l), Y);
      };
      const wA = B.stretchAt;
      ((B.stretchAt = (l, Y) => {
        const s = wA(l, Y);
        return (
          B.animal !== "rabbit" ||
            ((s.pelvis.y -= 3 - 2.4 * HA(Y / 32)),
            Mq(s, 1.05 - 0.4 * HA(Y / 34) + 0.05 * LA(l)),
            (s.tail.wave = 0.15),
            (s.tail.phase = uA * 10 * l)),
          s
        );
      }),
        (xq.stretch = (l) => B.stretchAt(l, 0)),
        (B.own.rabbit = xq),
        typeof module < "u" && (module.exports = JA.CatRig));
    })(typeof globalThis < "u" ? globalThis : window);
