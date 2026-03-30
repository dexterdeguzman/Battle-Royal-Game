export function showRoundResults(data) {
  const screen = document.getElementById('screen-roundResults');
  screen.classList.add('active');

  document.getElementById('resultRound').textContent = data.round;

  const tbody = document.getElementById('roundResultsTable').querySelector('tbody');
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
      <td>${player.kills}</td>
      <td>${player.roundScore}</td>
      <td>${player.totalScore}</td>
    `;
    tbody.appendChild(row);
  });

  // Countdown timer
  let timer = 8;
  const timerEl = document.getElementById('roundTimer');
  timerEl.textContent = timer;

  if (data.isLastRound) {
    document.querySelector('#screen-roundResults .results-timer').textContent = 'Final results coming...';
  } else {
    const interval = setInterval(() => {
      timer--;
      timerEl.textContent = timer;
      if (timer <= 0) clearInterval(interval);
    }, 1000);
  }
}

export function hideRoundResults() {
  document.getElementById('screen-roundResults').classList.remove('active');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
