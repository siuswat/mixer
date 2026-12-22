import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CameraPreset } from '../types';

interface CamPose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<CameraPreset, CamPose> = {
  hero: {
    pos: new THREE.Vector3(3.65, 2.65, 4.75),
    target: new THREE.Vector3(0.05, 1.15, -0.15),
  },
  bowl: {
    pos: new THREE.Vector3(-2.25, 2.55, 2.05),
    target: new THREE.Vector3(-0.78, 0.72, 0.0),
  },
  dial: {
    pos: new THREE.Vector3(1.85, 1.55, 2.45),
    target: new THREE.Vector3(0.85, 1.05, 0.4),
  },
  side: {
    pos: new THREE.Vector3(0.05, 1.65, 5.2),
    target: new THREE.Vector3(0.05, 1.25, -0.15),
  },
  kitchen: {
    pos: new THREE.Vector3(4.9, 3.1, 6.9),
    target: new THREE.Vector3(0.0, 0.75, -0.7),
  },
};

function createTerrazzoTexture(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#cdb89c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(130, 108, 82, 0.16)' : 'rgba(245, 232, 212, 0.22)';
    ctx.lineWidth = 2 + Math.random() * 6;
    ctx.beginPath();
    const x0 = Math.random() * size;
    const y0 = Math.random() * size;
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      x0 + (Math.random() - 0.5) * 180,
      y0 + (Math.random() - 0.5) * 180,
      x0 + (Math.random() - 0.5) * 260,
      y0 + (Math.random() - 0.5) * 260,
      x0 + (Math.random() - 0.5) * 320,
      y0 + (Math.random() - 0.5) * 320,
    );
    ctx.stroke();
  }

  const colors = ['#a89275', '#d9c8b0', '#7e6f5e', '#9c7e5e', '#ede2d0'];
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 3.8;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      r,
      r * (0.5 + Math.random() * 0.8),
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.4, 1.4);
  map.colorSpace = THREE.SRGBColorSpace;

  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#525252';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) {
    const v = 58 + Math.floor(Math.random() * 48);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 6);
  }
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.4, 1.4);

  return { map, roughnessMap };
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const cells = 4;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      const isWarm = (r + col) % 2 === 0;
      ctx.fillStyle = isWarm ? '#dfd5c3' : '#bfa78a';
      ctx.fillRect(col * step, r * step, step, step);
      ctx.strokeStyle = 'rgba(95, 80, 62, 0.22)';
      ctx.lineWidth = 4;
      ctx.strokeRect(col * step + 2, r * step + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBacksplashTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c4baa8';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const tileH = 512 / rows;
  const tileW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tileW / 2;
    for (let col = -1; col <= cols; col++) {
      const shade = 223 + Math.floor((Math.random() - 0.5) * 12);
      ctx.fillStyle = `rgb(${shade}, ${shade - 9}, ${shade - 24})`;
      const x = col * tileW + offset + 3;
      const y = r * tileH + 3;
      ctx.fillRect(x, y, tileW - 6, tileH - 6);
      const grad = ctx.createLinearGradient(x, y, x, y + tileH - 6);
      grad.addColorStop(0, 'rgba(255,255,255,0.45)');
      grad.addColorStop(0.3, 'rgba(255,255,255,0.0)');
      grad.addColorStop(1, 'rgba(120,110,95,0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, tileW - 6, tileH - 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b9885a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(98,58,28,0.24)' : 'rgba(225,186,138,0.2)';
    ctx.lineWidth = 1 + Math.random() * 2.5;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      85,
      y + (Math.random() - 0.5) * 14,
      170,
      y + (Math.random() - 0.5) * 14,
      256,
      y,
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTowelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f4eee2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#b85c48';
  for (let x = 24; x < 256; x += 64) {
    ctx.fillRect(x, 0, 12, 256);
    ctx.fillRect(x + 18, 0, 4, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class KitchenScene {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;

  private activePreset: CameraPreset = 'hero';
  private transitioning = false;
  private targetPos = CAMERA_PRESETS.hero.pos.clone();
  private targetLook = CAMERA_PRESETS.hero.target.clone();
  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(
      canvas.clientWidth || window.innerWidth,
      canvas.clientHeight || window.innerHeight,
      false,
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#dfd5c5');
    this.scene.fog = new THREE.Fog('#dfd5c5', 14, 30);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    this.camera.position.copy(CAMERA_PRESETS.hero.pos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.copy(CAMERA_PRESETS.hero.target);
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 12;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.minPolarAngle = 0.16;
    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });

    this.setupLights();
    this.buildKitchenEnvironment();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    window.addEventListener('resize', () => this.handleResize());
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight('#fffaf0', '#8f7d65', 0.72);
    hemi.position.set(0, 9, 0);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff2dd', 2.3);
    key.position.set(4.5, 6.8, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    const d = 6.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#bdd6f0', 0.72);
    fill.position.set(-5.0, 3.6, -1.8);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#e8f1fa', 1.1);
    rim.position.set(-1.5, 4.2, -5.0);
    this.scene.add(rim);

    // Warm overhead pendant light over the prep table
    const pendantGlow = new THREE.PointLight('#ffdca8', 2.4, 9, 1.6);
    pendantGlow.position.set(0, 3.65, -0.2);
    this.scene.add(pendantGlow);
  }

  private buildKitchenEnvironment(): void {
    const woodTex = createWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.62,
      metalness: 0.02,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: '#7e5a3a',
      roughness: 0.68,
      metalness: 0.02,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c9a45c',
      metalness: 0.85,
      roughness: 0.25,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#c9cfd6',
      metalness: 0.86,
      roughness: 0.24,
    });
    const cabinetMat = new THREE.MeshStandardMaterial({
      color: '#7c8f80', // classic sage shaker cabinets
      roughness: 0.68,
      metalness: 0.04,
    });
    const cabinetDoorMat = new THREE.MeshStandardMaterial({
      color: '#6e8272',
      roughness: 0.68,
      metalness: 0.04,
    });

    // =========================================================================
    // 1. KITCHEN FLOOR (y = -2.5)
    // =========================================================================
    const floorTex = createFloorTileTexture();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 18),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.58,
        metalness: 0.04,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.5, 0.2);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // =========================================================================
    // 2. STANDALONE KITCHEN PREP TABLE (top surface EXACTLY at y = 0.0!)
    // =========================================================================
    const { map: counterMap, roughnessMap: counterRough } =
      createTerrazzoTexture();
    const tableGroup = new THREE.Group();

    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.16, 3.1),
      new THREE.MeshStandardMaterial({
        map: counterMap,
        roughnessMap: counterRough,
        roughness: 0.42,
        metalness: 0.04,
      }),
    );
    tableTop.position.set(0, -0.08, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Warm oak chamfer frame edging around tabletop
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(5.95, 0.36, 2.7),
      woodMat,
    );
    apron.position.set(0, -0.34, 0);
    apron.castShadow = true;
    apron.receiveShadow = true;
    tableGroup.add(apron);

    // 2 Front Drawers with brushed brass bar pulls
    for (const dx of [-1.45, 1.45]) {
      const drawerFace = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.24, 0.05),
        darkWoodMat,
      );
      drawerFace.position.set(dx, -0.34, 1.36);
      tableGroup.add(drawerFace);

      const pull = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.65, 12),
        brassMat,
      );
      pull.rotation.z = Math.PI / 2;
      pull.position.set(dx, -0.34, 1.42);
      tableGroup.add(pull);
    }

    // 4 sturdy tapered wooden legs from y = -0.16 down to floor y = -2.5
    const legGeo = new THREE.CylinderGeometry(0.115, 0.085, 2.34, 12);
    const legCoords: Array<[number, number]> = [
      [-2.82, 1.2],
      [2.82, 1.2],
      [-2.82, -1.2],
      [2.82, -1.2],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(lx, -1.33, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      tableGroup.add(leg);
    }

    // Lower slatted oak storage shelf (y = -1.95)
    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(5.65, 0.06, 0.26),
        woodMat,
      );
      slat.position.set(0, -1.95, i * 0.32);
      slat.receiveShadow = true;
      slat.castShadow = true;
      tableGroup.add(slat);
    }

    // Lower shelf props: stacked ceramic bowls & colorful cookbooks
    const ceramicWhite = new THREE.MeshStandardMaterial({
      color: '#f2ece1',
      roughness: 0.28,
    });
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36 - i * 0.04, 0.22, 0.22, 24),
        ceramicWhite,
      );
      b.position.set(-1.6, -1.8 + i * 0.14, 0.1);
      b.castShadow = true;
      tableGroup.add(b);
    }
    const bookColors = ['#b85c48', '#4f6d82', '#c8a355'];
    bookColors.forEach((col, i) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.12, 0.65),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }),
      );
      book.position.set(1.35, -1.86 + i * 0.125, -0.05);
      book.rotation.y = (i - 1) * 0.08;
      book.castShadow = true;
      tableGroup.add(book);
    });

    this.scene.add(tableGroup);

    // =========================================================================
    // 3. TABLETOP BAKING PROPS (kept clear of mixer footprint)
    // =========================================================================
    // Wooden chopping board & rolling pin on left side
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.055, 0.85), woodMat);
    board.position.set(-2.35, 0.028, -0.55);
    board.rotation.y = 0.12;
    board.castShadow = true;
    board.receiveShadow = true;
    this.scene.add(board);

    const rollingPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.86, 18),
      new THREE.MeshStandardMaterial({ color: '#d7b285', roughness: 0.52 }),
    );
    rollingPin.rotation.z = Math.PI / 2;
    rollingPin.rotation.y = 0.35;
    rollingPin.position.set(-2.3, 0.14, -0.5);
    rollingPin.castShadow = true;
    this.scene.add(rollingPin);

    // Ceramic egg bowl with 3 eggs on front-left corner
    const eggBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.26 }),
    );
    eggBowl.position.set(-2.35, 0.11, 0.92);
    eggBowl.castShadow = true;
    eggBowl.receiveShadow = true;
    this.scene.add(eggBowl);
    const eggMat = new THREE.MeshStandardMaterial({ color: '#f3dfc1', roughness: 0.4 });
    [
      [-2.43, 0.2, 0.88],
      [-2.27, 0.21, 0.94],
      [-2.35, 0.22, 1.0],
    ].forEach(([ex, ey, ez]) => {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), eggMat);
      egg.scale.set(0.88, 1.15, 0.88);
      egg.position.set(ex, ey, ez);
      egg.rotation.z = 0.4;
      egg.castShadow = true;
      this.scene.add(egg);
    });

    // Folded striped kitchen towel near front-left edge
    const towel = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.032, 0.92),
      new THREE.MeshStandardMaterial({
        map: createTowelTexture(),
        roughness: 0.88,
      }),
    );
    towel.position.set(-2.15, 0.016, 0.18);
    towel.rotation.y = -0.18;
    towel.receiveShadow = true;
    this.scene.add(towel);

    // Ceramic flour canister on back-right corner
    const jarGroup = new THREE.Group();
    jarGroup.position.set(2.45, 0, -0.82);
    const jarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.72, 24),
      ceramicWhite,
    );
    jarBody.position.y = 0.36;
    jarBody.castShadow = true;
    jarBody.receiveShadow = true;
    jarGroup.add(jarBody);
    const jarLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.1, 24),
      woodMat,
    );
    jarLid.position.y = 0.77;
    jarLid.castShadow = true;
    jarGroup.add(jarLid);
    const jarKnob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), woodMat);
    jarKnob.position.y = 0.86;
    jarGroup.add(jarKnob);
    this.scene.add(jarGroup);

    // Small ceramic sugar jar beside canister
    const sugarJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.44, 20),
      new THREE.MeshStandardMaterial({ color: '#8ca1ad', roughness: 0.32 }),
    );
    sugarJar.position.set(2.0, 0.22, -0.45);
    sugarJar.castShadow = true;
    this.scene.add(sugarJar);

    // =========================================================================
    // 4. FULL KITCHEN ROOM WALLS (Back wall z = -4.8, Left wall x = -7.8)
    // =========================================================================
    const plasterMat = new THREE.MeshStandardMaterial({
      color: '#ece4d5',
      roughness: 0.9,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(19, 9.5), plasterMat);
    backWall.position.set(0, 2.25, -4.8);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9.5), plasterMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-7.8, 2.25, 1.5);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    // Subway backsplash strip above back counter
    const backsplash = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 2.5),
      new THREE.MeshStandardMaterial({
        map: createBacksplashTileTexture(),
        roughness: 0.26,
        metalness: 0.03,
      }),
    );
    backsplash.position.set(-0.5, 1.15, -4.76);
    backsplash.receiveShadow = true;
    this.scene.add(backsplash);

    // Baseboard trim
    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.32, 0.08),
      new THREE.MeshStandardMaterial({ color: '#f4eee2', roughness: 0.6 }),
    );
    baseboard.position.set(0, -2.34, -4.76);
    this.scene.add(baseboard);

    // =========================================================================
    // 5. BACK-WALL SHAKER CABINETS, OVEN RANGE, HOOD, WINDOW & FRIDGE
    // =========================================================================
    // Left & right sage-green base cabinet runs
    const buildCabinetRun = (xCenter: number, width: number, doors: number): void => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(width, 2.38, 1.35),
        cabinetMat,
      );
      box.position.set(xCenter, -1.31, -4.1);
      box.receiveShadow = true;
      box.castShadow = true;
      this.scene.add(box);

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.08, 0.14, 1.48),
        new THREE.MeshStandardMaterial({ color: '#d8cbb8', roughness: 0.42 }),
      );
      top.position.set(xCenter, -0.05, -4.06);
      top.receiveShadow = true;
      this.scene.add(top);

      const dw = (width - 0.18) / doors;
      for (let i = 0; i < doors; i++) {
        const dx = xCenter - width / 2 + 0.09 + dw * (i + 0.5);
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(dw - 0.1, 1.55, 0.05),
          cabinetDoorMat,
        );
        door.position.set(dx, -1.42, -3.41);
        this.scene.add(door);

        const knob = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 10, 8),
          brassMat,
        );
        knob.position.set(dx + (i % 2 === 0 ? dw * 0.3 : -dw * 0.3), -0.82, -3.37);
        this.scene.add(knob);
      }
    };
    buildCabinetRun(-3.4, 5.2, 4);
    buildCabinetRun(2.2, 2.6, 2);

    // Built-in Stainless Steel Oven & Stovetop Range (x = 0.05)
    const ovenGroup = new THREE.Group();
    ovenGroup.position.set(0.05, -1.25, -4.06);
    const ovenBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 2.48, 1.44),
      steelMat,
    );
    ovenBody.castShadow = true;
    ovenBody.receiveShadow = true;
    ovenGroup.add(ovenBody);

    // Dark tinted oven window with warm interior glow
    const ovenWindow = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 1.02, 0.05),
      new THREE.MeshStandardMaterial({
        color: '#202428',
        emissive: '#94521d',
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.3,
      }),
    );
    ovenWindow.position.set(0, -0.18, 0.72);
    ovenGroup.add(ovenWindow);

    const ovenHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 1.32, 12),
      steelMat,
    );
    ovenHandle.rotation.z = Math.PI / 2;
    ovenHandle.position.set(0, 0.45, 0.8);
    ovenGroup.add(ovenHandle);

    for (let k = -2; k <= 2; k++) {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14),
        new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.4 }),
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.set(k * 0.28, 0.92, 0.74);
      ovenGroup.add(knob);
    }

    // 4 Stovetop burner grates
    for (const [bx, bz] of [
      [-0.44, -0.3],
      [0.44, -0.3],
      [-0.44, 0.3],
      [0.44, 0.3],
    ]) {
      const burner = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.032, 8, 20),
        new THREE.MeshStandardMaterial({ color: '#23262a', roughness: 0.72 }),
      );
      burner.rotation.x = Math.PI / 2;
      burner.position.set(bx, 1.26, bz);
      ovenGroup.add(burner);
    }
    this.scene.add(ovenGroup);

    // Chimney Range Hood above stove
    const hoodCanopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.25, 0.65, 4),
      steelMat,
    );
    hoodCanopy.rotation.y = Math.PI / 4;
    hoodCanopy.position.set(0.05, 2.75, -4.15);
    this.scene.add(hoodCanopy);
    const hoodFlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 2.6, 0.68),
      steelMat,
    );
    hoodFlue.position.set(0.05, 4.35, -4.35);
    this.scene.add(hoodFlue);

    // Sunlit Kitchen Window on back-left wall
    const winGroup = new THREE.Group();
    winGroup.position.set(-3.6, 1.95, -4.7);
    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 2.15),
      new THREE.MeshBasicMaterial({ color: '#d7ecfa' }),
    );
    winGroup.add(winPane);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#f8f5ee', roughness: 0.5 });
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.16), frameMat);
    fTop.position.y = 1.12;
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.28), frameMat);
    fBot.position.set(0, -1.12, 0.08);
    const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 0.16), frameMat);
    fLeft.position.x = -1.38;
    const fRight = fLeft.clone();
    fRight.position.x = 1.38;
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.2, 0.1), frameMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 0.1), frameMat);
    mullionH.position.y = 0.08;
    winGroup.add(fTop, fBot, fLeft, fRight, mullionV, mullionH);
    this.scene.add(winGroup);

    // Potted herb on window sill
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: '#b96f4b', roughness: 0.78 }),
    );
    pot.position.set(-4.35, 1.05, -4.55);
    this.scene.add(pot);
    const plantMat = new THREE.MeshStandardMaterial({ color: '#5c7c47', roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), plantMat);
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(
        -4.35 + Math.cos(a) * 0.11,
        1.27 + (i % 2) * 0.06,
        -4.55 + Math.sin(a) * 0.11,
      );
      this.scene.add(leaf);
    }

    // Tall Cream/Stainless Refrigerator on right side (x = 4.7)
    const fridgeGroup = new THREE.Group();
    fridgeGroup.position.set(4.7, -0.05, -3.95);
    const fridgeMat = new THREE.MeshPhysicalMaterial({
      color: '#e8e2d5',
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const fridgeBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 4.9, 1.65),
      fridgeMat,
    );
    fridgeBody.castShadow = true;
    fridgeBody.receiveShadow = true;
    fridgeGroup.add(fridgeBody);
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: '#a8a092', roughness: 0.5 }),
    );
    seam.position.set(0, -0.65, 0.83);
    fridgeGroup.add(seam);
    for (const [hy, hh] of [
      [0.6, 1.1],
      [-1.4, 0.9],
    ]) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, hh, 12),
        steelMat,
      );
      handle.position.set(-0.82, hy, 0.9);
      fridgeGroup.add(handle);
    }
    this.scene.add(fridgeGroup);

    // Upper Floating Oak Shelf on back-right wall
    const upperShelf = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.12, 0.62),
      woodMat,
    );
    upperShelf.position.set(2.25, 1.95, -4.45);
    upperShelf.castShadow = true;
    this.scene.add(upperShelf);
    for (let i = 0; i < 4; i++) {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.18, 0.05, 20),
        ceramicWhite,
      );
      plate.position.set(1.75, 2.04 + i * 0.055, -4.45);
      this.scene.add(plate);
    }
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.24, 16),
      new THREE.MeshStandardMaterial({ color: '#6b828e', roughness: 0.3 }),
    );
    mug.position.set(2.65, 2.13, -4.42);
    this.scene.add(mug);

    // Two Warm Brass Pendant Lamps hovering above the prep table
    for (const px of [-1.55, 1.55]) {
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 2.4, 8),
        new THREE.MeshStandardMaterial({ color: '#2a2d32', roughness: 0.7 }),
      );
      cord.position.set(px, 5.15, -0.1);
      this.scene.add(cord);

      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.32, 24, 1, true),
        brassMat,
      );
      shade.material.side = THREE.DoubleSide;
      shade.position.set(px, 3.85, -0.1);
      this.scene.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 14, 12),
        new THREE.MeshBasicMaterial({ color: '#fff2cc' }),
      );
      bulb.position.set(px, 3.74, -0.1);
      this.scene.add(bulb);
    }
  }

  setPreset(preset: CameraPreset): void {
    this.activePreset = preset;
    const pose = CAMERA_PRESETS[preset];
    this.targetPos.copy(pose.pos);
    this.targetLook.copy(pose.target);
    this.transitioning = true;
  }

  cyclePreset(): CameraPreset {
    const order: CameraPreset[] = ['hero', 'bowl', 'dial', 'side', 'kitchen'];
    const idx = order.indexOf(this.activePreset);
    const next = order[(idx + 1) % order.length];
    this.setPreset(next);
    return next;
  }

  getPreset(): CameraPreset {
    return this.activePreset;
  }

  handleResize(): void {
    const parent = this.renderer.domElement.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  update(dt: number): void {
    if (this.transitioning) {
      const alpha = Math.min(1, dt * 5.2);
      this.camera.position.lerp(this.targetPos, alpha);
      this.controls.target.lerp(this.targetLook, alpha);
      if (
        this.camera.position.distanceTo(this.targetPos) < 0.015 &&
        this.controls.target.distanceTo(this.targetLook) < 0.015
      ) {
        this.transitioning = false;
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
