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

  // Christmas theme: puff of snow when throwing
  muzzleFlash(x, y, angle) {
    this.emitDirectional(x, y, angle, 6, '#e8f4ff', 180, 0.15, 3, 0.7);
  }

  // Snowball splat
  hitEffect(x, y) {
    this.emit(x, y, 6, '#ffffff', 110, 0.25, 2.5);
    this.emit(x, y, 3, '#ff4444', 80, 0.2, 2);
  }

  // Festive confetti burst
  deathEffect(x, y) {
    this.emit(x, y, 12, '#ff4d4d', 160, 0.6, 4);
    this.emit(x, y, 10, '#3ccf6e', 150, 0.6, 4);
    this.emit(x, y, 8, '#ffd84d', 120, 0.5, 3);
    this.emit(x, y, 12, '#ffffff', 90, 0.7, 3);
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
