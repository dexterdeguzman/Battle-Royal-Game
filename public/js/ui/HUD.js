export class HUD {
  constructor() {
    this.killFeed = []; // { text, timer }
    this.zoneWarning = false;
    this.round = 1;
    this.totalRounds = 3;
  }

  setRound(round, totalRounds) {
    this.round = round;
    this.totalRounds = totalRounds;
  }

  addKillFeed(killerName, victimName) {
    this.killFeed.push({
      text: `${killerName} eliminated ${victimName}`,
      timer: 4,
    });
    if (this.killFeed.length > 5) {
      this.killFeed.shift();
    }
  }

  update(dt) {
    // Update kill feed timers
    for (let i = this.killFeed.length - 1; i >= 0; i--) {
      this.killFeed[i].timer -= dt;
      if (this.killFeed[i].timer <= 0) {
        this.killFeed.splice(i, 1);
      }
    }
  }

  render(ctx, w, h, localPlayer, state) {
    // HP Bar (bottom left)
    if (localPlayer && localPlayer.alive) {
      this.drawHealthBar(ctx, 20, h - 50, localPlayer);
    }

    // Player count (top left)
    if (state) {
      const alive = state.players.filter(p => p.alive).length;
      const total = state.players.length;

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Alive: ${alive} / ${total}`, 20, 30);

      // Round indicator (top center)
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`Round ${this.round} of ${this.totalRounds}`, w / 2, 30);
    }

    // Kill feed (top right)
    ctx.textAlign = 'right';
    ctx.font = '13px sans-serif';
    this.killFeed.forEach((entry, i) => {
      const alpha = Math.min(1, entry.timer);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillText(entry.text, w - 20, 30 + i * 20);
    });

    // Zone closing warning (10 second countdown before zone starts shrinking)
    if (state && state.zone && state.zone.warning) {
      const pulse = 0.6 + Math.sin(Date.now() / 300) * 0.4;

      // Dark background bar
      ctx.fillStyle = `rgba(0, 0, 0, 0.6)`;
      ctx.fillRect(w / 2 - 220, 50, 440, 50);
      ctx.strokeStyle = `rgba(255, 50, 50, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(w / 2 - 220, 50, 440, 50);

      // Warning text
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 50, 50, ${pulse})`;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`SAFE ZONE CLOSING IN ${state.zone.warningCountdown}s`, w / 2, 82);
    }

    // Zone is actively shrinking
    if (state && state.zone && state.zone.shrinking) {
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 100, 50, ${0.5 + Math.sin(Date.now() / 500) * 0.3})`;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('ZONE IS CLOSING!', w / 2, 70);
    }

    // Outside safe zone damage warning
    if (localPlayer && localPlayer.alive && state && state.zone) {
      const dx = localPlayer.x - state.zone.centerX;
      const dy = localPlayer.y - state.zone.centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > state.zone.radius) {
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(255, 50, 50, ${0.6 + Math.sin(Date.now() / 200) * 0.4})`;
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('OUTSIDE SAFE ZONE!', w / 2, h - 80);
      }
    }

    // Minimap (bottom right)
    this.drawMinimap(ctx, w, h, state, localPlayer);
  }

  drawHealthBar(ctx, x, y, player) {
    const barW = 200;
    const barH = 20;
    const ratio = Math.max(0, player.hp / 100);

    // Background
    ctx.fillStyle = '#333';
    ctx.fillRect(x, y, barW, barH);

    // HP fill
    ctx.fillStyle = ratio > 0.5 ? '#44cc44' : ratio > 0.25 ? '#cccc44' : '#cc4444';
    ctx.fillRect(x, y, barW * ratio, barH);

    // Border
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barW, barH);

    // Text
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(player.hp)} HP`, x + barW / 2, y + 14);
  }

  drawMinimap(ctx, w, h, state, localPlayer) {
    if (!state) return;

    const mapSize = 140;
    const mx = w - mapSize - 15;
    const my = h - mapSize - 15;
    const mapW = (state.arena && state.arena.width) || 5000;
    const scale = mapSize / mapW;

    // Background (snowy night)
    ctx.fillStyle = 'rgba(14, 26, 48, 0.8)';
    ctx.fillRect(mx, my, mapSize, mapSize);

    // Cover pieces, so players can find their way around the bigger map
    if (state.arena && state.arena.walls) {
      ctx.fillStyle = 'rgba(220, 235, 255, 0.35)';
      for (const wall of state.arena.walls) {
        if (wall.w >= mapW || wall.h >= mapW) continue; // skip outer border
        ctx.fillRect(mx + wall.x * scale, my + wall.y * scale,
          Math.max(1, wall.w * scale), Math.max(1, wall.h * scale));
      }
    }

    // Candy-cane frame
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#f4f9ff';
    ctx.strokeRect(mx, my, mapSize, mapSize);
    ctx.lineDashOffset = 6;
    ctx.strokeStyle = '#d4122b';
    ctx.strokeRect(mx, my, mapSize, mapSize);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // Zone circle (clipped so it never spills outside the minimap)
    if (state.zone) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(mx, my, mapSize, mapSize);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 100, 100, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(
        mx + state.zone.centerX * scale,
        my + state.zone.centerY * scale,
        state.zone.radius * scale,
        0, Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }

    // Players
    for (const p of state.players) {
      if (!p.alive) continue;
      const px = mx + p.x * scale;
      const py = my + p.y * scale;

      const isLocal = localPlayer && p.id === localPlayer.id;
      ctx.fillStyle = isLocal ? '#44ff44' : '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, isLocal ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
