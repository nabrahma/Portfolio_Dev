import * as THREE from "three";
import { Train, Walker } from "../actors";
import { fbm, seeded, smooth } from "../kit";
import type { Layout, Rect } from "../layout";
import { bush, type Builder, cabinet, cable, chartPainter, driveLamp, grass, island, lamp, platform, pole, rock, signal, terminal, tracks, tree, wildflowers, wire } from "../parts";
import { ARC, fireflies, hex, lampGlow, P } from "../pixfx";
import type { Tools, WorldScene } from "../scene";

const HALF = 5;
const TRACK = { z: 2.55, half: 0.75 };
const SLAB: Rect = { x0: -2.4, x1: 3.0, z0: 0.55, z1: 1.75, h: 0.2 };
const LED_COLORS = ["#ff4a3d", "#5dff7a", "#ffb43d"].map((c) => new THREE.Color(c));

/** A little station on a branch line. Click anywhere and they walk there; a train comes by now and then. */
export function junction({ kit, ripples, fx, camera }: Tools): WorldScene {
  const layout: Layout = {
    half: HALF,
    obstacles: [
      { x: 0.5, z: 1.1, r: 0.55 },
      { x: 2.7, z: 1.45, r: 0.22 },
      { x: -1.6, z: 1.1, r: 0.62 },
      { x: -4.1, z: 1.6, r: 0.22 },
      { x: 3.9, z: -3.8, r: 0.25 },
      { x: -3.1, z: -2.8, r: 0.45 },
      { x: 3.9, z: -1.0, r: 0.7 },
      { x: -4.0, z: -0.3, r: 0.65 },
    ],
    water: [],
    raised: [SLAB, { x0: -HALF, x1: HALF, z0: TRACK.z - TRACK.half, z1: TRACK.z + TRACK.half, h: 0.18 }],
  };
  const root = new THREE.Group();
  const b: Builder = { kit, root, layout, rand: seeded(21), pickables: [] };

  const dirt = new THREE.Color("#6e5639");
  const dry = new THREE.Color("#a39553");
  island(b, (x, z, c) => {
    c.lerp(dry, smooth(1.8, 0.8, Math.abs(z - TRACK.z)) * 0.35);
    const path = Math.abs(x * 0.35 + 0.4 - (z - 0.5) * -0.15) + (fbm(x * 2, z * 2) - 0.5) * 0.4;
    if (z < 0.6) c.lerp(dirt, (1 - smooth(0.25, 0.6, path)) * 0.8);
  });
  tracks(b, TRACK.z, TRACK.half);
  platform(b, SLAB);
  const screen = terminal(b, 0.5, 1.1, SLAB.h);
  const paint = chartPainter(screen);
  paint();
  const light = lamp(b, 2.7, 1.45, SLAB.h);
  const leds = cabinet(b, -1.6, 1.1, SLAB.h);
  const sig = signal(b, -4.1, 1.6);
  const ends = pole(b, 3.9, -3.8);
  wire(b, ends[0], new THREE.Vector3(2.62, 3.15, 1.45), 0.6);
  wire(b, ends[1], new THREE.Vector3(HALF + 0.2, 3.5, -1.6), 0.3);
  wire(b, ends[0], new THREE.Vector3(-HALF - 0.2, 3.2, -4.4), 0.7);
  cable(b, [new THREE.Vector3(-1.15, 0.24, 1.4), new THREE.Vector3(-0.4, 0.23, 1.62), new THREE.Vector3(0.3, 0.24, 1.42)], 0.03);
  const canopy = tree(b, -3.1, -2.8, 0.8);
  bush(b, 3.9, -1.0, 0.75);
  bush(b, -4.0, -0.3, 0.65);
  rock(b, -2.0, -4.2, 1.2);
  rock(b, 4.2, 4.3, 1.0);
  rock(b, 1.6, -2.4, 0.8);
  wildflowers(b, 28);
  const g = grass(
    b,
    800,
    (x, z) => 0.06 + fbm(x * 0.35 + 3, z * 0.35 - 7) * 0.5 + smooth(1.8, 0.8, Math.abs(z - TRACK.z)) * 0.35,
    (x, z) => 0.2 + fbm(x * 0.35 + 3, z * 0.35 - 7) * 0.3 + smooth(1.8, 0.8, Math.abs(z - TRACK.z)) * 0.3,
  );

  const me = new Walker(kit, b.pickables, layout, { x: 0.3, z: -0.9, yaw: 0.6 });
  const train = new Train(kit, b.pickables, HALF, TRACK.z);
  root.add(me.group, train.group);

  let night = 0;
  light.halo.visible = false;
  lampGlow(fx, light.halo, () => light.level);
  fireflies(
    fx,
    root,
    [
      [-3.1, -2.8, 2.2],
      [3.9, -1.0, 1.5],
    ],
    () => smooth(0.45, 0.9, night),
    24,
    camera,
  );

  // The signal's lamps, as light: red while a train is near, green otherwise.
  const RED = hex("#ff4a3d");
  const GREEN = hex("#5dff7a");
  fx.add({
    on: root,
    offset: [-4.1, 2.1, 1.71],
    occlude: true,
    draw: (p, e) => {
      const warn = train.running;
      const k = 0.35 + night * 0.65;
      const blink = warn ? 0.75 + 0.25 * Math.sin(e.t * 9) : 1;
      p.glow(0, warn ? -3 : 2, 6, warn ? RED : GREEN, 0.5 * k * blink);
      p.glow(0, warn ? -3 : 2, 2, warn ? RED : GREEN, 0.9 * k * blink);
    },
  });

  // The railcar: arcs where the pantograph meets the wire, and headlights at night.
  const panto = new THREE.Object3D();
  panto.position.set(0.92, 0.38 + 2.26, 0);
  const nose = new THREE.Object3D();
  nose.position.set(2.05, 0.38 + 0.74, 0);
  train.group.add(panto, nose);
  const BEAM = hex("#fff1c4");
  fx.add({
    on: panto,
    sparks: ARC,
    tick: (e) => {
      if (!train.running || !e.R.chance(0.012)) return;
      const R = e.R;
      e.lights.add(0, 0, 14, "#bcd6ff", 0.8, 0.18);
      e.spawn(P.STAR, 0, 0, 0, 0, 0.12, "#ffffff", 2);
      for (let i = 0; i < R.int(3, 7); i++) {
        const a = R.range(-Math.PI, 0);
        e.spawn(P.SPARK, R.range(-2, 2), 0, Math.cos(a) * R.range(30, 80) - train.dir * 20, Math.sin(a) * R.range(20, 60), R.range(0.2, 0.45));
      }
    },
  });
  fx.add({
    on: nose,
    draw: (p) => {
      if (!train.running || night < 0.2) return;
      p.glow(0, 0, 12, BEAM, 0.35 * night);
      p.glow(0, 0, 3, BEAM, 0.8 * night);
    },
  });
  // Dust kicked up off the ballast behind each bogie, left where it was raised.
  const bogie = new THREE.Vector3();
  let dustIn = 0;
  const kick = (dt: number) => {
    if (!train.running || Math.abs(train.x) > HALF + 1) return;
    if ((dustIn -= dt) > 0) return;
    dustIn = 0.07;
    for (const bx of [-1.3, 1.3]) {
      const x = train.x + bx * train.dir - train.dir * 0.4;
      if (Math.abs(x) > HALF) continue;
      fx.burst(root.localToWorld(bogie.set(x, 0.22, TRACK.z + (Math.random() - 0.5) * 0.8)), (e) =>
        e.spawn(P.DUST, 0, 0, -train.dir * e.R.range(4, 14), e.R.range(-8, -2), e.R.range(0.5, 0.9), e.R.pick(["#b9a98a", "#a8987a", "#cbbd9f"]), e.R.range(1.2, 2.2)),
      );
    }
  };

  let nextTrain = 6;
  let screenTick = 0;

  return {
    layout,
    root,
    pickables: b.pickables,
    grass: g,
    pushers: [me],
    bend: (x, z) => {
      if (!train.running || Math.abs(z - TRACK.z) > 2) return null;
      const k = Math.exp(-Math.abs(train.x - x) / 2) * 0.5;
      return [train.dir * k * 0.6, Math.sign(z - TRACK.z) * k];
    },
    hover: (hit) => (hit ? { cursor: "walk", tile: "#ffffff" } : null),
    click: (hit) => {
      me.walkTo(hit.point.x, hit.point.z);
      ripples.spawn(hit.point.x, hit.point.y + 0.02, hit.point.z, 0.3);
      fx.burst(hit.point, (e) => {
        const R = e.R;
        for (let i = 0; i < 4; i++) e.spawn(P.DUST, R.range(-2, 2), -0.5, R.range(-12, 12), R.range(-6, -1), R.range(0.35, 0.6), "#d8ccb0", R.range(1, 1.8));
        e.spawn(P.STAR, 0, -3, 0, -4, 0.45, "#ffffff", 1.6, 0.05);
      });
    },
    update: ({ dt, t, night: n, wind }) => {
      night = n;
      nextTrain -= dt;
      if (nextTrain < 0 && train.call()) nextTrain = 14 + Math.random() * 12;
      train.update(dt, night);
      kick(dt);
      if (train.running && Math.abs(train.x - me.x) < 6) me.leaveBand(TRACK.z - TRACK.half, TRACK.z + TRACK.half);
      const warn = train.running;
      sig.red.color.setRGB(warn ? 2.2 : 0.22, warn ? 0.2 : 0.04, warn ? 0.15 : 0.03);
      sig.green.color.setRGB(warn ? 0.04 : 0.15, warn ? 0.2 : 2.0, warn ? 0.06 : 0.5);
      driveLamp(light, night > 0.4, dt);
      leds.forEach((m, i) => m.color.copy(LED_COLORS[i]).multiplyScalar(Math.sin(t * (1.3 + i * 0.7) + i * 2.1) > 0.3 ? 1.6 : 0.12));
      screen.antenna.color.setRGB(Math.sin(t * 3) > 0.6 ? 2.2 : 0.25, 0.08, 0.06);
      screen.material.color.setScalar(0.8 + night * 0.9);
      screenTick -= dt;
      if (screenTick < 0) {
        paint();
        screenTick = 0.5;
      }
      canopy.rotation.z = Math.sin(t * 0.9) * 0.015 * wind;
      me.update(dt, t);
    },
  };
}
