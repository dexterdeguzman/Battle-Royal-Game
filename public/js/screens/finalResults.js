export function showFinalResults(data) {
  const screen = document.getElementById('screen-gameOver');
  screen.classList.add('active');

  // Winner display
  const winnerDiv = document.getElementById('winnerDisplay');
  if (data.winner) {
    const avatarHtml = data.winner.avatar
      ? `<img src="${data.winner.avatar}" alt="${data.winner.name}">`
      : '';
    winnerDiv.innerHTML = `
      <div class="winner-label">Champion</div>
      <div class="winner-avatar">${avatarHtml}</div>
      <div class="winner-name">${escapeHtml(data.winner.name)}</div>
    `;
  }

  // Results table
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
