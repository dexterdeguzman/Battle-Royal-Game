const C = require('./constants');
const Player = require('./Player');
const GameState = require('./GameState');
const arena = require('./Arena');

class Room {
  constructor(code, io) {
    this.code = code;
    this.io = io;
    this.players = new Map(); // socketId -> Player
    this.creatorId = null;
    this.state = 'LOBBY'; // LOBBY | COUNTDOWN | PLAYING | ROUND_END | GAME_OVER
    this.currentRound = 0;
    this.gameState = null;
    this.tickInterval = null;
    this.roundScores = []; // array of {playerId: score} per round
    this.totalScores = {}; // playerId -> total
    this.killEvents = []; // kill feed for current round
  }

  addPlayer(socket, name, avatar) {
    if (this.players.size >= C.MAX_PLAYERS) return false;
    if (this.state !== 'LOBBY') return false;

    const player = new Player(socket.id, name, avatar);
    this.players.set(socket.id, player);
    socket.join(this.code);

    if (!this.creatorId) {
      this.creatorId = socket.id;
    }

    // Notify all players
    this.io.to(this.code).emit('playerJoined', {
      player: player.toLobbyInfo(),
      players: this.getPlayerList(),
      creatorId: this.creatorId,
    });

    return true;
  }

  removePlayer(socketId) {
    const player = this.players.get(socketId);
    if (!player) return;

    if (this.state === 'PLAYING' && player.alive) {
      player.alive = false;
      player.hp = 0;
      if (this.gameState) {
        this.gameState.deathOrder.push(socketId);
      }
    }

    this.players.delete(socketId);

    // Transfer creator
    if (socketId === this.creatorId && this.players.size > 0) {
      this.creatorId = this.players.keys().next().value;
    }

    this.io.to(this.code).emit('playerLeft', {
      playerId: socketId,
      players: this.getPlayerList(),
      creatorId: this.creatorId,
    });

    // Check if round should end
    if (this.state === 'PLAYING') {
      this.checkRoundEnd();
    }
  }

  updateProfile(socketId, name, avatar) {
    const player = this.players.get(socketId);
    if (!player) return;
    player.name = name;
    player.avatar = avatar;
    this.io.to(this.code).emit('profileUpdated', {
      player: player.toLobbyInfo(),
      players: this.getPlayerList(),
    });
  }

  startGame(socketId) {
    if (socketId !== this.creatorId) return;
    if (this.state !== 'LOBBY') return;
    if (this.players.size < 1) return; // allow 1 for testing

    // Only reset scores on the very first round
    if (this.currentRound === 0) {
      this.roundScores = [];
      this.totalScores = {};
      for (const p of this.players.values()) {
        p.roundScores = [];
        p.totalScore = 0;
        p.totalKills = 0;
      }
    } else {
      // New players who joined between rounds start with 0
      for (const p of this.players.values()) {
        if (this.totalScores[p.id] === undefined) {
          p.roundScores = [];
          p.totalScore = 0;
          p.totalKills = 0;
          this.totalScores[p.id] = 0;
        }
      }
    }

    this.startNextRound();
  }

  startNextRound() {
    this.currentRound++;
    this.killEvents = [];

    if (this.currentRound > C.ROUNDS_PER_GAME) {
      this.endGame();
      return;
    }

    // Countdown
    this.state = 'COUNTDOWN';
    let countdown = C.COUNTDOWN_SECONDS;

    this.io.to(this.code).emit('countdown', { seconds: countdown, round: this.currentRound });

    const countdownInterval = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        this.io.to(this.code).emit('countdown', { seconds: countdown, round: this.currentRound });
      } else {
        clearInterval(countdownInterval);
        this.startPlaying();
      }
    }, 1000);
  }

  startPlaying() {
    this.state = 'PLAYING';

    // Assign spawn points
    const shuffledSpawns = [...arena.spawns].sort(() => Math.random() - 0.5);
    let i = 0;
    for (const player of this.players.values()) {
      const spawn = shuffledSpawns[i % shuffledSpawns.length];
      player.reset(spawn.x, spawn.y, C.PLAYER_MAX_HP);
      i++;
    }

    // Create game state
    this.gameState = new GameState(this.players);

    // Send round start (include avatar data so clients can cache)
    this.io.to(this.code).emit('roundStart', {
      round: this.currentRound,
      totalRounds: C.ROUNDS_PER_GAME,
      players: [...this.players.values()].map(p => ({
        ...p.toSnapshot(),
        avatar: p.avatar,
      })),
      arena: { width: arena.width, height: arena.height, walls: arena.walls },
      zone: this.gameState.zone.toSnapshot(),
    });

    // Start tick loop
    let lastTick = Date.now();
    this.tickInterval = setInterval(() => {
      const now = Date.now();
      const dt = (now - lastTick) / 1000;
      lastTick = now;

      // Track kills this tick
      const prevAlive = new Set();
      for (const p of this.players.values()) {
        if (p.alive) prevAlive.add(p.id);
      }

      const roundOver = this.gameState.tick(dt);

      // Detect new kills
      for (const p of this.players.values()) {
        if (prevAlive.has(p.id) && !p.alive) {
          // Find killer from death order and bullet owner
          const killEvent = {
            victimId: p.id,
            victimName: p.name,
            killerId: null,
            killerName: 'Zone',
          };
          // Check if killed by another player's bullet
          for (const other of this.players.values()) {
            if (other.id !== p.id && other.kills > (this._prevKills?.[other.id] || 0)) {
              killEvent.killerId = other.id;
              killEvent.killerName = other.name;
              break;
            }
          }
          this.killEvents.push(killEvent);
          this.io.to(this.code).emit('playerKilled', killEvent);
        }
      }

      // Store kill counts for next tick comparison
      this._prevKills = {};
      for (const p of this.players.values()) {
        this._prevKills[p.id] = p.kills;
      }

      // Broadcast state
      this.io.to(this.code).emit('gameState', this.gameState.getSnapshot());

      if (roundOver) {
        this.endRound();
      }
    }, C.TICK_INTERVAL);

    // Initialize prev kills
    this._prevKills = {};
    for (const p of this.players.values()) {
      this._prevKills[p.id] = 0;
    }
  }

  endRound() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    this.state = 'ROUND_END';

    // Calculate scores
    const scores = this.calculateRoundScores();
    this.roundScores.push(scores);

    // Build results
    const results = [];
    for (const [playerId, player] of this.players) {
      const roundScore = scores[playerId] || 0;
      player.totalScore += roundScore;
      player.totalKills += player.kills;
      this.totalScores[playerId] = player.totalScore;

      results.push({
        id: playerId,
        name: player.name,
        avatar: player.avatar,
        kills: player.kills,
        roundScore,
        totalScore: player.totalScore,
      });
    }

    results.sort((a, b) => b.roundScore - a.roundScore);

    const isLastRound = this.currentRound >= C.ROUNDS_PER_GAME;

    this.io.to(this.code).emit('roundEnd', {
      round: this.currentRound,
      results,
      isLastRound,
    });

    // Return to lobby after showing results (so new players can join)
    // or end game if last round
    setTimeout(() => {
      if (isLastRound) {
        this.endGame();
      } else {
        // Return to lobby between rounds
        this.state = 'LOBBY';
        this.io.to(this.code).emit('returnToLobby', {
          code: this.code,
          players: this.getPlayerList(),
          creatorId: this.creatorId,
          currentRound: this.currentRound,
          totalRounds: C.ROUNDS_PER_GAME,
        });
      }
    }, C.ROUND_END_DISPLAY * 1000);
  }

  calculateRoundScores() {
    const scores = {};
    const alivePlayers = [];
    const deadPlayers = [];

    for (const p of this.players.values()) {
      if (p.alive) {
        alivePlayers.push(p);
      } else {
        deadPlayers.push(p);
      }
    }

    // Build placement: alive first (rank 1), then dead in reverse death order
    const placements = [
      ...alivePlayers.map(p => p.id),
      ...(this.gameState ? [...this.gameState.deathOrder].reverse() : deadPlayers.map(p => p.id)),
    ];

    // Remove duplicates (keep first occurrence = higher rank)
    const seen = new Set();
    const uniquePlacements = [];
    for (const id of placements) {
      if (!seen.has(id)) {
        seen.add(id);
        uniquePlacements.push(id);
      }
    }

    uniquePlacements.forEach((playerId, index) => {
      const placementPoints = C.PLACEMENT_POINTS[index] || 1;
      const player = this.players.get(playerId);
      const killBonus = player ? player.kills * C.KILL_BONUS : 0;
      scores[playerId] = placementPoints + killBonus;
    });

    return scores;
  }

  endGame() {
    this.state = 'GAME_OVER';

    const results = [];
    for (const [playerId, player] of this.players) {
      results.push({
        id: playerId,
        name: player.name,
        avatar: player.avatar,
        totalScore: player.totalScore,
        totalKills: player.totalKills,
        roundScores: player.roundScores,
      });
    }
    results.sort((a, b) => b.totalScore - a.totalScore);

    const winner = results[0] || null;

    this.io.to(this.code).emit('gameOver', { results, winner });

    // Return to lobby after delay (reset round counter for fresh game)
    setTimeout(() => {
      this.state = 'LOBBY';
      this.currentRound = 0;
      this.io.to(this.code).emit('returnToLobby', {
        code: this.code,
        players: this.getPlayerList(),
        creatorId: this.creatorId,
        currentRound: 0,
        totalRounds: C.ROUNDS_PER_GAME,
      });
    }, C.GAME_OVER_DISPLAY * 1000);
  }

  handleInput(socketId, inputData) {
    const player = this.players.get(socketId);
    if (!player || !player.alive || this.state !== 'PLAYING') return;
    player.input = inputData;
  }

  checkRoundEnd() {
    if (this.state !== 'PLAYING') return;
    const alivePlayers = [...this.players.values()].filter(p => p.alive);
    if (alivePlayers.length <= 1) {
      this.endRound();
    }
  }

  getPlayerList() {
    return [...this.players.values()].map(p => p.toLobbyInfo());
  }

  isEmpty() {
    return this.players.size === 0;
  }
}

module.exports = Room;
