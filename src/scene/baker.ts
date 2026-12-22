import * as THREE from 'three';
import { MixerState } from '../types';

export class BakerCharacter {
  root = new THREE.Group();

  private torsoPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private pourTimer = 0;
  private idleTime = 0;

  constructor() {
    // Positioned behind the kitchen prep table (table spans x: -3.2..3.2, z: -1.55..1.55, top y=0, floor y=-2.5)
    this.root.position.set(0.65, -2.5, -2.28);
    this.root.rotation.y = -0.18;

    const skinMat = new THREE.MeshStandardMaterial({
      color: '#f1c6a2',
      roughness: 0.62,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: '#3c2a21',
      roughness: 0.78,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: '#f4eee2',
      roughness: 0.82,
    });
    const apronMat = new THREE.MeshStandardMaterial({
      color: '#6e8c77', // warm sage baker linen
      roughness: 0.86,
    });
    const apronDarkMat = new THREE.MeshStandardMaterial({
      color: '#536e5b',
      roughness: 0.88,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: '#2e3a48',
      roughness: 0.84,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: '#463226',
      roughness: 0.55,
    });
    const hatMat = new THREE.MeshStandardMaterial({
      color: '#fbfaf6',
      roughness: 0.76,
    });
    const blushMat = new THREE.MeshStandardMaterial({
      color: '#e59a8c',
      roughness: 0.75,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: '#22262c',
      roughness: 0.25,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
    });

    // --- 1. LEGS & SHOES (y = 0 .. 2.25) ---
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.18, 1.5, 8, 16),
        pantsMat,
      );
      leg.position.set(side * 0.26, 1.15, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      this.root.add(leg);

      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.54),
        shoeMat,
      );
      shoe.position.set(side * 0.26, 0.1, 0.12);
      shoe.castShadow = true;
      this.root.add(shoe);
    }

    // --- 2. TORSO PIVOT (y = 2.05) ---
    this.torsoPivot.position.set(0, 2.05, 0);
    this.root.add(this.torsoPivot);

    // Rounded shirt torso
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.46, 0.88, 10, 20),
      shirtMat,
    );
    torso.scale.set(1.08, 1.0, 0.78);
    torso.position.set(0, 0.85, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.torsoPivot.add(torso);

    // Baker's Apron bib & waist skirt
    const apronSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.54, 1.05, 22, 1, false, -Math.PI * 0.48, Math.PI * 0.96),
      apronMat,
    );
    apronSkirt.position.set(0, 0.18, 0.03);
    apronSkirt.scale.set(1.06, 1.0, 0.8);
    apronSkirt.castShadow = true;
    this.torsoPivot.add(apronSkirt);

    const apronBib = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.86, 0.12),
      apronMat,
    );
    apronBib.position.set(0, 1.05, 0.34);
    apronBib.castShadow = true;
    this.torsoPivot.add(apronBib);

    // Front apron pocket
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.28, 0.05),
      apronDarkMat,
    );
    pocket.position.set(0, 0.74, 0.41);
    this.torsoPivot.add(pocket);

    // Wooden spoon peeking out of pocket
    const spoonHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.02, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: '#c5925d', roughness: 0.6 }),
    );
    spoonHandle.position.set(0.1, 0.94, 0.42);
    spoonHandle.rotation.z = -0.22;
    this.torsoPivot.add(spoonHandle);

    // Apron waist tie band
    const waistTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.045, 8, 28),
      apronDarkMat,
    );
    waistTie.rotation.x = Math.PI / 2;
    waistTie.scale.set(1.08, 0.78, 1);
    waistTie.position.set(0, 0.68, 0.01);
    this.torsoPivot.add(waistTie);

    // Apron neck strap
    const neckStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 8, 20, Math.PI * 1.1),
      apronDarkMat,
    );
    neckStrap.position.set(0, 1.48, 0.12);
    neckStrap.rotation.x = -0.55;
    this.torsoPivot.add(neckStrap);

    // --- 3. NECK, HEAD, FACE & CHEF TOQUE ---
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.28, 16),
      skinMat,
    );
    neck.position.set(0, 1.62, 0);
    this.torsoPivot.add(neck);

    this.headGroup.position.set(0, 2.02, 0.02);
    this.torsoPivot.add(this.headGroup);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 28, 24),
      skinMat,
    );
    head.scale.set(0.95, 1.04, 0.95);
    head.castShadow = true;
    this.headGroup.add(head);

    // Soft hair cap + side puffs
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hair.position.set(0, 0.06, -0.04);
    hair.rotation.x = -0.25;
    this.headGroup.add(hair);

    // Ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 10),
        skinMat,
      );
      ear.position.set(side * 0.36, -0.02, 0);
      this.headGroup.add(ear);
    }

    // Eyes + catchlights
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), eyeMat);
      eye.position.set(side * 0.135, 0.04, 0.34);
      this.headGroup.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), whiteMat);
      glint.position.set(side * 0.12 + 0.015, 0.06, 0.378);
      this.headGroup.add(glint);

      // Rosy cheek
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), blushMat);
      cheek.scale.set(1.2, 0.68, 0.4);
      cheek.position.set(side * 0.21, -0.07, 0.31);
      this.headGroup.add(cheek);
    }

    // Friendly warm nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
    nose.position.set(0, -0.02, 0.375);
    this.headGroup.add(nose);

    // Gentle smile arc
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.016, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#9c4b41', roughness: 0.55 }),
    );
    smile.position.set(0, -0.13, 0.335);
    smile.rotation.x = Math.PI;
    smile.rotation.z = 0;
    this.headGroup.add(smile);

    // Classic Chef Toque (Baker's Hat)
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.33, -0.02);
    hatGroup.rotation.x = -0.14;
    const hatBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.33, 0.24, 24),
      hatMat,
    );
    hatBand.position.y = 0.08;
    hatBand.castShadow = true;
    hatGroup.add(hatBand);

    // Puffy pleated crown lobes
    const puffCenters: Array<[number, number, number, number]> = [
      [0, 0.36, 0, 0.28],
      [-0.2, 0.3, 0.05, 0.22],
      [0.2, 0.3, 0.05, 0.22],
      [0, 0.31, -0.18, 0.22],
      [0, 0.31, 0.16, 0.21],
    ];
    for (const [px, py, pz, r] of puffCenters) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), hatMat);
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      hatGroup.add(puff);
    }
    this.headGroup.add(hatGroup);

    // --- 4. ARTICULATED ARMS & HANDS ---
    const buildArm = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.56, 1.38, 0.04);

      // Rolled-up shirt sleeve
      const sleeve = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.145, 0.32, 8, 14),
        shirtMat,
      );
      sleeve.position.set(0, -0.22, 0.08);
      sleeve.rotation.x = -0.35;
      sleeve.castShadow = true;
      pivot.add(sleeve);

      // Forearm extending toward the prep table
      const forearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.42, 8, 14),
        skinMat,
      );
      forearm.position.set(-side * 0.05, -0.45, 0.42);
      forearm.rotation.x = -1.15;
      forearm.castShadow = true;
      pivot.add(forearm);

      // Rounded hand
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), skinMat);
      hand.position.set(-side * 0.09, -0.53, 0.72);
      hand.scale.set(0.95, 0.78, 1.15);
      hand.castShadow = true;
      pivot.add(hand);

      return pivot;
    };

    this.leftArmPivot = buildArm(-1);
    this.rightArmPivot = buildArm(1);
    this.torsoPivot.add(this.leftArmPivot);
    this.torsoPivot.add(this.rightArmPivot);
  }

  triggerPourGesture(): void {
    this.pourTimer = 0.75;
  }

  update(state: MixerState, dt: number): void {
    this.idleTime += dt;
    this.pourTimer = Math.max(0, this.pourTimer - dt);

    const mixing = state.effectiveSpeed > 0.2;
    const inSweetSpot = state.mixProgress >= 80 && state.mixProgress <= 112;
    const flourBurst = state.flourPuffIntensity > 0.15;

    // Gentle breathing + leaning toward bowl when mixing
    const breath = Math.sin(this.idleTime * 2.1) * 0.018;
    const targetLean = flourBurst ? -0.18 : mixing ? 0.11 : 0.02;
    this.torsoPivot.rotation.x += (targetLean - this.torsoPivot.rotation.x) * Math.min(1, dt * 5);
    this.torsoPivot.position.y = 2.05 + breath + (inSweetSpot ? Math.abs(Math.sin(this.idleTime * 6)) * 0.03 : 0);

    // Subtle expressive head movement looking down toward the mixer bowl
    const targetHeadX = flourBurst ? -0.22 : mixing ? 0.24 + Math.sin(this.idleTime * 4.5) * 0.03 : 0.14;
    const targetHeadY = Math.sin(this.idleTime * 0.9) * 0.08 - 0.18;
    this.headGroup.rotation.x += (targetHeadX - this.headGroup.rotation.x) * Math.min(1, dt * 5.5);
    this.headGroup.rotation.y += (targetHeadY - this.headGroup.rotation.y) * Math.min(1, dt * 3.5);

    // Arms animate gently during pour / mixing / flour cloud
    const rightTargetX =
      this.pourTimer > 0
        ? -0.58 + Math.sin(this.pourTimer * 10) * 0.1
        : flourBurst
          ? -0.75
          : mixing
            ? -0.16 + Math.sin(this.idleTime * 3.4) * 0.05
            : -0.05 + Math.sin(this.idleTime * 1.6) * 0.02;
    const leftTargetX = flourBurst
      ? -0.68
      : mixing
        ? -0.12 - Math.sin(this.idleTime * 3.4) * 0.04
        : -0.04 - Math.sin(this.idleTime * 1.6) * 0.02;

    this.rightArmPivot.rotation.x += (rightTargetX - this.rightArmPivot.rotation.x) * Math.min(1, dt * 7);
    this.leftArmPivot.rotation.x += (leftTargetX - this.leftArmPivot.rotation.x) * Math.min(1, dt * 7);
  }
}
