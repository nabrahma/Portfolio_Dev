import * as THREE from "three";
import { Cat } from "../actors";
import { Fireflies, Garden, Leaves } from "../fx";
import { seeded, smooth } from "../kit";
import { canPlant, type Ellipse, type Layout } from "../layout";
import { bush, type Builder, driveLamp, fence, grass, island, lamp, LEAF_RAMP, mudAround, pond, rock, tree } from "../parts";
import type { Tools, WorldScene } from "../scene";

const HALF = 5;
const POND: Ellipse = { x: 2.1, z: -1.5, rx: 1.3, rz: 0.95 };
const TREE = { x: -2.6, z: -2.3 };

/** A fenced garden. Click the grass to plant something; the cat comes to see. */
export function garden({ kit, pops, ripples, unit }: Tools): WorldScene {
  const layout: Layout = {
    half: HALF,
    obstacles: [
      { x: TREE.x, z: TREE.z, r: 0.5 },
      { x: 3.8, z: 2.9, r: 0.72 },
      { x: -3.7, z: 2.7, r: 0.66 },
      { x: 0.9, z: 0.1, r: 0.25 },
      { x: 3.4, z: 0.2, r: 0.22 },
    ],
    water: [POND],
    raised: [],
  };
  const root = new THREE.Group();
  const b: Builder = { kit, root, layout, rand: seeded(5), pickables: [] };

  const shade = new THREE.Color("#2b3f1d");
  const mud = mudAround(POND);
  island(b, (x, z, c) => {
    mud(x, z, c);
    c.lerp(shade, smooth(3.0, 0.6, Math.hypot(x - TREE.x, z - TREE.z)) * 0.5);
  });
  pond(b, POND, { lilies: 3, reeds: 9, rocks: 8 });
  const canopy = tree(b, TREE.x, TREE.z, 0.95);
  bush(b, 3.8, 2.9, 0.72);
  bush(b, -3.7, 2.7, 0.66);
  fence(b, [-4.7, -4.7], [4.7, -4.7], 6, 2);
  fence(b, [-4.7, -4.7], [-4.7, 1.4], 4);
  const lantern = lamp(b, 3.4, 0.2, 0, 2.3);
  rock(b, 4.3, -4.1, 1.1);
  rock(b, -0.6, 4.2, 0.9);

  // A watering can by the pond.
  const can = new THREE.Group();
  can.position.set(0.9, 0, 0.1);
  can.rotation.y = 0.6;
  const zinc = kit.std("#7d98a6", { metal: 0.5, rough: 0.45 });
  kit.box(0.34, 0.34, 0.24, zinc, 0, 0.17, 0, can);
  kit.box(0.06, 0.06, 0.34, zinc, 0, 0.3, 0.28, can).rotation.x = -0.6;
  kit.box(0.04, 0.16, 0.26, zinc, 0, 0.44, -0.02, can);
  can.traverse((o) => (o.castShadow = true));
  root.add(can);

  const g = grass(
    b,
    650,
    (x, z) => 0.1 + smooth(3.4, 1.0, Math.hypot(x - TREE.x, z - TREE.z)) * 0.4 + smooth(2.6, 4.6, Math.abs(x) + Math.abs(z)) * 0.4,
    (x, z) => 0.2 + smooth(2.6, 4.6, Math.abs(x) + Math.abs(z)) * 0.3,
  );

  const plants = new Garden(kit, b.pickables);
  const cat = new Cat(kit, b.pickables, layout, { x: -0.6, z: 1.2 });
  const leaves = new Leaves(kit, LEAF_RAMP, layout);
  const flies = new Fireflies(kit, [
    [TREE.x, TREE.z, 2.2],
    [POND.x, POND.z, 1.6],
  ]);
  root.add(plants.group, cat.group, leaves.mesh, flies.points);
  for (const [x, z] of [
    [-0.8, -0.6],
    [-1.4, 0.4],
    [0.2, 2.6],
    [1.6, 2.2],
    [-2.2, 1.6],
    [3.4, 0.6],
    [-0.2, -2.8],
  ])
    plants.plant(x, z);

  let nextLeaf = 2;

  return {
    layout,
    root,
    pickables: b.pickables,
    grass: g,
    pushers: [cat],
    hover: (hit) => {
      if (!hit) return null;
      if (hit.kind === "flower") return { cursor: "plant" };
      return canPlant(layout, hit.point.x, hit.point.z) ? { cursor: "plant", tile: "#a6f07a" } : null;
    },
    click: (hit) => {
      const { x, z } = hit.point;
      if (hit.kind === "flower") {
        plants.bounce(hit.object.userData.plant as THREE.Object3D);
        pops.spawn("note", x, hit.point.y + 0.5, z, unit());
        return;
      }
      if (!canPlant(layout, x, z)) return;
      plants.plant(x, z);
      ripples.spawn(x, 0.02, z, 0.35);
      if (Math.random() < 0.7) cat.visit(x, z);
    },
    update: ({ dt, t, night, wind }) => {
      canopy.rotation.z = Math.sin(t * 0.9) * 0.015 * wind;
      nextLeaf -= dt;
      if (nextLeaf < 0) {
        const a = Math.random() * Math.PI * 2;
        leaves.drop(TREE.x + Math.cos(a) * 1.5, 3.6 + Math.random(), TREE.z + Math.sin(a) * 1.5);
        nextLeaf = 1.5 + Math.random() * 3;
      }
      driveLamp(lantern, night > 0.4, dt, 9);
      cat.update(dt, t, night);
      if (cat.asleep && Math.random() < dt * 0.5) pops.spawn("zzz", cat.x + 0.15, 0.9, cat.z, unit());
      plants.update(dt);
      leaves.update(dt, t, wind);
      flies.update(t, smooth(0.45, 0.9, night));
    },
  };
}
