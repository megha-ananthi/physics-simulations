# CLAUDE.md — AI Agent Context for Physics Simulations Lab

This file provides comprehensive context for AI agents (Claude Code, Copilot, Cursor, etc.) working on this project. Read this before making any changes.

---

## Project Overview

An interactive physics simulations suite demonstrating the **Magnetic**, **Heating**, and **Chemical** effects of electric current, plus **Types of Forces**, **Pressure, Winds & Storms** and **Light: Mirrors and Lenses** modules. This is the **personal portfolio site of Megha Ananthi B** — she presents and explains the experiments herself.

**Branding rule (owner request):** do NOT put school names, "CBSE", class/grade levels, curriculum chapter references, or "For Teachers" sections on any user-facing page. Credit lines say only "Megha Ananthi B".

- **Live URL**: https://megha-ananthi.github.io/physics-simulations/
- **Repo**: https://github.com/megha-ananthi/physics-simulations
- **Target audience**: Children aged 12-14, using home computers or mobile devices

---

## Architecture Constraints

These are **hard constraints** — do not violate them:

1. **Static files only** — HTML, CSS, Vanilla JS. No frameworks (React, Vue, etc.), no build tools (Webpack, Vite, etc.), no package.json, no npm.
2. **GitHub Pages hosting** — must work when served as static files from the repo root.
3. **Three.js via CDN** — loaded using `<script type="importmap">` pointing to `https://cdn.jsdelivr.net/npm/three@0.164.1/`. Do NOT install via npm.
4. **No external image/model assets** — all 3D objects are built programmatically using Three.js geometries (CylinderGeometry, SphereGeometry, TubeGeometry, etc.). **One approved exception (owner request):** the realistic hands on the hand-rule pages use `experiments/electromagnet/models/left.glb` and `right.glb` (WebXR "generic-hand", MIT, licence in `models/LICENSE-hands.md`), stored in the repo so they work offline.
5. **All links must be relative** — no absolute paths. Hub links to experiments use `experiments/foo.html`, experiments link back with `../index.html`.
6. **Mobile-responsive** — every page must work on phones/tablets with touch controls.

---

## File Structure

```
physics-simulations/
├── index.html                      # Hub page — entry point, links to all experiments
├── css/
│   └── style.css                   # Hub page styles (CSS custom properties, grid, animations)
├── js/
│   └── main.js                     # Hub page JS (particle canvas background, fun facts rotator)
├── experiments/
│   ├── oersted.html                # Exp 1: Oersted's Compass (Magnetic Effect)
│   ├── electromagnet.html          # Exp 2: Iron Nail Electromagnet (Magnetic Effect)
│   ├── electromagnet/              # Extra tabs of Exp 2 (Three.js, light/dark theme, shared tab strip)
│   │   ├── thumb-rule.html         # Right-Hand Thumb Rule: iron filings, draggable compass, 3D right hand
│   │   ├── fleming.html            # Fleming's Left-Hand Rule: swinging rod, horseshoe/bar magnets, angle explorer
│   │   ├── hand-rig.js             # Shared ES module: loads and poses the rigged hand models
│   │   └── models/                 # left.glb, right.glb + LICENSE-hands.md (the one model-asset exception)
│   ├── heating.html                # Exp 3: Nichrome Wire Heating (Heating Effect)
│   ├── lemon-battery.html          # Exp 4: Lemon Battery (Chemical Effect)
│   ├── voltaic-cell.html           # Exp 5: Voltaic Cell (Chemical Effect)
│   ├── forces/                     # "Types of Forces" module (Canvas 2D, no Three.js)
│   │   ├── index.html              # Module hub + "Sort the Force" contact/non-contact game
│   │   ├── friction.html           # Tabs: pull-block, rolling race, parachute drop, zoom-in
│   │   ├── gravity.html            # Tabs: drop race, two-mass attraction, orbit view
│   │   ├── magnetic.html           # Tabs: magnet playground, two magnets
│   │   └── electrostatic.html      # Single scene: balloon + 4 selectable targets
│   ├── pressure/                   # "Pressure, Winds & Storms" module (Canvas 2D, light theme)
│   │   ├── index.html              # Module hub: "Probe and ponder" question cards + 6-step journey + badges
│   │   ├── area-pressure.html      # Reference page. Tabs: sand pit, bag straps, sharp vs blunt (+ calculator)
│   │   ├── liquid-pressure.html    # Tabs: balloon pipes, leaky bottle, water-tank tower, dam & connected vessels
│   │   ├── air-pressure.html       # Tabs: air column above you, balloon, rubber sucker, crushing can
│   │   ├── wind.html               # Tabs: balloon race, sea & land breeze, fast air = low pressure, roofs
│   │   ├── storms-lightning.html   # Tabs: storm engine (cycle), charging the cloud, lightning conductor, stay safe
│   │   └── cyclone.html            # Tabs: build a cyclone (Earth rotation on/off), inside the eye, landfall
│   └── light/                      # "Light: Mirrors and Lenses" module (SVG, light theme, several files)
│       ├── index.html              # Single page: sidebar of 16 sections, Present/Explore modes, guided lesson bar
│       ├── style.css               # All styles of the module
│       ├── script.js               # Navigation, modes, progress, guided lesson, quiz, experiments
│       ├── js/optics.js            # Physics engine: reflection, mirror and lens formulas, Snell's law
│       ├── activities.css          # Styles of js/activities.js
│       ├── js/simulations.js       # The SVG simulations and widgets
│       ├── js/eyeview.js           # Ray-traced "what your eye sees" pictures (Canvas 2D)
│       ├── js/activities.js        # Extra activities (two mirrors, water drop, tumbler, ...)
│       ├── js/stage.js             # The full-screen stage: tabs, picture, large reading, dock, drawers, keys
│       ├── js/content.js           # All the words: sections, presenter notes, experiments, question bank
│       └── tests/                  # tests.html (physics checks in the browser) + optional node tests
├── CLAUDE.md                       # This file — AI agent context
├── README.md                       # Human-readable project docs
└── .claude/
    ├── settings.json               # Shared Claude Code permissions (committed)
    ├── settings.local.json          # Local-only settings (gitignored, may contain tokens)
    └── launch.json                 # Dev server config for Claude Preview
```

---

## Hub Page Architecture (`index.html` + `css/style.css` + `js/main.js`)

### Design System
- **Fonts**: Fredoka One (headings, `font-family: var(--font-heading)`), Nunito (body, `font-family: var(--font-body)`) — loaded from Google Fonts with `font-display: swap`
- **Color tokens** (CSS custom properties in `:root`):
  - `--color-magnetic: #4A90D9` (blue) — used for magnetic effect experiments
  - `--color-heating: #E86830` (orange-red) — used for heating effect experiments
  - `--color-chemical: #4CAF50` (green) — used for chemical effect experiments
  - `--color-bg: #F5F0FF` (lavender) — page background
  - `--color-header-start: #6B3FA0` / `--color-header-end: #3F51B5` — header gradient
- **Card radius**: `--radius-card: 20px` — large border-radius for child-friendly feel
- **Animations**: `fadeSlideUp`, `wiggle`, `float` — defined as `@keyframes` in style.css
- **Responsive breakpoints**: 768px (tablet), 480px (mobile)
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` disables all animations

### Hub Page Structure
- `<canvas id="particle-canvas">` — fullscreen background with floating colored dots (js/main.js)
- `.content-layer` — positioned above canvas with `z-index: 1`
- `.lab-header` — gradient header with author credit
- `.experiments-grid` — CSS Grid (`auto-fit, minmax(280px, 1fr)`) of `.experiment-card` links
- `.fun-facts` — rotating electricity facts (js/main.js, 5-second interval)
- `.lab-footer` — author credit only (no school name — see branding rule)

### Adding a New Card to the Hub
Add a new `<a>` tag inside `.experiments-grid` in `index.html`:
```html
<a href="experiments/your-experiment.html" class="experiment-card magnetic|heating|chemical">
    <div class="card-badge">Effect Type</div>
    <div class="card-icon">EMOJI</div>
    <h3>Experiment Name</h3>
    <p>Short child-friendly description.</p>
    <div class="card-cta">Start Experiment <span class="arrow">&rarr;</span></div>
</a>
```
- Use class `magnetic`, `heating`, or `chemical` for automatic color theming
- Update the `animation-delay` on `.experiment-card:nth-child(N)` in style.css if needed

---

## Experiment Page Architecture (each file in `experiments/`)

Every experiment is a **single self-contained HTML file** with inline `<style>` and `<script type="module">`. They share no external CSS/JS (each experiment is independent).

### Common Pattern

```
<!DOCTYPE html>
<html>
<head>
    <!-- Google Fonts: Fredoka One + Nunito -->
    <!-- Inline <style> for UI overlay -->
</head>
<body>
    <div id="three-canvas"></div>           <!-- Three.js renderer target -->

    <div class="ui-overlay">                <!-- HTML/CSS overlay on top of 3D -->
        <a class="back-btn">← Back to Lab</a>
        <div class="exp-title">Title</div>
        <div class="info-display">...</div>  <!-- Real-time stats panel -->
        <p class="hint">...</p>              <!-- Interaction instructions -->
        <div class="control-panel">          <!-- Sliders, switches -->
            <!-- Voltage slider, power switch, etc. -->
        </div>
    </div>

    <script type="importmap">               <!-- Three.js CDN import -->
    <script type="module">                  <!-- All 3D scene + logic -->
</body>
</html>
```

### Three.js Setup (every experiment)
```javascript
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);
scene.fog = new THREE.Fog(0x1a1a2e, 15, 30);
const camera = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

// OrbitControls (drag to rotate, scroll to zoom)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// Lighting: AmbientLight + DirectionalLight (key) + DirectionalLight (fill)
// Optional: PointLight for dynamic effects (glow when powered on)
```

### UI Overlay Conventions
- **Back button**: `.back-btn` — top-left, links to `../index.html`
- **Title**: `.exp-title` — top-center, uses Fredoka One font
- **Info display**: `.info-display` — top-right, shows real-time values (voltage, temperature, etc.)
- **Control panel**: `.control-panel` — bottom-center, glassmorphism style
  - Sliders: `<input type="range">` with custom styling (24px thumb for touch)
  - Power switch: checkbox styled as toggle (`.power-switch` with `.switch-track` + `.switch-knob`)
- **Hint text**: `.hint` — above control panel, describes interaction method
- All UI uses `position: fixed` with `z-index: 20` to stay above the 3D canvas
- `pointer-events: none` on `.ui-overlay`, `pointer-events: auto` on children

### Color Scheme per Experiment
- Magnetic experiments: accent color `#4A90D9` (blue) — slider thumbs, info values
- Heating experiments: accent color `#E86830` (orange) — slider thumbs, info values
- Chemical experiments: accent color `#4CAF50` (green) — slider thumbs, info values

---

## Existing Experiments — Detailed Reference

### Experiment 1: Oersted's Compass (`experiments/oersted.html`)
**Effect**: Magnetic
**3D Objects**:
- Battery (CylinderGeometry, red/black halves)
- Horizontal copper wire (TubeGeometry along CatmullRomCurve3) at `y=1.2`
- Wire support posts (CylinderGeometry) at x=-2 and x=2
- Compass (TorusGeometry ring + CylinderGeometry disc + BoxGeometry needle halves + SphereGeometry glass dome)
- Connecting wires from battery to main wire (TubeGeometry, red/black)

**Key Feature**: Compass is **draggable** on the table using raycaster. Needle angle computed from circular magnetic field physics:
- Wire runs along X-axis, field circles in YZ plane
- At compass position: find closest point on wire, compute radial vector, get tangent direction (right-hand rule)
- Needle angle = `atan2` of tangent projected onto XZ table plane, scaled by field strength (`voltage / distance`)

**Controls**: Voltage slider (1-10V), Power switch
**Info panel**: Voltage, Needle Angle (degrees), Distance from wire, Status

### Experiment 2: Iron Nail Electromagnet (`experiments/electromagnet.html`)
**Effect**: Magnetic
**3D Objects**:
- Battery (CylinderGeometry, red/black halves) at x=-3.5
- Iron nail (CylinderGeometry body + ConeGeometry tip + CylinderGeometry head) at y=1.5
- Wire coil (TubeGeometry along CatmullRomCurve3 **spiral**) — **rebuilt dynamically** when turns change
- 10 paper clips (CapsuleGeometry pairs) scattered on table
- Connecting wires (TubeGeometry) — **rebuilt dynamically** to track coil lead endpoints
- Table with legs (BoxGeometry + CylinderGeometry)

**Key Feature**: `buildCoil(turns)` regenerates the spiral geometry and recalculates lead wire endpoints. `rebuildConnectingWires()` creates new wire meshes from battery terminals to coil lead endpoints. Both must be called together.

**Animation Logic**: `strength = voltage * coilTurns`. Number of clips attracted = `floor(strength / maxStrength * totalClips)`. Clips lerp to nail tip position when attracted, fall back to rest when released.

**Controls**: Voltage slider (1-10V), Coil Turns slider (2-10), Power switch
**Info panel**: Voltage, Coil Turns, Clips Picked, Status

### Experiment 2 tabs: the hand rules (`experiments/electromagnet/`)
`electromagnet.html`, `electromagnet/thumb-rule.html` and `electromagnet/fleming.html` share one **tab strip** in a
top bar (keep the three copies in step) and one **light/dark theme**: `localStorage` key `emag-theme` (`light`
default, because dark scenes wash out on projectors), applied by an inline `<script>` in `<head>` before paint.
The two hand-rule pages are Three.js but use a different layout from the older experiments: a sticky top bar, a
`.stage` (3D + HUD overlays: info panel, camera-view buttons, guided-tour card, toast) beside a `.side` column of
control cards, then "What is happening?" cards and a quiz below. Their `<style>` blocks are identical apart from
Fleming's extra block at the end — copy changes to both. Shared conventions:
- Quantity colours everywhere: current **I red** `#E53935`, field **B blue** `#1E88E5`, force **F amber** `#F5A300`.
- 3D labels are `CSS2DObject`s made with `label()`; set `obj.userData.show = false` to hide one (the frame loop
  also hides labels whose parents are hidden). The "Labels" chip hides them all with `.labels-off`.
- Each page has a guided tour (`steps[]`, each with `run()` that sets the scene) and keyboard shortcuts.
- **Present / Explore modes**: `body.present` (default, stored in `localStorage` key `emag-mode`) hides the side
  panel and small component labels and shows a `.dock` of big buttons (`DOCK` actions, `DOCK_SYNC()` keeps their
  state); the top-bar button switches to Explore mode with every control.
- **Hands** (`hand-rig.js`): the WebXR hand models have no bone hierarchy (every joint is a bone under the
  armature), so `Hand.setPose()` does its own forward kinematics. Poses are `{index, middle, ring, pinky:
  [mcp, pip, dip], thumb: [swing, twist, bend1, bend2]}` (`POSES`, `lerpPose`); positive angles curl towards the
  palm for both hands (`curlSign`). `setTint(finger, colour, amount)` colours one finger via vertex colours.
  Correctness comes from the geometry, not from hand-set rotations: a real right hand curled round the wire
  wraps anticlockwise about its thumb, and the real left hand in the Fleming pose has thumb ≈ middle × index
  (checked numerically at +0.97). Do not mirror a model to make the "other" hand.
- Test hooks: `window.TRULE` / `window.FLEM`; call `step(dt)` in a loop to advance the physics (the headless
  browser throttles animation frames).

**thumb-rule.html**: vertical copper wire through a card (`TABLE_Y = -1.6`, card top at `y = 0`). Field of the
wire at (x, z) is `dir * (r̂z, 0, -r̂x) * I / r`; the compass adds Earth's field (North = `-z`) so it points North
with no current and deflects less with distance. ~2700 instanced iron filings: `tap()` turns each towards the
tangent by `alignFactor(r) = clamp(I/(2.2r) - 0.2)` and nudges it into ring radii, so circles form near the wire
first. The right-hand model is placed so its grip axis (`Hand.gripAxis()`) lies on the wire, thumb side up, and
the pivot is rotated by π about x for "down" current (a rotation keeps it a right hand). The grip animation
slides the open hand in and blends `POSES.open` → `POSES.grip`.

**fleming.html**: rod AB lies along z (A at the front), hangs from a pivot at `PIVOT_Y` and swings about z.
`Fx = -dir * fieldDir * B I L` (F = I × B with I along +z for B→A and B along +y when N is below). This matches
the textbook activity: field up, current B→A → rod moves left. Swing equation is a damped pendulum with
`MG = 0.385 N`; `psi` is clamped so the rod never hits the magnet. Flipping the magnet runs a choreography
(slide out → lift → turn over → lower → slide back) and the force is zero while the magnet is away
(`magnetInPlace`). The **Angle explorer** mode rotates a rod between two pole slabs to show F ∝ sin θ. The left
hand is the rigged left-hand model in a separate **hand card** (`#hand-card`): its own scene/camera drawn into a
scissor viewport of the main renderer, viewed along the B/I/F diagonal nearest the main camera. The pivot frame
is +x = B, +y = I⊥, -z = F; the thumb is solved at load (`Hand.solveThumb`) to sit exactly along I × B. The
gesture builds in stages (fold ring/little fingers → first finger → second finger → thumb) with finger tints.

### Experiment 3: Nichrome Wire Heater (`experiments/heating.html`)
**Effect**: Heating
**3D Objects**:
- Cardboard base (BoxGeometry, tan)
- Two holder nails (CylinderGeometry + ConeGeometry) at x=-1.2 and x=1.2
- Nichrome wire (CylinderGeometry, thin) stretched between nails at y=0.88
- Battery + connecting wires
- Heat particles (SphereGeometry, animated upward from wire)

**Key Feature**: Wire material uses `emissive` property that increases with voltage. Color transitions: gray → orange → red/glowing. **Thermal camera toggle** changes color scheme to heat-map (blue→cyan→green→yellow→red).

**Controls**: Voltage slider (1-10V), Power switch, Thermal Camera toggle button
**Info panel**: Voltage, Temperature (°C), Status, Temperature bar

### Experiment 4: Lemon Battery (`experiments/lemon-battery.html`)
**Effect**: Chemical
**3D Objects**:
- 6 lemons (SphereGeometry, squashed, yellow) with iron nail + copper strip each
- Connecting wires between lemons (copper→iron, TubeGeometry)
- LED at the end (SphereGeometry dome + CylinderGeometry base + legs)
- LED wires from first/last lemon to LED
- Bubble particles inside each lemon (SphereGeometry, animated upward)

**Key Feature**: `VOLTAGE_PER_LEMON = 0.9V`. LED threshold = 1.8V (2+ lemons needed). LED brightness scales with total voltage. Bubbles show chemical reaction when circuit is closed. `updateVisibility()` hides/shows lemons and rebuilds LED wires when count changes.

**Controls**: Lemons slider (1-6), Connect circuit switch
**Info panel**: Lemons count, Voltage/Lemon, Total Voltage, Circuit status, LED indicator

---

## "Types of Forces" Module (`experiments/forces/`)

A second mini-lab covering **friction, gravitational, magnetic and electrostatic forces**. It deliberately
does NOT use Three.js — every sim is plain **Canvas 2D** in a single self-contained HTML file, so the pages
stay light for low-end devices. Unlike the dark 3D electricity experiments, the forces pages use a
**light theme** (white canvas `#FBFAFF`, lavender page background) because dark canvases wash out on
classroom projectors — keep any new forces page light. Key conventions (all established by `friction.html`,
the canonical template):

- **Page skeleton**: `.top-bar` (back to module hub + back to main lab), `.big-idea` one-liner, `.tabs`
  pill row, `.stage-wrap` with `<canvas id="sim-canvas">` plus per-tab `.info-display` panels, per-tab
  `.tab-panel` (a `.predict-bar` + `.control-panel`), then explanation `.section-card`, a 3-question
  challenge `.section-card`, and a footer.
- **Logical canvas space is 900×560**; `fitCanvas()` scales for width/devicePixelRatio and the main loop
  sets the transform each frame. Pointer coords map through `ptr(e)`.
- **Accent color per page** via `--accent` custom property only (the rest of the style block is shared):
  friction `#FF7043`, gravity `#9575CD`, magnetic `#4A90D9`, electrostatic `#E8A000`. The module hub uses
  `--color-forces: #7E57C2` (also added to the main hub's `css/style.css`). On the white canvas use
  `#E67700` instead of light yellows and `#0288D1` instead of light blues for text/arrows.
- **Predict → Observe → Explain**: every sim tab has a `makePredict(...)` bar; the sim calls `.reveal()`
  when the observable event happens (breakaway, race finish, terminal velocity, first paper-bit jump...).
  Never reveal on a timer alone — tie it to the discrepant event.
- **Badges**: `localStorage` key `forces-lab-progress` holds `{sorter, friction, gravity, magnetic,
  electrostatic}`. Sim pages call `setBadge(name)` when the 3-question challenge is fully correct; the
  module hub renders ✅ tags and a "Force Master" banner when all five are earned.
- **Physics is simplified on purpose** (g = 10, toy drag coefficients, stylized field lines). Keep values
  qualitative/illustrative — the footer on every page says so. Don't "fix" them to exact real-world values
  at the cost of readability.
- Each page targets a documented misconception (friction acts only when moving; heavier falls faster;
  no gravity in space; magnets attract all metals; electric = magnetic attraction). If you add a sim,
  pick its misconception first and design the reveal around it.

## "Pressure, Winds & Storms" Module (`experiments/pressure/`)

Six Canvas 2D simulations for the Grade 8 chapter "Pressure, Winds, Storms, and Cyclones" (the chapter's
Activity 6.3, paper plate under chart paper, is deliberately left out). It follows every convention of the
Types of Forces module: one self-contained HTML file per page, the same light page skeleton and shared helpers,
Predict → Observe → Explain bars, a 3-question challenge per page (4 on storms and cyclone) and `localStorage` badges. Differences:

- **Reference page**: `area-pressure.html`. New pages copy its `<style>` block (changing only the three
  `--accent` variables) and its helpers, which add `text()`, `roundRect()` and a needle `gauge()` to the
  forces set.
- **Accents**: area `#F4511E`, liquid `#0288D1`, air `#00897B`, wind `#43A047`, storms `#5E35B1`,
  cyclone `#C2185B`; the module/home-card colour is `--color-pressure: #0277BD`.
- **Badges**: `localStorage` key `pressure-lab-progress` holds `{area, liquid, air, wind, storms, cyclone}`;
  the hub shows a "Weather Wizard" banner when all six are earned.
- **Visual language**: air is drawn as small moving particles (pressure = how hard and how often they hit a
  surface); red = high pressure, blue = low pressure, with big H/L letters and isobar rings on the weather pages.
- **Test hooks**: each page exposes its sim objects on `window` (e.g. `window.PLAB`) so the physics can be
  checked from the console by calling `update(dt)` in a loop — the Claude browser pane throttles animation frames.

## "Light: Mirrors and Lenses" Module (`experiments/light/`)

One page with 16 sections (light, reflection, the laws of reflection, plane and spherical mirrors, lenses, real and
virtual images, applications, five virtual experiments, an exit quiz and a full assessment). It differs from the other modules:

- **Several plain files, no ES modules**: `index.html` loads `js/optics.js`, `js/simulations.js`, `js/eyeview.js`,
  `js/activities.js`, `js/stage.js`, `js/content.js` and `script.js` with ordinary `<script src>` tags, in that order.
  No CDN, no fonts, no images; it must keep working offline from `file://`.
- **The stage (`js/stage.js`)**: every `sim` / `widget` block of a section is a *scene* that fills the screen below the
  bars: scene tabs, picture (+ eye view), one large reading, a dock of large buttons, Next. A `predict` block directly
  before a scene opens as a card over it. All other blocks are shown under the stage. Which controls sit in the dock is
  set by `DOCK` in `stage.js`, `cfg.dock`, or `dock: [...]` on the block; everything else goes to the "More" drawer.
  Do not add content that pushes the picture off the first screen.
- **Simulations (`js/simulations.js`)**: `define(kind, cfg)` with hooks `defaults, normalize, draw, drag, controls,
  steps, readout`, plus `big` (large reading), `eye` (spec for the eye view), `sweep` ("Move slowly"), `crop` (small
  screens) and `mount` (an HTML/canvas picture instead of SVG, used by `js/activities.js`). SVG ray diagrams.
  Presets and Reset glide; `api.set()` is instant. `view` holds the label, ray and handle scale and the visible area
  (`x0…y1`), so use the helpers (`text`, `ray`, `c.handle`, `c.grab`) and never fixed pixel sizes.
- **Ray diagrams** of curved mirrors use `Optics.mirrorDiagram`: rays turn on the drawn arc, go through the image, and
  rays that would miss the mirror are replaced so that there are always two. Lens diagrams use the thin-lens model; the
  parallel-beam and refraction sims trace each ray exactly.
- **Eye view (`js/eyeview.js`)**: Canvas ray tracer. `EyeView.create(host).draw(spec)` or `EyeView.paint(canvas, spec)`
  with `spec = { kind: 'mirror'|'lens'|'plate', f, d, object, frame }`; `f` is positive for concave mirrors and convex lenses.
- **Navigation** is by URL hash (`index.html#/laws`). The sidebar has a "Back to Lab" link to `../../index.html`.
- **Modes**: "Present" shows presenter notes (questions to ask, timings) in a drawer that is closed at first, so
  answers are not projected; "Explore" shows tasks to try. Internally these are still `mode-teacher` / `mode-student`
  and `sec.teacher` in `content.js`.
- **40-minute lesson**: `plan` in `content.js` (`sec`, `scenes`, `min`); the total must stay 40. The clock is real time and
  the lesson is saved, so it survives a reload. The large Next button walks through every scene of every stop.
- **Quiz bank**: every question has `core: true/false`; the exit quiz uses only core questions. Options are shuffled,
  unseen questions come first. `views: [{label, spec}]` draws eye-view pictures; `diagram` names a drawing in `Sims.diagram`.
- **Branding rule applied**: no grade or class labels, no chapter, figure or activity numbers, no syllabus names in
  any visible text. Parts that go further (pole, focus, ray diagrams, formulas, refraction, real/virtual) carry an
  "Enrichment" badge and are switched off at first in the core scenes. Keep new text in `js/content.js` to the same rule.
- **Progress** is kept in `localStorage` key `light-mirrors-lenses-v1`; keep block ids when you edit content.
- **Home card**: class `optics`, colour `--color-optics: #DB8F00` in `css/style.css`.
- **Tests**: `node experiments/light/tests/optics-tests.js` and `eyeview-tests.js` (physics, no dependencies),
  `ui-tests.node.js` (presses every control in jsdom) and `browser-tests.node.js` (Playwright: every scene fits the screen
  at four sizes, offline). Install jsdom *outside* the repo and point `NODE_PATH` at it — the repo itself stays free of
  `package.json`. `tests/tests.html` runs the physics checks in a browser. Run all of them after any change to the module.
- Test hook: `window.LightApp` (`go`, `show`, `live.stage`, `lesson`, `quiz`, `setMode`, ...).

## How to Add a New Experiment

### Step 1: Create the HTML file
Copy an existing experiment (e.g., `electromagnet.html`) and modify:
- Title in `<title>`, `.exp-title`
- Favicon emoji
- Accent color in slider thumbs and info values
- All 3D scene objects and animation logic
- Control panel sliders/switches for your experiment's variables
- Info display rows

### Step 2: Build the 3D scene
Use Three.js geometries — do NOT load external models or images:
- `CylinderGeometry` — wires, nails, battery bodies
- `SphereGeometry` — balls, particles, lemon-like shapes
- `BoxGeometry` — rectangular objects, platforms, strips
- `ConeGeometry` — nail tips, pointed objects
- `TorusGeometry` — rings, field lines
- `TubeGeometry` + `CatmullRomCurve3` — curved wires, coils, pipes
- `CapsuleGeometry` — paper clips, rounded elongated objects

### Step 3: Add interactivity
- Use HTML sliders/switches in the UI overlay to control simulation parameters
- Wire up `addEventListener('input'/'change')` to update state variables
- In the `requestAnimationFrame` loop, animate objects based on state
- Use `lerp` for smooth transitions (e.g., `position.lerp(target, speed * dt)`)

### Step 4: Add card to hub
Add entry in `index.html` `.experiments-grid` (see "Adding a New Card" section above).

### Step 5: Test
- Open in browser, verify 3D scene loads
- Test all controls (sliders, switches)
- Drag to orbit, scroll to zoom
- Test on mobile viewport (Chrome DevTools device toolbar)
- Verify "Back to Lab" link works

---

## Common Patterns and Gotchas

### Dynamic geometry rebuilding
When a slider changes a visual property (like coil turns), you must:
1. Remove old mesh from scene: `scene.remove(mesh)`
2. Dispose old geometry: `mesh.geometry.dispose()`
3. Create new geometry and mesh
4. Add to scene: `scene.add(newMesh)`
5. Rebuild any dependent objects (e.g., connecting wires)

### Connecting wires
Wires between components use `TubeGeometry` along `CatmullRomCurve3`:
```javascript
const from = new THREE.Vector3(x1, y1, z1);
const to = new THREE.Vector3(x2, y2, z2);
const mid = new THREE.Vector3((x1+x2)/2, Math.max(y1,y2)+0.3, (z1+z2)/2);
const curve = new THREE.CatmullRomCurve3([from, mid, to]);
const geo = new THREE.TubeGeometry(curve, 20, 0.025, 8, false);
```

### Material conventions
- Metallic objects: `metalness: 0.7-0.9, roughness: 0.2-0.4`
- Plastic/painted: `metalness: 0.1-0.3, roughness: 0.4-0.6`
- Wood: `metalness: 0.05, roughness: 0.8`
- Glowing effects: use `emissive` color + `emissiveIntensity`
- Transparent: `transparent: true, opacity: 0.15`

### Mobile considerations
- Minimum touch target: 24px slider thumb (CSS)
- OrbitControls handles touch automatically (drag = orbit, pinch = zoom)
- Reduce particle counts on mobile (`window.innerWidth < 768`)
- Test at 375px width (iPhone SE) and 768px (iPad)

### CSS in experiments
Each experiment has its own inline `<style>` — they do NOT share `css/style.css`. If you add a new experiment, copy the full style block from an existing one and adjust accent colors.

### Import map
Every experiment must include this in the `<head>`:
```html
<script type="importmap">
{
    "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/"
    }
}
</script>
```

---

## Git Workflow

- **`main`** branch: production, deployed to GitHub Pages
- **Feature branches**: `feature/experiment-name` or `docs/description`
- Always create PRs to merge into `main`
- Commit messages: imperative mood, describe what changed and why
- Do NOT commit `.claude/settings.local.json` (contains local-only config, may have tokens)

---

## Future Experiments (planned)

The following experiments may be added in future iterations. They continue the same middle-school physics themes on effects of electric current:

- **Electric Bell** — demonstrates electromagnet + spring mechanism
- **Electroplating** — chemical effect, coating a metal object
- **Electric Fuse** — heating effect, wire melts at threshold current
- **Series vs Parallel Circuits** — comparing brightness of bulbs
- **Fleming's Left Hand Rule** — motor effect, force on current-carrying conductor

When adding these, follow the patterns documented above and update this file.
