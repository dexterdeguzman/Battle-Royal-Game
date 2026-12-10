import { network } from './network.js';
import { initLanding } from './screens/landing.js';
import { initLobby, showLobby } from './screens/lobby.js';
import { startGameScreen, stopGameScreen, setRound } from './screens/game.js';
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

  // Christmas background only on the menu screens
  document.body.classList.toggle('xmas-on', name === 'landing' || name === 'lobby');

  // Show requested screen
  const el = document.getElementById(`screen-${name}`);
  if (el) {
    el.classList.add('active');
  }

  // Screen-specific init
  if (name === 'lobby' && data) {
    showLobby(data);
    // Update URL to include room code (so link is shareable)
    if (data.code) {
      const url = new URL(window.location);
      url.searchParams.set('room', data.code);
      window.history.replaceState({}, '', url);
    }
  }

  if (name === 'landing') {
    // Clear room code from URL when back on landing
    const url = new URL(window.location);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url);
  }
}

// Check if URL has a room code to auto-join
export function getRoomCodeFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('room')?.toUpperCase() || null;
}

// Initialize
function init() {
  network.connect();
  initLanding();
  initLobby();

  // Check for room code in URL — show join-only view
  const roomFromURL = getRoomCodeFromURL();
  if (roomFromURL) {
    showScreen('landing');
    // Pre-fill the join code and show join card
    document.getElementById('joinCode').value = roomFromURL;
    // Auto-focus the join name field
    setTimeout(() => document.getElementById('joinName').focus(), 300);
  }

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
    for (const p of data.players) {
      playersWithAvatars.push({
        id: p.id,
        name: p.name,
        avatar: p.avatar || null,
      });
    }

    // Always start a fresh game engine (engine is destroyed when returning to lobby between rounds)
    startGameScreen(data.arena, playersWithAvatars);

    setRound(data.round, data.totalRounds || 3);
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

  // Return to lobby (between rounds or after game over)
  // lobby.js handles showing the lobby with round info
  // main.js just cleans up game/results screens
  network.on('returnToLobby', () => {
    hideRoundResults();
    hideFinalResults();
    stopGameScreen();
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
