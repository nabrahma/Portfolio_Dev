import * as THREE from "three";
import { clamp, smooth } from "./kit";

type Key = {
  h: number;
  top: string;
  bottom: string;
  sun: string;
  sunI: number;
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
  night: number;
  exposure: number;
};

/** Light through one day, keyed by hour. Interpolated between keys. */
const KEYS: Key[] = [
  { h: 0, top: "#070b18", bottom: "#18213c", sun: "#8ea4dc", sunI: 0.5, hemiSky: "#3a4778", hemiGround: "#16120f", hemiI: 0.55, night: 1, exposure: 1.25 },
  { h: 4.6, top: "#0d1430", bottom: "#3b3552", sun: "#8ea4dc", sunI: 0.45, hemiSky: "#454a78", hemiGround: "#1d1712", hemiI: 0.55, night: 0.9, exposure: 1.2 },
  { h: 6.2, top: "#4f6aa6", bottom: "#f0a77c", sun: "#ffa868", sunI: 1.9, hemiSky: "#9fb0d6", hemiGround: "#4c3a2a", hemiI: 0.75, night: 0.12, exposure: 1.05 },
  { h: 8.5, top: "#7fb0e2", bottom: "#e6ecea", sun: "#fff0d6", sunI: 3.4, hemiSky: "#bcd3ee", hemiGround: "#62503c", hemiI: 0.7, night: 0, exposure: 1 },
  { h: 13, top: "#72aae6", bottom: "#dce9f0", sun: "#fffaf0", sunI: 3.6, hemiSky: "#c4daf2", hemiGround: "#6a5842", hemiI: 0.72, night: 0, exposure: 0.98 },
  { h: 16.4, top: "#7d9fd0", bottom: "#f5cf9c", sun: "#ffc074", sunI: 3.6, hemiSky: "#b3bfd8", hemiGround: "#664a32", hemiI: 0.58, night: 0, exposure: 1.02 },
  { h: 18.2, top: "#46528a", bottom: "#ee8456", sun: "#ff8646", sunI: 2.0, hemiSky: "#8a7ca4", hemiGround: "#4a2e20", hemiI: 0.6, night: 0.2, exposure: 1.08 },
  { h: 19.6, top: "#141a3e", bottom: "#6e4766", sun: "#9aa8dc", sunI: 0.5, hemiSky: "#454c7c", hemiGround: "#251a16", hemiI: 0.5, night: 0.8, exposure: 1.2 },
  { h: 24, top: "#070b18", bottom: "#18213c", sun: "#8ea4dc", sunI: 0.5, hemiSky: "#3a4778", hemiGround: "#16120f", hemiI: 0.55, night: 1, exposure: 1.25 },
];

const parsed = KEYS.map((k) => ({
  ...k,
  cTop: new THREE.Color(k.top),
  cBottom: new THREE.Color(k.bottom),
  cSun: new THREE.Color(k.sun),
  cHemiSky: new THREE.Color(k.hemiSky),
  cHemiGround: new THREE.Color(k.hemiGround),
}));

export type Sky = {
  top: THREE.Color;
  bottom: THREE.Color;
  sun: THREE.Color;
  sunI: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
  night: number;
  exposure: number;
  flash: number;
  dir: THREE.Vector3;
};

export const createSky = (): Sky => ({
  top: new THREE.Color(),
  bottom: new THREE.Color(),
  sun: new THREE.Color(),
  sunI: 0,
  hemiSky: new THREE.Color(),
  hemiGround: new THREE.Color(),
  hemiI: 0,
  night: 0,
  exposure: 1,
  flash: 0,
  dir: new THREE.Vector3(),
});

const STORM = new THREE.Color("#5d6672");
const STORM_TOP = new THREE.Color("#3c434e");
const sunDir = new THREE.Vector3();
const moonDir = new THREE.Vector3(-0.45, 0.8, 0.4).normalize();

/** Fills `out` with the light at `hour` (0–24), dimmed and greyed by `rain` (0–1). */
export function sampleSky(hour: number, rain: number, out: Sky) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < parsed.length - 2 && parsed[i + 1].h <= h) i++;
  const a = parsed[i];
  const b = parsed[i + 1];
  const t = smooth(0, 1, (h - a.h) / (b.h - a.h));

  out.top.lerpColors(a.cTop, b.cTop, t);
  out.bottom.lerpColors(a.cBottom, b.cBottom, t);
  out.sun.lerpColors(a.cSun, b.cSun, t);
  out.hemiSky.lerpColors(a.cHemiSky, b.cHemiSky, t);
  out.hemiGround.lerpColors(a.cHemiGround, b.cHemiGround, t);
  out.sunI = a.sunI + (b.sunI - a.sunI) * t;
  out.hemiI = a.hemiI + (b.hemiI - a.hemiI) * t;
  out.night = a.night + (b.night - a.night) * t;
  out.exposure = a.exposure + (b.exposure - a.exposure) * t;

  // The sun climbs from the east at 6:00 and sets in the west near 19:00.
  const day = clamp((h - 5.8) / 13.2, 0, 1);
  const elev = Math.max(0.2, Math.sin(Math.PI * day) * 1.0);
  const az = Math.PI * 0.95 - day * Math.PI * 1.05;
  sunDir.set(Math.cos(elev) * Math.cos(az), Math.sin(elev), Math.cos(elev) * Math.sin(az));
  out.dir.copy(sunDir).lerp(moonDir, smooth(0.3, 0.75, out.night)).normalize();

  if (rain > 0) {
    const grey = rain * (1 - out.night * 0.6) * 0.75;
    out.top.lerp(STORM_TOP, grey);
    out.bottom.lerp(STORM, grey);
    out.sunI *= 1 - rain * 0.72;
    out.hemiI *= 1 - rain * 0.15;
  }
  return out;
}
