module.exports = {
  TICK_RATE: 20,
  TICK_INTERVAL: 1000 / 20, // 50ms

  // Sized for up to 20 players (was 3000x3000)
  MAP_WIDTH: 5000,
  MAP_HEIGHT: 5000,

  PLAYER_RADIUS: 22,
  PLAYER_SPEED: 200,
  PLAYER_MAX_HP: 100,

  BULLET_SPEED: 600,
  BULLET_DAMAGE: 15,
  BULLET_RADIUS: 3,
  BULLET_LIFETIME: 0.5, // matches AUTO_SHOOT_RADIUS / BULLET_SPEED (300/600)
  FIRE_RATE: 0.35, // seconds between shots
  MAX_BULLETS_PER_PLAYER: 3,
  AUTO_SHOOT_RADIUS: 300, // auto-shoot when enemy within this distance

  MAX_PLAYERS: 20,
  ROUNDS_PER_GAME: 3,

  ZONE_INITIAL_RADIUS: 3600, // just over half the map diagonal, so the whole map starts safe
  ZONE_WARNING_TIME: 20,    // seconds into round when warning appears
  ZONE_SHRINK_START: 30,    // seconds into round when shrinking begins (10s after warning)
  ZONE_SHRINK_DURATION: 120, // seconds to fully collapse (was 90; a bit slower for the bigger map)
  ZONE_DAMAGE_PER_SEC: 5,
  ZONE_DAMAGE_FAST: 10,
  ZONE_FAST_THRESHOLD: 400,

  COUNTDOWN_SECONDS: 3,
  ROUND_END_DISPLAY: 8,     // seconds to show round results
  GAME_OVER_DISPLAY: 15,

  // Points by placement (index 0 = 1st place)
  PLACEMENT_POINTS: [20, 18, 16, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1, 1, 1, 1],
  KILL_BONUS: 2,
};
