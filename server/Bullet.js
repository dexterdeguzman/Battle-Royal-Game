const C = require('./constants');

let nextBulletId = 0;

class Bullet {
  constructor(ownerId, x, y, angle, speed, damage) {
    this.id = nextBulletId++;
    this.ownerId = ownerId;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.speed = speed;
    this.maxRange = C.AUTO_SHOOT_RADIUS;
    this.age = 0;
    this.dead = false;
  }

  update(dt, ownerX, ownerY) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;

    // Kill bullet when it's beyond the shoot radius from the owner's CURRENT position
    // This keeps bullets within the visible dashed circle even when the player moves
    if (ownerX !== undefined && ownerY !== undefined) {
      const dx = this.x - ownerX;
      const dy = this.y - ownerY;
      if (dx * dx + dy * dy >= this.maxRange * this.maxRange) {
        this.dead = true;
      }
    }
  }

  toSnapshot() {
    return {
      id: this.id,
      x: Math.round(this.x),
      y: Math.round(this.y),
      ownerId: this.ownerId,
    };
  }
}

module.exports = Bullet;
