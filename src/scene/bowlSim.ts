import * as THREE from 'three';
import { INGREDIENTS } from '../game/recipes';
import { IngredientId, MixerState } from '../types';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'drop' | 'puff' | 'splat';
  r: number;
  g: number;
  b: number;
}

const MAX_PARTICLES = 180;

function bowlRadiusAtHeight(localY: number): number {
  // Matches the LatheGeometry profile of the 6.7L stainless bowl
  const t = Math.max(0, Math.min(1, localY / 0.985));
  return 0.45 + Math.pow(t, 0.56) * 0.34;
}

export class BowlSimulator {
  group = new THREE.Group();

  private mixtureMesh: THREE.Mesh;
  private mixtureGeo: THREE.BufferGeometry;
  private mixtureMat: THREE.MeshStandardMaterial;
  private baseCoords: Array<{ rNorm: number; theta: number }> = [];

  private particleGeo: THREE.BufferGeometry;
  private particlePoints: THREE.Points;
  private particles: Particle[] = [];
  private posAttr: Float32Array;
  private colAttr: Float32Array;
  private swirlPhase = 0;
  private emitAccum = 0;

  constructor(bowlCenterWorld: THREE.Vector3) {
    this.group.position.copy(bowlCenterWorld);

    // High-resolution polar disc for smooth swirling vortex & elastic dough peaks
    const radialSegs = 18;
    const angularSegs = 36;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    // Center vertex (0)
    positions.push(0, 0, 0);
    uvs.push(0.5, 0.5);
    this.baseCoords.push({ rNorm: 0, theta: 0 });

    for (let r = 1; r <= radialSegs; r++) {
      const rNorm = r / radialSegs;
      for (let a = 0; a < angularSegs; a++) {
        const theta = (a / angularSegs) * Math.PI * 2;
        positions.push(Math.cos(theta) * rNorm * 0.5, 0, Math.sin(theta) * rNorm * 0.5);
        uvs.push(0.5 + Math.cos(theta) * rNorm * 0.5, 0.5 + Math.sin(theta) * rNorm * 0.5);
        this.baseCoords.push({ rNorm, theta });
      }
    }

    // Center fan
    for (let a = 0; a < angularSegs; a++) {
      const next = (a + 1) % angularSegs;
      indices.push(0, 1 + next, 1 + a);
    }

    // Concentric rings
    for (let r = 1; r < radialSegs; r++) {
      const ringA = 1 + (r - 1) * angularSegs;
      const ringB = 1 + r * angularSegs;
      for (let a = 0; a < angularSegs; a++) {
        const next = (a + 1) % angularSegs;
        indices.push(ringA + a, ringA + next, ringB + next);
        indices.push(ringA + a, ringB + next, ringB + a);
      }
    }

    this.mixtureGeo = new THREE.BufferGeometry();
    this.mixtureGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.mixtureGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    this.mixtureGeo.setIndex(indices);
    this.mixtureGeo.computeVertexNormals();

    this.mixtureMat = new THREE.MeshStandardMaterial({
      color: '#f4eee0',
      roughness: 0.75,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    this.mixtureMesh = new THREE.Mesh(this.mixtureGeo, this.mixtureMat);
    this.mixtureMesh.castShadow = true;
    this.mixtureMesh.receiveShadow = true;
    this.mixtureMesh.visible = false;
    this.group.add(this.mixtureMesh);

    // Particle pool (falling ingredients + flour clouds + wet splatters)
    this.posAttr = new Float32Array(MAX_PARTICLES * 3);
    this.colAttr = new Float32Array(MAX_PARTICLES * 3);
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.posAttr, 3));
    this.particleGeo.setAttribute('color', new THREE.BufferAttribute(this.colAttr, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, pMat);
    this.group.add(this.particlePoints);
  }

  spawnIngredientPour(id: IngredientId): void {
    const def = INGREDIENTS[id];
    const col = new THREE.Color(def.color);
    const count = def.isDry ? 26 : 16;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      // Pour from the front-left feed chute angle
      const spread = def.isDry ? 0.16 : 0.08;
      this.particles.push({
        x: -0.35 + (Math.random() - 0.5) * spread,
        y: 1.32 + Math.random() * 0.25,
        z: 0.28 + (Math.random() - 0.5) * spread,
        vx: (0.28 + Math.random() * 0.16) * (def.isDry ? 0.8 : 1.0),
        vy: -0.4 - Math.random() * 0.45,
        vz: -0.22 + (Math.random() - 0.5) * 0.15,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.28,
        size: 0.08,
        kind: 'drop',
        r: col.r,
        g: col.g,
        b: col.b,
      });
    }
  }

  clearParticles(): void {
    this.particles = [];
    this.mixtureMesh.visible = false;
  }

  update(state: MixerState, dt: number): void {
    const m = state.mixture;

    if (state.totalIngredients === 0 || m.volume <= 0.01) {
      this.mixtureMesh.visible = false;
    } else {
      this.mixtureMesh.visible = true;

      // Volume + whipped aeration raises the height inside the 6.7L bowl
      const aeratedBoost = m.aeration * (m.isWhipped ? 0.3 : 0.12);
      const baseHeight = Math.min(0.84, 0.11 + m.volume * 0.46 + aeratedBoost);
      const rimRad = bowlRadiusAtHeight(baseHeight) * 0.96;

      // Swirl phase speed matches planetary RPM
      this.swirlPhase += (state.effectiveRpm / 60) * Math.PI * 2 * dt * 0.55;

      const pos = this.mixtureGeo.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const spinAmp = Math.min(1, state.effectiveSpeed / 6);
      const isDough = m.isDough || state.tool === 'dough-hook';
      const overmixGrain = m.overmixed;

      for (let i = 0; i < this.baseCoords.length; i++) {
        const { rNorm, theta } = this.baseCoords[i];
        const rad = rNorm * rimRad;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;

        // Swirl vortex depression in center + outer wall wave at higher speeds
        const spiral = Math.sin(theta * 3 - this.swirlPhase * 2.2 + rNorm * 5.0);
        const ripple = Math.sin(theta * 5 + this.swirlPhase * 3.1 - rNorm * 7.0);

        let y = baseHeight;

        if (isDough && state.mixProgress > 25) {
          // Elastic bunched dough ball that lurches around the bowl center
          const lumpAngle = this.swirlPhase * 0.85;
          const cx = Math.cos(lumpAngle) * 0.16;
          const cz = Math.sin(lumpAngle) * 0.16;
          const dist = Math.hypot(x - cx, z - cz);
          const mound = Math.max(0, 1 - dist / (rimRad * 0.88));
          y =
            baseHeight * 0.62 +
            mound * 0.28 +
            spiral * 0.025 * spinAmp +
            Math.sin(rNorm * Math.PI) * 0.05;
        } else if (m.isWhipped) {
          // Fluffy rising peaks for meringue / whipped cream
          const peakHeight = 0.04 + m.aeration * 0.12;
          const swirlRidge =
            Math.abs(Math.sin(theta * 2.5 - this.swirlPhase * 1.4 + rNorm * 4.2)) *
            peakHeight *
            (1 - rNorm * 0.25);
          const vortex = (rNorm * rNorm - 0.55) * 0.09 * spinAmp;
          y = baseHeight + swirlRidge + vortex;
        } else {
          // Creamy batter vortex ridges
          const vortex = (rNorm * rNorm - 0.45) * 0.12 * spinAmp;
          const ridge = spiral * 0.032 * spinAmp + ripple * 0.015 * spinAmp;
          // Unmixed mound in middle before incorporated
          const mound = (1 - rNorm) * m.unmixedDry * 0.085;
          y = baseHeight + vortex + ridge + mound;
        }

        // Grainy curdling bumpiness when overmixed
        if (overmixGrain > 0.05) {
          y +=
            Math.sin(theta * 11 + rNorm * 19) *
            0.028 *
            overmixGrain;
        }

        arr[i * 3] = x;
        arr[i * 3 + 1] = Math.max(0.03, Math.min(0.92, y));
        arr[i * 3 + 2] = z;
      }

      pos.needsUpdate = true;
      this.mixtureGeo.computeVertexNormals();

      // Blend color smoothly (brighter / whiter as whipped air incorporates!)
      const aerLift = m.aeration * 0.28;
      const rr = Math.min(255, m.color.r + (255 - m.color.r) * aerLift) / 255;
      const gg = Math.min(255, m.color.g + (252 - m.color.g) * aerLift) / 255;
      const bb = Math.min(255, m.color.b + (246 - m.color.b) * aerLift) / 255;
      this.mixtureMat.color.setRGB(rr, gg, bb);

      // Roughness shifts from matte dry flour -> glossy batter/peaks -> grainy overmixed
      const targetRough =
        m.overmixed > 0.25
          ? 0.72 + m.overmixed * 0.2
          : m.unmixedDry > 0.25
            ? 0.88
            : m.isWhipped
              ? 0.34
              : m.isDough
                ? 0.56
                : 0.24;
      this.mixtureMat.roughness +=
        (targetRough - this.mixtureMat.roughness) * Math.min(1, dt * 4);
    }

    // Emit flour clouds when mixing unmixed dry ingredients without splashguard
    if (state.flourPuffIntensity > 0.08) {
      this.emitAccum += dt * (28 + state.flourPuffIntensity * 45);
      while (this.emitAccum >= 1) {
        this.emitAccum -= 1;
        if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
        const ang = Math.random() * Math.PI * 2;
        const speed = 0.55 + Math.random() * 0.9;
        const col = state.ingredientsAdded.cocoa > state.ingredientsAdded.flour
          ? new THREE.Color('#7a513a')
          : new THREE.Color('#f7f3ea');
        this.particles.push({
          x: Math.cos(ang) * 0.48,
          y: 0.96,
          z: Math.sin(ang) * 0.48,
          vx: Math.cos(ang) * speed,
          vy: 0.65 + Math.random() * 0.75,
          vz: Math.sin(ang) * speed,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.55,
          size: 0.11,
          kind: 'puff',
          r: col.r,
          g: col.g,
          b: col.b,
        });
      }
    }

    // Emit batter splatter droplets when whipping fast without splashguard
    if (state.splatterIntensity > 0.08) {
      this.emitAccum += dt * (18 + state.splatterIntensity * 28);
      while (this.emitAccum >= 1) {
        this.emitAccum -= 1;
        if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.9 + Math.random() * 1.1;
        this.particles.push({
          x: Math.cos(ang) * 0.55,
          y: 0.95,
          z: Math.sin(ang) * 0.55,
          vx: Math.cos(ang) * spd,
          vy: 0.8 + Math.random() * 0.65,
          vz: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.25,
          size: 0.06,
          kind: 'splat',
          r: m.color.r / 255,
          g: m.color.g / 255,
          b: m.color.b / 255,
        });
      }
    }

    // Integrate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'puff') {
        p.vx *= 0.95;
        p.vz *= 0.95;
        p.vy *= 0.96;
        p.vy -= 0.25 * dt;
      } else {
        p.vy -= 3.8 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.14 && p.kind === 'drop') {
        this.particles.splice(i, 1);
      }
    }

    // Upload buffers
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (i < this.particles.length) {
        const p = this.particles[i];
        this.posAttr[i * 3] = p.x;
        this.posAttr[i * 3 + 1] = p.y;
        this.posAttr[i * 3 + 2] = p.z;
        this.colAttr[i * 3] = p.r;
        this.colAttr[i * 3 + 1] = p.g;
        this.colAttr[i * 3 + 2] = p.b;
      } else {
        this.posAttr[i * 3] = 0;
        this.posAttr[i * 3 + 1] = -999;
        this.posAttr[i * 3 + 2] = 0;
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;
    this.particleGeo.attributes.color.needsUpdate = true;
  }
}
