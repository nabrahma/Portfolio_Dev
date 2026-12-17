import type * as THREE from "three";
import type { CursorName } from "./cursors";
import type { Pops, Ripples } from "./fx";
import type { PixelFx } from "./pixfx";
import type { Kit } from "./kit";
import type { Layout } from "./layout";
import type { Grass, Kind } from "./parts";

export type Hit = { kind: Kind; point: THREE.Vector3; object: THREE.Object3D };

/** What the engine hands a world while building it. */
export type Tools = {
  kit: Kit;
  pops: Pops;
  ripples: Ripples;
  /** World units per screen pixel right now, for sizing pixel sprites. */
  unit: () => number;
  /** The pixel effects layer (fire, sparks, splashes, glows), drawn the pixelfx way. */
  fx: PixelFx;
  camera: () => THREE.Camera;
};

export type Frame = { dt: number; t: number; night: number; wind: number };

/** One island: its things, its one interaction, and how it moves. */
export type WorldScene = {
  layout: Layout;
  root: THREE.Group;
  pickables: THREE.Object3D[];
  grass: Grass | null;
  /** Things that part the grass as they pass. */
  pushers: { x: number; z: number }[];
  /** Extra bend for a blade at (x, z), such as the wind of a passing train. */
  bend?: (x: number, z: number) => [number, number] | null;
  /** What the pointer becomes over a hit (and an optional tile marker on the ground), or null if nothing happens there. */
  hover: (hit: Hit | null) => { cursor: CursorName; tile?: string } | null;
  click: (hit: Hit) => void;
  update: (f: Frame) => void;
};

export type WorldId = "junction" | "garden" | "pond" | "camp";
