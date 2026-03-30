const C = require('./constants');
const Bullet = require('./Bullet');
const Zone = require('./Zone');
const arena = require('./Arena');

class GameState {
  constructor(players) {
    this.players = players; // Map<id, Player>
    this.bullets = [];
    this.zone = new Zone();
    this.deathOrder = []; // track elimination order
    this.elapsed = 0;
    this.initialPlayerCount = players.size;
  }

  tick(dt) {
    this.elapsed += dt;

    // Process player inputs
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      this.processInput(p, dt);
    }

    // Update bullets (pass owner position so range is relative to current player pos)
    for (const b of this.bullets) {
      const owner = this.players.get(b.ownerId);
      if (owner) {
        b.update(dt, owner.x, owner.y);
      } else {
        b.update(dt);
      }
    }

    // Bullet-player collisions
    this.checkBulletPlayerCollisions();

    // Bullet-wall collisions
    this.checkBulletWallCollisions();

    // Remove dead bullets
    this.bullets = this.bullets.filter(b => !b.dead);

    // Update zone
    this.zone.update(dt);

    // Zone damage
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      if (this.zone.isOutside(p.x, p.y)) {
        p.hp -= this.zone.getDamagePerSec() * dt;
        if (p.hp <= 0) {
          this.killPlayer(p, null); // killed by zone
        }
      }
    }

    // Check round end: only end if someone has actually died
    // (prevents instant end with 1 player for testing)
    const alivePlayers = [...this.players.values()].filter(p => p.alive);
    if (this.initialPlayerCount <= 1) {
      return alivePlayers.length === 0;
    }
    return alivePlayers.length <= 1;
  }

  processInput(player, dt) {
    const input = player.input;
    let dx = input.dx || 0;
    let dy = input.dy || 0;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.sqrt(2);
      dx *= inv;
      dy *= inv;
    }

    const newX = player.x + dx * C.PLAYER_SPEED * dt;
    const newY = player.y + dy * C.PLAYER_SPEED * dt;

    // Check wall collisions for X movement
    if (!this.collidesWithWalls(newX, player.y, C.PLAYER_RADIUS)) {
      player.x = newX;
    }
    // Check wall collisions for Y movement
    if (!this.collidesWithWalls(player.x, newY, C.PLAYER_RADIUS)) {
      player.y = newY;
    }

    // Clamp to map bounds
    player.x = Math.max(C.PLAYER_RADIUS + 20, Math.min(C.MAP_WIDTH - C.PLAYER_RADIUS - 20, player.x));
    player.y = Math.max(C.PLAYER_RADIUS + 20, Math.min(C.MAP_HEIGHT - C.PLAYER_RADIUS - 20, player.y));

    // Auto-aim: lock onto nearest enemy in range, otherwise face movement direction
    const nearest = this.findNearestEnemy(player);
    if (nearest) {
      player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      player.autoTarget = nearest.id;
    } else {
      player.autoTarget = null;
      if (input.dx !== 0 || input.dy !== 0) {
        player.angle = Math.atan2(input.dy, input.dx);
      }
    }

    // Always auto-shoot (fires in whatever direction the player is facing)
    const now = this.elapsed;
    if (now - player.lastShotTime >= C.FIRE_RATE) {
      const activeBullets = this.bullets.filter(b => b.ownerId === player.id && !b.dead).length;
      if (activeBullets < C.MAX_BULLETS_PER_PLAYER) {
        const offsetX = Math.cos(player.angle) * (C.PLAYER_RADIUS + 5);
        const offsetY = Math.sin(player.angle) * (C.PLAYER_RADIUS + 5);
        const bullet = new Bullet(
          player.id,
          player.x + offsetX,
          player.y + offsetY,
          player.angle,
          C.BULLET_SPEED,
          C.BULLET_DAMAGE
        );
        this.bullets.push(bullet);
        player.lastShotTime = now;
      }
    }
  }

  findNearestEnemy(player) {
    let nearest = null;
    let nearestDist = C.AUTO_SHOOT_RADIUS * C.AUTO_SHOOT_RADIUS;

    for (const other of this.players.values()) {
      if (other.id === player.id || !other.alive) continue;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < nearestDist) {
        nearestDist = distSq;
        nearest = other;
      }
    }
    return nearest;
  }

  collidesWithWalls(x, y, radius) {
    for (const wall of arena.walls) {
      if (this.circleRectCollision(x, y, radius, wall.x, wall.y, wall.w, wall.h)) {
        return true;
      }
    }
    return false;
  }

  circleRectCollision(cx, cy, radius, rx, ry, rw, rh) {
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return (dx * dx + dy * dy) < (radius * radius);
  }

  checkBulletPlayerCollisions() {
    for (const bullet of this.bullets) {
      if (bullet.dead) continue;
      for (const player of this.players.values()) {
        if (!player.alive) continue;
        if (player.id === bullet.ownerId && bullet.age < 0.05) continue; // no self-hit

        const dx = player.x - bullet.x;
        const dy = player.y - bullet.y;
        const dist = dx * dx + dy * dy;
        const minDist = C.PLAYER_RADIUS + C.BULLET_RADIUS;

        if (dist < minDist * minDist) {
          player.hp -= bullet.damage;
          bullet.dead = true;

          if (player.hp <= 0) {
            const killer = this.players.get(bullet.ownerId);
            this.killPlayer(player, killer);
          }
          break;
        }
      }
    }
  }

  checkBulletWallCollisions() {
    for (const bullet of this.bullets) {
      if (bullet.dead) continue;
      for (const wall of arena.walls) {
        if (this.circleRectCollision(bullet.x, bullet.y, C.BULLET_RADIUS, wall.x, wall.y, wall.w, wall.h)) {
          bullet.dead = true;
          break;
        }
      }
    }
  }

  killPlayer(player, killer) {
    player.alive = false;
    player.hp = 0;
    this.deathOrder.push(player.id);

    if (killer && killer.id !== player.id) {
      killer.kills++;
    }

    return { killerId: killer ? killer.id : null, victimId: player.id };
  }

  getSnapshot() {
    const players = [];
    for (const p of this.players.values()) {
      players.push(p.toSnapshot());
    }
    const bullets = this.bullets.filter(b => !b.dead).map(b => b.toSnapshot());

    return {
      players,
      bullets,
      zone: this.zone.toSnapshot(),
      t: Date.now(),
    };
  }
}

module.exports = GameState;
