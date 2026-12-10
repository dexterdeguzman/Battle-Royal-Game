const C = require('./constants');

const W = C.MAP_WIDTH;
const H = C.MAP_HEIGHT;
const CX = W / 2;
const CY = H / 2;

// Cover for the north-west quarter (0..W/2, 0..H/2). It is mirrored into the
// other three quarters so every spawn side gets the same layout.
// Blocky pieces render as gift boxes, thin ones as icy walls.
const quarter = [
  // L-shaped corner shelter
  { x: 420, y: 420, w: 170, h: 22 },
  { x: 420, y: 420, w: 22, h: 150 },

  // Gift boxes
  { x: 820, y: 720, w: 90, h: 90 },
  { x: 460, y: 1050, w: 70, h: 70 },
  { x: 1250, y: 460, w: 80, h: 80 },
  { x: 720, y: 1650, w: 90, h: 90 },
  { x: 1350, y: 1520, w: 70, h: 70 },
  { x: 2050, y: 720, w: 80, h: 80 },
  { x: 1750, y: 1950, w: 90, h: 90 },
  { x: 1050, y: 2150, w: 60, h: 60 },
  { x: 2150, y: 1200, w: 60, h: 60 },

  // Icy walls
  { x: 1000, y: 1150, w: 190, h: 24 },
  { x: 1550, y: 900, w: 24, h: 190 },
  { x: 1850, y: 1350, w: 150, h: 24 },
  { x: 650, y: 2050, w: 24, h: 170 },
  { x: 2000, y: 1650, w: 24, h: 150 },

  // On the centre lines (mirroring keeps one copy per side)
  { x: CX - 45, y: 900, w: 90, h: 90 },
  { x: 900, y: CY - 45, w: 90, h: 90 },
  { x: CX - 90, y: 1600, w: 180, h: 24 },
  { x: 1600, y: CY - 90, w: 24, h: 180 },
];

function mirrorAll(rects) {
  const out = [];
  const seen = new Set();
  for (const r of rects) {
    const variants = [
      r,
      { x: W - r.x - r.w, y: r.y, w: r.w, h: r.h },
      { x: r.x, y: H - r.y - r.h, w: r.w, h: r.h },
      { x: W - r.x - r.w, y: H - r.y - r.h, w: r.w, h: r.h },
    ];
    for (const v of variants) {
      const key = `${v.x},${v.y},${v.w},${v.h}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(v);
      }
    }
  }
  return out;
}

// Central cabin (300x300) with a doorway on every side
const B = 300;   // building size
const T = 20;    // wall thickness
const D = 80;    // doorway width
const seg = (B - D) / 2;
const bx = CX - B / 2;
const by = CY - B / 2;
const cabin = [
  { x: bx, y: by, w: seg, h: T },                       // top-left
  { x: bx + seg + D, y: by, w: seg, h: T },             // top-right
  { x: bx, y: by + B - T, w: seg, h: T },               // bottom-left
  { x: bx + seg + D, y: by + B - T, w: seg, h: T },     // bottom-right
  { x: bx, y: by, w: T, h: seg },                       // left-top
  { x: bx, y: by + seg + D, w: T, h: seg },             // left-bottom
  { x: bx + B - T, y: by, w: T, h: seg },               // right-top
  { x: bx + B - T, y: by + seg + D, w: T, h: seg },     // right-bottom
];

const walls = [
  // Outer boundary
  { x: 0, y: 0, w: W, h: 20 },          // top
  { x: 0, y: H - 20, w: W, h: 20 },     // bottom
  { x: 0, y: 0, w: 20, h: H },          // left
  { x: W - 20, y: 0, w: 20, h: H },     // right

  ...cabin,
  ...mirrorAll(quarter),
];

// 20 spawn points around the perimeter
const spawns = [];
const margin = 150;
const perSide = 5;
for (let i = 0; i < perSide; i++) {
  const t = (i + 0.5) / perSide;
  // Top edge
  spawns.push({ x: margin + t * (C.MAP_WIDTH - 2 * margin), y: margin });
  // Bottom edge
  spawns.push({ x: margin + t * (C.MAP_WIDTH - 2 * margin), y: C.MAP_HEIGHT - margin });
  // Left edge
  spawns.push({ x: margin, y: margin + t * (C.MAP_HEIGHT - 2 * margin) });
  // Right edge
  spawns.push({ x: C.MAP_WIDTH - margin, y: margin + t * (C.MAP_HEIGHT - 2 * margin) });
}

const arena = {
  width: C.MAP_WIDTH,
  height: C.MAP_HEIGHT,
  walls,
  spawns,
};

module.exports = arena;
