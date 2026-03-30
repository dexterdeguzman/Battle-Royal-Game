import { network } from './network.js';
import { initLanding } from './screens/landing.js';
import { initLobby, showLobby } from './screens/lobby.js';
import { startGameScreen, stopGameScreen, setRound, resetForNewRound } from './screens/game.js';
import { showRoundResults, hideRoundResults } from './screens/roundResults.js';
import { showFinalResults, hideFinalResults } from './screens/finalResults.js';

// Track game state
let currentArena = null;
let lobbyPlayers = [];

// Screen management
const screens = ['landing', 'lobby', 'countdown', 'roundResults', 'gameOver'];

export function showScreen(name, data) {
  // Hide all screens
  screens.forEach(s => {
    document.getElementById(`screen-${s}`)?.classList.remove('active');
  });

  // Show requested screen
  const el = document.getElementById(`screen-${name}`);
  if (el) {
    el.classList.add('active');
  }

  // Screen-specific init
  if (name === 'lobby' && data) {
    showLobby(data);
  }
}

// Initialize
function init() {
  network.connect();
  initLanding();
  initLobby();

  // Countdown event
  network.on('countdown', (data) => {
    showScreen('countdown');
    document.getElementById('countdownRound').textContent = data.round;
    document.getElementById('countdownNumber').textContent = data.seconds;

    // Re-trigger animation
    const numEl = document.getElementById('countdownNumber');
    numEl.style.animation = 'none';
    numEl.offsetHeight; // force reflow
    numEl.style.animation = 'pulse 0.5s ease-in-out';
  });

  // Round start
  network.on('roundStart', (data) => {
    // Hide all overlays
    showScreen('none'); // hides everything
    hideRoundResults();
    hideFinalResults();

    currentArena = data.arena;
    lobbyPlayers = data.players;

    // Cache avatar data from lobby players for the renderer
    const playersWithAvatars = [];
    const lobbyList = document.getElementById('playerList');
    // Get avatars from lobby data stored in players
    for (const p of data.players) {
      playersWithAvatars.push({
        id: p.id,
        name: p.name,
        avatar: p.avatar || null,
      });
    }

    if (data.round === 1) {
      // First round: start fresh game engine
      startGameScreen(data.arena, playersWithAvatars);
    } else {
      // Subsequent rounds: reset engine state
      resetForNewRound(playersWithAvatars);
    }

    setRound(data.round, 2);
  });

  // Round end
  network.on('roundEnd', (data) => {
    showRoundResults(data);
  });

  // Game over
  network.on('gameOver', (data) => {
    hideRoundResults();
    showFinalResults(data);
  });

  // Return to lobby
  network.on('returnToLobby', (data) => {
    hideFinalResults();
    stopGameScreen();
    // Show landing screen - players need to rejoin or the lobby resets
    showScreen('lobby', {
      code: data.code || document.getElementById('lobbyCode')?.textContent,
      players: data.players,
      creatorId: data.creatorId,
      isCreator: network.id === data.creatorId,
    });
  });

  // Handle disconnect
  network.on('disconnected', () => {
    stopGameScreen();
    showScreen('landing');
    document.getElementById('landingError').textContent = 'Disconnected from server. Please try again.';
  });
}

// Start when DOM is ready
init();
