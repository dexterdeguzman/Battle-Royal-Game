import { network } from '../network.js';
import { showScreen } from '../main.js';

let currentPlayers = [];
let creatorId = null;
let roomCode = null;

export function initLobby() {
  const btnStart = document.getElementById('btnStartGame');

  btnStart.addEventListener('click', () => {
    network.startGame();
    btnStart.disabled = true;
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
    showScreen('lobby', {
      code: roomCode,
      players: currentPlayers,
      creatorId: creatorId,
      isCreator: network.id === creatorId,
    });
  });
}

export function showLobby(data) {
  roomCode = data.code;
  currentPlayers = data.players;
  creatorId = data.creatorId;

  document.getElementById('lobbyCode').textContent = roomCode;

  const btnStart = document.getElementById('btnStartGame');
  const waitingMsg = document.getElementById('waitingMsg');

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
