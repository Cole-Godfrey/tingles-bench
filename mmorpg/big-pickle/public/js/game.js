const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let mapData = null;
let myId = null;
let myPlayer = null;

net.on('connected', () => {
  ui.addChat(null, 'Connected to server.', true);
});

net.on('disconnected', () => {
  ui.addChat(null, 'Disconnected from server.', true);
});

net.on('init', (data) => {
  mapData = data.map;
  myId = data.id;
  renderer = new Renderer(canvas, mapData);
  renderer.myId = myId;

  // Initialize players
  for (const p of data.players) {
    renderer.players[p.id] = p;
    if (p.id === myId) {
      myPlayer = p;
    }
  }

  // Initialize NPCs
  for (const n of data.npcs) {
    renderer.npcs[n.id] = n;
  }

  ui.addChat(null, `Welcome to Big Pickle! Press R to attack nearby monsters.`, true);
  ui.updateHp(100, 100);
});

net.on('player_join', (data) => {
  renderer.players[data.player.id] = data.player;
  ui.addChat(null, `${data.player.name} joined the game.`, true);
});

net.on('player_leave', (data) => {
  const p = renderer.players[data.id];
  if (p) ui.addChat(null, `${p.name} left the game.`, true);
  delete renderer.players[data.id];
});

net.on('move', (data) => {
  if (renderer.players[data.id]) {
    renderer.players[data.id].x = data.x;
    renderer.players[data.id].y = data.y;
    renderer.players[data.id].dir = data.dir !== undefined ? data.dir : 0;
  }
});

net.on('rename', (data) => {
  if (renderer.players[data.id]) {
    renderer.players[data.id].name = data.name;
  }
});

net.on('chat', (data) => {
  ui.addChat(data.name, data.text);
});

net.on('npc_spawn', (data) => {
  renderer.npcs[data.npc.id] = data.npc;
});

net.on('npc_hurt', (data) => {
  if (renderer.npcs[data.id]) {
    renderer.npcs[data.id].hp = data.hp;
    renderer.npcs[data.id].maxHp = data.maxHp;
  }
});

net.on('npc_die', (data) => {
  delete renderer.npcs[data.id];
});

net.on('update', (data) => {
  for (const p of data.players) {
    if (renderer.players[p.id]) {
      renderer.players[p.id].x = p.x;
      renderer.players[p.id].y = p.y;
      renderer.players[p.id].dir = p.dir !== undefined ? p.dir : 0;
    }
  }
  for (const n of data.npcs) {
    if (renderer.npcs[n.id]) {
      renderer.npcs[n.id].x = n.x;
      renderer.npcs[n.id].y = n.y;
    }
  }
});

net.on('time', (data) => {
  if (renderer) renderer.timeOfDay = data.time;
});

function gameLoop() {
  if (!renderer || !myId || !mapData) {
    requestAnimationFrame(gameLoop);
    return;
  }

  input.sendMovement();

  myPlayer = renderer.players[myId];
  if (myPlayer) {
    renderer.setCamera(myPlayer.x, myPlayer.y);
    ui.updateHp(myPlayer.hp || 100, myPlayer.maxHp || 100);
    ui.updatePlayerName(myPlayer.name);
  }

  renderer.draw();
  ui.updatePlayerList(renderer.players, myId);
  ui.drawMinimap(mapData, renderer.players, renderer.npcs, myId);

  requestAnimationFrame(gameLoop);
}

// Connect to server
const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const wsUrl = `${protocol}//${location.host}`;
net.connect(wsUrl);

gameLoop();
