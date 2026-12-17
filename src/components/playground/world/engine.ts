import * as THREE from "three";
import { CURSORS } from "./cursors";
import { Cursor, Pops, Ripples } from "./fx";
import { Kit } from "./kit";
import type { Kind } from "./parts";
import { PixelPipeline } from "./pipeline";
import { PixelFx } from "./pixfx";
import type { Hit, WorldId, WorldScene } from "./scene";
import { createSky, sampleSky } from "./sky";
import { camp } from "./worlds/camp";
import { garden } from "./worlds/garden";
import { junction } from "./worlds/junction";
import { pondWorld } from "./worlds/pond";

const WORLDS = { junction, garden, pond: pondWorld, camp } as const;

/** Every pixel of the render is this many CSS pixels, rounded to whole device pixels. */
const PIXEL = 3;

export type WorldOptions = {
  world: WorldId;
  reducedMotion: boolean;
};

export type WorldApi = {
  /** Resolves once shaders are compiled and the first frame is drawn. */
  ready: Promise<void>;
  start(): void;
  stop(): void;
  dispose(): void;
};

/** While nobody is pointing at an island it runs at half rate, which keeps scrolling smooth. */
const IDLE_STEP = 1 / 30;

const localHour = () => {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
};

/**
 * Mounts one island on a canvas: a low-resolution render scaled up by a
 * whole number of device pixels, lit by the viewer's own time of day.
 */
export function mountWorld(host: HTMLElement, canvas: HTMLCanvasElement, opts: WorldOptions): WorldApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping;

  const kit = new Kit();
  const pipeline = new PixelPipeline(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80);
  let lowW = 1;
  let lowH = 1;
  const unit = () => (camera.top - camera.bottom) / lowH;

  const pops = new Pops(kit);
  const ripples = new Ripples(kit);
  const fx = new PixelFx();
  pipeline.setFx(fx.colorTex, fx.lightTex);
  const world: WorldScene = WORLDS[opts.world]({ kit, pops, ripples, unit, fx, camera: () => camera });
  const { layout } = world;
  const cursor = new Cursor(kit, layout);
  const holder = new THREE.Group();
  holder.add(world.root, pops.group, ripples.group, cursor.mesh);
  scene.add(holder);

  // Anything that pokes past the island's edge (an arriving train) is cut off there.
  const edge = layout.half + 0.02;
  renderer.clippingPlanes = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), edge),
    new THREE.Plane(new THREE.Vector3(1, 0, 0), edge),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), edge),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), edge),
  ];

  /* -------------------------------------------------------------- light */

  const sky = createSky();
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -layout.half * 1.6;
  sc.right = sc.top = layout.half * 1.6;
  sc.near = 1;
  sc.far = 50;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  /* ------------------------------------------------------------- camera */

  const focus = new THREE.Vector3(0, 0.7, 0.1);
  const pitch = 0.6;
  let yaw = Math.PI / 4;
  let yawVel = 0;

  const placeCamera = () => {
    const d = 40;
    camera.position.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * d, focus.y + Math.sin(pitch) * d, focus.z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(focus);
    const aspect = lowW / lowH;
    let halfH = layout.half * 1.32;
    let halfW = halfH * aspect;
    const minHalfW = layout.half * 1.56;
    if (halfW < minHalfW) {
      halfW = minHalfW;
      halfH = halfW / aspect;
    }
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.updateProjectionMatrix();
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    // Whole device pixels per render pixel, so every pixel is the same size and crisp.
    const dpr = window.devicePixelRatio || 1;
    const device = Math.max(1, Math.round(PIXEL * dpr));
    lowW = Math.max(1, Math.ceil((w * dpr) / device));
    lowH = Math.max(1, Math.ceil((h * dpr) / device));
    renderer.setSize(lowW, lowH, false);
    canvas.style.width = `${(lowW * device) / dpr}px`;
    canvas.style.height = `${(lowH * device) / dpr}px`;
    pipeline.setSize(lowW, lowH);
    fx.setSize(lowW, lowH);
    placeCamera();
  };

  /* ------------------------------------------------------------ picking */

  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(0);
  const ndc = new THREE.Vector2();
  const pick = (clientX: number, clientY: number): Hit | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    for (const h of raycaster.intersectObjects(world.pickables, false)) {
      if (!h.object.visible || Math.abs(h.point.x) > edge || Math.abs(h.point.z) > edge) continue;
      const kind = h.object.userData.kind as Kind | undefined;
      if (kind) return { kind, point: h.point, object: h.object };
    }
    return null;
  };

  /* -------------------------------------------------------------- input */

  let down: { x: number; y: number; id: number; dragging: boolean } | null = null;
  let lastX = 0;
  let hoverAt: { x: number; y: number } | null = null;
  let shownCursor = "";

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
    lastX = e.clientX;
    yawVel = 0;
  };
  const onPointerMove = (e: PointerEvent) => {
    hoverAt = { x: e.clientX, y: e.clientY };
    if (!down || e.pointerId !== down.id) return;
    if (!down.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
      down.dragging = true;
      canvas.setPointerCapture(e.pointerId);
      host.style.cursor = shownCursor = "grabbing";
    }
    if (down.dragging) {
      const dx = e.clientX - lastX;
      yaw -= dx * 0.008;
      yawVel = -dx * 0.008;
      lastX = e.clientX;
    }
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    if (!down.dragging) {
      const hit = pick(e.clientX, e.clientY);
      if (hit) world.click(hit);
    }
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    down = null;
  };
  const onPointerCancel = () => {
    down = null;
  };
  const onLeave = () => {
    hoverAt = null;
    cursor.hide();
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onLeave);

  /* -------------------------------------------------------------- grass */

  const g = world.grass;
  const gm = new THREE.Matrix4();
  const gq = new THREE.Quaternion();
  const gyaw = new THREE.Quaternion();
  const ge = new THREE.Euler();
  const gv = new THREE.Vector3();
  const gs = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const updateGrass = (t: number, wind: number) => {
    if (!g) return;
    for (let i = 0; i < g.count; i++) {
      const x = g.x[i];
      const z = g.z[i];
      let bx = Math.sin(t * 1.7 + x * 0.6 + z * 0.35 + g.phase[i] * 0.3) * 0.13 * wind + wind * 0.1;
      let bz = Math.sin(t * 1.3 + z * 0.5 + g.phase[i]) * 0.06 * wind + g.lean[i];
      for (const a of world.pushers) {
        const dx = x - a.x;
        const dz = z - a.z;
        const d = dx * dx + dz * dz;
        if (d < 0.36) {
          const l = Math.sqrt(d) || 1;
          const k = (1 - l / 0.6) * 1.1;
          bx += (dx / l) * k;
          bz += (dz / l) * k;
        }
      }
      const extra = world.bend?.(x, z);
      if (extra) {
        bx += extra[0];
        bz += extra[1];
      }
      gyaw.setFromAxisAngle(up, g.yaw[i]);
      gq.setFromEuler(ge.set(bz, 0, -bx)).multiply(gyaw);
      gm.compose(gv.set(x, g.y[i], z), gq, gs.set(1, g.h[i], 1));
      g.mesh.setMatrixAt(i, gm);
    }
    g.mesh.instanceMatrix.needsUpdate = true;
  };

  /* --------------------------------------------------------------- loop */

  let time = 0;
  let intro = opts.reducedMotion ? 1 : 0;

  const update = (dt: number) => {
    time += dt;
    const t = time;
    if (intro < 1) {
      intro = Math.min(1, intro + dt / 1.4);
      const k = 1 - (1 - intro) ** 3;
      holder.position.y = -2 * (1 - k);
      holder.rotation.y = -0.4 * (1 - k);
    }

    sampleSky(localHour(), 0, sky);
    hemi.color.copy(sky.hemiSky);
    hemi.groundColor.copy(sky.hemiGround);
    hemi.intensity = sky.hemiI;
    sun.color.copy(sky.sun);
    sun.intensity = sky.sunI;
    sun.position.copy(sky.dir).multiplyScalar(22);

    const wind = 0.5 + Math.max(0, Math.sin(t * 0.23) * Math.sin(t * 0.61)) * 0.6;
    world.update({ dt, t, night: sky.night, wind });
    updateGrass(t, wind);
    pops.update(dt);
    ripples.update(dt);
    fx.update(dt);
    fx.lightK = 0.7 + sky.night * 0.45;

    if (!down) {
      yaw += yawVel;
      yawVel *= 0.92;
    }
    placeCamera();

    if (hoverAt && !down?.dragging) {
      const hit = pick(hoverAt.x, hoverAt.y);
      const look = world.hover(hit);
      if (hit && look?.tile) cursor.show(hit.point.x, hit.point.z, look.tile, t);
      else cursor.hide();
      const next = look ? CURSORS[look.cursor] : "grab";
      if (next !== shownCursor) host.style.cursor = shownCursor = next;
    }
  };

  const draw = (dt: number) => {
    scene.updateMatrixWorld();
    fx.unit = unit();
    fx.render(camera, world.pickables, dt);
    pipeline.render(scene, camera, sky, time);
  };

  let raf = 0;
  let running = false;
  let last = 0;
  let pending = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    pending += Math.max(0, (now - last) / 1000);
    last = now;
    const step = hoverAt || down || intro < 1 ? 0 : IDLE_STEP;
    if (pending < step) return;
    const dt = Math.min(0.05, pending);
    update(dt);
    pending = 0;
    draw(dt);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // Compile shaders off the main thread where the browser allows, then draw one frame.
  const ready = renderer
    .compileAsync(scene, camera)
    .catch(() => undefined)
    .then(() => {
      update(0);
      draw(0);
    });

  return {
    ready,
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      pending = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose() {
      this.stop();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      });
      sun.shadow.map?.dispose();
      kit.dispose();
      fx.dispose();
      pipeline.dispose();
      renderer.dispose();
    },
  };
}
