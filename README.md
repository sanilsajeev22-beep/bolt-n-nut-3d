# BOLT N NUT — 3D Engineering Comedy Browser Game

> **"Tight aakkan nokki, life thanne loose aayi!"**  
> A light-themed 3D engineering comedy browser game built with **Three.js (r128)**, procedural **PBR materials & studio IBL**, native **ES6 modules**, and 100% procedural **Web Audio API** synthesis.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Play%20Now-059669?style=flat-square&logo=github)](https://sanilsajeev22-beep.github.io/bolt-n-nut-3d/)
[![Three.js](https://img.shields.io/badge/Three.js-r128-0f172a?style=flat-square&logo=three.js)](https://threejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%20Modules-d97706?style=flat-square&logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Web Audio API](https://img.shields.io/badge/Audio-Procedural%20Web%20Audio-2563eb?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![Dependencies](https://img.shields.io/badge/Runtime%20Dependencies-0-059669?style=flat-square)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=flat-square)](LICENSE)

**[▶ Play Live Demo](https://sanilsajeev22-beep.github.io/bolt-n-nut-3d/)** · **[Source Code](https://github.com/sanilsajeev22-beep/bolt-n-nut-3d)**

![BOLT N NUT — Live 3D WebGL Gameplay](docs/screenshot-main.png)

---

## Overview

**BOLT N NUT** challenges players to tighten an M16 nut onto a vertically mounted downward-facing threaded bolt using clockwise circular pointer/touch gestures. Because of thread resistance and gravity, pausing or releasing immediately unwinds the nut back down the helix until it disengages and plunges into the void below.

Alongside the 3D scene sits a **persistent live reaction sidebar** displaying context-aware Malayalam comedy reactions triggered by falls, oil applications, tightening struggles, and tool clicks—with zero disruptive popup interruptions.

---

## Highlights & Engineering Showcase

### Procedural Studio 3D Pipeline (`src/scene.js`)
- **Offline Studio IBL (`PMREMGenerator`)**: Generates a high-contrast equirectangular studio softbox map with dark negative-fill bands at runtime—giving metals crisp specular reflections with zero external HDRI downloads.
- **DIN 933 / ISO 4017 M16 Vertical Bolt**: Chamfered hexagonal head, underhead washer face, fillet collar, embossed crown markings (`M16 • 8.8 • ISO 4017`), lead-in chamfer cone, and a **single-draw-call continuous helical metric thread** (`TubeGeometry` over a `CatmullRomCurve3`).
- **3-Point Studio Lighting & Blueprint Backdrop**: Key directional light (2048×2048 soft PCF shadows), hemisphere bounce, cool fill, warm rim kicker, and overhead accent over a subtle engineering grid cyclorama.
- **Vintage Thumb-Pump Oil Can**: Tapered amber enamel reservoir with radius-matched strengthening ribs, rolled brass seam collar, industrial `SLIP OIL • 10W-40` label band, thumb lever, and a bolt-aimed curved spout with tangent-aligned nozzle.
- **Drop-Forged 17mm Combination Spanner**: Recessed I-beam handle, 15° offset open jaw, 12-point bi-hex ring end, and properly scaled `17mm CR-V` stamped lettering.
- **Color Management & Resource Hygiene**: ACES Filmic tone mapping, sRGB output encoding, reusable vectors in pointer handlers, GPU geometry/material deduplicated disposal on nut swaps, and a clean `dispose()` method.

### 10 Distinct 3D Nut Models (`src/nutModels.js`)
- **5 Machined Metals** (chamfered hex profiles with cached anisotropic brushed metal maps):
  `Classic Steel` · `Golden Brass` · `Black Oxide` · `Copper` · `Mirror Chrome`
- **5 Organic Food Models** (custom sculpted silhouettes + procedural bump textures):
  `Kappalandi (Peanut)` · `Kashuvandi (Cashew)` · `Badam (Almond)` · `Pista (Pistachio)` · `Walnut`

### Interactive Comedy Mechanics
- **Draggable Oil Can**: Dragging onto the nut lowers friction (`0.38 → 0.04`), spawns transient oil droplets, accelerates gravity unwind **~6.6×**, and triggers the Malayalam reaction card. Resetting cleanly restores the original dry roughness of both bolt and equipped nut.
- **17mm Spanner Offer Modal**: Clicking the spanner opens a fictional checkout demo (`~~₹50~~ ₹100`) with interactive payment option selectors, a CSS QR demo badge, and a comedic punchline.
- **Pause Fall**: Freezes the nut mid-air while tumbling in the void and resumes smoothly.
- **KTU Exam Mode**: Shows contextual toast alerts when approaching the top (`90%–95%`) and upon slipping back down.
- **Extensible Meme Manager**: Preview SVG/image/video reactions, toggle or delete entries, upload custom media saved to `localStorage`, with HTML escaping and media URL sanitization.

### Procedural Web Audio Engine (`src/audio.js`)
Zero external audio files required—synthesizes metallic ratchet clicks, friction squeaks, fall whooshes, bounce clatters, oil squirts, brass stings, sad trombone vibrato, and boings via native oscillators, noise buffers, and biquad filters.

---

## Physics & Gameplay Parameters

| Mechanic | Implementation |
| :--- | :--- |
| **Shaft Range** | Top limit `y = 1.12`, nut spawn `y = -0.88`, fall threshold `y <= -1.03` |
| **Upward Tightening** | `Δy = Δθ × (0.0022 oiled \| 0.0012 dry)` for clockwise rotation |
| **Gravity Unwinding** | `0.22/s` (dry) vs `1.45/s` (oiled) when not actively tightening |
| **Void Free Fall** | `g = -9.8/s²` with 3-axis tumble; auto-resets below `y = -3.8` after `0.6s` |
| **Controls** | Circular mouse or touch rotation around the bolt; drag oil bottle onto bolt; click 17mm spanner; `Escape` or backdrop click closes modals |

---

## Architecture

```mermaid
flowchart LR
    HTML["index.html + style.css"] --> Game["src/game.js (Orchestrator)"]
    Game --> Scene["src/scene.js (Three.js r128 PBR)"]
    Scene --> Nuts["src/nutModels.js (10 3D Models)"]
    Game --> Controls["src/controls.js (Circular Gesture)"]
    Game --> Audio["src/audio.js (Web Audio Synth)"]
    Game --> Reactions["src/reactions.js (KTU Toasts)"]
    Game --> Memes["src/memeManager.js (Live Feed)"]
    Memes --> Config["src/memeConfig.js + assets/memes/*.svg"]
```

```text
bolt-n-nut/
├── index.html              # 2-column viewport + sidebar layout, inline SVG favicon, modals
├── style.css               # Light-theme studio UI, glass HUD, responsive breakpoints
├── three.min.js            # Vendored Three.js r128 (MIT License)
├── package.json            # Metadata and local dev server scripts
├── run_game.bat            # Windows 1-click launcher
├── LICENSE                 # MIT License
├── .gitignore              # Standard ignore rules
├── assets/
│   └── memes/              # 5 built-in SVG reaction illustrations
└── src/
    ├── game.js             # Game loop, HUD telemetry, modal handlers, event wiring
    ├── scene.js            # PMREM studio env, lighting, bolt helix, oil can, spanner
    ├── nutModels.js        # 5 machined metals + 5 sculpted organic food models
    ├── controls.js         # Mouse & touch circular angle/velocity tracker
    ├── audio.js            # Procedural Web Audio API synthesizer
    ├── reactions.js        # Contextual KTU semester exam notifications
    ├── memeConfig.js       # Default reaction pool configuration
    ├── memeManager.js      # Cooldowns, weighted selection, localStorage, sidebar renderer
    └── lubricant.js        # Legacy standalone lubricant helper module
```

---

## Run Locally

No npm install or build step is required.

**Option 1 — Windows Launcher**
Double-click `run_game.bat`.

**Option 2 — Python HTTP Server**
```bash
python -m http.server 8080
```
Open `http://localhost:8080/index.html`.

---

## Live Deployment (GitHub Pages)

This project is deployed directly from the `main` branch (`/root`) with zero build tooling:

- **Live Demo:** https://sanilsajeev22-beep.github.io/bolt-n-nut-3d/
- **Repository:** https://github.com/sanilsajeev22-beep/bolt-n-nut-3d

To fork and deploy your own copy, go to **Settings → Pages → Build and deployment**, set **Source** to `Deploy from a branch`, select `main` and `/ (root)`, and click **Save**.

---

## Verification Status

Verified statically, in headless Google Chrome (SwiftShader WebGL), and on live GitHub Pages:
- **Live deployment verified (`HTTP 200 OK`)** at `https://sanilsajeev22-beep.github.io/bolt-n-nut-3d/`
- **16/16 HTTP 200** asset checks (`index.html`, `style.css`, `three.min.js`, all 9 `src/*.js` modules, all 5 `assets/memes/*.svg` illustrations)
- **Zero JS runtime errors, module errors, Three.js warnings, or 404s** in headless Chrome console
- Live WebGL screenshot captured above (`docs/screenshot-main.png`) confirming studio IBL reflections, chamfered bolt & nut, continuous helical thread, `17mm CR-V` spanner, `SLIP OIL` oiler, and single-row HUD dock
- Clean JS syntax, 34/34 `THREE.*` r128 API compatibility checks, balanced CSS braces (`187 / 187`), valid SVG XML, matching HTML IDs, and inline SVG favicon
- No secrets, API keys, or hardcoded local paths in tracked source files

---

## Credits & License

- **Three.js r128** — Copyright 2010–2021 Three.js Authors, MIT License (`three.min.js`).
- **BOLT N NUT** — Released under the [MIT License](LICENSE).
