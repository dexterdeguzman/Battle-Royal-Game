import { GameEngine } from '../game/GameEngine.js';
import { network } from '../network.js';

let engine = null;

export function startGameScreen(arenaData, playersData) {
  const canvas = document.getElementById('gameCanvas');

  // Stop previous engine if any
  if (engine) {
    engine.stop();
  }

  engine = new GameEngine(canvas, arenaData, playersData);
  engine.start();
}

export function stopGameScreen() {
  if (engine) {
    engine.stop();
    engine = null;
  }
}

export function setRound(round, totalRounds) {
  if (engine && engine.hud) {
    engine.hud.setRound(round, totalRounds);
  }
}

export function resetForNewRound(playersData) {
  if (engine) {
    engine.localAlive = true;
    engine.spectating = false;
    engine.spectateTarget = null;
    engine.particles.clear();
    engine.hud.killFeed = [];
    document.getElementById('spectatorPanel').style.display = 'none';
    document.getElementById('spectatorPlayerList').innerHTML = '';

    if (playersData) {
      engine.renderer.cacheAvatars(playersData);
    }
  }
}
