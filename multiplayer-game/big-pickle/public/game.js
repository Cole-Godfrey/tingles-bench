let ws = null;
let playerId = null;
let currentMatchId = null;
let isPlaying = false;
let currentQuote = '';

function $(id) { return document.getElementById(id); }

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

function showState(id) {
  document.querySelectorAll('.state-section').forEach(s => s.classList.add('hidden'));
  $(id).classList.remove('hidden');
}

function connect() {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${location.host}`);

  ws.onopen = () => {
    const username = $('username-input').value.trim() || 'Player';
    ws.send(JSON.stringify({ type: 'join', username }));
  };

  ws.onclose = () => {
    setTimeout(connect, 2000);
  };

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    handleMessage(msg);
  };
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'joined':
      playerId = msg.playerId;
      $('player-username').textContent = msg.username;
      updateElo(msg);
      updateRecord(msg);
      showScreen('screen-lobby');
      showState('state-idle');
      break;

    case 'queued':
      showState('state-queued');
      break;

    case 'left_queue':
      showState('state-idle');
      break;

    case 'countdown':
      showState('state-countdown');
      $('countdown-number').textContent = msg.count;
      $('opponent-name-countdown').textContent = msg.opponentUsername;
      $('opponent-elo-countdown').textContent = `(${msg.opponentElo} ELO)`;
      break;

    case 'game_start':
      currentMatchId = msg.matchId;
      currentQuote = msg.quote;
      isPlaying = true;
      showState('state-playing');
      $('opponent-label').textContent = msg.opponentUsername;
      setupQuoteDisplay(msg.quote);
      $('typing-input').disabled = false;
      $('typing-input').value = '';
      $('typing-input').focus();
      $('timer-display').textContent = '60s';
      $('your-wpm').textContent = '0 WPM';
      $('opponent-wpm').textContent = '0 WPM';
      $('your-progress').textContent = '0%';
      $('opponent-progress').textContent = '0%';
      $('your-progress-bar').style.width = '0%';
      $('opponent-progress-bar').style.width = '0%';
      break;

    case 'your_progress':
      updateQuoteDisplay(msg.currentInput);
      $('your-wpm').textContent = `${msg.wpm} WPM`;
      $('your-progress').textContent = `${msg.progressPct}%`;
      $('your-progress-bar').style.width = `${msg.progressPct}%`;
      if (msg.totalChars) {
        const remaining = 60 - Math.floor(msg.progress / msg.totalChars * 60);
        $('timer-display').textContent = `${Math.max(0, remaining)}s`;
      }
      break;

    case 'opponent_progress':
      $('opponent-wpm').textContent = `${msg.wpm} WPM`;
      $('opponent-progress').textContent = `${msg.progressPct}%`;
      $('opponent-progress-bar').style.width = `${msg.progressPct}%`;
      break;

    case 'game_end':
      isPlaying = false;
      $('typing-input').disabled = true;
      showState('state-result');

      const card = $('result-card');
      const icon = $('result-icon');
      const text = $('result-text');
      const yourWpm = $('result-your-wpm');
      const oppWpm = $('result-opponent-wpm');
      const eloChange = $('result-elo-change');

      if (msg.result === 'win') {
        icon.textContent = '🏆';
        text.textContent = 'Victory!';
        text.style.color = 'var(--win)';
        eloChange.textContent = `+${msg.newElo - (msg.newElo - 16)}`;
        eloChange.style.color = 'var(--win)';
      } else if (msg.result === 'loss') {
        icon.textContent = '💀';
        text.textContent = 'Defeated';
        text.style.color = 'var(--loss)';
        eloChange.textContent = `${msg.newElo - (msg.newElo + 16)}`;
        eloChange.style.color = 'var(--loss)';
      } else {
        icon.textContent = '🤝';
        text.textContent = 'Draw!';
        text.style.color = 'var(--draw)';
        eloChange.textContent = '0';
        eloChange.style.color = 'var(--draw)';
      }

      yourWpm.textContent = msg.yourWpm;
      oppWpm.textContent = msg.opponentWpm;
      $('player-elo').textContent = `${msg.newElo} ELO`;
      break;

    case 'opponent_disconnected':
      isPlaying = false;
      $('typing-input').disabled = true;
      break;

    case 'waiting_rematch':
      $('rematch-btn').textContent = 'Waiting...';
      break;

    case 'leaderboard':
      renderLeaderboard(msg.leaderboard);
      break;

    case 'error':
      alert(msg.message);
      break;
  }
}

function updateElo(msg) {
  $('player-elo').textContent = `${msg.elo} ELO`;
}

function updateRecord(msg) {
  $('player-record').textContent = `(${msg.wins}W / ${msg.losses}L / ${msg.draws}D)`;
}

function setupQuoteDisplay(quote) {
  const container = $('quote-display');
  container.innerHTML = '';
  for (let i = 0; i < quote.length; i++) {
    const span = document.createElement('span');
    span.className = 'char';
    if (quote[i] === ' ') {
      span.innerHTML = '&nbsp;';
    } else {
      span.textContent = quote[i];
    }
    container.appendChild(span);
  }
  if (container.firstChild) {
    container.firstChild.classList.add('current');
  }
}

function updateQuoteDisplay(currentInput) {
  const chars = $('quote-display').querySelectorAll('.char');
  for (let i = 0; i < chars.length; i++) {
    chars[i].classList.remove('correct', 'incorrect', 'current');
    if (i < currentInput.length) {
      chars[i].classList.add(currentInput[i] === currentQuote[i] ? 'correct' : 'incorrect');
    } else if (i === currentInput.length) {
      chars[i].classList.add('current');
    }
  }
}

function renderLeaderboard(leaderboard) {
  const lb = $('leaderboard');
  if (!leaderboard || leaderboard.length === 0) {
    lb.innerHTML = '<div class="lb-loading">No players yet</div>';
    return;
  }
  lb.innerHTML = leaderboard.map((entry, i) => {
    const rank = i + 1;
    let rankClass = 'lb-rank';
    if (rank <= 3) rankClass += ` lb-rank-${rank}`;
    const isCurrent = entry.id === playerId;
    return `<div class="lb-entry${isCurrent ? ' current-player' : ''}">
      <span class="${rankClass}">#${rank}</span>
      <span class="lb-username">${entry.username}</span>
      <span class="lb-elo">${entry.elo}</span>
      <span class="lb-stats">${entry.wins}W ${entry.losses}L</span>
    </div>`;
  }).join('');
}

$('join-btn').addEventListener('click', () => {
  const username = $('username-input').value.trim();
  if (!username) {
    $('username-input').focus();
    return;
  }
  connect();
});

$('username-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('join-btn').click();
});

$('queue-btn').addEventListener('click', () => {
  ws.send(JSON.stringify({ type: 'queue' }));
});

$('cancel-btn').addEventListener('click', () => {
  ws.send(JSON.stringify({ type: 'leave_queue' }));
});

$('rematch-btn').addEventListener('click', () => {
  $('rematch-btn').textContent = 'Requesting...';
  ws.send(JSON.stringify({ type: 'rematch' }));
});

$('queue-again-btn').addEventListener('click', () => {
  showState('state-idle');
});

$('typing-input').addEventListener('keydown', (e) => {
  if (!isPlaying) return;
  if (e.key === 'Backspace' || e.key.length === 1) {
    e.preventDefault();
    ws.send(JSON.stringify({ type: 'input', key: e.key, char: e.key }));
    $('typing-input').value = '';
  }
});

document.addEventListener('click', () => {
  if (isPlaying) $('typing-input').focus();
});
