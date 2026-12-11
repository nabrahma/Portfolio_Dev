import * as THREE from "three";
import { bitmapTexture, type Kit } from "./kit";
import { groundY, inWater, type Layout } from "./layout";
import { FX_LAYER } from "./pipeline";

const onFx = <T extends THREE.Object3D>(o: T) => {
  o.layers.set(FX_LAYER);
  return o;
};

/* -------------------------------------------------------- little pops */

const BITMAPS = {
  heart: { color: "#ff5c7c", rows: [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."] },
  note: { color: "#fff6dc", rows: ["..XXXX", "..X..X", "..X..X", "..X..X", "XXX.XX", "XXX.XX"] },
  star: { color: "#fff2a6", rows: ["..X..", ".XXX.", "XXXXX", ".XXX.", "..X.."] },
  zzz: { color: "#cdd8ff", rows: ["XXXX", "..X.", ".X..", "XXXX"] },
} as const;
export type PopKind = keyof typeof BITMAPS;

/** Pixel sprites (hearts, notes, stars) that float up and fade. */
export class Pops {
  readonly group = new THREE.Group();
  private textures = new Map<PopKind, THREE.CanvasTexture>();
  private pool: { sprite: THREE.Sprite; t: number; vx: number }[] = [];

  constructor(kit: Kit) {
    for (const [k, b] of Object.entries(BITMAPS)) this.textures.set(k as PopKind, kit.own(bitmapTexture([...b.rows], b.color)));
    for (let i = 0; i < 12; i++) {
      const sprite = onFx(new THREE.Sprite(kit.own(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false }))));
      sprite.visible = false;
      sprite.renderOrder = 10;
      this.group.add(sprite);
      this.pool.push({ sprite, t: 1, vx: 0 });
    }
  }

  /** `unit` is world units per screen pixel, so a sprite pixel lands on whole screen pixels. */
  spawn(kind: PopKind, x: number, y: number, z: number, unit: number) {
    const p = this.pool.find((q) => q.t >= 1) ?? this.pool[0];
    const tex = this.textures.get(kind)!;
    p.sprite.material.map = tex;
    p.sprite.material.needsUpdate = true;
    p.sprite.scale.set(tex.image.width * unit, tex.image.height * unit, 1);
    p.sprite.position.set(x, y, z);
    p.sprite.visible = true;
    p.t = 0;
    p.vx = (Math.random() - 0.5) * 0.5;
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (p.t >= 1) continue;
      p.t = Math.min(1, p.t + dt / 1.2);
      p.sprite.position.y += dt * 0.9;
      p.sprite.position.x += p.vx * dt;
      p.sprite.material.opacity = p.t < 0.6 ? 1 : 1 - (p.t - 0.6) / 0.4;
      if (p.t >= 1) p.sprite.visible = false;
    }
  }
}

/* ----------------------------------------------------------- ripples */

export class Ripples {
  readonly group = new THREE.Group();
  private pool: { mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t: number; size: number }[] = [];

  constructor(kit: Kit) {
    const geo = kit.own(new THREE.RingGeometry(0.84, 1, 22));
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const mesh = onFx(new THREE.Mesh(geo, kit.own(new THREE.MeshBasicMaterial({ color: "#dff3ff", transparent: true, depthWrite: false }))));
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({ mesh, t: 1, size: 1 });
    }
  }

  spawn(x: number, y: number, z: number, size = 0.6) {
    const p = this.pool.find((q) => q.t >= 1) ?? this.pool[0];
    p.mesh.position.set(x, y, z);
    p.mesh.visible = true;
    p.t = 0;
    p.size = size;
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (p.t >= 1) continue;
      p.t = Math.min(1, p.t + dt / 1.0);
      p.mesh.scale.setScalar(0.05 + (1 - (1 - p.t) ** 2) * p.size);
      p.mesh.material.opacity = (1 - p.t) * 0.75;
      if (p.t >= 1) p.mesh.visible = false;
    }
  }
}

/* ------------------------------------------------------------- leaves */

/** Leaves that let go, drift down and settle on the grass. */
export class Leaves {
  readonly mesh: THREE.InstancedMesh;
  private n = 50;
  private alive = new Uint8Array(this.n);
  private p = new Float32Array(this.n * 3);
  private v = new Float32Array(this.n * 3);
  private spin = new Float32Array(this.n);
  private rest = new Float32Array(this.n);
  private next = 0;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3();
  private pos = new THREE.Vector3();

  constructor(
    kit: Kit,
    colors: THREE.Color[],
    private layout: Layout,
  ) {
    this.mesh = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff", { rough: 0.8 }), this.n);
    for (let i = 0; i < this.n; i++) {
      this.mesh.setColorAt(i, colors[2 + (i % 4)]);
      this.mesh.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
    }
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  drop(x: number, y: number, z: number) {
    const i = this.next++ % this.n;
    this.alive[i] = 1;
    this.p.set([x, y, z], i * 3);
    this.v.set([(Math.random() - 0.5) * 0.8, -0.2 - Math.random() * 0.4, (Math.random() - 0.5) * 0.8], i * 3);
    this.spin[i] = Math.random() * 6;
    this.rest[i] = 0;
  }

  update(dt: number, t: number, wind: number) {
    const H = this.layout.half;
    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i]) continue;
      const k = i * 3;
      const floor = groundY(this.layout, this.p[k], this.p[k + 2]) + 0.03;
      if (this.p[k + 1] > floor) {
        this.v[k + 1] = Math.max(-1.1, this.v[k + 1] - 1.4 * dt);
        this.p[k] += (this.v[k] + Math.sin(t * 3 + i) * 0.6 + wind * 0.4) * dt;
        this.p[k + 1] += this.v[k + 1] * dt;
        this.p[k + 2] += (this.v[k + 2] + Math.cos(t * 2.5 + i) * 0.5) * dt;
        this.spin[i] += dt * 5;
      } else {
        this.p[k + 1] = floor;
        this.rest[i] += dt;
      }
      const fade = this.rest[i] > 5 ? Math.max(0, 1 - (this.rest[i] - 5) / 1.5) : 1;
      if (fade === 0 || Math.abs(this.p[k]) > H || Math.abs(this.p[k + 2]) > H) {
        this.alive[i] = 0;
        this.mesh.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
        continue;
      }
      const size = 0.13 * fade;
      const flat = this.rest[i] > 0 ? 0 : 1;
      this.m4.compose(
        this.pos.set(this.p[k], this.p[k + 1], this.p[k + 2]),
        this.q.setFromEuler(this.e.set(this.spin[i] * flat, this.spin[i] * 0.7, Math.sin(this.spin[i]) * flat)),
        this.s.set(size, size * 0.35, size),
      );
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ---------------------------------------------------------- fireflies */

/** Blinking pixels that come out after dark, gathered around `anchors` ([x, z, radius]). */
export class Fireflies {
  readonly points: THREE.Points;
  private base: Float32Array;
  private colors: Float32Array;
  private n: number;

  constructor(kit: Kit, anchors: [number, number, number][], n = 30) {
    this.n = n;
    this.base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const [ax, az, r] = anchors[i % anchors.length];
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * r;
      this.base.set([ax + Math.cos(a) * d, 0.4 + Math.random() * 1.6, az + Math.sin(a) * d], i * 3);
    }
    const geo = kit.own(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(this.base.slice(), 3));
    this.colors = new Float32Array(n * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    this.points = onFx(
      new THREE.Points(
        geo,
        kit.own(new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
      ),
    );
    this.points.frustumCulled = false;
  }

  update(t: number, night: number) {
    this.points.visible = night > 0.05;
    if (!this.points.visible) return;
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3;
      pos.setXYZ(i, this.base[k] + Math.sin(t * 0.4 + i * 1.7) * 0.5, this.base[k + 1] + Math.sin(t * 0.9 + i) * 0.3, this.base[k + 2] + Math.cos(t * 0.35 + i * 2.3) * 0.5);
      const b = Math.max(0, Math.sin(t * (0.8 + (i % 5) * 0.3) + i * 4)) ** 3 * night * 3;
      this.colors[k] = b;
      this.colors[k + 1] = b * 0.95;
      this.colors[k + 2] = b * 0.45;
    }
    pos.needsUpdate = true;
    (this.points.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
}

/* --------------------------------------------------------------- fish */

const FISH_COLORS = ["#f08a2c", "#f4f1e8", "#e8433a"];

/** Koi that leap out of the water where you click. */
export class Fish {
  readonly group = new THREE.Group();
  private pool: { g: THREE.Group; t: number; a: THREE.Vector3; b: THREE.Vector3 }[] = [];

  constructor(
    kit: Kit,
    private layout: Layout,
  ) {
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      kit.box(0.3, 0.13, 0.11, kit.std(FISH_COLORS[i % 3], { rough: 0.4 }), 0, 0, 0, g);
      kit.box(0.1, 0.16, 0.04, kit.std("#f4b25a"), -0.19, 0, 0, g);
      kit.box(0.09, 0.05, 0.12, kit.std("#c84a2a"), 0.04, 0.07, 0, g);
      g.visible = false;
      g.traverse((o) => (o.castShadow = true));
      this.group.add(g);
      this.pool.push({ g, t: 1, a: new THREE.Vector3(), b: new THREE.Vector3() });
    }
  }

  /** Returns false if every fish is already in the air. */
  jump(x: number, z: number, splash: (x: number, z: number, size: number) => void) {
    const f = this.pool.find((p) => p.t >= 1);
    if (!f) return false;
    const a = Math.random() * Math.PI * 2;
    const len = 0.7 + Math.random() * 0.6;
    let bx = x + Math.cos(a) * len;
    let bz = z + Math.sin(a) * len;
    if (!inWater(this.layout, bx, bz, -0.15)) {
      bx = x - Math.cos(a) * len;
      bz = z - Math.sin(a) * len;
      if (!inWater(this.layout, bx, bz, -0.15)) [bx, bz] = [x, z];
    }
    f.a.set(x, 0, z);
    f.b.set(bx, 0, bz);
    f.g.rotation.y = -Math.atan2(bz - z, bx - x);
    f.t = 0;
    f.g.visible = true;
    splash(x, z, 0.5);
    f.g.userData.land = () => splash(bx, bz, 0.4);
    return true;
  }

  update(dt: number) {
    for (const f of this.pool) {
      if (f.t >= 1) continue;
      f.t = Math.min(1, f.t + dt / 0.8);
      f.g.position.lerpVectors(f.a, f.b, f.t);
      f.g.position.y = Math.sin(Math.PI * f.t) * 1.0;
      f.g.rotation.z = (0.5 - f.t) * 2.4;
      if (f.t >= 1) {
        f.g.visible = false;
        (f.g.userData.land as () => void)?.();
      }
    }
  }
}

/* ------------------------------------------------------------- garden */

type Plant = { group: THREE.Group; t: number; bounce: number };

const FLOWER_COLORS = ["#e8433a", "#f6c445", "#f4f1e8", "#c98de8", "#ff8fb0", "#5b8ff0"];

/** Things you plant. They grow in with a little overshoot. */
export class Garden {
  readonly group = new THREE.Group();
  private plants: Plant[] = [];
  private stem: THREE.MeshStandardMaterial;

  constructor(
    private kit: Kit,
    private pickables: THREE.Object3D[],
  ) {
    this.stem = kit.std("#4f8a2e");
  }

  plant(x: number, z: number) {
    const k = this.kit;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.random() * Math.PI;
    const roll = Math.random();
    if (roll < 0.62) {
      const h = 0.35 + Math.random() * 0.35;
      const color = k.std(FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)], { rough: 0.6 });
      k.box(0.035, h, 0.035, this.stem, 0, h / 2, 0, g);
      k.box(0.14, 0.04, 0.06, this.stem, 0.06, h * 0.45, 0, g).rotation.z = 0.5;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        k.box(0.09, 0.05, 0.09, color, Math.cos(a) * 0.07, h, Math.sin(a) * 0.07, g);
      }
      k.box(0.07, 0.07, 0.07, k.std("#f6d04a"), 0, h + 0.02, 0, g);
    } else if (roll < 0.82) {
      const red = Math.random() < 0.6;
      k.box(0.08, 0.16, 0.08, k.std("#efe6d2"), 0, 0.08, 0, g);
      k.box(0.26, 0.09, 0.26, k.std(red ? "#c8392b" : "#a8743f"), 0, 0.2, 0, g);
      if (red)
        for (const [dx, dz] of [
          [0.06, 0.05],
          [-0.07, -0.02],
          [0.0, -0.08],
        ])
          k.box(0.04, 0.02, 0.04, k.std("#f7f0e3"), dx, 0.25, dz, g);
    } else {
      const h = 0.9 + Math.random() * 0.4;
      k.box(0.05, h, 0.05, this.stem, 0, h / 2, 0, g);
      k.box(0.18, 0.05, 0.08, this.stem, -0.08, h * 0.5, 0, g).rotation.z = -0.5;
      k.box(0.32, 0.32, 0.06, k.std("#f3c02c"), 0, h, 0.04, g);
      k.box(0.16, 0.16, 0.07, k.std("#6b3f1f"), 0, h, 0.05, g);
    }
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.userData.kind = "flower";
        o.userData.plant = g;
        this.pickables.push(o);
      }
    });
    g.scale.setScalar(0.001);
    this.group.add(g);
    this.plants.push({ group: g, t: 0, bounce: 0 });

    if (this.plants.length > 70) {
      const old = this.plants.shift()!;
      this.group.remove(old.group);
      old.group.traverse((o) => {
        const i = this.pickables.indexOf(o);
        if (i >= 0) this.pickables.splice(i, 1);
      });
    }
  }

  bounce(group: THREE.Object3D) {
    const p = this.plants.find((q) => q.group === group);
    if (p) p.bounce = 1;
  }

  update(dt: number) {
    for (const p of this.plants) {
      if (p.t < 1) p.t = Math.min(1, p.t + dt / 0.7);
      p.bounce = Math.max(0, p.bounce - dt * 1.6);
      const t = p.t;
      const grow = t >= 1 ? 1 : 1 + Math.sin(t * Math.PI * 1.4) * (1 - t) * 0.6 - (1 - t) ** 3;
      const wob = Math.sin(p.bounce * 18) * p.bounce * 0.3;
      p.group.scale.set(Math.max(0.001, grow * (1 - wob * 0.5)), Math.max(0.001, grow * (1 + wob)), Math.max(0.001, grow * (1 - wob * 0.5)));
    }
  }
}

/* ------------------------------------------------------------- sparks */

/** Embers that rise from a fire, drift and wink out. */
export class Sparks {
  readonly points: THREE.Points;
  private n = 90;
  private p = new Float32Array(this.n * 3);
  private v = new Float32Array(this.n * 3);
  private life = new Float32Array(this.n);
  private colors = new Float32Array(this.n * 3);
  private next = 0;

  constructor(
    kit: Kit,
    private x: number,
    private z: number,
  ) {
    const geo = kit.own(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    this.points = onFx(
      new THREE.Points(geo, kit.own(new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))),
    );
    this.points.frustumCulled = false;
  }

  emit(count: number, power = 1) {
    for (let k = 0; k < count; k++) {
      const i = this.next++ % this.n;
      this.p.set([this.x + (Math.random() - 0.5) * 0.4, 0.4, this.z + (Math.random() - 0.5) * 0.4], i * 3);
      this.v.set([(Math.random() - 0.5) * 0.8 * power, (1.2 + Math.random() * 1.6) * power, (Math.random() - 0.5) * 0.8 * power], i * 3);
      this.life[i] = 1;
    }
  }

  update(dt: number, t: number) {
    for (let i = 0; i < this.n; i++) {
      const k = i * 3;
      if (this.life[i] <= 0) {
        this.colors[k] = this.colors[k + 1] = this.colors[k + 2] = 0;
        continue;
      }
      this.life[i] -= dt / 1.6;
      this.p[k] += (this.v[k] + Math.sin(t * 4 + i) * 0.3) * dt;
      this.p[k + 1] += this.v[k + 1] * dt;
      this.p[k + 2] += this.v[k + 2] * dt;
      this.v[k + 1] *= 1 - dt * 0.6;
      const b = Math.max(0, this.life[i]) * (0.7 + 0.3 * Math.sin(t * 30 + i));
      this.colors[k] = 2.2 * b;
      this.colors[k + 1] = 1.0 * b * b;
      this.colors[k + 2] = 0.25 * b * b * b;
    }
    const g = this.points.geometry;
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
}

/* ---------------------------------------------------- the tile cursor */

/** A square marker that follows the pointer over the ground. */
export class Cursor {
  readonly mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;

  constructor(
    kit: Kit,
    private layout: Layout,
  ) {
    const geo = kit.own(new THREE.RingGeometry(0.3, 0.4, 4, 1));
    geo.rotateZ(Math.PI / 4);
    geo.rotateX(-Math.PI / 2);
    this.mesh = onFx(new THREE.Mesh(geo, kit.own(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false }))));
    this.mesh.visible = false;
  }

  show(x: number, z: number, color: string, t: number) {
    const snap = (v: number) => Math.round(v * 4) / 4;
    this.mesh.position.set(snap(x), groundY(this.layout, x, z) + 0.03, snap(z));
    this.mesh.material.color.set(color);
    this.mesh.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
    this.mesh.visible = true;
  }

  hide() {
    this.mesh.visible = false;
  }
}

