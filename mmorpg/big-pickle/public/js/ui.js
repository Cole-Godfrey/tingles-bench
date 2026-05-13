class UIManager {
  constructor() {
    this.chatMessages = document.getElementById('chat-messages');
    this.chatInput = document.getElementById('chat-input');
    this.playerList = document.getElementById('player-list');
    this.onlineCount = document.getElementById('online-count');
    this.hpBar = document.getElementById('hp-bar');
    this.hpText = document.getElementById('hp-text');
    this.playerNameEl = document.getElementById('player-name');
    this.minimapCanvas = document.getElementById('minimap');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
  }

  addChat(name, text, isSystem) {
    const div = document.createElement('div');
    div.className = 'chat-msg' + (isSystem ? ' system-msg' : '');
    if (isSystem) {
      div.textContent = text;
    } else {
      const nameSpan = document.createElement('span');
      nameSpan.className = 'chat-name';
      nameSpan.textContent = name + ': ';
      div.appendChild(nameSpan);
      const textSpan = document.createElement('span');
      textSpan.className = 'chat-text';
      textSpan.textContent = text;
      div.appendChild(textSpan);
    }
    this.chatMessages.appendChild(div);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  updatePlayerList(players, myId) {
    this.playerList.innerHTML = '';
    let count = 0;
    for (const id in players) {
      const p = players[id];
      if (p === renderer.players[id]) {
        count++;
        const div = document.createElement('div');
        div.className = 'player-list-entry';
        div.textContent = `${id === myId ? '>> ' : ''}${p.name}`;
        div.style.color = p.color || '#fff';
        this.playerList.appendChild(div);
      }
    }
    this.onlineCount.textContent = `Online: ${count}`;
  }

  updateHp(hp, maxHp) {
    const ratio = hp / maxHp;
    this.hpBar.style.width = `${ratio * 100}%`;
    this.hpText.textContent = `${hp}/${maxHp}`;
  }

  updatePlayerName(name) {
    this.playerNameEl.textContent = name;
  }

  drawMinimap(map, players, npcs, myId) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const scaleX = w / (map.width * map.tileSize);
    const scaleY = h / (map.height * map.tileSize);

    ctx.fillStyle = '#2a3a2a';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const type = map.tiles[y] ? map.tiles[y][x] : 0;
        if (type === 1) {
          ctx.fillStyle = '#666';
          ctx.fillRect(x * map.tileSize * scaleX, y * map.tileSize * scaleY, map.tileSize * scaleX, map.tileSize * scaleY);
        } else if (type === 2) {
          ctx.fillStyle = '#26c';
          ctx.fillRect(x * map.tileSize * scaleX, y * map.tileSize * scaleY, map.tileSize * scaleX, map.tileSize * scaleY);
        }
      }
    }

    for (const id in players) {
      const p = players[id];
      ctx.fillStyle = id === myId ? '#ff0' : (p.color || '#fff');
      ctx.fillRect(p.x * scaleX - 1, p.y * scaleY - 1, 3, 3);
    }

    for (const id in npcs) {
      const n = npcs[id];
      ctx.fillStyle = '#c44';
      ctx.fillRect(n.x * scaleX - 1, n.y * scaleY - 1, 3, 3);
    }
  }
}

const ui = new UIManager();
