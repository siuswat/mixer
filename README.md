# Kenwood Chef XL KVL4100S — 3D Kitchen Mixer Game

An interactive 3D stand-mixer baking game inspired by the **Kenwood Chef XL KVL4100S** (1200W brushed-silver kitchen machine, 6.7L stainless steel bowl, 8 speeds + Pulse, Total Mix planetary action, splashguard with feed chute, and K-Beater / Dough Hook / Balloon Whisk).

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
| `0`–`8` | Set mixing speed (`O` off to speed `8`) |
| `Space` (hold) | Pulse function |
| `H` | Lift / lower mixer head (safety interlock stops motor) |
| `G` | Toggle transparent splashguard |
| `V` | Cycle camera presets (`Hero`, `Bowl`, `Dial`, `Side`) |
| `M` | Mute / unmute audio |
| Drag / Scroll | Orbit and zoom camera |
