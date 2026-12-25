// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Hamster animal pack — Golden Hamster geometry, cheek pouches, coat, and custom clips.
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
          DEG: OA,
        } = NA,
        Eq = {
          head: 0.92,
          skull: [24.5, 20.5, 21],
          cheek: [12, 10, 11],
          cx: 15,
          cy: -8.5,
          cz: 6,
          bodyR: 18,
          earX: 19,
          earY: 16,
          earR: 7.2,
          bz: 0.55,
          hy: 0.62,
          hz: 0.6,
          hz0: 4,
          by: 10.5,
          tl: -40,
          tlen: 11.5,
          tr: [3, 2.6],
        };
      function XA(w, H, rA) {
        const f = { x: 0, y: w.SE, z: w.CE },
          wA = w.nrm(w.V(...rA.map((n) => w.dot(n, f) / w.dot(n, n)))),
          l = w.nrm(w.cross(gA(wA.y) < 0.9 ? w.V(0, 1, 0) : w.V(1, 0, 0), wA)),
          Y = w.cross(wA, l),
          s = w.project(H),
          o = rA.map(w.project);
        return {
          q: wA,
          e1: l,
          e2: Y,
          at: (n, q, V) => [
            s.x + o[0].x * n + o[1].x * q + o[2].x * V,
            s.y + o[0].y * n + o[1].y * q + o[2].y * V,
          ],
          depth: s.depth,
          rim(n) {
            const q = z(n),
              V = $(n);
            return this.at(
              l.x * q + Y.x * V,
              l.y * q + Y.y * V,
              l.z * q + Y.z * V,
            );
          },
        };
      }
      const tq = (w, H) => {
          (H.forEach((rA, f) =>
            f ? w.lineTo(rA[0], rA[1]) : w.moveTo(rA[0], rA[1]),
          ),
            w.closePath());
        },
        DA = (w, H, rA, f, wA) => {
          const l = vA(f.x - H.x, f.y - H.y),
            Y = Math.atan2(f.y - H.y, f.x - H.x),
            s = Math.acos(rq(-1, Vq(1, (rA - wA) / rq(l, 0.001))));
          if (l <= gA(rA - wA)) {
            const [o, n] = rA > wA ? [H, rA] : [f, wA];
            (w.moveTo(o.x + n, o.y), w.arc(o.x, o.y, n, 0, uA));
            return;
          }
          (w.arc(H.x, H.y, rA, Y + s, Y - s + uA),
            w.arc(f.x, f.y, wA, Y - s, Y + s),
            w.closePath());
        },
        Bq = (w, H, rA = 28) =>
          tq(
            w,
            Array.from({ length: rA }, (f, wA) => H.rim((wA / rA) * uA)),
          );
      function dA(w, H, rA, f, wA, l, Y = 24) {
        f = H.nrm(f);
        const s = rA.q,
          o = H.dot(f, s),
          n = aA(1 - wA * wA),
          q = H.sub(s, H.V(f.x * o, f.y * o, f.z * o)),
          V = H.len(q),
          c = H.nrm(q, gA(f.y) < 0.9 ? H.nrm(H.V(f.z, 0, -f.x)) : H.V(1, 0, 0)),
          a = H.cross(f, c),
          C = V < 1e-5 ? (o > 0 ? -2 : 2) : (-wA * o) / (n * V);
        if (C >= 1 && o < wA) return;
        const I = [],
          L = C >= 1 ? 0 : C <= -1 ? eA : Math.acos(C),
          j = (EA) => {
            const Z = n * z(EA),
              QA = n * $(EA);
            return H.V(
              f.x * wA + c.x * Z + a.x * QA,
              f.y * wA + c.y * Z + a.y * QA,
              f.z * wA + c.z * Z + a.z * QA,
            );
          };
        if (((w.fillStyle = l), w.beginPath(), !L)) Bq(w, rA, 40);
        else {
          const EA = rq(6, Math.ceil((Y * L) / eA));
          for (let Z = 0; Z <= EA; Z++) {
            const QA = j(L * ((2 * Z) / EA - 1));
            I.push(rA.at(QA.x, QA.y, QA.z));
          }
          if (L < eA) {
            const Z = j(L),
              QA = Math.atan2(H.dot(Z, rA.e2), H.dot(Z, rA.e1)),
              FA = Math.atan2(H.dot(f, rA.e2), H.dot(f, rA.e1)) - QA,
              Qq = Math.atan2($(FA), z(FA)),
              lA = Math.ceil(gA(Qq) * 6);
            for (let _A = 1; _A < 2 * lA; _A++)
              I.push(rA.rim(QA + (Qq * _A) / lA));
          }
          tq(w, I);
        }
        w.fill();
      }
      const yq = (() => {
        const w = (n) => {
            const q = vA(...n);
            return n.map((V) => V / q);
          },
          H = (n, q) => n[0] * q[0] + n[1] * q[1] + n[2] * q[2],
          f = [],
          wA = [
            [w([0.62, -0.5, 0.62]), 0.79],
            [w([-0.62, -0.5, 0.62]), 0.79],
            [w([0, -0.6, 1]), 0.82],
          ],
          l = w([0, -0.62, 1]),
          Y = [1, 0, 0],
          s = [0, l[2], -l[1]],
          o = (n, q) =>
            [0, 1, 2].map(
              (V) => l[V] * z(q) + (Y[V] * z(n) + s[V] * $(n)) * $(q),
            );
        for (let n = 0; n < 64; n++) {
          let q = 1.6;
          for (
            ;
            q > 0.1 && !wA.some(([V, c]) => H(o((n / 64) * uA, q), V) > c);
          )
            q -= 0.005;
          f.push(q);
        }
        for (let n = 0; n < 5; n++) {
          const q = f.slice();
          for (let V = 0; V < 64; V++)
            f[V] = (q[(V + 64 - 1) % 64] + 2 * q[V] + q[(V + 1) % 64]) / 4;
        }
        return f.map((n, q) => {
          const V = o((q / 64) * uA, n);
          return { x: V[0], y: V[1], z: V[2] };
        });
      })();
      function pA(w, H, rA, f) {
        const wA = yq,
          l = wA.length,
          Y = wA.map((a) => H.dot(a, rA.q));
        let s = 0;
        for (; s < l && Y[s] > 0;) s++;
        if (s < l) {
          let a = 0;
          for (; a < l && Y[(s + a) % l] <= 0;) a++;
          if (a === l) return;
        }
        const o = [],
          n = (a, C) => {
            const I = Y[a] / (Y[a] - Y[C]),
              L = H.lerpV(wA[a], wA[C], I);
            return Math.atan2(H.dot(L, rA.e2), H.dot(L, rA.e1));
          };
        let q = null,
          V = null;
        const c = (a, C) => {
          let I = (C - a) % uA;
          (I < 0 && (I += uA), I > eA * 1.5 && (I -= uA));
          const L = Math.ceil(gA(I) * 6);
          for (let j = 1; j < L; j++) o.push(rA.rim(a + (I * j) / L));
        };
        for (let a = 0; a < l; a++) {
          const C = (s + a) % l,
            I = (C + 1) % l;
          if (
            (Y[C] > 0 && o.push(rA.at(wA[C].x, wA[C].y, wA[C].z)),
            Y[C] > 0 != Y[I] > 0)
          ) {
            const L = n(C, I);
            (Y[I] > 0 ? (q != null ? c(q, L) : (V = L)) : (q = L),
              o.push(rA.rim(L)));
          }
        }
        (q != null && V != null && c(q, V),
          (w.fillStyle = f),
          w.beginPath(),
          tq(w, o),
          w.fill());
      }
      const Wq = (w, H) => ({ x: w.x * H, y: w.y * H, z: w.z * H }),
        EV = (w) => {
          const H = (w.ham || {}).cheek || 0;
          return {
            x: Eq.cx + 2.5 * H,
            y: Eq.cy,
            z: Eq.cz,
            r: [
              Eq.cheek[0] + 3.4 * H,
              Eq.cheek[1] + 2.6 * H,
              Eq.cheek[2] + 2 * H,
            ],
          };
        };
      function Fq(w) {
        const H = EV(w);
        return [[Object.assign({}, H), Object.assign({}, H, { x: -H.x })]];
      }
      const Oq = (w, H) => {
        const rA = -HA(H.pitch, -0.5, 1.7) * 0.8,
          f = -0.52 - 0.5 * HA(H.splay, -0.6, 1),
          wA = Eq.earR,
          l = Eq.earX - 4,
          Y = Eq.earY - 5,
          s = -2,
          o = wA * 0.95 * z(rA),
          n = wA * 0.95 * $(rA);
        return {
          x: w * (l - o * $(f)),
          y: Y + o * z(f),
          z: s + n,
          a: rA,
          b: w * f,
          r: wA,
        };
      };
      function hV(w, H) {
        const rA = Oq(w, H),
          f = [];
        for (let wA = 0; wA < 3; wA++) {
          const l = 1 - wA * 0.18;
          f.push({
            x: rA.x * l + w * (Eq.earX - 6) * (1 - l),
            y: rA.y * l + (Eq.earY - 7) * (1 - l),
            z: rA.z * l - 2 * (1 - l),
            hw: rA.r,
            hh: rA.r,
            th: rA.r,
            a: rA.a,
            b: rA.b,
          });
        }
        return f;
      }
      const VV = {
        S: [
          7,
          [
            [6.9, 1.6],
            [5.4, 0.1],
            [2.6, -0.1],
            [0.5, 1.7],
            [1.1, 3.9],
            [3.6, 5],
            [6.1, 6.3],
            [6.6, 8.3],
            [4.7, 10],
            [2, 10],
            [-0.2, 8.3],
          ],
        ],
        Q: [
          10.2,
          [
            [5.4, -0.2],
            [2.3, 0.4],
            [0.3, 2.8],
            [0, 6],
            [1.5, 9],
            [4.4, 10.2],
            [7.4, 9],
            [9.1, 6.2],
            [9, 3],
            [7.1, 0.6],
            [4.2, -0.1],
          ],
          [
            [5.4, 6.9],
            [9.8, 10.9],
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
        A: [
          8.8,
          [
            [-0.2, 10.2],
            [4.3, -0.4],
            [8.9, 10],
          ],
          [
            [1.7, 6.8],
            [7.2, 6.5],
          ],
        ],
        K: [
          7.4,
          [
            [0.4, -0.3],
            [0.2, 10.2],
          ],
          [
            [7, -0.2],
            [0.6, 5.6],
          ],
          [
            [2.5, 4.2],
            [7.6, 10.2],
          ],
        ],
      };
      function lV(w, H) {
        for (const a in VV) H.LETTERS[a] || (H.LETTERS[a] = VV[a]);
        w = wV(w);
        const rA = w.pelvis,
          f = w.chest,
          wA = w.head,
          l = wA.x - f.x,
          Y = wA.y - f.y,
          s = wA.z - f.z,
          o = f.y - rA.y;
        ((rA.y = Eq.by + 1 + 0.36 * rA.y),
          (f.y = rA.y - 1 + 0.62 * o),
          (rA.z *= Eq.bz),
          (f.z *= Eq.bz),
          (wA.x = f.x + 0.75 * l),
          (wA.y = f.y + Eq.hy * Y),
          (wA.z = f.z + Eq.hz * s + Eq.hz0));
        const n = w.legFL,
          q = w.legFR,
          V = Iq(0, 34, Vq(n.y, q.y)) * Iq(28, 38, Vq(n.z, q.z));
        ((f.y += 11 * V), (f.z += 4 * V), (wA.y += 11 * V), (wA.z += 3 * V));
        for (const a of [w.legBL, w.legBR]) a.y > 0 && (a.y *= 0.5);
        const c = w.eyes.open;
        return (
          (w.eyes.open =
            c < 0.42 ? 0.1 * c : Uq(0.042, rq(c, 0.6), Iq(0.42, 0.5, c))),
          (w.ham = {
            cheek: HA(
              rq(
                w.tail.wave,
                w.spinner.alpha * (0.72 + 0.28 * NA.sin(w.spinner.phase)),
              ),
            ),
            nose: $(w.tail.phase),
          }),
          (w.tail = Object.assign(w.tail, {
            lift: Uq(180, Uq(Eq.tl, 35, Iq(4, 16, o)), HA(w.tail.ground)) * OA,
            curlUp: 0.6,
            side: 0.4 * HA(w.tail.side, -0.6, 0.6),
            curlSide: 0,
            wave: 0,
            phase: 0,
          })),
          w
        );
      }
      function dq(w, H, rA, f, wA) {
        const l = rA.headAxes,
          Y = [l.x, l.y, l.z].map(H.project),
          s = H.project(H.hp(rA, 0, f.y * wA, f.z * wA)),
          o = Y[0].x * f.x * wA,
          n = Y[0].y * f.x * wA,
          q = [];
        for (let V = 0; V < 40; V++) {
          const c = (V / 40) * uA,
            a = z(c),
            C = $(c),
            I = Y.map((QA, FA) => (QA.x * a + QA.y * C) * f.r[FA] * wA),
            L = vA(...I) || 1,
            j = o * a + n * C > 0 ? 1 : -1;
          let EA = s.x + j * o,
            Z = s.y + j * n;
          (Y.forEach((QA, FA) => {
            ((EA += (QA.x * f.r[FA] * wA * I[FA]) / L),
              (Z += (QA.y * f.r[FA] * wA * I[FA]) / L));
          }),
            q.push([EA, Z]));
        }
        tq(w, q);
      }
      function aq(w, H, rA, f, { coat: wA }) {
        const { V: l, project: Y, smooth: s } = f,
          o = H.headAxes,
          n = f.DIM.skull,
          q = Y(H.head).depth,
          V = f.nrm(f.sub(H.chest, H.pelvis), l(0, 1, 0)),
          c = f.back(H),
          a = f.cross(c, V),
          C = f.len(f.sub(H.chest, H.pelvis)) / 2,
          I = Eq.bodyR + 1.5,
          L = f.up(H),
          j = XA(f, f.lerpV(H.pelvis, H.chest, 0.5), [
            Wq(a, I),
            Wq(c, I),
            Wq(V, C + I),
          ]),
          EA = ["legFL", "legFR", "legBL", "legBR"]
            .map((_A) => {
              const P = H[_A],
                Zq = Y(P._front ? f.lerpV(P.hip, H.chest, 0.22) : P.knee),
                fq = Y(P.paw),
                bq = P.dir,
                hq = f.nrm(f.cross(l(0, 1, 0), bq), l(1, 0, 0)),
                Aq = XA(f, P.foot, [
                  Wq(hq, 5.4),
                  Wq(f.cross(bq, hq), 4.8),
                  Wq(bq, 7.2),
                ]),
                qq = Y(P.foot),
                Gq = P._front ? s(P.paw.y - rA.root.y, 12, 26) : 1,
                KA = s(Aq.depth - j.depth, -7, -1),
                hA = Vq(KA, s(Aq.depth - q, 3, 9)),
                kq = (Kq) => {
                  Kq > 0 &&
                    Gq > 0 &&
                    ((w.fillStyle = wA.fur),
                    w.beginPath(),
                    P._front
                      ? DA(w, Zq, 5 * Gq * Kq, fq, 4.6 * Gq * Kq)
                      : DA(w, Zq, 8.2 * Kq, fq, 5 * Kq),
                    w.fill());
                },
                tV = (Kq) => {
                  Kq <= 0 ||
                    ((w.fillStyle = wA.pink),
                    w.beginPath(),
                    tq(
                      w,
                      Array.from({ length: 20 }, (SV, R) => {
                        const YA = Aq.rim((R / 20) * uA);
                        return [
                          qq.x + (YA[0] - qq.x) * Kq,
                          qq.y + (YA[1] - qq.y) * Kq,
                        ];
                      }),
                    ),
                    w.fill());
                };
              return {
                depth: Aq.depth,
                overBody: KA,
                overHead: hA,
                fur: kq,
                paw: tV,
              };
            })
            .sort((_A, P) => _A.depth - P.depth),
          Z = (_A) => {
            for (const P of EA) P.fur(_A(P));
            for (const P of EA) P.paw(_A(P));
          },
          QA = EV(rA),
          FA = XA(f, H.head, [
            Wq(o.x, n[0] * 1.14),
            Wq(o.y, n[1] * 1.06),
            Wq(o.z, n[2] * 1.05),
          ]),
          Qq = (_A) => {
            _A <= 0 ||
              (w.save(),
              w.beginPath(),
              f.lump(w, H, 0, 0, 0, n[0] * _A, n[1] * _A, n[2] * _A),
              dq(w, f, H, QA, _A),
              (w.fillStyle = wA.fur),
              w.fill(),
              w.clip(),
              pA(w, f, FA, wA.cream),
              w.restore());
          },
          lA = s(q - j.depth, -8, 0);
        (Z((_A) => (_A.overBody < 1 ? 1 : 0)),
          lA < 1 && Qq(1),
          (w.fillStyle = wA.fur),
          w.beginPath(),
          Bq(w, j),
          w.fill(),
          dA(w, f, j, l(0, -1, Uq(0.35, 0.1, L)), Uq(0.56, 0.42, L), wA.cream),
          Z((_A) => (_A.overHead < 1 ? _A.overBody : 0)),
          Qq(lA));
        for (const _A of [1, -1]) {
          const P = Oq(_A, _A > 0 ? rA.earL : rA.earR),
            Zq = z(P.a),
            fq = $(P.a),
            bq = z(P.b),
            hq = $(P.b),
            Aq = (hA, kq, tV) => {
              const Kq = kq * Zq - tV * fq,
                SV = kq * fq + tV * Zq,
                R = hA * bq - Kq * hq,
                YA = hA * hq + Kq * bq;
              return l(
                o.x.x * R + o.y.x * YA + o.z.x * SV,
                o.x.y * R + o.y.y * YA + o.z.y * SV,
                o.x.z * R + o.y.z * YA + o.z.z * SV,
              );
            },
            qq = XA(f, f.hp(H, P.x, P.y, P.z), [
              Aq(P.r, 0, 0),
              Aq(0, P.r, 0),
              Aq(0, 0, P.r),
            ]),
            Gq = Y((_A > 0 ? H.earL : H.earR).tip),
            KA =
              s(
                Gq.depth +
                  P.r -
                  f.depthAt(
                    Gq.x,
                    Gq.y,
                    (1 << f.EARL) | (1 << f.EARR) | (1 << f.SKULL),
                  ),
                2,
                7,
              ) * s(qq.depth - q, -16, -9);
          KA <= 0 ||
            dA(w, f, qq, l(_A * 0.6, 0.05, 1), Uq(1, 0.72, KA), wA.pink, 16);
        }
        for (const _A of EA) _A.fur(_A.overHead ** 4);
        for (const _A of EA) _A.paw(_A.overHead);
      }
      function YV(w, H, rA, f, { hi: wA, coat: l }) {
        const Y = HA(rA.mouth.open, 0, 1.15),
          s = w.globalAlpha,
          o = (rA.ham || {}).nose || 0,
          n = f.decal(H, 0, -0.2, 0.4),
          q = f.smooth(n(0, 0).f, 0.05, 0.22);
        if (q <= 0) return;
        w.globalAlpha = s * q;
        const V = (c, a) => {
          const C = c.map((I) => n(I[0], I[1])).filter((I) => I.ok);
          C.length < 3 ||
            ((w.fillStyle = a),
            w.beginPath(),
            tq(
              w,
              C.map((I) => [I.u, I.v]),
            ),
            w.fill());
        };
        if (Y > 0.03) {
          const c = Uq(2, 6, aA(Vq(1, Y))),
            a = 10.5 * Y,
            C = -3.2;
          V(
            Array.from({ length: 24 }, (L, j) => {
              const EA = (j / 24) * uA,
                Z = $(EA);
              return [
                z(EA) * c * (Z > 0 ? 1 : 1 - 0.12 * Z * Z),
                C + Z * (Z > 0 ? 1.6 : a),
              ];
            }),
            l.mouth,
          );
          const I = 3.4 * Vq(1, Y * 1.5);
          V(
            [
              [-2.3, C + 1.4],
              [2.3, C + 1.4],
              [2, C - I],
              [-2, C - I],
            ],
            "#FFFFFF",
          );
        }
        V(
          Array.from({ length: 16 }, (c, a) => {
            const C = (a / 16) * uA,
              I = $(C);
            return [
              z(C) * (2.7 + 0.25 * o) * (I < 0 ? 1 + 0.45 * I : 1),
              0.7 * o + I * (I > 0 ? 1.5 : 2.1),
            ];
          }),
          l.nose,
        );
      }
      nV.addAnimal("hamster", {
        coats: {
          hamster: {
            label: "Golden hamster",
            fur: "#EDBB72",
            rim: "#D99F52",
            eye: "#FFF6E2",
            lid: "#5A3512",
            pupil: "#1D0D04",
            spin: [
              [255, 255, 255],
              [176, 112, 42],
            ],
            mouth: "#7A1E2A",
            cream: "#FFF3DC",
            pink: "#F2A79B",
            nose: "#D9695F",
          },
        },
        dim: {
          skull: Eq.skull,
          thigh: 9,
          shin: 8.5,
          upper: 10,
          fore: 10,
          tailN: 12,
          tailLen: Eq.tlen,
          tailR0: Eq.tr[0],
          tailR1: Eq.tr[1],
          eyeAz: 0.45,
          eyeEl: 0.16,
          eyeR: 5.7,
          eyeW: 1.5,
          spinEl: 0.92,
          spinR: 6.6,
          spokeL: 4.8,
          spokeW: 3.1,
        },
        head: Eq.head,
        headPull: 1,
        scale: 0.94,
        badge: [23, 52, 0.68],
        body: {
          pelvis: [Eq.bodyR + 2, Eq.bodyR + 2.5],
          mid: [Eq.bodyR + 1, Eq.bodyR + 1],
          chest: [Eq.bodyR - 1.5, Eq.bodyR - 1],
          neck: [Eq.bodyR - 2, Eq.bodyR - 0.5],
          front: [6.4, 5.4],
          back: [
            [8, 10],
            [6.6, 8],
          ],
          paw: 4.5,
          foot: [4.2, 6.4, 4.8],
        },
        earMelt: 3,
        earLoose: !0,
        word: "SQUEAK",
        mouth: !1,
        skull: Fq,
        ears: hV,
        pose: lV,
        paint: aq,
        face: YV,
      });
      const fA = (w, H, rA, f, wA) => (
          (w.tail.phase =
            1.5 *
            mq(H, rA, f, (f - rA) * 0.25) *
            NA.sin((wA * (H - rA)) / (f - rA))),
          w
        ),
        ZA = (w, H, rA) => {
          if (rA)
            for (const f in H) for (const wA in H[f]) w[f][wA] += H[f][wA] * rA;
          return w;
        },
        eq = (w, H) => {
          const rA = {};
          for (const f in w) {
            rA[f] = {};
            for (const wA in w[f]) rA[f][wA] = w[f][wA] - H[f][wA];
          }
          return rA;
        },
        CA = (w) => {
          const H = B.animal;
          B.animal = "cat";
          const rA = B.clips[w].pose(0);
          return ((B.animal = H), rA);
        },
        LA = (w) => (
          jA(w, {
            pelvis: { y: 2 },
            chest: { y: 6 },
            head: { y: 5, roll: -0.05 },
          }),
          Object.assign(w.legFL, { x: 5.4, y: 21, z: 20.5, curl: 0.4 }),
          Object.assign(w.legFR, { x: -5.4, y: 21, z: 20.5, curl: 0.4 }),
          w
        ),
        IA = (w, H, rA) => {
          const f = fA(rA(w), w, 0.08, 0.26, 5);
          return (
            w > 0.6 && fA(f, w, 0.76, 0.96, 6),
            (f.tail.wave =
              0.75 * mq(w, 0.36, 0.72, 0.08) * (0.85 + 0.15 * NA.cos(8 * w))),
            f
          );
        },
        UA = (w, H, rA) => {
          const f = fA(LA(rA(w)), w, 0.06, 0.34, 9);
          w > 0.5 && fA(f, w, 0.62, 0.94, 10);
          const wA = mq(w, 0.62, 0.94, 0.08) * NA.sin(5 * w),
            l = mq(w, 0.08, 0.36, 0.08);
          return (
            (f.legFL.y += 1.5 * wA),
            (f.legFR.y -= 1.5 * wA),
            (f.head.y += 1.5 * l),
            (f.head.pitch -= 7 * OA * l),
            f
          );
        },
        mA = (w, H, rA) => {
          const f = LA(rA(w)),
            wA = NA.sin(4 * w);
          return (
            (f.legFL.y += 0.8 * wA),
            (f.legFR.y += 0.8 * wA),
            (f.head.y += 0.5 * wA),
            fA(f, w, 0, 1, 16)
          );
        },
        lq = (w) => (
          Object.assign(w.pelvis, { x: 2, y: 22, z: -7 }),
          Object.assign(w.chest, { x: 0, y: 19, z: 3 }),
          Object.assign(w.head, {
            x: 3,
            y: 8,
            z: 7,
            yaw: 38 * OA,
            pitch: 20 * OA,
            roll: 8 * OA,
          }),
          Object.assign(w.legFL, { x: 12, z: 6, curl: 0 }),
          Object.assign(w.legFR, { x: -5, z: 9, curl: 0 }),
          (w.tail.ground = 0),
          Object.assign(w.legBL, { x: 11, z: 2 }),
          Object.assign(w.legBR, { x: -9, z: -6 }),
          w
        ),
        xq = (w, H, rA) => {
          const f = rA(w),
            wA = 0.5 - 0.5 * NA.cos(w);
          return (
            lq(f),
            (f.pelvis.y += 3 * wA),
            (f.chest.y += 3 * wA),
            (f.head.y += 1.2 * wA),
            f
          );
        },
        Mq = eq(lq(CA("sleep")), CA("sleep")),
        vq = eq(LA(CA("sit")), CA("sit")),
        pq = (w, H, rA) =>
          ZA(
            ZA(rA(w), vq, Iq(0.05, 0.24, w) * (1 - Iq(0.36, 0.56, w))),
            Mq,
            Iq(0.56, 0.9, w),
          ),
        oq = (w, H, rA) => ZA(rA(w), Mq, 1 - Iq(0.06, 0.32, w)),
        Hq = (w, H, rA) => {
          const f = rA(w);
          return (
            (f.pelvis.x += 1.2 * NA.cos(w - 0.31)),
            (f.pelvis.y += 1.6 * NA.cos(4 * w)),
            (f.chest.y += 1.6 * NA.cos(4 * w - 0.3)),
            (f.head.y -= 1.5),
            f
          );
        },
        jq = (w, H, rA) => {
          const f = rA(w),
            wA = 0.35;
          for (const Y of ["pelvis", "chest", "head"])
            for (const s of ["y", "z"])
              f[Y][s] = Uq(
                {
                  pelvis: { y: 27, z: -16.5 },
                  chest: { y: 26, z: 15 },
                  head: { y: 46, z: 29 },
                }[Y][s],
                f[Y][s],
                wA,
              );
          const l = 1.6 * NA.cos(4 * w);
          return (
            (f.pelvis.y += l),
            (f.chest.y += l),
            (f.head.y += 0.6 * l),
            (f.earL.pitch += 0.2),
            (f.earR.pitch += 0.2),
            f
          );
        },
        GA = (w) => Math.atan2($(w), z(w)),
        rV = (() => {
          const w = CA("idle"),
            H = LA(
              Jq(CA("sit"), {
                head: { x: 0, z: 13, yaw: 0, roll: 0, pitch: 6 * OA },
                legBL: { x: 13, z: 8 },
                legBR: { x: -13, z: 8 },
                tail: w.tail,
              }),
            ),
            rA = Jq(w, {
              pelvis: { y: 20 },
              chest: { y: 24 },
              head: { y: 44 },
            });
          return iq([
            [0, w],
            [0.06, rA],
            [0.2, H],
            [0.84, H],
            [1, w],
          ]);
        })(),
        aV = (w, H, rA) => {
          const f = rV(w),
            wA = rA(w),
            l = -0.9 * GA(H ?? -eA / 4),
            Y = mq(w, 0.2, 0.86, 0.08),
            s = (6 * (w - 0.2)) / 0.66;
          f.root.yaw = l * Iq(0.06, 0.2, w) * (1 - Iq(0.86, 0.98, w));
          const o =
            (QV(w, 0.13, 0.07) + QV(w, 0.92, 0.06)) * Vq(1, 0.35 + gA(l));
          ((f.root.y = 9 * o), (f.shadow.scale = 1 - 0.1 * o));
          for (const n of [1, -1]) {
            const q = n > 0 ? f.legFL : f.legFR,
              V = NA.sin(s + (n > 0 ? 0 : 0.08));
            ((q.x += n * (7.5 - 1.5 * V) * Y),
              (q.y += (10 + 6 * V) * Y),
              (q.z += (8 + 2 * V) * Y),
              (q.curl = Uq(q.curl, 0.3, Y)));
          }
          return (
            (f.head.pitch += (7 + 6 * NA.sin(s - 0.1)) * OA * Y),
            (f.head.roll = 5 * OA * Y * NA.sin(s / 2)),
            (f.head.y -= 1.5 * Y * NA.sin(s)),
            (f.eyes.happy = wA.eyes.happy),
            Object.assign(f.fx, wA.fx),
            f
          );
        },
        mV = Jq(CA("roll"), {
          root: { pivotY: 20.5, pitch: 0, y: 0 },
          pelvis: { y: 26, z: -2 },
          chest: { y: 26, z: 2 },
          head: { y: 20, z: 3, pitch: 20 * OA },
          earL: { pitch: 1.5, splay: 0 },
          earR: { pitch: 1.5, splay: 0 },
          shadow: { scale: 1 },
          legFL: { x: 7.5, y: 10, z: 11 },
          legFR: { x: -7.5, y: 10, z: 11 },
          legBL: { x: 10, y: 8, z: -3 },
          legBR: { x: -10, y: 8, z: -3 },
        }),
        $A = (w) => {
          const H = wV(mV);
          return ((H.root.pitch = uA * w), H);
        },
        MV = (w, H, rA) => {
          const f = rA(w),
            wA = Iq(0.5, 0.57, w) * (1 - Iq(0.86, 0.91, w));
          ((f.root.pivotY = 20.5 * Iq(0, 0.05, w) * (1 - Iq(0.95, 1, w))),
            (f.root.y *= 1 - wA),
            (f.tail.ground = 1 - wA));
          for (const l of ["legFL", "legFR", "legBL", "legBR"]) {
            const Y = f[l];
            ((Y.y = Y.y < 0 ? 0.45 * Y.y : Y.y),
              (Y.x *= 1 - 0.35 * wA),
              (Y.z *= 1 - 0.2 * wA));
          }
          return f;
        };
      ((B.own.hamster = {
        idle: IA,
        walk: Hq,
        run: jq,
        sit: UA,
        loading: mA,
        lieDown: pq,
        sleep: xq,
        wake: oq,
        purr360: aV,
        roll: $A,
        spinFall: MV,
      }),
        typeof module < "u" && (module.exports = JA.CatRig));
    })(typeof globalThis < "u" ? globalThis : window);
