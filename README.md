# 3D Kitchen Stand Mixer Game — Kenwood Chef XL & KitchenAid Artisan

An interactive 3D stand-mixer baking game featuring two switchable iconic stand mixers:
1. **Kenwood Chef XL KVL4100S** — 1200W brushed-silver kitchen machine, 6.7L stainless steel bowl, 8 speeds + Pulse, splashguard, and `K-Beater` / `Dough Hook` / `Balloon Whisk`.
2. **KitchenAid Artisan (Blue)** — 325W glossy enameled blue tilt-head stand mixer, 5-quart polished stainless bowl with welded C-handle, chrome trim band, 10-speed slide lever + Boost, pouring shield, and white-coated `Flat Beater` / `C-Dough Hook` / `6-Wire Whip`.

## Play Online

**[https://siuswat.github.io/mixer/](https://siuswat.github.io/mixer/)**

## Run Locally

Requires **Node.js 18+**:

```bash
npm install
npm run dev
```

Type-check and production build:

```bash
npm run build
```

## Features

- **Authentic 3D KVL4100S Model:** Brushed silver die-cast chassis, hinged head-lift mechanism with safety interlock, rotary speed dial (`O / 1–8 / P`) with load/interlock LED ring, 6.7L stainless steel bowl, attachable transparent splashguard, and counter-rotating planetary hub.
- **3 Swappable Bowl Tools:** `K-Beater`, `Dough Hook`, and 10-wire `Balloon Whisk` — choosing the right tool maximizes mixing efficiency and texture quality.
- **Dynamic Bowl Simulation:** Real-time swirling vortex batter, rising aerated meringue/cream peaks, elastic dough-ball kneading, ingredient pouring particles, and flour-cloud / splatter hazards when mixing fast without the splashguard.
- **Two Modes:**
  - **Recipe Challenge:** 5 recipes (*HK Milk Tea Sponge Cake*, *Artisan Brioche Dough*, *Cloud-Peak Chantilly Meringue*, *Double Chocolate Brownie*, *Neapolitan Pizza Dough*) with live checklists and S/A/B/C grading.
  - **Free Studio:** Experiment freely with any ingredients, speeds, and tools.
- **Procedural Web Audio:** 1200W motor hum and planetary gear whir modulated by RPM and dough load, plus dial clicks, head-latch clunks, pouring SFX, and completion chords.

## Controls

| Key | Action |
| --- | --- |
| `X` | Switch mixer (`Kenwood XL` / `KitchenAid Blue`) |
| `0`–`8` (`9`, `=` on KitchenAid) | Set mixing speed (`O` off to max speed) |
| `Space` (hold) | Pulse / Boost function |
| `H` | Lift / lower mixer head (safety interlock stops motor) |
| `G` | Toggle transparent splashguard |
| `V` | Cycle camera presets (`Hero`, `Bowl`, `Dial`, `Side`, `Kitchen`) |
| `M` | Mute / unmute audio |
| Drag / Scroll | Orbit and zoom camera |
