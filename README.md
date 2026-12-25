# Any-Cursor

[![Download Latest DMG](https://img.shields.io/badge/Download_DMG-Any--Cursor_macOS-E9B53A?style=for-the-badge&logo=apple&logoColor=050505)](https://github.com/CHENyiru3/Any-Cursor/releases/latest/download/Any-Cursor.dmg)
[![All Releases](https://img.shields.io/github/v/release/CHENyiru3/Any-Cursor?style=for-the-badge&color=222222)](https://github.com/CHENyiru3/Any-Cursor/releases)
[![macOS 13+](https://img.shields.io/badge/macOS-13.0%2B_Universal-050505?style=for-the-badge&logo=apple)](https://github.com/CHENyiru3/Any-Cursor/releases/latest)
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg?style=for-the-badge)](LICENSE)

A tiny, silent, ultra-low-resource native macOS cursor companion & customizable cursor-toy overlay inspired by [cat-cursor-xi.vercel.app](https://cat-cursor-xi.vercel.app/).

Your **native macOS system cursor stays untouched** (zero lag, full native click/selection precision), while a compact procedural 3D-projected companion — starring **Coco (`重点色布偶`)**, **Putao (`纯血布偶`)**, cats, dogs, hamster, and rabbit — walks, runs, swats on clicks, barrel-rolls on scroll, purrs/spins when gently shaken, tumbles when shaken hard, stretches on drag, and curls up to nap when left alone, **100% silently with zero sound effects**.

You can also **customize your mouse cursor separately** (`Default Arrow`, `Laser`, `Furball`, `Feather`, or custom plugins) independently of which animal companion you choose.

<p align="center">
  <img src="docs/showcase.gif" alt="Any-Cursor high-resolution live showcase — Putao & Coco chasing Furball, Laser, Feather, and Default Arrow cursors" width="100%">
</p>

---

## Download & Install (macOS DMG)

1. **[Download `Any-Cursor.dmg`](https://github.com/CHENyiru3/Any-Cursor/releases/latest/download/Any-Cursor.dmg)** (~`770 KB`, Universal Apple Silicon `arm64` & Intel `x86_64`).
2. Open the `.dmg` and drag **Any-Cursor.app** into **Applications**.
3. Launch **Any-Cursor** from `/Applications` (if macOS Gatekeeper warns about an unnotarized source-available build downloaded from a browser, run `xattr -cr "/Applications/Any-Cursor.app"` once in Terminal or Control-click → **Open**).
4. Click the **cat icon in your top-right macOS Menu Bar** to switch companions, customize your mouse cursor style, resize your companion, or open **Customize Any-Cursor…**.

---

## Key Highlights

- **10 Built-in Companions & Coats**:
  - **Coco (`重点色布偶`)** — Seal Colorpoint Ragdoll with creamy body, deep seal mask/ears/plume tail/stockings, and sapphire-blue eyes
  - **Putao (`纯血布偶`)** — Purebred Bicolor Ragdoll with symmetrical inverted-V (`八字开脸`) blaze, rosy pink nose, snowy white ruff & four white mittens, cocoa dorsal saddle, and sapphire-blue eyes
  - **Black Cat**, **Orange Striped Cat**, **Snow Cream Cat**
  - **Brown Dog**, **Pug**, **Dachshund**
  - **Golden Hamster**, **Grey Rabbit**
- **Separate Mouse Cursor Customization**:
  - **Default Arrow** (pure native Mac cursor, `0` extra GPU/VRAM overhead)
  - **Laser** (glowing red laser dot with motion streak & click pulse)
  - **Furball** (rolling 3D yarn/furball tethered neatly beneath the cursor tip)
  - **Feather** (fluttering teaser feather wand)
- **Ultra-Tiny & Low Resource**:
  - Pure native Swift (`AppKit` + `CoreGraphics` + built-in `JavaScriptCore` JIT), **zero third-party dependencies**, **no Electron / Chromium / WKWebView subprocesses**.
  - Compact ~`200×200 pt` click-through overlay panels (`< 1 MB` VRAM instead of ~`180 MB` full-screen overlays).
  - **Adaptive Eco Frame Rate**: Smooth `60 FPS` during movement & reactions, automatically throttling down to `12 FPS` when resting/sleeping.
- **100% Silent & Privacy-Friendly**:
  - All audio assets and WebAudio decoders are stripped out.
  - Uses standard macOS non-intrusive mouse tracking across all Spaces, full-screen apps, and multi-monitor arrangements (**no Accessibility / Input Monitoring TCC permission prompt needed**).

---

## Build from Source

Requirements: macOS 13.0+ and Xcode Command Line Tools (`swift`).

```bash
# Build signed 'dist/Any-Cursor.app' (Universal arm64 + x86_64)
make app

# Build drag-and-drop 'dist/Any-Cursor.dmg' installer
make dmg

# Install directly into /Applications (or ~/Applications)
make install

# Launch the app
make run
```

---

## Project Architecture

```text
Any-Cursor/
├── Package.swift                      # SwiftPM manifest (zero external dependencies)
├── Makefile                           # Build, .app bundle, .dmg packaging & install targets
├── Scripts/
│   ├── build_app.sh                   # Universal release build, stripping, signing & DMG creation
│   └── generate_icon.swift            # Procedural vector AppIcon.icns generator
├── Resources/
│   ├── Info.plist                     # Menu-bar accessory app config (LSUIElement, Retina)
│   ├── AnyCursor.entitlements         # Enables JavaScriptCore native JIT compilation
│   └── Engine/
│       ├── pose.js                    # Skeletal pose schema & angular-aware interpolation
│       ├── rig.js                     # 3D 2-bone IK, 12-segment tail, 22° projection & VFX
│       ├── clips.js                   # 16 procedural & spline animation clips + addClip()
│       ├── controller.js              # Spring-damper follower, shake classifier & state machine
│       ├── bridge.js                  # Zero-allocation Float64Array Canvas2D opcode encoder
│       ├── animals/                   # Modular animal packs (ragdoll, cat, dog, hamster, rabbit)
│       │   └── _template.js           # Starter template for custom animals
│       └── cursors/                   # Separate mouse cursor customization registry
│           ├── cursors.js             # Default Arrow, Laser, Furball, Feather
│           └── _template.js           # Starter template for custom cursor toys
└── Sources/AnyCursor/
    ├── main.swift                     # Entry point
    ├── AppDelegate.swift              # Menu bar UI, multi-monitor mouse tracking & eco timer
    ├── Preferences.swift              # Persisted user settings & Launch-at-Login
    ├── JSEngineBridge.swift           # JavaScriptCore host & zero-copy TypedArray reader
    ├── CanvasReplayView.swift         # CoreGraphics hardware-accelerated 2D opcode player
    ├── OverlayWindows.swift           # Click-through multi-Space NSPanels
    └── SettingsView.swift             # Native SwiftUI settings window with live preview
```

---

## Extending Animals, Animations & Cursor Styles

You can extend **Any-Cursor** either directly in `Resources/Engine/` or **without recompiling** by dropping `.js` files into:

```text
~/Library/Application Support/Any-Cursor/Plugins/
```

(Click **Open Plugins Folder…** in the menu bar to auto-create the folder with starter templates, then click **Reload Plugins**!)

### 1. Add a New Coat or Animal

```js
(function (root) {
  const { CatRig, CatClips } = root;

  // Add a new coat to an existing animal:
  CatRig.addCoat("tuxedo", {
    animal: "cat",
    label: "Tuxedo cat",
    fur: "#141416",
    rim: "#4A4A50",
    eye: "#7FD858",
    lid: "#7FD858",
    mouth: "#B3394A",
    spin: [[255, 255, 255], [70, 70, 76]],
  });

  // Or register a brand-new animal species + custom animation overrides:
  CatRig.addAnimal("fox", {
    scale: 0.95,
    word: "YIP",
    dim: { tailLen: 58, tailR0: 5.5, tailR1: 6.4 },
    coats: {
      red_fox: {
        label: "Red fox",
        fur: "#D95B26",
        rim: "#8F320E",
        eye: "#FFF3D6",
        lid: "#3B1708",
        pupil: "#1A0B04",
        mouth: "#6B1420",
        spin: [[255, 255, 255], [217, 91, 38]],
      },
    },
  });

  CatClips.own.fox = {
    idle(t, yaw, baseIdle) {
      const pose = baseIdle(t, yaw);
      pose.tail.wave = 0.24;
      return pose;
    },
  };
})(globalThis);
```

### 2. Add a New Animation Clip

```js
CatClips.addClip("hop", {
  label: "Happy Hop",
  duration: 0.65,
  loop: false,
  frames: 16,
  pose(t) {
    const p = CatPose.rest();
    p.root.y = Math.sin(t * Math.PI) * 18;
    p.eyes.happy = 1;
    return p;
  },
});
```

### 3. Add a New Mouse Cursor Style

```js
CursorStyles.register("star_wand", {
  label: "Star Wand",
  needsOverlay: true,
  windowSize: 96,
  init: () => ({ spin: 0 }),
  click(state) { state.spin += 1.8; },
  step(state, dt) { state.spin = (state.spin + dt * 2.4) % (Math.PI * 2); },
  draw(ctx, state, cx, cy) {
    ctx.save();
    ctx.translate(cx + 8, cy + 8);
    ctx.rotate(state.spin);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 8 : 3.6;
      const a = (i * Math.PI) / 5;
      i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
              : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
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
```

---

## License

Licensed under the **[MIT + No Capture License (MITNC-1.1)](LICENSE)** (`SPDX-License-Identifier: LicenseRef-MITNC-1.1`). See [`LICENSE`](LICENSE) and [the-shop/mitnc](https://github.com/the-shop/mitnc) for full terms.
