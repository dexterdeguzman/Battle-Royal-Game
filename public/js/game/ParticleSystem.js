export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count, color, speed, lifetime, size) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.5 + Math.random() * 0.5);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: lifetime,
        maxLife: lifetime,
        color,
        size: size * (0.5 + Math.random() * 0.5),
      });
    }
  }

  emitDirectional(x, y, angle, count, color, speed, lifetime, size, spread) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const spd = speed * (0.5 + Math.random() * 0.5);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: lifetime,
        maxLife: lifetime,
        color,
        size: size * (0.5 + Math.random() * 0.5),
      });
    }
  }

  muzzleFlash(x, y, angle) {
    this.emitDirectional(x, y, angle, 6, '#ffcc00', 200, 0.12, 3, 0.6);
  }

  hitEffect(x, y) {
    this.emit(x, y, 5, '#ff4444', 100, 0.2, 2);
  }

  deathEffect(x, y) {
    this.emit(x, y, 20, '#ff4444', 150, 0.5, 4);
    this.emit(x, y, 10, '#ffcc00', 100, 0.3, 3);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx, cameraX, cameraY) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cameraX, p.y - cameraY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.particles = [];
  }
}
