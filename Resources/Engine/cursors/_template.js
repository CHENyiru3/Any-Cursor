// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Starter template for adding a custom mouse cursor style/toy.
// Drop any `.js` file following this structure into:
//   ~/Library/Application Support/Any-Cursor/Plugins/
// and click "Reload Plugins" in Any-Cursor's menu bar!
"use strict";
/*
(function (root) {
  if (!root.CursorStyles) return;

  root.CursorStyles.register("star_wand", {
    label: "Star Wand",
    needsOverlay: true,
    windowSize: 96,
    init() {
      return { spin: 0 };
    },
    click(state) {
      state.spin += 1.8;
    },
    step(state, dt) {
      state.spin = (state.spin + dt * 2.4) % (Math.PI * 2);
    },
    draw(ctx, state, centerX, centerY) {
      ctx.save();
      ctx.translate(centerX + 8, centerY + 8);
      ctx.rotate(state.spin);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 8 : 3.6;
        const a = (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#FFD43B";
      ctx.strokeStyle = "#F6F6F3";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    },
  });
})(typeof globalThis < "u" ? globalThis : window);
*/
