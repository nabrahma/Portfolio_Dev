import * as THREE from "three";
import { Walker } from "../actors";
import { Fireflies, Sparks } from "../fx";
import { fbm, seeded, smooth } from "../kit";
import type { Layout } from "../layout";
import { bush, type Builder, grass, haloSprite, island, log, pine, rock, tag, tent } from "../parts";
import type { Tools, WorldScene } from "../scene";

const HALF = 5;
const FIRE = { x: 0.4, z: 0.5 };

/** A clearing in the pines with a campfire. Click anywhere to stoke it. */
export function camp({ kit, pops, unit }: Tools): WorldScene {
  const layout: Layout = {
    half: HALF,
    obstacles: [
      { x: FIRE.x, z: FIRE.z, r: 0.75 },
      { x: -1.9, z: -1.5, r: 1.1 },
      { x: 1.9, z: 0.6, r: 0.5 },
      { x: 0.4, z: 2.1, r: 0.5 },
    ],
    water: [],
    raised: [],
  };
  const root = new THREE.Group();
  const b: Builder = { kit, root, layout, rand: seeded(31), pickables: [] };

  const dirt = new THREE.Color("#5f4a33");
  const ash = new THREE.Color("#2e2925");
  island(b, (x, z, c) => {
    const d = Math.hypot(x - FIRE.x, z - FIRE.z) + (fbm(x * 1.5, z * 1.5) - 0.5) * 0.8;
    c.lerp(dirt, (1 - smooth(1.6, 2.6, d)) * 0.8);
    c.lerp(ash, (1 - smooth(0.4, 0.8, d)) * 0.9);
  });

  // The fire: a ring of stones, crossed logs, flickering flames and a warm light.
  const fireG = new THREE.Group();
  fireG.position.set(FIRE.x, 0, FIRE.z);
  root.add(fireG);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    rock(b, FIRE.x + Math.cos(a) * 0.55, FIRE.z + Math.sin(a) * 0.55, 0.55);
  }
  const charred = kit.std("#3a2a1f", { flat: true });
  for (let i = 0; i < 3; i++) kit.box(0.7, 0.1, 0.12, charred, 0, 0.08 + i * 0.03, 0, fireG).rotation.set(0.2, (i / 3) * Math.PI, 0.15);
  const flameMats = ["#ff9a2e", "#ffc94a", "#ffe9a0"].map((c) => kit.glow(c));
  const flames = [
    { mesh: kit.box(0.34, 0.4, 0.34, flameMats[0], 0, 0.3, 0, fireG), h: 0.4, base: 0.3 },
    { mesh: kit.box(0.22, 0.5, 0.22, flameMats[1], 0.05, 0.38, -0.03, fireG), h: 0.5, base: 0.38 },
    { mesh: kit.box(0.12, 0.42, 0.12, flameMats[2], -0.04, 0.42, 0.04, fireG), h: 0.42, base: 0.42 },
  ];
  for (const f of flames) f.mesh.castShadow = false;
  const fireLight = new THREE.PointLight("#ff9a4a", 6, 8, 1.5);
  fireLight.position.set(0, 0.9, 0);
  fireG.add(fireLight);
  const halo = haloSprite(kit, "#ff9a4a", 2.2);
  halo.position.y = 0.6;
  fireG.add(halo);
  tag(b, fireG, "fire");

  tent(b, -1.9, -1.5, 0.55);
  log(b, 1.9, 0.6, 1.45);
  log(b, 0.4, 2.1, 0.1);
  for (const [x, z, h] of [
    [-3.8, -3.6, 4.6],
    [3.7, -3.5, 4.9],
    [-4.0, 1.4, 3.8],
    [0.9, -4.1, 4.2],
    [-1.4, -4.2, 3.3],
    [4.1, -0.6, 3.4],
    [-3.9, 4.0, 3.0],
  ])
    pine(b, x, z, h);
  bush(b, 3.6, 3.3, 0.6);
  bush(b, 2.6, -2.2, 0.5);
  rock(b, 4.1, 2.0, 1.2);
  rock(b, -2.6, 2.9, 1.0);
  const g = grass(
    b,
    600,
    (x, z) => smooth(1.8, 3.0, Math.hypot(x - FIRE.x, z - FIRE.z)) * (0.25 + fbm(x * 0.4, z * 0.4) * 0.5),
    (x, z) => 0.2 + fbm(x * 0.4, z * 0.4) * 0.35,
  );

  const me = new Walker(kit, b.pickables, layout, { x: -0.55, z: -0.3, yaw: 0.85 });
  const sparks = new Sparks(kit, FIRE.x, FIRE.z);
  const flies = new Fireflies(kit, [
    [-3.8, -3.6, 1.8],
    [3.7, -3.5, 1.8],
    [-4.0, 1.4, 1.5],
  ]);
  root.add(me.group, sparks.points, flies.points);

  let heat = 1;
  let ember = 0;

  return {
    layout,
    root,
    pickables: b.pickables,
    grass: g,
    pushers: [me],
    hover: (hit) => (hit ? { cursor: "fire" } : null),
    click: () => {
      heat = Math.min(3.2, heat + 0.9);
      sparks.emit(26, 1.1 + heat * 0.15);
      pops.spawn("star", FIRE.x, 1.6 + heat * 0.3, FIRE.z, unit());
      if (Math.random() < 0.4) me.wave();
    },
    update: ({ dt, t, night }) => {
      heat += (1 - heat) * Math.min(1, dt * 0.45);
      const flick = 0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 23 + 1) * 0.06 + (Math.random() - 0.5) * 0.08;
      flames.forEach((f, i) => {
        const k = heat * flick * (1 + Math.sin(t * (9 + i * 4) + i) * 0.12);
        f.mesh.scale.y = f.h * k;
        f.mesh.position.y = f.base * 0.5 + (f.h * k) / 2;
        f.mesh.rotation.y = t * (0.6 + i * 0.4);
      });
      flameMats[0].color.setRGB(2.4, 0.9, 0.25).multiplyScalar(0.8 + heat * 0.25);
      flameMats[1].color.setRGB(2.4, 1.5, 0.4).multiplyScalar(0.8 + heat * 0.25);
      flameMats[2].color.setRGB(2.4, 2.1, 1.2).multiplyScalar(0.8 + heat * 0.25);
      fireLight.intensity = (4 + night * 8) * heat * flick;
      halo.material.opacity = (0.25 + night * 0.4) * Math.min(1.5, heat) * flick;
      ember -= dt;
      if (ember < 0) {
        sparks.emit(1 + Math.floor(heat), 0.8 + heat * 0.1);
        ember = 0.25 / heat;
      }
      sparks.update(dt, t);
      me.update(dt, t);
      flies.update(t, smooth(0.45, 0.9, night));
    },
  };
}
