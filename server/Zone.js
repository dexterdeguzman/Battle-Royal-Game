const C = require('./constants');

class Zone {
  constructor() {
    this.centerX = C.MAP_WIDTH / 2;
    this.centerY = C.MAP_HEIGHT / 2;
    this.initialRadius = C.ZONE_INITIAL_RADIUS;
    this.currentRadius = this.initialRadius;
    this.elapsed = 0;
    this.warning = false;
    this.warningCountdown = 0; // seconds until shrink starts
    this.shrinking = false;
  }

  reset() {
    this.currentRadius = this.initialRadius;
    this.elapsed = 0;
    this.warning = false;
    this.warningCountdown = 0;
    this.shrinking = false;
  }

  update(dt) {
    this.elapsed += dt;

    // Warning phase: between WARNING_TIME and SHRINK_START
    if (this.elapsed >= C.ZONE_WARNING_TIME && this.elapsed < C.ZONE_SHRINK_START) {
      this.warning = true;
      this.warningCountdown = Math.ceil(C.ZONE_SHRINK_START - this.elapsed);
      this.shrinking = false;
    } else if (this.elapsed >= C.ZONE_SHRINK_START) {
      this.warning = false;
      this.shrinking = true;
      this.warningCountdown = 0;

      const shrinkElapsed = this.elapsed - C.ZONE_SHRINK_START;
      const t = Math.min(shrinkElapsed / C.ZONE_SHRINK_DURATION, 1);
      this.currentRadius = this.initialRadius * (1 - t);
    } else {
      this.warning = false;
      this.shrinking = false;
      this.warningCountdown = 0;
    }
  }

  isOutside(x, y) {
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    return Math.sqrt(dx * dx + dy * dy) > this.currentRadius;
  }

  getDamagePerSec() {
    if (this.currentRadius < C.ZONE_FAST_THRESHOLD) {
      return C.ZONE_DAMAGE_FAST;
    }
    return C.ZONE_DAMAGE_PER_SEC;
  }

  toSnapshot() {
    return {
      centerX: this.centerX,
      centerY: this.centerY,
      radius: Math.round(this.currentRadius),
      warning: this.warning,
      warningCountdown: this.warningCountdown,
      shrinking: this.shrinking,
    };
  }
}

module.exports = Zone;
