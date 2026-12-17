import * as THREE from "three";
import { Fish } from "../fx";
import { seeded, smooth } from "../kit";
import { type Ellipse, inWater, type Layout } from "../layout";
import { bush, type Builder, driveLamp, grass, island, lamp, mudAround, pine, pond, rock, tag, tree } from "../parts";
import { fireflies, lampGlow, P, splash as splashFx, WATER } from "../pixfx";
import type { Tools, WorldScene } from "../scene";

const HALF = 5;
const LAKE: Ellipse = { x: 0.3, z: 0, rx: 3.0, rz: 2.2 };
const DOCK = { x0: -3.8, x1: -1.3, z: 1.0, w: 0.7 };

/** A still pond with a jetty. Click the water and something jumps. */
export function pondWorld({ kit, ripples, fx, camera }: Tools): WorldScene {
  const layout: Layout = {
    half: HALF,
    obstacles: [
      { x: 3.4, z: -3.3, r: 0.45 },
      { x: -3.6, z: -3.5, r: 0.3 },
    ],
    water: [LAKE],
    raised: [],
  };
  const root = new THREE.Group();
  const b: Builder = { kit, root, layout, rand: seeded(9), pickables: [] };

  island(b, mudAround(LAKE));
  const water = pond(b, LAKE, { lilies: 8, reeds: 18, rocks: 14 });

  // The jetty: planks on posts, a rod and a bobbing float at its end.
  const wood = ["#8a6a4a", "#7b5d40", "#94744f"].map((c) => kit.std(c));
  const jetty = new THREE.Group();
  let i = 0;
  for (let x = DOCK.x0; x < DOCK.x1; x += 0.22, i++) kit.box(0.19, 0.06, DOCK.w, wood[i % 3], x + 0.1, 0.32, DOCK.z, jetty);
  for (const x of [DOCK.x0 + 0.1, (DOCK.x0 + DOCK.x1) / 2, DOCK.x1 - 0.05])
    for (const dz of [-1, 1]) kit.box(0.1, 0.62, 0.1, kit.std("#5a4330"), x, 0.2, DOCK.z + dz * (DOCK.w / 2 - 0.04), jetty);
  const rod = kit.box(0.03, 1.7, 0.03, kit.std("#3a2a1e"), DOCK.x1 - 0.2, 0.75, DOCK.z + 0.25, jetty);
  rod.rotation.z = -0.9;
  const lineTop = new THREE.Vector3(DOCK.x1 + 0.45, 1.24, DOCK.z + 0.25);
  const float = new THREE.Group();
  kit.box(0.08, 0.08, 0.08, kit.std("#e8433a"), 0, 0.04, 0, float);
  kit.box(0.08, 0.04, 0.08, kit.std("#f4f1e8"), 0, 0.1, 0, float);
  float.position.set(lineTop.x + 0.15, 0.02, lineTop.z);
  const line = kit.box(0.012, 1, 0.012, kit.std("#e9e4da"), 0, 0, 0, jetty);
  kit.box(0.4, 0.26, 0.28, kit.std("#6f8a99", { metal: 0.4, rough: 0.5 }), DOCK.x1 - 0.55, 0.48, DOCK.z - 0.12, jetty);
  jetty.traverse((o) => (o.castShadow = true));
  root.add(tag(b, jetty, "prop"), float);

  // A rowing boat, tied up.
  const boat = new THREE.Group();
  const hull = kit.std("#6f4b30");
  const paint = kit.std("#3f6b69");
  kit.box(1.3, 0.16, 0.5, hull, 0, 0.08, 0, boat);
  for (const dz of [-1, 1]) kit.box(1.36, 0.2, 0.06, paint, 0, 0.22, dz * 0.27, boat);
  for (const dx of [-1, 1]) kit.box(0.06, 0.2, 0.54, paint, dx * 0.66, 0.22, 0, boat);
  kit.box(0.14, 0.05, 0.5, hull, 0.1, 0.26, 0, boat);
  kit.box(1.1, 0.03, 0.05, kit.std("#c9a271"), 0.1, 0.33, 0.1, boat).rotation.y = 0.3;
  boat.traverse((o) => (o.castShadow = true));
  boat.position.set(-1.0, 0, 1.75);
  boat.rotation.y = 0.35;
  root.add(boat);

  const lantern = lamp(b, DOCK.x0 + 0.15, DOCK.z + 0.6, 0, 2.2);
  const canopy = tree(b, 3.4, -3.3, 0.85);
  pine(b, -3.6, -3.5, 4.2);
  pine(b, -1.6, -4.2, 3.2);
  bush(b, 4.0, 2.6, 0.6);
  bush(b, -4.1, 3.4, 0.55);
  rock(b, 3.9, 0.4, 1.3);
  rock(b, -0.8, 3.9, 0.9);
  const g = grass(
    b,
    600,
    (x, z) => 0.15 + smooth(1.6, 1.05, ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2) * 0.8,
    (x, z) => 0.22 + smooth(1.6, 1.05, ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2) * 0.45,
  );
  const fish = new Fish(kit, layout);
  root.add(fish.group);

  let night = 0;
  lantern.halo.visible = false;
  lampGlow(fx, lantern.halo, () => lantern.level);
  fireflies(fx, root, [[LAKE.x, LAKE.z, 2.6]], () => smooth(0.45, 0.9, night), 28, camera);

  const at = new THREE.Vector3();
  const onWater = (x: number, z: number) => root.localToWorld(at.set(x, 0.03, z));

  let nextRipple = 1;
  let nextGlint = 0;
  let bite = 0;
  const splash = (x: number, z: number, size: number) => {
    ripples.spawn(x, 0.03, z, size);
    if (size >= 0.25) fx.burst(onWater(x, z), (e) => splashFx(e, size), { sparks: WATER, ground: 1, occlude: true });
  };

  return {
    layout,
    root,
    pickables: b.pickables,
    grass: g,
    pushers: [],
    hover: (hit) => (hit?.kind === "water" ? { cursor: "fish" } : null),
    click: (hit) => {
      if (hit.kind !== "water" || !inWater(layout, hit.point.x, hit.point.z)) return;
      splash(hit.point.x, hit.point.z, 0.7);
      fish.jump(hit.point.x, hit.point.z, splash);
    },
    update: ({ dt, t, night: n, wind }) => {
      night = n;
      water.emissive.setRGB(0.015, 0.045 - night * 0.025, 0.07 - night * 0.035);
      // Glints: sun (or moon) catching the water here and there, as pixelfx twinkles.
      nextGlint -= dt;
      if (nextGlint < 0) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 0.85;
        const color = night > 0.5 ? "#cfe0ff" : "#ffffff";
        fx.burst(onWater(LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.z + Math.sin(a) * LAKE.rz * r), (e) => e.spawn(P.STAR, 0, 0, 0, 0, 0.5 + Math.random() * 0.7, color, Math.random() < 0.25 ? 1.6 : 0.8));
        nextGlint = night > 0.5 ? 0.6 + Math.random() * 0.9 : 0.15 + Math.random() * 0.35;
      }
      nextRipple -= dt;
      if (nextRipple < 0) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.8;
        splash(LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.z + Math.sin(a) * LAKE.rz * r, 0.3);
        nextRipple = 1.2 + Math.random() * 2.5;
      }
      if (bite <= 0 && Math.random() < dt * 0.12) bite = 0.9;
      bite = Math.max(0, bite - dt);
      float.position.y = 0.02 + Math.sin(t * 2.2) * 0.02 - (bite > 0 ? Math.abs(Math.sin(bite * 12)) * 0.08 : 0);
      if (bite > 0.85) splash(float.position.x, float.position.z, 0.25);
      const top = lineTop;
      const bottom = float.position;
      line.position.set((top.x + bottom.x) / 2, (top.y + bottom.y + 0.1) / 2, (top.z + bottom.z) / 2);
      line.scale.y = Math.hypot(top.x - bottom.x, top.y - bottom.y - 0.1);
      line.rotation.z = Math.atan2(bottom.x - top.x, top.y - bottom.y);
      boat.position.y = Math.sin(t * 1.1) * 0.03;
      boat.rotation.z = Math.sin(t * 1.4) * 0.04;
      boat.rotation.x = Math.sin(t * 0.9) * 0.03;
      canopy.rotation.z = Math.sin(t * 0.9) * 0.015 * wind;
      driveLamp(lantern, night > 0.4, dt, 6);
      fish.update(dt);
    },
  };
}
