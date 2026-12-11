/**
 * Pixel-art mouse cursors, one per kind of thing you can do on an island.
 * Drawn from 16×16 bitmaps into SVG data URLs (2 screen pixels per pixel),
 * with a dark outline so they read on light grass and dark night alike.
 */

export type CursorName = "walk" | "plant" | "fish" | "fire";

const INK: Record<string, string> = {
  o: "#17140f",
  w: "#fff6e4",
  A: "#ff6a2a",
  a: "#c8461c",
  G: "#7ad655",
  g: "#3f9a34",
  b: "#8a5a34",
  F: "#f59a38",
  Y: "#ffd34e",
  R: "#ff6a2a",
};

const BITMAPS: Record<CursorName, { rows: string[]; hot: [number, number] }> = {
  // Two footprints: walk here.
  walk: {
    hot: [8, 8],
    rows: [
      "..........o.o.o.",
      ".........oAoAoAo",
      "..........ooooo.",
      ".........oAAAAAo",
      ".........oAAAAAo",
      "..........oAAAo.",
      "..........oAAAo.",
      "...........ooo..",
      "..o.o.o.........",
      ".oAoAoAo........",
      "..ooooo.........",
      ".oAAAAAo........",
      ".oAAAAAo........",
      "..oAAAo.........",
      "..oAAAo.........",
      "...ooo..........",
    ],
  },
  // A sprout in a mound of soil: plant here.
  plant: {
    hot: [7, 13],
    rows: [
      "................",
      "..ooo.....ooo...",
      ".oGGGo...oGGGo..",
      "oGGGGGo.oGGGGGo.",
      "oGGgGGGoGGGgGGo.",
      ".oGGgGGoGGgGGo..",
      "..oGGGoGoGGGo...",
      "...ooooGoooo....",
      "......oGo.......",
      "......oGo.......",
      "......oGo.......",
      "....ooooooo.....",
      "...obbbbbbbo....",
      "..obbbbbbbbbo...",
      "..ooooooooooo...",
      "................",
    ],
  },
  // A koi: something's in the water.
  fish: {
    hot: [8, 8],
    rows: [
      "................",
      "................",
      "................",
      "......oooo......",
      "....ooFFFFoo..oo",
      "...oFFFFFFFFooFo",
      "..oFwFFFFFFFFFFo",
      "..oFoFFFFFFFFFo.",
      "..oFFFFFFFFFFFFo",
      "...oFFFFFFFFooFo",
      "....ooFFFFoo..oo",
      "......oooo......",
      "................",
      "................",
      "................",
      "................",
    ],
  },
  // A flame: stoke the fire.
  fire: {
    hot: [8, 12],
    rows: [
      "................",
      "......o.........",
      ".....oYo........",
      ".....oYYo....o..",
      "....oYRYo...oYo.",
      "...oYRRYo...oYo.",
      "...oYRRRYo.oYYo.",
      "..oYRRwRRYooYRYo",
      "..oYRwwwRRYYRRYo",
      "..oYRwwwwRRRRRYo",
      "..oYRRwwwRRRRYo.",
      "...oYRRRRRRRYo..",
      "....ooYYYYYoo...",
      "......ooooo.....",
      "................",
      "................",
    ],
  },
};

function toCss({ rows, hot }: { rows: string[]; hot: [number, number] }) {
  let rects = "";
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const fill = INK[ch];
      if (fill) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`;
    });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hot[0] * 2} ${hot[1] * 2}, pointer`;
}

export const CURSORS = Object.fromEntries(Object.entries(BITMAPS).map(([k, v]) => [k, toCss(v)])) as Record<CursorName, string>;
