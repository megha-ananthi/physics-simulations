# Physics Simulations Lab

Interactive physics simulations demonstrating the **Magnetic**, **Heating**, and **Chemical** effects of electric current, plus **Types of Forces**, **Pressure, Winds & Storms** and **Light: Mirrors and Lenses** modules. Built for students to explore and learn through hands-on experimentation in their browser.

**A personal portfolio project by Megha Ananthi B**

**Live Site**: [megha-ananthi.github.io/physics-simulations](https://megha-ananthi.github.io/physics-simulations/)

---

## Experiments

| # | Experiment | Effect | Description |
|---|-----------|--------|-------------|
| 1 | **Oersted's Compass** | Magnetic | Drag a compass around a current-carrying wire to see how the needle aligns with circular magnetic field lines |
| 2 | **Iron Nail Electromagnet** | Magnetic | Control voltage and coil turns to pick up paper clips with an electromagnet. Two more tabs: **Right-Hand Thumb Rule** (tap iron filings into circles round a wire, drag a compass, see a 3D right hand grip the wire) and **Fleming's Left-Hand Rule** (a rod swings between horseshoe or bar magnets; flip the magnet, reverse the current, explore the angle, see a realistic 3D left hand build the rule finger by finger, and F = BIL sin θ). Both open in a clean Present mode for teaching |
| 3 | **Nichrome Wire Heater** | Heating | Watch a wire glow red-hot with adjustable voltage and a thermal camera toggle |
| 4 | **Lemon Battery** | Chemical | Connect lemons in series to generate enough voltage to light an LED |
| 5 | **Voltaic Cell** | Chemical | Choose electrode metals and watch reactivity difference create electricity to light a bulb |

## Types of Forces Module

A second mini-lab covering **friction, gravitational, magnetic and electrostatic forces**. Its hub opens with a
"Sort the Force" contact vs non-contact drag-and-drop game, and each simulation follows a
**predict → try → observe → explain** loop with a 3-question challenge and collectible badges (stored in
`localStorage`).

| Sim | Force | What you do |
|-----|-------|-------------|
| **Friction** (4 mini-sims) | Contact | Pull a block past the static-friction breakaway point, race sliding vs rolling crates, drop a parachute to terminal velocity, and zoom into surface bumps |
| **Gravitational** (3 mini-sims) | Non-contact | Race a hammer vs a feather in air/vacuum on Earth, Moon or Jupiter; drag two masses to see equal-and-opposite pulls; launch a satellite to learn why astronauts float |
| **Magnetic** (2 mini-sims) | Non-contact | Drag a bar magnet over 8 objects (only iron/steel/nickel respond!), toggle field lines, and push two magnets' like/unlike poles together |
| **Electrostatic** | Non-contact | Rub a balloon on a sweater, then lift neutral paper bits, bend a water stream, stick it to a wall, or repel a second balloon — with a humidity slider |

Unlike the 3D electricity experiments, the forces sims are lightweight **2D Canvas** pages (no Three.js) so they run
smoothly on low-end devices, and they use a **light theme** so they stay readable on classroom projectors.

## Pressure, Winds & Storms Module

Six simulations on pressure and weather, opened from the **Pressure, Winds & Storms** card. Each page has
tabs, Predict → Observe → Explain prompts and a 3- or 4-question challenge with a badge (stored in `localStorage`);
earn all six to become a Weather Wizard.

| Sim | What you do |
|-----|-------------|
| **Pressure = Force ÷ Area** | Sink into sand standing, lying or in heels; narrow vs broad bag straps; nail point vs head; a calculator with the book's examples |
| **Liquids Exert Pressure** | Balloons on wide and narrow pipes, a leaky bottle, a three-storey water tank, a dam and connected vessels |
| **Air Exerts Pressure** | The air column above you, a balloon, a rubber sucker on smooth and rough surfaces, a crushing can |
| **How Wind Forms** | A balloon-and-straw race, a full day at the beach (sea breeze and land breeze), fast air between balloons, roofs in a storm |
| **Clouds, Storms & Lightning** | The storm cycle, charging a cloud until lightning strikes, flash-to-bang timing, a lightning conductor you build, a stay-safe game |
| **Cyclones** | Warm the sea and switch Earth's rotation on or off to spin up a cyclone, fly a drone into the eye, steer it to landfall |

## Light: Mirrors and Lenses Module

Opened from the **Light: Mirrors & Lenses** card. The module page is a hub of **twelve 3D experiments**, a bench for
**mirror formula numericals** and the earlier flat **ray diagram explorer**. Each experiment has its own folder.

| # | Experiment | What you do |
|---|------------|-------------|
| 1 | **Your Face in a Spoon** | Look into the inner and the outer side of a spoon, through the eyes of the child |
| 2 | **Concave or Convex?** | Tell two mirrors apart from the side; ruler, marble, cut-away and "part of a sphere" helpers |
| 3 | **Images in Mirrors** | A toy in front of a plane, a concave and a convex mirror; the image seen in the mirror, plus the ray diagram |
| 4 | **The Laws of Reflection** | A torch-and-comb beam on a plane mirror; read both angles on a life-like protractor and record them |
| 5 | **Bend the Paper** | Bend the paper and the reflected beam leaves it: the rays lie in one plane |
| 6 | **Parallel Beams on Mirrors** | Parallel beams on plane, concave and convex mirrors, with the normal for each beam |
| 7 | **Burning Paper with a Mirror** | A concave mirror gathers sunlight into a hot spot |
| 8 | **A Water Drop Lens** | A water drop and a magnifying glass enlarge the letters under them |
| 9 | **Looking Through Lenses** | A toy seen through a convex and a concave lens, plus the ray diagram |
| 10 | **Parallel Beams through Lenses** | Beams through a glass plate, a convex lens and a concave lens |
| 11 | **Burning Paper with a Lens** | A convex lens gathers sunlight into a hot spot |
| 12 | **Catch the Image on a Screen** | A real image of a candle on a screen with a concave mirror or a convex lens |
| | **Mirror Formula and Numericals** | Find f, v or u step by step with the sign convention shown on the bench; eight practice problems |
| | **Ray Diagram Explorer** | The earlier one-page module: flat ray diagrams you can drag, tasks, an exit quiz and a full assessment |

The 3D pages are drawn with **Three.js**. What you see in a mirror or through a lens is the object re-drawn at
the place where the thin-mirror and thin-lens formulas put its image, shown only inside the outline of the mirror.
The explorer is drawn with **SVG** and loads no outside files.

## Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** — no build tools, no frameworks
- **Three.js** (v0.164.1 via CDN) — 3D rendering with WebGL (electricity experiments)
- **Canvas 2D** — dependency-free rendering for the Types of Forces and Pressure, Winds & Storms modules
- **SVG** — the ray diagram explorer of the Light: Mirrors and Lenses module
- **OrbitControls** — click-drag to rotate, scroll to zoom, pinch on mobile
- **Google Fonts** — Fredoka One (headings) + Nunito (body)
- **GitHub Pages** — static hosting, always live

## Project Structure

```
physics-simulations/
├── index.html                    # Hub page with experiment cards
├── css/
│   └── style.css                 # Hub page styles
├── js/
│   └── main.js                   # Particle background + fun facts
├── experiments/
│   ├── oersted.html              # Experiment 1: Oersted's Compass
│   ├── electromagnet.html        # Experiment 2: Iron Nail Electromagnet
│   ├── electromagnet/            # Extra tabs of Experiment 2 (Three.js, light/dark theme)
│   │   ├── thumb-rule.html       # Right-Hand Thumb Rule with iron filings + compass
│   │   ├── fleming.html          # Fleming's Left-Hand Rule: swinging rod + angle explorer
│   │   ├── hand-rig.js           # Poses the realistic rigged hands
│   │   └── models/               # Hand models (MIT, see LICENSE-hands.md)
│   ├── heating.html              # Experiment 3: Nichrome Wire Heater
│   ├── lemon-battery.html        # Experiment 4: Lemon Battery
│   ├── voltaic-cell.html         # Experiment 5: Voltaic Cell
│   ├── forces/                   # Types of Forces module (2D Canvas, light theme)
│   │   ├── index.html            # Module hub + "Sort the Force" game
│   │   ├── friction.html         # Static/sliding/rolling/fluid friction (4 tabs)
│   │   ├── gravity.html          # Drop race, two-mass attraction, orbits (3 tabs)
│   │   ├── magnetic.html         # Magnet playground + two magnets (2 tabs)
│   │   └── electrostatic.html    # Charge-the-balloon sandbox
│   ├── pressure/                 # Pressure, Winds & Storms module (2D Canvas, light theme)
│   │   ├── index.html            # Module hub + badges
│   │   └── *.html                # Six simulations (area, liquid, air, wind, storms, cyclone)
│   └── light/                    # Light: Mirrors and Lenses module
│       ├── index.html            # Module hub (plain HTML)
│       ├── shared/               # Code shared by the 3D experiments (lab, optics, props, imaging, rays...) + tests
│       ├── spoon/ ... numericals/  # One folder per 3D experiment: index.html + main.js
│       └── explorer/             # The earlier one-page SVG module (16 sections, tasks, quizzes) + its tests
├── CLAUDE.md                     # AI agent context file
└── README.md                     # This file
```

## Running Locally

No build step required. Just open `index.html` in a browser:

```bash
# Clone the repo
git clone https://github.com/megha-ananthi/physics-simulations.git
cd physics-simulations

# Option 1: Open directly
open index.html

# Option 2: Local server (recommended for module imports)
python3 -m http.server 8000
# Then visit http://localhost:8000
```

> A local HTTP server is recommended because Three.js uses ES module imports which require CORS headers.

## Adding New Experiments

1. Create a new file in `experiments/` (e.g. `experiments/new-experiment.html`)
2. Follow the existing pattern: Three.js scene + UI overlay + controls
3. Add a card linking to it in `index.html`
4. See `CLAUDE.md` for detailed architecture and conventions

## Design Principles

- **Child-friendly**: Large touch targets (48px+), bright colors, playful fonts
- **Mobile-first**: Responsive layout, touch-friendly 3D controls
- **No external assets**: All 3D objects built programmatically with Three.js geometries
- **Accessible**: Respects `prefers-reduced-motion`, semantic HTML, keyboard navigable cards
- **Static-only**: No backend, no build tools, deploys anywhere

## Browser Support

Requires a modern browser with WebGL and ES Module support:
- Chrome 89+
- Firefox 89+
- Safari 15+
- Edge 89+

## License

This is a personal educational portfolio project by Megha Ananthi B.
