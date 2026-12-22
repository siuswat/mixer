export type ToolType = 'k-beater' | 'dough-hook' | 'whisk';

export type MixerModelId = 'kenwood' | 'kitchenaid';

export type IngredientId =
  | 'flour'
  | 'sugar'
  | 'butter'
  | 'eggs'
  | 'milk'
  | 'cream'
  | 'egg-whites'
  | 'cocoa'
  | 'yeast'
  | 'vanilla';

export type GameMode = 'challenge' | 'sandbox';

export type CameraPreset = 'hero' | 'bowl' | 'dial' | 'side' | 'kitchen';

export type PourSoundType = 'powder' | 'liquid' | 'solid';

export interface IngredientDef {
  id: IngredientId;
  name: string;
  emoji: string;
  color: string;
  volume: number; // relative bowl volume added per scoop
  viscosity: number; // 0 (watery) .. 1.2 (very dense)
  isDry: boolean; // flour/cocoa/sugar/yeast cause dust clouds
  isAeratable: boolean; // egg-whites/cream/eggs trap air
  sound: PourSoundType;
}

export interface RecipeIngredientReq {
  id: IngredientId;
  qty: number;
}

export interface Recipe {
  id: string;
  name: string;
  subtitle: string;
  recommendedTool: ToolType;
  recommendedSpeed: [number, number]; // [min, max]
  ingredients: RecipeIngredientReq[];
  splashguardTip: boolean;
  steps: string[];
  targetTexture: string;
  accentColor: string;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface BowlMixtureState {
  volume: number; // 0..1.15
  viscosity: number; // 0..1.2
  aeration: number; // 0..1
  homogeneity: number; // 0..1
  unmixedDry: number; // 0..1
  unmixedWet: number; // 0..1
  color: RGB;
  overmixed: number; // 0..1
  isDough: boolean;
  isWhipped: boolean;
}

export interface MixerEvent {
  type:
    | 'pour'
    | 'dial'
    | 'head'
    | 'tool'
    | 'splashguard'
    | 'mixer'
    | 'complete'
    | 'reset';
  ingredient?: IngredientId;
  sound?: PourSoundType;
  speed?: number;
  headLifted?: boolean;
}

export interface MixerState {
  mixerModel: MixerModelId;
  mode: GameMode;
  activeRecipeId: string;
  headLifted: boolean;
  tool: ToolType;
  splashguardOn: boolean;
  speed: number; // 0..8
  pulsing: boolean;
  effectiveSpeed: number; // smoothed 0..9 (pulse ~ 8.6)
  effectiveRpm: number; // 0..~165 orbital RPM equivalent
  motorWatts: number; // 0..1200W
  cleanliness: number; // 0..100
  ingredientsAdded: Record<IngredientId, number>;
  totalIngredients: number;
  mixProgress: number; // 0..140 (80..110 = Perfect sweet spot, >115 = over-mixed)
  flourPuffIntensity: number; // 0..1
  splatterIntensity: number; // 0..1
  mixture: BowlMixtureState;
  hint: string;
  elapsedMixTime: number;
  safetyInterlockFlash: number; // 0..1
  wrongToolWarning: boolean;
  highLoadWarning: boolean;
  sweetSpotSeconds: number;
  correctSpeedRatio: number; // rolling 0..1
  orbitAngle: number;
  spindleAngle: number;
}

export interface GradeBreakdown {
  toolScore: number; // 0..25
  ingredientScore: number; // 0..35
  textureScore: number; // 0..25
  cleanlinessScore: number; // 0..15
}

export interface GradeResult {
  recipeId: string;
  recipeName: string;
  rank: 'S' | 'A' | 'B' | 'C';
  totalScore: number; // 0..100
  breakdown: GradeBreakdown;
  summary: string;
  notes: string[];
}
