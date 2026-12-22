import * as THREE from 'three';
import { MixerState } from '../types';

function createFabricBumpMap(strength = 26): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven cotton twill grain
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const diag = ((x + y) % 8 === 0 ? 1 : -1) * strength;
      const v = 128 + diag + (Math.random() - 0.5) * 14;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createHairTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2c201a';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const shade = 28 + Math.floor(Math.random() * 44);
    ctx.strokeStyle = `rgb(${shade + 14}, ${shade + 2}, ${shade - 8})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    const x = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (Math.random() - 0.5) * 18,
      size * 0.35,
      x + (Math.random() - 0.5) * 18,
      size * 0.7,
      x + (Math.random() - 0.5) * 10,
      size,
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a realistic painted face texture centered at u = 0.5 (phi = PI).
 * Applied to a SphereGeometry rotated by rotation.y = -Math.PI / 2 so u = 0.5 faces +Z.
 */
function createRealisticFaceTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Base warm natural skin tone
  const baseGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, w * 0.42);
  baseGrad.addColorStop(0, '#eac09d');
  baseGrad.addColorStop(0.55, '#dfa880');
  baseGrad.addColorStop(1, '#cf946d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient occlusion shading under jaw and temples
  const jawAO = ctx.createLinearGradient(0, h * 0.72, 0, h);
  jawAO.addColorStop(0, 'rgba(130, 74, 48, 0.0)');
  jawAO.addColorStop(1, 'rgba(110, 62, 42, 0.32)');
  ctx.fillStyle = jawAO;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  const cx = w * 0.5;
  const eyeY = h * 0.5; // equator = zero vertical compression!
  const eyeDX = 64;

  // Soft brow bone shadow & cheekbone warmth
  for (const side of [-1, 1]) {
    const cheek = ctx.createRadialGradient(
      cx + side * 66,
      eyeY + 52,
      6,
      cx + side * 66,
      eyeY + 52,
      54,
    );
    cheek.addColorStop(0, 'rgba(198, 108, 92, 0.22)');
    cheek.addColorStop(1, 'rgba(198, 108, 92, 0.0)');
    ctx.fillStyle = cheek;
    ctx.beginPath();
    ctx.arc(cx + side * 66, eyeY + 52, 54, 0, Math.PI * 2);
    ctx.fill();

    // Soft eye socket contour shadow
    const sock = ctx.createRadialGradient(
      cx + side * eyeDX,
      eyeY - 4,
      8,
      cx + side * eyeDX,
      eyeY - 4,
      36,
    );
    sock.addColorStop(0, 'rgba(128, 78, 54, 0.22)');
    sock.addColorStop(1, 'rgba(128, 78, 54, 0.0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.ellipse(cx + side * eyeDX, eyeY - 4, 38, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle nose bridge highlight & sides shadow
  const noseShadeL = ctx.createLinearGradient(cx - 24, eyeY, cx, eyeY);
  noseShadeL.addColorStop(0, 'rgba(122, 74, 52, 0)');
  noseShadeL.addColorStop(0.65, 'rgba(122, 74, 52, 0.16)');
  noseShadeL.addColorStop(1, 'rgba(255, 232, 210, 0.12)');
  ctx.fillStyle = noseShadeL;
  ctx.fillRect(cx - 24, eyeY, 24, 68);
  const noseShadeR = ctx.createLinearGradient(cx + 24, eyeY, cx, eyeY);
  noseShadeR.addColorStop(0, 'rgba(122, 74, 52, 0)');
  noseShadeR.addColorStop(0.65, 'rgba(122, 74, 52, 0.16)');
  noseShadeR.addColorStop(1, 'rgba(255, 232, 210, 0.12)');
  ctx.fillStyle = noseShadeR;
  ctx.fillRect(cx, eyeY, 24, 68);

  // Realistic eyebrows (hair-stroke feathered arch)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + side * eyeDX, eyeY - 26);
    ctx.scale(side, 1);
    ctx.strokeStyle = '#33221a';
    ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const bx = -26 + t * 50;
      const by = Math.sin(t * Math.PI) * -6 + (t > 0.7 ? (t - 0.7) * 16 : 0);
      ctx.lineWidth = 3.2 - t * 1.4;
      ctx.globalAlpha = 0.55 + Math.sin(t * Math.PI) * 0.35;
      ctx.beginPath();
      ctx.moveTo(bx, by + 2);
      ctx.lineTo(bx + 6, by - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Realistic almond eyes (sclera, dark warm iris, pupil, lash line, specular highlight)
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeDX;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 21, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY - 16, ex + 21, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY + 13, ex - 21, eyeY + 1);
    ctx.closePath();
    ctx.fillStyle = '#f4f0eb';
    ctx.fill();
    ctx.clip();

    // Subtle upper sclera shadow under eyelid
    const lidAO = ctx.createLinearGradient(0, eyeY - 14, 0, eyeY + 4);
    lidAO.addColorStop(0, 'rgba(65, 45, 38, 0.34)');
    lidAO.addColorStop(1, 'rgba(65, 45, 38, 0)');
    ctx.fillStyle = lidAO;
    ctx.fillRect(ex - 24, eyeY - 14, 48, 22);

    // Iris
    const irisGrad = ctx.createRadialGradient(ex, eyeY - 1, 2, ex, eyeY - 1, 11);
    irisGrad.addColorStop(0, '#18100c');
    irisGrad.addColorStop(0.45, '#4b2f1f');
    irisGrad.addColorStop(0.85, '#311e14');
    irisGrad.addColorStop(1, '#1d120c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, eyeY - 1, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0d0908';
    ctx.beginPath();
    ctx.arc(ex, eyeY - 1, 5, 0, Math.PI * 2);
    ctx.fill();

    // Soft catchlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(ex - 3.2, eyeY - 4.2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Upper lash line & soft crease
    ctx.strokeStyle = '#241813';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ex - 21, eyeY + 1);
    ctx.quadraticCurveTo(ex, eyeY - 16, ex + 21, eyeY + 1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(110, 66, 46, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 18, eyeY - 12);
    ctx.quadraticCurveTo(ex, eyeY - 22, ex + 18, eyeY - 12);
    ctx.stroke();
  }

  // Subtle nose base shadow & nostrils
  const noseBaseY = eyeY + 48;
  ctx.fillStyle = 'rgba(112, 62, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx - 10, noseBaseY + 2, 7, 3.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(cx + 10, noseBaseY + 2, 7, 3.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Gentle natural lips & warm subtle smile (balanced lower-face placement)
  const mouthY = h * 0.675;
  // Upper lip
  ctx.fillStyle = '#b96d60';
  ctx.beginPath();
  ctx.moveTo(cx - 42, mouthY);
  ctx.quadraticCurveTo(cx - 16, mouthY - 12, cx, mouthY - 7);
  ctx.quadraticCurveTo(cx + 16, mouthY - 12, cx + 42, mouthY);
  ctx.quadraticCurveTo(cx, mouthY + 5, cx - 42, mouthY);
  ctx.closePath();
  ctx.fill();

  // Lower lip
  ctx.fillStyle = '#cb8174';
  ctx.beginPath();
  ctx.moveTo(cx - 40, mouthY + 1);
  ctx.quadraticCurveTo(cx, mouthY + 18, cx + 40, mouthY + 1);
  ctx.quadraticCurveTo(cx, mouthY + 6, cx - 40, mouthY + 1);
  ctx.closePath();
  ctx.fill();

  // Subtle parted smile shadow line
  ctx.strokeStyle = 'rgba(98, 46, 38, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 42, mouthY);
  ctx.quadraticCurveTo(cx, mouthY + 6, cx + 42, mouthY);
  ctx.stroke();

  // Subtle warm chin & jawline contour shadow
  const stubble = ctx.createRadialGradient(cx, mouthY + 28, 12, cx, mouthY + 28, 72);
  stubble.addColorStop(0, 'rgba(68, 48, 38, 0.06)');
  stubble.addColorStop(1, 'rgba(68, 48, 38, 0)');
  ctx.fillStyle = stubble;
  ctx.beginPath();
  ctx.ellipse(cx, mouthY + 28, 78, 50, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSculptedHeadGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.24, 36, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Adult cranium-to-jaw oval proportions (taller, narrower temples, tapered chin)
    y *= 1.18;
    z *= 1.06;
    x *= 0.88;

    if (y < 0) {
      const t = Math.min(1, -y / 0.28);
      // Taper gently toward chin
      x *= 1 - t * 0.26;
      z *= 1 - t * 0.12;
      // Slightly push chin forward (note: texture faces +X before Y-rotation)
      if (x > 0) x += t * 0.014;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPleatedToqueGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.225, 0.13),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.305, 0.29),
    new THREE.Vector2(0.315, 0.42),
    new THREE.Vector2(0.255, 0.51),
    new THREE.Vector2(0.12, 0.545),
    new THREE.Vector2(0.0, 0.55),
  ];
  const geo = new THREE.LatheGeometry(pts, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0.15) {
      const r = Math.hypot(x, z);
      if (r > 0.04) {
        const ang = Math.atan2(z, x);
        const pleatT = Math.min(1, (y - 0.15) / 0.26) * Math.max(0, 1 - Math.max(0, y - 0.44) / 0.12);
        const flute = Math.sin(ang * 18) * 0.014 * pleatT;
        const scale = (r + flute) / r;
        pos.setX(i, x * scale);
        pos.setZ(i, z * scale);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedHand(skinMat: THREE.Material, side: number): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.045, 0.13),
    skinMat,
  );
  palm.castShadow = true;
  hand.add(palm);

  // Rounded knuckles / fingers
  for (let i = 0; i < 4; i++) {
    const fx = -0.042 + i * 0.028;
    const len = i === 1 || i === 2 ? 0.088 : i === 0 ? 0.072 : 0.068;
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0125, len, 4, 8),
      skinMat,
    );
    finger.rotation.x = Math.PI / 2 + 0.25;
    finger.position.set(fx, -0.014, 0.095);
    finger.castShadow = true;
    hand.add(finger);
  }

  // Opposable thumb
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.058, 4, 8),
    skinMat,
  );
  thumb.position.set(-side * 0.072, -0.01, 0.028);
  thumb.rotation.x = Math.PI / 2;
  thumb.rotation.z = side * 0.55;
  thumb.castShadow = true;
  hand.add(thumb);

  return hand;
}

export class BakerCharacter {
  root = new THREE.Group();

  private torsoPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private eyelids: THREE.Mesh[] = [];
  private pourTimer = 0;
  private idleTime = 0;
  private blinkTimer = 3.2;
  private blinking = 0;

  constructor() {
    // Positioned naturally beside/behind the mixer so full face & shoulders clear the Kenwood XL head
    this.root.position.set(1.22, -2.5, -2.18);
    this.root.rotation.y = -0.34;

    const fabricBump = createFabricBumpMap(24);
    const linenBump = createFabricBumpMap(32);
    const hairTex = createHairTexture();
    const faceTex = createRealisticFaceTexture();

    const skinMat = new THREE.MeshStandardMaterial({
      color: '#e1ab84',
      roughness: 0.64,
      metalness: 0.01,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.62,
      metalness: 0.01,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      map: hairTex,
      roughness: 0.72,
      metalness: 0.06,
    });
    const coatMat = new THREE.MeshStandardMaterial({
      color: '#f2f0eb',
      roughness: 0.84,
      bumpMap: fabricBump,
      bumpScale: 0.008,
    });
    const coatTrimMat = new THREE.MeshStandardMaterial({
      color: '#dfd9ce',
      roughness: 0.86,
      bumpMap: fabricBump,
      bumpScale: 0.008,
    });
    const apronMat = new THREE.MeshStandardMaterial({
      color: '#3f4f4c', // tailored dark sage/slate bistro linen
      roughness: 0.9,
      bumpMap: linenBump,
      bumpScale: 0.012,
    });
    const neckerchiefMat = new THREE.MeshStandardMaterial({
      color: '#7c2f2d', // classic burgundy chef neckerchief
      roughness: 0.78,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    const buttonMat = new THREE.MeshStandardMaterial({
      color: '#26292e',
      roughness: 0.42,
      metalness: 0.15,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: '#2a3038',
      roughness: 0.86,
      bumpMap: fabricBump,
      bumpScale: 0.008,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: '#24201d',
      roughness: 0.45,
      metalness: 0.1,
    });
    const toqueMat = new THREE.MeshStandardMaterial({
      color: '#faf8f3',
      roughness: 0.82,
      bumpMap: fabricBump,
      bumpScale: 0.009,
    });

    // --- 1. LEGS & KITCHEN CLOGS (floor y = 0 .. hip y = 2.38) ---
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.165, 0.86, 8, 16),
        pantsMat,
      );
      thigh.position.set(side * 0.21, 1.72, 0);
      thigh.castShadow = true;
      this.root.add(thigh);

      const calf = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.135, 0.82, 8, 16),
        pantsMat,
      );
      calf.position.set(side * 0.21, 0.76, 0.02);
      calf.castShadow = true;
      this.root.add(calf);

      const shoe = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.115, 0.24, 6, 12),
        shoeMat,
      );
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.05, 1.0, 0.72);
      shoe.position.set(side * 0.21, 0.09, 0.12);
      shoe.castShadow = true;
      this.root.add(shoe);
    }

    // --- 2. TORSO & TAILORED DOUBLE-BREASTED CHEF COAT ---
    this.torsoPivot.position.set(0, 2.28, 0);
    this.root.add(this.torsoPivot);

    // Sculpted waist-to-chest torso (natural broad shoulders, tapered waist)
    const coatPts = [
      new THREE.Vector2(0.42, -0.02),
      new THREE.Vector2(0.4, 0.34),
      new THREE.Vector2(0.44, 0.78),
      new THREE.Vector2(0.49, 1.18),
      new THREE.Vector2(0.46, 1.4),
      new THREE.Vector2(0.24, 1.54),
      new THREE.Vector2(0.16, 1.58),
    ];
    const coatGeo = new THREE.LatheGeometry(coatPts, 32);
    const coatMesh = new THREE.Mesh(coatGeo, coatMat);
    coatMesh.scale.set(1.14, 1.0, 0.68);
    coatMesh.castShadow = true;
    coatMesh.receiveShadow = true;
    this.torsoPivot.add(coatMesh);

    // Broad tailored shoulder pads / yoke
    const yoke = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.72, 8, 16),
      coatMat,
    );
    yoke.rotation.z = Math.PI / 2;
    yoke.position.set(0, 1.38, 0);
    yoke.scale.set(1.0, 1.0, 1.42);
    yoke.castShadow = true;
    this.torsoPivot.add(yoke);

    // Double-breasted front placket flap
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.24, 0.055),
      coatTrimMat,
    );
    placket.position.set(0.03, 0.86, 0.318);
    placket.rotation.x = -0.04;
    this.torsoPivot.add(placket);

    // Two neat vertical rows of dark chef coat buttons
    const btnGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.024, 12);
    btnGeo.rotateX(Math.PI / 2);
    for (let r = 0; r < 5; r++) {
      const by = 0.42 + r * 0.21;
      for (const bx of [-0.08, 0.14]) {
        const btn = new THREE.Mesh(btnGeo, buttonMat);
        btn.position.set(bx, by, 0.348 + (r > 2 ? 0.008 : 0));
        this.torsoPivot.add(btn);
      }
    }

    // Mandarin standing collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.195, 0.14, 24),
      coatMat,
    );
    collar.position.set(0, 1.56, 0.01);
    collar.castShadow = true;
    this.torsoPivot.add(collar);

    // Folded burgundy chef neckerchief tucked at throat
    const scarfRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.042, 10, 28),
      neckerchiefMat,
    );
    scarfRing.rotation.x = Math.PI / 2 + 0.1;
    scarfRing.position.set(0, 1.53, 0.02);
    this.torsoPivot.add(scarfRing);

    const scarfTail = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.19, 0.04),
      neckerchiefMat,
    );
    scarfTail.position.set(0.02, 1.44, 0.21);
    scarfTail.rotation.z = -0.14;
    this.torsoPivot.add(scarfTail);

    // Waist-tied bistro half-apron + sash
    const waistSash = new THREE.Mesh(
      new THREE.TorusGeometry(0.415, 0.042, 10, 32),
      apronMat,
    );
    waistSash.rotation.x = Math.PI / 2;
    waistSash.scale.set(1.13, 0.72, 1.0);
    waistSash.position.set(0, 0.14, 0.01);
    this.torsoPivot.add(waistSash);

    const apronSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.48, 1.08, 28, 1, false, -Math.PI * 0.56, Math.PI * 1.12),
      apronMat,
    );
    apronSkirt.scale.set(1.12, 1.0, 0.76);
    apronSkirt.position.set(0, -0.38, 0.02);
    apronSkirt.castShadow = true;
    this.torsoPivot.add(apronSkirt);

    // Folded dish towel tucked cleanly at right hip
    const hipTowel = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.42, 0.18),
      new THREE.MeshStandardMaterial({ color: '#e8e0d2', roughness: 0.9, bumpMap: linenBump, bumpScale: 0.012 }),
    );
    hipTowel.position.set(0.48, -0.08, 0.1);
    hipTowel.rotation.z = 0.08;
    this.torsoPivot.add(hipTowel);

    // --- 3. NECK, REALISTIC HEAD, EARS, NOSE, HAIR & PLEATED TOQUE ---
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.132, 0.24, 20),
      skinMat,
    );
    neck.position.set(0, 1.69, 0.01);
    this.torsoPivot.add(neck);

    this.headGroup.position.set(0, 1.98, 0.02);
    this.torsoPivot.add(this.headGroup);

    const headGeo = buildSculptedHeadGeometry();
    const headMesh = new THREE.Mesh(headGeo, faceMat);
    // Rotate -90° around Y so canvas u = 0.5 (face features) faces +Z
    headMesh.rotation.y = -Math.PI / 2;
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Subtle 3D sculpted nose bridge & tip (aligned with equator eyes at y=0)
    const noseBridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.017, 0.064, 6, 10),
      skinMat,
    );
    noseBridge.position.set(0, -0.028, 0.244);
    noseBridge.rotation.x = -0.22;
    this.headGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 12, 10),
      skinMat,
    );
    noseTip.scale.set(1.15, 0.82, 1.0);
    noseTip.position.set(0, -0.068, 0.26);
    this.headGroup.add(noseTip);

    // Realistic sculpted ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        skinMat,
      );
      ear.scale.set(0.45, 1.15, 0.8);
      ear.position.set(side * 0.215, 0.0, -0.018);
      this.headGroup.add(ear);
    }

    // Blinking upper eyelids aligned with equator eyes
    for (const side of [-1, 1]) {
      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 10, 8),
        skinMat,
      );
      lid.scale.set(1.15, 0.1, 0.35);
      lid.position.set(side * 0.072, 0.004, 0.241);
      this.headGroup.add(lid);
      this.eyelids.push(lid);
    }

    // Layered dark brown hair covering crown/back cleanly above forehead & eyebrows
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.248, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat,
    );
    hairBack.scale.set(0.92, 1.08, 1.06);
    hairBack.position.set(0, 0.078, -0.036);
    hairBack.rotation.x = -0.38;
    this.headGroup.add(hairBack);

    // Smooth back hairline taper behind ears
    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 14),
      hairMat,
    );
    backHair.scale.set(0.88, 0.95, 0.72);
    backHair.position.set(0, 0.01, -0.105);
    this.headGroup.add(backHair);

    // Classic Pleated Linen Chef Toque
    const toqueGeo = buildPleatedToqueGeometry();
    const toque = new THREE.Mesh(toqueGeo, toqueMat);
    toque.position.set(0, 0.175, -0.018);
    toque.rotation.x = -0.12;
    toque.castShadow = true;
    this.headGroup.add(toque);

    // Fitted crisp toque headband rim
    const hatBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.226, 0.218, 0.12, 32),
      coatMat,
    );
    hatBand.position.set(0, 0.235, -0.025);
    hatBand.rotation.x = -0.12;
    this.headGroup.add(hatBand);

    // --- 4. ARTICULATED ARMS, ROLLED CUFFS & SCULPTED HANDS ---
    const buildArm = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.54, 1.36, 0.01);

      // Shoulder deltoid
      const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 16, 14),
        coatMat,
      );
      shoulder.castShadow = true;
      pivot.add(shoulder);

      // Upper sleeve
      const upperSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.118, 0.48, 16),
        coatMat,
      );
      upperSleeve.position.set(side * 0.02, -0.24, 0.08);
      upperSleeve.rotation.x = -0.34;
      upperSleeve.castShadow = true;
      pivot.add(upperSleeve);

      // Rolled-up elbow cuff
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.032, 10, 22),
        coatTrimMat,
      );
      cuff.position.set(side * 0.02, -0.44, 0.16);
      cuff.rotation.x = Math.PI / 2 - 0.34;
      pivot.add(cuff);

      // Seamless elbow joint inside sleeve cuff (eliminates hollow mannequin gap)
      const elbow = new THREE.Mesh(
        new THREE.SphereGeometry(0.098, 14, 12),
        skinMat,
      );
      elbow.position.set(side * 0.01, -0.44, 0.175);
      elbow.castShadow = true;
      pivot.add(elbow);

      // Natural tapered forearm reaching seamlessly from elbow toward prep table
      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.068, 0.52, 16),
        skinMat,
      );
      forearm.position.set(-side * 0.04, -0.5, 0.39);
      forearm.rotation.x = -1.25;
      forearm.rotation.z = side * 0.18;
      forearm.castShadow = true;
      pivot.add(forearm);

      // Sculpted palm + fingers + thumb
      const hand = buildSculptedHand(skinMat, side);
      hand.position.set(-side * 0.088, -0.575, 0.665);
      hand.rotation.y = -side * 0.2;
      pivot.add(hand);

      return pivot;
    };

    this.leftArmPivot = buildArm(-1);
    this.rightArmPivot = buildArm(1);
    this.torsoPivot.add(this.leftArmPivot);
    this.torsoPivot.add(this.rightArmPivot);
  }

  triggerPourGesture(): void {
    this.pourTimer = 0.8;
  }

  update(state: MixerState, dt: number): void {
    this.idleTime += dt;
    this.pourTimer = Math.max(0, this.pourTimer - dt);

    // Periodic natural blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinking = 0.16;
      this.blinkTimer = 2.8 + Math.random() * 3.4;
    }
    if (this.blinking > 0) {
      this.blinking = Math.max(0, this.blinking - dt);
      const blinkAmt = Math.sin((this.blinking / 0.16) * Math.PI);
      for (const lid of this.eyelids) {
        lid.scale.y = 0.1 + blinkAmt * 0.85;
      }
    } else {
      for (const lid of this.eyelids) lid.scale.y = 0.1;
    }

    const mixing = state.effectiveSpeed > 0.2;
    const inSweetSpot = state.mixProgress >= 80 && state.mixProgress <= 112;
    const flourBurst = state.flourPuffIntensity > 0.15;

    // Gentle realistic breathing & attentive posture toward the mixer bowl
    const breath = Math.sin(this.idleTime * 1.9) * 0.014;
    const targetLean = flourBurst ? -0.14 : mixing ? 0.08 : 0.01;
    this.torsoPivot.rotation.x += (targetLean - this.torsoPivot.rotation.x) * Math.min(1, dt * 4.8);
    this.torsoPivot.position.y =
      2.28 + breath + (inSweetSpot ? Math.abs(Math.sin(this.idleTime * 5)) * 0.018 : 0);

    // Natural head gaze tracking toward the mixer bowl
    const targetHeadX = flourBurst
      ? -0.18
      : mixing
        ? 0.18 + Math.sin(this.idleTime * 3.2) * 0.025
        : 0.1;
    const targetHeadY = Math.sin(this.idleTime * 0.7) * 0.06 - 0.16;
    this.headGroup.rotation.x += (targetHeadX - this.headGroup.rotation.x) * Math.min(1, dt * 5);
    this.headGroup.rotation.y += (targetHeadY - this.headGroup.rotation.y) * Math.min(1, dt * 3.2);

    // Subtle arm motion during pour / mixing / flour recoil
    const rightTargetX =
      this.pourTimer > 0
        ? -0.46 + Math.sin(this.pourTimer * 9) * 0.08
        : flourBurst
          ? -0.55
          : mixing
            ? -0.12 + Math.sin(this.idleTime * 2.8) * 0.035
            : -0.04 + Math.sin(this.idleTime * 1.4) * 0.015;
    const leftTargetX = flourBurst
      ? -0.48
      : mixing
        ? -0.09 - Math.sin(this.idleTime * 2.8) * 0.03
        : -0.03 - Math.sin(this.idleTime * 1.4) * 0.015;

    this.rightArmPivot.rotation.x += (rightTargetX - this.rightArmPivot.rotation.x) * Math.min(1, dt * 6.5);
    this.leftArmPivot.rotation.x += (leftTargetX - this.leftArmPivot.rotation.x) * Math.min(1, dt * 6.5);
  }
}
