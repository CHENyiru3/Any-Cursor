// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Dog animal pack — Brown Dog, Pug, and Dachshund geometries, coats, and custom gait/emote clips.
"use strict";
(function (JA) {
      "use strict";
      const Rq = typeof require < "u" && typeof module < "u",
        nV = JA.CatRig || (Rq ? require("./rig.js") : null),
        B = JA.CatClips || (Rq ? require("./clips.js") : null),
        {
          sin: $,
          cos: z,
          sqrt: aA,
          abs: rq,
          min: Vq,
          max: gA,
          atan2: eA,
          asin: vA,
          hypot: uA,
          PI: NA,
        } = Math,
        HA = [0, -1, 0],
        Uq = ["legFL", "legFR", "legBL", "legBR"],
        Iq = {
          F: [
            6.4,
            [
              [6.4, 0],
              [0.4, 0.2],
              [0.1, 10.3],
            ],
            [
              [-0.2, 5.2],
              [5, 4.7],
            ],
          ],
          A: [
            8.6,
            [
              [-0.2, 10.2],
              [4.4, -0.3],
              [8.7, 9.9],
            ],
            [
              [1.9, 6.7],
              [6.9, 6.3],
            ],
          ],
          R: [
            7,
            [
              [0.3, 10.3],
              [0.2, 0.1],
            ],
            [
              [-0.3, 0.3],
              [4.4, -0.2],
              [6.4, 2.4],
              [4.2, 5.1],
              [0.4, 5.5],
            ],
            [
              [2.9, 5.4],
              [7.1, 10.2],
            ],
          ],
        };
      function QV(s) {
        let o = 0,
          n = -1,
          q = 0,
          V;
        const c = (a) => {
          let C = z(a.yaw),
            I = $(a.yaw);
          ((V = o * C - q * I),
            (q = o * I + q * C),
            (o = V),
            (C = z(a.pitch)),
            (I = $(a.pitch)),
            (V = n * C + q * I),
            (q = -n * I + q * C),
            (n = V),
            (C = z(a.roll)),
            (I = $(a.roll)),
            (V = o * C + n * I),
            (n = -o * I + n * C),
            (o = V));
        };
        return (c(s.root), c(s.head), [o, n, q]);
      }
      const mq = (s, o, n, q, V, c) => ({ x: s, y: o, z: n, r: [q, V, c] }),
        wV = (s) => Math.max(0, Vq(1.1, (s.mouth && s.mouth.open) || 0)),
        Jq = (s, o) => {
          const n = gA(0, Vq(1, (o - 0.12) / 0.3)),
            q = 1 - gA(0, Vq(1, (s.fx.meow || 0) * 10));
          return n * n * (3 - 2 * n) * q;
        },
        jA = 24,
        iq = [],
        OA = [];
      for (let s = 0; s < jA; s++)
        (iq.push(z((s / jA) * 2 * NA)), OA.push($((s / jA) * 2 * NA)));
      function Eq(s, o, n, q, V = 1) {
        const c = s.headAxes.x,
          a = s.headAxes.y,
          C = s.headAxes.z,
          I = o.project(o.hp(s, n.x, n.y, n.z)),
          L = n.r || [n.hw, n.hh, n.th],
          j = z(n.a || 0),
          EA = $(n.a || 0),
          Z = z(n.b || 0),
          QA = $(n.b || 0);
        let FA = 0,
          Qq = 0,
          lA = 0;
        for (const [fq, bq, hq, Aq] of [
          [Z, QA, 0, L[0]],
          [-j * QA, j * Z, EA, L[1]],
          [EA * QA, -EA * Z, j, L[2]],
        ]) {
          const qq = c.x * fq + a.x * bq + C.x * hq,
            Gq = c.y * fq + a.y * bq + C.y * hq,
            KA = c.z * fq + a.z * bq + C.z * hq,
            hA = qq * Aq * V,
            kq = (KA * o.SE - Gq * o.CE) * Aq * V;
          ((FA += hA * hA), (Qq += hA * kq), (lA += kq * kq));
        }
        const _A = [],
          P = [],
          Zq = [];
        for (let fq = 0; fq < jA; fq++) {
          const bq = iq[fq],
            hq = OA[fq],
            Aq = FA * bq + Qq * hq,
            qq = Qq * bq + lA * hq,
            Gq = aA(Aq * bq + qq * hq) || 1e-6;
          (_A.push(I.x + Aq / Gq + q * bq),
            P.push(I.y + qq / Gq + q * hq),
            Zq.push(_A[fq] * bq + P[fq] * hq));
        }
        return { PX: _A, PY: P, H: Zq };
      }
      function XA(s, o, n) {
        const q = n.project(s),
          V = [],
          c = [],
          a = [];
        for (let C = 0; C < jA; C++)
          (V.push(q.x + o * iq[C]),
            c.push(q.y + o * OA[C]),
            a.push(V[C] * iq[C] + c[C] * OA[C]));
        return { PX: V, PY: c, H: a };
      }
      function tq(s, o) {
        for (let n = 0; n < gA(1, o.length - 1); n++) {
          const q = o[n],
            V = o[n + 1] || q;
          let c = q.H[jA - 1] >= V.H[jA - 1] ? q : V,
            a = c.PX[jA - 1],
            C = c.PY[jA - 1];
          for (let I = 0; I <= jA; I++) {
            const L = I % jA,
              j = q.H[L] >= V.H[L] ? q : V,
              EA = j.PX[L],
              Z = j.PY[L];
            (I
              ? s.quadraticCurveTo(a, C, (a + EA) / 2, (C + Z) / 2)
              : s.moveTo((a + EA) / 2, (C + Z) / 2),
              (a = EA),
              (C = Z));
          }
          s.closePath();
        }
      }
      const DA = (s, o, ...n) => {
        ((s.fillStyle = o), s.beginPath());
        for (const q of n) tq(s, q);
        s.fill();
      };
      function Bq(s, o, n, q, V, c, a, C) {
        const I = o.V(0, o.SE, o.CE),
          L = [q, V, c].map((Aq) => o.dot(Aq, I) / o.dot(Aq, Aq)),
          j = uA(...L),
          EA = L.map((Aq) => Aq / j),
          Z = uA(...a),
          QA = a.map((Aq) => Aq / Z),
          FA = rq(QA[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
          Qq = (Aq, qq) => [
            Aq[1] * qq[2] - Aq[2] * qq[1],
            Aq[2] * qq[0] - Aq[0] * qq[2],
            Aq[0] * qq[1] - Aq[1] * qq[0],
          ];
        let lA = Qq(QA, FA);
        {
          const Aq = uA(...lA);
          lA = lA.map((qq) => qq / Aq);
        }
        const _A = Qq(QA, lA),
          P = z(C),
          Zq = $(C),
          fq = [];
        let bq = QA[0] * EA[0] + QA[1] * EA[1] + QA[2] * EA[2] > 0;
        for (let Aq = 0; Aq < 28; Aq++) {
          const qq = $((Aq / 28) * 2 * NA) * Zq,
            Gq = z((Aq / 28) * 2 * NA) * Zq;
          let KA = [0, 1, 2].map(
            (kq) => QA[kq] * P + lA[kq] * Gq + _A[kq] * qq,
          );
          const hA = KA[0] * EA[0] + KA[1] * EA[1] + KA[2] * EA[2];
          if (hA > 0) bq = !0;
          else {
            KA = KA.map((tV, Kq) => tV - hA * EA[Kq]);
            const kq = uA(...KA) || 1;
            KA = KA.map((tV) => (tV / kq) * 1.05);
          }
          fq.push(
            o.project(
              o.V(
                n.x + q.x * KA[0] + V.x * KA[1] + c.x * KA[2],
                n.y + q.y * KA[0] + V.y * KA[1] + c.y * KA[2],
                n.z + q.z * KA[0] + V.z * KA[1] + c.z * KA[2],
              ),
            ),
          );
        }
        if (!bq) return ((fq.length = 0), fq);
        let hq = fq[27];
        return (
          s.moveTo((hq.x + fq[0].x) / 2, (hq.y + fq[0].y) / 2),
          fq.forEach((Aq, qq) => {
            const Gq = fq[(qq + 1) % 28];
            s.quadraticCurveTo(
              Aq.x,
              Aq.y,
              (Aq.x + Gq.x) / 2,
              (Aq.y + Gq.y) / 2,
            );
          }),
          s.closePath(),
          fq
        );
      }
      function dA(s, o) {
        const {
            HEAD: n,
            SK: q,
            BODY: V,
            EAR: c,
            UPPER: a,
            NOSE: C,
            CORNER: I,
            LIP: L,
            JAW: j,
            MARKS: EA,
            SICKLE: Z = 0,
            TIP: QA = !0,
            LOW: FA = 0,
            LONG: Qq = 0,
            SWIRL: lA,
            SOCKS: _A,
            MASK: P,
          } = o,
          Zq = 0.12;
        function fq(R, YA, TA, yA) {
          const sq = TA ? 17 : 8,
            kA = 20,
            zA = YA.g || HA,
            _q = (YA.floor == null ? 99 : YA.floor) - 2.6,
            Pq = 1.5 * (YA.splay || 0),
            Xq = 1.1 * (YA.pitch || 0);
          let Lq = zA[0] + R * (Pq + c.flare),
            bA = zA[1] - 0.25,
            zq = yA.clamp(zA[2], -0.8, 0.4) - Xq;
          {
            const AV = uA(Lq, bA, zq) || 1;
            ((Lq /= AV), (bA /= AV), (zq /= AV));
          }
          const Tq = [[R * c.x, c.y, c.z]];
          let sV = Tq[0][0],
            CV = Tq[0][1],
            BV = Tq[0][2];
          for (let AV = 1; AV <= kA; AV++) {
            const Yq = yA.smooth(AV / kA, 0, 0.45);
            let IV = R * 0.5 * (1 - Yq) + Lq * Yq,
              iV = -0.8 * (1 - Yq) + bA * Yq,
              cV = zq * Yq,
              yV = sV * zA[0] + CV * zA[1] + BV * zA[2] - _q;
            if (yV > -3) {
              const uV = yA.smooth(yV, -3, 0),
                gq = gA(0, IV * zA[0] + iV * zA[1] + cV * zA[2]) * uV;
              ((IV += R * 0.35 * uV - gq * zA[0]),
                (iV -= gq * zA[1]),
                (cV -= gq * zA[2]));
            }
            const qV = c.len / kA / (uA(IV, iV, cV) || 1);
            ((sV += IV * qV),
              (CV += iV * qV),
              (BV += cV * qV),
              (yV = sV * zA[0] + CV * zA[1] + BV * zA[2] - _q),
              yV > 0 &&
                ((sV -= yV * zA[0]), (CV -= yV * zA[1]), (BV -= yV * zA[2])));
            const xV = uA(
              sV / (q[0] + 1.6),
              CV / (q[1] + 1.6),
              BV / (q[2] + 1.6),
            );
            (xV < 1 && ((sV /= xV), (CV /= xV), (BV /= xV)),
              Tq.push([sV, CV, BV]));
          }
          for (let AV = 0; AV < 14; AV++)
            for (let Yq = 1, IV = Tq[0]; Yq < kA; Yq++) {
              const iV = Tq[Yq],
                cV = Tq[Yq + 1];
              ((Tq[Yq] = [
                (IV[0] + 2 * iV[0] + cV[0]) / 4,
                (IV[1] + 2 * iV[1] + cV[1]) / 4,
                (IV[2] + 2 * iV[2] + cV[2]) / 4,
              ]),
                (IV = iV));
            }
          const DV = [];
          for (let AV = 0; AV < sq; AV++) {
            const Yq = 1 - AV / (sq - 1),
              IV = Vq(kA - 1, Math.floor(Yq * kA)),
              iV = Yq * kA - IV,
              cV = Tq[IV],
              yV = Tq[IV + 1],
              qV = Tq[gA(0, IV - 1)],
              xV = Tq[Vq(kA, IV + 2)];
            let uV = xV[0] - qV[0],
              gq = xV[1] - qV[1],
              wq = xV[2] - qV[2];
            const $q = uA(uV, gq, wq) || 1;
            ((uV /= $q), (gq /= $q), (wq /= $q));
            const e = Yq * 4,
              r = Vq(3, Math.floor(e)),
              y = (F) => yA.mix(F[r], F[r + 1], yA.smooth(e - r, 0, 1));
            DV.push({
              x: cV[0] + (yV[0] - cV[0]) * iV,
              y: cV[1] + (yV[1] - cV[1]) * iV,
              z: cV[2] + (yV[2] - cV[2]) * iV,
              hw: y(c.thick),
              hh: 3.6,
              th: y(c.wide),
              a: vA(yA.clamp(-wq, -0.96, 0.96)),
              b: eA(uV, -gq),
            });
          }
          return DV;
        }
        function bq(R) {
          const YA = 0.95 * R,
            TA = z(YA),
            yA = $(YA),
            { hy: sq, hz: kA, y: zA, z: _q, r: Pq } = j;
          return [
            a[1],
            mq(0, sq + zA * TA - _q * yA, kA + zA * yA + _q * TA, Pq, 3.5, 5),
          ];
        }
        function hq(R, YA) {
          const TA = bq(R)[1];
          return [
            mq(0, TA.y + 2.2, TA.z - 3, 4.4, 2, 4),
            mq(0, TA.y + 1.4 - 0.6 * YA, TA.z + 3.4, 4.5, 1.9, 2.6),
            mq(0, TA.y - 1 - 5.6 * YA, TA.z + 3.6 + 1.5 * YA, 4.1, 2.6, 1.7),
          ];
        }
        function Aq(R) {
          const YA = bq(R)[1];
          return [I, L, mq(0, YA.y + 2.7, YA.z + 0.2, j.lip, 1.8, 3.8), I];
        }
        function qq(R) {
          const YA = wV(R),
            TA = [a, [a[2], C]];
          if (YA > 0.02) {
            const yA = bq(YA),
              sq = Jq(R, YA);
            (TA.push(yA, Aq(YA)), sq > 0.02 && TA.push(hq(YA, sq).slice(1)));
          }
          return TA;
        }
        function Gq(R, YA, TA, yA, sq, kA) {
          const zA = YA.headAxes.x,
            _q = YA.headAxes.y,
            Pq = YA.headAxes.z,
            Xq = (bA, zq) => TA.V(bA.x * zq, bA.y * zq, bA.z * zq),
            Lq = [];
          ((R.fillStyle = yA.tan), R.beginPath());
          for (const [bA, zq, Tq] of EA)
            for (const sV of bA ? [1, -1] : [1])
              Lq.push(
                ...Bq(
                  R,
                  TA,
                  YA.head,
                  Xq(zA, q[0]),
                  Xq(_q, q[1]),
                  Xq(Pq, q[2]),
                  [sV * $(bA) * z(zq), $(zq), z(bA) * z(zq)],
                  Tq,
                ).filter((CV, BV) => BV % 4 === 0),
              );
          (R.fill(),
            Lq.forEach((bA) => {
              bA.depth += 1.5;
            }),
            sq(Lq, kA));
        }
        function KA(R, YA, TA, yA, sq, kA) {
          const zA = YA.tail,
            _q = TA.DIM.tailN,
            Pq = [],
            Xq = TA.nrm(TA.cross(TA.sub(zA[1], zA[0]), TA.sub(zA[4], zA[3]))),
            Lq = 1.5 * TA.smooth(rq(Xq.y * TA.SE + Xq.z * TA.CE), 0.2, 0.5);
          if (!(Lq < 0.1)) {
            for (let bA = lA; bA < _q; bA++) {
              const zq = TA.sub(zA[bA], zA[bA - 1]),
                Tq = TA.sub(zA[bA + 1], zA[bA]),
                sV = TA.sub(Tq, zq),
                CV = uA(sV.x, sV.y, sV.z) || 1,
                BV =
                  TA.mix(TA.DIM.tailR0, TA.DIM.tailR1, Math.pow(bA / _q, 0.9)) *
                  TA.mix(0.4, 0.95, bA / _q);
              Pq.push(
                TA.project(
                  TA.V(
                    zA[bA].x + (sV.x / CV) * BV,
                    zA[bA].y + (sV.y / CV) * BV,
                    zA[bA].z + (sV.z / CV) * BV,
                  ),
                ),
              );
            }
            ((R.strokeStyle = yA.rim),
              (R.lineWidth = Lq),
              (R.lineCap = R.lineJoin = "round"),
              R.beginPath(),
              R.moveTo(Pq[0].x, Pq[0].y));
            for (let bA = 1; bA < Pq.length - 1; bA++)
              R.quadraticCurveTo(
                Pq[bA].x,
                Pq[bA].y,
                (Pq[bA].x + Pq[bA + 1].x) / 2,
                (Pq[bA].y + Pq[bA + 1].y) / 2,
              );
            (R.stroke(),
              Pq.forEach((bA) => {
                bA.depth += 8;
              }),
              sq(Pq, [TA.BODY, 1, 2, 3, 4]),
              !kA &&
                Pq.some(
                  (bA) => TA.depthAt(bA.x, bA.y, 1 << TA.SKULL) > bA.depth,
                ) &&
                DA(R, yA.fur, [Eq(YA, TA, mq(0, 0, 0, ...q), 1.2)]));
          }
        }
        function hA(R, YA, TA, yA, sq) {
          const kA = (Xq, Lq) => {
              const bA = TA.sub(Xq, Lq);
              return (
                (bA.y * TA.SE + bA.z * TA.CE) / (uA(bA.x, bA.y, bA.z) || 1)
              );
            },
            zA = kA(YA.chest, YA.pelvis),
            _q = kA(YA.legFL.hip, YA.legFR.hip);
          kq.map((Xq, Lq) => {
            const bA = YA[Xq],
              zq = gA(0, Lq < 2 ? -zA : zA) + gA(0, Lq % 2 ? _q : -_q),
              Tq = 1 - TA.smooth(zq, 0.68, 0.86),
              sV = TA.project(bA.paw);
            return (
              (sV.depth += 12),
              {
                i: Lq,
                q: sV,
                w: Tq,
                foot: (BV) => [
                  XA(TA.lerpV(bA.paw, bA.knee, _A), 6.6 * Tq + BV, TA),
                  XA(bA.paw, 7.2 * Tq + BV, TA),
                  XA(bA.foot, 7 * Tq + BV, TA),
                ],
              }
            );
          })
            .sort((Xq, Lq) => Xq.q.depth - Lq.q.depth)
            .forEach(({ i: Xq, q: Lq, w: bA, foot: zq }) => {
              bA < 0.05 ||
                (DA(R, yA.fur, zq(1.3 * bA)),
                DA(R, yA.tan, zq(0)),
                sq(
                  [Lq],
                  [TA.BODY, 1, 2, 3, 4].filter((Tq) => Tq !== Xq + 1),
                ));
            });
        }
        const kq = ["legFL", "legFR", "legBL", "legBR"];
        function tV(R, YA, TA, yA, sq) {
          const kA = sq.coat,
            zA = wV(TA),
            _q = yA.V(0, yA.SE, yA.CE),
            Pq = yA.up(YA),
            Xq = 511,
            Lq = (...gq) => gq.reduce((wq, $q) => wq & ~(1 << $q), Xq),
            bA = (gq, wq = 0.5, $q = 1) => Eq(YA, yA, gq, wq, $q),
            zq = (gq) => {
              if (gq === yA.TAIL)
                return YA.tail.map((A, i) =>
                  XA(
                    A,
                    yA.mix(
                      yA.DIM.tailR0,
                      yA.DIM.tailR1,
                      Math.pow(i / yA.DIM.tailN, 0.9),
                    ),
                    yA,
                  ),
                );
              if (gq === yA.BODY)
                return [0, 0.25, 0.5, 0.75, 1].map((A) => {
                  const i = (1 - A) * (1 - A),
                    h = 2 * A * (1 - A),
                    g = A * A,
                    E = (S) => yA.mix(V[S][0], V[S][1], Pq);
                  return XA(
                    yA.spine(YA, A),
                    (i * E("pelvis") + h * E("mid") + g * E("chest")) * 0.96,
                    yA,
                  );
                });
              const wq = YA[kq[gq - 1]],
                $q = yA.lerpV(wq.hip, wq._front ? YA.chest : YA.pelvis, 0.22),
                e = (A) => wq.knee[A] * 1.7 - (wq.hip[A] + wq.paw[A]) * 0.35,
                r = yA.V(e("x"), e("y"), e("z")),
                y = nV.ANIMALS[s].body,
                F = wq._front ? y.front[0] : yA.mix(...y.back[0], Pq),
                K = wq._front ? y.front[1] : yA.mix(...y.back[1], Pq);
              return [0, 0.25, 0.5, 0.75, 1]
                .map((A) =>
                  XA(
                    yA.bez($q, r, wq.paw, A),
                    (1 - A) * (1 - A) * F + 2 * A * (1 - A) * K + A * A * y.paw,
                    yA,
                  ),
                )
                .concat([XA(wq.foot, 5, yA)]);
            },
            Tq = (gq, wq) => {
              const $q = Lq(...wq);
              let e = wq.slice(),
                r = [];
              for (const y of gq)
                if (e.length && yA.depthAt(y.x, y.y, $q) > y.depth + 1)
                  for (const F of e.slice())
                    yA.depthAt(y.x, y.y, Lq(F)) > y.depth + 1 &&
                      (r.push(F), (e = e.filter((K) => K !== F)));
              r.length && DA(R, kA.fur, ...r.map(zq));
            },
            sV = [yA.BODY, 1, 2, 3, 4, yA.TAIL],
            CV = (gq) => {
              const wq = yA.mix(0.74, 1, yA.smooth(-gq, -Zq, 0.38 - Zq));
              gq < Zq && DA(R, kA.fur, [bA(mq(0, 0, 0, ...q), 0, wq)]);
            },
            BV = () => {
              if (!QA) return;
              const gq = YA.tail,
                wq = yA.DIM.tailN,
                $q = yA.project(gq[wq]);
              if (yA.depthAt($q.x, $q.y, 1 << yA.TAIL) > $q.depth + 14) return;
              const e = [0.72, 0.8, 0.88, 0.94, 1].map((r) => {
                const y = Vq(wq - 1, Math.floor(r * wq));
                return yA.lerpV(gq[y], gq[y + 1], r * wq - y);
              });
              (DA(
                R,
                kA.tan,
                e.map((r, y) => XA(r, 4.6 + (0.4 * (y + 1)) / 5, yA)),
              ),
                Tq(e.map(yA.project), [yA.BODY, 1, 2, 3, 4]),
                e.some((r) => {
                  const y = yA.project(r);
                  return yA.depthAt(y.x, y.y, Lq(yA.SKULL)) > y.depth;
                }) && DA(R, kA.fur, [bA(mq(0, 0, 0, ...q), 1.2)]));
            },
            DV =
              YA.tail[yA.DIM.tailN].z * yA.CE +
                YA.tail[yA.DIM.tailN].y * yA.SE >
              YA.head.z * yA.CE + YA.head.y * yA.SE;
          (DV || BV(), lA && !DV && KA(R, YA, yA, kA, Tq, !1));
          const AV = [1, -1]
              .map((gq) => {
                const wq = fq(gq, gq > 0 ? TA.earL : TA.earR, sq.hi, yA),
                  $q = YA.headAxes,
                  e = (wq.length >> 1) + 1;
                let r = 0,
                  y = 0,
                  F = 0;
                for (let A = 0; A < e; A++)
                  ((r += wq[A].x / q[0]),
                    (y += wq[A].y / q[1]),
                    (F += wq[A].z / q[2]));
                const K =
                  yA.dot(
                    yA.V(
                      $q.x.x * r + $q.y.x * y + $q.z.x * F,
                      $q.x.y * r + $q.y.y * y + $q.z.y * F,
                      $q.x.z * r + $q.y.z * y + $q.z.z * F,
                    ),
                    _q,
                  ) /
                  n /
                  (uA(r, y, F) || 1);
                return { L: wq, f: K };
              })
              .sort((gq, wq) => gq.f - wq.f),
            Yq = (gq) =>
              kA.ear &&
              DA(
                R,
                kA.ear,
                gq.L.map((wq) => bA(wq, 0.6)),
              ),
            IV = (gq) => {
              if (!kA.ear) return;
              const wq = [],
                $q = YA.headAxes.z;
              (gq.L.forEach((e, r) => {
                if (r % 2 === 0)
                  for (const y of [-0.75, 0, 0.75]) {
                    const F = yA.project(
                      yA.add(yA.hp(YA, e.x, e.y, e.z), $q, e.th * y),
                    );
                    ((F.depth += 2), wq.push(F));
                  }
              }),
                Tq(wq, sV));
            },
            iV = yA.dot(YA.headAxes.z, _q) / n,
            cV = zA > 0.02 ? bq(zA) : null,
            yV = cV ? Jq(TA, zA) : 0,
            qV = () => {
              const gq = [];
              if (
                (cV &&
                  (gq.push([kA.tan, cV], [kA.mouth, Aq(zA)]),
                  yV > 0.02 && gq.push([kA.tongue, hq(zA, yV)])),
                gq.push([kA.tan, a.slice(1)], [kA.nose, [C]]),
                iV < -0.1)
              ) {
                const wq = gq.pop(),
                  $q = gq[2] && gq[2][0] === kA.tongue ? gq.splice(2, 1) : [];
                gq.unshift(wq, ...$q);
              }
              _A &&
                DA(
                  R,
                  kA.fur,
                  a.slice(1).map((wq) => bA(wq, 2.2)),
                  ...(cV ? [[bA(cV, 2.2)]] : []),
                );
              for (const [wq, $q] of gq)
                DA(
                  R,
                  wq,
                  $q.map((e) => bA(e, wq === kA.tan ? 0.7 : 0.2)),
                );
            },
            xV = () =>
              Tq(
                a
                  .slice(1)
                  .concat(C)
                  .map((gq) => {
                    const wq = yA.project(yA.hp(YA, gq.x, gq.y, gq.z));
                    return ((wq.depth += gq.r[2] * 0.6), wq);
                  }),
                sV,
              ),
            uV = () => {
              P &&
                iV < 0.3 &&
                DA(R, kA.fur, [
                  bA(
                    mq(0, 0, 0, ...q),
                    0,
                    yA.mix(0.05, 1, yA.smooth(-iV, -0.3, 0.12)),
                  ),
                ]);
            };
          iV < 0 && (qV(), P ? uV() : CV(iV));
          for (const gq of AV) gq.f < Zq && (Yq(gq), IV(gq), CV(gq.f));
          (_A && hA(R, YA, yA, kA, Tq),
            EA && Gq(R, YA, yA, kA, Tq, sV),
            iV >= 0 && (qV(), uV()),
            xV());
          for (const gq of AV)
            gq.f >= Zq &&
              (kA.ear === kA.tan &&
                DA(
                  R,
                  kA.fur,
                  gq.L.map((wq) => bA(wq, 2.4)),
                ),
              Yq(gq),
              IV(gq));
          (DV && BV(), lA && DV && KA(R, YA, yA, kA, Tq, !0));
        }
        function Kq(R) {
          const YA = gA(0, Vq(1, (R.pelvis.y - 12) / 10)),
            TA = YA * YA * (3 - 2 * YA),
            yA = (sq, kA) =>
              Object.assign({}, sq, { y: sq.y - FA * TA, z: sq.z + kA * TA });
          return Object.assign({}, R, {
            pelvis: yA(R.pelvis, -Qq),
            chest: yA(R.chest, Qq),
            head: yA(R.head, Qq),
          });
        }
        function SV(R, YA) {
          for (const DV in Iq) YA.LETTERS[DV] || (YA.LETTERS[DV] = Iq[DV]);
          FA && (R = Kq(R));
          const TA = Object.assign({}, R),
            yA = QV(R),
            sq = R.tail,
            kA = gA(0, Vq(1, (sq.lift - 0.2) / 0.5)),
            zA = R.root,
            _q = zA.squash || 1,
            Pq = zA.pivotY || 0,
            Xq = 1 / aA(_q),
            Lq = (DV, AV, Yq) =>
              (DV * Xq * $(zA.roll) + (AV * _q - Pq) * z(zA.roll)) *
                z(zA.pitch) -
              Yq * Xq * $(zA.pitch) +
              Pq,
            bA = R.pelvis,
            zq = R.chest,
            Tq = R.head,
            sV = nV.ANIMALS[s].headPull,
            CV = gA(0, 8 - Vq(Lq(bA.x, bA.y, bA.z), Lq(zq.x, zq.y, zq.z))),
            BV =
              gA(
                Lq(
                  YA.mix(zq.x, Tq.x, sV),
                  YA.mix(zq.y, Tq.y, sV),
                  YA.mix(zq.z, Tq.z, sV),
                ) + CV,
                uA(yA[0] * q[0], yA[1] * q[1], yA[2] * q[2]) * n,
              ) / n;
          return (
            (TA.earL = Object.assign({}, R.earL, { g: yA, floor: BV })),
            (TA.earR = Object.assign({}, R.earR, { g: yA, floor: BV })),
            (TA.tail = Object.assign({}, sq, { curlUp: sq.curlUp + Z * kA })),
            TA
          );
        }
        return {
          kind: "dog",
          head: n,
          mouth: !1,
          ears: fq,
          skull: qq,
          paint: tV,
          pose: SV,
          body: V,
          dim: Object.assign({ skull: q }, o.dim),
          earLoose: !0,
          earMelt: 3,
        };
      }
      const yq = {
        eye: "#FFE9C6",
        lid: "#2B1509",
        pupil: "#1D0D04",
        mouth: "#701B27",
        tongue: "#F08C91",
        nose: "#17100D",
      };
      if (
        (nV.addAnimal(
          "dog",
          Object.assign(
            dA("dog", {
              HEAD: 0.88,
              SK: [25.2, 21.3, 21],
              BODY: {
                pelvis: [14.2, 18.4],
                mid: [13.6, 18.4],
                chest: [15.6, 17.4],
                neck: [11.6, 13.4],
              },
              SICKLE: 0.45,
              EAR: {
                x: 18.6,
                y: 12.6,
                z: -3,
                len: 27.5,
                flare: 0.16,
                thick: [2.6, 3.5, 4.1, 3.9, 3],
                wide: [6.6, 8.4, 9, 8.5, 5.4],
              },
              UPPER: [
                mq(0, -6.8, 11, 13, 8.4, 9),
                mq(0, -7.2, 20.5, 10.6, 7.6, 8),
                mq(0, -7.4, 27.8, 8.8, 6.4, 6.4),
              ],
              NOSE: mq(0, -3.6, 32.2, 4.4, 3.4, 3.1),
              CORNER: mq(0, -9.2, 18, 5.4, 1.6, 2.6),
              LIP: mq(0, -9.6, 27, 6.9, 2.8, 5),
              JAW: { hy: -8.5, hz: 11, y: -2, z: 14, r: 7.4, lip: 5.6 },
              dim: {
                tailLen: 36,
                tailR0: 5.3,
                tailR1: 3.3,
                eyeAz: 0.44,
                eyeEl: 0.24,
                eyeR: 5.3,
                spinEl: 1.14,
                spinR: 7,
              },
            }),
            {
              scale: 1,
              badge: [25, 55.5, 0.66],
              word: "WOOF",
              coats: {
                dog: Object.assign({}, yq, {
                  label: "Brown dog",
                  fur: "#93603C",
                  rim: "#56331E",
                  ear: "#56331E",
                  tan: "#EFCB99",
                  spin: [
                    [255, 255, 255],
                    [84, 48, 25],
                  ],
                }),
              },
            },
          ),
        ),
        nV.addAnimal(
          "pug",
          Object.assign(
            dA("pug", {
              HEAD: 0.95,
              SK: [27, 20.8, 19.6],
              BODY: {
                pelvis: [14, 19],
                mid: [14.8, 19.4],
                chest: [17, 18.8],
                neck: [13.6, 15.4],
              },
              TIP: 0,
              LOW: 3,
              SWIRL: 2,
              MASK: !0,
              EAR: {
                x: 20,
                y: 14.6,
                z: -1,
                len: 14,
                flare: 0.45,
                thick: [2.4, 3, 3.2, 3, 2.4],
                wide: [6, 7, 6.6, 5.4, 3.2],
              },
              UPPER: [
                mq(0, -5.8, 9, 13.6, 9, 8.5),
                mq(0, -6.8, 11.8, 15.4, 9.4, 8.6),
                mq(0, -7, 19.6, 11.4, 8, 6.2),
              ],
              NOSE: mq(0, -1.6, 24.8, 4.4, 3, 2.4),
              CORNER: mq(0, -9.6, 13, 6, 1.6, 2.6),
              LIP: mq(0, -9.8, 18.8, 8.4, 2.6, 5),
              JAW: { hy: -9, hz: 6, y: -2, z: 12.4, r: 8.8, lip: 6.8 },
              dim: {
                tailLen: 45,
                tailR0: 5.5,
                tailR1: 5,
                eyeAz: 0.55,
                eyeEl: 0.17,
                eyeR: 5.8,
                spinEl: 1.12,
                spinR: 7,
              },
            }),
            {
              scale: 0.95,
              badge: [25, 55.5, 0.66],
              word: "ARF",
              coats: {
                pug: Object.assign({}, yq, {
                  label: "Pug",
                  fur: "#D8C2A0",
                  rim: "#46362F",
                  tan: "#46362F",
                  ear: "#46362F",
                  mouth: "#B4384A",
                  nose: "#120C0B",
                  spin: [
                    [255, 255, 255],
                    [128, 102, 68],
                  ],
                }),
              },
            },
          ),
        ),
        nV.addAnimal(
          "dachshund",
          Object.assign(
            dA("dachshund", {
              HEAD: 0.8,
              SK: [22.2, 19.4, 21.6],
              BODY: {
                pelvis: [12, 16.4],
                mid: [11.6, 16.4],
                chest: [13.4, 15.6],
                neck: [10, 12],
              },
              TIP: 0,
              LOW: 10,
              LONG: 8,
              MARKS: [[0.34, 0.64, 0.18]],
              SOCKS: 0.2,
              EAR: {
                x: 17,
                y: 11.4,
                z: -4,
                len: 31,
                flare: 0.12,
                thick: [2.6, 3.4, 4, 3.8, 3],
                wide: [6, 7.6, 9, 9, 6],
              },
              UPPER: [
                mq(0, -5.8, 11, 11, 8, 9),
                mq(0, -6.8, 25, 8.4, 6.6, 9),
                mq(0, -7.4, 38, 6.6, 5.2, 6),
              ],
              NOSE: mq(0, -4.4, 42.4, 3.9, 3.1, 2.8),
              CORNER: mq(0, -8.6, 21, 4.4, 1.6, 2.6),
              LIP: mq(0, -9, 36, 5.4, 2.4, 5),
              JAW: { hy: -8, hz: 12, y: -2, z: 22, r: 5.8, lip: 4.3 },
              dim: {
                tailLen: 40,
                tailR0: 4.2,
                tailR1: 1.9,
                eyeAz: 0.44,
                eyeEl: 0.26,
                eyeR: 4.9,
                spinEl: 1.14,
                spinR: 6.6,
              },
            }),
            {
              scale: 1,
              badge: [25, 55.5, 0.66],
              word: "WOOF",
              coats: {
                dachshund: Object.assign({}, yq, {
                  label: "Dachshund",
                  lid: "#F0CB98",
                  fur: "#2D221E",
                  rim: "#584336",
                  ear: "#584336",
                  tan: "#CB8742",
                  spin: [
                    [255, 255, 255],
                    [90, 76, 70],
                  ],
                }),
              },
            },
          ),
        ),
        !B)
      )
        return;
      const {
          sin: pA,
          cos: Wq,
          clamp: EV,
          mix: Fq,
          ss: Oq,
          frac: hV,
          bump: VV,
          win: lV,
          clone: dq,
          over: aq,
          seq: YV,
          DEG: fA,
          TAU: ZA,
        } = B.tools,
        eq = B.clips,
        CA = (() => {
          const s = B.animal;
          B.animal = "cat";
          const o = [eq.idle.pose(0), eq.sit.pose(0)];
          return ((B.animal = s), o);
        })(),
        LA = CA[0],
        IA = CA[1],
        UA = (s, o, n, q) => {
          ((s.tail.side += q * pA(n * o)),
            (s.tail.curlSide += q * 1.1 * (pA(n * o - 0.16) + pA(0.16))));
        },
        mA = (s, o, n, q) => {
          s.mouth.open = gA(s.mouth.open, o * (0.5 + 0.1 * pA(q * n)));
        },
        lq = (s, o, n, q = 0) => {
          ((s.earL.splay += o),
            (s.earR.splay += n),
            (s.earL.pitch += q),
            (s.earR.pitch += q));
        },
        xq = { legFL: 0, legBR: 0.04, legFR: 0.5, legBL: 0.54 };
      function Mq(s, o, n, q, V, c) {
        for (const a in xq) {
          const C = hV(o / n - xq[a]),
            I = s[a];
          let L,
            j = 0,
            EA = 0;
          if (C < q) L = n * (q / 2 - C);
          else {
            const FA = (C - q) / (1 - q);
            ((L = n * q * (Oq(0, 1, FA) - 0.5)),
              (j = $(NA * FA)),
              (EA = j * j));
          }
          L *= c;
          const Z = I.x,
            QA = I.z;
          ((I.x = Z * z(L) + QA * $(L)),
            (I.z = QA * z(L) - Z * $(L)),
            (I.y += V * c * j),
            (I.curl = gA(I.curl, 0.9 * c * EA)));
        }
      }
      function vq(s, o, n, q, V) {
        if (o <= n || o >= q) return;
        const c = (o - n) / (q - n),
          a = Math.pow($(NA * c), 1.2),
          C = pA(V * c),
          I = pA(V * c - 0.17);
        ((s.head.roll += 17 * fA * a * C),
          (s.head.yaw += 14 * fA * a * C),
          (s.chest.roll += 6 * fA * a * pA(V * c - 0.1)),
          (s.pelvis.roll += 5 * fA * a * pA(V * c - 0.22)),
          lq(s, a * (0.55 - 0.5 * I), a * (0.55 + 0.5 * I)),
          (s.tail.side -= 0.3 * a * pA(V * c - 0.3)),
          (s.eyes.open *= 1 - 0.95 * Oq(0, 0.2, c) * (1 - Oq(0.8, 1, c))));
      }
      const pq = aq(LA, {
        pelvis: { x: 0, y: 11.5, z: -15, roll: 0 },
        chest: { x: 0, y: 12, z: 6, roll: 0 },
        head: {
          x: 3,
          y: 21.8,
          z: 21,
          yaw: 20 * fA,
          pitch: 9 * fA,
          roll: 7 * fA,
        },
        earL: { pitch: 0, splay: 0 },
        earR: { pitch: 0, splay: 0 },
        legFL: { x: 13, y: 0, z: 45, curl: 0 },
        legFR: { x: -9, y: 0, z: 43, curl: 0 },
        legBL: { x: 21, y: 0, z: -9, curl: 0 },
        legBR: { x: -20, y: 0, z: -10, curl: 0 },
        tail: { lift: -8 * fA, side: 66 * fA, curlUp: 0, curlSide: 62 * fA },
        eyes: { open: 0 },
        shadow: { scale: 1.05 },
      });
      function oq(s) {
        const o = dq(pq),
          n = 0.5 - 0.5 * Wq(s);
        ((o.root.squash = 1 + 0.035 * n),
          (o.chest.y += 1.4 * n),
          (o.pelvis.y += n),
          (o.head.y += 0.6 * (0.5 - 0.5 * Wq(s - 0.08))));
        const q = VV(s, 0.7, 0.03) + 0.7 * VV(s, 0.77, 0.03);
        return (
          (o.earL.splay += 0.25 * q),
          (o.tail.curlSide += 16 * fA * q),
          (o.fx.zzz = 1),
          (o.fx.phase = s),
          o
        );
      }
      const Hq = oq(0),
        jq = (() => {
          const s = aq(IA, { head: { pitch: 3 * fA } }),
            o = aq(LA, {
              pelvis: { y: 21, z: -14 },
              chest: { y: 21, z: 11 },
              head: { y: 38, z: 21, yaw: 16 * fA, pitch: 17 * fA },
              tail: { lift: 34 * fA, curlUp: 40 * fA },
            }),
            n = aq(Hq, {
              pelvis: { y: 13 },
              chest: { y: 13.5, z: 6 },
              head: {
                x: 1,
                y: 33,
                z: 23,
                yaw: 12 * fA,
                pitch: 4 * fA,
                roll: 2 * fA,
              },
              eyes: { open: 0.6 },
              fx: { zzz: 0 },
            }),
            q = aq(Hq, {
              root: { squash: 0.95 },
              head: { y: 20.5 },
              fx: { zzz: 0 },
            });
          return YV(
            [
              [0, LA],
              [0.15, s],
              [0.19, s],
              [0.29, o],
              [0.6, o],
              [0.75, n],
              [0.81, aq(n, { head: { y: 32 } })],
              [0.92, q],
              [1, Hq],
            ],
            { tail: 0.03, earL: 0.02, earR: 0.02, head: 0.015 },
          );
        })();
      function GA(s) {
        const o = jq(s),
          n = Oq(0.22, 0.68, s) * 0.45 + EV((s - 0.22) / 0.46) * 0.55,
          q = ZA * n,
          V = lV(s, 0.21, 0.69, 0.08);
        ((o.root.yaw = q), Mq(o, q, ZA / 4, 0.56, 8, V));
        const c = (q / ZA) * 4;
        return (
          (o.chest.y += 1.2 * V * Wq(2 * c)),
          (o.pelvis.y += 1.1 * V * Wq(2 * c - 0.2)),
          (o.head.y += 1.5 * V * Wq(2 * c - 0.15)),
          (o.pelvis.roll += 4 * fA * V * pA(c)),
          lq(
            o,
            0.12 * V * (1 + Wq(2 * c - 0.3)),
            0.12 * V * (1 + Wq(2 * c - 0.3)),
          ),
          lq(o, 0.35 * VV(s, 0.91, 0.06), 0.35 * VV(s, 0.91, 0.06)),
          (o.tail.side += 0.3 * lV(s, 0.02, 0.26, 0.06) * pA(s * 14)),
          (o.fx.zzz = Oq(0.93, 1, s)),
          (o.fx.phase = 0),
          o
        );
      }
      const rV = (() => {
        const s = aq(Hq, {
            head: { y: 30, z: 25, yaw: 10 * fA, pitch: 2 * fA, roll: 8 * fA },
            eyes: { open: 0.6 },
            fx: { zzz: 0 },
          }),
          o = aq(LA, {
            pelvis: { y: 22, z: -15 },
            chest: { y: 17, z: 7 },
            head: { y: 37, z: 20, pitch: 4 * fA },
            legFL: { z: 24 },
            legFR: { z: 24 },
            eyes: { open: 0.7 },
          }),
          n = aq(LA, {
            pelvis: { y: 32, z: -18 },
            chest: { y: 13, z: 7 },
            head: { y: 30, z: 20, pitch: -8 * fA },
            legFL: { x: 11, z: 38 },
            legFR: { x: -11, z: 38 },
            legBL: { x: 11, z: -18 },
            legBR: { x: -11, z: -18 },
            tail: { lift: 70 * fA },
            eyes: { open: 0 },
          }),
          q = aq(n, {
            pelvis: { y: 33.5, z: -19 },
            chest: { y: 11.5 },
            head: { y: 28.5, pitch: -15 * fA },
            legFL: { z: 40 },
            legFR: { z: 40 },
            mouth: { open: 0.75 },
          }),
          V = aq(LA, {
            chest: { y: 30.5, z: 15 },
            head: { y: 54, z: 24 },
            eyes: { open: 0.8 },
          });
        return YV(
          [
            [0, Hq],
            [0.13, s],
            [0.2, aq(s, { head: { y: 31, roll: -4 * fA } })],
            [0.34, o],
            [0.46, n],
            [0.59, q],
            [0.72, V],
            [0.92, LA],
            [1, LA],
          ],
          { tail: 0.03, earL: 0.02, earR: 0.02 },
        );
      })();
      function aV(s) {
        const o = rV(s);
        return (
          (o.fx.zzz = 1 - Oq(0, 0.09, s)),
          (o.fx.phase = 0),
          (o.legFL.y +=
            4 * VV(s, 0.27, 0.05) +
            3 * VV(s, 0.4, 0.05) +
            5 * VV(s, 0.66, 0.05)),
          (o.legFR.y +=
            4 * VV(s, 0.31, 0.05) +
            3 * VV(s, 0.43, 0.05) +
            5 * VV(s, 0.7, 0.05)),
          (o.eyes.open *= 1 - VV(s, 0.17, 0.03)),
          vq(o, s, 0.71, 0.9, 4),
          (o.tail.side +=
            0.45 * lV(s, 0.46, 0.7, 0.06) * pA(s * 20) +
            0.4 * lV(s, 0.88, 1, 0.05) * pA(s * 20)),
          o
        );
      }
      function mV(s, o, n) {
        const q = n(s, o),
          V = EV(o / 34);
        return (
          (q.head.y += 3.5 - 2 * V),
          (q.head.pitch -= 9 * fA),
          (q.head.roll += 5 * fA * pA(s)),
          (q.pelvis.y += 1.2 * (0.5 - 0.5 * Wq(4 * s))),
          (q.earL.pitch = q.earR.pitch = 0.04),
          (q.earL.splay = q.earR.splay = 0.08 + 0.06 * Wq(4 * s - 0.2)),
          (q.tail.side = 0),
          (q.tail.curlSide = 0),
          UA(q, s, 8, 34 * fA),
          (q.pelvis.x += 1.5 * pA(8 * s - 0.1)),
          mA(q, 1, s, 8),
          q
        );
      }
      function $A(s, o, n, q, V) {
        const c = q / 0.36,
          a = Math.pow(0.5 - 0.5 * Wq(c - 0.02), 0.7),
          C = EV(o),
          I = s.mouth.open,
          L = s.eyes.happy;
        ((s.mouth.open = 0),
          V(s, o * (0.3 + 0.7 * a), n, q),
          (s.mouth.open = Fq(
            I,
            C * (0.3 + 0.75 * a) * (0.7 + 0.3 * n),
            Oq(0, 0.3, C),
          )),
          (s.fx.meow = gA(s.fx.meow, C)),
          (s.eyes.happy = gA(L, Oq(0.3, 0.7, C))));
        const j = C * (0.55 + 0.45 * n);
        return (
          (s.head.pitch -= 5 * fA * j * a),
          (s.head.z += 2.5 * j * a),
          (s.chest.y += 1.5 * j * a),
          (s.pelvis.y -= j * a),
          (s.earL.pitch = s.earR.pitch =
            Fq((s.earL.pitch + s.earR.pitch) / 2, 0.15, C)),
          (s.earL.splay = s.earR.splay =
            Fq(
              (s.earL.splay + s.earR.splay) / 2,
              0.1 + 0.6 * Math.pow(0.5 - 0.5 * Wq(c - 0.2), 0.7),
              C,
            )),
          s
        );
      }
      const MV = B.scream,
        w = B.stretchAt,
        H = () => (nV.ANIMALS[B.animal] || {}).kind === "dog";
      ((B.scream = (s, o, n, q) => (H() ? $A(s, o, n, q, MV) : MV(s, o, n, q))),
        (B.stretchAt = (s, o) =>
          H() ? l(mV(s, o, w), "stretch", s) : w(s, o)),
        (B.own.dog = {
          idle(s, o, n) {
            const q = n(s);
            return (
              UA(q, s, 9, 24 * fA),
              (q.head.roll += 12 * fA * lV(s, 0.4, 0.8, 0.09)),
              (q.head.y -= lV(s, 0.4, 0.8, 0.09)),
              (q.pelvis.x += 0.8 * pA(9 * s)),
              q
            );
          },
          walk(s, o, n) {
            const q = n(s);
            UA(q, s, 2, 26 * fA);
            const V = 0.5 + 0.5 * Wq(2 * s - 0.55);
            return (
              (q.earL.pitch = q.earR.pitch = 0.05),
              lq(q, 0.05 + 0.2 * V, 0.05 + 0.2 * V),
              (q.pelvis.roll += 2 * fA * pA(2 * s)),
              q
            );
          },
          run(s, o, n) {
            const q = n(s),
              V = 0.5 + 0.5 * Wq(s - 0.72);
            return (
              (q.earL.pitch = q.earR.pitch = 0.75 - 0.35 * V),
              (q.earL.splay = q.earR.splay = 0.15 + 0.75 * V),
              (q.tail.lift += 12 * fA),
              (q.tail.curlUp += 10 * fA),
              mA(q, 1, s, 1),
              q
            );
          },
          sit(s, o, n) {
            const q = n(s),
              V = lV(s, 0.05, 0.93, 0.05);
            return (
              (q.earR.splay = q.earR.pitch = 0),
              (q.tail.curlSide = -100 * fA),
              (q.tail.side = 128 * fA),
              (q.tail.curlUp = 0),
              UA(q, s, 10, 17 * fA),
              (q.chest.y += 0.5 * V * (0.5 - 0.5 * Wq(16 * s))),
              mA(q, V, s, 16),
              (q.head.pitch -= 4 * fA * V),
              q
            );
          },
          loading(s, o, n) {
            const q = n(s),
              V = lV(s, 0.1, 0.48, 0.08),
              c = lV(s, 0.56, 0.94, 0.08);
            return (
              (q.head.roll += 3 * fA * V - 17 * fA * c),
              (q.head.pitch += 7 * fA),
              (q.head.x += 1.5 * V - 2 * c),
              (q.head.yaw -= 8 * fA * c),
              (q.earL.splay = q.earR.splay = 0),
              lq(
                q,
                0.14 * (VV(s, 0.19, 0.07) + VV(s, 0.65, 0.07)),
                0.14 * (VV(s, 0.19, 0.07) + VV(s, 0.65, 0.07)),
              ),
              (q.tail.curlSide = -100 * fA),
              (q.tail.side = 128 * fA),
              UA(q, s, 5, 13 * fA),
              q
            );
          },
          lieDown: GA,
          sleep: oq,
          wake: aV,
          purr360(s, o, n) {
            const q = n(s),
              V = lV(s, 0.05, 0.97, 0.09),
              c = 0.5 + 0.5 * Wq(12 * s - 0.2);
            ((q.fx.purr = 0),
              (q.tail.wave = 0),
              (q.tail.curlSide = 0),
              (q.tail.lift = Fq(q.tail.lift, 62 * fA, V)),
              (q.tail.curlUp = Fq(q.tail.curlUp, 45 * fA, V)),
              (q.tail.side = 0));
            const a = V * pA(12 * s);
            return (
              (q.tail.side += 42 * fA * a),
              (q.tail.curlSide +=
                50 * fA * V * pA(12 * s - 0.15) + LA.tail.curlSide * (1 - V)),
              (q.pelvis.x += 2.6 * a),
              (q.pelvis.roll -= 6 * fA * a),
              (q.chest.x -= 1.2 * a),
              lq(q, 0.1 * V + 0.4 * V * c, 0.1 * V + 0.4 * V * c),
              mA(q, lV(s, 0.1, 0.92, 0.07), s, 9),
              q
            );
          },
          spinFall(s, o, n) {
            const q = n(s),
              V = lV(s, 0.07, 0.46, 0.06);
            return (
              lq(q, 0.75 * V, 0.75 * V),
              (q.earL.pitch *= 1 - V),
              (q.earR.pitch *= 1 - V),
              mA(q, lV(s, 0.6, 0.87, 0.04), s, 14),
              q
            );
          },
          stretch: (s) => B.stretchAt(s, 0),
          meow: (s) => B.scream(dq(LA), B.meowAt(s), 1, s * 1.1),
          roll(s, o, n) {
            const q = n(s),
              V = Math.pow(0.5 + 0.5 * z(ZA * s - 130 * fA), 1.5);
            return (
              (q.root.y = 2 * V),
              (q.shadow.scale = 1 - 0.06 * V),
              (q.earL.pitch = q.earR.pitch = 2),
              (q.earL.splay = q.earR.splay = -0.1),
              q
            );
          },
        }));
      const rA = {},
        f = { dog: {} },
        wA = {
          idle: [9, 0.34],
          walk: [2, 0.3],
          run: [2, 0.2],
          sit: [10, 0.36],
          loading: [5, 0.26],
          stretch: [8, 0.5],
          purr360: [12, 0.6, 0.05, 0.97],
          wake: [20, 0.4, 0.46, 1],
          lieDown: [14, 0.3, 0.02, 0.26],
        };
      function l(s, o, n) {
        const q = f[B.animal];
        if (!q) return s;
        if (!q.curl) return (q.trait && q.trait(s, o, n)) || s;
        const V = wA[o],
          c = V ? V[1] * (V[2] == null ? 1 : lV(n, V[2], V[3], 0.06)) : 0,
          a = V ? pA(V[0] * n) * c : 0,
          C = V
            ? (pA(V[0] * n - 0.12) - (V[2] == null ? pA(-0.12) : 0)) * c
            : 0;
        return (
          Object.assign(s.tail, {
            lift: q.curl.lift,
            curlUp: q.curl.up,
            side: q.curl.side + a,
            curlSide: q.curl.out + 0.5 * C,
            wave: 0,
            phase: 0,
            ground: 0,
          }),
          (q.trait && q.trait(s, o, n)) || s
        );
      }
      function Y(s, o) {
        f[s] = o;
        const n = B.own.dog,
          q = (B.own[s] = {});
        for (const V of B.names)
          q[V] =
            V === "stretch"
              ? n.stretch
              : V === "meow"
                ? (c) =>
                    B.scream(
                      q.idle(0, 0, () => dq(LA)),
                      B.meowAt(c),
                      1,
                      c * 1.1,
                    )
                : (c, a, C) => l(n[V] ? n[V](c, a, C) : C(c, a), V, c);
      }
      (Y("pug", {
        curl: { lift: 0.05, up: 5.5, side: 0, out: 0.12 },
        trait(s, o, n) {
          if (
            ((o === "sit" || o === "loading") &&
              ((s.tail.lift = 0), (s.tail.curlUp = 4.4)),
            o === "roll" && ((s.tail.lift = 1.4), (s.tail.curlUp = 6)),
            o === "sit" &&
              (s.head.roll +=
                17 * fA * lV(n, 0.2, 0.44, 0.05) -
                15 * fA * lV(n, 0.58, 0.8, 0.05)),
            o === "walk" || o === "run")
          ) {
            const q = pA(n - 0.1) * (o === "walk" ? 1 : 0.5);
            ((s.pelvis.roll += 6 * fA * q),
              (s.pelvis.x += 1.6 * q),
              (s.chest.roll += 4 * fA * q));
          }
        },
      }),
        Y("dachshund", {
          trait(s, o, n) {
            if (o === "idle") {
              const q = lV(n, 0.28, 0.92, 0.25);
              ((s.head.roll -= 12 * fA * q),
                (s.head.y -= 7 * q),
                (s.head.z += 2 * q),
                (s.head.pitch += fA * q * (17 + 4 * pA(9 * n))),
                (s.head.yaw += 14 * fA * q * pA(4 * n)));
            }
            if (o === "roll") {
              for (const q of ["pelvis", "chest", "head"])
                ((s[q].y += 10), (s[q].z += q === "pelvis" ? 8 : -8));
              ((s.head.z -= 4), (s.head.pitch += 0.25));
            }
          },
        }));
    })(typeof globalThis < "u" ? globalThis : window);
