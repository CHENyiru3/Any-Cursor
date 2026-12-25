// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// CatRig — 3D two-bone IK solver, 12-segment ground-aware tail, 22° elevation projection,
// quadratic ellipsoid envelope silhouette renderer, VFX, and addAnimal() registry.
"use strict";
(function (JA) {
      "use strict";
      const Rq = { elev: 22, head: 0.8, headPull: 0.85 },
        nV = (Rq.elev * Math.PI) / 180,
        B = Math.sin(nV),
        $ = Math.cos(nV),
        {
          sin: z,
          cos: aA,
          sqrt: rq,
          abs: Vq,
          min: gA,
          max: eA,
          PI: vA,
          hypot: uA,
          atan2: NA,
        } = Math,
        HA = vA * 2,
        Uq = {
          ink: "#050505",
          sticker: "#F6F6F3",
          rim: "#414141",
          amber: "#EAB73C",
          grey: "#8d8d8d",
          shadow: "0,0,0",
        },
        Iq = {
          skull: [26, 20, 21.5],
          thigh: 11.5,
          shin: 11,
          upper: 10.5,
          fore: 10.5,
          tailN: 12,
          tailLen: 52,
          tailR0: 4.5,
          tailR1: 1.7,
          outline: 3.1,
          eyeAz: 0.485,
          eyeEl: 0.12,
          eyeR: 5.6,
          eyeW: 1.5,
          spinEl: 0.99,
          spinR: 7.4,
          spokeL: 5.4,
          spokeW: 3.5,
        },
        QV = {
          black: {
            label: "Black cat",
            fur: Uq.ink,
            rim: Uq.rim,
            eye: Uq.amber,
            lid: Uq.amber,
            pupil: null,
            spin: [
              [255, 255, 255],
              [62, 62, 62],
            ],
            stripe: null,
            mouth: "#A32A38",
          },
          orange: {
            label: "Orange striped cat",
            fur: "#EE8E35",
            rim: "#B4520F",
            eye: "#FFF3D6",
            lid: "#4A1F06",
            pupil: "#1D0D04",
            spin: [
              [255, 255, 255],
              [190, 92, 20],
            ],
            stripe: "#C55F14",
            mouth: "#6B1420",
          },
        },
        mq = {
          dim: Iq,
          head: Rq.head,
          headPull: Rq.headPull,
          scale: 1,
          body: {
            pelvis: [14.8, 19],
            mid: [14.4, 19],
            chest: [14.6, 16.4],
            neck: [10.6, 12.6],
            front: [7.4, 6.4],
            back: [
              [8.6, 12],
              [7.2, 9.5],
            ],
            paw: 5.1,
            foot: [4.5, 7, 5.2],
          },
          earMelt: 2,
          word: "MEOW",
          eyes: !0,
          mouth: !0,
        },
        wV = { cat: mq };
      let Jq = "black",
        jA = QV.black,
        iq = mq,
        OA = Iq;
      function Eq(e) {
        ((jA = QV[e] || QV[Jq]), (iq = wV[jA.animal || "cat"]), (OA = iq.dim));
      }
      function XA(e, r) {
        const y = (wV[e] = Object.assign({}, mq, r, {
          dim: Object.assign({}, Iq, r.dim),
          body: Object.assign({}, mq.body, r.body),
        }));
        for (const F in r.coats)
          QV[F] = Object.assign({ animal: e, stripe: null }, r.coats[F]);
        return y;
      }
      const tq = (e, r, y) => (e < r ? r : e > y ? y : e),
        DA = (e, r, y) => {
          const F = tq((e - r) / (y - r), 0, 1);
          return F * F * (3 - 2 * F);
        },
        Bq = (e, r, y) => e + (r - e) * y,
        dA = (e, r, y) => ({ x: e, y: r, z: y }),
        yq = (e, r, y = 1) => dA(e.x + r.x * y, e.y + r.y * y, e.z + r.z * y),
        pA = (e, r) => dA(e.x - r.x, e.y - r.y, e.z - r.z),
        Wq = (e, r) => e.x * r.x + e.y * r.y + e.z * r.z,
        EV = (e) => uA(e.x, e.y, e.z),
        Fq = (e, r) => {
          const y = EV(e);
          return y > 1e-6 ? dA(e.x / y, e.y / y, e.z / y) : r || dA(0, 0, 1);
        },
        Oq = (e, r, y) => dA(Bq(e.x, r.x, y), Bq(e.y, r.y, y), Bq(e.z, r.z, y)),
        hV = (e, r) =>
          dA(
            e.y * r.z - e.z * r.y,
            e.z * r.x - e.x * r.z,
            e.x * r.y - e.y * r.x,
          ),
        VV = (e, r, y, F) => {
          const K = 1 - F,
            A = K * K,
            i = 2 * K * F,
            h = F * F;
          return dA(
            e.x * A + r.x * i + y.x * h,
            e.y * A + r.y * i + y.y * h,
            e.z * A + r.z * i + y.z * h,
          );
        },
        lV = (e, r, y) => {
          const F = aA(y),
            K = z(y),
            A = Wq(e, r) * (1 - F),
            i = hV(r, e);
          return dA(
            e.x * F + i.x * K + r.x * A,
            e.y * F + i.y * K + r.y * A,
            e.z * F + i.z * K + r.z * A,
          );
        },
        dq = (e) => ({
          x: e.x,
          y: e.z * B - e.y * $,
          depth: e.z * $ + e.y * B,
        });
      function aq(e) {
        const r = tq(e.squash == null ? 1 : e.squash, 0.4, 2),
          y = 1 / rq(r),
          F = e.pivotY || 0,
          K = aA(e.yaw),
          A = z(e.yaw),
          i = aA(e.pitch),
          h = z(e.pitch),
          g = aA(e.roll),
          E = z(e.roll),
          S = (m, W, T) => {
            const MA = m * g - W * E,
              X = m * E + W * g,
              b = X * i - T * h,
              _ = X * h + T * i;
            return dA(MA * K + _ * A, b, -MA * A + _ * K);
          },
          G = {
            lift: 0,
            kx: y,
            sq: r,
            dir: (m) => S(m.x, m.y, m.z),
            vec: (m) => S(m.x * y, m.y * r, m.z * y),
            pt: (m) => {
              const W = S(m.x * y, m.y * r - F, m.z * y);
              return dA(W.x + e.x, W.y + F + e.y + G.lift, W.z + e.z);
            },
          };
        return G;
      }
      function YV(e, r, y, F, K) {
        let A = pA(r, e),
          i = EV(A);
        const h = (y + F) * 0.985;
        let g = r;
        if (i > h) {
          const T = gA(i / h, 1.7);
          ((y *= T),
            (F *= T),
            i > h * 1.7 &&
              ((g = yq(e, A, (h * 1.7) / i)), (A = pA(g, e)), (i = h * 1.7)));
        }
        const E = Fq(A, dA(0, -1, 0)),
          S = eA(i, Vq(y - F) + 0.5);
        let G = yq(K, E, -Wq(K, E));
        (EV(G) < 0.05 && (G = yq(dA(0, 1, 0), E, -E.y)),
          (G = Fq(G, dA(0, 1, 0))));
        const m = tq((y * y - F * F + S * S) / (2 * S), -y, y),
          W = rq(eA(0, y * y - m * m));
        return { knee: yq(yq(e, E, m), G, W), paw: g };
      }
      function fA(e) {
        const r = e,
          y = aq(r.root),
          F = dA(r.pelvis.x, r.pelvis.y, r.pelvis.z),
          K = dA(r.chest.x, r.chest.y, r.chest.z),
          A = pA(K, F),
          i = Fq(A),
          h = EV(A),
          g = DA(i.y, 0.05, 0.85),
          E = Fq(dA(A.x, 0, eA(A.z, -6) + 9 + 6 * g)),
          S = dA(E.z, 0, -E.x),
          G = (nq, xA, uq, PA, Cq, Dq) => {
            const Nq = aA(Dq),
              RV = z(Dq),
              kV = xA * uq,
              UV = -PA,
              FV = kV * Nq - UV * RV,
              GV = kV * RV + UV * Nq;
            return yq(yq(dA(nq.x, nq.y + GV, nq.z), S, FV), E, Cq);
          };
        let m = dA(-E.x * g, 1 - g, -E.z * g);
        m = Fq(yq(m, i, -Wq(m, i)), dA(0, 1, 0));
        const W = tq(1.5 + (28 - h) * 0.35, -2, 7),
          T = yq(Oq(F, K, 0.5), m, W),
          MA = 8 - gA(y.pt(F).y - r.root.y, y.pt(K).y - r.root.y);
        y.lift = eA(0, MA);
        const X = r.head,
          b = aA(X.yaw),
          _ = z(X.yaw),
          t = aA(X.pitch),
          Q = z(X.pitch),
          M = aA(X.roll),
          p = z(X.roll),
          J = (nq, xA, uq) => {
            const PA = nq * M - xA * p,
              Cq = nq * p + xA * M,
              Dq = Cq * t - uq * Q,
              Nq = Cq * Q + uq * t;
            return dA(PA * b + Nq * _, Dq, -PA * _ + Nq * b);
          },
          u = iq.head,
          D = y.vec(J(u, 0, 0)),
          U = y.vec(J(0, u, 0)),
          k = y.vec(J(0, 0, u)),
          N = y.pt(Oq(K, dA(X.x, X.y, X.z), iq.headPull)),
          v = OA.skull,
          O = uA(D.y * v[0], U.y * v[1], k.y * v[2]);
        N.y += eA(0, O - (N.y - r.root.y));
        const oA = (nq, xA, uq) =>
            dA(
              N.x + D.x * nq + U.x * xA + k.x * uq,
              N.y + D.y * nq + U.y * xA + k.y * uq,
              N.z + D.z * nq + U.z * xA + k.z * uq,
            ),
          tA = {},
          qA = (nq, xA, uq, PA) => {
            const Cq = uq
                ? G(K, xA, 8.6, 5 + 1 * g, 1 + 9.5 * g, r.chest.roll || 0)
                : G(F, xA, 9.2 + 2 * g, 5 - 4 * g, 2.5 * g, r.pelvis.roll || 0),
              Dq = DA(PA.y, 4, 16),
              Nq = tq(PA.curl || 0, 0, 1),
              RV = Fq(yq(dA(0.1 * xA, 0, 1), E, 0.6)),
              kV = dA(PA.x, PA.y + 4.6, PA.z),
              UV = Fq(pA(kV, Cq), dA(0, -1, 0)),
              FV = hV(UV, S),
              GV = uq ? -1 : 1,
              dV = yq(
                yq(
                  dA(FV.x * GV, FV.y * GV, FV.z * GV),
                  uq ? dA(0, 1, 0) : E,
                  0.7 * GV * Wq(UV, S) ** 2,
                ),
                S,
                0.28 * xA,
              ),
              KV = uq
                ? YV(Cq, kV, OA.upper, OA.fore, dV)
                : YV(Cq, kV, OA.thigh, OA.shin, dV),
              LV = Fq(
                yq(Fq(pA(KV.paw, KV.knee), dA(0, -1, 0)), E, uq ? 0.9 : 0),
              );
            let fV = Fq(Oq(RV, LV, Dq * 0.85), RV);
            fV = Fq(Oq(fV, dA(0, -1, -0.25), Nq * 0.8), RV);
            const TV = yq(KV.paw, fV, 1.8);
            ((TV.y -= 0.2),
              (tA[nq] = {
                hip: y.pt(Cq),
                knee: y.pt(KV.knee),
                paw: y.pt(KV.paw),
                foot: y.pt(TV),
                toe: y.pt(yq(TV, fV, 6.5)),
                dir: fV,
                _side: xA,
                _front: uq,
                floor: y.pt(dA(PA.x, PA.y, PA.z)),
              }));
          };
        (qA("legFL", 1, !0, r.legFL),
          qA("legFR", -1, !0, r.legFR),
          qA("legBL", 1, !1, r.legBL),
          qA("legBR", -1, !1, r.legBR));
        const AA = r.tail,
          sA = OA.tailN,
          RA = OA.tailLen / sA;
        let cA = dA(-E.x * aA(AA.lift), z(AA.lift), -E.z * aA(AA.lift)),
          d = dA(E.x * z(AA.lift), aA(AA.lift), E.z * z(AA.lift));
        ((cA = lV(cA, dA(0, 1, 0), -AA.side)),
          (d = lV(d, dA(0, 1, 0), -AA.side)));
        let BA = yq(yq(yq(F, i, -9 - 1 * g), E, -3 - 7 * g), m, 3 * (1 - g));
        ((cA = y.dir(cA)), (d = y.dir(d)));
        const WA = [y.pt(BA)],
          x = r.root.y,
          iA = tq(AA.ground == null ? 1 : AA.ground, 0, 1),
          nA = (nq) => Bq(OA.tailR0, OA.tailR1, Math.pow(nq / sA, 0.9));
        iA && (WA[0].y = eA(WA[0].y, Bq(WA[0].y, x + nA(0), iA)));
        let SA = 0,
          cq = y.dir(dA(-E.x, 0, -E.z));
        {
          const nq = y.dir(lV(dA(-E.x, 0, -E.z), dA(0, 1, 0), -AA.side)),
            xA = uA(nq.x, nq.z);
          cq = xA > 0.05 ? { x: nq.x / xA, z: nq.z / xA } : { x: 0, z: 1 };
        }
        for (let nq = 1; nq <= sA; nq++) {
          const xA = hV(d, cA),
            uq = nq / sA,
            PA =
              (AA.wave || 0) *
              z((AA.phase || 0) - 3.6 * uq) *
              (0.15 + 0.85 * uq),
            Cq = (AA.curlSide || 0) / sA + (PA - SA),
            Dq = (AA.curlUp || 0) / sA;
          SA = PA;
          const Nq = Fq(yq(yq(cA, xA, -Math.tan(tq(Cq, -1.2, 1.2))), d, 0)),
            RV = yq(dA(Nq.x * aA(Dq), Nq.y * aA(Dq), Nq.z * aA(Dq)), d, z(Dq));
          ((d = Fq(yq(d, Nq, -z(Dq) / eA(0.2, aA(Dq))))),
            (cA = Fq(RV)),
            (d = Fq(yq(d, cA, -Wq(d, cA)))));
          const kV = WA[nq - 1];
          let UV = yq(kV, cA, RA);
          const FV = x + nA(nq);
          if (iA && UV.y < FV) {
            const GV = UV,
              dV = d,
              KV = gA(1, (FV - UV.y) / RA),
              LV = Bq(UV.y, FV, iA),
              fV = tq(LV - kV.y, -RA, RA),
              TV = rq(eA(0.05, RA * RA - fV * fV)),
              ZV = eA(0, 0.45 - (cA.x * cq.x + cA.z * cq.z));
            let zV = cA.x + cq.x * ZV,
              WV = cA.z + cq.z * ZV;
            const jV = uA(zV, WV);
            ((zV /= jV),
              (WV /= jV),
              (UV = dA(kV.x + zV * TV, LV, kV.z + WV * TV)),
              (cA = Fq(pA(UV, kV))),
              (d = yq(d, dA(0, 1, 0), 3 * KV * iA)),
              (d = Fq(yq(d, cA, -Wq(d, cA)), dA(0, 1, 0))),
              iA < 1 &&
                ((UV = Oq(GV, UV, iA)),
                (cA = Fq(pA(UV, kV))),
                (d = Oq(dV, d, iA)),
                (d = Fq(yq(d, cA, -Wq(d, cA)), dV))));
          }
          {
            const GV = uA(cA.x, cA.z),
              dV = cq.x * (1 - GV) + cA.x,
              KV = cq.z * (1 - GV) + cA.z,
              LV = uA(dV, KV) || 1;
            cq = { x: dV / LV, z: KV / LV };
          }
          WA.push(UV);
        }
        const VA = {
            pelvis: y.pt(F),
            chest: y.pt(K),
            spine: y.pt(Oq(Oq(F, K, 0.5), T, 0.5)),
          },
          Sq = yq(K, i, 6),
          oV = dA(Sq.x, Sq.y, Sq.z),
          gV = Oq(y.pt(oV), N, 0.45),
          pV = (nq, xA) => {
            if (iq.ears) {
              const Cq = iq.ears(nq, xA, !1, gq),
                Dq = Cq[0],
                Nq = Cq[Cq.length - 1];
              return { tip: oA(Dq.x, Dq.y, Dq.z), base: oA(Nq.x, Nq.y, Nq.z) };
            }
            const uq = LA(nq, xA, 0),
              PA = LA(nq, xA, ZA.H);
            return { base: oA(PA.x, PA.y, PA.z), tip: oA(uq.x, uq.y, uq.z) };
          },
          eV = {
            root: dA(r.root.x, r.root.y, r.root.z),
            pelvis: VA.pelvis,
            spine: VA.spine,
            chest: VA.chest,
            neck: gV,
            head: N,
            earL: pV(1, r.earL),
            earR: pV(-1, r.earR),
            legFL: tA.legFL,
            legFR: tA.legFR,
            legBL: tA.legBL,
            legBR: tA.legBR,
            tail: WA,
            headAxes: { x: D, y: U, z: k },
          };
        return (
          eV.tail.forEach((nq, xA) => {
            eV["tail" + xA] = nq;
          }),
          Object.defineProperty(eV, "_", {
            value: {
              F: y,
              mid: y.pt(T),
              neckCtl: y.pt(oV),
              back: y.dir(m),
              up: g,
              sl: h,
              tr: nA,
              hp: oA,
            },
            enumerable: !1,
          }),
          eV
        );
      }
      const ZA = { tipX: 15.5, tipY: 41, tipZ: -2.5, H: 25 },
        eq = (e, r, y) =>
          r * Math.pow(1 - Math.pow(1 - gA(e / 34, 1), y), 0.86),
        CA = (e) => ({
          o: 1 + eq(e, 10.4, 1.9),
          i: 1 + eq(e, 12.5, 1.6),
          th: 1 + eq(e, 9.5, 1.5),
        });
      function LA(e, r, y) {
        const F = CA(y),
          K = DA(-y, -34, -10);
        let A = ZA.tipX + (F.o - F.i) / 2,
          i = ZA.tipY - y,
          h = ZA.tipZ + 0.06 * y;
        const g = 15,
          E = 13,
          S = -2,
          G = -(r.pitch || 0) * K,
          m = -(r.splay || 0) * K;
        let W = A - g,
          T = i - E,
          MA = h - S,
          X;
        return (
          (X = T * aA(G) - MA * z(G)),
          (MA = T * z(G) + MA * aA(G)),
          (T = X),
          (X = W * aA(m) - T * z(m)),
          (T = W * z(m) + T * aA(m)),
          (W = X),
          {
            x: e * (g + W),
            y: E + T,
            z: S + MA,
            hw: (F.o + F.i) / 2,
            th: F.th,
            a: G,
            b: e * m,
          }
        );
      }
      const IA = 150,
        UA = Float64Array,
        mA = new UA(IA),
        lq = new UA(IA),
        xq = new UA(IA),
        Mq = new UA(IA),
        vq = new UA(IA),
        pq = new UA(IA),
        oq = new UA(IA),
        Hq = new UA(IA),
        jq = new UA(IA),
        GA = new UA(IA),
        rV = new UA(IA),
        aV = new UA(IA),
        mV = new UA(IA),
        $A = new UA(IA),
        MV = new UA(IA),
        w = new UA(IA),
        H = new UA(IA),
        rA = new UA(IA),
        f = new UA(IA),
        wA = new UA(IA),
        l = new UA(IA),
        Y = new UA(IA),
        s = new UA(IA),
        o = new Uint8Array(IA),
        n = 48,
        q = new UA(n),
        V = new UA(n);
      for (let e = 0; e < n; e++)
        ((q[e] = aA((e / n) * HA)), (V[e] = z((e / n) * HA)));
      const c = new UA(IA * n),
        a = new UA(IA * n),
        C = new UA(IA * n),
        I = new UA(IA * n),
        L = 0.34,
        j = 0.13,
        EA = 34;
      let Z = 0,
        QA = [];
      const FA = 0,
        Qq = 5,
        lA = 6,
        _A = 7,
        P = 8;
      function Zq(e, r, y, F, K, A, i, h, g) {
        const E = Z++;
        if (g != null) {
          const M = rq(A),
            p = r.y - g;
          if (p < M) {
            const J = eA(0.3, p / M),
              u = Math.pow(J, -0.22);
            ((F *= J * u),
              (i *= J * u),
              (A *= J * J),
              (y *= u * u),
              (K *= u * u),
              (h *= u * u));
          }
        }
        ((o[E] = e),
          (Mq[E] = r.y),
          (mA[E] = r.x),
          (lq[E] = r.z * B - r.y * $),
          (xq[E] = r.z * $ + r.y * B));
        const S = y,
          G = K * B - F * $,
          m = h * B * B - 2 * i * B * $ + A * $ * $,
          W = K * $ + F * B,
          T = h * B * $ + i * (B * B - $ * $) - A * B * $,
          MA = h * $ * $ + 2 * i * B * $ + A * B * B;
        ((oq[E] = S), (Hq[E] = G), (jq[E] = m), (GA[E] = W), (rV[E] = T));
        const X = eA(S * m - G * G, 1e-6);
        ((aV[E] = m / X),
          (mV[E] = -G / X),
          ($A[E] = S / X),
          (MV[E] = aV[E] * W + mV[E] * T),
          (w[E] = mV[E] * W + $A[E] * T),
          (H[E] = eA(0, MA - (MV[E] * W + w[E] * T))),
          (vq[E] = eA(S, m) * 1.001 + 0.001),
          (vq[E] = S + m),
          (pq[E] = rq((S + m) / 2)));
        const b = Math.exp(-eA(0, r.y) / EA),
          _ = L * b,
          t = j * b,
          Q = EA * (1 - b);
        ((rA[E] = r.x + L * Q),
          (f[E] = r.z + j * Q),
          (wA[E] = y + 2 * _ * F + _ * _ * A),
          (l[E] = K + _ * i + t * F + _ * t * A),
          (Y[E] = h + 2 * t * i + t * t * A));
        {
          const M = (wA[E] + Y[E]) / 2,
            p = uA((wA[E] - Y[E]) / 2, l[E]);
          s[E] = rq(eA(0, e >= _A ? M + p : M - p));
        }
        return E;
      }
      function fq(e, r, y) {
        ((Z = 0), (QA = []));
        const F = e._,
          K = F.F,
          A = F.up,
          i = r.root.y,
          h = K.vec(dA(1, 0, 0)),
          g = K.vec(dA(0, 1, 0)),
          E = K.vec(dA(0, 0, 1)),
          S = [h, g, E],
          G = (qA, AA) =>
            S[0][qA] * S[0][AA] + S[1][qA] * S[1][AA] + S[2][qA] * S[2][AA],
          m = [
            G("x", "x"),
            G("x", "y"),
            G("x", "z"),
            G("y", "y"),
            G("y", "z"),
            G("z", "z"),
          ],
          W = (qA, AA, sA, RA) => {
            const cA = sA * sA;
            return Zq(
              qA,
              AA,
              m[0] * cA,
              m[1] * cA,
              m[2] * cA,
              m[3] * cA,
              m[4] * cA,
              m[5] * cA,
              RA,
            );
          },
          T = (qA, AA, sA) => QA.push({ part: qA, a: AA, b: Z - 1, rim: sA });
        let MA = 0;
        const X = (qA) => {
          T(lA, qA, MA++ ? 0 : 2);
        };
        let b = Z;
        const _ = tq(Math.pow(28 / eA(F.sl, 8), 0.25), 0.93, 1.13),
          t = iq.body,
          Q = Bq(...t.pelvis, A) * _,
          M = Bq(...t.mid, A) * _,
          p = Bq(...t.chest, A) * _,
          J = Bq(...t.neck, A),
          u = y ? 10 : 5,
          D = y ? 8 : 3;
        for (let qA = 0; qA <= u; qA++) {
          const AA = qA / u,
            sA = (1 - AA) * (1 - AA) * Q + 2 * AA * (1 - AA) * M + AA * AA * p;
          W(FA, VV(e.pelvis, F.mid, e.chest, AA), sA, i);
        }
        for (let qA = 1; qA <= D; qA++) {
          const AA = qA / D;
          W(FA, VV(e.chest, F.neckCtl, e.head, AA), Bq(p, J, rq(AA)), i);
        }
        (T(FA, b, 0),
          (F.chestAt = b + u),
          ["legFL", "legFR", "legBL", "legBR"].forEach((qA, AA) => {
            const sA = e[qA],
              RA = Oq(sA.hip, sA._front ? e.chest : e.pelvis, 0.22);
            b = Z;
            const cA = dA(
                sA.knee.x * 1.7 - (sA.hip.x + sA.paw.x) * 0.35,
                sA.knee.y * 1.7 - (sA.hip.y + sA.paw.y) * 0.35,
                sA.knee.z * 1.7 - (sA.hip.z + sA.paw.z) * 0.35,
              ),
              d = sA._front ? t.front[0] : Bq(...t.back[0], A),
              BA = sA._front ? t.front[1] : Bq(...t.back[1], A),
              WA = t.paw,
              x = y ? 8 : 4;
            for (let oV = 0; oV <= x; oV++) {
              const gV = oV / x;
              W(
                1 + AA,
                VV(RA, cA, sA.paw, gV),
                (1 - gV) * (1 - gV) * d + 2 * gV * (1 - gV) * BA + gV * gV * WA,
                i,
              );
            }
            const iA = K.vec(sA.dir),
              nA = t.foot[0] ** 2,
              SA = t.foot[1] ** 2 - nA,
              cq = Fq(hV(dA(0, 1, 0), sA.dir), dA(1, 0, 0)),
              VA = K.vec(cq),
              Sq = t.foot[2] ** 2 - nA;
            (Zq(
              1 + AA,
              sA.foot,
              m[0] * nA + iA.x * iA.x * SA + VA.x * VA.x * Sq,
              m[1] * nA + iA.x * iA.y * SA + VA.x * VA.y * Sq,
              m[2] * nA + iA.x * iA.z * SA + VA.x * VA.z * Sq,
              m[3] * nA + iA.y * iA.y * SA + VA.y * VA.y * Sq,
              m[4] * nA + iA.y * iA.z * SA + VA.y * VA.z * Sq,
              m[5] * nA + iA.z * iA.z * SA + VA.z * VA.z * Sq,
              i,
            ),
              T(1 + AA, b, 1));
          }),
          (b = Z));
        const U = OA.tailN;
        for (let qA = 0; qA <= U; qA++)
          if ((W(Qq, e.tail[qA], F.tr(qA)), y && qA < U)) {
            const AA = e.tail[eA(0, qA - 1)],
              sA = e.tail[qA],
              RA = e.tail[qA + 1],
              cA = e.tail[gA(U, qA + 2)];
            W(
              Qq,
              dA(
                (9 * (sA.x + RA.x) - AA.x - cA.x) / 16,
                (9 * (sA.y + RA.y) - AA.y - cA.y) / 16,
                (9 * (sA.z + RA.z) - AA.z - cA.z) / 16,
              ),
              F.tr(qA + 0.5),
            );
          }
        T(Qq, b, 1);
        const k = e.headAxes,
          N = OA.skull,
          v = k.x,
          O = k.y,
          oA = k.z,
          tA = (qA, AA, sA, RA, cA, d, BA, WA) => {
            const x = d * d,
              iA = BA * BA,
              nA = WA * WA;
            return Zq(
              qA,
              AA,
              sA.x * sA.x * x + RA.x * RA.x * iA + cA.x * cA.x * nA,
              sA.x * sA.y * x + RA.x * RA.y * iA + cA.x * cA.y * nA,
              sA.x * sA.z * x + RA.x * RA.z * iA + cA.x * cA.z * nA,
              sA.y * sA.y * x + RA.y * RA.y * iA + cA.y * cA.y * nA,
              sA.y * sA.z * x + RA.y * RA.z * iA + cA.y * cA.z * nA,
              sA.z * sA.z * x + RA.z * RA.z * iA + cA.z * cA.z * nA,
            );
          };
        if (((b = Z), tA(lA, e.head, v, O, oA, N[0], N[1], N[2]), iq.skull))
          for (const qA of iq.skull(r, gq)) {
            (X(b), (b = Z));
            for (const AA of qA)
              tA(lA, F.hp(AA.x, AA.y, AA.z), v, O, oA, ...AA.r);
          }
        if ((X(b), iq.lumps))
          for (const qA of iq.lumps(e, r, gq)) {
            b = Z;
            for (const AA of qA) W(FA, AA.p, AA.r, AA.free ? null : i);
            T(FA, b, 0);
          }
        [
          [_A, 1, r.earL],
          [P, -1, r.earR],
        ].forEach(([qA, AA, sA]) => {
          b = Z;
          const RA = iq.ears && iq.ears(AA, sA, y, gq),
            cA = RA ? RA.length : y ? 12 : 6;
          for (let d = 0; d < cA; d++) {
            const BA = d / (cA - 1),
              WA = ZA.H * (0.4 * BA + 0.6 * BA * BA),
              x = RA ? RA[d] : LA(AA, sA, WA),
              iA = aA(x.a),
              nA = z(x.a),
              SA = aA(x.b),
              cq = z(x.b),
              VA = (Sq, oV, gV) => {
                const pV = oV * iA - gV * nA,
                  eV = oV * nA + gV * iA,
                  nq = Sq * SA - pV * cq,
                  xA = Sq * cq + pV * SA;
                return dA(
                  v.x * nq + O.x * xA + oA.x * eV,
                  v.y * nq + O.y * xA + oA.y * eV,
                  v.z * nq + O.z * xA + oA.z * eV,
                );
              };
            tA(
              qA,
              F.hp(x.x, x.y, x.z),
              VA(1, 0, 0),
              VA(0, 1, 0),
              VA(0, 0, 1),
              x.hw,
              RA ? x.hh : 1 + 0.03 * WA,
              x.th,
            );
          }
          (T(qA, b, 3),
            !(RA && iq.earLoose) &&
              ((b = Z - 1),
              tA(
                lA,
                e.head,
                v,
                O,
                oA,
                N[0] * 0.995,
                N[1] * 0.995,
                N[2] * 0.995,
              ),
              T(qA, b, 0)));
        });
      }
      function bq(e) {
        for (let r = 0; r < Z; r++) {
          const y = oq[r],
            F = Hq[r],
            K = jq[r],
            A = mA[r],
            i = lq[r],
            h = r * n;
          for (let g = 0; g < n; g += e) {
            const E = q[g],
              S = V[g],
              G = y * E + F * S,
              m = F * E + K * S,
              W = rq(G * E + m * S);
            ((c[h + g] = A + G / W),
              (a[h + g] = i + m / W),
              (C[h + g] = A * E + i * S + W));
          }
        }
      }
      function hq(e, r, y) {
        let F = -1e9;
        for (let K = 0; K < Z; K++) {
          if ((y >> o[K]) & 1) continue;
          const A = e - mA[K],
            i = r - lq[K];
          if (A * A + i * i > vq[K]) continue;
          const h = 1 - (A * A * aV[K] + 2 * A * i * mV[K] + i * i * $A[K]);
          if (h <= 0) continue;
          const g = xq[K] + MV[K] * A + w[K] * i + rq(h * H[K]);
          g > F && (F = g);
        }
        return F;
      }
      function Aq(e, r, y) {
        const F = tq(r.shadow.alpha, 0, 1) * 0.16;
        if (F <= 0.002) return;
        const K = r.shadow.scale == null ? 1 : r.shadow.scale,
          A = y ? 11 : 8,
          i = r.root.x,
          h = r.root.z,
          g = 4;
        (e.save(), e.transform(1, 0, 0, B, 0, 0));
        for (let E = 0; E < Z; E++) {
          const S = E * n,
            G = i + (rA[E] - i) * K,
            m = h + (f[E] - h) * K,
            W = wA[E] * K * K,
            T = l[E] * K * K,
            MA = Y[E] * K * K;
          for (let X = 0; X < n; X += g) {
            const b = q[X],
              _ = V[X],
              t = W * b + T * _,
              Q = T * b + MA * _,
              M = rq(t * b + Q * _);
            ((c[S + X] = G + t / M),
              (a[S + X] = m + Q / M),
              (C[S + X] = G * b + m * _ + M),
              (I[S + X] = M * 0.95));
          }
        }
        e.fillStyle =
          "rgba(" +
          Uq.shadow +
          "," +
          (1 - Math.pow(1 - F, 1 / A)).toFixed(5) +
          ")";
        for (let E = 0; E < A; E++) {
          const S = Bq(-4.5, 4.5, E / (A - 1));
          e.beginPath();
          for (const G of QA) {
            const m =
                G.part >= _A && G.b > G.a
                  ? G.b - G.a
                  : G.a === G.b
                    ? 1
                    : G.part === Qq
                      ? 2
                      : 1,
              W = eA(G.b, G.a + 1);
            for (let T = G.a; T < W; T += m) {
              const MA = gA(T + m, G.b),
                X = T * n,
                b = MA * n,
                _ = S * (0.55 + eA(0, Mq[T]) / 38),
                t = S * (0.55 + eA(0, Mq[MA]) / 38);
              if (!(_ < -s[T] && t < -s[MA])) {
                for (let Q = 0; Q < n; Q += g) {
                  const M = q[Q],
                    p = V[Q],
                    J = C[X + Q],
                    u = C[b + Q],
                    D = eA(_, -I[X + Q]),
                    U = eA(t, -I[b + Q]),
                    k = J + D >= u + U,
                    N = (k ? X : b) + Q,
                    v = k ? D : U;
                  Q
                    ? e.lineTo(c[N] + M * v, a[N] + p * v)
                    : e.moveTo(c[N] + M * v, a[N] + p * v);
                }
                e.closePath();
              }
            }
          }
          e.fill();
        }
        e.restore();
      }
      const qq = 7,
        Gq = 30;
      let KA = 0,
        hA = 0,
        kq = 0,
        tV = 0,
        Kq = 1,
        SV = 0,
        R = [],
        YA = null,
        TA = null,
        yA = null,
        sq = null;
      function kA(e) {
        let r = 1e9,
          y = 1e9,
          F = -1e9,
          K = -1e9;
        for (let i = 0; i < Z; i++) {
          const h = rq(oq[i]),
            g = rq(jq[i]);
          ((r = gA(r, mA[i] - h)),
            (F = eA(F, mA[i] + h)),
            (y = gA(y, lq[i] - g)),
            (K = eA(K, lq[i] + g)));
        }
        ((Kq = tq(3.2 / e, 0.98, 1.25)),
          (kq = Math.floor((r - qq) / Kq) * Kq),
          (tV = Math.floor((y - qq) / Kq) * Kq),
          (KA = Math.ceil((F + qq - kq) / Kq) + 1),
          (hA = Math.ceil((K + qq - tV) / Kq) + 1));
        const A = KA * hA;
        A > SV &&
          ((SV = Math.ceil(A * 1.3)),
          (R = Array.from({ length: 9 }, () => new Float32Array(SV))),
          (YA = new Float32Array(SV)),
          (TA = new Float32Array(SV)),
          (yA = new Float32Array(SV)),
          (sq = new Int32Array(SV * 2)));
      }
      function zA(e, r, y, F, K, A = 0) {
        const i = r * n,
          h = y * n,
          g = I,
          E = n / 8;
        for (let D = 0; D < n; D += F) g[D] = eA(C[i + D], C[h + D]) - A;
        const S = eA(0, Math.floor((-g[n / 2] - qq - kq) / Kq)),
          G = gA(KA - 1, Math.ceil((g[0] + qq - kq) / Kq)),
          m = eA(0, Math.floor((-g[(n * 3) / 4] - qq - tV) / Kq)),
          W = gA(hA - 1, Math.ceil((g[n / 4] + qq - tV) / Kq)),
          T = g[0],
          MA = g[E],
          X = g[2 * E],
          b = g[3 * E],
          _ = g[4 * E],
          t = g[5 * E],
          Q = g[6 * E],
          M = g[7 * E],
          p = (mA[r] + mA[y]) / 2,
          J = (lq[r] + lq[y]) / 2,
          u =
            eA(
              rq(eA(oq[r], jq[r]) * 1 + Vq(Hq[r])),
              rq(eA(oq[y], jq[y]) + Vq(Hq[y])),
            ) +
            uA(mA[r] - mA[y], lq[r] - lq[y]) / 2 -
            A;
        for (let D = m; D <= W; D++) {
          const U = tV + D * Kq,
            k = (U - J) * (U - J);
          for (let N = S; N <= G; N++) {
            const v = kq + N * Kq,
              O = D * KA + N,
              oA = e[O];
            if (oA < -7) continue;
            const tA = u + (oA + K < qq ? oA + K : qq);
            if (tA < 0 || (v - p) * (v - p) + k > tA * tA) continue;
            const qA = (v + U) * Math.SQRT1_2,
              AA = (U - v) * Math.SQRT1_2;
            let sA = v - T,
              RA = 0,
              cA = qA - MA;
            if (
              (cA > sA && ((sA = cA), (RA = E)),
              (cA = U - X),
              cA > sA && ((sA = cA), (RA = 2 * E)),
              (cA = AA - b),
              cA > sA && ((sA = cA), (RA = 3 * E)),
              (cA = -v - _),
              cA > sA && ((sA = cA), (RA = 4 * E)),
              (cA = -qA - t),
              cA > sA && ((sA = cA), (RA = 5 * E)),
              (cA = -U - Q),
              cA > sA && ((sA = cA), (RA = 6 * E)),
              (cA = -AA - M),
              cA > sA && ((sA = cA), (RA = 7 * E)),
              sA > oA + K || sA > qq)
            )
              continue;
            let d = RA + F;
            d === n && (d = 0);
            let BA = v * q[d] + U * V[d] - g[d],
              WA;
            if (
              ((d = RA ? RA - F : n - F),
              (WA = v * q[d] + U * V[d] - g[d]),
              BA > sA)
            )
              do
                ((WA = sA),
                  (sA = BA),
                  (RA = RA + F === n ? 0 : RA + F),
                  (d = RA + F === n ? 0 : RA + F),
                  (BA = v * q[d] + U * V[d] - g[d]));
              while (BA > sA);
            else
              for (; WA > sA;)
                ((BA = sA),
                  (sA = WA),
                  (RA = RA ? RA - F : n - F),
                  (d = RA ? RA - F : n - F),
                  (WA = v * q[d] + U * V[d] - g[d]));
            const x = 2 * sA - WA - BA;
            if ((x > 1e-6 && (sA += ((BA - WA) * (BA - WA)) / (8 * x)), K)) {
              const iA = eA(K - Vq(sA - oA), 0) / K;
              e[O] = gA(sA, oA) - (iA * iA * K) / 4;
            } else sA < oA && (e[O] = sA);
          }
        }
      }
      function _q(e, r, y) {
        for (; r > 0; r--) {
          const [F, K, A, i] = y || [0, 0, KA - 1, hA - 1];
          for (let h = K; h <= i; h++) {
            const g = h * KA + F,
              E = h * KA + A;
            ((yA[g] = e[g]), (yA[E] = e[E]));
            for (let S = g + 1; S < E; S++)
              yA[S] = (e[S - 1] + 2 * e[S] + e[S + 1]) * 0.25;
          }
          for (let h = K + 1; h < i; h++)
            for (let g = h * KA + F, E = h * KA + A; g <= E; g++)
              e[g] = (yA[g - KA] + 2 * yA[g] + yA[g + KA]) * 0.25;
        }
      }
      function Pq(e, r, y, F) {
        const K = KA * hA,
          A = [];
        sq.fill(-1, 0, K * 2);
        const [i, h, g, E] = F || [0, 0, KA - 1, hA - 1];
        for (let S = h; S < E; S++)
          for (let G = S * KA + i, m = S * KA + g; G < m; G++) {
            const W =
              (e[G] < r ? 1 : 0) |
              (e[G + 1] < r ? 2 : 0) |
              (e[G + KA + 1] < r ? 4 : 0) |
              (e[G + KA] < r ? 8 : 0);
            if (W === 0 || W === 15) continue;
            const T = G * 2,
              MA = (G + 1) * 2 + 1,
              X = (G + KA) * 2,
              b = G * 2 + 1;
            switch (W) {
              case 1:
                sq[b] = T;
                break;
              case 2:
                sq[T] = MA;
                break;
              case 3:
                sq[b] = MA;
                break;
              case 4:
                sq[MA] = X;
                break;
              case 6:
                sq[T] = X;
                break;
              case 7:
                sq[b] = X;
                break;
              case 8:
                sq[X] = b;
                break;
              case 9:
                sq[X] = T;
                break;
              case 11:
                sq[X] = MA;
                break;
              case 12:
                sq[MA] = b;
                break;
              case 13:
                sq[MA] = T;
                break;
              case 14:
                sq[T] = b;
                break;
              case 5:
                ((sq[b] = T), (sq[MA] = X));
                break;
              case 10:
                ((sq[T] = MA), (sq[X] = b));
                break;
            }
          }
        for (let S = h * KA * 2, G = gA(K, (E + 1) * KA) * 2; S < G; S++) {
          if (sq[S] < 0) continue;
          let m = [];
          for (let W = S; W >= 0 && sq[W] >= 0;) {
            const T = W >> 1,
              MA = W & 1,
              X = e[T],
              b = e[MA ? T + KA : T + 1],
              _ = tq((r - X) / (b - X), 0, 1),
              t = T % KA,
              Q = (T - t) / KA;
            m.push(kq + (t + (MA ? 0 : _)) * Kq, tV + (Q + (MA ? _ : 0)) * Kq);
            const M = sq[W];
            ((sq[W] = -1), (W = M));
          }
          if (!(m.length < 12)) {
            for (let W = 0; W < y; W++) {
              const T = m.length,
                MA = new Array(T);
              for (let X = 0; X < T; X++)
                MA[X] = (m[(X - 2 + T) % T] + 2 * m[X] + m[(X + 2) % T]) / 4;
              m = MA;
            }
            A.push(m);
          }
        }
        return A;
      }
      function Xq(e, r) {
        e.beginPath();
        for (const y of r) {
          const F = y.length;
          e.moveTo((y[F - 2] + y[0]) / 2, (y[F - 1] + y[1]) / 2);
          for (let K = 0; K < F; K += 2) {
            const A = (K + 2) % F;
            e.quadraticCurveTo(
              y[K],
              y[K + 1],
              (y[K] + y[A]) / 2,
              (y[K + 1] + y[A + 1]) / 2,
            );
          }
          e.closePath();
        }
      }
      const Lq = (e) => {
        let r = 1e9,
          y = 1e9,
          F = -1e9,
          K = -1e9;
        for (let A = 0; A < Z; A++)
          if (o[A] === e || (e >= _A && o[A] === lA)) {
            const i = pq[A] * 1.5 + 4;
            ((r = gA(r, mA[A] - i)),
              (F = eA(F, mA[A] + i)),
              (y = gA(y, lq[A] - i)),
              (K = eA(K, lq[A] + i)));
          }
        return [
          eA(0, Math.floor((r - kq) / Kq)),
          eA(0, Math.floor((y - tV) / Kq)),
          gA(KA - 1, Math.ceil((F - kq) / Kq)),
          gA(hA - 1, Math.ceil((K - tV) / Kq)),
        ];
      };
      function bA(e, r, y, F) {
        kA(e);
        const K = KA * hA,
          A = [];
        for (const t of QA) {
          const Q = R[t.part];
          A[t.part] || ((A[t.part] = !0), Q.fill(Gq, 0, K));
          const M = eA(t.b, t.a + 1),
            p = t.rim === 1 && t.part !== Qq;
          for (let J = t.a; J < M; J++)
            zA(Q, J, gA(J + 1, t.b), r, p && J === M - 1 ? 2.5 : 0);
        }
        const i = F.root.y,
          h = y._.up,
          g =
            (1 - DA(y.pelvis.y - i, 17, 24)) *
            (1 - DA(Vq(F.root.roll), 0.2, 0.6));
        if (g > 0.02) {
          const t = QA.filter((Q) => Q.rim === 1 && Q.part !== Qq).map((Q) => ({
            i: Q.b,
            up: eA(0, Mq[Q.b] - i - 5),
          }));
          for (let Q = 0; Q < 4; Q++) {
            for (let M = Q + 1; M < 4; M++)
              zA(
                R[FA],
                t[Q].i,
                t[M].i,
                r,
                0,
                14 * (1 - g) + 1.2 * eA(t[Q].up, t[M].up),
              );
            Q < 2 &&
              h > 0.05 &&
              zA(
                R[FA],
                y._.chestAt,
                t[Q].i,
                r,
                0,
                14 * (1 - g * h) + 1.2 * t[Q].up,
              );
          }
        }
        const E = 0.5 + 4.5 * (1 - g),
          S = R[FA],
          G = (t, Q, M) => {
            const p = M - Vq(t - Q);
            return (t < Q ? t : Q) - (p > 0 ? (p * p) / M / 4 : 0);
          },
          m = (t) => Math.round((2 * t * t) / (Kq * Kq));
        for (let t = 1; t <= 4; t++) A[t] && _q(R[t], m(1.1), Lq(t));
        const W = R[lA],
          T = R[_A],
          MA = R[P],
          X = R[Qq];
        for (let t = 0; t < K; t++) {
          const Q = S[t];
          let M = G(Q, W[t], 4);
          for (let p = 1; p <= 4; p++) {
            const J = G(Q, R[p][t], E);
            J < M && (M = J);
          }
          YA[t] = gA(M, G(W[t], gA(T[t], MA[t]), iq.earMelt));
        }
        (TA.set(YA.subarray(0, K)), _q(YA, m(1.7)));
        const b = dq(y.earL.tip),
          _ = dq(y.earR.tip);
        for (let t = 0, Q = 0; t < hA; t++)
          for (let M = 0; M < KA; M++, Q++) {
            const p = kq + M * Kq,
              J = tV + t * Kq,
              u = (p - b.x) * (p - b.x) + (J - b.y) * (J - b.y),
              D = (p - _.x) * (p - _.x) + (J - _.y) * (J - _.y),
              U = u < D ? u : D;
            (U < 144 && (YA[Q] = Bq(TA[Q], YA[Q], DA(rq(U), 4, 12))),
              (YA[Q] = G(YA[Q], X[Q], 5)));
          }
        _q(YA, 1);
      }
      let darkField = null,
        hasDarkField = !1;
      function zq(e, r, y) {
        const F = eA(0.85, 1 / r);
        const drawRimGroup = (color, filterFn, pointWeightFn) => {
          if (!color) return;
          e.fillStyle = color;
          e.beginPath();
          for (const K of QA) {
            if (!K.rim || !filterFn(K)) continue;
            const A = K.rim,
              i = 1 << K.part,
              h =
                A === 1 ? i : A === 2 ? i | (1 << _A) | (1 << P) : i | (1 << lA),
              g = A === 3 ? 5 : A === 2 ? 0.8 : 0.6,
              E = A === 3 ? 14 : A === 2 ? 5 : 3.6,
              S = A === 3 ? dq((K.part === _A ? y.earL : y.earR).tip) : null;
            for (const G of Pq(R[K.part], 0, 3, Lq(K.part))) {
              const m = G.length / 2;
              let W = new Float32Array(m),
                T = new Float32Array(m),
                MA = new Float32Array(m),
                X = !1;
              for (let Q = 0; Q < m; Q++) {
                const M = (Q - 2 + m) % m,
                  p = (Q + 2) % m,
                  J = G[p * 2] - G[M * 2],
                  u = G[p * 2 + 1] - G[M * 2 + 1],
                  D = uA(J, u) || 1;
                ((T[Q] = u / D), (MA[Q] = -J / D));
                const U = G[Q * 2],
                  k = G[Q * 2 + 1];
                let N = 0,
                  v = 0;
                for (let tA = K.a; tA <= K.b; tA++) {
                  const qA = U - mA[tA],
                    AA = k - lq[tA],
                    sA = rq(qA * qA + AA * AA) - pq[tA];
                  if (sA > 12) continue;
                  const RA = sA > 0 ? Math.exp(-sA / 1.5) : 1;
                  ((N += RA * (xq[tA] + MV[tA] * qA + w[tA] * AA)), (v += RA));
                }
                if (v < 1e-9) continue;
                N /= v;
                if (A === 2) {
                  if (hq(U, k, ~((1 << _A) | (1 << P))) > N - 5.2) continue;
                  let underEar = !1;
                  for (let tA = 0; tA < Z; tA++) {
                    if (o[tA] < _A) continue;
                    const ex = U - mA[tA],
                      ey = k - lq[tA];
                    if (
                      ex * ex + ey * ey < (pq[tA] + 1.6) * (pq[tA] + 1.6) &&
                      xq[tA] + MV[tA] * ex + w[tA] * ey > N - 6.5
                    ) {
                      underEar = !0;
                      break;
                    }
                  }
                  if (underEar) continue;
                }
                const O = hq(U + T[Q] * 0.6, k + MA[Q] * 0.6, h),
                  oA =
                    -YA[
                      tq(Math.round((k - tV) / Kq), 0, hA - 1) * KA +
                        tq(Math.round((U - kq) / Kq), 0, KA - 1)
                    ];
                O > -1e8 &&
                  O < N + 0.4 &&
                  ((W[Q] =
                    DA(N - O, g, E) *
                    DA(oA, 0.8, 2.6) *
                    (S ? 1 - DA(uA(U - S.x, k - S.y), 7, 15) : 1)),
                  W[Q] > 0 && (X = !0));
              }
              if (!X) continue;
              const b = eA(1, Math.round(2.6 / Kq)),
                _ = (Q) => {
                  const M = new Float32Array(m);
                  for (let p = 0; p < m; p++) {
                    let J = W[p];
                    for (let u = -b; u <= b; u++) J = Q(J, W[(p + u + m) % m]);
                    M[p] = J;
                  }
                  W = M;
                };
              (_(eA), _(gA), _(gA), _(eA));
              for (let Q = 0; Q < 2; Q++) {
                const M = new Float32Array(m);
                for (let p = 0; p < m; p++) {
                  let J = 0;
                  for (let u = -b; u <= b; u++) J += W[(p + u + m) % m];
                  M[p] = J / (2 * b + 1);
                }
                W = M;
              }
              if (pointWeightFn) {
                for (let Q = 0; Q < m; Q++) {
                  if (W[Q] <= 0.01) continue;
                  const gIdx =
                    tq(Math.round((G[Q * 2 + 1] - tV) / Kq), 0, hA - 1) * KA +
                    tq(Math.round((G[Q * 2] - kq) / Kq), 0, KA - 1);
                  W[Q] *= pointWeightFn(darkField[gIdx], K);
                }
              }
              const minArc = pointWeightFn ? 4.2 : 9,
                minPeak = pointWeightFn ? 0.34 : 0.45;
              let t = 0;
              for (; t < m && W[t] > 0.04;) t++;
              t === m && (t = 0);
              for (let Q = 0; Q < m;) {
                if (W[(t + Q) % m] <= 0.04) {
                  Q++;
                  continue;
                }
                let M = Q,
                  p = 0,
                  J = 0;
                for (; M < m && W[(t + M) % m] > 0.04;) {
                  const u = (t + M) % m,
                    D = (u + 1) % m;
                  ((p += uA(G[D * 2] - G[u * 2], G[D * 2 + 1] - G[u * 2 + 1])),
                    (J = eA(J, W[u])),
                    M++);
                }
                if (p > minArc && J > minPeak) {
                  for (let u = Q; u < M; u++) {
                    const D = (t + u) % m;
                    u === Q
                      ? e.moveTo(G[D * 2], G[D * 2 + 1])
                      : e.lineTo(G[D * 2], G[D * 2 + 1]);
                  }
                  for (let u = M - 1; u >= Q; u--) {
                    const D = (t + u) % m,
                      U = W[D] * F;
                    e.lineTo(G[D * 2] - T[D] * U, G[D * 2 + 1] - MA[D] * U);
                  }
                  e.closePath();
                }
                Q = M;
              }
            }
          }
          e.fill();
        };

        if (jA.earRim && hasDarkField && darkField) {
          drawRimGroup(
            jA.rim,
            (K) => K.rim !== 3 && K.part !== Qq,
            (df) => DA(df, -0.45, 0.45),
          );
          drawRimGroup(
            jA.earRim,
            () => !0,
            (df, K) => (K.rim === 3 || K.part === Qq ? 1 : 1 - DA(df, -0.45, 0.45)),
          );
        } else if (jA.earRim) {
          const isDarkRimPart = (K) =>
            K.rim === 3 || K.part === Qq || (jA.legRim && K.part >= 1 && K.part <= 4);
          drawRimGroup(jA.rim, (K) => !isDarkRimPart(K), null);
          drawRimGroup(jA.earRim, isDarkRimPart, null);
        } else {
          drawRimGroup(jA.rim, () => !0, null);
        }
      }
      function Tq(e, r, y, F, K, A = 1) {
        let i = [],
          h = !1;
        const g = (m) => {
            const W = r(m),
              T = dq(W.p);
            return {
              k: m,
              s: W,
              q: T,
              no:
                W.n.y * B + W.n.z * $ < -0.12
                  ? 1
                  : hq(T.x, T.y, 0) > T.depth + K
                    ? 2
                    : 0,
            };
          },
          E = (m, W) => {
            let T = m,
              MA = W;
            for (let X = 0; X < 4; X++) {
              const b = g((T.k + MA.k) / 2);
              b.no ? (MA = b) : (T = b);
            }
            return { p: T, cut: MA.no === 2 };
          },
          S = (m) => {
            const W = i.length;
            if (W < 2) {
              i = [];
              return;
            }
            const T = [0];
            for (let _ = 1; _ < W; _++)
              T.push(
                T[_ - 1] + uA(i[_].q.x - i[_ - 1].q.x, i[_].q.y - i[_ - 1].q.y),
              );
            const MA = T[W - 1],
              X = DA(MA, y * 1.4, y * 4),
              b = y * 4;
            if (X > 0.05) {
              const _ = [],
                t = [];
              i.forEach((M, p) => {
                let J = y * X * (A ? Math.pow(eA(0, 1 - M.k * M.k), 0.6) : 1);
                (A && h && (J *= rq(gA(1, T[p] / b))),
                  A && m && (J *= rq(gA(1, (MA - T[p]) / b))),
                  _.push(dq(yq(M.s.p, M.s.t, J))),
                  t.push(dq(yq(M.s.p, M.s.t, -J))));
              });
              const Q = (M) => {
                for (let p = 1; p < W; p++)
                  e.quadraticCurveTo(
                    M[p - 1].x,
                    M[p - 1].y,
                    (M[p - 1].x + M[p].x) / 2,
                    (M[p - 1].y + M[p].y) / 2,
                  );
                e.lineTo(M[W - 1].x, M[W - 1].y);
              };
              (e.moveTo(_[0].x, _[0].y),
                Q(_),
                t.reverse(),
                e.lineTo(t[0].x, t[0].y),
                Q(t),
                e.closePath());
            }
            i = [];
          };
        let G = null;
        for (let m = 0; m <= F; m++) {
          const W = g((m / F) * 2 - 1);
          if (W.no) {
            if (G && !G.no) {
              const T = E(G, W);
              (T.p !== G && i.push(T.p), S(T.cut));
            }
          } else {
            if (G && G.no) {
              const T = E(W, G);
              ((h = T.cut), T.p !== W && i.push(T.p));
            } else G || (h = !1);
            i.push(W);
          }
          G = W;
        }
        S(!1);
      }
      function sV(e, r, y, F) {
        const K = r._,
          A = K.F,
          i = F ? 28 : 16;
        ((e.fillStyle = jA.stripe), e.beginPath());
        const h = (u, D, U, k, N) => {
            const v = Fq(yq(U, D, -Wq(U, D)), dA(0, 1, 0)),
              O = hV(D, v);
            return (oA) => {
              const tA = oA * N,
                qA = yq(dA(v.x * aA(tA), v.y * aA(tA), v.z * aA(tA)), O, z(tA));
              return { p: yq(u, qA, k), n: qA, t: D };
            };
          },
          g = (u, D, U, k) =>
            Fq(
              pA(VV(u, D, U, gA(1, k + 0.05)), VV(u, D, U, eA(0, k - 0.05))),
              dA(0, 0, 1),
            ),
          E = K.up,
          S = tq(Math.pow(28 / eA(K.sl, 8), 0.25), 0.93, 1.13),
          G = Bq(14.8, 19, E) * S,
          m = Bq(14.4, 19, E) * S,
          W = Bq(14.6, 16.4, E) * S;
        [
          [-0.02, 1.5, 1.9],
          [0.24, 1.95, 2.1],
          [0.49, 1.5, 2.1],
          [0.74, 1.95, 2.1],
          [0.98, 1.45, 1.9],
        ].forEach(([u, D, U]) => {
          const k = VV(r.pelvis, K.mid, r.chest, u),
            N = (1 - u) * (1 - u) * G + 2 * u * (1 - u) * m + u * u * W;
          Tq(
            e,
            h(k, g(r.pelvis, K.mid, r.chest, tq(u, 0, 1)), K.back, N, D),
            U,
            i,
            4,
          );
        });
        for (const u of ["legFL", "legFR", "legBL", "legBR"]) {
          const D = r[u],
            U = Oq(D.hip, D._front ? r.chest : r.pelvis, 0.22),
            k = A.dir(dA(D._side, 0, 0.35)),
            N = dA(
              D.knee.x * 1.7 - (D.hip.x + D.paw.x) * 0.35,
              D.knee.y * 1.7 - (D.hip.y + D.paw.y) * 0.35,
              D.knee.z * 1.7 - (D.hip.z + D.paw.z) * 0.35,
            ),
            v = D._front ? 7.4 : Bq(8.6, 12, E),
            O = D._front ? 6.4 : Bq(7.2, 9.5, E);
          for (const oA of [0.56, 0.86])
            Tq(
              e,
              h(
                VV(U, N, D.paw, oA),
                g(U, N, D.paw, oA),
                k,
                (1 - oA) * (1 - oA) * v + 2 * oA * (1 - oA) * O + oA * oA * 5.1,
                1.35,
              ),
              1.35,
              10,
              2.5,
            );
        }
        const T = r.tail,
          MA = OA.tailN;
        for (const u of [2.5, 4.7, 6.9, 9.1]) {
          const D = Math.floor(u),
            U = Oq(T[D], T[D + 1], u - D),
            k = Fq(pA(T[D + 1], T[D]), dA(0, 1, 0)),
            N = dA(0, B, $);
          Tq(e, h(U, k, N, K.tr(u), 1.75), 1.25, 10, 2, 0);
        }
        e.fill();
        {
          const u = (U, k) => hq(U.x, U.y, 1 << Qq) < k + 1,
            D = dq(T[MA]);
          if (u(D, D.depth)) {
            e.beginPath();
            for (const U of [10.9, 11.4, 12]) {
              const k = gA(MA - 1, Math.floor(U)),
                N = dq(Oq(T[k], T[k + 1], U - k));
              (e.moveTo(N.x + 3.2, N.y), e.arc(N.x, N.y, K.tr(U) + 0.9, 0, HA));
            }
            e.fill();
          }
        }
        const X = OA.skull,
          b = K.hp,
          _ = r.headAxes,
          t = [Fq(_.x), Fq(_.y), Fq(_.z)],
          Q = (u, D) => {
            const U = X[0] * z(u),
              k = X[1] * aA(u) * z(D),
              N = X[2] * aA(u) * aA(D),
              v = U / X[0] ** 2,
              O = k / X[1] ** 2,
              oA = N / X[2] ** 2;
            return {
              p: b(U, k, N),
              n: Fq(
                yq(
                  yq(dA(t[0].x * v, t[0].y * v, t[0].z * v), t[1], O),
                  t[2],
                  oA,
                ),
              ),
            };
          },
          M = (u, D, U, k, N, v) =>
            Tq(
              e,
              (O) => {
                const oA = (O + 1) / 2,
                  tA = Q(Bq(u, U, oA), Bq(D, k, oA)),
                  qA = Q(Bq(u, U, oA + 0.03), Bq(D, k, oA + 0.03));
                return { p: tA.p, n: tA.n, t: Fq(hV(pA(qA.p, tA.p), tA.n)) };
              },
              N,
              v,
              1.2,
            ),
          p = 1 - tq(y.spinner.alpha || 0, 0, 1),
          J = e.globalAlpha;
        e.beginPath();
        for (const u of [1, -1])
          (M(u * 0.98, 0.02, u * 1.5, -0.25, 1.25, 8),
            M(u * 0.94, -0.42, u * 1.42, -0.95, 1.2, 8),
            M(u * 0.36, 1.85, u * 0.42, 2.75, 1.5, 10));
        if ((M(0, 1.75, 0, 2.95, 1.7, 12), e.fill(), p > 0.01)) {
          ((e.globalAlpha = J * p), e.beginPath(), M(0, 0.62, 0, 1.6, 1.7, 12));
          for (const u of [1, -1]) M(u * 0.27, 0.68, u * 0.3, 1.5, 1.5, 12);
          (e.fill(), (e.globalAlpha = J));
        }
      }
      function CV(e, r, y, F = 0.3) {
        const K = OA.skull,
          A = e._.hp,
          i = e.headAxes,
          h = z(r) * aA(y),
          g = z(y),
          E = aA(r) * aA(y),
          S = 1 / rq((h / K[0]) ** 2 + (g / K[1]) ** 2 + (E / K[2]) ** 2),
          G = h * S,
          m = g * S,
          W = E * S;
        let T = Fq(dA(G / K[0] ** 2, m / K[1] ** 2, W / K[2] ** 2));
        const MA = Fq(dA(T.z, 0, -T.x), dA(1, 0, 0)),
          X = hV(T, MA);
        return (b, _) => {
          let t = G + MA.x * b + X.x * _,
            Q = m + MA.y * b + X.y * _,
            M = W + MA.z * b + X.z * _;
          const p = 1 / rq((t / K[0]) ** 2 + (Q / K[1]) ** 2 + (M / K[2]) ** 2);
          ((t *= p), (Q *= p), (M *= p));
          const J = t / K[0] ** 2,
            u = Q / K[1] ** 2,
            D = M / K[2] ** 2,
            U = uA(J, u, D),
            k = i.x.y * J + i.y.y * u + i.z.y * D,
            N = i.x.z * J + i.y.z * u + i.z.z * D,
            v = A(t, Q, M),
            O = (k * B + N * $) / U / iq.head,
            oA = v.x,
            tA = v.z * B - v.y * $,
            qA = v.z * $ + v.y * B;
          return {
            u: oA,
            v: tA,
            f: O,
            ok: O > 0.06 && hq(oA, tA, 1 << lA) < qA + F,
          };
        };
      }
      function BV(e, r, y, F, K) {
        const A = r.length;
        let i = 0,
          h = 0;
        for (const g of r) g.ok && ((i += g.f), h++);
        if (!(h < 2)) {
          if (
            ((e.lineWidth = eA(
              K,
              F * (0.45 + 0.55 * tq((i / h) * 1.15, 0, 1)),
            )),
            e.beginPath(),
            y && h === A)
          )
            (r.forEach((g, E) => (E ? e.lineTo(g.u, g.v) : e.moveTo(g.u, g.v))),
              e.closePath());
          else {
            let g = 0;
            if (y) for (; r[g].ok;) g++;
            let E = !1;
            for (let S = 0; S < A; S++) {
              const G = r[(g + S) % A];
              G.ok
                ? (E ? e.lineTo(G.u, G.v) : e.moveTo(G.u, G.v), (E = !0))
                : (E = !1);
            }
          }
          e.stroke();
        }
      }
      function DV(e, r, y, F, K) {
        const A = y.eyes,
          i = OA.eyeAz,
          h = 0.95 / F;
        (iq.faceUnder &&
          (e.save(),
          iq.faceUnder(e, r, y, gq, { hi: K, minW: h, coat: jA }),
          e.restore()),
          (e.lineCap = "round"),
          (e.lineJoin = "round"));
        const g = e.globalAlpha,
          E = tq(A.open, 0, 1.25),
          S = tq(A.happy || 0, 0, 1),
          G = tq(A.dizzy || 0, 0, 1);
        if (iq.eyes)
          for (const MA of [1, -1]) {
            const X = CV(
                r,
                MA * i + tq(A.lookX || 0, -1, 1) * 0.09,
                OA.eyeEl + tq(A.lookY || 0, -1, 1) * 0.09,
              ),
              b = DA(X(0, 0).f, 0.08, 0.26);
            if (b <= 0) continue;
            e.globalAlpha = g * b;
            const _ = [],
              t = eA(S, 1 - DA(E, 0.3, 0.55));
            if (
              ((e.strokeStyle = G > 0.5 || t > 0.5 ? jA.lid : jA.eye), G > 0.5)
            ) {
              const k = K ? 44 : 30,
                N = (A.phase || 0) * MA,
                v = OA.eyeR + 0.5;
              for (let O = 0; O <= k; O++) {
                const oA = O / k,
                  tA = oA * HA * 2.15 + N,
                  qA = v * (0.06 + 0.94 * oA);
                _.push(X(aA(tA) * qA * MA, z(tA) * qA));
              }
              BV(e, _, !1, OA.eyeW * 0.92, h);
              continue;
            }
            const Q = OA.eyeR * Bq(1, 0.75, G * 2),
              M = K ? 40 : 26,
              p = gA(E, 1);
            let J =
                p > 0.12
                  ? Bq(0.3, 1, (p - 0.12) / 0.88)
                  : Bq(-0.5, 0.3, p / 0.12),
              u = Bq(-0.5, -1, gA(1, p / 0.3));
            const D =
              0.16 * DA(p, 0, 0.3) * (1 - DA(p, 0.45, 0.95)) * (1 - S) * MA;
            (E > 1 && ((J = E), (u = -E)),
              (J = Bq(J, 0.62, S)),
              (u = Bq(u, 0.62, S)));
            const U = Bq(Bq(1.2, 0, p), -2, S);
            for (let k = 0; k < M; k++) {
              const N = (k / M) * HA,
                v = z(N);
              _.push(
                X(
                  aA(N) * Q * Bq(1, 1.04, eA(S, 1 - p)),
                  U +
                    Q *
                      ((v > 0 ? J * v : -u * v) - (v > 0 ? D * aA(N) * v : 0)),
                ),
              );
            }
            if (jA.pupil && t <= 0.5) {
              const k = _.filter((N) => N.ok);
              k.length > 5 &&
                ((e.fillStyle = jA.pupil),
                e.beginPath(),
                k.forEach((N, v) =>
                  v ? e.lineTo(N.u, N.v) : e.moveTo(N.u, N.v),
                ),
                e.closePath(),
                e.fill());
            }
            BV(e, _, !0, OA.eyeW * Bq(1, 1.12, S), h);
          }
        e.globalAlpha = g;
        const m = tq((y.mouth && y.mouth.open) || 0, 0, 1.15);
        if (
          (iq.face &&
            (e.save(),
            iq.face(e, r, y, gq, { hi: K, minW: h, coat: jA }),
            e.restore()),
          iq.mouth && m > 0.03)
        ) {
          const MA = CV(r, 0, -0.3, 0.6),
            X = DA(MA(0, 0).f, 0.06, 0.24),
            b = Bq(2.8, 8, Math.sqrt(gA(1, m))),
            _ = 12.5 * m,
            t = (u, D) => {
              const U = u.map((k) => MA(k[0], k[1])).filter((k) => k.ok);
              U.length < 3 ||
                ((e.fillStyle = D),
                e.beginPath(),
                U.forEach((k, N) =>
                  N ? e.lineTo(k.u, k.v) : e.moveTo(k.u, k.v),
                ),
                e.closePath(),
                e.fill());
            },
            Q = 3.2,
            M = (u, D) => {
              const U = z(u);
              return [
                aA(u) * b * D * (U < 0 ? 1 - 0.1 * U * U : 1),
                Q - 1.6 * m + U * (U > 0 ? 2.2 * m : _) * D,
              ];
            },
            p = K ? 36 : 22,
            J = Array.from({ length: p }, (u, D) => (D / p) * HA);
          if (X > 0) {
            if (
              ((e.globalAlpha = g * X),
              t(
                J.map((u) => M(u, 1)),
                jA.mouth,
              ),
              t(
                J.map((u) => {
                  const D = z(u),
                    U = Q - 1.6 * m - _ * 0.72 + D * _ * (D > 0 ? 0.26 : 0.2);
                  return [aA(u) * b * 0.62, U];
                }),
                "#F2878C",
              ),
              m > 0.35)
            )
              for (const u of [1, -1])
                t(
                  [
                    [u * b * 0.74, Q - 0.5 * m],
                    [u * b * 0.34, Q + 0.3 * m],
                    [u * b * 0.52, Q - 4.2 * m],
                  ],
                  "#FFFFFF",
                );
            e.globalAlpha = g;
          }
        }
        const W = y.spinner,
          T =
            tq(W.alpha || 0, 0, 1) *
            DA(r.headAxes.z.y * B + r.headAxes.z.z * $, -0.5, -0.15);
        if (T > 0.01) {
          const MA = CV(r, 0, OA.spinEl, 5),
            X = OA.spinR,
            b = (OA.spokeL - OA.spokeW) / 2,
            _ = OA.spokeW / 2,
            t = (((W.phase || 0) % 1) + 1) % 1;
          for (let Q = 0; Q < 8; Q++) {
            const M = (Q / 8) * HA,
              p = z(M),
              J = aA(M),
              u = (O, oA) => MA(-(p * O) - J * oA, J * O - p * oA),
              D = u(X, 0),
              U = D.ok ? DA(D.f, 0.16, 0.42) : 0;
            if (U < 0.02) continue;
            const k = (((t - Q / 8) % 1) + 1) % 1,
              N = DA(k, 0.12, 0.98),
              v = [0, 1, 2].map((O) =>
                Math.round(Bq(jA.spin[0][O], jA.spin[1][O], N)),
              );
            ((e.fillStyle = "rgba(" + v + "," + T * U + ")"), e.beginPath());
            for (let O = 0; O < 14; O++) {
              const oA = O < 7 ? 1 : -1,
                tA = ((O % 7) / 6) * vA - vA / 2 + (oA < 0 ? vA : 0),
                qA = u(X + oA * b + aA(tA) * _, z(tA) * _);
              O ? e.lineTo(qA.u, qA.v) : e.moveTo(qA.u, qA.v);
            }
            (e.closePath(), e.fill());
          }
        }
      }
      function AV(e, r, y, F, K, A) {
        ((e.lineJoin = e.lineCap = "round"),
          (e.strokeStyle = Uq.sticker),
          (e.lineWidth = (F ? K : 0) + 2.6),
          r(),
          e.stroke(),
          y && ((e.fillStyle = y), r(), e.fill()),
          F && ((e.strokeStyle = F), (e.lineWidth = K), r(), e.stroke()));
      }
      const Yq = {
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
          E: [
            6.6,
            [
              [6.3, 0.2],
              [0.5, 0],
              [0, 9.8],
              [6.6, 10.1],
            ],
            [
              [-0.3, 5.1],
              [5.3, 4.6],
            ],
          ],
          O: [
            9.4,
            [
              [5.4, -0.2],
              [1.5, 0.9],
              [-0.1, 5.2],
              [1.8, 9.4],
              [5.2, 10.1],
              [8.8, 8],
              [9.3, 4],
              [7.3, 0.6],
              [4, 0.1],
            ],
          ],
          W: [
            12,
            [
              [0, -0.2],
              [2.8, 10.1],
              [6, 2.6],
              [8.9, 9.8],
              [12.1, -0.6],
            ],
          ],
          "!": [
            1.2,
            [
              [0.9, -0.9],
              [0.4, 6.3],
            ],
            [
              [0.1, 9.7],
              [0.4, 10],
            ],
          ],
        },
        IV = [
          [-7, 0.7],
          [4, -0.8],
          [-3, 0.5],
          [6, -0.3],
          [9, -0.9],
        ],
        iV = (e) => {
          const r = Math.sin(e * 127.1 + 3.7) * 43758.5453;
          return (r - Math.floor(r)) * 2 - 1;
        };
      function cV(e, r, y) {
        const F = r.length,
          K = [],
          A = [];
        (r.forEach((i, h) => {
          const g = r[eA(0, h - 1)],
            E = r[gA(F - 1, h + 1)],
            S = uA(E[0] - g[0], E[1] - g[1]) || 1,
            G = y(h / (F - 1)) / 2,
            m = (-(E[1] - g[1]) / S) * G,
            W = ((E[0] - g[0]) / S) * G;
          (K.push([i[0] + m, i[1] + W]), A.push([i[0] - m, i[1] - W]));
        }),
          e.beginPath(),
          K.concat(A.reverse()).forEach((i, h) =>
            h ? e.lineTo(i[0], i[1]) : e.moveTo(i[0], i[1]),
          ),
          e.closePath(),
          e.fill());
        for (const [i, h] of [
          [r[0], 0],
          [r[F - 1], 1],
        ])
          (e.beginPath(), e.arc(i[0], i[1], y(h) / 2, 0, HA), e.fill());
      }
      function yV(e, r, y, F, K) {
        const A = y.loud == null ? 1 : tq(y.loud, 0, 1),
          i = tq(y.meow, 0, 1),
          h = iq.word + (A > 0.5 ? "!" : ""),
          g = 3.1,
          E = (y.boil || 0) * 31,
          S = Bq(0.72, 1, A) * Bq(0.35, 1, i),
          G = [...h].reduce((D, U) => D + Yq[U][0] + g, -g),
          m = (G / 2 + 10.5) * S,
          W = 13.6 * S,
          T = dq(r.head),
          MA = tq((r.headAxes.z.x / iq.head) * 1.5, -1, 1);
        let X = T.x + MA * 24,
          b = T.y - 53.5 - 4 * A - (iq.bubble || 0);
        F.view &&
          ((X = tq(X, F.view[0] + m + 5, F.view[2] - m - 5)),
          (b = tq(b, F.view[1] + W + 4.5, F.view[3])));
        const _ = (D, U, k, N, v, O, oA) => {
            const tA = aA(v),
              qA = z(v),
              AA =
                1 +
                oA *
                  (z(2 * v + O) * 0.5 +
                    z(3 * v + O * 1.7) * 0.35 +
                    z(5 * v + O * 2.3) * 0.18),
              sA = k > 9 * S ? 0.86 : 1;
            return [
              D + Math.sign(tA) * Math.pow(Vq(tA), sA) * k * AA,
              U + Math.sign(qA) * Math.pow(Vq(qA), sA) * N * AA,
            ];
          },
          t = (D, U, k, N, v, O, oA, tA) => {
            const qA = (cA) => _(D, U, k, N, cA, v, O),
              AA = k > 9 * S ? 64 : 24,
              sA = -2.2;
            ((e.fillStyle = "#FFFFFF"), e.beginPath());
            for (let cA = 0; cA < AA; cA++) {
              const d = qA(sA + (cA / AA) * HA);
              cA ? e.lineTo(d[0], d[1]) : e.moveTo(d[0], d[1]);
            }
            (e.closePath(), e.fill());
            const RA = [];
            for (let cA = 0; cA <= AA; cA++) {
              const d = cA / AA,
                BA = sA + d * (HA + oA),
                WA = qA(BA),
                x = 1 + O * 1.5 * (DA(d, 0.8, 1) - DA(1 - d, 0.86, 1) * 0.5);
              RA.push([D + (WA[0] - D) * x, U + (WA[1] - U) * x]);
            }
            (k < 9 * S &&
              ((e.strokeStyle = "#FFFFFF"),
              (e.lineWidth = tA + 3 * S),
              e.stroke()),
              (e.fillStyle = Uq.ink),
              cV(
                e,
                RA,
                (cA) =>
                  tA *
                  (0.8 + 0.3 * z(cA * 9 + v) * z(cA * 4 + 1)) *
                  (0.45 + 0.55 * DA(gA(cA, 1 - cA), 0, 0.09)),
              ));
          };
        ((e.globalAlpha = K * DA(i, 0.05, 0.4)),
          (e.lineJoin = e.lineCap = "round"));
        const Q = T.x + MA * 5,
          M = X + tq((Q - X) * 0.55, -m * 0.62, m * 0.62),
          p = W * Math.sqrt(1 - Math.pow((M - X) / m, 2)) + 1.2 * S,
          J = tq(Q - M, -8, 8) * S;
        (t(
          M + J * 0.35,
          b + p + 4.6 * S,
          3.9 * S,
          3 * S,
          1.3 + E,
          0.1,
          0.4,
          1.7 * S,
        ),
          t(
            M + J,
            b + p + 11.2 * S,
            2.2 * S,
            1.8 * S,
            4.1 + E,
            0.1,
            0.4,
            1.4 * S,
          ),
          t(X, b, m, W, 0.6 + E * 0.4, 0.045, 0.3, 3 * S),
          (e.strokeStyle = Uq.ink));
        let u = X - (G / 2) * S;
        [...h].forEach((D, U) => {
          const [k, ...N] = Yq[D],
            v = IV[U % IV.length],
            O = ((v[0] + 1.6 * iV(U + E)) * vA) / 180,
            oA = aA(O),
            tA = z(O);
          (N.forEach((qA, AA) => {
            const sA = qA.map(([RA, cA], d) => {
              const BA = U * 40 + AA * 9 + d + E,
                WA = (RA - k / 2 + iV(BA) * 0.32) * S,
                x = (cA - 5 + iV(BA + 0.5) * 0.32) * S;
              return [
                u + (k / 2) * S + WA * oA - x * tA,
                b + v[1] * S + WA * tA + x * oA,
              ];
            });
            ((e.lineWidth = (2.45 + 0.35 * iV(U * 3 + AA)) * S),
              e.beginPath(),
              e.moveTo(sA[0][0], sA[0][1]));
            for (let RA = 1; RA < sA.length; RA++) {
              const cA = sA[RA - 1],
                d = sA[RA];
              if (D === "O") {
                const BA = sA[RA + 1];
                BA
                  ? e.quadraticCurveTo(
                      d[0],
                      d[1],
                      (d[0] + BA[0]) / 2,
                      (d[1] + BA[1]) / 2,
                    )
                  : e.lineTo(d[0], d[1]);
              } else {
                const BA = 0.045 * iV(U * 7 + AA * 3 + RA);
                e.quadraticCurveTo(
                  (cA[0] + d[0]) / 2 - (d[1] - cA[1]) * BA,
                  (cA[1] + d[1]) / 2 + (d[0] - cA[0]) * BA,
                  d[0],
                  d[1],
                );
              }
            }
            e.stroke();
          }),
            (u += (k + g) * S));
        });
      }
      function qV(e, r, y, F) {
        const K = y || {},
          A = r.fx || {},
          i = K.layer;
        if (!(
          (A.zzz || 0) > 0.01 ||
          (A.hearts || 0) > 0.01 ||
          (A.stars || 0) > 0.01 ||
          (A.impactL || 0) > 0.01 ||
          (A.impactR || 0) > 0.01 ||
          (A.purr || 0) > 0.01 ||
          (A.meow || 0) > 0.01
        ))
          return;
        const h = F || fA(r),
          g = (((A.phase || 0) % 1) + 1) % 1,
          E = i !== "back",
          S = i !== "front";
        (e.save(),
          F ||
            (e.translate(K.x || 0, K.y || 0),
            e.scale(K.scale || 1, K.scale || 1)));
        const G = dq(h.head),
          m = e.globalAlpha;
        if (A.stars > 0.01) {
          const _ = 24 * (0.7 + 0.3 * A.stars),
            t = h.head.y + 40,
            Q = [];
          for (let M = 0; M < 5; M++) {
            const p = (M / 5 + g) * HA;
            Q.push(
              dA(h.head.x + aA(p) * _, t + 1.5 * z(p * 2), h.head.z + z(p) * _),
            );
          }
          Q.sort((M, p) => M.z - p.z);
          for (const M of Q) {
            if (M.z < h.head.z ? !S : !E) continue;
            const J = dq(M),
              u =
                4.1 *
                (0.85 + (0.15 * (M.z - h.head.z)) / _) *
                Bq(0.4, 1, A.stars);
            ((e.globalAlpha = m * tq(A.stars * 1.5, 0, 1)),
              AV(
                e,
                () => {
                  e.beginPath();
                  for (let D = 0; D < 10; D++) {
                    const U = -vA / 2 + (D * vA) / 5,
                      k = D & 1 ? u * 0.52 : u;
                    D
                      ? e.lineTo(J.x + aA(U) * k, J.y + z(U) * k)
                      : e.moveTo(J.x + aA(U) * k, J.y + z(U) * k);
                  }
                  e.closePath();
                },
                Uq.amber,
                null,
                0,
              ));
          }
        }
        if (E && A.zzz > 0.01)
          for (let b = 0; b < 3; b++) {
            const _ = (g + b / 3) % 1,
              t = DA(_, 0, 0.18) * (1 - DA(_, 0.72, 1)) * A.zzz;
            if (t < 0.02) continue;
            const Q = Bq(2.4, 5.4, _),
              M = G.x + 17 + _ * 17 + z(_ * 7) * 2.2,
              p = G.y - 20 - _ * 30,
              J = -0.14 + 0.1 * z(_ * 6);
            ((e.globalAlpha = m * t),
              e.save(),
              e.translate(M, p),
              e.rotate(J),
              AV(
                e,
                () => {
                  (e.beginPath(),
                    e.moveTo(-Q * 0.8, -Q),
                    e.lineTo(Q * 0.8, -Q),
                    e.lineTo(-Q * 0.8, Q),
                    e.lineTo(Q * 0.8, Q));
                },
                null,
                "#3a3a3a",
                Bq(1.5, 2.2, _),
              ),
              e.restore());
          }
        if (E && A.hearts > 0.01)
          for (let b = 0; b < 3; b++) {
            const _ = (g + b / 3) % 1,
              t = DA(_, 0, 0.15) * (1 - DA(_, 0.7, 1)) * A.hearts;
            if (t < 0.02) continue;
            const Q = b === 1 ? -1 : 1,
              M = Bq(2.6, 4.8, DA(_, 0, 0.5)),
              p = G.x + Q * (22 + 9 * _ + 2.5 * z(_ * 9 + b)),
              J = G.y - 14 - _ * 32;
            ((e.globalAlpha = m * t),
              e.save(),
              e.translate(p, J),
              e.rotate(0.16 * z(_ * 8 + b)),
              e.scale(M, M));
            const u = () => {
              (e.beginPath(),
                e.moveTo(0, 1),
                e.bezierCurveTo(-1.5, -0.05, -1.15, -1.15, -0.5, -1.05),
                e.bezierCurveTo(-0.2, -1, 0, -0.75, 0, -0.5),
                e.bezierCurveTo(0, -0.75, 0.2, -1, 0.5, -1.05),
                e.bezierCurveTo(1.15, -1.15, 1.5, -0.05, 0, 1),
                e.closePath());
            };
            ((e.lineJoin = "round"),
              (e.strokeStyle = Uq.sticker),
              (e.lineWidth = 2.6 / M),
              u(),
              e.stroke(),
              (e.fillStyle = Uq.amber),
              e.fill(),
              e.restore());
          }
        if ((E && A.meow > 0.01 && yV(e, h, A, K, m), S && A.purr > 0.01)) {
          const b = dq(Oq(h.chest, h.head, 0.15)),
            _ = h.pelvis.x,
            t = h.chest.x,
            Q = gA(_ - 17, t - 18, G.x - 24),
            M = eA(_ + 17, t + 18, G.x + 24);
          e.lineCap = "round";
          for (const p of [-1, 1])
            for (let J = 0; J < 3; J++) {
              const u = (g * 2 + J / 3) % 1,
                D = 29 + u * 11,
                U = DA(u, 0, 0.25) * (1 - DA(u, 0.55, 1)) * A.purr;
              if (U < 0.02) continue;
              ((e.globalAlpha = m * U),
                (e.strokeStyle = Uq.grey),
                (e.lineWidth = 1.5));
              const k = 0.3;
              (e.beginPath(),
                e.arc(
                  p > 0 ? M - 24 : Q + 24,
                  b.y,
                  D,
                  p > 0 ? -k : vA - k,
                  p > 0 ? k : vA + k,
                ),
                e.stroke());
            }
        }
        const W = h._.F.dir(dA(0, 0, 1)),
          T = A.impactL || 0,
          MA = A.impactR || 0,
          X = T > 0.01 && MA > 0.01;
        if (W.z > 0.1 ? E : S)
          for (const [b, _] of X
            ? [[eA(T, MA), Oq(h.legFL.foot, h.legFR.foot, 0.5)]]
            : [
                [T, h.legFL.foot],
                [MA, h.legFR.foot],
              ]) {
            if (b < 0.01) continue;
            const t = _,
              Q = r.root.y,
              M = (X ? 17 : 11) + (1 - b) * 7,
              p = (3 + 5 * b) * (X ? 1.15 : 1),
              J = NA(W.x, W.z);
            ((e.globalAlpha = m * tq(b * 1.8, 0, 1)), (e.lineCap = "round"));
            for (const u of [0, 1]) {
              e.beginPath();
              for (let D = -2; D <= 2; D++) {
                const U = J + D * 0.62,
                  k = D & 1 ? 0.6 : 1,
                  N = z(U),
                  v = aA(U);
                (e.moveTo(t.x + N * M, (t.z + v * M) * B - Q * $),
                  e.lineTo(
                    t.x + N * (M + p * k),
                    (t.z + v * (M + p * k)) * B - Q * $,
                  ));
              }
              ((e.strokeStyle = u ? "#2b2b2b" : Uq.sticker),
                (e.lineWidth = u ? 2 : 4.4),
                e.stroke());
            }
          }
        e.restore();
      }
      function xV(e, r, y) {
        const F = 1 / y,
          K = (A, i) => {
            ((e.strokeStyle = i),
              (e.lineWidth = eA(1.1, 1.4 * F)),
              e.beginPath(),
              A.forEach((h, g) => {
                const E = dq(h);
                g ? e.lineTo(E.x, E.y) : e.moveTo(E.x, E.y);
              }),
              e.stroke(),
              (e.fillStyle = "#fff"),
              A.forEach((h) => {
                const g = dq(h);
                (e.beginPath(),
                  e.arc(g.x, g.y, eA(1.15, 1.5 * F), 0, HA),
                  e.fill(),
                  (e.lineWidth = eA(0.5, 0.7 * F)),
                  e.stroke());
              }));
          };
        ((e.lineCap = e.lineJoin = "round"),
          K(
            [r.chest, r.legFL.hip, r.legFL.knee, r.legFL.paw, r.legFL.toe],
            "#33b5e5",
          ),
          K(
            [r.pelvis, r.legBL.hip, r.legBL.knee, r.legBL.paw, r.legBL.toe],
            "#33b5e5",
          ),
          K(
            [r.chest, r.legFR.hip, r.legFR.knee, r.legFR.paw, r.legFR.toe],
            "#ff5d73",
          ),
          K(
            [r.pelvis, r.legBR.hip, r.legBR.knee, r.legBR.paw, r.legBR.toe],
            "#ff5d73",
          ),
          K([r.pelvis].concat(r.tail), "#b07cff"),
          K([r.head, r.earL.base, r.earL.tip], "#5fd38d"),
          K([r.head, r.earR.base, r.earR.tip], "#5fd38d"),
          K([r.pelvis, r.spine, r.chest, r.neck, r.head], "#EAB73C"));
      }
      function uV(e, r, y) {
        const F = y || {},
          K = F.scale || 1;
        (Eq(F.coat), iq.pose && (r = iq.pose(r, gq)));
        let A = K;
        if (e.getTransform) {
          const E = e.getTransform();
          A *= uA(E.a, E.b) || 1;
        }
        const i = A > 3 && !iq.paint,
          h = i ? 1 : 2,
          g = fA(r);
        return (
          fq(g, r, !1),
          e.save(),
          e.translate(F.x || 0, F.y || 0),
          e.scale(K, K),
          F.shadow !== !1 && Aq(e, r, i),
          F.fx !== !1 && qV(e, r, { layer: "back" }, g),
          i && fq(g, r, !0),
          bq(h),
          bA(A, h, g, r),
          F.outline !== !1 &&
            ((e.fillStyle = Uq.sticker),
            Xq(e, Pq(YA, OA.outline, 6)),
            e.fill()),
          (e.fillStyle = jA.fur),
          Xq(e, Pq(YA, 0, 1)),
          e.fill(),
          (hasDarkField = !1),
          iq.paint &&
            (e.save(),
            e.clip(),
            iq.paint(e, g, r, gq, { hi: i, coat: jA }),
            e.restore(),
            Xq(e, Pq(YA, 0, 1))),
          jA.stripe && (e.save(), e.clip(), sV(e, g, r, i), e.restore()),
          DV(e, g, r, A / 1, i),
          F.rim !== !1 && zq(e, A, g),
          F.fx !== !1 &&
            qV(
              e,
              r,
              {
                layer: "front",
                view: F.view && [
                  (F.view[0] - (F.x || 0)) / K,
                  (F.view[1] - (F.y || 0)) / K,
                  (F.view[2] - (F.x || 0)) / K,
                  (F.view[3] - (F.y || 0)) / K,
                ],
              },
              g,
            ),
          F.debug && xV(e, g, K),
          e.restore(),
          g
        );
      }
      const gq = {
          V: dA,
          add: yq,
          sub: pA,
          dot: Wq,
          len: EV,
          nrm: Fq,
          lerpV: Oq,
          cross: hV,
          bez: VV,
          rot: lV,
          mix: Bq,
          clamp: tq,
          smooth: DA,
          project: dq,
          decal: CV,
          strokeDecal: BV,
          band: Tq,
          inkLine: cV,
          sticker: AV,
          LETTERS: Yq,
          COL: Uq,
          SE: B,
          CE: $,
          TAU: HA,
          depthAt: hq,
          BODY: FA,
          TAIL: Qq,
          SKULL: lA,
          EARL: _A,
          EARR: P,
          get DIM() {
            return OA;
          },
          hp: (e, r, y, F) => e._.hp(r, y, F),
          dir: (e, r) => e._.F.dir(r),
          up: (e) => e._.up,
          back: (e) => e._.back,
          spine: (e, r) => VV(e.pelvis, e._.mid, e.chest, r),
          lump: (e, r, y, F, K, A, i, h) => {
            const g = r.headAxes,
              E = dq(r._.hp(y, F, K)),
              S = [dq(g.x), dq(g.y), dq(g.z)],
              G = [A, i, h];
            for (let m = 0; m < 40; m++) {
              const W = (m / 40) * HA,
                T = aA(W),
                MA = z(W);
              let X = 0,
                b = 0,
                _ = 0;
              const t = S.map((Q, M) => {
                const p = (Q.x * T + Q.y * MA) * G[M];
                return ((_ += p * p), p);
              });
              ((_ = rq(_) || 1),
                S.forEach((Q, M) => {
                  ((X += (Q.x * G[M] * t[M]) / _),
                    (b += (Q.y * G[M] * t[M]) / _));
                }),
                m ? e.lineTo(E.x + X, E.y + b) : e.moveTo(E.x + X, E.y + b));
            }
            e.closePath();
          },
          paintFields: (e, solved, layers) => {
            if (!layers || !layers.length || !KA || !hA) return;
            const total = KA * hA;
            const fields = layers.map(() => {
              const arr = new Float32Array(total);
              arr.fill(20);
              return arr;
            });
            const rawCopy = new Float32Array(total);
            const legRanges = [null, null, null, null, null];
            const earRanges = {};
            const capsuleChains = [];
            for (const q of QA) {
              if (q.part >= 1 && q.part <= 4) legRanges[q.part] = q;
              if (q.part >= _A && q.rim === 3) earRanges[q.part] = q;
              // Swept capsule chains for ears (rim === 3), tail, and legs eliminate inter-sphere gaps near sharp ear tips!
              if ((q.part >= _A && q.rim === 3) || q.part === Qq || (q.part >= 1 && q.part <= 4)) {
                capsuleChains.push(q);
              }
            }
            const tipL = solved && solved.earL ? dq(solved.earL.tip) : null;
            const tipR = solved && solved.earR ? dq(solved.earR.tip) : null;

            for (let row = 0, idx = 0; row < hA; row++) {
              const py = tV + row * Kq;
              for (let col = 0; col < KA; col++, idx++) {
                if (YA[idx] > 2.6) continue;
                const px = kq + col * Kq;
                let bestDepth = -1e9;
                let bestK = -1;
                let bestPart = -1;

                // 1. Test individual primitives (body, skull, etc.)
                for (let K = 0; K < Z; K++) {
                  const dx = px - mA[K];
                  const dy = py - lq[K];
                  if (dx * dx + dy * dy > vq[K]) continue;
                  const h = 1 - (dx * dx * aV[K] + 2 * dx * dy * mV[K] + dy * dy * $A[K]);
                  if (h <= 0) continue;
                  const d = xq[K] + MV[K] * dx + w[K] * dy + rq(h * H[K]);
                  if (d > bestDepth) {
                    bestDepth = d;
                    bestK = K;
                    bestPart = o[K];
                  }
                }

                // 2. Test swept capsules along ears, tail, and legs so sharp ear tips never pinch between spheres,
                // while keeping exact un-padded 3D depth at the ear-skull intersection so ear bases never bulge!
                for (let cIdx = 0; cIdx < capsuleChains.length; cIdx++) {
                  const ch = capsuleChains[cIdx];
                  const span = eA(1, ch.b - ch.a);
                  for (let J = ch.a; J < ch.b; J++) {
                    const J1 = J + 1;
                    const sx = mA[J1] - mA[J];
                    const sy = lq[J1] - lq[J];
                    const lenSq = sx * sx + sy * sy;
                    if (lenSq < 1e-4) continue;
                    const t = tq(((px - mA[J]) * sx + (py - lq[J]) * sy) / lenSq, 0, 1);
                    const cx = mA[J] + sx * t;
                    const cy = lq[J] + sy * t;
                    const ox = px - cx;
                    const oy = py - cy;
                    const maxR2 = Bq(vq[J], vq[J1], t) * 1.65 + 4.0;
                    if (ox * ox + oy * oy > maxR2) continue;
                    const aVt = Bq(aV[J], aV[J1], t);
                    const mVt = Bq(mV[J], mV[J1], t);
                    const sAt = Bq($A[J], $A[J1], t);
                    const u2Raw = ox * ox * aVt + 2 * ox * oy * mVt + oy * oy * sAt;
                    const hRaw = 1 - u2Raw;
                    const dPlane =
                      Bq(xq[J], xq[J1], t) +
                      Bq(MV[J], MV[J1], t) * ox +
                      Bq(w[J], w[J1], t) * oy;
                    if (hRaw > 0) {
                      const d = dPlane + rq(hRaw * Bq(H[J], H[J1], t));
                      if (d > bestDepth) {
                        bestDepth = d;
                        bestK = t < 0.5 ? J : J1;
                        bestPart = ch.part;
                      }
                    } else if (ch.part >= _A && bestPart !== lA && dPlane - 2.5 > bestDepth) {
                      // Fill the smoothed 2D ear contour margin (including tip cap t=0) when overlapping body/tail/empty background,
                      // while never encroaching onto the front 3D skull surface (bestPart === lA)!
                      const uFromTip = (J + t - ch.a) / span;
                      if (uFromTip < 0.88) {
                        const pad = Bq(0.52, 0.96, DA(uFromTip, 0.25, 0.88));
                        if (1 - pad * u2Raw > 0) {
                          bestDepth = dPlane - 2.5;
                          bestK = t < 0.5 ? J : J1;
                          bestPart = ch.part;
                        }
                      }
                    }
                  }
                }

                // 2b. Exact 2D ear-SDF alignment outside the 2D skull contour (R[lA] > 0):
                // Guarantees zero gap between the ear's painted fill and zq's Pq(R[ear], 0, 3) rim when an ear overlaps the body!
                if (bestPart !== lA && R[lA] && R[lA][idx] > 0.1) {
                  const rEL = R[_A] ? R[_A][idx] : 30;
                  const rER = R[P] ? R[P][idx] : 30;
                  if (rEL < 0.65 || rER < 0.65) {
                    const ePart = rEL <= rER ? _A : P;
                    const er = earRanges[ePart];
                    if (er && bestPart !== ePart) {
                      let nearK = er.a;
                      let nearD2 = 1e9;
                      for (let K = er.a; K <= er.b; K++) {
                        const dx = px - mA[K];
                        const dy = py - lq[K];
                        const d2 = dx * dx + dy * dy;
                        if (d2 < nearD2) {
                          nearD2 = d2;
                          nearK = K;
                        }
                      }
                      const dEar = xq[nearK] + MV[nearK] * (px - mA[nearK]) + w[nearK] * (py - lq[nearK]);
                      if (dEar - 3.0 > bestDepth) {
                        bestDepth = dEar - 3.0;
                        bestK = nearK;
                        bestPart = ePart;
                      }
                    }
                  }
                }

                // 3. Fallback for smooth-union fillet pixels near ear/neck/limb creases
                if (bestK < 0) {
                  let minU2 = 3.2;
                  for (let K = 0; K < Z; K++) {
                    const dx = px - mA[K];
                    const dy = py - lq[K];
                    let primScale = 1.0;
                    if (o[K] >= _A) {
                      const er = earRanges[o[K]];
                      if (er && K >= er.a && K <= er.b) {
                        const uTip = (K - er.a) / eA(1, er.b - er.a);
                        primScale = Bq(0.78, 1.0, DA(uTip, 0.25, 0.65));
                      }
                    } else if (o[K] >= 1 && o[K] <= 4) {
                      const lr = legRanges[o[K]];
                      if (lr && K >= lr.b - 1) {
                        primScale = 1.38;
                      }
                    }
                    const u2 = (dx * dx * aV[K] + 2 * dx * dy * mV[K] + dy * dy * $A[K]) * primScale;
                    if (u2 < minU2) {
                      minU2 = u2;
                      bestK = K;
                      bestPart = o[K];
                      bestDepth = xq[K] + MV[K] * dx + w[K] * dy;
                    }
                  }
                }
                if (bestK < 0) continue;
                const wx = px;
                const wz = py * B + bestDepth * $;
                const wy = bestDepth * B - py * $;
                const winPart = bestPart;
                let segU = 0;
                if (winPart >= 1 && winPart <= 4 && legRanges[winPart]) {
                  const lr = legRanges[winPart];
                  const span = Math.max(1, lr.b - 1 - lr.a);
                  let wSum = 0;
                  let uSum = 0;
                  for (let K = lr.a; K <= lr.b; K++) {
                    const dx = px - mA[K];
                    const dy = py - lq[K];
                    const u2 = dx * dx * aV[K] + 2 * dx * dy * mV[K] + dy * dy * $A[K];
                    if (u2 < 1.8) {
                      const uVal = K >= lr.b ? 1.0 : (K - lr.a) / span;
                      const wt = Math.exp(-u2 * 2.2);
                      uSum += uVal * wt;
                      wSum += wt;
                    }
                  }
                  segU = wSum > 1e-5 ? uSum / wSum : (bestK >= lr.b ? 1.0 : (bestK - lr.a) / span);
                }
                for (let L = 0; L < layers.length; L++) {
                  fields[L][idx] = layers[L].sdf(wx, wy, wz, winPart, bestK, segU);
                }
              }
            }
            for (let L = 0; L < layers.length; L++) {
              const f = fields[L];
              rawCopy.set(f);
              _q(f, 1);
              // Preserve razor-sharp un-rounded SDF near both ear tips (matching rig.js line 1250!)
              if (tipL && tipR) {
                for (let row = 0, idx = 0; row < hA; row++) {
                  const py = tV + row * Kq;
                  for (let col = 0; col < KA; col++, idx++) {
                    const px = kq + col * Kq;
                    const dL = (px - tipL.x) * (px - tipL.x) + (py - tipL.y) * (py - tipL.y);
                    const dR = (px - tipR.x) * (px - tipR.x) + (py - tipR.y) * (py - tipR.y);
                    const dMin = dL < dR ? dL : dR;
                    if (dMin < 196) {
                      f[idx] = Bq(rawCopy[idx], f[idx], DA(rq(dMin), 6, 14));
                    }
                  }
                }
              }
              const contours = Pq(f, 0, 2);
              if (contours.length) {
                e.fillStyle = layers[L].color;
                Xq(e, contours);
                e.fill();
              }
              if (layers[L].darkRim !== !1) {
                if (!darkField || darkField.length < total) {
                  darkField = new Float32Array(total);
                }
                if (!hasDarkField) {
                  darkField.set(f.subarray(0, total));
                  hasDarkField = !0;
                } else {
                  for (let i = 0; i < total; i++) {
                    if (f[i] < darkField[i]) darkField[i] = f[i];
                  }
                }
              }
            }
          },
        },
        $q = {
          solve: (
            (e) =>
            (r, ...y) => (Eq(), e(iq.pose ? iq.pose(r, gq) : r, ...y))
          )(fA),
          draw: uV,
          drawFx: qV,
          project: dq,
          addAnimal: XA,
          addCoat(id, spec) {
            if (!id || !spec) return null;
            QV[id] = Object.assign({ animal: "cat", stripe: null }, spec);
            return QV[id];
          },
          ANIMALS: wV,
          get animal() {
            return QV[Jq].animal || "cat";
          },
          get DIM() {
            return OA;
          },
          COLORS: Uq,
          COATS: QV,
          ELEVATION: nV,
          get coat() {
            return Jq;
          },
          set coat(e) {
            QV[e] && (Jq = e);
          },
        };
      ((JA.CatRig = $q), typeof module < "u" && (module.exports = $q));
    })(typeof globalThis < "u" ? globalThis : window);
