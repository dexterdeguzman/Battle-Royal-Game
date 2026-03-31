import { InputManager } from './InputManager.js';
import { Camera } from './Camera.js';
import { Interpolation } from './Interpolation.js';
import { Renderer } from './Renderer.js';
import { ParticleSystem } from './ParticleSystem.js';
import { HUD } from '../ui/HUD.js';
import { network } from '../network.js';

export class GameEngine {
  constructor(canvas, arenaData, playersData) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.arena = arenaData;
    this.running = false;
    this.localPlayerId = network.id;
    this.localAlive = true;

    // Resize canvas
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Modules
    this.input = new InputManager(canvas);
    this.camera = new Camera(canvas.width, canvas.height, arenaData.width, arenaData.height);
    this.interpolation = new Interpolation();
    this.renderer = new Renderer(canvas, this.ctx);
    this.particles = new ParticleSystem();
    this.hud = new HUD();

    // Cache player avatars
    if (playersData) {
      this.renderer.cacheAvatars(playersData);
    }

    // Spectator
    this.spectating = false;
    this.spectateTarget = null;
    this.spectateIndex = 0;
    this._lastSpecSwitch = 0;

    // Store current state with arena info
    this.currentState = null;

    // Listen for game state updates
    this._onGameState = (data) => {
      data.arena = this.arena;
      this.interpolation.pushState(data);
    };
    network.on('gameState', this._onGameState);

    // Kill events
    this._onPlayerKilled = (data) => {
      this.hud.addKillFeed(data.killerName, data.victimName);

      // Find victim position for death effect
      const state = this.interpolation.currState;
      if (state) {
        const victim = state.players.find(p => p.id === data.victimId);
        if (victim) {
          this.particles.deathEffect(victim.x, victim.y);
        }
      }

      // Check if local player died
      if (data.victimId === this.localPlayerId) {
        this.localAlive = false;
        this.spectating = true;
        this.findNextSpectateTarget();
      }
    };
    network.on('playerKilled', this._onPlayerKilled);
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.camera) {
      this.camera.resize(this.canvas.width, this.canvas.height);
    }
  }

  start() {
    this.running = true;
    this.canvas.style.display = 'block';
    this.lastTime = performance.now();
    this.loop();
  }

  stop() {
    this.running = false;
    this.canvas.style.display = 'none';
    this.input.destroy();
    this.particles.clear();
    network.off('gameState', this._onGameState);
    network.off('playerKilled', this._onPlayerKilled);

    // Hide spectator panel
    document.getElementById('spectatorPanel').style.display = 'none';
    document.getElementById('spectatorPlayerList').innerHTML = '';
  }

  loop() {
    if (!this.running) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1); // cap at 100ms
    this.lastTime = now;

    this.update(dt);
    this.draw();

    requestAnimationFrame(() => this.loop());
  }

  update(dt) {
    // Send movement input to server (only if alive)
    // Shooting is handled server-side automatically
    if (this.localAlive) {
      const input = this.input.getInput();
      network.sendInput(input);
    }

    // Get interpolated state
    const state = this.interpolation.getInterpolatedState();
    if (state) {
      state.arena = this.arena;
      this.currentState = state;

      // Detect shooting for muzzle flash particles
      this.detectMuzzleFlash(state);

      // Camera follow
      if (this.spectating && this.spectateTarget) {
        const target = state.players.find(p => p.id === this.spectateTarget && p.alive);
        if (target) {
          this.camera.follow(target.x, target.y);
        } else {
          this.findNextSpectateTarget();
        }
      } else {
        const local = state.players.find(p => p.id === this.localPlayerId);
        if (local) {
          this.camera.follow(local.x, local.y);
        }
      }
    }

    // Spectator UI
    if (this.spectating && this.currentState) {
      const panel = document.getElementById('spectatorPanel');
      panel.style.display = 'block';

      // Update spectating name
      const target = this.currentState.players.find(p => p.id === this.spectateTarget);
      document.getElementById('spectatingName').textContent = target?.name || '...';

      // Update player buttons list
      this.updateSpectatorPlayerList();
    }

    // Update particles
    this.particles.update(dt);

    // Update HUD
    this.hud.update(dt);
  }

  detectMuzzleFlash(state) {
    // Simple approach: check for new bullets in current vs previous snapshot
    const prev = this.interpolation.prevState;
    if (!prev) return;

    const prevBulletIds = new Set(prev.bullets.map(b => b.id));
    for (const bullet of state.bullets) {
      if (!prevBulletIds.has(bullet.id)) {
        // New bullet - find shooter
        const shooter = state.players.find(p => p.id === bullet.ownerId);
        if (shooter) {
          this.particles.muzzleFlash(bullet.x, bullet.y, shooter.angle);
        }
      }
    }
  }

  findNextSpectateTarget() {
    if (!this.currentState) return;
    const alive = this.currentState.players.filter(p => p.alive && p.id !== this.localPlayerId);
    if (alive.length > 0) {
      this.spectateTarget = alive[0].id;
    }
  }

  spectatePlayer(playerId) {
    this.spectateTarget = playerId;
  }

  updateSpectatorPlayerList() {
    if (!this.currentState) return;

    const container = document.getElementById('spectatorPlayerList');
    const alive = this.currentState.players.filter(p => p.alive);

    // Only rebuild if player count changed (avoid flickering)
    const currentBtnCount = container.querySelectorAll('.spectator-player-btn').length;
    if (currentBtnCount === alive.length) {
      // Just update active state
      container.querySelectorAll('.spectator-player-btn').forEach(btn => {
        const id = btn.dataset.playerId;
        btn.classList.toggle('active', id === this.spectateTarget);
      });
      return;
    }

    container.innerHTML = '';
    for (const player of alive) {
      const btn = document.createElement('button');
      btn.className = 'spectator-player-btn' + (player.id === this.spectateTarget ? ' active' : '');
      btn.dataset.playerId = player.id;

      const avatarImg = this.renderer.avatarCache[player.id];
      const avatarHtml = avatarImg?.src
        ? `<div class="spec-avatar"><img src="${avatarImg.src}" alt=""></div>`
        : `<div class="spec-avatar"></div>`;

      btn.innerHTML = `${avatarHtml} ${this.escapeHtml(player.name)}`;
      btn.addEventListener('click', () => {
        this.spectatePlayer(player.id);
      });
      container.appendChild(btn);
    }
  }

  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  draw() {
    this.renderer.render(
      this.currentState,
      this.camera,
      this.localPlayerId,
      this.particles,
      this.hud
    );

    // Draw scoreboard overlay if Tab pressed
    if (this.input.isTabPressed() && this.currentState) {
      this.drawScoreboard();
    }
  }

  drawScoreboard() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const state = this.currentState;

    // Overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(w * 0.2, h * 0.1, w * 0.6, h * 0.8);

    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCOREBOARD', w / 2, h * 0.1 + 35);

    // Headers
    const startY = h * 0.1 + 60;
    ctx.fillStyle = '#888';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Player', w * 0.25, startY);
    ctx.textAlign = 'center';
    ctx.fillText('HP', w * 0.55, startY);
    ctx.fillText('Kills', w * 0.65, startY);
    ctx.fillText('Status', w * 0.75, startY);

    // Players sorted by alive then HP
    const sorted = [...state.players].sort((a, b) => {
      if (a.alive !== b.alive) return b.alive - a.alive;
      return b.hp - a.hp;
    });

    sorted.forEach((player, i) => {
      const y = startY + 25 + i * 22;
      const isLocal = player.id === this.localPlayerId;

      ctx.fillStyle = isLocal ? '#ffcc00' : player.alive ? '#ccc' : '#666';
      ctx.font = isLocal ? 'bold 13px sans-serif' : '13px sans-serif';

      ctx.textAlign = 'left';
      ctx.fillText(player.name, w * 0.25, y);

      ctx.textAlign = 'center';
      ctx.fillText(player.alive ? player.hp : '0', w * 0.55, y);
      ctx.fillText(player.kills || '0', w * 0.65, y);
      ctx.fillStyle = player.alive ? '#44cc44' : '#cc4444';
      ctx.fillText(player.alive ? 'Alive' : 'Dead', w * 0.75, y);
    });
  }
}
