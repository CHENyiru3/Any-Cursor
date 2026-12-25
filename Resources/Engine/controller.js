// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// CatController — Spring-damper cursor follower, world-space foot-planting IK, shake detector,
// and silent behavioral state machine (walk, run, swat, roll, purr360, spinFall, stretch, sit, sleep).
"use strict";
(function (JA) {
      "use strict";
      const Rq = typeof require < "u" ? require : null,
        nV = JA.CatPose || Rq("./pose.js"),
        B = () => JA.CatClips || Rq("./clips.js"),
        $ = () => JA.CatClips || Rq("./clips.js"),
        {
          sin: z,
          cos: aA,
          sqrt: rq,
          abs: Vq,
          min: gA,
          max: eA,
          exp: vA,
          PI: uA,
          hypot: NA,
          atan2: HA,
          sign: Uq,
          floor: Iq,
        } = Math,
        QV = () => {
          let ZA = JA.CatRig;
          if (!ZA && Rq)
            try {
              ZA = Rq("./rig.js");
            } catch {}
          return (ZA && ZA.ELEVATION) || (22 * uA) / 180;
        },
        mq = uA * 2,
        wV = z(QV()),
        Jq = Math.pow(wV, 0.62),
        jA = (ZA, eq, CA) => (ZA < eq ? eq : ZA > CA ? CA : ZA),
        iq = (ZA, eq, CA) => (
          (CA = jA((CA - ZA) / (eq - ZA), 0, 1)),
          CA * CA * (3 - 2 * CA)
        ),
        OA = (ZA, eq, CA) => ZA + (eq - ZA) * CA,
        Eq = (ZA) => ZA - Iq(ZA),
        XA = nV.wrap,
        tq = (ZA, eq) => eq * Math.tanh(ZA / eq),
        DA = -uA / 4,
        Bq = { left: "pawLeft", right: "pawRight", both: "pawBoth" },
        dA = { left: ["legFL"], right: ["legFR"], both: ["legFL", "legFR"] },
        yq = ["legFL", "legFR", "legBL", "legBR"],
        pA = {
          tow: 0.026,
          towMax: 34,
          back: 200,
          backLag: 0.06,
          lead: [0.045, 0.115],
          look: 0.12,
          turn: 21,
          turnMax: 17,
          dash: 0.3,
          jumpPx: 150,
          walkOn: 20,
          walkOff: 9,
          runOn: 185,
          runOff: 130,
          walkRate: 3.5,
          runRate: 4.6,
          stretch: [1.32, 1.8],
          ease: { walk: 2.4, run: 2.9 },
          stepAt: 9,
          stepMax: 17,
          settleAt: 2.2,
          sitAfter: 1,
          sleepAfter: 2.2,
          faceAfter: 0.5,
          wakePx: 5,
          runWakePx: 26,
          fastWake: 0.26,
          hard: {
            strokes: 4,
            within: 1,
            len: 55,
            speed: 1100,
            each: 420,
            even: 0.25,
          },
          soft: {
            strokes: 3,
            min: 0.45,
            within: 2.6,
            lenMin: 7,
            lenMax: 200,
            durMin: 0.06,
            dur: 0.36,
            speedMin: 40,
            speed: 1100,
            even: 0.3,
            grow: 1.5,
          },
          straight: 1.27,
          cooldown: 1.2,
          quiet: 0.35,
          roll: {
            rate: [1.15, 3],
            px: [250, 4500],
            quiet: 0.16,
            finish: 3.3,
            up: 0.9,
            demo: 1.6,
          },
          touchLift: 44,
          tapMs: 260,
          longPressMs: 480,
          slop: 10,
        };
      class Wq {
        constructor() {
          this.reset();
        }
        reset() {
          ((this.S = []), (this.L = null), (this.k = null));
        }
        add(eq, CA, LA) {
          const IA = this.L;
          if (!IA)
            return (
              (this.L = { x: eq, y: CA, t: LA }),
              (this.k = {
                px: eq,
                py: CA,
                pt: LA,
                ex: eq,
                ey: CA,
                et: LA,
                path: 0,
                pathE: 0,
              }),
              !1
            );
          const UA = NA(eq - IA.x, CA - IA.y),
            mA = this.k;
          if (UA < 2.5)
            return (NA(mA.ex - mA.px, mA.ey - mA.py) < 4 && (mA.pt = LA), !1);
          ((this.L = { x: eq, y: CA, t: LA }), (mA.path += UA));
          const lq = mA.ex - mA.px,
            xq = mA.ey - mA.py,
            Mq = NA(lq, xq);
          if (Mq < 4)
            return (
              (mA.ex = eq),
              (mA.ey = CA),
              (mA.et = LA),
              (mA.pathE = mA.path),
              !1
            );
          const vq = ((eq - mA.ex) * lq + (CA - mA.ey) * xq) / Mq;
          return vq >= 0
            ? ((mA.ex = eq),
              (mA.ey = CA),
              (mA.et = LA),
              (mA.pathE = mA.path),
              !1)
            : -vq < eA(5, 0.1 * Mq)
              ? !1
              : (this.S.push({
                  len: Mq,
                  dur: eA(0.004, (mA.et - mA.pt) / 1e3),
                  path: mA.pathE,
                  ux: lq / Mq,
                  uy: xq / Mq,
                  t0: mA.pt,
                  t: mA.et,
                  mx: (mA.ex + mA.px) / 2,
                  my: (mA.ey + mA.py) / 2,
                }),
                this.S.length > 24 && this.S.shift(),
                (this.k = {
                  px: mA.ex,
                  py: mA.ey,
                  pt: mA.et,
                  ex: eq,
                  ey: CA,
                  et: LA,
                  path: NA(eq - mA.ex, CA - mA.ey),
                  pathE: NA(eq - mA.ex, CA - mA.ey),
                }),
                !0);
        }
        chain(eq, CA) {
          const LA = [];
          for (let IA = this.S.length - 1; IA >= 0; IA--) {
            const UA = this.S[IA],
              mA = LA[LA.length - 1];
            if (
              UA.len < eq ||
              UA.dur > CA ||
              UA.path / UA.len >
                pA.straight + (UA.len < 32 ? 4.5 : 1.5) / UA.len ||
              (mA &&
                (UA.ux * mA.ux + UA.uy * mA.uy > -0.78 || mA.t0 - UA.t > 60))
            )
              break;
            LA.push(UA);
          }
          return LA;
        }
        read(eq) {
          const CA = pA.hard,
            LA = pA.soft,
            IA = this.chain(LA.lenMin, 0.6),
            UA = this.k,
            mA = IA.length && eq - IA[0].t < 420 ? IA : [],
            lq = { kind: null, n: mA.length, x: 0, y: 0, len: 0 };
          if (!mA.length) return lq;
          const xq = mA.slice(0, 2);
          for (const oq of xq)
            ((lq.x += oq.mx / xq.length),
              (lq.y += oq.my / xq.length),
              (lq.len = eA(lq.len, oq.len)));
          const Mq = (oq, Hq) => oq.reduce((jq, GA) => jq + Hq(GA), 0),
            vq = (oq) =>
              gA(...oq.map((Hq) => Hq.len)) / eA(...oq.map((Hq) => Hq.len));
          if (mA.length >= CA.strokes) {
            const oq = mA.slice(0, CA.strokes),
              Hq = Mq(oq, (GA) => GA.len),
              jq = Mq(oq, (GA) => GA.dur);
            if (
              jq <= CA.within &&
              Hq / oq.length >= CA.len &&
              Hq / jq >= CA.speed &&
              oq.every((GA) => GA.len / GA.dur >= CA.each) &&
              vq(oq) >= CA.even
            )
              return ((lq.kind = "hard"), lq);
          }
          const pq = mA.filter(
            (oq) =>
              eq - oq.t0 < LA.within * 1e3 &&
              oq.len <= LA.lenMax &&
              oq.dur >= LA.durMin,
          );
          if (
            pq.length >= LA.strokes &&
            pq.length === mA.slice(0, pq.length).length &&
            pq[pq.length - 1] === mA[pq.length - 1]
          ) {
            const oq = Mq(pq, (w) => w.len),
              Hq = Mq(pq, (w) => w.dur),
              jq = pq.length,
              GA = (w) => Mq(w, (H) => H.len) / Mq(w, (H) => H.dur),
              rV = pq.slice(0, LA.strokes),
              aV = NA(
                rV[0].mx - rV[rV.length - 1].mx,
                rV[0].my - rV[rV.length - 1].my,
              ),
              mV = eA(0.03, (UA.et - UA.pt) / 1e3),
              $A = NA(UA.ex - UA.px, UA.ey - UA.py),
              MV =
                GA(pq.slice(0, 2)) > LA.grow * GA(pq.slice(2)) ||
                ($A > 0.6 * pq[0].len && $A / mV > (LA.grow * 1.25 * oq) / Hq);
            (eq - pq[jq - 1].t0) / 1e3 >= LA.min &&
              Hq / jq <= LA.dur &&
              oq / Hq >= LA.speedMin &&
              oq / Hq < LA.speed &&
              GA(pq.slice(0, 2)) < LA.speed &&
              vq(rV) >= LA.even &&
              aV < (1.1 * oq) / jq &&
              !MV &&
              (lq.kind = "soft");
          }
          return lq;
        }
      }
      const EV = {
          "root.yaw": 1,
          "root.roll": 1,
          "root.pitch": 1,
          "head.yaw": 1,
          "tail.phase": 1,
        },
        Fq = {
          "eyes.phase": 1,
          "fx.phase": 1,
          "spinner.phase": 1,
          "spinner.alpha": 1,
        },
        Oq = [];
      {
        const ZA = nV.rest();
        for (const eq in ZA)
          for (const CA in ZA[eq])
            Fq[eq + "." + CA] || Oq.push([eq, CA, !!EV[eq + "." + CA]]);
      }
      const hV = Oq.length,
        VV = (ZA, eq) => {
          for (let CA = 0; CA < hV; CA++) eq[CA] = ZA[Oq[CA][0]][Oq[CA][1]];
          return eq;
        },
        lV = (ZA, eq) => {
          const CA = gA(1, eq / ZA),
            LA = CA * CA * CA,
            IA = LA * CA,
            UA = IA * CA;
          return [
            1 - 10 * LA + 15 * IA - 6 * UA,
            (CA - 6 * LA + 8 * IA - 3 * UA) * ZA,
          ];
        },
        dq = (ZA, eq) => {
          for (const CA of eq) ZA[CA] = jA(ZA[CA], 0, 1);
        };
      function aq() {
        const ZA = $().clips,
          eq = { C: ZA },
          CA = (UA, mA, lq, xq) => {
            let Mq = mA,
              vq = 1e9;
            for (let pq = 0; pq <= 80; pq++) {
              const oq = OA(mA, lq, pq / 80),
                Hq = ZA[UA].pose(oq);
              let jq = 0;
              for (const GA of ["pelvis", "chest", "head"])
                for (const rV of ["x", "y", "z"])
                  jq += (Hq[GA][rV] - xq[GA][rV]) ** 2;
              jq < vq && ((vq = jq), (Mq = oq));
            }
            return Mq;
          };
        eq.sitAt = CA("lieDown", 0, 0.6, ZA.sit.pose(0));
        const LA = ZA.idle.pose(0);
        eq.riseAt = 0.35;
        for (let UA = 0; UA <= 100; UA++)
          if (ZA.wake.pose(UA / 100).pelvis.y > 0.8 * LA.pelvis.y) {
            eq.riseAt = UA / 100;
            break;
          }
        eq.gait = {};
        for (const UA of ["walk", "run"]) {
          const lq = {
            stride: ZA[UA].strideLength || ($().strideLength || {})[UA] || 60,
            mid: {},
            air: [],
            down: {},
          };
          for (const Mq of yq) lq.mid[Mq] = [1e9, -1e9];
          const xq = [];
          for (let Mq = 0; Mq < 72; Mq++) {
            const vq = ZA[UA].pose(Mq / 72);
            let pq = 1e9;
            for (const oq of yq)
              ((pq = gA(pq, vq[oq].y)),
                (lq.mid[oq][0] = gA(lq.mid[oq][0], vq[oq].z)),
                (lq.mid[oq][1] = eA(lq.mid[oq][1], vq[oq].z)));
            xq.push(pq > 0.4);
          }
          for (const Mq of yq) lq.mid[Mq] = (lq.mid[Mq][0] + lq.mid[Mq][1]) / 2;
          for (let Mq = 0; Mq < 72; Mq++) {
            if (!xq[Mq]) {
              lq.air.push(-1);
              continue;
            }
            let vq = 0,
              pq = 0;
            for (; vq < 72 && xq[(Mq - vq - 1 + 72) % 72];) vq++;
            for (; pq < 72 && xq[(Mq + pq + 1) % 72];) pq++;
            lq.air.push((vq + 0.5) / (vq + pq + 1));
          }
          ((lq.airAt = (Mq) => lq.air[Iq(Eq(Mq) * 72) % 72]),
            (eq.gait[UA] = lq));
        }
        const IA = ZA.pawLeft;
        return (
          (eq.hit = IA.hit || 0.4),
          (eq.reach =
            ((IA.reach && IA.reach.z) || ZA.pawLeft.pose(eq.hit).legFL.z) +
            1.8),
          (eq.spin =
            ((ZA.loading.pose(0.02).spinner.phase -
              ZA.loading.pose(0).spinner.phase +
              1) %
              1) /
            0.02 /
            ZA.loading.duration),
          (eq.spin0 = ZA.loading.pose(0).spinner.phase),
          eq
        );
      }
      function YV(ZA) {
        const eq = Object.assign(
            { x: 0, y: 0, scale: 1, reducedMotion: !1, heading: DA },
            ZA,
          ),
          CA = aq(),
          LA = CA.C;
        let IA = CA.reach;
        let UA = eq.scale,
          mA = !!eq.reducedMotion,
          minX = -1 / 0,
          minY = -1 / 0,
          lq = 1 / 0,
          xq = 1 / 0;
        const Mq = { state: new Set(), hit: new Set(), meow: new Set() },
          vq = (t, Q) => {
            for (const M of [...Mq[t]]) M(Q);
          },
          pq = (t) => t / UA,
          oq = (t) => t / (UA * wV),
          Hq = (t) => t * UA,
          jq = (t) => t * UA * wV,
          GA = { x: eq.x, y: eq.y, t: null, hist: [], seen: !1 },
          rV = new Wq();
        let aV = 0,
          mV = null,
          $A = 0,
          MV = 0,
          w = 0,
          H = { n: 0, kind: null },
          rA = !0,
          f = -1e9,
          wA = -1e9,
          l = -1e9,
          Y = null,
          s = !1,
          o = { x: 0, z: 0 },
          n = { x: 0, z: 0 },
          q = eq.heading,
          V = 0,
          c = 0,
          a = eq.heading;
        ((o.x = pq(GA.x) - IA * z(q)), (o.z = oq(GA.y) - IA * aA(q)));
        let C = { x: pq(GA.x), z: oq(GA.y) },
          I = null,
          L = 0,
          j = !1,
          EA = 0,
          Z = null,
          QA = null,
          FA = null,
          Qq = 0,
          lA = "idle",
          _A = 0,
          P = 0,
          Zq = 0,
          fq = 0,
          bq = 0,
          hq = 0,
          Aq = 0,
          qq = 0,
          Gq = { x: GA.x, y: GA.y },
          KA = 0,
          hA = { name: "idle", t: 0 },
          kq = !1,
          tV = 0,
          Kq = 0,
          SV = 0,
          R = null,
          YA = [],
          TA = null,
          yA = "idle",
          sq = null,
          kA = null;
        const zA = { d: 0, dir: 1, rate: 0, until: -1e9, demo: -1e9 },
          _q = new Float64Array(hV),
          Pq = new Float64Array(hV),
          Xq = new Float64Array(hV),
          Lq = new Float64Array(hV),
          bA = new Float64Array(hV);
        let zq = null,
          Tq = 1 / 60,
          sV = 0,
          CV = 0;
        const BV = { vx: 0, vz: 0, tx: 0, tz: 0, ax: 0, az: 0 },
          DV = { x: 0, v: 0 },
          AV = { yaw: 0, ex: 0, ey: 0, w: 1 },
          Yq = {};
        let IV = null;
        const iV = (t) => t === "spinFall" || t === "purr360",
          cV = (t) => t === "sit" || t === "lieDown" || t === "sleep";
        function yV(t) {
          zq = { dur: t, t: 0, fresh: !0 };
        }
        function qV(t, Q, M) {
          if (iV(hA.name) || hA.name === "lieDown") {
            const p = _q[xV];
            ((q = XA(q + p)),
              (a = XA(a + p)),
              (Pq[xV] -= p),
              (_q[xV] = 0),
              (V = 0));
          }
          ((hA = { name: t, t: M || 0 }), yV(Q));
        }
        const xV = Oq.findIndex((t) => t[0] === "root" && t[1] === "yaw");
        function uV(t, Q, M) {
          if (!isFinite(t) || !isFinite(Q)) return;
          ((M == null || !isFinite(M)) && (M = aV),
            (t = jA(t, minX, lq)),
            (Q = jA(Q, minY, xq)));
          const p = NA(t - GA.x, Q - GA.y),
            J = GA.t == null ? 1e9 : M - GA.t;
          J < 0 && (M = GA.t);
          const u = p > pA.jumpPx && (J > 70 || !GA.seen);
          ((GA.x = t),
            (GA.y = Q),
            (GA.t = M),
            (GA.seen = !0),
            u && (wq(), rV.reset(), (GA.hist.length = 0)),
            GA.hist.push({ x: t, y: Q, t: M }),
            GA.hist.length > 400 && GA.hist.splice(0, 200),
            QA && NA(t - QA.px, Q - QA.py) > 18 && (QA = null),
            !(u || QA) && rV.add(t, Q, M) && gq(M));
        }
        function gq(t) {
          const Q = (H = rV.read(t));
          (Q.n >= 2 && (f = t),
            Q.kind &&
              (hA.name === "spinFall" ||
                kA ||
                !rA ||
                t < wA ||
                (Q.kind === "soft" && (s || t < l || hA.name === "purr360")) ||
                ((Y = Q.kind === "hard" ? "spinFall" : "purr360"), (rA = !1))));
        }
        function wq() {
          const t = NA(pq(GA.x) - o.x, oq(GA.y) - o.z) - IA;
          I = { v: 0, max: jA(t / pA.dash, 500, 9e3) };
        }
        function $q(t, Q, M) {
          const p = Vq(Q) >= Vq(t) ? +Q : +t;
          !p ||
            !isFinite(p) ||
            ((zA.d += jA(p, -600, 600)),
            (zA.dir = Uq(p)),
            (zA.until = eA(
              zA.until,
              (M != null && isFinite(M) ? gA(M, aV + 100) : aV) +
                pA.roll.quiet * 1e3,
            )));
        }
        function e() {
          (rV.reset(), (H = { n: 0, kind: null }), (GA.seen = !1));
        }
        function r(t, Q, M, p) {
          if (
            (Bq[t] || (t = "left"),
            isFinite(Q) && isFinite(M) && Q != null && M != null && uV(Q, M, p),
            (QA = null),
            (FA = null),
            (qq = 0),
            (Gq.x = GA.x),
            (Gq.y = GA.y),
            (KA = 0),
            !(hA.name === "spinFall" || (kA && kA.on)))
          ) {
            if (TA) {
              (TA.push(t), TA.length > 3 && TA.shift());
              return;
            }
            if (I) {
              (y(!0), (TA = [t]));
              return;
            }
            F(t);
          }
        }
        function y(t) {
          const Q = hA.name,
            M = (p) => {
              (qV("idle", p), (lA = "idle"), (P = 0));
            };
          Q === "sit" ||
          Q === "loading" ||
          Q === "roll" ||
          (Q === "lieDown" && hA.t < CA.sitAt + 0.12)
            ? M(0.17)
            : Q === "purr360"
              ? M(0.14)
              : Q === "lieDown" || Q === "sleep"
                ? (qV("wake", Q === "sleep" ? 0.05 : 0.12),
                  (hA.full = !t),
                  t && !mA && (hq = 1))
                : Q === "wake" &&
                  t &&
                  hA.full &&
                  (hA.t > CA.riseAt ? M(0.16) : (hA.full = !1));
        }
        function F(t) {
          if (
            (hA.name === "purr360" && qV("idle", 0.12),
            (cV(hA.name) ||
              hA.name === "wake" ||
              hA.name === "loading" ||
              hA.name === "roll") &&
              (qV("idle", 0.13), (P = 0), (lA = "idle")),
            !R)
          ) {
            ((R = { side: t, t: 0, hit: !1 }), (YA = []));
            return;
          }
          YA.length < 3 ? YA.push(t) : (YA[2] = t);
        }
        function K(t) {
          if (hA.name === "spinFall") return;
          if (
            ((t = t == null || !isFinite(t) ? 1 : jA(+t, 0, 1)),
            (qq = 0),
            (KA = 0),
            (Gq.x = GA.x),
            (Gq.y = GA.y),
            vq("meow", { loud: t }),
            (hA.name === "lieDown" ||
              hA.name === "sleep" ||
              hA.name === "wake") &&
              (qV("idle", 0.16), (P = 0), (lA = "idle")),
            !sq)
          ) {
            sq = { t: 0, clock: 0, loud: t, to: t };
            return;
          }
          const Q = B().MEOW,
            M = B().meowAt;
          if (((sq.to = t), sq.t > Q.down)) {
            const p = M(sq.t);
            let J = 0.05,
              u = Q.up;
            for (let D = 0; D < 12; D++) {
              const U = (J + u) / 2;
              M(U) < p ? (J = U) : (u = U);
            }
            sq.t = J;
          } else sq.t > Q.up && (sq.t = Q.up);
        }
        function A(t) {
          if (hA.name === "spinFall") return !1;
          ((t = t || {}),
            (QA = null),
            (Z = null),
            (FA = null),
            (TA = null),
            (R = null),
            (YA = []),
            (KA = 0),
            hA.name !== "idle" && (qV("idle", 0.16), (P = 0), (lA = "idle")));
          const Q = kA;
          return (
            (kA = {
              on: !0,
              g: Q ? Q.g : 0,
              h: t.height || 0,
              dy: t.dy || 0,
              off: Q ? Q.off : 0,
              t: Q ? Q.t : 0,
              until: t.until || 1 / 0,
              x: 0,
              z: 0,
              c: 0,
              s: 0,
            }),
            !0
          );
        }
        function i() {
          kA && (kA.on = !1);
        }
        function h(t) {
          if ((kA && kA.until < 1 / 0 && i(), !LA[t])) return;
          ((QA = null), (I = null), (Z = null), (FA = null));
          const Q = () => {
              ((qq = 0), (Gq.x = GA.x), (Gq.y = GA.y), (KA = 24));
            },
            M = Object.keys(Bq).find((p) => Bq[p] === t);
          if (M) {
            hA.name !== "spinFall" && (F(M), (qq = 0));
            return;
          }
          if (((R = null), (YA = []), (TA = null), iV(t))) {
            ((Y = t), (rA = !1), Q());
            return;
          }
          if (t === "meow") {
            K(1);
            return;
          }
          if (t === "stretch") {
            (Q(), A({ until: aV + 2400 }));
            return;
          }
          if (t === "roll") {
            ((zA.dir = 1),
              (zA.rate = 1800),
              (zA.demo = aV + pA.roll.demo * 1e3),
              (zA.until = zA.demo),
              Q());
            return;
          }
          if (t === "loading") {
            ((tV = aV + 4e3), Q());
            return;
          }
          if (t === "walk" || t === "run") {
            const p = t === "run" && !mA,
              J = p ? 135 : 46,
              u = p ? 340 : 105,
              cx = isFinite(minX) && isFinite(lq) ? (minX + lq) / 2 : isFinite(lq) ? lq / 2 : null,
              cy = isFinite(minY) && isFinite(xq) ? (minY + xq) / 2 : isFinite(xq) ? xq / 2 : null,
              D = cx != null ? pq(cx) - o.x : 1,
              U = cy != null ? oq(cy) - o.z : 0,
              k = D * aA(q) - U * z(q) >= 0 ? 1 : -1;
            if ((y(!0), hA.name === "spinFall")) return;
            ((QA = {
              t: 0,
              dur: (mq * J) / u,
              r: J,
              s: k,
              yaw: q,
              x: pq(GA.x),
              z: oq(GA.y),
              px: GA.x,
              py: GA.y,
            }),
              Q());
            return;
          }
          if ((Q(), cV(t))) {
            if (Vq(XA(S() - q)) > 0.05 || hA.name === "spinFall") {
              (hA.name !== "idle" && (qV("idle", 0.16), (P = 0)),
                (lA = "idle"),
                (FA = t));
              return;
            }
            g(t);
          } else
            t === "idle"
              ? (qV("idle", 0.16), (P = 0), (lA = "idle"))
              : (qV(t, 0.32), (hA.full = !0));
        }
        function g(t) {
          ((FA = null),
            (qq = t === "sleep" ? pA.sleepAfter : pA.sitAfter),
            qV(t, t === "lieDown" ? 0.16 : 0.32));
        }
        function E() {
          const t = GA.hist;
          if (t.length < 2) return { x: 0, y: 0 };
          const Q = eA(aV, t[t.length - 1].t),
            M = Q - 50;
          let p = t.length - 1;
          for (; p > 0 && t[p].t > M;) p--;
          let J = t[p];
          if (J.t < M && p + 1 < t.length) {
            const D = t[p + 1],
              U = jA((M - J.t) / eA(1, D.t - J.t), 0, 1);
            J =
              D.t - J.t > 120 ? D : { x: OA(J.x, D.x, U), y: OA(J.y, D.y, U) };
          }
          const u = t[t.length - 1];
          return { x: (u.x - J.x) / 0.05, y: (u.y - J.y) / 0.05 };
        }
        function S() {
          const t = XA(q),
            Q = -1.35,
            M = -0.5,
            p = (D) => {
              const U = Hq(pq(GA.x) - IA * z(D)),
                k = jq(oq(GA.y) - IA * aA(D)),
                loX = isFinite(minX) ? minX / UA : -1e9,
                hiX = isFinite(lq) ? lq / UA : 1e9,
                loY = isFinite(minY) ? minY : -1e9;
              return (
                0.06 * eA(0, loX + 20 - U / UA, U / UA - (hiX - 20)) +
                (k > loY + 60 * UA && k < xq ? 0 : 50)
              );
            };
          if (t > Q && t < M && !p(t)) return t;
          let J = null,
            u = 1e9;
          for (let D = -20; D <= 20; D++) {
            const U = (D * uA) / 20,
              k =
                Vq(XA(U - t)) +
                3 * Vq(XA(U - jA(U, Q + 0.25, M - 0.25))) +
                p(U);
            k < u && ((u = k), (J = U));
          }
          return J;
        }
        function G(t, Q, M) {
          let p = Q.x - o.x,
            J = Q.z - o.z,
            u = NA(p, J) || 1e-6;
          const D = NA(M.x, M.z * Jq);
          (!j && L > 7 && D > 110 && !$A && !Z && (j = !0),
            j &&
              (D < 70 || $A || p * M.x + J * M.z > 0.3 * IA * NA(M.x, M.z)) &&
              (j = !1));
          const U = OA(pA.lead[0], pA.lead[1], iq(150, 420, D)) * (1 - $A);
          let k = M.x * U,
            N = M.z * U;
          const v = NA(k, N),
            O = 1.6 * IA;
          v > O && ((k *= O / v), (N *= O / v));
          const oA = p + k,
            tA = J + N;
          Z
            ? (a = XA(a + jA(XA(Z.to - a), -Z.w * t, Z.w * t)))
            : j
              ? (a = HA(M.x, M.z))
              : $A < 0.3 &&
                NA(oA, tA) > OA(0.45, 0.2, iq(150, 420, D)) * IA &&
                (a = HA(oA, tA));
          let qA = XA(a - q);
          (Vq(qA) > 2.6 && !c && (c = z(q) > 0 ? -1 : 1),
            Vq(qA) > 2.4 && c && Uq(qA) !== c
              ? (qA += mq * c)
              : (c = Vq(qA) > 0.6 ? Uq(qA) : 0));
          const AA = pA.turn,
            sA = AA * AA * qA - 2 * AA * V;
          ((V = jA(V + sA * t, -pA.turnMax, pA.turnMax)), (q = XA(q + V * t)));
          const RA = o.x,
            cA = o.z;
          if (Z) {
            const d = Q.x - IA * z(q) - o.x,
              BA = Q.z - IA * aA(q) - o.z,
              WA = gA(1, (700 * t) / (NA(d, BA) || 1));
            ((o.x += d * WA), (o.z += BA * WA));
          } else if (u > IA) {
            let d = u - IA,
              BA;
            (I
              ? ((I.max = eA(I.max, d / 0.35)),
                (I.v = gA(I.v + (I.max / 0.07) * t, I.max, d / 0.055 + 40)),
                (BA = eA(0, d - I.v * t)),
                BA < 5 && (I = null))
              : (BA = gA(d * vA(-t / pA.tow), pA.towMax)),
              (o.x += (p / u) * (d - BA)),
              (o.z += (J / u) * (d - BA)));
          } else I = null;
          if (!Z && !I) {
            ((p = Q.x - o.x), (J = Q.z - o.z), (u = NA(p, J) || 1e-6));
            const d = z(q),
              BA = aA(q),
              WA = u < 0.45 * IA ? 1 : iq(-0.1, 0.7, (p * d + J * BA) / u),
              x = p - IA * d,
              iA = J - IA * BA,
              nA = NA(x, iA),
              SA =
                pA.back *
                (nA / (NA(x, iA * Jq) || 1)) *
                WA *
                (1 - 0.92 * iq(260, 700, D)) *
                (u < IA + 0.5 ? 1 : 0.4) *
                (j ? 0.15 : 1),
              cq = iq(4, 13, L) * (1 - iq(95, 125, D)),
              VA = M.x * d + M.z * BA,
              Sq =
                (1 - 0.85 * cq * iq(4, 25, -VA)) *
                gA(nA * (1 - vA(-t / pA.backLag)), SA * t);
            if (
              (nA > 1e-6 && ((o.x += (x / nA) * Sq), (o.z += (iA / nA) * Sq)),
              VA < -4)
            ) {
              L = gA(60, L - VA * t * NA(d, BA * Jq));
              const oV = M.x * BA - M.z * d;
              (Vq(oV) > 0.3 * D ? L < 10 : !EA) &&
                (EA = Vq(oV) > 0.3 * D ? (oV > 0 ? -1 : 1) : d > 0 ? 1 : -1);
              const gV = gA(5.5 * cq * -VA, 430) * t;
              ((o.x += BA * gV * EA), (o.z -= d * gV * EA));
            } else ((L = eA(0, L - 40 * t - eA(0, VA) * t)), L || (EA = 0));
          }
          ((n.x = (o.x - RA) / t), (n.z = (o.z - cA) / t));
        }
        function m(t) {
          let Q = 0,
            M = 1e9;
          const p = aA(q),
            J = z(q);
          for (let u = 0; u < 24; u++) {
            const D = LA[t].pose(u / 24);
            let U = 0;
            for (const k of yq) {
              const N = Yq[k];
              if (!N) return 0;
              const v = N.x - o.x,
                O = N.z - o.z,
                oA = v * J + O * p;
              U += (oA - D[k].z) ** 2 + 2 * (N.y - D[k].y) ** 2;
            }
            U < M && ((M = U), (Q = u / 24));
          }
          return Q;
        }
        function W(t, Q) {
          if (
            ((t = jA(+t || 0, 0, 0.05)),
            (aV = Q != null && isFinite(Q) ? Q : aV + t * 1e3),
            t < 1e-4)
          ) {
            if (IV) return IV;
            t = 1e-4;
          }
          const M = E(),
            p = NA(M.x, M.y),
            J = NA(GA.x - Gq.x, GA.y - Gq.y);
          qq += t;
          const u = eA(
              KA,
              hA.name === "sleep" || hA.name === "lieDown"
                ? pA.wakePx
                : cV(hA.name)
                  ? 3.5
                  : 2.5,
            ),
            D = J > u;
          if (
            (H.n && aV - f > pA.quiet * 1e3 && (H = { n: 0, kind: null }),
            aV - f > pA.quiet * 1e3 &&
              aV > wA &&
              !iV(hA.name) &&
              ((rA = !0), (s = !1)),
            kA && ((qq = 0), aV > kA.until && i()),
            Y)
          ) {
            const xA = Y;
            ((Y = null),
              (xA === "purr360" && hA.name === "spinFall") ||
                ((R = null),
                (YA = []),
                (TA = null),
                (Z = null),
                (QA = null),
                (I = null),
                qV(xA, 0.1),
                (hA.hx = $A > 0 ? MV : C.x),
                (hA.hz = $A > 0 ? w : C.z),
                (hA.len = pq(H.len || 40)),
                xA === "purr360" && ((rA = !0), (hA.far = 0)),
                (s = !0)));
          }
          (t > 0 &&
            (zA.rate +=
              ((aV < zA.demo ? 1800 : Vq(zA.d) / t) - zA.rate) *
              (1 - vA(-t / 0.14))),
            (zA.d = 0));
          const U = aV < zA.until;
          if (
            U &&
            hA.name !== "roll" &&
            hA.name !== "spinFall" &&
            !R &&
            !TA &&
            !kA
          ) {
            ((QA = null),
              (Z = null),
              (FA = null),
              qV("roll", 0.15),
              (hA.v = 0),
              (hA.sum = 0));
            const xA = ((65 * uA) / 180) * (z(q) > 0 ? 1 : -1);
            !I && Qq < pA.walkOn && (Z = { to: xA, w: 260 / IA });
          }
          const k = hA,
            N = LA[k.name],
            v = mA && iV(k.name) ? 1.5 : N.duration;
          if (k.name === "spinFall")
            ((k.t += t / v),
              (qq = 0),
              (Gq.x = GA.x),
              (Gq.y = GA.y),
              k.t >= 1 &&
                (qV("idle", 0.12),
                (lA = "idle"),
                (P = 0),
                (wA = aV + pA.cooldown * 1e3),
                (rA = !1),
                NA(pq(GA.x) - o.x, oq(GA.y) - o.z) > IA + 30 && wq()));
          else if (k.name === "purr360") {
            ((k.t += t / v),
              (qq = 0),
              (Gq.x = GA.x),
              (Gq.y = GA.y),
              (k.far =
                NA(pq(GA.x) - k.hx, oq(GA.y) - k.hz) > eA(80, k.len * 1.2)
                  ? k.far + t
                  : 0));
            const xA = k.far > 0.14;
            (k.t >= 1 || xA) &&
              (qV("idle", xA ? 0.14 : 0.1),
              (lA = "idle"),
              (P = 0),
              (l = aV + pA.cooldown * 1e3));
          } else if (k.name === "wake") {
            const xA = !k.full;
            ((k.t += t / (xA ? pA.fastWake / CA.riseAt : N.duration)),
              k.full &&
                (J > eA(pA.runWakePx, KA) || (p > 260 && J > KA + 8)) &&
                y(!0),
              (xA ? k.t >= CA.riseAt : k.t >= 1) &&
                (qV("idle", xA ? 0.18 : 0.05),
                (lA = "idle"),
                (P = 0),
                (qq = 0),
                (Gq.x = GA.x),
                (Gq.y = GA.y),
                (KA = 0)));
          } else if (cV(k.name))
            ((k.t += t / N.duration),
              D || (kq && !R)
                ? y(J > pA.runWakePx || p > 260 || kq)
                : k.name === "lieDown" && k.t >= 1
                  ? qV("sleep", 0.05)
                  : k.name === "sit" &&
                    qq > pA.sleepAfter &&
                    qV("lieDown", 0.12, CA.sitAt));
          else if (k.name === "loading") k.t += t / N.duration;
          else if (k.name === "roll") {
            const xA = pA.roll;
            qq = 0;
            const uq = U
              ? zA.dir *
                OA(xA.rate[0], xA.rate[1], iq(xA.px[0], xA.px[1], zA.rate))
              : (Uq(k.v) || 1) * eA(Vq(k.v), xA.finish);
            k.v += (uq - k.v) * (1 - vA(-t / 0.07));
            const PA = k.t - xA.up;
            ((k.t += k.v * t), (k.sum += Vq(k.v) * t));
            const Cq = k.t - xA.up,
              Dq = Iq(PA) !== Iq(Cq) || mA;
            !U &&
              Dq &&
              (k.sum > 0.6 || mA) &&
              ((k.t = mA ? k.t : xA.up),
              qV("idle", 0.26),
              (lA = "idle"),
              (P = 0),
              (Gq.x = GA.x),
              (Gq.y = GA.y),
              (KA = 0));
          }
          const O = qq;
          (D &&
            hA.name !== "wake" &&
            ((qq = 0),
            (Gq.x = GA.x),
            (Gq.y = GA.y),
            (KA = 0),
            Z && J > 0 && (Z = null)),
            (R || I || QA) && (qq = gA(qq, 0.05)));
          const oA = kq || aV < tV,
            tA = !kA && H.n >= 2 && !iV(hA.name) && !QA;
          kA &&
            (kA.off += ((kA.on ? kA.dy : 0) - kA.off) * (1 - vA(-t / 0.06)));
          const qA = pq(GA.x),
            AA = oq(GA.y + (kA ? kA.off : 0));
          let sA = { x: M.x / UA, z: M.y / (UA * wV) },
            RA = { x: qA, z: AA };
          if (tA) {
            const xA = pq(H.x),
              uq = oq(H.y);
            ($A < 0.02 && ((MV = xA), (w = uq)),
              (MV += (xA - MV) * (1 - vA(-t / 0.1))),
              (w += (uq - w) * (1 - vA(-t / 0.1))),
              NA(qA - MV, AA - w) > pq(H.len) * 1.25 + 40 &&
                (H = { n: 0, kind: null }));
          }
          if (
            (($A += ((tA ? 1 : 0) - $A) * (1 - vA(-t / 0.05))),
            $A < 0.003 && ($A = 0),
            $A &&
              ((RA.x = OA(RA.x, MV, $A)),
              (RA.z = OA(RA.z, w, $A)),
              (sA.x *= 1 - $A),
              (sA.z *= 1 - $A)),
            hA.name === "purr360" &&
              ((RA.x = hA.hx), (RA.z = hA.hz), (sA.x = sA.z = 0)),
            QA)
          ) {
            QA.t += t;
            const xA = gA(1, QA.t / QA.dur),
              uq = (xA - (z(mq * xA) / mq) * 0.35) * mq,
              PA = QA,
              Cq = PA.x + PA.s * PA.r * aA(PA.yaw),
              Dq = PA.z - PA.s * PA.r * z(PA.yaw),
              Nq = PA.yaw - (PA.s * uA) / 2,
              RV = Nq + PA.s * uq,
              kV = { x: Cq + PA.r * z(RV), z: Dq + PA.r * aA(RV) };
            ((sA = { x: (kV.x - C.x) / t, z: (kV.z - C.z) / t }),
              (RA = kV),
              xA >= 1 && (QA = null));
          }
          if (
            (FA && (D || hA.name !== "idle") && (FA = null),
            FA && !Z && NA(qA - o.x - IA * z(q), AA - o.z - IA * aA(q)) < 6)
          ) {
            const xA = S();
            Vq(XA(xA - q)) > 0.05 ? (Z = { to: xA, w: 150 / IA }) : g(FA);
          }
          const cA =
            hA.name === "idle" &&
            !kA &&
            !R &&
            !I &&
            !$A &&
            lA === "idle" &&
            !FA;
          if (cA && !Z && !iV(hA.name) && qq > (oA ? 0.2 : pA.faceAfter)) {
            const xA = S();
            Vq(XA(xA - q)) > 0.25 && (Z = { to: xA, w: 95 / IA });
          }
          if (
            (cA &&
              !Z &&
              sq &&
              sq.t < 0.5 &&
              aA(q) < 0.45 &&
              (Z = { to: S(), w: 330 / IA }),
            Z && (Vq(XA(Z.to - q)) < 0.03 || R) && (Z = null),
            hA.name === "spinFall" &&
              hA.t > 0.05 &&
              hA.t < 0.4 &&
              ((q = XA(
                q + XA(DA - q) * gA(1, t / (0.4 - hA.t) / LA.spinFall.duration),
              )),
              (a = q)),
            hA.name !== "spinFall" &&
              !cV(hA.name) &&
              !(hA.name === "wake" && hA.full))
          ) {
            const xA = eA(1, Math.ceil(t / 0.006)),
              uq = t / xA;
            let PA = 0,
              Cq = 0;
            for (let Dq = 1; Dq <= xA; Dq++)
              (G(
                uq,
                { x: OA(C.x, RA.x, Dq / xA), z: OA(C.z, RA.z, Dq / xA) },
                sA,
              ),
                (PA += n.x / xA),
                (Cq += n.z / xA));
            ((n.x = PA), (n.z = Cq));
          } else ((n.x = n.z = 0), (V *= vA(-t / 0.05)));
          C = RA;
          const d = aA(q),
            BA = z(q),
            WA = NA(BA, d * 0.72),
            x = n.x * BA + n.z * d,
            iA = NA(n.x, n.z);
          if (
            ((Qq +=
              (NA(x, 0.45 * (n.x * d - n.z * BA)) - Qq) * (1 - vA(-t / 0.045))),
            TA)
          ) {
            const xA = NA(qA - o.x, AA - o.z) - IA,
              uq = I ? xA / eA(I.v, 1) : 0;
            if (!I || uq < 0.07) {
              const PA = TA;
              TA = null;
              for (const Cq of PA) F(Cq);
            }
          }
          const nA = Qq * WA;
          if (hA.name === "idle") {
            const xA = lA;
            (kA && lA === "run" && (lA = "walk"),
              (Zq = nA < pA.walkOff ? Zq + t : 0),
              mA
                ? (lA = nA > pA.walkOn ? "walk" : Zq > 0.05 ? "idle" : lA)
                : lA === "run"
                  ? nA < pA.runOff && (lA = nA < pA.walkOn ? "idle" : "walk")
                  : nA > pA.runOn &&
                      !kA &&
                      (fq += t) > 0.07 * (1 - iq(190, 290, nA))
                    ? (lA = "run")
                    : lA === "walk"
                      ? Zq > 0.05 && (lA = "idle")
                      : nA > pA.walkOn && !Z && (lA = "walk"),
              nA <= pA.runOn && (fq = 0),
              lA !== xA &&
                (lA === "idle"
                  ? ((P = 0), yV(0.17))
                  : ((_A = m(lA)), yV(xA === "idle" ? 0.13 : 0.11))),
              lA === "idle" && (P += t / LA.idle.duration));
          }
          let SA = 1;
          bq = 0;
          let cq = 0;
          if (hA.name === "idle" && lA !== "idle") {
            const xA = CA.gait[lA],
              uq = lA === "walk" ? pA.walkRate : pA.runRate,
              PA = OA(pA.stretch[0], pA.stretch[1], d ** 4);
            SA = jA(Qq / (xA.stride * pA.ease[lA]), 1, PA);
            let Cq = (Vq(x) > 0.4 * iA ? x : 0) / (xA.stride * SA);
            const Dq = uq * 1.02;
            if (
              ((bq = lA === "run" || mA ? iq(1, 1.25, Vq(Cq) / Dq) : 0),
              lA === "run" && bq > 0)
            ) {
              const Nq = jA(Vq(Cq) / Dq, 1, 4),
                RV = xA.airAt(_A);
              ((Cq =
                Uq(Cq) *
                (RV >= 0
                  ? OA(Dq, 2.7, iq(1, 2, Nq))
                  : Dq * OA(1, 1.45, iq(1, 2, Nq)))),
                (cq = RV >= 0 ? z(uA * RV) * 9 * iq(1, 2.4, Nq) : 0));
            } else Cq = jA(Cq, -Dq, Dq);
            (lA === "run" && Vq(Cq) < 1.6 && (Cq = Cq < -0.3 ? Cq : 1.6),
              (_A = Eq(_A + Cq * t)));
          }
          if (
            ((Aq += (cq - Aq) * (1 - vA(-t / 0.03))),
            hA.name === "idle" &&
              !R &&
              !TA &&
              !I &&
              !QA &&
              !Z &&
              !$A &&
              lA === "idle" &&
              !FA &&
              (cA || mA) &&
              (oA
                ? qq > 0.22 && qV("loading", 0.3)
                : qq > pA.sitAfter && qV("sit", 0.34)),
            hA.name === "loading")
          ) {
            if (D) (qV("idle", 0.16), (lA = "idle"), (P = 0));
            else if (!oA) {
              const xA = hA.t;
              (qV("sit", 0.2, xA % 1), (qq = eA(qq, pA.sitAfter)));
            }
          }
          let VA;
          const Sq = hA.name;
          if (Sq === "idle") {
            if (lA === "idle") VA = LA.idle.pose(mA ? 0 : Eq(P));
            else if (mA && bq > 0) VA = LA.idle.pose(0);
            else if (((VA = LA[lA].pose(_A)), SA > 1))
              for (const xA of yq)
                VA[xA].z =
                  CA.gait[lA].mid[xA] + (VA[xA].z - CA.gait[lA].mid[xA]) * SA;
          } else
            mA && Sq === "roll"
              ? (VA = LA.roll.pose(0.86))
              : mA && iV(Sq)
                ? ((VA = LA[Sq].pose(Sq === "spinFall" ? 0.74 : 0.5)),
                  Sq === "purr360" && (VA.root.yaw = 0))
                : (VA = LA[Sq].pose(LA[Sq].loop ? Eq(hA.t) : gA(1, hA.t), q));
          if ((R && T(VA, t), kA)) {
            const xA = !I && NA(qA - o.x, AA - o.z) < IA + 34;
            if (
              ((kA.t += t),
              (kA.g +=
                ((kA.on && xA && Sq === "idle" ? 1 : 0) - kA.g) *
                (1 - vA(-t / 0.075))),
              Sq === "spinFall" || (!kA.on && kA.g < 0.01))
            )
              kA = null;
            else {
              const uq = B().stretchAt(
                  mA ? 0 : Eq(kA.t / LA.stretch.duration),
                  kA.h,
                ),
                PA = kA.g;
              for (const [Cq, Dq] of [
                ["pelvis", 0.85],
                ["chest", 0.9],
                ["head", 0.9],
                ["earL", 1],
                ["earR", 1],
                ["tail", 0.9],
              ])
                for (const Nq in VA[Cq])
                  VA[Cq][Nq] = OA(VA[Cq][Nq], uq[Cq][Nq], PA * Dq);
              for (const Cq of ["legBL", "legBR"]) VA[Cq].z += -5 * PA;
              for (const Cq of ["legFL", "legFR"])
                for (const Dq in VA[Cq])
                  VA[Cq][Dq] = OA(VA[Cq][Dq], uq[Cq][Dq], PA);
            }
          }
          sq &&
            ((sq.t += t / LA.meow.duration),
            (sq.clock += t),
            (sq.loud += (sq.to - sq.loud) * (1 - vA(-t / 0.05))),
            (qq = gA(qq, 0.1)),
            sq.t >= 1 || Sq === "spinFall"
              ? (sq = null)
              : B().scream(VA, B().meowAt(sq.t), sq.loud, mA ? 0 : sq.clock));
          const oV = R ? dA[R.side] : kA && kA.g > 0.02 ? dA.both : [];
          if ((VV(VA, Xq), zq)) {
            if (zq.fresh) {
              zq.fresh = !1;
              for (let PA = 0; PA < hV; PA++) {
                let Cq = _q[PA] - Xq[PA],
                  Dq = _q[PA] - Pq[PA];
                (Oq[PA][2] && ((Cq = XA(Cq)), (Dq = XA(Dq))), (Dq /= Tq));
                const Nq = (3 * Vq(Cq)) / zq.dur;
                ((Lq[PA] = Cq),
                  (bA[PA] =
                    Dq * Cq > 0
                      ? Uq(Dq) * gA(Vq(Dq), Nq * 0.5)
                      : Uq(Dq) * gA(Vq(Dq), Nq)));
              }
            }
            zq.t += t;
            const xA = lV(zq.dur, zq.t),
              uq = lV(zq.dur * 1.6, zq.t);
            for (let PA = 0; PA < hV; PA++) {
              const Cq = Oq[PA][0] === "tail" ? uq : xA;
              Xq[PA] += Lq[PA] * Cq[0] + bA[PA] * Cq[1];
            }
            for (let PA = 0; PA < hV; PA++) VA[Oq[PA][0]][Oq[PA][1]] = Xq[PA];
            (dq(VA.fx, [
              "zzz",
              "hearts",
              "stars",
              "impactL",
              "impactR",
              "purr",
              "meow",
              "loud",
            ]),
              dq(VA.eyes, ["open", "happy", "dizzy"]));
            for (const PA of yq)
              ((VA[PA].curl = jA(VA[PA].curl, 0, 1)),
                VA.root.roll || (VA[PA].y = eA(VA[PA].y, 0)));
            zq.t >= zq.dur * 1.6 && (zq = null);
          }
          (Pq.set(_q),
            _q.set(Xq),
            (Tq = t),
            (sV = { sleep: 1, spinFall: 1, purr360: 1 }[Sq]
              ? VA.fx.phase
              : Eq(sV + t * 0.35)),
            (VA.fx.phase = sV),
            Sq === "spinFall" ? (CV = VA.eyes.phase) : (VA.eyes.phase = CV),
            (SV += ((oA ? 1 : 0) - SV) * (1 - vA(-t / 0.06))),
            SV < 0.004 ? ((SV = 0), (Kq = 0)) : (Kq += t * CA.spin),
            (VA.spinner.alpha = gA(1, SV * 1.02)),
            (VA.spinner.phase = Eq(CA.spin0 + Kq)),
            MA(VA, t, sA, qA, AA, p),
            (hq = eA(0, hq - t / 0.3)));
          const pV = mA ? 0 : 4.5 * iq(9, 15, Vq(V)) * (Sq === "idle" ? 1 : 0),
            eV = mA ? 0 : Aq + 11 * z(uA * hq) + pV;
          (eV > 0 &&
            ((VA.root.y += eV),
            (VA.shadow.scale *= 1 - 0.012 * eV),
            (VA.shadow.alpha *= 1 - 0.015 * eV)),
            X(VA, t, Sq, oV, eV),
            (VA.root.yaw += q));
          const nq =
            Sq === "spinFall"
              ? Sq
              : R
                ? Bq[R.side]
                : kA && kA.on
                  ? "stretch"
                  : sq
                    ? "meow"
                    : Sq === "purr360" || Sq === "roll"
                      ? Sq
                      : oA
                        ? "loading"
                        : Sq === "idle"
                          ? Z
                            ? "walk"
                            : lA
                          : Sq;
          if (
            ((IV = {
              pose: VA,
              x: Hq(o.x),
              y: jq(o.z),
              scale: UA,
              state: nq,
              hotspot: { x: GA.x, y: GA.y },
              grip:
                kA && kA.g > 0.02
                  ? { x: Hq(kA.x), y: jq(kA.z), g: kA.g, on: kA.on }
                  : null,
              away: NA(Hq(o.x + IA * z(q)) - GA.x, jq(o.z + IA * aA(q)) - GA.y),
            }),
            nq !== yA)
          ) {
            const xA = yA;
            ((yA = nq), vq("state", { state: nq, prev: xA }));
          }
          return (
            R &&
              R.now &&
              ((R.now = !1), vq("hit", { side: R.side, x: GA.x, y: GA.y })),
            IV
          );
        }
        function T(t, Q) {
          const M = () => Bq[R.side],
            p = YA.length ? 1.7 : 1;
          if (
            ((R.t += (Q / LA[M()].duration) * (R.t < CA.hit ? p : p * 1.25)),
            R.t >= CA.hit &&
              !R.hit &&
              ((R.hit = !0), (R.now = !0), (R.hx = C.x), (R.hz = C.z)),
            YA.length &&
              R.hit &&
              !R.now &&
              R.t > CA.hit + 0.08 &&
              ((R = { side: YA.shift(), t: 0.1, hit: !1, chained: !0 }),
              yV(0.07)),
            R.t >= 1)
          ) {
            ((R = null), (qq = 0));
            return;
          }
          const J = LA[M()],
            u = J.pose(R.t, q),
            D = J.pose(0, q),
            U = dA[R.side],
            k = lA === "idle" ? 0 : 1;
          R.mv = R.mv == null ? k : R.mv + (k - R.mv) * (1 - vA(-Q / 0.05));
          const N = (R.chained ? 1 : iq(0, 0.1, R.t)) * (1 - iq(0.76, 1, R.t)),
            v = R.mv;
          for (const O in u) {
            if (O === "spinner" || O === "shadow") continue;
            if (U.includes(O)) {
              for (const tA in u[O]) t[O][tA] = OA(t[O][tA], u[O][tA], N);
              continue;
            }
            const oA =
              O === "fx"
                ? 1
                : yq.includes(O)
                  ? 1 - v
                  : O === "pelvis"
                    ? 1 - 0.55 * v
                    : O === "root"
                      ? 1 - 0.6 * v
                      : O === "chest"
                        ? 1 - 0.3 * v
                        : 1 - 0.15 * v;
            for (const tA in u[O])
              (O === "fx" && tA === "phase") ||
                (t[O][tA] += (u[O][tA] - D[O][tA]) * oA);
          }
        }
        function MA(t, Q, M, p, J, u) {
          const D = hA.name,
            U = D === "idle" && !mA,
            k = BV;
          AV.w +=
            ((U ? 1 : D === "sit" || D === "loading" ? 0.25 : 0) - AV.w) *
            (1 - vA(-Q / 0.09));
          const N = Q / 4;
          for (let SA = 0; SA < 4; SA++)
            ((k.vx += (n.x - k.vx) * (1 - vA(-N / 0.03))),
              (k.vz += (n.z - k.vz) * (1 - vA(-N / 0.03))),
              (k.ax += ((k.vx - k.tx) * 300 - k.ax * 17) * N),
              (k.az += ((k.vz - k.tz) * 300 - k.az * 17) * N),
              (k.tx += k.ax * N),
              (k.tz += k.az * N),
              (DV.v += ((jA(V, -9, 9) * 0.075 - DV.x) * 210 - DV.v * 13) * N),
              (DV.x += DV.v * N));
          if (mA) return;
          const v = aA(q),
            O = z(q),
            oA = k.tx - k.vx,
            tA = k.tz - k.vz,
            qA = AV.w,
            AA = tq((oA * O + tA * v) * 0.02, 6) * qA,
            sA = tq((oA * v - tA * O) * 0.016, 4) * qA;
          ((t.pelvis.z += AA * 0.4),
            (t.chest.z += AA * 0.8),
            (t.head.z += AA * 1.35),
            (t.head.y -= Vq(AA) * 0.3),
            (t.chest.y -= Vq(AA) * 0.15),
            (t.head.pitch += AA * 0.022),
            (t.pelvis.x += sA * 0.3),
            (t.chest.x += sA * 0.6),
            (t.head.x += sA * 1.1),
            (t.head.roll -= sA * 0.02),
            (t.earL.pitch += eA(0, -AA) * 0.02),
            (t.earR.pitch += eA(0, -AA) * 0.02));
          const RA = tq(DV.x, 0.75) * qA;
          ((t.tail.side -= RA * 0.6),
            (t.tail.curlSide -= RA * 1.5),
            (t.tail.curlUp += tq(AA * 0.05, 0.3)));
          const cA = p + M.x * pA.look - o.x,
            d = J + M.z * pA.look - o.z,
            BA = NA(cA, d);
          let WA = 0,
            x = 0,
            iA = 0;
          if (U && BA > 0.5 * IA) {
            const SA = XA(HA(cA, d) - q);
            ((WA = jA(SA, -0.85, 0.85) * (Vq(SA) > 2.6 ? 0.3 : 1)),
              (x = jA(SA * 1.4, -1, 1)),
              (iA = -jA((IA - BA) / IA, 0, 0.6) + 0.35 * (R ? 1 : 0) * -1));
          }
          const nA = 1 - vA(-Q / 0.055);
          ((AV.yaw += (WA * 0.8 - AV.yaw) * nA),
            (AV.ex += (x - AV.ex) * nA),
            (AV.ey += (iA - AV.ey) * nA),
            (t.head.yaw += AV.yaw * qA),
            (t.head.roll -= AV.yaw * 0.12 * qA),
            (t.eyes.lookX = jA(t.eyes.lookX + AV.ex * qA, -1, 1)),
            (t.eyes.lookY = jA(t.eyes.lookY + AV.ey * qA, -1, 1)));
        }
        function X(t, Q, M, p, J) {
          const u = q + t.root.yaw,
            D = aA(u),
            U = z(u),
            k = o.x + t.root.x,
            N = o.z + t.root.z,
            v = M === "idle" || M === "sit" || M === "loading",
            O = J > 1.2 || !v,
            oA = yq.filter((WA) => Yq[WA] && Yq[WA].step),
            tA = Qq < 14 && Vq(V) < 0.6,
            qA = NA(n.x, n.z * Jq) + Vq(V) * 20,
            AA = jA(0.17 - qA * 2e-4, 0.09, 0.17),
            sA = [];
          for (const WA of yq) {
            const x = t[WA],
              iA = k + x.x * D + x.z * U,
              nA = N - x.x * U + x.z * D,
              SA =
                Yq[WA] ||
                (Yq[WA] = {
                  x: iA,
                  z: nA,
                  y: x.y,
                  rx: 0,
                  rz: 0,
                  h: 0,
                  step: null,
                  down: !0,
                });
            if (
              ((SA.bx = iA),
              (SA.bz = nA),
              (SA.curl = x.curl),
              (SA.by = x.y),
              O || x.y > 0.9 || p.includes(WA))
            ) {
              ((SA.step = null), (SA.down = !1));
              const VA = vA(-Q / (p.includes(WA) ? 0.03 : O ? 0.05 : 0.04));
              ((SA.rx *= VA), (SA.rz *= VA), (SA.h *= VA));
            } else if (SA.step) {
              const VA = SA.step;
              VA.u = gA(1, VA.u + Q / VA.dur);
              const Sq = iq(0, 1, VA.u),
                oV = VA.tx == null ? 1 : 1 - iq(0.35, 0.7, VA.u),
                gV = iA + jA(n.x * VA.dur * 0.6, -14, 14),
                pV = nA + jA(n.z * VA.dur * 0.6, -14, 14);
              ((VA.tx = oV === 1 ? gV : OA(VA.tx, gV, oV)),
                (VA.tz = oV === 1 ? pV : OA(VA.tz, pV, oV)),
                (SA.rx = OA(VA.x, VA.tx, Sq) - iA),
                (SA.rz = OA(VA.z, VA.tz, Sq) - nA),
                (SA.h = VA.h * z(uA * VA.u)),
                (SA.curl = eA(SA.curl, 0.5 * z(uA * VA.u))),
                VA.u >= 1 && ((SA.step = null), (SA.down = !0), (SA.h = 0)));
            } else {
              if (
                (SA.down
                  ? ((SA.rx = SA.x - iA), (SA.rz = SA.z - nA))
                  : (SA.down = !0),
                (SA.h *= vA(-Q / 0.03)),
                bq > 0 && lA !== "idle")
              ) {
                const VA = vA((-Q / 0.05) * bq);
                ((SA.rx *= VA), (SA.rz *= VA));
              }
              sA.push([NA(SA.rx, SA.rz * Jq), WA, SA]);
            }
          }
          sA.sort((WA, x) => x[0] - WA[0]);
          const RA = {
              legFL: "legFR",
              legFR: "legFL",
              legBL: "legBR",
              legBR: "legBL",
            },
            cA = tA && lA === "idle" ? pA.settleAt : pA.stepAt,
            d = pA.stepMax * (lA === "run" ? 1.4 : 1);
          let BA = oA.length;
          for (const [WA, x, iA] of sA)
            (WA > d || (WA > cA && BA < 2 && !Yq[RA[x]].step)) &&
              ((iA.step = {
                u: 0,
                dur: WA > d ? AA * 0.75 : AA,
                x: iA.x,
                z: iA.z,
                h: jA(3 + WA * 0.35, 3, 9),
              }),
              BA++);
          for (const WA of yq) {
            const x = Yq[WA],
              iA = t[WA];
            let nA = x.bx + x.rx,
              SA = x.bz + x.rz,
              cq = 0;
            if (kA && !R && p.includes(WA)) {
              const oV = aA(q),
                gV = z(q),
                pV = kA.g;
              let eV = C.x - (o.x + IA * gV),
                nq = C.z - (o.z + IA * oV);
              const xA = NA(eV, nq),
                uq = 26;
              (xA > uq && ((eV *= uq / xA), (nq *= uq / xA)),
                (kA.x = o.x + IA * gV + eV),
                (kA.z = o.z + IA * oV + nq),
                (nA += eV * pV),
                (SA += nq * pV),
                (t.chest.x += (eV * oV - nq * gV) * 0.15 * pV),
                (t.chest.z += (eV * gV + nq * oV) * 0.15 * pV));
            } else if (p.includes(WA)) {
              const oV = LA[Bq[R.side]],
                gV = oV.pose(CA.hit, q)[WA],
                pV = { x: p.length > 1 ? 0 : gV.x, z: gV.z },
                eV = 0.25 / p.length,
                nq = iq(0.12, CA.hit, R.t) * (1 - iq(0.56, 0.86, R.t)),
                xA = aA(q),
                uq = z(q),
                PA = pV.z + 1.8,
                Cq = R.hit ? R.hx : C.x,
                Dq = R.hit ? R.hz : C.z;
              let Nq = Cq - (o.x + pV.x * xA + PA * uq),
                RV = Dq - (o.z - pV.x * uq + PA * xA);
              const kV = NA(Nq, RV),
                UV = 26;
              (kV > UV && ((Nq *= UV / kV), (RV *= UV / kV)),
                (R.cx = Nq * nq),
                (R.cz = RV * nq),
                (nA += R.cx),
                (SA += R.cz),
                (cq = 0),
                (t.chest.x += (R.cx * xA - R.cz * uq) * eV),
                (t.chest.z += (R.cx * uq + R.cz * xA) * eV),
                (x.lx = nA),
                (x.lz = SA),
                (x.wasHit = !0));
            } else x.wasHit && (x.wasHit = !1);
            ((x.x = nA), (x.z = SA), (x.y = iA.y + x.h + cq));
            const VA = nA - k,
              Sq = SA - N;
            ((iA.x = VA * D - Sq * U),
              (iA.z = VA * U + Sq * D),
              (iA.y = x.y),
              (iA.curl = x.curl));
          }
        }
        const b = {
          pointerMove: uV,
          press: r,
          scroll: $q,
          meow: K,
          grab: A,
          drop: i,
          trigger: h,
          update: W,
          pointerLeave: e,
          setLoading(t) {
            ((kq = !!t), t || (tV = 0));
          },
          setBounds(t, Q, maxXArg, maxYArg) {
            if (arguments.length >= 4) {
              minX = isFinite(t) ? t : -1 / 0;
              minY = isFinite(Q) ? Q : -1 / 0;
              lq = isFinite(maxXArg) ? maxXArg : 1 / 0;
              xq = isFinite(maxYArg) ? maxYArg : 1 / 0;
            } else {
              minX = 0;
              minY = 0;
              lq = t > 0 ? t : 1 / 0;
              xq = Q > 0 ? Q : 1 / 0;
            }
            const M = jA(GA.x, minX, lq),
              p = jA(GA.y, minY, xq);
            (M !== GA.x || p !== GA.y) &&
              ((GA.x = M), (GA.y = p), (GA.hist.length = 0), rV.reset(), wq());
          },
          setScale(t) {
            if (!(t > 0) || t === UA) return;
            const Q = pq(GA.x),
              M = oq(GA.y);
            UA = t;
            const p = pq(GA.x) - Q,
              J = oq(GA.y) - M;
            ((o.x += p),
              (o.z += J),
              (C.x += p),
              (C.z += J),
              (MV += p),
              (w += J),
              hA.hx != null && ((hA.hx += p), (hA.hz += J)),
              kA && ((kA.x += p), (kA.z += J)),
              QA && ((QA.x += p), (QA.z += J)),
              R && R.hx != null && ((R.hx += p), (R.hz += J)));
            for (const u in Yq) {
              const D = Yq[u];
              ((D.x += p),
                (D.z += J),
                D.step &&
                  ((D.step.x += p),
                  (D.step.z += J),
                  D.step.tx != null && ((D.step.tx += p), (D.step.tz += J))));
            }
          },
          setReducedMotion(t) {
            mA !== !!t && ((mA = !!t), yV(0.15));
          },
          refreshAnimal() {
            const nextFacts = aq();
            Object.assign(CA, nextFacts);
            IA = CA.reach;
            yV(0.14);
          },
          on(t, Q) {
            return Mq[t] ? (Mq[t].add(Q), () => Mq[t].delete(Q)) : () => {};
          },
          attach: _,
          get state() {
            return yA;
          },
          _: {
            TUNE: pA,
            facts: CA,
            get feet() {
              return Yq;
            },
            get root() {
              return o;
            },
            get yaw() {
              return q;
            },
            get gait() {
              return lA;
            },
            get hold() {
              return $A;
            },
            get speed() {
              return Qq;
            },
          },
        };
        return (VV(LA.idle.pose(0), _q), Pq.set(_q), b);
        function _(t, Q) {
          const M = t || window,
            p = M.document || M.ownerDocument || M,
            J = [],
            u = Object.assign({ touchLift: pA.touchLift }, Q),
            D = (d, BA, WA, x) => {
              (d.addEventListener(BA, WA, x),
                J.push(() => d.removeEventListener(BA, WA, x)));
            },
            U = (d) => (d.timeStamp > 0 ? d.timeStamp : performance.now()),
            k = new Map();
          let N = null,
            v = null,
            O = 0,
            oA = -1e9;
          const tA = (d, BA, WA) => {
              WA - oA < 60 || ((oA = WA), r("right", d, BA, WA));
            },
            qA = (d, BA) => {
              const WA = d.getCoalescedEvents ? d.getCoalescedEvents() : null;
              if (WA && WA.length) for (const x of WA) BA(x);
              else BA(d);
            };
          (D(
            M,
            "pointermove",
            (d) => {
              if (d.pointerType !== "touch") {
                qA(d, (WA) => uV(WA.clientX, WA.clientY, U(WA)));
                return;
              }
              const BA = k.get(d.pointerId);
              if (BA) {
                if (v) {
                  const WA = BA.x - d.clientX,
                    x = BA.y - d.clientY;
                  ((BA.x = d.clientX),
                    (BA.y = d.clientY),
                    !v.moved &&
                      NA(BA.x - BA.x0, BA.y - BA.y0) > pA.slop &&
                      (v.moved = !0),
                    v.moved && $q(WA, x, U(d)));
                  return;
                }
                BA === N &&
                  ((BA.x = d.clientX),
                  (BA.y = d.clientY),
                  !BA.drag &&
                    NA(BA.x - BA.x0, BA.y - BA.y0) > pA.slop &&
                    ((BA.drag = !0), clearTimeout(O)),
                  BA.drag &&
                    qA(d, (WA) =>
                      uV(WA.clientX, WA.clientY - u.touchLift, U(WA)),
                    ));
              }
            },
            { passive: !0 },
          ),
            D(M, "pointerdown", (d) => {
              if (d.pointerType !== "touch") {
                d.button === 2 || (d.button === 0 && d.ctrlKey)
                  ? tA(d.clientX, d.clientY, U(d))
                  : d.button === 1
                    ? r("both", d.clientX, d.clientY, U(d))
                    : d.button === 0 && r("left", d.clientX, d.clientY, U(d));
                return;
              }
              const BA = {
                x0: d.clientX,
                y0: d.clientY,
                x: d.clientX,
                y: d.clientY,
                t: U(d),
                drag: !1,
                done: !1,
              };
              (k.set(d.pointerId, BA),
                clearTimeout(O),
                k.size === 1
                  ? ((N = BA),
                    (O = setTimeout(() => {
                      N !== BA ||
                        BA.drag ||
                        (uV(BA.x, BA.y - u.touchLift, performance.now()),
                        (O = setTimeout(() => {
                          N === BA &&
                            !BA.drag &&
                            !BA.done &&
                            ((BA.done = !0),
                            tA(BA.x, BA.y - u.touchLift, performance.now()));
                        }, pA.longPressMs - 160)));
                    }, 160)))
                  : k.size === 2 && N && !N.drag && !N.done && BA.t - N.t < 300
                    ? ((N.done = BA.done = !0),
                      (v = { x: N.x, y: N.y, moved: !1 }))
                    : k.size === 3 && v && !v.moved && (v.three = !0));
            }),
            D(p, "keydown", (d) => {
              const BA =
                /Volume(Up|Down|Mute)$/.exec(d.key || "") ||
                /Volume(Up|Down|Mute)$/.exec(d.code || "");
              BA && K(BA[1] === "Up" ? 1 : 0);
            }),
            D(M, "mousedown", (d) => {
              d.button === 1 && d.preventDefault();
            }),
            D(M, "pointerup", (d) => {
              const BA = k.get(d.pointerId);
              if (BA) {
                if ((k.delete(d.pointerId), v)) {
                  (v.moved ||
                    ((v.moved = !0),
                    v.three ? r("both", v.x, v.y, U(d)) : tA(v.x, v.y, U(d))),
                    k.size || (v = N = null));
                  return;
                }
                BA === N &&
                  (clearTimeout(O),
                  (N = null),
                  !BA.drag &&
                    !BA.done &&
                    U(d) - BA.t < pA.longPressMs &&
                    r("left", BA.x, BA.y, U(d)));
              }
            }),
            D(M, "pointercancel", (d) => {
              (k.delete(d.pointerId) && (clearTimeout(O), (N = v = null)), e());
            }),
            D(
              M,
              "wheel",
              (d) => {
                if (d.ctrlKey) return;
                const BA = d.deltaMode === 1 ? 16 : d.deltaMode === 2 ? 800 : 1;
                $q(d.deltaX * BA, d.deltaY * BA, U(d));
              },
              { passive: !0 },
            ));
          const AA = () => (p.defaultView || window).scrollY || 0;
          let sA = AA(),
            RA = -1e9;
          (D(
            p,
            "scroll",
            (d) => {
              const BA = AA(),
                WA = U(d),
                x = BA - sA,
                iA = WA - RA < 150;
              ((sA = BA), (RA = WA), iA && $q(0, x, WA));
            },
            { passive: !0 },
          ),
            D(M, "contextmenu", (d) => {
              d.preventDefault();
            }),
            D(p.documentElement || p, "pointerleave", (d) => {
              d.pointerType !== "touch" && e();
            }));
          const cA = p.defaultView || window;
          return (
            D(cA, "blur", () => {
              (k.clear(), (N = v = null), clearTimeout(O), e());
            }),
            D(p, "visibilitychange", () => {
              p.hidden && (k.clear(), (N = v = null), clearTimeout(O), e());
            }),
            () => {
              (clearTimeout(O), J.forEach((d) => d()));
            }
          );
        }
      }
      const fA = { create: YV, Shake: Wq, TUNE: pA };
      ((JA.CatController = fA), typeof module < "u" && (module.exports = fA));
    })(typeof globalThis < "u" ? globalThis : window);
