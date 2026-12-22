import * as THREE from 'three';
import { MixerState, ToolType } from '../types';

function createTrimBandTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);

  // Subtle brushed band sheen
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, 'rgba(255,255,255,0.2)');
  grad.addColorStop(0.5, 'rgba(220,226,234,0.08)');
  grad.addColorStop(1, 'rgba(30,36,46,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 96);

  // Embossed red-tinted KitchenAid script-inspired wordmark
  ctx.fillStyle = '#1b2636';
  ctx.font = 'italic 700 38px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KitchenAid', 200, 48);

  // Red vertical dot divider
  ctx.fillStyle = '#c43b31';
  ctx.beginPath();
  ctx.arc(328, 48, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#263447';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('ARTISAN', 398, 49);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpeedTrackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);

  // Chrome slotted speed scale bar
  ctx.fillStyle = '#e5ebf2';
  ctx.strokeStyle = '#6c7785';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(12, 16, 488, 64, 32);
  ctx.fill();
  ctx.stroke();

  // Central track slot
  ctx.fillStyle = '#1d242d';
  ctx.beginPath();
  ctx.roundRect(42, 42, 428, 12, 6);
  ctx.fill();

  const marks: Array<[number, string]> = [
    [0, 'O'],
    [1, '1'],
    [2, '2'],
    [4, '4'],
    [6, '6'],
    [8, '8'],
    [10, '10'],
  ];
  ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [val, label] of marks) {
    const x = 52 + (val / 10) * 408;
    ctx.fillStyle = val === 10 ? '#b83228' : '#242b35';
    ctx.fillText(label, x, 28);
    ctx.fillRect(x - 1, 56, 2, 11);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRoundedBase(
  w: number,
  h: number,
  d: number,
  r: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  });
  geo.center();
  return geo;
}

export class KitchenAidMixerModel {
  root = new THREE.Group();
  bowlCenterWorld = new THREE.Vector3(-0.78, 0.25, 0);

  private headPivot = new THREE.Group();
  private speedLeverGroup = new THREE.Group();
  private lockLeverGroup = new THREE.Group();
  private splashguardGroup = new THREE.Group();
  private planetaryCarrier = new THREE.Group();
  private spindleGroup = new THREE.Group();
  private toolMeshes: Record<ToolType, THREE.Group>;
  private loadLedMat: THREE.MeshStandardMaterial;

  private currentHeadAngle = 0;
  private currentLeverX = 0;
  private currentSplashY = 0.55;
  private vibTime = 0;

  constructor() {
    // Iconic glossy enameled Artisan Blue finish
    const artisanBlue = new THREE.MeshPhysicalMaterial({
      color: '#1f64b0',
      metalness: 0.22,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const chrome = new THREE.MeshStandardMaterial({
      color: '#f2f5f9',
      metalness: 0.96,
      roughness: 0.11,
    });

    const bowlOuterMat = new THREE.MeshStandardMaterial({
      color: '#cfd5dc',
      metalness: 0.92,
      roughness: 0.16,
      side: THREE.FrontSide,
    });

    const bowlInnerMat = new THREE.MeshStandardMaterial({
      color: '#c8d0d9',
      metalness: 0.95,
      roughness: 0.16,
      side: THREE.BackSide,
    });

    const whiteCoated = new THREE.MeshPhysicalMaterial({
      color: '#f5f5f2',
      metalness: 0.04,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15,
    });

    const darkRubber = new THREE.MeshStandardMaterial({
      color: '#1f2329',
      roughness: 0.72,
      metalness: 0.08,
    });

    this.loadLedMat = new THREE.MeshStandardMaterial({
      color: '#88d4ff',
      emissive: '#38bdf8',
      emissiveIntensity: 0.2,
      roughness: 0.2,
    });

    // --- 1. CURVED PEDESTAL BASE ---
    const footGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16);
    const footCoords: Array<[number, number]> = [
      [-1.12, 0.44],
      [-1.12, -0.44],
      [1.06, 0.42],
      [1.06, -0.42],
    ];
    for (const [fx, fz] of footCoords) {
      const foot = new THREE.Mesh(footGeo, darkRubber);
      foot.position.set(fx, 0.03, fz);
      foot.castShadow = true;
      this.root.add(foot);
    }

    // Rounded teardrop base slab (top at y = 0.225, cleanly below bowl bottom y = 0.25)
    const baseSlab = new THREE.Mesh(
      buildRoundedBase(2.6, 1.18, 0.06, 0.52),
      artisanBlue,
    );
    baseSlab.rotation.x = Math.PI / 2;
    baseSlab.position.set(-0.02, 0.135, 0);
    baseSlab.castShadow = true;
    baseSlab.receiveShadow = true;
    this.root.add(baseSlab);

    // Chrome bowl clamping plate (Artisan bayonet seat)
    const seatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.69, 0.065, 40),
      chrome,
    );
    seatRing.position.set(-0.78, 0.23, 0);
    seatRing.receiveShadow = true;
    this.root.add(seatRing);

    const seatInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.52, 0.072, 32),
      darkRubber,
    );
    seatInner.position.set(-0.78, 0.235, 0);
    this.root.add(seatInner);

    // --- 2. CURVED PEDESTAL NECK COLUMN ---
    const neckPts = [
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.42, 0.35),
      new THREE.Vector2(0.36, 0.72),
      new THREE.Vector2(0.38, 1.05),
      new THREE.Vector2(0.42, 1.28),
    ];
    const neckGeo = new THREE.LatheGeometry(neckPts, 32);
    const neck = new THREE.Mesh(neckGeo, artisanBlue);
    neck.scale.set(1.06, 1.0, 0.88);
    neck.position.set(0.84, 0.22, 0);
    neck.castShadow = true;
    neck.receiveShadow = true;
    this.root.add(neck);

    // Chrome hinge collar seated flush between neck and tilt head
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.11, 32),
      chrome,
    );
    collar.scale.set(1.06, 1, 0.88);
    collar.position.set(0.84, 1.54, 0);
    this.root.add(collar);

    // --- 3. HEAD-LOCK LEVER (REAR NECK SEAM, CLEAR OF BOWL RIM) ---
    this.lockLeverGroup.position.set(0.62, 1.44, 0.36);
    const lockStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.1, 12),
      chrome,
    );
    lockStem.rotation.x = Math.PI / 2;
    this.lockLeverGroup.add(lockStem);
    const lockKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.028, 16),
      chrome,
    );
    lockKnob.rotation.x = Math.PI / 2;
    lockKnob.position.z = 0.055;
    this.lockLeverGroup.add(lockKnob);
    this.root.add(this.lockLeverGroup);

    // --- 4. BULLET-SHAPED TILT-HEAD ---
    this.headPivot.position.set(0.76, 1.54, 0);
    this.root.add(this.headPivot);

    // Main horizontal bullet cylinder
    const headCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.42, 1.88, 36),
      artisanBlue,
    );
    headCyl.rotation.z = Math.PI / 2;
    headCyl.scale.set(1.0, 1.0, 0.96);
    headCyl.position.set(-0.78, 0.36, 0);
    headCyl.castShadow = true;
    headCyl.receiveShadow = true;
    this.headPivot.add(headCyl);

    // Rounded rear dome cap
    const rearDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 32, 24),
      artisanBlue,
    );
    rearDome.scale.set(0.85, 1.0, 0.96);
    rearDome.position.set(0.16, 0.36, 0);
    rearDome.castShadow = true;
    this.headPivot.add(rearDome);

    // Tapered front nose dome
    const frontDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 32, 24),
      artisanBlue,
    );
    frontDome.scale.set(0.95, 1.0, 0.96);
    frontDome.position.set(-1.72, 0.36, 0);
    frontDome.castShadow = true;
    this.headPivot.add(frontDome);

    // Lower housing apron connecting head down over planetary shaft
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.31, 0.24, 32),
      artisanBlue,
    );
    apron.position.set(-1.54, 0.04, 0);
    apron.castShadow = true;
    this.headPivot.add(apron);

    // Rounded Chrome Trim Band wrapping tightly around the bullet head contour
    const trimBand = new THREE.Mesh(
      buildRoundedBase(1.94, 0.18, 0.78, 0.08),
      chrome,
    );
    trimBand.position.set(-0.78, 0.28, 0);
    this.headPivot.add(trimBand);

    // Curved-edge brand decals seated cleanly on the rounded trim band
    const bandTex = createTrimBandTexture();
    const bandMat = new THREE.MeshBasicMaterial({
      map: bandTex,
      transparent: true,
    });
    const bandFront = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.17), bandMat);
    bandFront.position.set(-0.78, 0.28, 0.453);
    this.headPivot.add(bandFront);

    const bandBack = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.17), bandMat);
    bandBack.position.set(-0.78, 0.28, -0.453);
    bandBack.rotation.y = Math.PI;
    this.headPivot.add(bandBack);

    // --- 5. FRONT ATTACHMENT POWER HUB & THUMBSCREW ---
    const hubBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.22, 0.14, 28),
      chrome,
    );
    hubBezel.rotation.z = Math.PI / 2;
    hubBezel.position.set(-2.12, 0.34, 0);
    hubBezel.castShadow = true;
    this.headPivot.add(hubBezel);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.155, 24),
      new THREE.MeshStandardMaterial({ color: '#d8dee6', metalness: 0.9, roughness: 0.22 }),
    );
    hubCap.rotation.z = Math.PI / 2;
    hubCap.position.set(-2.135, 0.34, 0);
    this.headPivot.add(hubCap);

    // Knurled chrome thumbscrew securing hub cover
    const screwStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12),
      chrome,
    );
    screwStem.rotation.x = Math.PI / 2;
    screwStem.position.set(-2.06, 0.41, 0.19);
    this.headPivot.add(screwStem);

    const screwHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.036, 18),
      chrome,
    );
    screwHead.rotation.x = Math.PI / 2;
    screwHead.position.set(-2.06, 0.41, 0.25);
    this.headPivot.add(screwHead);

    // Small glowing status indicator dot near neck seam
    const ledDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 12, 12),
      this.loadLedMat,
    );
    ledDot.position.set(-0.08, 0.42, 0.41);
    this.headPivot.add(ledDot);

    // --- 6. 10-SPEED SLIDE CONTROL LEVER (+Z SIDE) ---
    const trackTex = createSpeedTrackTexture();
    const trackPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.145),
      new THREE.MeshBasicMaterial({ map: trackTex, transparent: true }),
    );
    trackPlate.position.set(-0.78, 0.48, 0.435);
    this.headPivot.add(trackPlate);

    this.speedLeverGroup.position.set(-1.08, 0.48, 0.435);
    const leverArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.04, 0.095),
      chrome,
    );
    leverArm.position.z = 0.045;
    this.speedLeverGroup.add(leverArm);
    const leverTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.036, 18),
      darkRubber,
    );
    leverTip.rotation.x = Math.PI / 2;
    leverTip.position.z = 0.098;
    this.speedLeverGroup.add(leverTip);
    this.headPivot.add(this.speedLeverGroup);

    // --- 7. PLANETARY MIXING HUB & SWAPPABLE KITCHENAID TOOLS ---
    const dripRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.055, 32),
      chrome,
    );
    dripRing.position.set(-1.54, -0.09, 0);
    this.headPivot.add(dripRing);

    this.planetaryCarrier.position.set(-1.54, -0.11, 0);
    this.headPivot.add(this.planetaryCarrier);

    const carrierDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.045, 24),
      chrome,
    );
    this.planetaryCarrier.add(carrierDisc);

    this.spindleGroup.position.set(0.145, -0.02, 0);
    this.planetaryCarrier.add(this.spindleGroup);

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 0.13, 18),
      chrome,
    );
    socket.position.y = -0.055;
    this.spindleGroup.add(socket);

    this.toolMeshes = {
      'k-beater': this.createFlatBeater(whiteCoated, chrome),
      'dough-hook': this.createCHook(whiteCoated, chrome),
      whisk: this.createSixWireWhip(chrome),
    };

    for (const key of Object.keys(this.toolMeshes) as ToolType[]) {
      const grp = this.toolMeshes[key];
      grp.position.y = -0.09;
      grp.visible = key === 'k-beater';
      this.spindleGroup.add(grp);
    }

    // --- 8. 5-QUART POLISHED STAINLESS STEEL BOWL WITH C-HANDLE ---
    const bowlPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.56, 0.07),
      new THREE.Vector2(0.67, 0.24),
      new THREE.Vector2(0.74, 0.56),
      new THREE.Vector2(0.78, 0.92),
      new THREE.Vector2(0.84, 0.985),
    ];
    const bowlGeo = new THREE.LatheGeometry(bowlPoints, 48);
    const bowlGroup = new THREE.Group();
    bowlGroup.position.set(-0.78, 0.25, 0);

    const bowlOuter = new THREE.Mesh(bowlGeo, bowlOuterMat);
    bowlOuter.castShadow = true;
    bowlOuter.receiveShadow = true;
    bowlGroup.add(bowlOuter);

    const bowlInner = new THREE.Mesh(bowlGeo, bowlInnerMat);
    bowlInner.scale.set(0.985, 0.992, 0.985);
    bowlInner.position.y = 0.01;
    bowlGroup.add(bowlInner);

    const bowlRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.825, 0.032, 14, 48),
      chrome,
    );
    bowlRim.rotation.x = Math.PI / 2;
    bowlRim.position.y = 0.985;
    bowlGroup.add(bowlRim);

    // Welded ergonomic C-handle on -X side
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 0.84, 0),
      new THREE.Vector3(-1.08, 0.84, 0),
      new THREE.Vector3(-1.14, 0.58, 0),
      new THREE.Vector3(-1.04, 0.34, 0),
      new THREE.Vector3(-0.68, 0.34, 0),
    ]);
    const handleMesh = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 28, 0.044, 12, false),
      chrome,
    );
    handleMesh.rotation.y = -0.35;
    handleMesh.castShadow = true;
    bowlGroup.add(handleMesh);

    this.root.add(bowlGroup);

    // --- 9. CLEAR POURING SHIELD ---
    this.splashguardGroup.position.set(-0.78, 1.24, 0);
    const guardMat = new THREE.MeshPhysicalMaterial({
      color: '#f2f7fb',
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.04,
      transmission: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const guardRing = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.87, 48),
      guardMat,
    );
    guardRing.rotation.x = -Math.PI / 2;
    this.splashguardGroup.add(guardRing);

    const guardLip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.87, 0.87, 0.14, 48, 1, true),
      guardMat,
    );
    guardLip.position.y = -0.04;
    this.splashguardGroup.add(guardLip);

    // Curved angled pouring chute
    const chute = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.2, 0.34),
      guardMat,
    );
    chute.position.set(-0.64, 0.09, 0.44);
    chute.rotation.z = 0.45;
    chute.rotation.y = -0.58;
    this.splashguardGroup.add(chute);

    const guardBorder = new THREE.Mesh(
      new THREE.TorusGeometry(0.87, 0.014, 10, 48),
      new THREE.MeshStandardMaterial({
        color: '#dbe4ec',
        roughness: 0.25,
        transparent: true,
        opacity: 0.72,
      }),
    );
    guardBorder.rotation.x = Math.PI / 2;
    guardBorder.position.y = 0.01;
    this.splashguardGroup.add(guardBorder);

    this.splashguardGroup.visible = false;
    this.root.add(this.splashguardGroup);
  }

  private createFlatBeater(
    whiteMat: THREE.Material,
    chromeMat: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 0.18, 16),
      whiteMat,
    );
    shaft.position.y = -0.08;
    g.add(shaft);

    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16),
      chromeMat,
    );
    pin.position.y = -0.02;
    g.add(pin);

    // Classic KitchenAid rounded flat diamond paddle with vertical spine
    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0);
    pShape.quadraticCurveTo(0.32, -0.1, 0.32, -0.34);
    pShape.quadraticCurveTo(0.32, -0.66, 0.18, -0.82);
    pShape.quadraticCurveTo(0, -0.92, -0.18, -0.82);
    pShape.quadraticCurveTo(-0.32, -0.66, -0.32, -0.34);
    pShape.quadraticCurveTo(-0.32, -0.1, 0, 0);

    const leftHole = new THREE.Path();
    leftHole.moveTo(-0.045, -0.14);
    leftHole.quadraticCurveTo(-0.22, -0.22, -0.22, -0.44);
    leftHole.quadraticCurveTo(-0.2, -0.68, -0.045, -0.76);
    leftHole.closePath();
    pShape.holes.push(leftHole);

    const rightHole = new THREE.Path();
    rightHole.moveTo(0.045, -0.14);
    rightHole.quadraticCurveTo(0.22, -0.22, 0.22, -0.44);
    rightHole.quadraticCurveTo(0.2, -0.68, 0.045, -0.76);
    rightHole.closePath();
    pShape.holes.push(rightHole);

    const geo = new THREE.ExtrudeGeometry(pShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.translate(0, -0.12, -0.021);
    const paddle = new THREE.Mesh(geo, whiteMat);
    paddle.castShadow = true;
    g.add(paddle);
    return g;
  }

  private createCHook(
    whiteMat: THREE.Material,
    chromeMat: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.045, 22),
      whiteMat,
    );
    collar.position.y = -0.11;
    g.add(collar);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 0.16, 16),
      chromeMat,
    );
    shaft.position.y = -0.05;
    g.add(shaft);

    // Classic KitchenAid white C-shaped dough hook
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.13, 0),
      new THREE.Vector3(-0.08, -0.34, 0.02),
      new THREE.Vector3(-0.24, -0.58, 0.08),
      new THREE.Vector3(-0.14, -0.84, 0.05),
      new THREE.Vector3(0.08, -0.96, -0.02),
      new THREE.Vector3(0.22, -0.86, -0.08),
    ]);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.044, 12, false),
      whiteMat,
    );
    mesh.castShadow = true;
    g.add(mesh);
    return g;
  }

  private createSixWireWhip(chromeMat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.09, 0.18, 20),
      chromeMat,
    );
    hub.position.y = -0.11;
    g.add(hub);

    const wireCount = 6;
    for (let i = 0; i < wireCount; i++) {
      const rotY = (i / wireCount) * Math.PI;
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 18; j++) {
        const t = j / 18;
        const theta = t * Math.PI;
        const r = Math.sin(theta) * 0.275 * (0.66 + 0.34 * Math.sin(theta * 0.72));
        const y = -0.18 - t * 0.8;
        pts.push(new THREE.Vector3(Math.cos(rotY) * r, y, Math.sin(rotY) * r));
      }
      const w1 = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.0095, 6, false),
        chromeMat,
      );
      w1.castShadow = true;
      g.add(w1);

      const oppPts = pts.map((p) => new THREE.Vector3(-p.x, p.y, -p.z));
      const w2 = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oppPts), 22, 0.0095, 6, false),
        chromeMat,
      );
      g.add(w2);
    }
    return g;
  }

  update(state: MixerState, dt: number): void {
    // 1. Tilt-head lift animation (0° down, ~38° tilted back)
    const targetHead = state.headLifted ? -0.66 : 0;
    this.currentHeadAngle +=
      (targetHead - this.currentHeadAngle) * Math.min(1, dt * 6.5);
    this.headPivot.rotation.z = this.currentHeadAngle;

    // Head-lock lever slide
    this.lockLeverGroup.position.x = 0.62 + (state.headLifted ? 0.06 : 0);

    // 2. 10-speed slide lever position (-1.08 = O, -0.48 = 10)
    const spdNorm = Math.min(1, (state.pulsing ? 10 : state.speed) / 10);
    const targetX = -1.08 + spdNorm * 0.6;
    this.currentLeverX += (targetX - this.currentLeverX) * Math.min(1, dt * 11);
    this.speedLeverGroup.position.x = this.currentLeverX;

    // 3. Status LED feedback
    if (state.safetyInterlockFlash > 0.15) {
      this.loadLedMat.color.set('#ff6b6b');
      this.loadLedMat.emissive.set('#ef4444');
      this.loadLedMat.emissiveIntensity = 1.6 * state.safetyInterlockFlash;
    } else if (state.highLoadWarning) {
      this.loadLedMat.color.set('#fbbf24');
      this.loadLedMat.emissive.set('#f59e0b');
      this.loadLedMat.emissiveIntensity = 1.1;
    } else if (state.effectiveSpeed > 0.1) {
      this.loadLedMat.color.set('#bae6fd');
      this.loadLedMat.emissive.set('#38bdf8');
      this.loadLedMat.emissiveIntensity = 0.7 + spdNorm * 0.8;
    } else {
      this.loadLedMat.color.set('#cbd5e1');
      this.loadLedMat.emissive.set('#64748b');
      this.loadLedMat.emissiveIntensity = 0.15;
    }

    // 4. Active tool visibility
    for (const key of Object.keys(this.toolMeshes) as ToolType[]) {
      this.toolMeshes[key].visible = key === state.tool;
    }

    // 5. Planetary mixing hub motion
    this.planetaryCarrier.rotation.y = state.orbitAngle;
    this.spindleGroup.rotation.y = state.spindleAngle;

    // 6. Pouring shield attach/detach animation
    if (state.splashguardOn) {
      this.splashguardGroup.visible = true;
      this.currentSplashY += (1.24 - this.currentSplashY) * Math.min(1, dt * 9);
    } else {
      this.currentSplashY += (1.75 - this.currentSplashY) * Math.min(1, dt * 8);
      if (this.currentSplashY > 1.7) {
        this.splashguardGroup.visible = false;
      }
    }
    this.splashguardGroup.position.y = this.currentSplashY;

    // 7. Subtle chassis micro-vibration under heavy 325W direct-drive load
    if (state.effectiveSpeed > 0.2) {
      this.vibTime += dt * (28 + spdNorm * 64);
      const amp = (state.motorWatts / 325) * 0.008;
      this.root.position.x = Math.sin(this.vibTime * 1.7) * amp;
      this.root.position.z = Math.cos(this.vibTime * 2.3) * amp;
    } else {
      this.root.position.x = 0;
      this.root.position.z = 0;
    }
  }
}
