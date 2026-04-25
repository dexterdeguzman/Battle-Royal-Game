import { network } from '../network.js';
import { showScreen } from '../main.js';

let currentPlayers = [];
let creatorId = null;
let roomCode = null;
let nextRound = 1;
let totalRounds = 3;

export function initLobby() {
  const btnStart = document.getElementById('btnStartGame');
  const btnCopy = document.getElementById('btnCopyLink');

  btnStart.addEventListener('click', () => {
    network.startGame();
    btnStart.disabled = true;
  });

  // Copy invite link
  btnCopy.addEventListener('click', () => {
    const url = new URL(window.location);
    url.searchParams.set('room', roomCode);
    navigator.clipboard.writeText(url.toString()).then(() => {
      btnCopy.textContent = 'Copied!';
      btnCopy.classList.add('copied');
      setTimeout(() => {
        btnCopy.textContent = 'Copy Invite Link';
        btnCopy.classList.remove('copied');
      }, 2000);
    }).catch(() => {
      // Fallback: select text
      prompt('Copy this invite link:', url.toString());
    });
  });

  // Player events
  network.on('playerJoined', (data) => {
    currentPlayers = data.players;
    creatorId = data.creatorId;
    renderPlayerList();
  });

  network.on('playerLeft', (data) => {
    currentPlayers = data.players;
    creatorId = data.creatorId;
    renderPlayerList();
  });

  network.on('profileUpdated', (data) => {
    currentPlayers = data.players;
    renderPlayerList();
  });

  network.on('returnToLobby', (data) => {
    currentPlayers = data.players;
    creatorId = data.creatorId;

    // Track which round is next
    const currentRound = data.currentRound || 0;
    totalRounds = data.totalRounds || 3;
    nextRound = currentRound + 1;

    showScreen('lobby', {
      code: data.code || roomCode,
      players: currentPlayers,
      creatorId: creatorId,
      isCreator: network.id === creatorId,
      nextRound,
      totalRounds,
    });
  });
}

export function showLobby(data) {
  roomCode = data.code;
  currentPlayers = data.players;
  creatorId = data.creatorId;

  if (data.nextRound !== undefined) nextRound = data.nextRound;
  if (data.totalRounds !== undefined) totalRounds = data.totalRounds;

  document.getElementById('lobbyCode').textContent = roomCode;

  const btnStart = document.getElementById('btnStartGame');
  const waitingMsg = document.getElementById('waitingMsg');

  // Update button text based on round
  if (nextRound > 1 && nextRound <= totalRounds) {
    btnStart.textContent = `Start Round ${nextRound}`;
    waitingMsg.textContent = `Waiting for host to start Round ${nextRound}...`;
  } else if (nextRound > totalRounds) {
    // After game over, reset
    nextRound = 1;
    btnStart.textContent = 'Start Game';
    waitingMsg.textContent = 'Waiting for host to start...';
  } else {
    btnStart.textContent = 'Start Game';
    waitingMsg.textContent = 'Waiting for host to start...';
  }

  if (data.isCreator || network.id === creatorId) {
    btnStart.style.display = 'block';
    btnStart.disabled = false;
    waitingMsg.style.display = 'none';
  } else {
    btnStart.style.display = 'none';
    waitingMsg.style.display = 'block';
  }

  renderPlayerList();
}

function renderPlayerList() {
  const container = document.getElementById('playerList');
  const countEl = document.getElementById('playerCount');
  countEl.textContent = currentPlayers.length;

  container.innerHTML = '';
  currentPlayers.forEach(player => {
    const card = document.createElement('div');
    card.className = 'player-card' + (player.id === creatorId ? ' is-creator' : '');

    const avatarHtml = player.avatar
      ? `<img src="${player.avatar}" alt="${player.name}">`
      : `<span style="color:#666;font-size:1.2rem">${player.name[0]?.toUpperCase() || '?'}</span>`;

    card.innerHTML = `
      <div class="player-avatar">${avatarHtml}</div>
      <span class="player-name">${escapeHtml(player.name)}</span>
      ${player.id === creatorId ? '<span class="creator-badge">HOST</span>' : ''}
    `;
    container.appendChild(card);
  });

  // Update start button state
  const btnStart = document.getElementById('btnStartGame');
  if (network.id === creatorId) {
    btnStart.style.display = 'block';
    btnStart.disabled = false;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
