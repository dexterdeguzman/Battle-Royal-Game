// Christmas-themed arena renderer:
// snowy ground, gift-box cover, icy walls, candy-cane border with fairy lights,
// snowball bullets, falling snow, and a Santa hat on every character.

const GIFT_COLORS = [
  { box: '#c8102e', ribbon: '#ffd166' }, // red + gold
  { box: '#1a7f3c', ribbon: '#f4f9ff' }, // green + white
  { box: '#2a5bd7', ribbon: '#ff4d4d' }, // blue + red
  { box: '#d9a400', ribbon: '#c8102e' }, // gold + red
  { box: '#7b3fbf', ribbon: '#7ee08a' }, // purple + green
];
const LIGHT_COLORS = ['#ff4d4d', '#3ccf6e', '#ffd84d', '#4dc3ff', '#ff8ad8'];
const BORDER = 20;

// Small deterministic PRNG so every client draws the same snow patches
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.avatarCache = {}; // playerId -> Image
    this.gridSize = 100;

    this.decorArena = null;   // arena the decor below was built for
    this.snowPatches = [];
    this.sparkles = [];
    this.candyPattern = this.makeCandyPattern();

    this.flakes = [];         // screen-space falling snow
    this.lastFrame = performance.now();
  }

  render(state, camera, localPlayerId, particles, hud) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;

    // Outside the map: deep night
    ctx.fillStyle = '#070d1c';
    ctx.fillRect(0, 0, w, h);

    if (!state) return;

    this.buildDecor(state.arena);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Snowy ground
    this.drawGround(state.arena, camera, now);

    // Draw zone (unsafe area)
    this.drawZone(state.zone, camera);

    // Draw walls (gift boxes, ice walls, candy-cane border)
    this.drawWalls(state.arena, camera);
    this.drawBorderLights(state.arena, camera, now);

    // Draw bullets (snowballs)
    this.drawBullets(state.bullets);

    // Draw players
    this.drawPlayers(state.players, localPlayerId);

    // Draw particles
    particles.render(ctx, 0, 0); // already in world space after translate

    ctx.restore();

    // Falling snow over the world, under the HUD
    this.drawSnowfall(w, h, dt, camera);

    // Draw HUD in screen space
    if (hud) {
      const localPlayer = state.players.find(p => p.id === localPlayerId);
      hud.render(ctx, w, h, localPlayer, state);
    }
  }

  // ---------- Setup ----------

  makeCandyPattern() {
    const c = document.createElement('canvas');
    c.width = 28;
    c.height = 28;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f9ff';
    g.fillRect(0, 0, 28, 28);
    g.fillStyle = '#d4122b';
    // Diagonal stripes that tile seamlessly
    for (let o = -28; o < 56; o += 14) {
      g.beginPath();
      g.moveTo(o, 0);
      g.lineTo(o + 7, 0);
      g.lineTo(o + 7 + 28, 28);
      g.lineTo(o + 28, 28);
      g.closePath();
      g.fill();
    }
    return this.ctx.createPattern(c, 'repeat');
  }

  buildDecor(arena) {
    if (!arena || this.decorArena === arena) return;
    this.decorArena = arena;
    const rand = mulberry32(1225);
    const area = arena.width * arena.height;

    this.snowPatches = [];
    const patchCount = Math.round(area / 90000);
    for (let i = 0; i < patchCount; i++) {
      this.snowPatches.push({
        x: rand() * arena.width,
        y: rand() * arena.height,
        rx: 50 + rand() * 110,
        ry: 25 + rand() * 50,
        rot: rand() * Math.PI,
        a: 0.015 + rand() * 0.025,
      });
    }

    this.sparkles = [];
    const sparkleCount = Math.round(area / 20000);
    for (let i = 0; i < sparkleCount; i++) {
      this.sparkles.push({
        x: rand() * arena.width,
        y: rand() * arena.height,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  // ---------- World ----------

  drawGround(arena, camera, now) {
    const ctx = this.ctx;
    const vx = camera.x, vy = camera.y;
    const vw = this.canvas.width, vh = this.canvas.height;
    const mapW = arena ? arena.width : vw;
    const mapH = arena ? arena.height : vh;

    // Base: moonlit snow
    ctx.fillStyle = '#1c2b47';
    ctx.fillRect(0, 0, mapW, mapH);

    // Soft snow drifts (only those on screen)
    for (const p of this.snowPatches) {
      if (p.x + p.rx < vx || p.x - p.rx > vx + vw || p.y + p.rx < vy || p.y - p.rx > vy + vh) continue;
      ctx.fillStyle = `rgba(225, 238, 255, ${p.a})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint grid so movement still reads clearly
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.05)';
    ctx.lineWidth = 1;
    const startX = Math.floor(vx / this.gridSize) * this.gridSize;
    const startY = Math.floor(vy / this.gridSize) * this.gridSize;
    ctx.beginPath();
    for (let x = startX; x <= vx + vw; x += this.gridSize) {
      ctx.moveTo(x, vy);
      ctx.lineTo(x, vy + vh);
    }
    for (let y = startY; y <= vy + vh; y += this.gridSize) {
      ctx.moveTo(vx, y);
      ctx.lineTo(vx + vw, y);
    }
    ctx.stroke();

    // Glittering snow
    const t = now / 1000;
    for (const s of this.sparkles) {
      if (s.x < vx || s.x > vx + vw || s.y < vy || s.y > vy + vh) continue;
      const a = Math.max(0, Math.sin(t * 2 + s.phase)) * 0.8;
      if (a < 0.05) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
    }
  }

  drawZone(zone, camera) {
    if (!zone) return;
    const ctx = this.ctx;

    // Draw unsafe area as red overlay
    // Use a clipping approach: fill entire visible area with red, then clear the safe circle
    ctx.save();

    // Red overlay
    ctx.fillStyle = 'rgba(255, 0, 0, 0.15)';

    // Draw the full visible area
    ctx.beginPath();
    ctx.rect(camera.x, camera.y, this.canvas.width, this.canvas.height);

    // Cut out the safe zone circle (counter-clockwise to create a hole)
    ctx.moveTo(zone.centerX + zone.radius, zone.centerY);
    ctx.arc(zone.centerX, zone.centerY, Math.max(0, zone.radius), 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    // Draw zone border
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zone.centerX, zone.centerY, Math.max(0, zone.radius), 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  drawWalls(arena, camera) {
    if (!arena || !arena.walls) return;
    const vx = camera.x - 40, vy = camera.y - 40;
    const vw = this.canvas.width + 80, vh = this.canvas.height + 80;

    arena.walls.forEach((wall, i) => {
      if (wall.x > vx + vw || wall.x + wall.w < vx || wall.y > vy + vh || wall.y + wall.h < vy) return;

      const isBorder = wall.w >= arena.width || wall.h >= arena.height;
      const isThin = Math.min(wall.w, wall.h) <= 30;

      if (isBorder) this.drawCandyWall(wall);
      else if (isThin) this.drawIceWall(wall);
      else this.drawGift(wall, i);
    });
  }

  drawCandyWall(wall) {
    const ctx = this.ctx;
    ctx.fillStyle = this.candyPattern;
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.strokeStyle = 'rgba(120, 0, 20, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(wall.x + 0.5, wall.y + 0.5, wall.w - 1, wall.h - 1);
  }

  drawIceWall(wall) {
    const ctx = this.ctx;
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(wall.x + 3, wall.y + 4, wall.w, wall.h);

    // Ice body
    const g = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y + wall.h);
    g.addColorStop(0, '#bfe6ff');
    g.addColorStop(0.5, '#86c8f0');
    g.addColorStop(1, '#5aa6d8');
    ctx.fillStyle = g;
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

    // Snow cap along the top / left edge
    ctx.fillStyle = '#f4f9ff';
    if (wall.w >= wall.h) ctx.fillRect(wall.x, wall.y, wall.w, Math.max(4, wall.h * 0.3));
    else ctx.fillRect(wall.x, wall.y, Math.max(4, wall.w * 0.3), wall.h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(wall.x + 0.5, wall.y + 0.5, wall.w - 1, wall.h - 1);
  }

  drawGift(wall, index) {
    const ctx = this.ctx;
    const c = GIFT_COLORS[index % GIFT_COLORS.length];
    const { x, y, w, h } = wall;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rib = Math.max(6, Math.min(w, h) * 0.16);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + 4, y + 6, w, h);

    // Box
    ctx.fillStyle = c.box;
    ctx.fillRect(x, y, w, h);

    // Light / shade for a bit of depth
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x, y, w, h * 0.25);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(x, y + h * 0.8, w, h * 0.2);

    // Ribbon cross
    ctx.fillStyle = c.ribbon;
    ctx.fillRect(cx - rib / 2, y, rib, h);
    ctx.fillRect(x, cy - rib / 2, w, rib);

    // Bow
    const bow = rib * 1.3;
    ctx.beginPath();
    ctx.ellipse(cx - bow * 0.8, cy, bow, bow * 0.55, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + bow * 0.8, cy, bow, bow * 0.55, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, rib * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Snow on top
    ctx.fillStyle = 'rgba(244, 249, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.quadraticCurveTo(x + w * 0.25, y - 4, x + w * 0.5, y + 3);
    ctx.quadraticCurveTo(x + w * 0.75, y - 4, x + w, y + 5);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  drawBorderLights(arena, camera, now) {
    if (!arena) return;
    const ctx = this.ctx;
    const spacing = 70;
    const inset = BORDER + 8;
    const vx = camera.x - 20, vy = camera.y - 20;
    const vw = this.canvas.width + 40, vh = this.canvas.height + 40;
    const t = now / 1000;

    const bulb = (x, y, n) => {
      if (x < vx || x > vx + vw || y < vy || y > vy + vh) return;
      const color = LIGHT_COLORS[n % LIGHT_COLORS.length];
      const on = 0.45 + 0.55 * Math.max(0, Math.sin(t * 3 + n * 1.3));
      ctx.globalAlpha = on * 0.35;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5 + on * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    // Only walk the parts of each edge that are on screen
    const xFrom = Math.max(0, Math.floor(vx / spacing));
    const xTo = Math.min(Math.floor(arena.width / spacing), Math.ceil((vx + vw) / spacing));
    const yFrom = Math.max(0, Math.floor(vy / spacing));
    const yTo = Math.min(Math.floor(arena.height / spacing), Math.ceil((vy + vh) / spacing));

    if (vy < inset + 20) for (let i = xFrom; i <= xTo; i++) bulb(i * spacing, inset, i);
    if (vy + vh > arena.height - inset - 20) for (let i = xFrom; i <= xTo; i++) bulb(i * spacing, arena.height - inset, i + 2);
    if (vx < inset + 20) for (let i = yFrom; i <= yTo; i++) bulb(inset, i * spacing, i + 1);
    if (vx + vw > arena.width - inset - 20) for (let i = yFrom; i <= yTo; i++) bulb(arena.width - inset, i * spacing, i + 3);
  }

  drawBullets(bullets) {
    if (!bullets) return;
    const ctx = this.ctx;

    for (const bullet of bullets) {
      // Frosty glow
      ctx.fillStyle = 'rgba(180, 220, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 8, 0, Math.PI * 2);
      ctx.fill();

      // Snowball
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(140, 180, 220, 0.6)';
      ctx.beginPath();
      ctx.arc(bullet.x + 1.2, bullet.y + 1.2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayers(players, localPlayerId) {
    if (!players) return;
    const ctx = this.ctx;
    const BODY_RADIUS = 22; // bigger character body

    // Draw other players first, local player on top
    const sorted = [...players].sort((a, b) => {
      if (a.id === localPlayerId) return 1;
      if (b.id === localPlayerId) return -1;
      return 0;
    });

    for (const player of sorted) {
      if (!player.alive) continue;

      const isLocal = player.id === localPlayerId;

      // Shadow under character
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + BODY_RADIUS + 3, BODY_RADIUS * 0.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Player avatar as main body (clipped circle)
      this.drawAvatarBody(player, BODY_RADIUS);

      // Border ring (color-coded)
      ctx.strokeStyle = isLocal ? '#44ff44' : '#ff4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, BODY_RADIUS + 1, 0, Math.PI * 2);
      ctx.stroke();

      // Candy-cane snowball launcher pointing at aim direction
      const gunStart = BODY_RADIUS + 2;
      const gunLen = BODY_RADIUS + 14;
      const sx = player.x + Math.cos(player.angle) * gunStart;
      const sy = player.y + Math.sin(player.angle) * gunStart;
      const ex = player.x + Math.cos(player.angle) * gunLen;
      const ey = player.y + Math.sin(player.angle) * gunLen;
      ctx.lineCap = 'butt';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#f4f9ff';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = '#d4122b';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Santa hat
      this.drawSantaHat(player.x, player.y, BODY_RADIUS);

      // Name label (raised to clear the hat)
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, player.x, player.y - BODY_RADIUS - 32);

      // HP bar
      const hpBarWidth = 44;
      const hpBarHeight = 5;
      const hpX = player.x - hpBarWidth / 2;
      const hpY = player.y - BODY_RADIUS - 26;
      const hpRatio = Math.max(0, player.hp / 100);

      // HP bar background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(hpX - 1, hpY - 1, hpBarWidth + 2, hpBarHeight + 2);
      ctx.fillStyle = '#333';
      ctx.fillRect(hpX, hpY, hpBarWidth, hpBarHeight);
      ctx.fillStyle = hpRatio > 0.5 ? '#44cc44' : hpRatio > 0.25 ? '#cccc44' : '#cc4444';
      ctx.fillRect(hpX, hpY, hpBarWidth * hpRatio, hpBarHeight);
    }
  }

  // Small Santa hat perched on top of the avatar, tilted, tip flopping right
  drawSantaHat(x, y, r) {
    const ctx = this.ctx;
    const s = r * 0.85; // keep it small
    ctx.save();
    ctx.translate(x + r * 0.12, y - r * 0.8);
    ctx.rotate(0.22);

    // Hat body
    ctx.fillStyle = '#d4122b';
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, 0);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.85, s * 0.05, -s * 0.98);
    ctx.quadraticCurveTo(s * 0.65, -s * 1.05, s * 0.95, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.48, s * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    // Shading on the fold
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.moveTo(s * 0.2, -s * 0.15);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.6, s * 0.95, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.48, s * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    // White fur brim
    ctx.fillStyle = '#f7fbff';
    const bw = s * 1.7, bh = s * 0.32;
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + bh / 2, -bh / 2);
    ctx.lineTo(bw / 2 - bh / 2, -bh / 2);
    ctx.arc(bw / 2 - bh / 2, 0, bh / 2, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-bw / 2 + bh / 2, bh / 2);
    ctx.arc(-bw / 2 + bh / 2, 0, bh / 2, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    // Pom-pom
    ctx.beginPath();
    ctx.arc(s * 0.95, -s * 0.5, s * 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ---------- Screen space ----------

  drawSnowfall(w, h, dt, camera) {
    const ctx = this.ctx;
    const target = Math.round(Math.min(140, (w * h) / 12000));
    while (this.flakes.length < target) {
      this.flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.2,
        drift: Math.random() * Math.PI * 2,
        a: 0.35 + Math.random() * 0.45,
      });
    }
    if (this.flakes.length > target) this.flakes.length = target;

    // Flakes shift a little with the camera for a sense of depth
    const camDX = this.lastCamX === undefined ? 0 : camera.x - this.lastCamX;
    const camDY = this.lastCamY === undefined ? 0 : camera.y - this.lastCamY;
    this.lastCamX = camera.x;
    this.lastCamY = camera.y;

    for (const f of this.flakes) {
      f.drift += dt * 1.2;
      f.y += (25 + f.r * 18) * dt - camDY * 0.3 * (f.r / 3);
      f.x += Math.sin(f.drift) * 12 * dt - camDX * 0.3 * (f.r / 3);
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      if (f.y < -5) f.y = h + 5;
      if (f.x > w + 5) f.x = -5;
      if (f.x < -5) f.x = w + 5;

      ctx.fillStyle = `rgba(255, 255, 255, ${f.a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- Avatars ----------

  drawAvatarBody(player, radius) {
    const ctx = this.ctx;

    let img = this.avatarCache[player.id];
    if (!img) {
      img = new Image();
      img.src = player.avatar;
      this.avatarCache[player.id] = img;
    }

    if (img.complete && img.naturalWidth > 0) {
      // Draw avatar clipped to circle as the full character body
      ctx.save();
      ctx.beginPath();
      ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, player.x - radius, player.y - radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      // Fallback: colored circle with initial
      ctx.fillStyle = '#555';
      ctx.beginPath();
      ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(player.name[0]?.toUpperCase() || '?', player.x, player.y);
      ctx.textBaseline = 'alphabetic';
    }
  }

  cacheAvatars(players) {
    for (const p of players) {
      if (p.avatar && !this.avatarCache[p.id]) {
        const img = new Image();
        img.src = p.avatar;
        this.avatarCache[p.id] = img;
      }
    }
  }
}
