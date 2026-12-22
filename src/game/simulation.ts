import {
  BowlMixtureState,
  GameMode,
  GradeResult,
  IngredientId,
  MixerEvent,
  MixerState,
  RGB,
  Recipe,
  ToolType,
} from '../types';
import {
  INGREDIENT_LIST,
  INGREDIENTS,
  RECIPES,
  TOOL_META,
  getRecipeById,
} from './recipes';

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function emptyIngredients(): Record<IngredientId, number> {
  const map = {} as Record<IngredientId, number>;
  for (const item of INGREDIENT_LIST) {
    map[item.id] = 0;
  }
  return map;
}

function defaultMixture(): BowlMixtureState {
  return {
    volume: 0,
    viscosity: 0.1,
    aeration: 0,
    homogeneity: 0,
    unmixedDry: 0,
    unmixedWet: 0,
    color: { r: 244, g: 238, b: 224 },
    overmixed: 0,
    isDough: false,
    isWhipped: false,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class MixerSimulation {
  state: MixerState;
  private speedSamples = 0;
  private inRangeSamples = 0;
  private listeners: Array<(event: MixerEvent) => void> = [];

  constructor() {
    this.state = {
      mode: 'challenge',
      activeRecipeId: RECIPES[0].id,
      headLifted: false,
      tool: 'k-beater',
      splashguardOn: false,
      speed: 0,
      pulsing: false,
      effectiveSpeed: 0,
      effectiveRpm: 0,
      motorWatts: 0,
      cleanliness: 100,
      ingredientsAdded: emptyIngredients(),
      totalIngredients: 0,
      mixProgress: 0,
      flourPuffIntensity: 0,
      splatterIntensity: 0,
      mixture: defaultMixture(),
      hint: 'Add ingredients from the pantry, then turn the speed dial (1–8) or hold Pulse.',
      elapsedMixTime: 0,
      safetyInterlockFlash: 0,
      wrongToolWarning: false,
      highLoadWarning: false,
      sweetSpotSeconds: 0,
      correctSpeedRatio: 1,
      orbitAngle: 0,
      spindleAngle: 0,
    };
  }

  onEvent(cb: (event: MixerEvent) => void): void {
    this.listeners.push(cb);
  }

  private emit(event: MixerEvent): void {
    for (const cb of this.listeners) cb(event);
  }

  getActiveRecipe(): Recipe {
    return getRecipeById(this.state.activeRecipeId);
  }

  setMode(mode: GameMode): void {
    this.state.mode = mode;
    this.updateHint();
  }

  selectRecipe(recipeId: string): void {
    this.state.activeRecipeId = getRecipeById(recipeId).id;
    this.resetBowl();
  }

  resetBowl(): void {
    this.state.ingredientsAdded = emptyIngredients();
    this.state.totalIngredients = 0;
    this.state.mixProgress = 0;
    this.state.cleanliness = 100;
    this.state.flourPuffIntensity = 0;
    this.state.splatterIntensity = 0;
    this.state.mixture = defaultMixture();
    this.state.elapsedMixTime = 0;
    this.state.sweetSpotSeconds = 0;
    this.state.wrongToolWarning = false;
    this.state.highLoadWarning = false;
    this.state.speed = 0;
    this.state.pulsing = false;
    this.speedSamples = 0;
    this.inRangeSamples = 0;
    this.state.correctSpeedRatio = 1;
    this.updateHint();
    this.emit({ type: 'reset' });
  }

  toggleHeadLift(): void {
    this.state.headLifted = !this.state.headLifted;
    if (this.state.headLifted) {
      // KVL4100S safety interlock immediately stops motor power when lifted
      if (this.state.speed > 0 || this.state.pulsing) {
        this.state.safetyInterlockFlash = 1;
      }
      this.state.speed = 0;
      this.state.pulsing = false;
    }
    this.updateHint();
    this.emit({ type: 'head', headLifted: this.state.headLifted });
  }

  setTool(tool: ToolType): void {
    if (this.state.tool === tool) return;
    // Safely stop motor and briefly lift head to swap tools
    if (this.state.speed > 0 || this.state.pulsing) {
      this.state.speed = 0;
      this.state.pulsing = false;
    }
    this.state.tool = tool;
    this.state.wrongToolWarning = false;
    this.updateHint();
    this.emit({ type: 'tool' });
  }

  toggleSplashguard(): void {
    this.state.splashguardOn = !this.state.splashguardOn;
    this.updateHint();
    this.emit({ type: 'splashguard' });
  }

  setSpeed(speed: number): void {
    const clamped = clamp(Math.round(speed), 0, 8);
    if (this.state.headLifted && clamped > 0) {
      this.state.safetyInterlockFlash = 1;
      this.state.hint = 'Lower the mixer head first (H) before starting the motor!';
      return;
    }
    if (this.state.speed !== clamped) {
      this.state.speed = clamped;
      this.emit({ type: 'dial', speed: clamped });
    }
    this.updateHint();
  }

  setPulsing(active: boolean): void {
    if (this.state.headLifted && active) {
      this.state.safetyInterlockFlash = 1;
      this.state.hint = 'Lower the mixer head first (H) before using Pulse!';
      return;
    }
    if (this.state.pulsing !== active) {
      this.state.pulsing = active;
      this.emit({ type: 'dial', speed: active ? 9 : this.state.speed });
    }
    this.updateHint();
  }

  addIngredient(id: IngredientId): void {
    const def = INGREDIENTS[id];
    const s = this.state;
    if (s.totalIngredients >= 16) {
      s.hint = 'The 6.7L bowl is completely full! Mix or serve your creation.';
      return;
    }

    s.ingredientsAdded[id] += 1;
    s.totalIngredients += 1;

    // Blend color by volume contribution
    const prevVol = Math.max(0.001, s.mixture.volume);
    const addedVol = def.volume;
    const nextVol = clamp(prevVol + addedVol, 0, 1.15);
    const rgb = hexToRgb(def.color);

    if (s.totalIngredients === 1) {
      s.mixture.color = { ...rgb };
    } else {
      const wPrev = prevVol / (prevVol + addedVol);
      const wAdd = addedVol / (prevVol + addedVol);
      s.mixture.color = {
        r: s.mixture.color.r * wPrev + rgb.r * wAdd,
        g: s.mixture.color.g * wPrev + rgb.g * wAdd,
        b: s.mixture.color.b * wPrev + rgb.b * wAdd,
      };
    }

    s.mixture.volume = nextVol;

    // Adding unmixed ingredients slightly lowers homogeneity and resets mix progress proportionally
    const progressKeep = clamp(1 - addedVol / Math.max(0.35, nextVol), 0.35, 0.92);
    s.mixProgress = s.mixProgress * progressKeep;
    s.mixture.homogeneity = clamp(s.mixture.homogeneity * progressKeep, 0, 1);

    if (def.isDry) {
      s.mixture.unmixedDry = clamp(s.mixture.unmixedDry + 0.42, 0, 1);
      // Slight dust puff if pouring dry powder while running high speed without splashguard
      if (s.effectiveSpeed >= 4 && !s.splashguardOn) {
        s.flourPuffIntensity = Math.max(s.flourPuffIntensity, 0.85);
        s.cleanliness = clamp(s.cleanliness - 6, 0, 100);
      }
    } else {
      s.mixture.unmixedWet = clamp(s.mixture.unmixedWet + 0.4, 0, 1);
      if (s.effectiveSpeed >= 5 && !s.splashguardOn) {
        s.splatterIntensity = Math.max(s.splatterIntensity, 0.65);
        s.cleanliness = clamp(s.cleanliness - 4, 0, 100);
      }
    }

    // Recompute viscosity from ingredient mix
    this.recomputeMixtureCharacteristics();
    this.updateHint();
    this.emit({ type: 'pour', ingredient: id, sound: def.sound });
  }

  private recomputeMixtureCharacteristics(): void {
    const counts = this.state.ingredientsAdded;
    let totalWeight = 0;
    let weightedVisc = 0;
    let aeratableVol = 0;

    for (const def of INGREDIENT_LIST) {
      const c = counts[def.id];
      if (c <= 0) continue;
      const w = c * def.volume;
      totalWeight += w;
      weightedVisc += w * def.viscosity;
      if (def.isAeratable) aeratableVol += w;
    }

    if (totalWeight <= 0) {
      this.state.mixture.viscosity = 0.1;
      this.state.mixture.isDough = false;
      this.state.mixture.isWhipped = false;
      return;
    }

    const baseVisc = weightedVisc / totalWeight;
    const flourRatio = (counts.flour * INGREDIENTS.flour.volume) / totalWeight;
    const yeastBoost = counts.yeast > 0 ? 0.16 : 0;
    const dryPenalty =
      counts.flour >= 2 && counts.milk + counts.cream + counts.eggs <= 2
        ? 0.22
        : 0;

    this.state.mixture.viscosity = clamp(
      baseVisc + flourRatio * 0.25 + yeastBoost + dryPenalty,
      0.06,
      1.2,
    );
    this.state.mixture.isDough =
      counts.flour >= 2 && (counts.yeast > 0 || this.state.mixture.viscosity > 0.56);
    this.state.mixture.isWhipped =
      aeratableVol / totalWeight > 0.4 && counts.flour === 0;
  }

  step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    const s = this.state;

    // Decay transient visual alerts
    s.safetyInterlockFlash = Math.max(0, s.safetyInterlockFlash - dt * 1.8);
    s.flourPuffIntensity = Math.max(0, s.flourPuffIntensity - dt * 1.4);
    s.splatterIntensity = Math.max(0, s.splatterIntensity - dt * 1.5);

    const targetSpeed = s.headLifted ? 0 : s.pulsing ? 8.6 : s.speed;
    const accel = targetSpeed > s.effectiveSpeed ? 5.2 : 4.1;
    s.effectiveSpeed += (targetSpeed - s.effectiveSpeed) * Math.min(1, accel * dt);
    if (s.effectiveSpeed < 0.02 && targetSpeed === 0) {
      s.effectiveSpeed = 0;
    }

    // Load-adjusted RPM & realistic 1200W motor curve
    const hasContents = s.totalIngredients > 0;
    const viscFactor = hasContents ? s.mixture.viscosity : 0.05;
    const doughLoadMultiplier = s.mixture.isDough ? 1.38 : 1.0;

    // Heavy dough slightly drags RPM unless the 1200W motor compensates
    const loadDrag = hasContents ? clamp(1 - viscFactor * 0.14, 0.78, 1) : 1;
    s.effectiveRpm = s.effectiveSpeed * 18.5 * loadDrag;

    if (s.effectiveSpeed <= 0.01) {
      s.motorWatts = Math.max(0, s.motorWatts - 900 * dt);
      s.highLoadWarning = false;
    } else {
      const noLoadWatts = 55 + s.effectiveSpeed * 38;
      const contentWatts = hasContents
        ? s.effectiveSpeed * (60 + viscFactor * 115) * doughLoadMultiplier *
          (0.65 + s.mixture.volume * 0.55)
        : 0;
      const toolDrag =
        s.tool === 'dough-hook' && !s.mixture.isDough
          ? 0.85
          : s.tool === 'whisk' && s.mixture.isDough
            ? 1.32
            : 1.0;
      const targetWatts = clamp(
        (noLoadWatts + contentWatts) * toolDrag,
        0,
        1200,
      );
      s.motorWatts += (targetWatts - s.motorWatts) * Math.min(1, 6 * dt);
      s.highLoadWarning = s.motorWatts > 980;
    }

    // Advance planetary motion angles
    const omega = (s.effectiveRpm / 60) * Math.PI * 2;
    s.orbitAngle += omega * dt * 0.65;
    // Counter-rotating planetary gear ratio (~ -2.6x)
    s.spindleAngle -= omega * dt * 1.69;

    // Skip mixing physics if bowl is empty or motor stopped
    if (!hasContents || s.effectiveSpeed < 0.15) {
      return;
    }

    s.elapsedMixTime += dt;

    // Determine tool suitability
    const recipe = this.getActiveRecipe();
    const isChallenge = s.mode === 'challenge';
    const expectedTool: ToolType = isChallenge
      ? recipe.recommendedTool
      : s.mixture.isDough
        ? 'dough-hook'
        : s.mixture.isWhipped
          ? 'whisk'
          : 'k-beater';

    const toolMatches = s.tool === expectedTool;
    s.wrongToolWarning = !toolMatches;

    // Speed range scoring (challenge mode)
    const [minSpd, maxSpd] = recipe.recommendedSpeed;
    this.speedSamples += dt;
    if (
      (s.effectiveSpeed >= minSpd - 0.5 && s.effectiveSpeed <= maxSpd + 0.6) ||
      s.pulsing
    ) {
      this.inRangeSamples += dt;
    }
    s.correctSpeedRatio =
      this.speedSamples > 0 ? this.inRangeSamples / this.speedSamples : 1;

    // Unmixed dry/wet incorporation
    const toolEff = toolMatches ? 1.18 : 0.62;
    const speedFactor = 0.25 + s.effectiveSpeed * 0.18;
    const incorporationRate = 0.26 * toolEff * speedFactor;

    s.mixture.unmixedDry = Math.max(
      0,
      s.mixture.unmixedDry - incorporationRate * dt,
    );
    s.mixture.unmixedWet = Math.max(
      0,
      s.mixture.unmixedWet - incorporationRate * 1.15 * dt,
    );
    s.mixture.homogeneity = clamp(
      1 - (s.mixture.unmixedDry + s.mixture.unmixedWet) * 0.55,
      0,
      1,
    );

    // Mess / dust / splatter mechanic when running fast without splashguard
    if (!s.splashguardOn && s.effectiveSpeed >= 4.2) {
      if (s.mixture.unmixedDry > 0.12) {
        const puff = clamp((s.effectiveSpeed - 3.5) / 4.5, 0.25, 1) *
          clamp(s.mixture.unmixedDry * 1.5, 0.2, 1);
        s.flourPuffIntensity = Math.max(s.flourPuffIntensity, puff);
        s.cleanliness = clamp(s.cleanliness - dt * (5.5 + puff * 6), 0, 100);
      } else if (s.mixture.viscosity < 0.38 && s.effectiveSpeed >= 6.0) {
        const splat = clamp((s.effectiveSpeed - 5.5) / 3.0, 0.2, 0.9);
        s.splatterIntensity = Math.max(s.splatterIntensity, splat);
        s.cleanliness = clamp(s.cleanliness - dt * (2.6 + splat * 4.5), 0, 100);
      }
    }

    // Aeration rises fast with whisk on aeratable mixtures (egg whites / cream / eggs)
    const aerateRate =
      s.tool === 'whisk'
        ? s.mixture.isWhipped
          ? 0.085
          : 0.032
        : s.tool === 'k-beater'
          ? 0.018
          : 0.004;
    if (s.mixProgress < 116) {
      s.mixture.aeration = clamp(
        s.mixture.aeration + aerateRate * (s.effectiveSpeed / 5) * dt,
        0,
        1,
      );
    } else {
      // Over-whipping collapses air / curdles
      s.mixture.aeration = Math.max(0.2, s.mixture.aeration - 0.06 * dt);
    }

    // Mix progress advances into 80..110 sweet spot, and beyond 115 if left spinning
    const baseMixSpeed = (2.6 + s.effectiveSpeed * 1.25) * toolEff;
    const batchDamping = clamp(1.12 - s.mixture.volume * 0.28, 0.65, 1.08);
    s.mixProgress = clamp(
      s.mixProgress + baseMixSpeed * batchDamping * dt,
      0,
      140,
    );

    if (s.mixProgress >= 80 && s.mixProgress <= 112) {
      s.sweetSpotSeconds += dt;
    }

    s.mixture.overmixed = clamp((s.mixProgress - 114) / 26, 0, 1);

    this.updateHint();
  }

  private updateHint(): void {
    const s = this.state;
    if (s.safetyInterlockFlash > 0.35) return;

    if (s.headLifted) {
      s.hint = 'Head lifted — motor locked. Swap tools safely, then lower head (H).';
      return;
    }

    if (s.totalIngredients === 0) {
      const recipe = this.getActiveRecipe();
      s.hint =
        s.mode === 'challenge'
          ? `Select ${TOOL_META[recipe.recommendedTool].name} and add ingredients for ${recipe.name}.`
          : 'Free Studio: add any ingredients to the 6.7L bowl and experiment!';
      return;
    }

    if (s.mixProgress >= 115) {
      s.hint = 'Over-mixed! Texture is breaking down — press OFF and serve or reset bowl.';
      return;
    }

    if (s.mixProgress >= 80 && s.mixProgress <= 112) {
      s.hint = '✨ Perfect Sweet Spot (80–110%)! Stop the mixer and click Serve & Grade.';
      return;
    }

    if (!s.splashguardOn && s.mixture.unmixedDry > 0.2 && s.effectiveSpeed >= 4) {
      s.hint = 'Flour cloud alert! Snap on the Splashguard (G) or slow down.';
      return;
    }

    if (s.highLoadWarning) {
      s.hint = 'Heavy 1200W load! Drop down to speeds 1–3 for smoother kneading.';
      return;
    }

    if (s.mode === 'challenge') {
      const recipe = this.getActiveRecipe();
      const missing = recipe.ingredients.find(
        (req) => s.ingredientsAdded[req.id] < req.qty,
      );
      if (missing) {
        const remaining = missing.qty - s.ingredientsAdded[missing.id];
        s.hint = `Add ${remaining}× ${INGREDIENTS[missing.id].name} from the pantry.`;
        return;
      }
      if (s.tool !== recipe.recommendedTool) {
        s.hint = `Tip: swap to the ${TOOL_META[recipe.recommendedTool].name} for best texture!`;
        return;
      }
      const [lo, hi] = recipe.recommendedSpeed;
      if (s.speed === 0 && !s.pulsing) {
        s.hint = `Ready! Turn dial to speed ${lo}–${hi} (or hold Space to Pulse).`;
        return;
      }
      s.hint = `Mixing toward 80–110% sweet spot (${Math.round(s.mixProgress)}%).`;
    } else {
      s.hint = `Mixing at speed ${s.pulsing ? 'P' : s.speed} · ${Math.round(s.motorWatts)}W.`;
    }
  }

  evaluateRecipe(): GradeResult {
    const s = this.state;
    const recipe = this.getActiveRecipe();
    const notes: string[] = [];

    // Stop motor cleanly on serve
    s.speed = 0;
    s.pulsing = false;

    // 1. Tool Match (0..25)
    let toolScore = 25;
    if (s.tool !== recipe.recommendedTool) {
      toolScore = 9;
      notes.push(
        `Used ${TOOL_META[s.tool].name} instead of the recommended ${TOOL_META[recipe.recommendedTool].name}.`,
      );
    } else {
      notes.push(`Great choice using the ${TOOL_META[s.tool].name}!`);
    }

    // 2. Ingredients Accuracy (0..35)
    let totalReq = 0;
    let matchedReq = 0;
    let extras = 0;
    const reqMap = new Map<IngredientId, number>();
    for (const r of recipe.ingredients) {
      reqMap.set(r.id, r.qty);
      totalReq += r.qty;
      const have = s.ingredientsAdded[r.id];
      matchedReq += Math.min(have, r.qty);
      if (have > r.qty) extras += have - r.qty;
    }
    for (const def of INGREDIENT_LIST) {
      if (!reqMap.has(def.id) && s.ingredientsAdded[def.id] > 0) {
        extras += s.ingredientsAdded[def.id];
      }
    }
    const baseIngScore = totalReq > 0 ? (matchedReq / totalReq) * 35 : 0;
    const ingredientScore = Math.round(clamp(baseIngScore - extras * 4.5, 0, 35));
    if (matchedReq < totalReq) {
      notes.push('Some recipe ingredients were missing from the bowl.');
    }
    if (extras > 0) {
      notes.push(`Added ${extras} extra scoop(s) beyond the recipe.`);
    }

    // 3. Texture Sweet Spot (0..25)
    let textureScore = 0;
    if (s.mixProgress >= 80 && s.mixProgress <= 112) {
      textureScore = 25;
      notes.push(`Nailed the texture sweet spot (${Math.round(s.mixProgress)}%)!`);
    } else if (s.mixProgress < 80) {
      textureScore = Math.round((s.mixProgress / 80) * 20);
      notes.push(`Slightly under-mixed (${Math.round(s.mixProgress)}%). Aim for 80–110%.`);
    } else {
      const over = s.mixProgress - 112;
      textureScore = Math.round(clamp(22 - over * 0.7, 4, 22));
      notes.push(`Over-mixed (${Math.round(s.mixProgress)}%) — texture started to break.`);
    }
    // Slight bonus/penalty from speed discipline
    if (s.correctSpeedRatio < 0.45 && s.elapsedMixTime > 3) {
      textureScore = Math.max(0, textureScore - 3);
      notes.push(
        `Speed drifted outside ${recipe.recommendedSpeed[0]}–${recipe.recommendedSpeed[1]} often.`,
      );
    }

    // 4. Cleanliness (0..15)
    const cleanlinessScore = Math.round((s.cleanliness / 100) * 15);
    if (s.cleanliness < 80) {
      notes.push('Flour clouds or splatters lowered bench cleanliness — try the Splashguard!');
    } else {
      notes.push('Spotless countertop!');
    }

    const totalScore = clamp(
      toolScore + ingredientScore + textureScore + cleanlinessScore,
      0,
      100,
    );

    const rank: GradeResult['rank'] =
      totalScore >= 90
        ? 'S'
        : totalScore >= 75
          ? 'A'
          : totalScore >= 55
            ? 'B'
            : 'C';

    const summary =
      rank === 'S'
        ? 'Master Baker! Michelin-worthy Chef XL technique.'
        : rank === 'A'
          ? 'Delicious result! Almost flawless control.'
          : rank === 'B'
            ? 'Tasty batch! Watch your tool and sweet spot.'
            : 'Kitchen chaos! Retry with the Splashguard & right tool.';

    this.emit({ type: 'complete' });

    return {
      recipeId: recipe.id,
      recipeName: recipe.name,
      rank,
      totalScore,
      breakdown: {
        toolScore,
        ingredientScore,
        textureScore,
        cleanlinessScore,
      },
      summary,
      notes,
    };
  }
}
