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
    pos: new THREE.Vector3(3.4, 2.55, 4.15),
    target: new THREE.Vector3(0.05, 1.15, 0.0),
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
    pos: new THREE.Vector3(0.05, 1.6, 4.9),
    target: new THREE.Vector3(0.05, 1.2, 0.0),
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

  // Subtle warm travertine/stone mineral veining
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

  // Terrazzo mineral flecks
  const colors = ['#a89275', '#d9c8b0', '#7e6f5e', '#9c7e5e', '#ede2d0'];
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 3.8;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + Math.random() * 0.8), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 2.5);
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
  roughnessMap.repeat.set(3.5, 2.5);

  return { map, roughnessMap };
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
      // Soft top sheen highlight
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
  tex.repeat.set(3.2, 1.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c99b6d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(122,78,39,0.22)' : 'rgba(232,196,152,0.18)';
    ctx.lineWidth = 1 + Math.random() * 2.5;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
    ctx.stroke();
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
    this.renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#ddd4c4');
    this.scene.fog = new THREE.Fog('#ddd4c4', 11, 24);

    // Bright studio environment reflection map for silver metal & stainless steel
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    this.camera.position.copy(CAMERA_PRESETS.hero.pos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.copy(CAMERA_PRESETS.hero.target);
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 8.5;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.18;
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
    // Warm sunlit morning kitchen hemisphere light
    const hemi = new THREE.HemisphereLight('#fffaf0', '#968670', 0.68);
    hemi.position.set(0, 8, 0);
    this.scene.add(hemi);

    // Primary window key light
    const key = new THREE.DirectionalLight('#fff2dd', 2.35);
    key.position.set(4.5, 6.2, 3.8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    const d = 4.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    // Cool sky fill light from opposite side for brushed aluminum contrast
    const fill = new THREE.DirectionalLight('#bdd6f0', 0.72);
    fill.position.set(-4.2, 3.2, -1.8);
    this.scene.add(fill);

    // Subtle steel rim light behind the mixer silhouette
    const rim = new THREE.DirectionalLight('#e8f1fa', 1.15);
    rim.position.set(-1.5, 3.8, -4.5);
    this.scene.add(rim);
  }

  private buildKitchenEnvironment(): void {
    const { map: counterMap, roughnessMap: counterRough } = createTerrazzoTexture();

    // Quartz / Terrazzo countertop
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.45, 7.5),
      new THREE.MeshStandardMaterial({
        map: counterMap,
        roughnessMap: counterRough,
        roughness: 0.42,
        metalness: 0.04,
      }),
    );
    counter.position.set(0, -0.225, 0.4);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // Subtle countertop front chamfer edge trim
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.05, 0.08),
      new THREE.MeshStandardMaterial({ color: '#ddd6ca', roughness: 0.35 }),
    );
    edge.position.set(0, -0.025, 4.15);
    this.scene.add(edge);

    // Subway tiled backsplash
    const tileTex = createBacksplashTileTexture();
    const backsplash = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 5.2),
      new THREE.MeshStandardMaterial({
        map: tileTex,
        roughness: 0.24,
        metalness: 0.03,
      }),
    );
    backsplash.position.set(0, 2.55, -2.55);
    backsplash.receiveShadow = true;
    this.scene.add(backsplash);

    // Warm oak floating shelf on backsplash
    const woodTex = createWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.62,
      metalness: 0.02,
    });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.85), woodMat);
    shelf.position.set(-0.2, 2.65, -2.14);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    this.scene.add(shelf);

    // Background prop: wooden chopping board leaning on left
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.09), woodMat);
    board.position.set(-3.2, 0.56, -2.18);
    board.rotation.x = -0.18;
    board.rotation.y = 0.22;
    board.castShadow = true;
    board.receiveShadow = true;
    this.scene.add(board);

    // Background prop: ceramic flour canister on right
    const jarGroup = new THREE.Group();
    jarGroup.position.set(3.25, 0, -1.75);
    const jarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.92, 28),
      new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.28, metalness: 0.02 }),
    );
    jarBody.position.y = 0.46;
    jarBody.castShadow = true;
    jarBody.receiveShadow = true;
    jarGroup.add(jarBody);
    const jarLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.12, 28),
      woodMat,
    );
    jarLid.position.y = 0.98;
    jarLid.castShadow = true;
    jarGroup.add(jarLid);
    const jarKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 12),
      woodMat,
    );
    jarKnob.position.y = 1.09;
    jarGroup.add(jarKnob);
    this.scene.add(jarGroup);

    // Small ceramic ramekin near front-left for scale
    const ramekin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.23, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.25 }),
    );
    ramekin.position.set(-2.45, 0.11, 1.35);
    ramekin.castShadow = true;
    ramekin.receiveShadow = true;
    this.scene.add(ramekin);

    // Potted herb on upper shelf
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.34, 20),
      new THREE.MeshStandardMaterial({ color: '#b96f4b', roughness: 0.78 }),
    );
    pot.position.set(1.85, 2.89, -2.05);
    pot.castShadow = true;
    this.scene.add(pot);
    const plantMat = new THREE.MeshStandardMaterial({ color: '#5c7c47', roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), plantMat);
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(
        1.85 + Math.cos(a) * 0.13,
        3.16 + (i % 2) * 0.08,
        -2.05 + Math.sin(a) * 0.13,
      );
      leaf.scale.set(0.9, 1.25, 0.7);
      this.scene.add(leaf);
    }

    // Small ceramic jar on shelf
    const shelfJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.56, 20),
      new THREE.MeshStandardMaterial({ color: '#6b828e', roughness: 0.3 }),
    );
    shelfJar.position.set(-1.75, 3.0, -2.08);
    shelfJar.castShadow = true;
    this.scene.add(shelfJar);
  }

  setPreset(preset: CameraPreset): void {
    this.activePreset = preset;
    const pose = CAMERA_PRESETS[preset];
    this.targetPos.copy(pose.pos);
    this.targetLook.copy(pose.target);
    this.transitioning = true;
  }

  cyclePreset(): CameraPreset {
    const order: CameraPreset[] = ['hero', 'bowl', 'dial', 'side'];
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
