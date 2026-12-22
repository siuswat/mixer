import * as THREE from 'three';
import { MixerState, ToolType } from '../types';

function createBrushedMetalMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 110 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const bumpMap = new THREE.CanvasTexture(c);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#5c5c5c';
  rctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 68 + Math.floor(Math.random() * 34);
    rctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rctx.fillRect(0, y, 256, 1);
  }
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return { bumpMap, roughnessMap };
}

function createSideBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);

  // Subtle horizontal accent rule
  ctx.fillStyle = 'rgba(30, 34, 40, 0.72)';
  ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.textAlign = 'center';
  ctx.fillText('KENWOOD', 256, 72);

  ctx.fillStyle = 'rgba(40, 44, 52, 0.65)';
  ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('CHEF XL', 256, 114);

  ctx.fillStyle = '#c43b31';
  ctx.fillRect(216, 128, 80, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDialScaleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.translate(128, 128);
  const labels = ['O', '1', '2', '3', '4', '5', '6', '7', '8', 'P'];
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  labels.forEach((lbl, i) => {
    const angle = (-Math.PI * 0.75) + (i / (labels.length - 1)) * (Math.PI * 1.5);
    const rx = Math.sin(angle) * 108;
    const ry = -Math.cos(angle) * 108;
    ctx.fillStyle = lbl === 'P' ? '#b83228' : lbl === 'O' ? '#40454d' : '#1e2228';
    ctx.fillText(lbl, rx, ry);

    // Small tick mark
    ctx.strokeStyle = lbl === 'P' ? '#b83228' : '#353a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.sin(angle) * 80, -Math.cos(angle) * 80);
    ctx.lineTo(Math.sin(angle) * 90, -Math.cos(angle) * 90);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildExtrudedRoundedBox(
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
    curveSegments: 24,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export class KenwoodMixerModel {
  root = new THREE.Group();
  bowlCenterWorld = new THREE.Vector3(-0.78, 0.25, 0);
  bowlInnerRadius = 0.72;
  bowlBottomY = 0.26;
  bowlRimY = 1.24;

  private headPivot = new THREE.Group();
  private dialGroup = new THREE.Group();
  private liftLeverGroup = new THREE.Group();
  private powerRingMat: THREE.MeshStandardMaterial;
  private splashguardGroup = new THREE.Group();
  private planetaryCarrier = new THREE.Group();
  private spindleGroup = new THREE.Group();
  private toolMeshes: Record<ToolType, THREE.Group>;
  private currentHeadAngle = 0;
  private currentDialAngle = 0;
  private currentSplashY = 0.55;
  private vibTime = 0;

  constructor() {
    const { bumpMap, roughnessMap } = createBrushedMetalMaps();

    // Signature Kenwood KVL4100S Silver die-cast brushed metal
    const silverMetal = new THREE.MeshStandardMaterial({
      color: '#c2c8d0',
      metalness: 0.78,
      roughness: 0.28,
      bumpMap,
      bumpScale: 0.008,
      roughnessMap,
    });

    // Polished chrome accents
    const chrome = new THREE.MeshStandardMaterial({
      color: '#eef2f6',
      metalness: 0.94,
      roughness: 0.14,
    });

    // Brushed stainless steel bowl exterior
    const bowlOuterMat = new THREE.MeshStandardMaterial({
      color: '#cfd5dc',
      metalness: 0.88,
      roughness: 0.22,
      bumpMap,
      bumpScale: 0.008,
      side: THREE.FrontSide,
    });

    // High-polish bowl interior with deeper steel contrast
    const bowlInnerMat = new THREE.MeshStandardMaterial({
      color: '#c8d0d9',
      metalness: 0.94,
      roughness: 0.16,
      bumpMap,
      bumpScale: 0.004,
      side: THREE.BackSide,
    });

    // Dark matte graphite trim & rubber feet
    const darkTrim = new THREE.MeshStandardMaterial({
      color: '#2c3138',
      roughness: 0.72,
      metalness: 0.12,
    });

    // Contrasting satin gunmetal/champagne aluminium beater & hook finish
    const coatedAlum = new THREE.MeshStandardMaterial({
      color: '#9aa3ae',
      metalness: 0.82,
      roughness: 0.25,
    });

    this.powerRingMat = new THREE.MeshStandardMaterial({
      color: '#88d4ff',
      emissive: '#38bdf8',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });

    // --- 1. BASE CHASSIS ---
    const baseFootGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16);
    const footCoords: Array<[number, number]> = [
      [-1.18, 0.44],
      [-1.18, -0.44],
      [1.12, 0.44],
      [1.12, -0.44],
    ];
    for (const [fx, fz] of footCoords) {
      const foot = new THREE.Mesh(baseFootGeo, darkTrim);
      foot.position.set(fx, 0.03, fz);
      foot.castShadow = true;
      this.root.add(foot);
    }

    // Main horizontal base slab (w=X, h=Z after 90° X-rotation, d=Y thickness)
    const baseSlab = new THREE.Mesh(
      buildExtrudedRoundedBox(2.62, 1.18, 0.07, 0.42),
      silverMetal,
    );
    baseSlab.rotation.x = Math.PI / 2;
    baseSlab.position.set(-0.02, 0.135, 0);
    baseSlab.castShadow = true;
    baseSlab.receiveShadow = true;
    this.root.add(baseSlab);

    // Circular bowl seating pad (bayonet lock plate)
    const seatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.06, 40),
      darkTrim,
    );
    seatRing.position.set(-0.78, 0.23, 0);
    seatRing.receiveShadow = true;
    this.root.add(seatRing);

    const seatInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.56, 0.068, 32),
      chrome,
    );
    seatInner.position.set(-0.78, 0.234, 0);
    this.root.add(seatInner);

    // --- 2. REAR MOTOR TOWER (RIGHT SIDE) ---
    const tower = new THREE.Mesh(
      buildExtrudedRoundedBox(0.92, 1.32, 0.94, 0.34),
      silverMetal,
    );
    tower.position.set(0.84, 0.85, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    this.root.add(tower);

    // Subtle vertical seam recess flush with tower/head junction
    const towerAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.032, 0.98),
      darkTrim,
    );
    towerAccent.position.set(0.84, 1.49, 0);
    this.root.add(towerAccent);

    // --- 3. SIDE SPEED DIAL (KVL4100S Rotary Control on front face +Z) ---
    const scaleTex = createDialScaleTexture();
    const scalePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true }),
    );
    scalePlate.position.set(0.86, 0.88, 0.53);
    this.root.add(scalePlate);

    // Subtle glowing ring around dial
    const powerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.012, 12, 40),
      this.powerRingMat,
    );
    powerRing.position.set(0.86, 0.88, 0.525);
    this.root.add(powerRing);

    this.dialGroup.position.set(0.86, 0.88, 0.535);
    const dialBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.175, 0.12, 36),
      chrome,
    );
    dialBody.rotation.x = Math.PI / 2;
    dialBody.position.z = 0.05;
    dialBody.castShadow = true;
    this.dialGroup.add(dialBody);

    const dialFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.125, 32),
      darkTrim,
    );
    dialFace.rotation.x = Math.PI / 2;
    dialFace.position.z = 0.052;
    this.dialGroup.add(dialFace);

    const dialPointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.11, 0.025),
      new THREE.MeshStandardMaterial({ color: '#f4f6f9', roughness: 0.25 }),
    );
    dialPointer.position.set(0, 0.055, 0.12);
    this.dialGroup.add(dialPointer);
    this.root.add(this.dialGroup);

    // --- 4. HEAD-LIFT LEVER ---
    this.liftLeverGroup.position.set(0.42, 1.32, 0.53);
    const leverHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.08, 0.05, 20),
      chrome,
    );
    leverHub.rotation.x = Math.PI / 2;
    this.liftLeverGroup.add(leverHub);
    const leverArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.042, 0.04),
      darkTrim,
    );
    leverArm.position.set(-0.07, 0, 0.025);
    this.liftLeverGroup.add(leverArm);
    this.root.add(this.liftLeverGroup);

    // --- 5. HINGED MIXER HEAD ---
    this.headPivot.position.set(0.76, 1.48, 0);
    this.root.add(this.headPivot);

    // Main horizontal silver head body extending over the bowl
    const headBody = new THREE.Mesh(
      buildExtrudedRoundedBox(2.22, 0.62, 0.88, 0.28),
      silverMetal,
    );
    headBody.position.set(-0.88, 0.3, 0);
    headBody.castShadow = true;
    headBody.receiveShadow = true;
    this.headPivot.add(headBody);

    // Rounded chrome nose cap covering the front slow-speed power outlet
    const nosePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.25, 0.09, 28),
      chrome,
    );
    nosePlate.rotation.z = Math.PI / 2;
    nosePlate.position.set(-2.03, 0.28, 0);
    nosePlate.castShadow = true;
    this.headPivot.add(nosePlate);

    const noseCenter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.105, 24),
      darkTrim,
    );
    noseCenter.rotation.z = Math.PI / 2;
    noseCenter.position.set(-2.035, 0.28, 0);
    this.headPivot.add(noseCenter);

    // Top high-speed power outlet cover
    const topCover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 0.06, 24),
      darkTrim,
    );
    topCover.position.set(-0.24, 0.66, 0);
    this.headPivot.add(topCover);

    const topCoverCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.075, 24),
      chrome,
    );
    topCoverCap.position.set(-0.24, 0.668, 0);
    this.headPivot.add(topCoverCap);

    // Side Kenwood Chef XL branding decals (+Z and -Z)
    const badgeTex = createSideBadgeTexture();
    const badgeMat = new THREE.MeshBasicMaterial({
      map: badgeTex,
      transparent: true,
    });
    const badgeFront = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.37), badgeMat);
    badgeFront.position.set(-0.82, 0.31, 0.498);
    this.headPivot.add(badgeFront);

    const badgeBack = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.37), badgeMat);
    badgeBack.position.set(-0.82, 0.31, -0.498);
    badgeBack.rotation.y = Math.PI;
    this.headPivot.add(badgeBack);

    // --- 6. PLANETARY MIXING HUB & SWAPPABLE TOOLS ---
    // Center relative to headPivot: world bowl X is -0.78, headPivot X is 0.76 -> -1.54
    const hubRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.31, 0.06, 32),
      chrome,
    );
    hubRing.position.set(-1.54, -0.04, 0);
    this.headPivot.add(hubRing);

    this.planetaryCarrier.position.set(-1.54, -0.07, 0);
    this.headPivot.add(this.planetaryCarrier);

    const carrierDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.05, 28),
      darkTrim,
    );
    this.planetaryCarrier.add(carrierDisc);

    // Offset spindle creates true planetary sweeping motion inside the bowl
    this.spindleGroup.position.set(0.145, -0.02, 0);
    this.planetaryCarrier.add(this.spindleGroup);

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.14, 18),
      chrome,
    );
    socket.position.y = -0.06;
    this.spindleGroup.add(socket);

    this.toolMeshes = {
      'k-beater': this.createKBeater(coatedAlum, chrome),
      'dough-hook': this.createDoughHook(coatedAlum, chrome),
      whisk: this.createBalloonWhisk(chrome, darkTrim),
    };

    for (const key of Object.keys(this.toolMeshes) as ToolType[]) {
      const grp = this.toolMeshes[key];
      grp.position.y = -0.1;
      grp.visible = key === 'k-beater';
      this.spindleGroup.add(grp);
    }

    // --- 7. 6.7L BRUSHED STAINLESS STEEL BOWL ---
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

    // Rolled lip rim torus
    const bowlRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.825, 0.032, 14, 48),
      chrome,
    );
    bowlRim.rotation.x = Math.PI / 2;
    bowlRim.position.y = 0.985;
    bowlGroup.add(bowlRim);

    this.root.add(bowlGroup);

    // --- 8. TRANSPARENT SPLASHGUARD WITH FEED CHUTE ---
    this.splashguardGroup.position.set(-0.78, 1.24, 0);
    const guardMat = new THREE.MeshPhysicalMaterial({
      color: '#f2f7fb',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const guardRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.87, 48),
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

    // Wide pouring feed chute angled toward front-left
    const chute = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.18, 0.36),
      guardMat,
    );
    chute.position.set(-0.62, 0.08, 0.45);
    chute.rotation.z = 0.42;
    chute.rotation.y = -0.58;
    this.splashguardGroup.add(chute);

    const guardBorder = new THREE.Mesh(
      new THREE.TorusGeometry(0.87, 0.014, 10, 48),
      new THREE.MeshStandardMaterial({ color: '#dbe4ec', roughness: 0.25, transparent: true, opacity: 0.72 }),
    );
    guardBorder.rotation.x = Math.PI / 2;
    guardBorder.position.y = 0.01;
    this.splashguardGroup.add(guardBorder);

    this.splashguardGroup.visible = false;
    this.root.add(this.splashguardGroup);
  }

  private createKBeater(
    metalMat: THREE.Material,
    chromeMat: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();

    // Machined drive shaft & collar
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.22, 18),
      chromeMat,
    );
    shaft.position.y = -0.09;
    g.add(shaft);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.052, 0.065, 20),
      metalMat,
    );
    collar.position.y = -0.18;
    collar.castShadow = true;
    g.add(collar);

    // Slender, sculpted outer U-frame loop (matches real Kenwood K-Beater silhouette)
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.19, 0),
      new THREE.Vector3(0.2, -0.27, 0),
      new THREE.Vector3(0.26, -0.46, 0),
      new THREE.Vector3(0.22, -0.72, 0),
      new THREE.Vector3(0.11, -0.9, 0),
      new THREE.Vector3(0, -0.95, 0),
      new THREE.Vector3(-0.11, -0.9, 0),
      new THREE.Vector3(-0.22, -0.72, 0),
      new THREE.Vector3(-0.26, -0.46, 0),
      new THREE.Vector3(-0.2, -0.27, 0),
      new THREE.Vector3(0, -0.19, 0),
    ]);
    const outerMesh = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 44, 0.024, 10, false),
      metalMat,
    );
    outerMesh.scale.set(1.0, 1.0, 0.72);
    outerMesh.castShadow = true;
    g.add(outerMesh);

    // Vertical spine of the K
    const spineCurve = new THREE.LineCurve3(
      new THREE.Vector3(-0.08, -0.23, 0),
      new THREE.Vector3(-0.08, -0.91, 0),
    );
    const spineMesh = new THREE.Mesh(
      new THREE.TubeGeometry(spineCurve, 8, 0.02, 8, false),
      metalMat,
    );
    spineMesh.scale.set(1.0, 1.0, 0.72);
    spineMesh.castShadow = true;
    g.add(spineMesh);

    // Upper diagonal K arm
    const upperArm = new THREE.LineCurve3(
      new THREE.Vector3(-0.08, -0.57, 0),
      new THREE.Vector3(0.23, -0.34, 0),
    );
    const upperMesh = new THREE.Mesh(
      new THREE.TubeGeometry(upperArm, 8, 0.019, 8, false),
      metalMat,
    );
    upperMesh.scale.set(1.0, 1.0, 0.72);
    upperMesh.castShadow = true;
    g.add(upperMesh);

    // Lower diagonal K arm
    const lowerArm = new THREE.LineCurve3(
      new THREE.Vector3(-0.08, -0.57, 0),
      new THREE.Vector3(0.18, -0.82, 0),
    );
    const lowerMesh = new THREE.Mesh(
      new THREE.TubeGeometry(lowerArm, 8, 0.019, 8, false),
      metalMat,
    );
    lowerMesh.scale.set(1.0, 1.0, 0.72);
    lowerMesh.castShadow = true;
    g.add(lowerMesh);

    // Left horizontal stabilizer brace
    const brace = new THREE.LineCurve3(
      new THREE.Vector3(-0.24, -0.57, 0),
      new THREE.Vector3(-0.08, -0.57, 0),
    );
    const braceMesh = new THREE.Mesh(
      new THREE.TubeGeometry(brace, 6, 0.018, 8, false),
      metalMat,
    );
    braceMesh.scale.set(1.0, 1.0, 0.72);
    g.add(braceMesh);

    return g;
  }

  private createDoughHook(
    metalMat: THREE.Material,
    chromeMat: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.045, 22),
      chromeMat,
    );
    collar.position.y = -0.12;
    g.add(collar);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 0.16, 16),
      chromeMat,
    );
    shaft.position.y = -0.06;
    g.add(shaft);

    // Heavy helical spiral dough hook
    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const angle = t * Math.PI * 2.1;
      const radius = 0.04 + Math.sin(t * Math.PI) * 0.22;
      const y = -0.15 - t * 0.82;
      curvePts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const hookMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.044, 12, false),
      metalMat,
    );
    hookMesh.castShadow = true;
    g.add(hookMesh);

    return g;
  }

  private createBalloonWhisk(
    chromeMat: THREE.Material,
    darkTrim: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.095, 0.18, 20),
      darkTrim,
    );
    hub.position.y = -0.11;
    g.add(hub);

    const wireCount = 10;
    for (let i = 0; i < wireCount; i++) {
      const rotY = (i / wireCount) * Math.PI;
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 18; j++) {
        const t = j / 18;
        const theta = t * Math.PI;
        const r = Math.sin(theta) * 0.27 * (0.65 + 0.35 * Math.sin(theta * 0.7));
        const y = -0.18 - t * 0.81;
        pts.push(new THREE.Vector3(Math.cos(rotY) * r, y, Math.sin(rotY) * r));
      }
      const wireCurve = new THREE.CatmullRomCurve3(pts);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(wireCurve, 22, 0.0085, 6, false),
        chromeMat,
      );
      wire.castShadow = true;
      g.add(wire);

      // Opposite symmetric wire half
      const oppPts = pts.map((p) => new THREE.Vector3(-p.x, p.y, -p.z));
      const oppWire = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oppPts), 22, 0.0085, 6, false),
        chromeMat,
      );
      g.add(oppWire);
    }

    return g;
  }

  update(state: MixerState, dt: number): void {
    // 1. Head lift spring hinge animation (0° down, ~38° up)
    const targetHead = state.headLifted ? -0.66 : 0;
    this.currentHeadAngle +=
      (targetHead - this.currentHeadAngle) * Math.min(1, dt * 6.5);
    this.headPivot.rotation.z = this.currentHeadAngle;

    // Head-lift lever twist
    this.liftLeverGroup.rotation.z = this.currentHeadAngle * -0.9;

    // 2. Speed dial rotation
    const dialStep = state.pulsing ? 9 : state.speed;
    const targetDial = -(-Math.PI * 0.75 + (dialStep / 9) * (Math.PI * 1.5));
    this.currentDialAngle +=
      (targetDial - this.currentDialAngle) * Math.min(1, dt * 11);
    this.dialGroup.rotation.z = this.currentDialAngle;

    // 3. Power ring LED color feedback (blue normal, amber high load, red interlock flash)
    if (state.safetyInterlockFlash > 0.15) {
      this.powerRingMat.color.set('#ff6b6b');
      this.powerRingMat.emissive.set('#ef4444');
      this.powerRingMat.emissiveIntensity = 1.6 * state.safetyInterlockFlash;
    } else if (state.highLoadWarning) {
      this.powerRingMat.color.set('#fbbf24');
      this.powerRingMat.emissive.set('#f59e0b');
      this.powerRingMat.emissiveIntensity = 1.1;
    } else if (state.effectiveSpeed > 0.1) {
      this.powerRingMat.color.set('#bae6fd');
      this.powerRingMat.emissive.set('#38bdf8');
      this.powerRingMat.emissiveIntensity = 0.7 + (state.effectiveSpeed / 8) * 0.8;
    } else {
      this.powerRingMat.color.set('#cbd5e1');
      this.powerRingMat.emissive.set('#64748b');
      this.powerRingMat.emissiveIntensity = 0.15;
    }

    // 4. Active tool visibility
    for (const key of Object.keys(this.toolMeshes) as ToolType[]) {
      this.toolMeshes[key].visible = key === state.tool;
    }

    // 5. True planetary hub rotation
    this.planetaryCarrier.rotation.y = state.orbitAngle;
    this.spindleGroup.rotation.y = state.spindleAngle;

    // 6. Splashguard attach/detach slide animation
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

    // 7. Subtle chassis micro-vibration under heavy 1200W load
    if (state.effectiveSpeed > 0.2) {
      this.vibTime += dt * (28 + state.effectiveSpeed * 8);
      const amp = (state.motorWatts / 1200) * 0.008;
      this.root.position.x = Math.sin(this.vibTime * 1.7) * amp;
      this.root.position.z = Math.cos(this.vibTime * 2.3) * amp;
    } else {
      this.root.position.x = 0;
      this.root.position.z = 0;
    }
  }
}
