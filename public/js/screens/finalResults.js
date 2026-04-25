export function showFinalResults(data) {
  const screen = document.getElementById('screen-gameOver');
  screen.classList.add('active');

  // Podium for top 3
  const podiumEl = document.getElementById('podium');
  podiumEl.innerHTML = '';

  const top3 = data.results.slice(0, 3);
  // Render order: 2nd, 1st, 3rd (so 1st sits in the middle / tallest)
  const podiumOrder = [];
  if (top3[1]) podiumOrder.push({ player: top3[1], place: 2 });
  if (top3[0]) podiumOrder.push({ player: top3[0], place: 1 });
  if (top3[2]) podiumOrder.push({ player: top3[2], place: 3 });

  podiumOrder.forEach(({ player, place }) => {
    const slot = document.createElement('div');
    slot.className = `podium-slot podium-${place}`;

    const avatarHtml = player.avatar
      ? `<img src="${player.avatar}" alt="${player.name}">`
      : `<span>${(player.name[0] || '?').toUpperCase()}</span>`;

    const medal = place === 1 ? '🥇' : place === 2 ? '🥈' : '🥉';
    const label = place === 1 ? '1ST' : place === 2 ? '2ND' : '3RD';

    slot.innerHTML = `
      <div class="podium-medal">${medal}</div>
      <div class="podium-avatar">${avatarHtml}</div>
      <div class="podium-name">${escapeHtml(player.name)}</div>
      <div class="podium-score">${player.totalScore} pts</div>
      <div class="podium-block">
        <div class="podium-place">${label}</div>
      </div>
    `;
    podiumEl.appendChild(slot);
  });

  // Results table (full standings)
  const tbody = document.getElementById('finalResultsTable').querySelector('tbody');
  tbody.innerHTML = '';

  data.results.forEach((player, index) => {
    const row = document.createElement('tr');
    const avatarHtml = player.avatar
      ? `<img src="${player.avatar}" alt="${player.name}">`
      : '';

    row.innerHTML = `
      <td>#${index + 1}</td>
      <td>
        <div class="player-cell">
          <div class="mini-avatar">${avatarHtml}</div>
          ${escapeHtml(player.name)}
        </div>
      </td>
      <td>${player.totalKills}</td>
      <td>${player.totalScore}</td>
    `;
    tbody.appendChild(row);
  });

  // Timer
  let timer = 15;
  const timerEl = document.getElementById('gameOverTimer');
  timerEl.textContent = timer;

  const interval = setInterval(() => {
    timer--;
    timerEl.textContent = timer;
    if (timer <= 0) clearInterval(interval);
  }, 1000);
}

export function hideFinalResults() {
  document.getElementById('screen-gameOver').classList.remove('active');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
