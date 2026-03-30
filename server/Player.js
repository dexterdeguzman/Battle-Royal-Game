class Player {
  constructor(id, name, avatar) {
    this.id = id;
    this.name = name;
    this.avatar = avatar; // base64 dataURL

    // Game state (reset each round)
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.hp = 100;
    this.alive = true;
    this.kills = 0;
    this.lastShotTime = 0;

    // Scoring
    this.roundScores = [];
    this.totalScore = 0;
    this.totalKills = 0;

    // Input (no shooting - it's automatic)
    this.input = { dx: 0, dy: 0 };
    this.autoTarget = null;
  }

  reset(x, y, maxHp) {
    this.x = x;
    this.y = y;
    this.angle = 0;
    this.hp = maxHp;
    this.alive = true;
    this.kills = 0;
    this.lastShotTime = 0;
    this.autoTarget = null;
    this.input = { dx: 0, dy: 0 };
  }

  toSnapshot() {
    return {
      id: this.id,
      name: this.name,
      x: Math.round(this.x),
      y: Math.round(this.y),
      angle: +this.angle.toFixed(3),
      hp: Math.round(this.hp),
      alive: this.alive,
      autoTarget: this.autoTarget,
    };
  }

  toLobbyInfo() {
    return {
      id: this.id,
      name: this.name,
      avatar: this.avatar,
    };
  }
}

module.exports = Player;
