import { MIXER_LIST, MIXER_SPECS } from '../game/mixers';
import { INGREDIENT_LIST, INGREDIENTS, RECIPES } from '../game/recipes';
import {
  CameraPreset,
  GameMode,
  GradeResult,
  IngredientId,
  MixerModelId,
  MixerState,
  ToolType,
} from '../types';

export interface HudCallbacks {
  onSelectMixer: (model: MixerModelId) => void;
  onModeChange: (mode: GameMode) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onToggleMute: () => void;
  onResetBowl: () => void;
  onSelectRecipe: (recipeId: string) => void;
  onAddIngredient: (id: IngredientId) => void;
  onToggleHead: () => void;
  onSelectTool: (tool: ToolType) => void;
  onToggleSplashguard: () => void;
  onSetSpeed: (speed: number) => void;
  onPulseChange: (active: boolean) => void;
  onServe: () => void;
  onCloseModal: () => void;
  onNextRecipe: () => void;
}

export class MixerHud {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private brandMarkEl: HTMLElement;
  private brandSubEl: HTMLElement;
  private mixerBtns = {} as Record<MixerModelId, HTMLButtonElement>;
  private modeBtns: Record<GameMode, HTMLButtonElement>;
  private camBtns: Record<CameraPreset, HTMLButtonElement>;
  private muteBtn: HTMLButtonElement;
  private recipeSelect: HTMLSelectElement;
  private recipeMetaEl: HTMLElement;
  private checklistEl: HTMLElement;
  private recipeSectionEl: HTMLElement;
  private ingBadges = {} as Record<IngredientId, HTMLElement>;
  private hintEl: HTMLElement;

  private headBtn: HTMLButtonElement;
  private guardBtn: HTMLButtonElement;
  private toolBtns: Record<ToolType, HTMLButtonElement>;
  private spdBtns: HTMLButtonElement[] = [];
  private pulseBtn: HTMLButtonElement;
  private serveBtn: HTMLButtonElement;

  private wattsLabel: HTMLElement;
  private wattsFill: HTMLElement;
  private progLabel: HTMLElement;
  private progFill: HTMLElement;
  private cleanLabel: HTMLElement;
  private cleanFill: HTMLElement;

  private modalBackdrop: HTMLElement | null = null;

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;

    this.root.innerHTML = `
      <header class="panel top-bar">
        <div class="brand">
          <span class="brand-mark" id="brand-mark">KENWOOD</span>
          <span class="brand-sub" id="brand-sub">CHEF XL · KVL4100S · 1200W</span>
        </div>
        <div class="top-groups">
          <div class="seg-group" id="mixer-group" title="Switch Mixer (X)">
            ${MIXER_LIST.map((id) => {
              const s = MIXER_SPECS[id];
              return `<button class="btn mixer-btn${id === 'kenwood' ? ' active' : ''}" data-mixer="${id}"><span class="mixer-swatch" style="background:${s.swatchColor}"></span><span>${s.shortName}</span></button>`;
            }).join('')}
          </div>
          <div class="seg-group" id="mode-group">
            <button class="btn active" data-mode="challenge">Recipe Challenge</button>
            <button class="btn" data-mode="sandbox">Free Studio</button>
          </div>
          <div class="seg-group" id="cam-group">
            <button class="btn active" data-cam="hero">Hero</button>
            <button class="btn" data-cam="bowl">Bowl</button>
            <button class="btn" data-cam="dial">Dial</button>
            <button class="btn" data-cam="side">Side</button>
            <button class="btn" data-cam="kitchen">Kitchen</button>
          </div>
          <button class="btn btn-outline" id="mute-btn" title="Mute (M)">🔊</button>
          <button class="btn btn-outline" id="reset-btn">Reset Bowl</button>
        </div>
      </header>

      <div class="middle-row">
        <aside class="panel left-drawer">
          <div id="recipe-section">
            <div class="section-label">Active Recipe</div>
            <select class="recipe-select" id="recipe-select"></select>
            <div class="recipe-meta" id="recipe-meta"></div>
            <div class="checklist" id="checklist"></div>
          </div>
          <div>
            <div class="section-label">Ingredient Pantry (Click to Pour)</div>
            <div class="pantry-grid" id="pantry-grid"></div>
          </div>
        </aside>
        <div class="panel hint-toast" id="hint-toast"></div>
      </div>

      <footer class="panel bottom-deck">
        <div class="deck-row">
          <div class="mech-controls">
            <button class="toggle-btn" id="head-btn" title="Shortcut: H">⬇ Head Locked</button>
            <button class="toggle-btn" id="guard-btn" title="Shortcut: G">🛡 Splashguard Off</button>
            <div class="seg-group" id="tool-group">
              <button class="tool-btn active" data-tool="k-beater">K-Beater</button>
              <button class="tool-btn" data-tool="dough-hook">Dough Hook</button>
              <button class="tool-btn" data-tool="whisk">Whisk</button>
            </div>
          </div>
          <div class="speed-strip" id="speed-strip">
            <button class="spd-btn active" data-spd="0">O</button>
            <button class="spd-btn" data-spd="1">1</button>
            <button class="spd-btn" data-spd="2">2</button>
            <button class="spd-btn" data-spd="3">3</button>
            <button class="spd-btn" data-spd="4">4</button>
            <button class="spd-btn" data-spd="5">5</button>
            <button class="spd-btn" data-spd="6">6</button>
            <button class="spd-btn" data-spd="7">7</button>
            <button class="spd-btn" data-spd="8">8</button>
            <button class="spd-btn hidden" data-spd="9">9</button>
            <button class="spd-btn hidden" data-spd="10">10</button>
            <button class="pulse-btn" id="pulse-btn" title="Hold Spacebar">PULSE</button>
          </div>
          <button class="btn-primary" id="serve-btn">Serve &amp; Grade</button>
        </div>

        <div class="gauges-row">
          <div class="gauge-block">
            <div class="gauge-head">
              <span>MOTOR LOAD</span>
              <span id="watts-label">0W / 1200W</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill watts" id="watts-fill" style="width: 0%"></div>
            </div>
          </div>
          <div class="gauge-block wide">
            <div class="gauge-head">
              <span>TEXTURE MIX (SWEET SPOT 80–110%)</span>
              <span id="prog-label">0%</span>
            </div>
            <div class="bar-track">
              <div class="bar-sweet-spot"></div>
              <div class="bar-fill" id="prog-fill" style="width: 0%"></div>
            </div>
          </div>
          <div class="gauge-block">
            <div class="gauge-head">
              <span>BENCH CLEANLINESS</span>
              <span id="clean-label">100%</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill clean" id="clean-fill" style="width: 100%"></div>
            </div>
          </div>
        </div>
      </footer>
    `;

    // Bind top bar controls
    this.brandMarkEl = this.q('#brand-mark');
    this.brandSubEl = this.q('#brand-sub');

    for (const id of MIXER_LIST) {
      const btn = this.q<HTMLButtonElement>(`[data-mixer="${id}"]`);
      btn.addEventListener('click', () => this.cb.onSelectMixer(id));
      this.mixerBtns[id] = btn;
    }

    this.modeBtns = {
      challenge: this.q('[data-mode="challenge"]'),
      sandbox: this.q('[data-mode="sandbox"]'),
    };
    (Object.keys(this.modeBtns) as GameMode[]).forEach((m) => {
      this.modeBtns[m].addEventListener('click', () => this.cb.onModeChange(m));
    });

    this.camBtns = {
      hero: this.q('[data-cam="hero"]'),
      bowl: this.q('[data-cam="bowl"]'),
      dial: this.q('[data-cam="dial"]'),
      side: this.q('[data-cam="side"]'),
      kitchen: this.q('[data-cam="kitchen"]'),
    };
    (Object.keys(this.camBtns) as CameraPreset[]).forEach((c) => {
      this.camBtns[c].addEventListener('click', () => this.cb.onCameraPreset(c));
    });

    this.muteBtn = this.q('#mute-btn');
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.q('#reset-btn').addEventListener('click', () => this.cb.onResetBowl());

    // Bind recipe selector
    this.recipeSectionEl = this.q('#recipe-section');
    this.recipeSelect = this.q('#recipe-select');
    for (const r of RECIPES) {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name;
      this.recipeSelect.appendChild(opt);
    }
    this.recipeSelect.addEventListener('change', () => {
      this.cb.onSelectRecipe(this.recipeSelect.value);
    });
    this.recipeMetaEl = this.q('#recipe-meta');
    this.checklistEl = this.q('#checklist');

    // Populate pantry grid
    const pantry = this.q('#pantry-grid');
    for (const def of INGREDIENT_LIST) {
      const btn = document.createElement('button');
      btn.className = 'ing-btn';
      btn.innerHTML = `<span>${def.emoji}</span><span>${def.name.replace('Bread / Cake ', '').replace('Unsalted ', '').replace('Instant ', '').replace('Whole ', '')}</span>`;
      const badge = document.createElement('span');
      badge.className = 'ing-badge';
      badge.style.display = 'none';
      btn.appendChild(badge);
      btn.addEventListener('click', () => this.cb.onAddIngredient(def.id));
      pantry.appendChild(btn);
      this.ingBadges[def.id] = badge;
    }

    this.hintEl = this.q('#hint-toast');

    // Mechanical controls
    this.headBtn = this.q('#head-btn');
    this.headBtn.addEventListener('click', () => this.cb.onToggleHead());
    this.guardBtn = this.q('#guard-btn');
    this.guardBtn.addEventListener('click', () => this.cb.onToggleSplashguard());

    this.toolBtns = {
      'k-beater': this.q('[data-tool="k-beater"]'),
      'dough-hook': this.q('[data-tool="dough-hook"]'),
      whisk: this.q('[data-tool="whisk"]'),
    };
    (Object.keys(this.toolBtns) as ToolType[]).forEach((t) => {
      this.toolBtns[t].addEventListener('click', () => this.cb.onSelectTool(t));
    });

    // Speed buttons 0..8
    const speedStrip = this.q('#speed-strip');
    speedStrip.querySelectorAll<HTMLButtonElement>('[data-spd]').forEach((btn) => {
      const spd = Number(btn.dataset.spd);
      btn.addEventListener('click', () => this.cb.onSetSpeed(spd));
      this.spdBtns.push(btn);
    });

    // Hold-to-pulse
    this.pulseBtn = this.q('#pulse-btn');
    const pulseStart = (e: Event) => {
      e.preventDefault();
      this.cb.onPulseChange(true);
    };
    const pulseEnd = () => {
      this.cb.onPulseChange(false);
    };
    this.pulseBtn.addEventListener('pointerdown', pulseStart);
    window.addEventListener('pointerup', pulseEnd);
    this.pulseBtn.addEventListener('pointerleave', pulseEnd);

    this.serveBtn = this.q('#serve-btn');
    this.serveBtn.addEventListener('click', () => this.cb.onServe());

    this.wattsLabel = this.q('#watts-label');
    this.wattsFill = this.q('#watts-fill');
    this.progLabel = this.q('#prog-label');
    this.progFill = this.q('#prog-fill');
    this.cleanLabel = this.q('#clean-label');
    this.cleanFill = this.q('#clean-fill');
  }

  private q<T extends HTMLElement>(selector: string): T {
    const el = this.root.querySelector(selector);
    if (!el) throw new Error(`Missing HUD element: ${selector}`);
    return el as T;
  }

  setCameraPresetActive(preset: CameraPreset): void {
    (Object.keys(this.camBtns) as CameraPreset[]).forEach((c) => {
      this.camBtns[c].classList.toggle('active', c === preset);
    });
  }

  setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  update(state: MixerState): void {
    const spec = MIXER_SPECS[state.mixerModel];

    // Brand & Mixer switcher
    this.brandMarkEl.textContent = spec.brand;
    this.brandSubEl.textContent = spec.modelLabel;
    this.brandSubEl.style.color = spec.accentColor;
    for (const id of MIXER_LIST) {
      this.mixerBtns[id].classList.toggle('active', id === state.mixerModel);
    }

    // Mode buttons
    (Object.keys(this.modeBtns) as GameMode[]).forEach((m) => {
      this.modeBtns[m].classList.toggle('active', m === state.mode);
    });
    this.recipeSectionEl.style.display = state.mode === 'challenge' ? 'block' : 'none';
    this.serveBtn.style.display = state.mode === 'challenge' ? 'inline-flex' : 'none';
    this.serveBtn.disabled = state.totalIngredients === 0;

    // Recipe checklist
    const recipe = RECIPES.find((r) => r.id === state.activeRecipeId) ?? RECIPES[0];
    if (this.recipeSelect.value !== recipe.id) {
      this.recipeSelect.value = recipe.id;
    }
    this.recipeMetaEl.textContent = `Tool: ${spec.toolNames[recipe.recommendedTool]} · Speed ${recipe.recommendedSpeed[0]}–${recipe.recommendedSpeed[1]} · ${recipe.targetTexture}`;

    const reqMap = new Map<IngredientId, number>();
    let checklistHtml = '';
    for (const req of recipe.ingredients) {
      reqMap.set(req.id, req.qty);
      const have = state.ingredientsAdded[req.id];
      const cls = have === req.qty ? 'done' : have > req.qty ? 'over' : '';
      const def = INGREDIENTS[req.id];
      checklistHtml += `<div class="check-row ${cls}"><span>${def.emoji} ${def.name}</span><span>${have}/${req.qty}</span></div>`;
    }
    this.checklistEl.innerHTML = checklistHtml;

    // Pantry badges
    for (const def of INGREDIENT_LIST) {
      const count = state.ingredientsAdded[def.id];
      const needed = reqMap.get(def.id) ?? 0;
      const badge = this.ingBadges[def.id];
      if (count > 0) {
        badge.style.display = 'inline-block';
        badge.textContent = `${count}`;
        badge.classList.remove('needed');
      } else if (state.mode === 'challenge' && needed > 0) {
        badge.style.display = 'inline-block';
        badge.textContent = `×${needed}`;
        badge.classList.add('needed');
      } else {
        badge.style.display = 'none';
      }
    }

    // Hint toast
    this.hintEl.textContent = state.hint;
    const isWarn =
      state.safetyInterlockFlash > 0.1 ||
      state.highLoadWarning ||
      state.wrongToolWarning ||
      state.mixProgress >= 115 ||
      (!state.splashguardOn && state.mixture.unmixedDry > 0.2 && state.effectiveSpeed >= 4);
    this.hintEl.classList.toggle('warn', isWarn);

    // Mechanical buttons
    this.headBtn.textContent = state.headLifted ? '⬆ Head Lifted (H)' : '⬇ Head Locked (H)';
    this.headBtn.classList.toggle('lifted', state.headLifted);

    this.guardBtn.textContent = state.splashguardOn
      ? `🛡 ${spec.guardName} On (G)`
      : `🛡 ${spec.guardName} Off (G)`;
    this.guardBtn.classList.toggle('on', state.splashguardOn);

    (Object.keys(this.toolBtns) as ToolType[]).forEach((t) => {
      this.toolBtns[t].textContent = spec.toolNames[t];
      this.toolBtns[t].classList.toggle('active', t === state.tool);
    });

    // Speed buttons (0..8 for Kenwood, 0..10 for KitchenAid)
    this.spdBtns.forEach((btn, idx) => {
      btn.classList.toggle('hidden', idx > spec.maxSpeed);
      btn.classList.toggle('active', !state.pulsing && state.speed === idx);
    });
    this.pulseBtn.textContent = spec.pulseLabel;
    this.pulseBtn.classList.toggle('active', state.pulsing);

    // Gauges
    const watts = Math.round(state.motorWatts);
    this.wattsLabel.textContent = `${watts}W / ${spec.maxWatts}W`;
    this.wattsFill.style.width = `${Math.min(100, (watts / spec.maxWatts) * 100)}%`;

    const prog = Math.round(state.mixProgress);
    const progPct = Math.min(100, (state.mixProgress / 140) * 100);
    this.progLabel.textContent =
      prog >= 115 ? `${prog}% (Over!)` : prog >= 80 ? `${prog}% (Perfect!)` : `${prog}%`;
    this.progFill.style.width = `${progPct}%`;
    this.progFill.classList.toggle('sweet', prog >= 80 && prog <= 112);
    this.progFill.classList.toggle('over', prog >= 115);

    const clean = Math.round(state.cleanliness);
    this.cleanLabel.textContent = `${clean}%`;
    this.cleanFill.style.width = `${clean}%`;
  }

  showGradeModal(result: GradeResult): void {
    this.closeModal();
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML = `
      <div class="modal-card">
        <div class="rank-row">
          <div class="rank-badge ${result.rank}">${result.rank}</div>
          <div>
            <div style="font-size:17px;font-weight:800;">${result.recipeName}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">
              Score: <strong>${result.totalScore}/100</strong> · ${result.summary}
            </div>
          </div>
        </div>
        <div class="score-grid">
          <div class="score-cell"><span>Tool Match</span><span>${result.breakdown.toolScore}/25</span></div>
          <div class="score-cell"><span>Ingredients</span><span>${result.breakdown.ingredientScore}/35</span></div>
          <div class="score-cell"><span>Texture</span><span>${result.breakdown.textureScore}/25</span></div>
          <div class="score-cell"><span>Cleanliness</span><span>${result.breakdown.cleanlinessScore}/15</span></div>
        </div>
        <ul class="notes-list">
          ${result.notes.map((n) => `<li>${n}</li>`).join('')}
        </ul>
        <div class="modal-actions">
          <button class="btn btn-outline" id="retry-modal-btn">Retry Recipe</button>
          <button class="btn-primary" id="next-modal-btn">Next Recipe →</button>
        </div>
      </div>
    `;
    back.querySelector('#retry-modal-btn')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onResetBowl();
    });
    back.querySelector('#next-modal-btn')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onNextRecipe();
    });
    back.addEventListener('click', (e) => {
      if (e.target === back) {
        this.closeModal();
        this.cb.onCloseModal();
      }
    });
    document.body.appendChild(back);
    this.modalBackdrop = back;
  }

  closeModal(): void {
    if (this.modalBackdrop) {
      this.modalBackdrop.remove();
      this.modalBackdrop = null;
    }
  }
}
