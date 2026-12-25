// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// Cat coats extension pack — Built-in Black & Orange Tabby live in rig.js;
// additional feline coats can be added cleanly via CatRig.addCoat().
"use strict";
(function (root) {
  const CatRig = root.CatRig;
  if (!CatRig || typeof CatRig.addCoat !== "function") return;

  CatRig.addCoat("snow", {
    animal: "cat",
    label: "Snow cream cat",
    fur: "#EAE4DA",
    rim: "#948C80",
    eye: "#3C99DC",
    lid: "#7E776C",
    pupil: "#14222E",
    spin: [
      [255, 255, 255],
      [130, 150, 170],
    ],
    stripe: null,
    mouth: "#D47280",
  });
})(typeof globalThis < "u" ? globalThis : window);
