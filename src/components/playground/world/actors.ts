import * as THREE from "three";
import { angleDelta, type Kit } from "./kit";
import { groundY, type Layout, resolveSpot } from "./layout";
import type { Kind } from "./parts";

const tagAll = (g: THREE.Object3D, kind: Kind, list: THREE.Object3D[]) =>
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.userData.kind = kind;
      o.castShadow = true;
      o.receiveShadow = true;
      list.push(o);
    }
  });

/* ------------------------------------------------------------------ me */

/** A small person in an orange hoodie who walks where you send them. */
export class Walker {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private legs: THREE.Group[] = [];
  private arms: THREE.Group[] = [];
  private head = new THREE.Group();
  private eyes: THREE.Mesh[] = [];

  x: number;
  z: number;
  private y = 0;
  yaw = 0.5;
  private target: { x: number; z: number } | null = null;
  private moving = 0;
  private phase = 0;
  private hop = 0;
  private vy = 0;
  private waveT = 0;
  private blink = 2;

  constructor(
    kit: Kit,
    pickables: THREE.Object3D[],
    private layout: Layout,
    start: { x: number; z: number; yaw?: number },
  ) {
    this.x = start.x;
    this.z = start.z;
    this.yaw = start.yaw ?? 0.5;
    const hoodie = kit.std("#e2531d", { rough: 0.85 });
    const jeans = kit.std("#2c3752");
    const skin = kit.std("#e8b48e");
    const hair = kit.std("#231c1a");
    const shoe = kit.std("#efece4");

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.11, 0.5, 0);
      kit.box(0.15, 0.44, 0.16, jeans, 0, -0.22, 0, leg);
      kit.box(0.16, 0.08, 0.25, shoe, 0, -0.46, 0.03, leg);
      this.body.add(leg);
      this.legs.push(leg);

      const arm = new THREE.Group();
      arm.position.set(side * 0.3, 0.96, 0);
      kit.box(0.12, 0.4, 0.14, hoodie, 0, -0.19, 0, arm);
      kit.box(0.1, 0.1, 0.1, skin, 0, -0.43, 0, arm);
      this.body.add(arm);
      this.arms.push(arm);
    }
    kit.box(0.48, 0.5, 0.3, hoodie, 0, 0.75, 0, this.body);
    kit.box(0.4, 0.14, 0.1, kit.std("#c4441a"), 0, 0.98, -0.16, this.body);
    kit.box(0.34, 0.38, 0.14, kit.std("#3f4d36"), 0, 0.76, -0.22, this.body);

    this.head.position.y = 1.0;
    kit.box(0.5, 0.46, 0.44, skin, 0, 0.23, 0, this.head);
    kit.box(0.54, 0.14, 0.48, hair, 0, 0.47, -0.01, this.head);
    kit.box(0.54, 0.4, 0.12, hair, 0, 0.3, -0.19, this.head);
    kit.box(0.06, 0.3, 0.4, hair, -0.26, 0.3, -0.02, this.head);
    kit.box(0.06, 0.3, 0.4, hair, 0.26, 0.3, -0.02, this.head);
    kit.box(0.46, 0.08, 0.06, hair, 0.03, 0.41, 0.21, this.head);
    const eye = kit.std("#17161b");
    for (const side of [-1, 1]) {
      this.eyes.push(kit.box(0.06, 0.09, 0.02, eye, side * 0.11, 0.24, 0.222, this.head));
      kit.box(0.07, 0.035, 0.02, kit.std("#f09a8a"), side * 0.17, 0.15, 0.222, this.head);
    }
    this.body.add(this.head);
    this.group.add(this.body);
    tagAll(this.group, "me", pickables);
  }

  walkTo(x: number, z: number) {
    this.target = resolveSpot(this.layout, x, z);
  }

  /** Steps out of a band of z (a railway) if standing in it. */
  leaveBand(z0: number, z1: number) {
    if (this.z > z0 - 0.3 && this.z < z1 + 0.3) this.walkTo(this.x, this.z < (z0 + z1) / 2 ? z0 - 0.6 : z1 + 0.6);
  }

  jump() {
    if (this.hop <= 0.001) this.vy = 5.2;
  }

  wave() {
    this.waveT = 1.4;
  }

  get headY() {
    return this.y + this.hop + 2.0;
  }

  update(dt: number, t: number) {
    let vx = 0;
    let vz = 0;
    if (this.target) {
      const dx = this.target.x - this.x;
      const dz = this.target.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) this.target = null;
      else {
        vx = dx / d;
        vz = dz / d;
        // Lean away from things in the way.
        for (const o of this.layout.obstacles) {
          const ox = this.x - o.x;
          const oz = this.z - o.z;
          const od = Math.hypot(ox, oz);
          const reach = o.r + 0.75;
          if (od < reach && od > 1e-3) {
            const w = (reach - od) / reach;
            vx += (ox / od) * w * 1.3 - (oz / od) * w * 0.6;
            vz += (oz / od) * w * 1.3 + (ox / od) * w * 0.6;
          }
        }
        const l = Math.hypot(vx, vz) || 1;
        const slow = d < 0.5 ? d / 0.5 + 0.2 : 1;
        vx = (vx / l) * slow;
        vz = (vz / l) * slow;
      }
    }

    this.x += vx * 2.1 * dt;
    this.z += vz * 2.1 * dt;
    const p = resolveSpot(this.layout, this.x, this.z, 0.25);
    this.x = p.x;
    this.z = p.z;

    const moving = Math.hypot(vx, vz);
    this.moving += (Math.min(1, moving) - this.moving) * Math.min(1, dt * 10);
    if (moving > 0.05) this.yaw += angleDelta(this.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 10);
    this.y += (groundY(this.layout, this.x, this.z) - this.y) * Math.min(1, dt * 14);

    this.vy -= 16 * dt;
    this.hop = Math.max(0, this.hop + this.vy * dt);
    if (this.hop === 0) this.vy = Math.max(0, this.vy);

    this.phase += dt * 10 * this.moving;
    const swing = Math.sin(this.phase) * 0.75 * this.moving;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.x = -swing * 0.8;
    this.arms[1].rotation.x = swing * 0.8;
    if (this.waveT > 0) {
      this.waveT -= dt;
      this.arms[0].rotation.z = -2.7 + Math.sin(t * 16) * 0.35;
      this.arms[0].rotation.x = 0;
    } else this.arms[0].rotation.z *= 0.85;

    this.blink -= dt;
    for (const e of this.eyes) e.scale.y = this.blink < 0.12 ? 0.02 : 0.09;
    if (this.blink < 0) this.blink = 2 + Math.random() * 3.5;

    this.head.rotation.z = Math.sin(t * 1.3) * 0.04 * (1 - this.moving);
    this.body.position.y = Math.abs(Math.sin(this.phase)) * 0.05 * this.moving + Math.sin(t * 2.2) * 0.006;
    const squash = this.hop > 0 ? 1.04 : 1;
    this.body.scale.set(1.2 / squash, 1.2 * squash, 1.2 / squash);
    this.group.position.set(this.x, this.y + this.hop, this.z);
    this.group.rotation.y = this.yaw;
  }
}

/* ----------------------------------------------------------------- cat */

/** A black cat. Wanders, naps at night, and trots over to things. */
export class Cat {
  readonly group = new THREE.Group();
  private tail = new THREE.Group();
  private headG = new THREE.Group();
  x: number;
  z: number;
  private y = 0;
  private yaw = 0.6;
  private target: { x: number; z: number } | null = null;
  private idle = 2;
  private step = 0;
  asleep = false;

  constructor(
    kit: Kit,
    pickables: THREE.Object3D[],
    private layout: Layout,
    start: { x: number; z: number },
  ) {
    this.x = start.x;
    this.z = start.z;
    this.group.scale.setScalar(1.25);
    const fur = kit.std("#1f1d22", { rough: 0.7 });
    kit.box(0.24, 0.28, 0.34, fur, 0, 0.14, 0, this.group);
    this.headG.position.set(0, 0.34, 0.12);
    kit.box(0.24, 0.19, 0.2, fur, 0, 0, 0, this.headG);
    const ear = kit.own(new THREE.ConeGeometry(0.05, 0.1, 4));
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(ear, fur);
      m.position.set(side * 0.075, 0.13, -0.01);
      this.headG.add(m);
      kit.box(0.04, 0.035, 0.01, kit.glow("#f2d35b"), side * 0.06, 0.01, 0.102, this.headG);
    }
    this.group.add(this.headG);
    this.tail.position.set(0, 0.06, -0.17);
    kit.box(0.05, 0.05, 0.26, fur, 0, 0, -0.12, this.tail);
    kit.box(0.05, 0.2, 0.05, fur, 0, 0.09, -0.25, this.tail);
    this.group.add(this.tail);
    tagAll(this.group, "cat", pickables);
  }

  /** Trots to just short of (x, z). */
  visit(x: number, z: number) {
    const dx = this.x - x;
    const dz = this.z - z;
    const d = Math.hypot(dx, dz) || 1;
    this.target = resolveSpot(this.layout, x + (dx / d) * 0.45, z + (dz / d) * 0.45, 0.25);
    this.asleep = false;
    this.idle = 5 + Math.random() * 4;
  }

  update(dt: number, t: number, night: number) {
    if (!this.target) {
      this.idle -= dt;
      if (this.idle < 0) {
        this.asleep = night > 0.6 && Math.random() < 0.7;
        if (!this.asleep) {
          const a = Math.random() * Math.PI * 2;
          this.target = resolveSpot(this.layout, this.x + Math.cos(a) * 1.8, this.z + Math.sin(a) * 1.8, 0.3);
        }
        this.idle = 4 + Math.random() * 6;
      }
    } else {
      const dx = this.target.x - this.x;
      const dz = this.target.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) this.target = null;
      else {
        const sp = Math.min(d, 1.6 * dt);
        const p = resolveSpot(this.layout, this.x + (dx / d) * sp, this.z + (dz / d) * sp, 0.25);
        this.x = p.x;
        this.z = p.z;
        this.step += dt * 14;
        this.yaw += angleDelta(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
      }
    }
    this.y += (groundY(this.layout, this.x, this.z) - this.y) * Math.min(1, dt * 12);
    this.group.position.set(this.x, this.y + (this.target ? Math.abs(Math.sin(this.step)) * 0.04 : 0), this.z);
    this.group.rotation.y = this.yaw;
    this.tail.rotation.y = Math.sin(t * (this.asleep ? 0.8 : 2.4)) * 0.5;
    this.headG.rotation.x = this.asleep ? 0.5 : Math.sin(t * 0.7) * 0.08;
  }
}

/* --------------------------------------------------------------- train */

/** A two-tone railcar that crosses the island every so often. */
export class Train {
  readonly group = new THREE.Group();
  private windows: THREE.MeshBasicMaterial;
  private lights: THREE.MeshBasicMaterial;
  x = -99;
  dir = 1;
  running = false;

  constructor(
    kit: Kit,
    pickables: THREE.Object3D[],
    private half: number,
    trackZ: number,
  ) {
    const g = this.group;
    const y0 = 0.38;
    const dark = kit.std("#25272b", { metal: 0.4, rough: 0.5 });
    const wheelGeo = kit.own(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 8));
    for (const bx of [-1.3, 1.3]) {
      kit.box(0.95, 0.2, 1.0, dark, bx, y0 + 0.14, 0, g);
      for (const wx of [-0.3, 0.3])
        for (const wz of [-0.5, 0.5]) {
          const wheel = new THREE.Mesh(wheelGeo, dark);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(bx + wx, y0 + 0.12, wz);
          g.add(wheel);
        }
    }
    kit.box(3.9, 0.16, 1.1, dark, 0, y0 + 0.32, 0, g);
    kit.box(4.0, 0.62, 1.26, kit.std("#dccfae", { rough: 0.6 }), 0, y0 + 0.71, 0, g);
    kit.box(4.01, 0.07, 1.27, kit.std("#e2531d"), 0, y0 + 1.05, 0, g);
    kit.box(4.0, 0.6, 1.26, kit.std("#3d6b69", { rough: 0.6 }), 0, y0 + 1.38, 0, g);
    kit.box(4.1, 0.12, 1.32, kit.std("#8a8781", { metal: 0.3, rough: 0.5 }), 0, y0 + 1.74, 0, g);
    kit.box(0.8, 0.14, 0.66, kit.std("#6f6d68"), -0.7, y0 + 1.86, 0, g);
    const panto = kit.std("#2a2b2e");
    kit.box(0.04, 0.46, 0.04, panto, 0.8, y0 + 2.03, 0, g).rotation.z = 0.6;
    kit.box(0.04, 0.46, 0.04, panto, 1.04, y0 + 2.03, 0, g).rotation.z = -0.6;
    kit.box(0.56, 0.03, 0.46, panto, 0.92, y0 + 2.24, 0, g);
    this.windows = kit.glow("#2b3742");
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1]) kit.box(0.56, 0.34, 0.02, this.windows, -1.35 + i * 0.9, y0 + 1.4, side * 0.635, g);
    for (const end of [-1, 1]) kit.box(0.02, 0.34, 0.9, this.windows, end * 2.005, y0 + 1.4, 0, g);
    this.lights = kit.glow("#fff1c4");
    for (const end of [-1, 1]) for (const side of [-1, 1]) kit.box(0.02, 0.1, 0.16, this.lights, end * 2.01, y0 + 0.74, side * 0.4, g);
    g.position.set(this.x, 0, trackZ);
    g.visible = false;
    tagAll(g, "train", pickables);
  }

  call() {
    if (this.running) return false;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.x = -this.dir * (this.half + 3.5);
    this.running = true;
    this.group.visible = true;
    return true;
  }

  update(dt: number, night: number) {
    const lit = night > 0.3;
    this.windows.color.setRGB(lit ? 1.9 : 0.17, lit ? 1.5 : 0.2, lit ? 0.75 : 0.25);
    this.lights.color.setRGB(1.6, 1.45, 1.1).multiplyScalar(0.6 + night * 1.4);
    if (!this.running) return;
    this.x += this.dir * 6.5 * dt;
    this.group.position.x = this.x;
    this.group.rotation.y = this.dir > 0 ? 0 : Math.PI;
    if (Math.abs(this.x) > this.half + 4) {
      this.running = false;
      this.group.visible = false;
    }
  }
}
