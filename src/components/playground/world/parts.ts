import * as THREE from "three";
import { fbm, type Kit, smooth } from "./kit";
import { type Ellipse, groundY, inRect, inWater, type Layout, type Rect } from "./layout";
import { FX_LAYER } from "./pipeline";

export type Kind = "ground" | "water" | "tree" | "bush" | "prop" | "me" | "cat" | "flower" | "train" | "fire";

/** What every part builder needs: the toolbox, where to put things, and the island's layout. */
export type Builder = {
  kit: Kit;
  root: THREE.Group;
  layout: Layout;
  rand: () => number;
  pickables: THREE.Object3D[];
};

export function tag<T extends THREE.Object3D>(b: Builder, o: T, kind: Kind) {
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh || (m as THREE.InstancedMesh).isInstancedMesh) {
      m.userData.kind = kind;
      b.pickables.push(m);
    }
  });
  return o;
}

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();
const s = new THREE.Vector3();
const c = new THREE.Color();

export const LEAF_RAMP = ["#22421e", "#2c5525", "#3a682c", "#4b7c33", "#64953c", "#86ad4c"].map((x) => new THREE.Color(x));

/* -------------------------------------------------------------- island */

const G1 = new THREE.Color("#3f5f27");
const G2 = new THREE.Color("#6c8a37");
const DRY = new THREE.Color("#a39553");

/** The grass top, painted per vertex, on layers of soil and stone. */
export function island(b: Builder, paint?: (x: number, z: number, col: THREE.Color) => void) {
  const { kit, root, rand } = b;
  const H = b.layout.half;
  const S = H * 2;
  const seg = Math.round(S * 5);
  const geo = kit.own(new THREE.PlaneGeometry(S, S, seg, seg));
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    c.copy(G1).lerp(G2, fbm(x * 0.32, z * 0.32));
    c.lerp(DRY, smooth(0.5, 0.85, fbm(x * 0.45 + 9, z * 0.45 - 4)) * 0.5);
    paint?.(x, z, c);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const ground = new THREE.Mesh(geo, kit.own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  ground.receiveShadow = true;
  root.add(tag(b, ground, "ground"));

  kit.box(S, 0.1, S, kit.std("#4d6b2c"), 0, -0.05, 0, root);
  kit.box(S, 0.5, S, kit.std("#46331f"), 0, -0.35, 0, root);
  kit.box(S - 0.2, 0.7, S - 0.2, kit.std("#5c442d"), 0, -0.95, 0, root);
  kit.box(S - 0.5, 0.6, S - 0.5, kit.std("#5a585e"), 0, -1.6, 0, root);
  kit.box(S - 1.3, 0.45, S - 1.3, kit.std("#46444b"), 0, -2.12, 0, root);
  kit.box(S - 2.8, 0.35, S - 3.1, kit.std("#3b3a40"), 0.3, -2.5, -0.2, root);

  const n = Math.round(S * 10);
  const bits = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff"), n);
  const stone = ["#6d6a70", "#7f7a72", "#4a3726", "#3a2a1c"].map((x) => new THREE.Color(x));
  for (let i = 0; i < n; i++) {
    const side = i % 4;
    const along = (rand() * 2 - 1) * (H - 0.4);
    const y = -0.2 - rand() * 1.9;
    const w = H - (y < -1.3 ? 0.25 : 0.1) + 0.02;
    const [x, z] = side === 0 ? [w, along] : side === 1 ? [-w, along] : side === 2 ? [along, w] : [along, -w];
    const size = 0.12 + rand() * 0.3;
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4)), s.set(size * (1 + rand()), size, size * (1 + rand())));
    bits.setMatrixAt(i, m4);
    bits.setColorAt(i, stone[y > -1.2 ? 2 + (i % 2) : i % 2]);
  }
  root.add(bits);
  return ground;
}

/* --------------------------------------------------------------- grass */

export type Grass = {
  mesh: THREE.InstancedMesh;
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  h: Float32Array;
  yaw: Float32Array;
  lean: Float32Array;
  phase: Float32Array;
};

const GREENS = ["#4c7a2c", "#6a9636", "#86a845"].map((x) => new THREE.Color(x));
const STRAW = new THREE.Color("#c4b468");

/** Instanced blades, placed where `want` says, and animated by the engine. */
export function grass(b: Builder, count: number, want: (x: number, z: number) => number, height: (x: number, z: number) => number) {
  const { kit, layout, rand } = b;
  const blade = kit.own(new THREE.BoxGeometry(0.05, 1, 0.05));
  blade.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(blade, kit.std("#ffffff", { rough: 0.85 }), count);
  const g: Grass = {
    mesh,
    count: 0,
    x: new Float32Array(count),
    y: new Float32Array(count),
    z: new Float32Array(count),
    h: new Float32Array(count),
    yaw: new Float32Array(count),
    lean: new Float32Array(count),
    phase: new Float32Array(count),
  };
  const H = layout.half - 0.08;
  let n = 0;
  for (let guard = 0; n < count && guard < count * 40; guard++) {
    const x = (rand() * 2 - 1) * H;
    const z = (rand() * 2 - 1) * H;
    const raised = layout.raised.find((r) => inRect(r, x, z));
    if (raised && rand() > 0.04) continue;
    if (inWater(layout, x, z, -0.05)) continue;
    if (layout.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r * 0.7)) continue;
    if (rand() > want(x, z)) continue;
    g.x[n] = x;
    g.z[n] = z;
    g.y[n] = groundY(layout, x, z);
    g.h[n] = height(x, z) * (0.75 + rand() * 0.5) * (raised ? 0.5 : 1);
    g.yaw[n] = rand() * Math.PI;
    g.lean[n] = (rand() - 0.5) * 0.35;
    g.phase[n] = rand() * Math.PI * 2;
    c.copy(GREENS[Math.floor(rand() * 3)]).lerp(STRAW, smooth(0.45, 0.9, fbm(x * 0.5 + 9, z * 0.5 - 4)) * 0.7 + rand() * 0.15);
    mesh.setColorAt(n, c);
    n++;
  }
  g.count = n;
  mesh.count = n;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  b.root.add(mesh);
  return g;
}

/** Little flower heads already growing in the grass. */
export function wildflowers(b: Builder, count: number) {
  const { kit, layout, rand } = b;
  const mesh = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff"), count);
  const cols = ["#f4f1e6", "#f3cf4a", "#b98ce0", "#ef8aa6"].map((x) => new THREE.Color(x));
  let n = 0;
  for (let i = 0; i < count * 12 && n < count; i++) {
    const x = (rand() * 2 - 1) * (layout.half - 0.3);
    const z = (rand() * 2 - 1) * (layout.half - 0.3);
    if (layout.raised.some((r) => inRect(r, x, z, 0.1)) || inWater(layout, x, z, 0.1) || fbm(x * 0.4, z * 0.4) < 0.42) continue;
    m4.compose(v.set(x, 0.28 + rand() * 0.18, z), q.identity(), s.set(0.09, 0.07, 0.09));
    mesh.setMatrixAt(n, m4);
    mesh.setColorAt(n, cols[n % 4]);
    n++;
  }
  mesh.count = n;
  mesh.castShadow = true;
  b.root.add(mesh);
}

/* --------------------------------------------------------------- trees */

type Cluster = [x: number, y: number, z: number, rx: number, ry: number, rz: number, weight: number];

function leafCloud(b: Builder, clusters: Cluster[], count: number, size: number, ramp = LEAF_RAMP) {
  const { kit, rand } = b;
  const mesh = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff", { rough: 0.8 }), count);
  for (let i = 0; i < count; i++) {
    let pick = rand();
    let k = 0;
    while (k < clusters.length - 1 && pick > clusters[k][6]) {
      pick -= clusters[k][6];
      k++;
    }
    const [cx, cy, cz, rx, ry, rz] = clusters[k];
    let ux = 0;
    let uy = 0;
    let uz = 0;
    do {
      ux = rand() * 2 - 1;
      uy = rand() * 2 - 1;
      uz = rand() * 2 - 1;
    } while (ux * ux + uy * uy + uz * uz > 1);
    const out = Math.sqrt(ux * ux + uy * uy + uz * uz);
    const sz = size * (0.8 + rand() * 0.5);
    m4.compose(v.set(cx + ux * rx, cy + uy * ry, cz + uz * rz), q.setFromEuler(e.set(rand() * 3, rand() * 3, rand() * 3)), s.set(sz, sz * 0.8, sz));
    mesh.setMatrixAt(i, m4);
    const shade = Math.round((uy + 1) * 1.3 + out * 1.6 + rand() * 1.4 - 0.6);
    mesh.setColorAt(i, ramp[Math.max(0, Math.min(ramp.length - 1, shade))]);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A broad leafy tree. Returns the canopy, which sways about the trunk top. */
export function tree(b: Builder, x: number, z: number, k = 1, vines = true) {
  const { kit, root, rand } = b;
  const bark = kit.std("#5a3f2c", { flat: true });
  const trunk = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.18 * k, 0.34 * k, 3 * k, 7)), bark);
  trunk.position.set(x, 1.5 * k, z);
  trunk.castShadow = true;
  root.add(tag(b, trunk, "tree"));
  const branchGeo = kit.own(new THREE.CylinderGeometry(0.06 * k, 0.12 * k, 1.5 * k, 6));
  for (const [rz, rx, y, dx] of [
    [0.95, 0.4, 2.3, 0.45],
    [-0.8, -0.6, 2.1, -0.4],
  ]) {
    const br = new THREE.Mesh(branchGeo, bark);
    br.position.set(x + dx * k, y * k, z + rx * 0.4 * k);
    br.rotation.set(rx, 0, -rz);
    br.castShadow = true;
    root.add(tag(b, br, "tree"));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    kit.box(0.45 * k, 0.13, 0.15, bark, x + Math.cos(a) * 0.34 * k, 0.05, z + Math.sin(a) * 0.34 * k, root).rotation.set(0, -a, 0.25);
  }
  const canopy = new THREE.Group();
  canopy.position.set(x, 2.7 * k, z);
  const leaves = leafCloud(
    b,
    [
      [0, 1.7 * k, 0, 1.75 * k, 1.15 * k, 1.65 * k, 0.4],
      [1.05 * k, 1.1 * k, 0.6 * k, 1.2 * k, 0.9 * k, 1.1 * k, 0.22],
      [-0.9 * k, 1.2 * k, -0.6 * k, 1.3 * k, 0.9 * k, 1.2 * k, 0.2],
      [0.2 * k, 2.4 * k, -0.3 * k, 1.0 * k, 0.7 * k, 1.0 * k, 0.18],
    ],
    Math.round(1150 * k * k),
    0.34,
  );
  canopy.add(tag(b, leaves, "tree"));
  if (vines) {
    const vine = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff", { rough: 0.8 }), 60);
    let i = 0;
    for (let n = 0; n < 6; n++) {
      const a = rand() * Math.PI * 2;
      let vx = Math.cos(a) * 1.3 * k;
      let vz = Math.sin(a) * 1.2 * k;
      let vy = 0.9 * k;
      const len = 4 + Math.floor(rand() * 6);
      for (let j = 0; j < 10; j++, i++) {
        const sz = j < len ? 0.16 + rand() * 0.08 : 0;
        m4.compose(v.set(vx, vy, vz), q.setFromEuler(e.set(rand(), rand() * 3, rand())), s.set(sz, sz, sz));
        vine.setMatrixAt(i, m4);
        vine.setColorAt(i, LEAF_RAMP[1 + (j % 2)]);
        vy -= 0.19;
        vx += (rand() - 0.5) * 0.08;
        vz += (rand() - 0.5) * 0.08;
      }
    }
    vine.castShadow = true;
    canopy.add(tag(b, vine, "tree"));
  }
  root.add(canopy);
  return canopy;
}

const PINE_RAMP = ["#173326", "#1e4030", "#28503a", "#335f43", "#45734f"].map((x) => new THREE.Color(x));

/** A tall pine made of stacked rings of needles. */
export function pine(b: Builder, x: number, z: number, h = 4) {
  const { kit, root } = b;
  const trunk = kit.box(0.22, h * 0.4, 0.22, kit.std("#4f3828"), x, h * 0.2, z, root);
  trunk.castShadow = true;
  tag(b, trunk, "tree");
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const tiers = 5;
  const clusters: Cluster[] = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const r = (1 - t) * h * 0.26 + 0.12;
    clusters.push([0, h * (0.3 + t * 0.62), 0, r, h * 0.055, r, (1 - t * 0.6) / (tiers * 0.7)]);
  }
  g.add(tag(b, leafCloud(b, clusters, Math.round(h * 110), 0.26, PINE_RAMP), "tree"));
  root.add(g);
  return g;
}

export function bush(b: Builder, x: number, z: number, r: number) {
  const { kit, root, rand } = b;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const n = Math.round(140 * r);
  const mesh = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff", { rough: 0.8 }), n);
  for (let i = 0; i < n; i++) {
    let ux = 0;
    let uy = 0;
    let uz = 0;
    do {
      ux = rand() * 2 - 1;
      uy = rand();
      uz = rand() * 2 - 1;
    } while (ux * ux + uy * uy + uz * uz > 1);
    const sz = 0.2 + rand() * 0.15;
    m4.compose(v.set(ux * r, uy * r * 0.85 + 0.1, uz * r), q.setFromEuler(e.set(rand() * 3, rand() * 3, rand() * 3)), s.set(sz, sz, sz));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, LEAF_RAMP[Math.max(0, Math.min(5, Math.round(uy * 3 + rand() * 1.5)))]);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(tag(b, mesh, "bush"));
  root.add(g);
  return g;
}

/* ------------------------------------------------------- rocks, water */

export function rock(b: Builder, x: number, z: number, k: number) {
  const { kit, root, rand } = b;
  const r = new THREE.Mesh(kit.own(new THREE.DodecahedronGeometry(0.28, 0)), kit.std(["#8a867f", "#77736c", "#9a958c"][Math.floor(rand() * 3)], { flat: true }));
  r.position.set(x, 0.08 * k, z);
  r.scale.set(k * (0.8 + rand() * 0.6), k * (0.5 + rand() * 0.4), k * (0.8 + rand() * 0.6));
  r.rotation.set(rand(), rand() * 3, rand());
  r.castShadow = true;
  r.receiveShadow = true;
  root.add(r);
  return r;
}

/** A pond with lily pads, rocks around the rim and reeds on the far side. Returns the water material. */
export function pond(b: Builder, p: Ellipse, opts: { lilies?: number; reeds?: number; rocks?: number } = {}) {
  const { kit, root, rand } = b;
  const water = kit.own(new THREE.MeshStandardMaterial({ color: "#2a6f8a", roughness: 0.08, metalness: 0.2 }));
  const geo = kit.own(new THREE.CircleGeometry(1, 26));
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, water);
  mesh.scale.set(p.rx, 1, p.rz);
  mesh.position.set(p.x, 0.015, p.z);
  mesh.receiveShadow = true;
  root.add(tag(b, mesh, "water"));

  const padGeo = kit.own(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8));
  for (let i = 0; i < (opts.lilies ?? 4); i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.3 + rand() * 0.55;
    const lily = new THREE.Mesh(padGeo, kit.std(i % 2 ? "#4f7d34" : "#5e8c3a"));
    lily.position.set(p.x + Math.cos(a) * p.rx * r, 0.03, p.z + Math.sin(a) * p.rz * r);
    lily.scale.setScalar(0.8 + rand() * 0.5);
    root.add(lily);
    if (i === 0) kit.box(0.1, 0.06, 0.1, kit.std("#f3a6c0"), lily.position.x, 0.07, lily.position.z, root);
  }
  for (let i = 0; i < (opts.rocks ?? 9); i++) {
    const a = (i / (opts.rocks ?? 9)) * Math.PI * 2 + rand() * 0.3;
    if (a > 0.6 && a < 1.6) continue;
    rock(b, p.x + Math.cos(a) * (p.rx + 0.1), p.z + Math.sin(a) * (p.rz + 0.1), 0.6 + rand() * 0.6);
  }
  const reed = kit.std("#7f9a45");
  const cattail = kit.std("#6b4a2c");
  const n = opts.reeds ?? 12;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 1.15 + (i / n) * Math.PI * 0.8;
    const x = p.x + Math.cos(a) * (p.rx - 0.1 + rand() * 0.3);
    const z = p.z + Math.sin(a) * (p.rz - 0.1 + rand() * 0.3);
    const h = 0.6 + rand() * 0.7;
    const r = kit.box(0.04, h, 0.04, reed, x, h / 2, z, root);
    r.rotation.z = (rand() - 0.5) * 0.2;
    r.castShadow = true;
    if (i % 3 === 0) kit.box(0.08, 0.18, 0.08, cattail, x, h - 0.05, z, root);
  }
  return water;
}

/** Darkens the ground into mud around water. */
export const mudAround = (p: Ellipse) => {
  const mud = new THREE.Color("#3b3022");
  return (x: number, z: number, col: THREE.Color) => col.lerp(mud, smooth(1.9, 1.05, ((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2) * 0.75);
};

/* ------------------------------------------------------------- railway */

export function tracks(b: Builder, z: number, half: number) {
  const { kit, root, rand, layout } = b;
  const L = layout.half * 2;
  const bed = kit.box(L, 0.18, half * 2, kit.std("#6c665f"), 0, 0.09, z, root);
  bed.receiveShadow = true;
  tag(b, bed, "ground");
  const n = Math.round(L * 30);
  const pebbles = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff"), n);
  const cols = ["#807a72", "#5b5650", "#948b7e", "#6e5e4e"].map((x) => new THREE.Color(x));
  for (let i = 0; i < n; i++) {
    const sz = 0.07 + rand() * 0.09;
    m4.compose(v.set((rand() * 2 - 1) * (layout.half - 0.05), 0.18 + sz * 0.3, z + (rand() * 2 - 1) * (half - 0.05)), q.setFromEuler(e.set(rand(), rand() * 3, rand())), s.set(sz, sz * 0.8, sz));
    pebbles.setMatrixAt(i, m4);
    pebbles.setColorAt(i, cols[i % 4]);
  }
  pebbles.receiveShadow = true;
  root.add(pebbles);
  const count = Math.floor(L / 0.54);
  const sleepers = new THREE.InstancedMesh(kit.unit, kit.std("#ffffff"), count);
  const woods = ["#4e3a2b", "#5e4634", "#463427"].map((x) => new THREE.Color(x));
  for (let i = 0; i < count; i++) {
    m4.compose(v.set(-layout.half + 0.27 + i * 0.54, 0.23, z + (rand() - 0.5) * 0.06), q.setFromEuler(e.set(0, (rand() - 0.5) * 0.08, 0)), s.set(0.3, 0.1, 1.55));
    sleepers.setMatrixAt(i, m4);
    sleepers.setColorAt(i, woods[i % 3]);
  }
  sleepers.castShadow = true;
  sleepers.receiveShadow = true;
  root.add(sleepers);
  const rail = kit.std("#8e8780", { metal: 0.65, rough: 0.38 });
  for (const dz of [-0.5, 0.5]) kit.box(L, 0.09, 0.08, rail, 0, 0.335, z + dz, root).castShadow = true;
}

export function platform(b: Builder, r: Rect) {
  const { kit, root, rand } = b;
  const slab = kit.box(r.x1 - r.x0, r.h, r.z1 - r.z0, kit.std("#a8a399"), (r.x0 + r.x1) / 2, r.h / 2, (r.z0 + r.z1) / 2, root);
  slab.receiveShadow = true;
  slab.castShadow = true;
  tag(b, slab, "ground");
  kit.box(r.x1 - r.x0, 0.012, 0.1, kit.std("#d9b13b"), (r.x0 + r.x1) / 2, r.h + 0.006, r.z1 - 0.12, root);
  for (let i = 0; i < 5; i++) {
    kit.box(0.3 + rand() * 0.7, 0.008, 0.04, kit.std("#7d786f"), r.x0 + 0.5 + rand() * (r.x1 - r.x0 - 1), r.h + 0.004, r.z0 + 0.2 + rand() * (r.z1 - r.z0 - 0.5), root).rotation.y = rand() * Math.PI;
  }
}

/* --------------------------------------------------------------- props */

export function terminal(b: Builder, x: number, z: number, y: number) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const shell = kit.std("#d7cdb3", { rough: 0.7 });
  const dark = kit.std("#3c4043");
  kit.box(0.34, 0.8, 0.34, dark, 0, 0.4, 0, g);
  kit.box(0.56, 0.06, 0.46, dark, 0, 0.03, 0, g);
  kit.box(0.92, 0.76, 0.72, shell, 0, 1.18, 0, g);
  kit.box(0.98, 0.07, 0.3, shell, 0, 1.6, 0.28, g);
  kit.box(0.76, 0.06, 0.34, kit.std("#b9ae94"), 0, 0.8, 0.46, g).rotation.x = 0.28;
  kit.box(0.04, 0.46, 0.04, dark, -0.32, 1.78, -0.22, g);
  const antenna = kit.glow("#ff3b2f");
  kit.box(0.07, 0.07, 0.07, antenna, -0.32, 2.03, -0.22, g);
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 36;
  const texture = kit.own(new THREE.CanvasTexture(canvas));
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = kit.own(new THREE.MeshBasicMaterial({ map: texture }));
  const screen = new THREE.Mesh(kit.own(new THREE.PlaneGeometry(0.64, 0.48)), material);
  screen.position.set(0, 1.22, 0.362);
  g.add(screen);
  g.traverse((o) => (o.castShadow = true));
  root.add(tag(b, g, "prop"));
  return { canvas, texture, material, antenna };
}

/** Draws a drifting candlestick chart on a terminal screen. */
export function chartPainter(screen: { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }) {
  const ctx = screen.canvas.getContext("2d")!;
  const candles = Array.from({ length: 11 }, (_, i) => 14 + Math.sin(i * 0.9) * 4);
  return () => {
    const W = 48;
    const H = 36;
    ctx.fillStyle = "#06140d";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#0f2a1b";
    ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = "#6dff9c";
    ctx.fillRect(2, 1, 6, 2);
    candles.push(Math.max(8, Math.min(28, candles[candles.length - 1] + (Math.random() - 0.48) * 5)));
    candles.shift();
    for (let i = 1; i < candles.length; i++) {
      const a = candles[i - 1];
      const bb = candles[i];
      ctx.fillStyle = bb >= a ? "#6dff9c" : "#ff6b5b";
      const top = H - 3 - Math.max(a, bb);
      ctx.fillRect(3 + i * 4, top, 2, Math.max(1, Math.abs(bb - a)));
      ctx.fillRect(3 + i * 4, top - 2, 1, Math.abs(bb - a) + 4);
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);
    screen.texture.needsUpdate = true;
  };
}

export type Lamp = { light: THREE.PointLight; bulb: THREE.MeshBasicMaterial; halo: THREE.Sprite; level: number };

export function lamp(b: Builder, x: number, z: number, y: number, h = 2.9) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const iron = kit.std("#33413d", { metal: 0.3, rough: 0.6 });
  kit.box(0.2, 0.26, 0.2, iron, 0, 0.13, 0, g);
  const pole = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.05, 0.06, h, 6)), iron);
  pole.position.y = h / 2 + 0.1;
  g.add(pole);
  kit.box(0.58, 0.05, 0.05, iron, -0.26, h + 0.08, 0, g);
  kit.box(0.32, 0.12, 0.24, iron, -0.52, h + 0.02, 0, g);
  const bulb = kit.glow("#ffd9a0");
  kit.box(0.2, 0.05, 0.14, bulb, -0.52, h - 0.06, 0, g);
  g.traverse((o) => (o.castShadow = true));
  const light = new THREE.PointLight("#ffc98a", 0, 7, 1.6);
  light.position.set(-0.52, h - 0.25, 0);
  g.add(light);
  const halo = haloSprite(kit, "#ffc98a", 1.5);
  halo.position.set(-0.52, h - 0.1, 0);
  g.add(halo);
  root.add(tag(b, g, "prop"));
  return { light, bulb, halo, level: 0 } as Lamp;
}

/** Eases a lamp toward on or off. */
export function driveLamp(l: Lamp, on: boolean, dt: number, power = 14) {
  l.level += ((on ? 1 : 0) - l.level) * Math.min(1, dt * 6);
  l.light.intensity = l.level * power;
  l.bulb.color.setRGB(0.35 + l.level * 2.6, 0.3 + l.level * 2.0, 0.22 + l.level * 1.2);
  l.halo.material.opacity = l.level * 0.5;
}

export function haloSprite(kit: Kit, color: string, size: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 32;
  const ctx = cv.getContext("2d")!;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = kit.own(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(kit.own(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })));
  sprite.scale.set(size, size, 1);
  sprite.layers.set(FX_LAYER);
  return sprite;
}

export function cabinet(b: Builder, x: number, z: number, y: number) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  kit.box(1.0, 1.2, 0.58, kit.std("#687a6a"), 0, 0.6, 0, g);
  kit.box(1.1, 0.06, 0.68, kit.std("#55665a"), 0, 1.23, 0, g);
  kit.box(0.02, 1.0, 0.01, kit.std("#3f4c42"), 0.08, 0.58, 0.292, g);
  kit.box(0.3, 0.14, 0.01, kit.std("#e2d68a"), -0.24, 0.92, 0.292, g);
  for (let i = 0; i < 4; i++) kit.box(0.36, 0.03, 0.01, kit.std("#4b5a4e"), 0.3, 0.3 + i * 0.08, 0.292, g);
  const leds = ["#ff4a3d", "#5dff7a", "#ffb43d"].map((col, i) => {
    const m = kit.glow(col);
    kit.box(0.06, 0.06, 0.02, m, -0.34 + i * 0.12, 0.7, 0.295, g);
    return m;
  });
  g.traverse((o) => (o.castShadow = true));
  root.add(tag(b, g, "prop"));
  return leds;
}

export function signal(b: Builder, x: number, z: number) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const mat = kit.std("#26292c", { metal: 0.3, rough: 0.5 });
  const pole = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6)), mat);
  pole.position.y = 1.0;
  g.add(pole);
  kit.box(0.28, 0.58, 0.2, kit.std("#141517"), 0, 2.1, 0, g);
  const red = kit.glow("#3a0d0b");
  const green = kit.glow("#0f3a17");
  kit.box(0.14, 0.14, 0.02, red, 0, 2.23, 0.105, g);
  kit.box(0.14, 0.14, 0.02, green, 0, 1.97, 0.105, g);
  g.traverse((o) => (o.castShadow = true));
  root.add(tag(b, g, "prop"));
  return { red, green };
}

export function pole(b: Builder, x: number, z: number, h = 4.2) {
  const { kit, root } = b;
  const wood = kit.std("#5a4535");
  const up = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.08, 0.11, h, 6)), wood);
  up.position.set(x, h / 2, z);
  up.castShadow = true;
  root.add(up);
  kit.box(1.1, 0.08, 0.08, wood, x, h - 0.3, z, root).rotation.y = 0.5;
  const ends = [-0.48, 0.48].map((k) => new THREE.Vector3(x + Math.cos(0.5) * k, h - 0.2, z - Math.sin(0.5) * k));
  for (const p of ends) kit.box(0.07, 0.12, 0.07, kit.std("#cfd8d6", { rough: 0.4 }), p.x, p.y, p.z, root);
  return ends;
}

export function wire(b: Builder, a: THREE.Vector3, z: THREE.Vector3, drop: number, r = 0.022) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector3().lerpVectors(a, z, t).add(new THREE.Vector3(0, -Math.sin(Math.PI * t) * drop, 0)));
  }
  cable(b, pts, r);
}

export function cable(b: Builder, pts: THREE.Vector3[], r: number) {
  const mesh = new THREE.Mesh(b.kit.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, r, 4)), b.kit.std("#1e1f22", { rough: 0.6 }));
  mesh.castShadow = true;
  b.root.add(mesh);
}

export function fence(b: Builder, from: [number, number], to: [number, number], posts: number, gap = -1) {
  const { kit, root, rand } = b;
  const wood = kit.std("#7a6852");
  const rail = kit.std("#6c5b47");
  const pts = Array.from({ length: posts }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / (posts - 1), from[1] + ((to[1] - from[1]) * i) / (posts - 1)]);
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const span = Math.hypot(to[0] - from[0], to[1] - from[1]) / (posts - 1);
  pts.forEach(([x, z], i) => {
    kit.box(0.13, 0.9, 0.13, wood, x, 0.45, z, root).rotation.z = (rand() - 0.5) * 0.12;
    if (i < posts - 1 && i !== gap) {
      const mx = (x + pts[i + 1][0]) / 2;
      const mz = (z + pts[i + 1][1]) / 2;
      for (const y of [0.4, 0.72]) kit.box(span, 0.09, 0.06, rail, mx, y, mz, root).rotation.y = -ang;
    }
  });
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.castShadow) o.castShadow = true;
  });
}

export function bench(b: Builder, x: number, z: number, y: number, rot = 0) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rot;
  const wood = kit.std("#8a6646");
  const iron = kit.std("#2f3533", { metal: 0.4, rough: 0.5 });
  kit.box(1.3, 0.07, 0.4, wood, 0, 0.42, 0, g);
  kit.box(1.3, 0.28, 0.06, wood, 0, 0.68, -0.19, g);
  for (const dx of [-0.54, 0.54]) {
    kit.box(0.07, 0.42, 0.38, iron, dx, 0.21, 0, g);
    kit.box(0.07, 0.38, 0.06, iron, dx, 0.62, -0.19, g);
  }
  g.traverse((o) => (o.castShadow = true));
  root.add(tag(b, g, "prop"));
}

/** A ridge tent. */
export function tent(b: Builder, x: number, z: number, rot: number) {
  const { kit, root } = b;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const cloth = kit.std("#d36a3a", { rough: 0.85 });
  const cloth2 = kit.std("#b95830", { rough: 0.85 });
  const side = 1.25;
  const l = kit.box(1.9, 0.05, side, cloth, 0, 0.55, 0.42, g);
  l.rotation.x = -0.88;
  const r = kit.box(1.9, 0.05, side, cloth2, 0, 0.55, -0.42, g);
  r.rotation.x = 0.88;
  // The back wall, a triangle.
  const tri = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0.85, 0), new THREE.Vector2(0, 1.05)]);
  const back = new THREE.Mesh(kit.own(new THREE.ShapeGeometry(tri)), kit.own(new THREE.MeshStandardMaterial({ color: "#a84e2a", side: THREE.DoubleSide })));
  back.rotation.y = Math.PI / 2;
  back.position.x = -0.94;
  g.add(back);
  // The open door, a darker triangle.
  const door = new THREE.Mesh(kit.own(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, 0.75)]))), kit.std("#2a1a14"));
  door.rotation.y = Math.PI / 2;
  door.position.x = 0.93;
  g.add(door);
  kit.box(0.04, 1.12, 0.04, kit.std("#5a4535"), 0.97, 0.56, 0, g);
  kit.box(0.04, 1.12, 0.04, kit.std("#5a4535"), -0.97, 0.56, 0, g);
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  root.add(tag(b, g, "prop"));
  return g;
}

/** A log to sit on. */
export function log(b: Builder, x: number, z: number, rot: number, len = 1.2) {
  const { kit, root } = b;
  const m = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.16, 0.16, len, 7)), kit.std("#6b4a31", { flat: true }));
  m.rotation.set(0, rot, Math.PI / 2);
  m.position.set(x, 0.16, z);
  m.castShadow = true;
  m.receiveShadow = true;
  root.add(tag(b, m, "prop"));
  const ring = kit.std("#c9a271");
  for (const k of [-1, 1]) {
    const cap = new THREE.Mesh(kit.own(new THREE.CircleGeometry(0.15, 7)), ring);
    cap.position.set(x + Math.cos(rot) * (len / 2 + 0.002) * k, 0.16, z - Math.sin(rot) * (len / 2 + 0.002) * k);
    cap.rotation.y = rot + (k > 0 ? Math.PI / 2 : -Math.PI / 2);
    root.add(cap);
  }
}
