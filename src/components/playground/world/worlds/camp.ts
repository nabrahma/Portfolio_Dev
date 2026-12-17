import * as THREE from "three";
import { Walker } from "../actors";
import { fbm, seeded, smooth } from "../kit";
import type { Layout } from "../layout";
import { bush, type Builder, grass, island, log, pine, rock, tag, tent } from "../parts";
import { fireflies, hex, P, PF } from "../pixfx";
import type { Tools, WorldScene } from "../scene";

const HALF = 5;
const FIRE = { x: 0.4, z: 0.5 };

/** A clearing in the pines with a campfire. Click anywhere to stoke it. */
export function camp({ kit, fx, camera }: Tools): WorldScene {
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

  // The fire: a ring of stones and crossed logs in 3D; the flames themselves are pixel effects (below).
  const fireG = new THREE.Group();
  fireG.position.set(FIRE.x, 0, FIRE.z);
  root.add(fireG);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    rock(b, FIRE.x + Math.cos(a) * 0.55, FIRE.z + Math.sin(a) * 0.55, 0.55);
  }
  const charred = kit.std("#3a2a1f", { flat: true });
  for (let i = 0; i < 3; i++) kit.box(0.7, 0.1, 0.12, charred, 0, 0.08 + i * 0.03, 0, fireG).rotation.set(0.2, (i / 3) * Math.PI, 0.15);
  const fireLight = new THREE.PointLight("#ff9a4a", 6, 8, 1.5);
  fireLight.position.set(0, 0.9, 0);
  fireG.add(fireLight);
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
  root.add(me.group);

  let heat = 1;
  let night = 0;
  let flick = 1;

  /*
   * The fire, built from pixelfx's simulated particles: balls of flame that
   * cool down the fire ramp as they rise and turn to smoke, embers that
   * wander up and wink out, a glowing bed of coals, and pools of light.
   */
  const COALS = ["#fff3a6", "#ffe26b", "#ffc23d", "#ff8a2a", "#f2561d"].map(hex);
  const WARM = hex("#ff8a2a");
  const HOT = hex("#ffc23d");
  let feed = 0;
  let smoke = 0;
  const fire = fx.add({
    on: fireG,
    offset: [0, 0.14, 0],
    ground: 0,
    occlude: true,
    seed: 7,
    tick: (e, dt) => {
      const R = e.R;
      for (feed += dt * (22 + 26 * heat); feed > 1; feed--) {
        const w = 0.8 + heat * 0.25;
        const edge = R.range(-1, 1);
        // the middle burns tallest; licks at the edges are small and lean in
        e.spawn(P.FIRE, edge * 2.6 * w, R.range(-1, 0.2), -edge * 6 + R.range(-4, 4), R.range(-32, -15) * w * (1 - Math.abs(edge) * 0.45), R.range(0.28, 0.55) * (0.85 + heat * 0.15), 0, R.range(1.0, 2.2) * w, 0, PF.BACK);
        if (R.chance(0.05 * heat)) e.spawn(P.EMBER, R.range(-2, 2), -3, R.range(-10, 10), R.range(-40, -18), R.range(0.8, 1.6));
      }
      if ((smoke -= dt) < 0) {
        smoke = 0.32 / Math.max(1, heat * 0.8);
        e.spawn(P.SMOKE, R.range(-1.5, 1.5), -13 - heat * 3, R.range(-3, 3), R.range(-10, -5), R.range(1.4, 2.4), 0, R.range(1.8, 2.8));
      }
    },
    drawBack: (p, e) => {
      const k = Math.min(1.6, heat) * flick;
      const dark = 0.55 + night * 0.6;
      p.glow(0, -1, 24 + heat * 6, WARM, 0.1 * k * dark);
      p.glow(0, -3, 9 + heat * 3, HOT, 0.3 * k * dark);
      // the coal bed: hot pixels that shimmer
      for (let i = -3; i <= 3; i++) {
        const s = Math.sin(e.t * (11 + i * 3) + i * 7);
        p.px(i, 0, COALS[Math.min(4, Math.abs(i) + (s > 0.3 ? 0 : 1))]);
        if (Math.abs(i) < 3) p.px(i * 0.8, -1, COALS[s > 0 ? 1 : 2]);
      }
    },
  });

  fireflies(
    fx,
    root,
    [
      [-3.8, -3.6, 1.8],
      [3.7, -3.5, 1.8],
      [-4.0, 1.4, 1.5],
    ],
    () => smooth(0.45, 0.9, night),
    26,
    camera,
  );

  return {
    layout,
    root,
    pickables: b.pickables,
    grass: g,
    pushers: [me],
    hover: (hit) => (hit ? { cursor: "fire" } : null),
    click: () => {
      heat = Math.min(3.2, heat + 0.9);
      // Stoke it: a flare of light, a fountain of sparks that bounce on the stones, big flames that roll into smoke.
      const R = fire.R;
      fire.lights.add(0, -5, 34, "#ffb347", 0.9, 0.7);
      fire.lights.add(0, -3, 10, "#fff3a6", 0.9, 0.25);
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + R.range(-1.05, 1.05);
        const sp = R.range(70, 160);
        fire.spawn(P.SPARK, R.range(-2, 2), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.4, 1.0));
      }
      for (let i = 0; i < 9; i++) fire.spawn(P.FIRE, R.range(-3, 3), -2, R.range(-12, 12), R.range(-46, -26), R.range(0.35, 0.6), 0, R.range(2.2, 3.4), R.range(0, 0.1), PF.SMOKES | PF.BIG);
      for (let i = 0; i < 6; i++) fire.spawn(P.EMBER, R.range(-3, 3), -6, R.range(-25, 25), R.range(-70, -35), R.range(1, 2));
      if (Math.random() < 0.4) me.wave();
    },
    update: ({ dt, t, night: n }) => {
      night = n;
      heat += (1 - heat) * Math.min(1, dt * 0.45);
      flick = 0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 23 + 1) * 0.06 + (Math.random() - 0.5) * 0.08;
      fireLight.intensity = (4 + night * 8) * heat * flick;
      me.update(dt, t);
    },
  };
}
