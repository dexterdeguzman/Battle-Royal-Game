export class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.avatarCache = {}; // playerId -> Image
    this.gridSize = 100;
  }

  render(state, camera, localPlayerId, particles, hud) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w, h);

    if (!state) return;

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Draw grid floor
    this.drawGrid(camera);

    // Draw zone (unsafe area)
    this.drawZone(state.zone, camera);

    // Draw walls
    this.drawWalls(state.arena);

    // Draw bullets
    this.drawBullets(state.bullets);

    // Draw players
    this.drawPlayers(state.players, localPlayerId);

    // Draw particles
    particles.render(ctx, 0, 0); // already in world space after translate

    ctx.restore();

    // Draw HUD in screen space
    if (hud) {
      const localPlayer = state.players.find(p => p.id === localPlayerId);
      hud.render(ctx, w, h, localPlayer, state);
    }
  }

  drawGrid(camera) {
    const ctx = this.ctx;
    ctx.strokeStyle = '#222240';
    ctx.lineWidth = 1;

    const startX = Math.floor(camera.x / this.gridSize) * this.gridSize;
    const startY = Math.floor(camera.y / this.gridSize) * this.gridSize;
    const endX = camera.x + this.canvas.width;
    const endY = camera.y + this.canvas.height;

    ctx.beginPath();
    for (let x = startX; x <= endX; x += this.gridSize) {
      ctx.moveTo(x, camera.y);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += this.gridSize) {
      ctx.moveTo(camera.x, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();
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

  drawWalls(arena) {
    if (!arena || !arena.walls) return;
    const ctx = this.ctx;

    for (const wall of arena.walls) {
      // Wall body
      ctx.fillStyle = '#3a3a5c';
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Wall border
      ctx.strokeStyle = '#4a4a7c';
      ctx.lineWidth = 1;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    }
  }

  drawBullets(bullets) {
    if (!bullets) return;
    const ctx = this.ctx;

    for (const bullet of bullets) {
      // Bullet glow
      ctx.fillStyle = 'rgba(255, 200, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 6, 0, Math.PI * 2);
      ctx.fill();

      // Bullet core
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayers(players, localPlayerId) {
    if (!players) return;
    const ctx = this.ctx;
    const BODY_RADIUS = 22; // bigger character body
    const AUTO_SHOOT_RADIUS = 300;

    // Draw other players first, local player on top
    const sorted = [...players].sort((a, b) => {
      if (a.id === localPlayerId) return 1;
      if (b.id === localPlayerId) return -1;
      return 0;
    });

    for (const player of sorted) {
      if (!player.alive) continue;

      const isLocal = player.id === localPlayerId;

      // Auto-shoot range indicator (only for local player, subtle)
      if (isLocal) {
        ctx.strokeStyle = 'rgba(255, 255, 100, 0.12)';
        ctx.lineWidth = 1;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(player.x, player.y, AUTO_SHOOT_RADIUS, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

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

      // Gun barrel pointing at aim direction
      const gunStart = BODY_RADIUS + 2;
      const gunLen = BODY_RADIUS + 14;
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(
        player.x + Math.cos(player.angle) * gunStart,
        player.y + Math.sin(player.angle) * gunStart
      );
      ctx.lineTo(
        player.x + Math.cos(player.angle) * gunLen,
        player.y + Math.sin(player.angle) * gunLen
      );
      ctx.stroke();
      // Gun tip
      ctx.fillStyle = '#aaa';
      ctx.beginPath();
      ctx.arc(
        player.x + Math.cos(player.angle) * gunLen,
        player.y + Math.sin(player.angle) * gunLen,
        3, 0, Math.PI * 2
      );
      ctx.fill();
      ctx.lineCap = 'butt';

      // Targeting line when auto-shooting
      if (player.autoTarget) {
        const target = players.find(p => p.id === player.autoTarget && p.alive);
        if (target) {
          ctx.strokeStyle = 'rgba(255, 50, 50, 0.25)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Name label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, player.x, player.y - BODY_RADIUS - 14);

      // HP bar
      const hpBarWidth = 44;
      const hpBarHeight = 5;
      const hpX = player.x - hpBarWidth / 2;
      const hpY = player.y - BODY_RADIUS - 8;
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
