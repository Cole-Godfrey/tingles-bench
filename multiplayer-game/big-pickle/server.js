const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'players.json');
const quotes = JSON.parse(fs.readFileSync(path.join(__dirname, 'quotes.json'), 'utf8'));

let players = {};
try {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  players = JSON.parse(data);
} catch { }

function savePlayers() {
  const toSave = {};
  for (const [id, p] of Object.entries(players)) {
    toSave[id] = { username: p.username, elo: p.elo, wins: p.wins, losses: p.losses, draws: p.draws, gamesPlayed: p.gamesPlayed, bestWpm: p.bestWpm };
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(toSave, null, 2));
}

const wsPlayers = new Map();
const queue = [];
const matches = new Map();
let matchIdCounter = 0;

function getRandomQuote() {
  return quotes[Math.floor(Math.random() * quotes.length)];
}

function calculateElo(ratingA, ratingB, scoreA) {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const K = 32;
  const newA = ratingA + K * (scoreA - expectedA);
  const newB = ratingB + K * ((1 - scoreA) - (1 - expectedA));
  return [Math.round(newA), Math.round(newB)];
}

function toClient(playerId) {
  const p = players[playerId];
  if (!p) return null;
  return { id: playerId, username: p.username, elo: p.elo, wins: p.wins, losses: p.losses, draws: p.draws, gamesPlayed: p.gamesPlayed, bestWpm: p.bestWpm || 0 };
}

function getLeaderboard() {
  return Object.entries(players)
    .map(([id, p]) => ({ id, username: p.username, elo: p.elo, wins: p.wins, losses: p.losses, draws: p.draws, gamesPlayed: p.gamesPlayed, bestWpm: p.bestWpm || 0 }))
    .sort((a, b) => b.elo - a.elo)
    .slice(0, 50);
}

function broadcastLeaderboard() {
  const lb = getLeaderboard();
  for (const [ws, info] of wsPlayers) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({ type: 'leaderboard', leaderboard: lb }));
    }
  }
}

function endGame(matchId, winnerId, loserId, isDraw, player1Wpm, player2Wpm) {
  const match = matches.get(matchId);
  if (!match) return;
  match.status = 'ended';

  const p1 = players[match.player1Id];
  const p2 = players[match.player2Id];
  if (!p1 || !p2) return;

  const ws1 = match.ws1;
  const ws2 = match.ws2;

  if (isDraw) {
    const [new1, new2] = calculateElo(p1.elo, p2.elo, 0.5);
    p1.elo = new1;
    p2.elo = new2;
    p1.draws = (p1.draws || 0) + 1;
    p2.draws = (p2.draws || 0) + 1;
    p1.gamesPlayed = (p1.gamesPlayed || 0) + 1;
    p2.gamesPlayed = (p2.gamesPlayed || 0) + 1;
    if (player1Wpm > (p1.bestWpm || 0)) p1.bestWpm = Math.round(player1Wpm);
    if (player2Wpm > (p2.bestWpm || 0)) p2.bestWpm = Math.round(player2Wpm);
    savePlayers();
    if (ws1.readyState === 1) ws1.send(JSON.stringify({ type: 'game_end', result: 'draw', opponentUsername: p2.username, yourWpm: Math.round(player1Wpm), opponentWpm: Math.round(player2Wpm), newElo: p1.elo, opponentElo: p2.elo }));
    if (ws2.readyState === 1) ws2.send(JSON.stringify({ type: 'game_end', result: 'draw', opponentUsername: p1.username, yourWpm: Math.round(player2Wpm), opponentWpm: Math.round(player1Wpm), newElo: p2.elo, opponentElo: p1.elo }));
  } else {
    const winner = players[winnerId];
    const loser = players[loserId];
    const [newWinnerElo, newLoserElo] = calculateElo(winner.elo, loser.elo, 1);
    winner.elo = newWinnerElo;
    loser.elo = newLoserElo;
    winner.wins = (winner.wins || 0) + 1;
    loser.losses = (loser.losses || 0) + 1;
    winner.gamesPlayed = (winner.gamesPlayed || 0) + 1;
    loser.gamesPlayed = (loser.gamesPlayed || 0) + 1;

    const winnerWpm = winnerId === match.player1Id ? player1Wpm : player2Wpm;
    const loserWpm = loserId === match.player1Id ? player2Wpm : player1Wpm;
    if (winnerWpm > (winner.bestWpm || 0)) winner.bestWpm = Math.round(winnerWpm);
    if (loserWpm > (loser.bestWpm || 0)) loser.bestWpm = Math.round(loserWpm);

    savePlayers();
    if (ws1.readyState === 1) {
      const isW1 = match.player1Id === winnerId;
      ws1.send(JSON.stringify({
        type: 'game_end', result: isW1 ? 'win' : 'loss',
        opponentUsername: isW1 ? p2.username : p1.username,
        yourWpm: Math.round(isW1 ? winnerWpm : loserWpm),
        opponentWpm: Math.round(isW1 ? loserWpm : winnerWpm),
        newElo: isW1 ? newWinnerElo : newLoserElo,
        opponentElo: isW1 ? newLoserElo : newWinnerElo,
      }));
    }
    if (ws2.readyState === 1) {
      const isW2 = match.player2Id === winnerId;
      ws2.send(JSON.stringify({
        type: 'game_end', result: isW2 ? 'win' : 'loss',
        opponentUsername: isW2 ? p1.username : p2.username,
        yourWpm: Math.round(isW2 ? winnerWpm : loserWpm),
        opponentWpm: Math.round(isW2 ? loserWpm : winnerWpm),
        newElo: isW2 ? newWinnerElo : newLoserElo,
        opponentElo: isW2 ? newLoserElo : newWinnerElo,
      }));
    }
  }
  broadcastLeaderboard();
}

function getWpm(quote, progress, elapsedMs) {
  const minutes = elapsedMs / 60000;
  if (minutes <= 0) return 0;
  const chars = progress;
  const words = chars / 5;
  return words / minutes;
}

wss.on('connection', (ws) => {
  let playerId = null;

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (msg.type === 'join') {
      const username = (msg.username || '').trim().substring(0, 20);
      if (!username) {
        ws.send(JSON.stringify({ type: 'error', message: 'Username is required' }));
        return;
      }

      playerId = 'player_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
      if (!players[playerId]) {
        players[playerId] = { username, elo: 1000, wins: 0, losses: 0, draws: 0, gamesPlayed: 0, bestWpm: 0 };
        savePlayers();
      } else {
        players[playerId].username = username;
      }
      wsPlayers.set(ws, { playerId, username });

      ws.send(JSON.stringify({ type: 'joined', playerId, ...toClient(playerId) }));
      broadcastLeaderboard();
      return;
    }

    if (msg.type === 'queue') {
      if (!playerId) return;
      if (queue.includes(playerId)) return;

      const existingMatches = Array.from(matches.values()).some(m => m.player1Id === playerId || m.player2Id === playerId);
      if (existingMatches) return;

      if (queue.length > 0) {
        const opponentId = queue.shift();
        const opponentWs = Array.from(wsPlayers.entries()).find(([, info]) => info.playerId === opponentId)?.[0];
        if (!opponentWs || opponentWs.readyState !== 1) {
          queue.push(playerId);
          ws.send(JSON.stringify({ type: 'queued', position: queue.length }));
          return;
        }

        const quote = getRandomQuote();
        const matchId = ++matchIdCounter;
        const match = {
          id: matchId, player1Id: opponentId, player2Id: playerId,
          ws1: opponentWs, ws2: ws,
          quote, status: 'countdown',
          progress1: 0, progress2: 0,
          errors1: 0, errors2: 0,
          totalKeystrokes1: 0, totalKeystrokes2: 0,
          currentInput1: '', currentInput2: '',
          startTime: null, endTime: null,
          gameTimer: null,
        };
        matches.set(matchId, match);

        const p1 = players[opponentId];
        const p2 = players[playerId];

        const sendCountdown = (count) => {
          if (opponentWs.readyState === 1) opponentWs.send(JSON.stringify({ type: 'countdown', count, opponentUsername: p2.username, opponentElo: p2.elo }));
          if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'countdown', count, opponentUsername: p1.username, opponentElo: p1.elo }));
          if (count > 1) {
            setTimeout(() => sendCountdown(count - 1), 1000);
          } else {
            setTimeout(() => {
              match.status = 'playing';
              match.startTime = Date.now();
              if (opponentWs.readyState === 1) opponentWs.send(JSON.stringify({ type: 'game_start', quote, matchId, opponentUsername: p2.username, opponentElo: p2.elo }));
              if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'game_start', quote, matchId, opponentUsername: p1.username, opponentElo: p1.elo }));

              match.gameTimer = setTimeout(() => {
                if (match.status !== 'playing') return;
                match.status = 'ended';
                const p1c = match.progress1;
                const p2c = match.progress2;
                const elapsed = Date.now() - match.startTime;
                const w1 = getWpm(match.quote, p1c, elapsed);
                const w2 = getWpm(match.quote, p2c, elapsed);

                if (p1c > p2c) endGame(matchId, match.player1Id, match.player2Id, false, w1, w2);
                else if (p2c > p1c) endGame(matchId, match.player2Id, match.player1Id, false, w2, w1);
                else endGame(matchId, null, null, true, w1, w2);
              }, 60000);
            }, 1000);
          }
        };
        sendCountdown(3);
      } else {
        queue.push(playerId);
        ws.send(JSON.stringify({ type: 'queued', position: 1 }));
      }
      return;
    }

    if (msg.type === 'leave_queue') {
      if (!playerId) return;
      const idx = queue.indexOf(playerId);
      if (idx !== -1) queue.splice(idx, 1);
      ws.send(JSON.stringify({ type: 'left_queue' }));
      return;
    }

    if (msg.type === 'input') {
      if (!playerId) return;
      const match = Array.from(matches.values()).find(m => (m.player1Id === playerId || m.player2Id === playerId) && m.status === 'playing');
      if (!match) return;

      const isPlayer1 = match.player1Id === playerId;
      const inputChar = msg.char;
      const quote = match.quote;

      const progressKey = isPlayer1 ? 'progress1' : 'progress2';
      const errorsKey = isPlayer1 ? 'errors1' : 'errors2';
      const totalKey = isPlayer1 ? 'totalKeystrokes1' : 'totalKeystrokes2';
      const currentInputKey = isPlayer1 ? 'currentInput1' : 'currentInput2';

      if (msg.key === 'Backspace') {
        if (match[currentInputKey].length > 0) {
          match[currentInputKey] = match[currentInputKey].slice(0, -1);
          match[progressKey] = match[currentInputKey].length;
          match[totalKey] = (match[totalKey] || 0) + 1;
        }
      } else if (msg.key && msg.key.length === 1) {
        match[totalKey] = (match[totalKey] || 0) + 1;
        const expectedChar = quote[match[currentInputKey].length];
        if (inputChar === expectedChar) {
          match[currentInputKey] += inputChar;
          match[progressKey] = match[currentInputKey].length;
        } else {
          match[errorsKey] = (match[errorsKey] || 0) + 1;
        }
      }

      const elapsed = Date.now() - match.startTime;
      const progress = match[progressKey];
      const wpm = getWpm(quote, progress, elapsed);
      const totalChars = quote.length;
      const progressPct = Math.round((progress / totalChars) * 100);

      const opponentWs = isPlayer1 ? match.ws2 : match.ws1;
      if (opponentWs.readyState === 1) {
        opponentWs.send(JSON.stringify({
          type: 'opponent_progress',
          progress: match[progressKey],
          progressPct,
          wpm: Math.round(wpm),
          errors: match[errorsKey],
        }));
      }

      if (ws.readyState === 1) {
        ws.send(JSON.stringify({
          type: 'your_progress',
          progress: match[progressKey],
          progressPct,
          wpm: Math.round(wpm),
          errors: match[errorsKey],
          totalChars,
          currentInput: match[currentInputKey],
        }));
      }

      if (match[progressKey] >= quote.length) {
        match.status = 'ended';
        clearTimeout(match.gameTimer);
        const elapsedFinal = Date.now() - match.startTime;
        const wpmFinal = getWpm(quote, quote.length, elapsedFinal);
        const loserProgress = isPlayer1 ? match.progress2 : match.progress1;
        const loserWpm = getWpm(quote, loserProgress, elapsedFinal);
        endGame(match.id, playerId, isPlayer1 ? match.player2Id : match.player1Id, false, wpmFinal, loserWpm);
      }
      return;
    }

    if (msg.type === 'rematch') {
      if (!playerId) return;
      const match = Array.from(matches.values()).find(m => (m.player1Id === playerId || m.player2Id === playerId) && m.status === 'ended');
      if (!match) return;

      if (!match.rematchVotes) match.rematchVotes = new Set();
      match.rematchVotes.add(playerId);

      const otherId = match.player1Id === playerId ? match.player2Id : match.player1Id;
      if (match.rematchVotes.has(otherId)) {
        matches.delete(match.id);
        const ws1 = match.ws1;
        const ws2 = match.ws2;
        const p1 = players[match.player1Id];
        const p2 = players[match.player2Id];
        const quote = getRandomQuote();
        const newMatchId = ++matchIdCounter;
        const newMatch = {
          id: newMatchId, player1Id: match.player1Id, player2Id: match.player2Id,
          ws1, ws2, quote, status: 'countdown',
          progress1: 0, progress2: 0, errors1: 0, errors2: 0,
          totalKeystrokes1: 0, totalKeystrokes2: 0,
          currentInput1: '', currentInput2: '',
          startTime: null, endTime: null, gameTimer: null,
        };
        matches.set(newMatchId, newMatch);

        const sendCountdown = (count) => {
          if (ws1.readyState === 1) ws1.send(JSON.stringify({ type: 'countdown', count, opponentUsername: p2.username, opponentElo: p2.elo }));
          if (ws2.readyState === 1) ws2.send(JSON.stringify({ type: 'countdown', count, opponentUsername: p1.username, opponentElo: p1.elo }));
          if (count > 1) {
            setTimeout(() => sendCountdown(count - 1), 1000);
          } else {
            setTimeout(() => {
              newMatch.status = 'playing';
              newMatch.startTime = Date.now();
              if (ws1.readyState === 1) ws1.send(JSON.stringify({ type: 'game_start', quote, matchId: newMatchId, opponentUsername: p2.username, opponentElo: p2.elo }));
              if (ws2.readyState === 1) ws2.send(JSON.stringify({ type: 'game_start', quote, matchId: newMatchId, opponentUsername: p1.username, opponentElo: p1.elo }));

              newMatch.gameTimer = setTimeout(() => {
                if (newMatch.status !== 'playing') return;
                newMatch.status = 'ended';
                const p1c = newMatch.progress1;
                const p2c = newMatch.progress2;
                const elapsed = Date.now() - newMatch.startTime;
                const w1 = getWpm(newMatch.quote, p1c, elapsed);
                const w2 = getWpm(newMatch.quote, p2c, elapsed);
                if (p1c > p2c) endGame(newMatchId, newMatch.player1Id, newMatch.player2Id, false, w1, w2);
                else if (p2c > p1c) endGame(newMatchId, newMatch.player2Id, newMatch.player1Id, false, w2, w1);
                else endGame(newMatchId, null, null, true, w1, w2);
              }, 60000);
            }, 1000);
          }
        };
        sendCountdown(3);
      } else {
        if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'waiting_rematch' }));
      }
      return;
    }
  });

  ws.on('close', () => {
    if (playerId) {
      const qIdx = queue.indexOf(playerId);
      if (qIdx !== -1) queue.splice(qIdx, 1);

      for (const [matchId, match] of matches) {
        if (match.player1Id === playerId || match.player2Id === playerId) {
          clearTimeout(match.gameTimer);
          if (match.status === 'playing') {
            const winnerId = match.player1Id === playerId ? match.player2Id : match.player1Id;
            const winnerWs = match.player1Id === playerId ? match.ws2 : match.ws1;
            const winnerP = players[winnerId];
            if (winnerWs && winnerWs.readyState === 1) {
              winnerWs.send(JSON.stringify({ type: 'opponent_disconnected', message: 'Your opponent disconnected. You win!' }));
            }
            endGame(matchId, winnerId, playerId, false, 0, 0);
          }
          matches.delete(matchId);
        }
      }
      wsPlayers.delete(ws);
      broadcastLeaderboard();
    }
  });
});

server.listen(PORT, () => {
  console.log(`TypeArena server running on http://localhost:${PORT}`);
  console.log(`Loaded ${Object.keys(players).length} existing players and ${quotes.length} quotes`);
});
