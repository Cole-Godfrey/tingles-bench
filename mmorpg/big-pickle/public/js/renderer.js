class Renderer {
  constructor(canvas, mapData) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.map = mapData;
    this.camera = { x: 0, y: 0 };
    this.players = {};
    this.npcs = {};
    this.myId = null;
    this.timeOfDay = 0;

    this.canvas.addEventListener('click', (e) => {
      if (input.chatFocused) return;
      net.send({ type: 'attack' });
    });
  }

  setCamera(x, y) {
    this.camera.x = x - this.canvas.width / 2;
    this.camera.y = y - this.canvas.height / 2;
  }

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    const dayFactor = Math.sin((this.timeOfDay / 240) * Math.PI * 2);
    const brightness = 0.5 + 0.5 * Math.max(-0.5, Math.min(0.5, dayFactor));
    const nightOverlay = 1 - brightness;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);

    this.drawTiles(ctx);

    // Sort entities by y for depth
    const entities = [];
    for (const id in this.npcs) {
      entities.push({ ...this.npcs[id], type: 'npc' });
    }
    for (const id in this.players) {
      entities.push({ ...this.players[id], type: 'player' });
    }
    entities.sort((a, b) => a.y - b.y);

    for (const e of entities) {
      if (e.type === 'npc') this.drawNpc(ctx, e);
      else this.drawPlayer(ctx, e);
    }

    ctx.restore();

    // Night overlay
    if (nightOverlay > 0) {
      ctx.fillStyle = `rgba(0,0,32,${nightOverlay * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Crosshair
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - 2, H / 2 - 2, 4, 4);
  }

  drawTiles(ctx) {
    const { tiles, colors, tileSize, width, height } = this.map;
    const startX = Math.max(0, Math.floor(this.camera.x / tileSize));
    const startY = Math.max(0, Math.floor(this.camera.y / tileSize));
    const endX = Math.min(width, Math.ceil((this.camera.x + this.canvas.width) / tileSize));
    const endY = Math.min(height, Math.ceil((this.camera.y + this.canvas.height) / tileSize));

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const type = tiles[y] && tiles[y][x] !== undefined ? tiles[y][x] : 0;
        ctx.fillStyle = colors[type] || '#3a5';
        ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);

        if (type === 1) {
          ctx.strokeStyle = '#555';
          ctx.lineWidth = 1;
          ctx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
          ctx.fillStyle = '#777';
          ctx.fillRect(x * tileSize + 4, y * tileSize + 4, tileSize - 8, tileSize - 8);
        }
        if (type === 2) {
          ctx.fillStyle = 'rgba(100,180,255,0.15)';
          ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
        }
      }
    }
  }

  drawPlayer(ctx, p) {
    const s = 24;
    const x = p.x - s / 2;
    const y = p.y - s;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = p.color || '#f55';
    ctx.fillRect(x + 2, y + 6, s - 4, s - 6);

    // Head
    ctx.fillStyle = '#fdb';
    ctx.beginPath();
    ctx.arc(p.x, y + 4, 6, 0, Math.PI * 2);
    ctx.fill();

    // Name
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.name || '???', p.x, y - 4);

    // HP bar
    const hpW = 28;
    ctx.fillStyle = '#333';
    ctx.fillRect(p.x - hpW / 2, y - 2, hpW, 3);
    const hpRatio = (p.hp || 100) / (p.maxHp || 100);
    ctx.fillStyle = hpRatio > 0.5 ? '#3c3' : '#c33';
    ctx.fillRect(p.x - hpW / 2, y - 2, hpW * hpRatio, 3);

    // Highlight self
    if (p.id === this.myId) {
      ctx.strokeStyle = '#ff0';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(x - 2, y - 2, s + 4, s + 10);
      ctx.setLineDash([]);
    }
  }

  drawNpc(ctx, n) {
    const s = 22;
    const x = n.x - s / 2;
    const y = n.y - s;

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 2, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = n.color || '#4a7';
    ctx.fillRect(x + 3, y + 6, s - 6, s - 6);

    ctx.fillStyle = n.hp > 0 ? '#4a4' : '#444';
    ctx.beginPath();
    ctx.arc(n.x, y + 4, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(n.name || 'Monster', n.x, y - 4);

    if (n.hp && n.maxHp) {
      const hpW = 24;
      ctx.fillStyle = '#333';
      ctx.fillRect(n.x - hpW / 2, y - 1, hpW, 3);
      ctx.fillStyle = '#c33';
      ctx.fillRect(n.x - hpW / 2, y - 1, hpW * (n.hp / n.maxHp), 3);
    }
  }
}

let renderer = null;
