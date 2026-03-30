export class Interpolation {
  constructor() {
    this.prevState = null;
    this.currState = null;
    this.lastUpdateTime = 0;
    this.serverTickInterval = 50; // 20Hz = 50ms
  }

  pushState(state) {
    this.prevState = this.currState;
    this.currState = state;
    this.lastUpdateTime = performance.now();
  }

  getInterpolatedState() {
    if (!this.currState) return null;
    if (!this.prevState) return this.currState;

    const elapsed = performance.now() - this.lastUpdateTime;
    const t = Math.min(elapsed / this.serverTickInterval, 1);

    const players = this.currState.players.map(curr => {
      const prev = this.prevState.players.find(p => p.id === curr.id);
      if (!prev) return curr;

      return {
        ...curr,
        x: prev.x + (curr.x - prev.x) * t,
        y: prev.y + (curr.y - prev.y) * t,
        angle: this.lerpAngle(prev.angle, curr.angle, t),
        hp: curr.hp, // snap HP
      };
    });

    return {
      ...this.currState,
      players,
      // Bullets move fast, just use current position
      bullets: this.currState.bullets,
    };
  }

  lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }
}
