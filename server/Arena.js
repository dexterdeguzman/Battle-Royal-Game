const C = require('./constants');

const walls = [
  // Outer boundary
  { x: 0, y: 0, w: C.MAP_WIDTH, h: 20 },           // top
  { x: 0, y: C.MAP_HEIGHT - 20, w: C.MAP_WIDTH, h: 20 }, // bottom
  { x: 0, y: 0, w: 20, h: C.MAP_HEIGHT },           // left
  { x: C.MAP_WIDTH - 20, y: 0, w: 20, h: C.MAP_HEIGHT }, // right

  // Central building (200x200 with openings)
  { x: 1400, y: 1400, w: 200, h: 20 },  // top wall
  { x: 1400, y: 1580, w: 200, h: 20 },  // bottom wall
  { x: 1400, y: 1400, w: 20, h: 80 },   // left top
  { x: 1400, y: 1520, w: 20, h: 80 },   // left bottom
  { x: 1580, y: 1400, w: 20, h: 80 },   // right top
  { x: 1580, y: 1520, w: 20, h: 80 },   // right bottom

  // NW quadrant structures
  { x: 400, y: 300, w: 120, h: 20 },
  { x: 400, y: 300, w: 20, h: 100 },
  { x: 700, y: 500, w: 80, h: 60 },
  { x: 300, y: 700, w: 60, h: 80 },

  // NE quadrant structures
  { x: 2200, y: 350, w: 100, h: 20 },
  { x: 2280, y: 350, w: 20, h: 120 },
  { x: 2500, y: 600, w: 60, h: 80 },
  { x: 1900, y: 500, w: 80, h: 60 },

  // SW quadrant structures
  { x: 400, y: 2200, w: 20, h: 120 },
  { x: 400, y: 2300, w: 100, h: 20 },
  { x: 700, y: 2400, w: 80, h: 60 },
  { x: 300, y: 2000, w: 60, h: 80 },

  // SE quadrant structures
  { x: 2200, y: 2300, w: 120, h: 20 },
  { x: 2300, y: 2200, w: 20, h: 100 },
  { x: 2500, y: 2100, w: 60, h: 80 },
  { x: 1900, y: 2400, w: 80, h: 60 },

  // Mid-field cover
  { x: 1000, y: 800, w: 100, h: 40 },
  { x: 1800, y: 800, w: 40, h: 100 },
  { x: 1000, y: 2100, w: 40, h: 100 },
  { x: 1800, y: 2100, w: 100, h: 40 },
  { x: 600, y: 1400, w: 60, h: 60 },
  { x: 2300, y: 1400, w: 60, h: 60 },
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
