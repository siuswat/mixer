import './style.css';
import { SoundEngine } from './audio/soundEngine';
import { MIXER_SPECS } from './game/mixers';
import { RECIPES } from './game/recipes';
import { MixerSimulation } from './game/simulation';
import { BowlSimulator } from './scene/bowlSim';
import { BakerCharacter } from './scene/baker';
import { KitchenScene } from './scene/kitchen';
import { KitchenAidMixerModel } from './scene/kitchenAidModel';
import { KenwoodMixerModel } from './scene/mixerModel';
import { MixerHud } from './ui/hud';

const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud') as HTMLElement;

const sim = new MixerSimulation();
const kitchen = new KitchenScene(canvas);
const kenwoodModel = new KenwoodMixerModel();
const kitchenAidModel = new KitchenAidMixerModel();
kitchenAidModel.root.visible = false;
kitchen.scene.add(kenwoodModel.root);
kitchen.scene.add(kitchenAidModel.root);

const bowlSim = new BowlSimulator(kenwoodModel.bowlCenterWorld);
kitchen.scene.add(bowlSim.group);

const baker = new BakerCharacter();
kitchen.scene.add(baker.root);

const sound = new SoundEngine();

sim.onEvent((ev) => {
  switch (ev.type) {
    case 'dial':
      sound.playDialClick();
      break;
    case 'head':
      sound.playHeadLatch(Boolean(ev.headLifted));
      break;
    case 'tool':
      sound.playToolSnap();
      break;
    case 'splashguard':
      sound.playToolSnap();
      break;
    case 'mixer':
      sound.playToolSnap();
      break;
    case 'pour':
      if (ev.ingredient) bowlSim.spawnIngredientPour(ev.ingredient);
      if (ev.sound) sound.playPour(ev.sound);
      baker.triggerPourGesture();
      break;
    case 'complete':
      sound.playCompleteChord();
      break;
    case 'reset':
      bowlSim.clearParticles();
      break;
  }
});

const hud = new MixerHud(hudRoot, {
  onSelectMixer: (model) => {
    sound.unlock();
    sim.setMixerModel(model);
  },
  onModeChange: (mode) => {
    sound.unlock();
    sim.setMode(mode);
  },
  onCameraPreset: (preset) => {
    kitchen.setPreset(preset);
    hud.setCameraPresetActive(preset);
  },
  onToggleMute: () => {
    const next = !sound.isMuted();
    sound.setMuted(next);
    hud.setMuted(next);
  },
  onResetBowl: () => {
    sound.unlock();
    sim.resetBowl();
  },
  onSelectRecipe: (recipeId) => {
    sound.unlock();
    sim.selectRecipe(recipeId);
  },
  onAddIngredient: (id) => {
    sound.unlock();
    sim.addIngredient(id);
  },
  onToggleHead: () => {
    sound.unlock();
    sim.toggleHeadLift();
  },
  onSelectTool: (tool) => {
    sound.unlock();
    sim.setTool(tool);
  },
  onToggleSplashguard: () => {
    sound.unlock();
    sim.toggleSplashguard();
  },
  onSetSpeed: (speed) => {
    sound.unlock();
    sim.setSpeed(speed);
  },
  onPulseChange: (active) => {
    sound.unlock();
    sim.setPulsing(active);
  },
  onServe: () => {
    sound.unlock();
    const grade = sim.evaluateRecipe();
    hud.showGradeModal(grade);
  },
  onCloseModal: () => {
    hud.closeModal();
  },
  onNextRecipe: () => {
    const idx = RECIPES.findIndex((r) => r.id === sim.state.activeRecipeId);
    const next = RECIPES[(idx + 1) % RECIPES.length];
    sim.selectRecipe(next.id);
  },
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
    return;
  }
  const key = e.key.toLowerCase();
  if (key >= '0' && key <= '9') {
    sound.unlock();
    sim.setSpeed(Number(key));
  } else if (key === '=' && sim.state.mixerModel === 'kitchenaid') {
    sound.unlock();
    sim.setSpeed(10);
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) {
      sound.unlock();
      sim.setPulsing(true);
    }
  } else if (key === 'x') {
    sound.unlock();
    sim.setMixerModel(sim.state.mixerModel === 'kenwood' ? 'kitchenaid' : 'kenwood');
  } else if (key === 'h') {
    sound.unlock();
    sim.toggleHeadLift();
  } else if (key === 'g') {
    sound.unlock();
    sim.toggleSplashguard();
  } else if (key === 'v') {
    const next = kitchen.cyclePreset();
    hud.setCameraPresetActive(next);
  } else if (key === 'm') {
    const next = !sound.isMuted();
    sound.setMuted(next);
    hud.setMuted(next);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    sim.setPulsing(false);
  }
});

// First pointer interaction unlocks Web Audio cleanly
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

// Main simulation + render loop
let lastTime = performance.now();
let hudAccum = 0;

function animate(now: number): void {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  sim.step(dt);
  const activeSpec = MIXER_SPECS[sim.state.mixerModel];
  kenwoodModel.root.visible = sim.state.mixerModel === 'kenwood';
  kitchenAidModel.root.visible = sim.state.mixerModel === 'kitchenaid';
  if (sim.state.mixerModel === 'kenwood') {
    kenwoodModel.update(sim.state, dt);
  } else {
    kitchenAidModel.update(sim.state, dt);
  }
  bowlSim.update(sim.state, dt);
  baker.update(sim.state, dt);
  sound.updateMotor(sim.state.effectiveSpeed, sim.state.motorWatts, activeSpec.maxSpeed, activeSpec.maxWatts);
  kitchen.update(dt);

  hudAccum += dt;
  if (hudAccum >= 0.06) {
    hudAccum = 0;
    hud.update(sim.state);
  }
}

hud.update(sim.state);
requestAnimationFrame(animate);
