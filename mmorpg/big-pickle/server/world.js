import { Player } from './player.js';

const TILE_SIZE = 32;
const ATTACK_RANGE = 40;
const ATTACK_COOLDOWN = 500;
const DAMAGE = 10;
const SPAWN_INTERVAL = 10000;
const DAY_LENGTH = 120000;

export class World {
  constructor(mapData) {
    this.map = mapData;
    this.width = mapData.width;
    this.height = mapData.height;
    this.players = new Map();
    this.npcs = [];
    this.projectiles = [];
    this.timeOfDay = 0;
    this.tick = 0;

    this.spawnNpcs();
    setInterval(() => this.gameLoop(), 50);
    setInterval(() => this.spawnNpc(), SPAWN_INTERVAL);
    setInterval(() => this.cycleTime(), 1000);
  }

  cycleTime() {
    this.timeOfDay = (this.timeOfDay + 1) % 240;
    this.broadcast({ type: 'time', time: this.timeOfDay });
  }

  spawnNpcs() {
    const templates = [
      { name: 'Goblin', color: '#4a7', hp: 30, maxHp: 30, damage: 5, x: 120, y: 120 },
      { name: 'Orc', color: '#a44', hp: 60, maxHp: 60, damage: 10, x: 400, y: 300 },
      { name: 'Slime', color: '#5b5', hp: 20, maxHp: 20, damage: 3, x: 200, y: 500 },
      { name: 'Skeleton', color: '#ddd', hp: 40, maxHp: 40, damage: 8, x: 600, y: 400 },
      { name: 'Wolf', color: '#887', hp: 25, maxHp: 25, damage: 6, x: 350, y: 150 },
    ];
    this.npcs = templates.map((t, i) => ({
      id: `npc_${i}`,
      ...t,
      dir: 0,
      moving: false,
      targetX: t.x,
      targetY: t.y,
      lastAttack: 0,
    }));
  }

  spawnNpc() {
    const names = ['Goblin', 'Orc', 'Slime', 'Skeleton', 'Rat'];
    const colors = ['#4a7', '#a44', '#5b5', '#ddd', '#975'];
    const idx = Math.floor(Math.random() * names.length);
    const id = `npc_${Date.now()}`;
    const x = 32 + Math.random() * (this.width * TILE_SIZE - 64);
    const y = 32 + Math.random() * (this.height * TILE_SIZE - 64);
    this.npcs.push({
      id,
      name: names[idx],
      color: colors[idx],
      hp: 30, maxHp: 30,
      damage: 5,
      x, y, dir: 0, moving: false,
      targetX: x, targetY: y,
      lastAttack: 0,
    });
    this.broadcast({ type: 'npc_spawn', npc: this.getNpcState(this.npcs[this.npcs.length - 1]) });
  }

  addPlayer(ws) {
    const player = new Player(ws);
    this.players.set(player.id, player);
    this.broadcast({
      type: 'player_join',
      player: player.getState(),
    });
    return player;
  }

  removePlayer(id) {
    this.players.delete(id);
    this.broadcast({ type: 'player_leave', id });
  }

  getPlayersState() {
    return Array.from(this.players.values()).map(p => p.getState());
  }

  getNpcsState() {
    return this.npcs.map(n => this.getNpcState(n));
  }

  getNpcState(npc) {
    return {
      id: npc.id,
      name: npc.name,
      color: npc.color,
      x: Math.round(npc.x),
      y: Math.round(npc.y),
      hp: npc.hp,
      maxHp: npc.maxHp,
    };
  }

  broadcast(msg) {
    const data = JSON.stringify(msg);
    for (const p of this.players.values()) {
      try { p.ws.send(data); } catch (e) { /* skip */ }
    }
  }

  handleMessage(player, msg) {
    switch (msg.type) {
      case 'move':
        this.handleMove(player, msg);
        break;
      case 'chat':
        this.broadcast({ type: 'chat', id: player.id, name: player.name, text: msg.text });
        break;
      case 'attack':
        this.handleAttack(player, msg);
        break;
      case 'rename':
        if (msg.name && msg.name.length >= 2 && msg.name.length <= 16) {
          player.name = msg.name;
          this.broadcast({ type: 'rename', id: player.id, name: player.name });
        }
        break;
    }
  }

  handleMove(player, msg) {
    const speed = 3;
    let dx = 0, dy = 0;
    if (msg.up) dy -= speed;
    if (msg.down) dy += speed;
    if (msg.left) dx -= speed;
    if (msg.right) dx += speed;

    if (dx !== 0 && dy !== 0) {
      dx *= 0.707;
      dy *= 0.707;
    }

    const newX = player.x + dx;
    const newY = player.y + dy;

    if (this.canMove(newX, newY)) {
      player.x = newX;
      player.y = newY;
      player.dir = dx !== 0 ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    }

    this.broadcast({
      type: 'move',
      id: player.id,
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
    });
  }

  handleAttack(player, msg) {
    const now = Date.now();
    if (now - player.lastAttack < ATTACK_COOLDOWN) return;
    player.lastAttack = now;

    let target = null;
    for (const npc of this.npcs) {
      if (npc.hp <= 0) continue;
      const dist = Math.hypot(player.x - npc.x, player.y - npc.y);
      if (dist < ATTACK_RANGE) {
        target = npc;
        break;
      }
    }

    if (target) {
      target.hp -= DAMAGE;
      this.broadcast({
        type: 'npc_hurt',
        id: target.id,
        hp: target.hp,
        maxHp: target.maxHp,
        attacker: player.id,
      });
      if (target.hp <= 0) {
        this.broadcast({ type: 'npc_die', id: target.id });
        this.npcs = this.npcs.filter(n => n.id !== target.id);
      }
    }
  }

  canMove(x, y) {
    const margin = 8;
    const left = x - margin;
    const right = x + margin;
    const top = y - margin;
    const bottom = y + margin;

    const tileL = Math.floor(left / TILE_SIZE);
    const tileR = Math.floor(right / TILE_SIZE);
    const tileT = Math.floor(top / TILE_SIZE);
    const tileB = Math.floor(bottom / TILE_SIZE);

    for (let ty = tileT; ty <= tileB; ty++) {
      for (let tx = tileL; tx <= tileR; tx++) {
        if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return false;
        if (this.map.tiles[ty] && this.map.tiles[ty][tx] === 1) return false;
      }
    }
    return true;
  }

  gameLoop() {
    this.tick++;
    this.updateNpcs();
    this.sendUpdates();
  }

  updateNpcs() {
    const speed = 0.5;
    for (const npc of this.npcs) {
      if (npc.hp <= 0) continue;

      const dist = Math.hypot(npc.targetX - npc.x, npc.targetY - npc.y);
      if (dist < 2) {
        npc.targetX = 32 + Math.random() * (this.width * TILE_SIZE - 64);
        npc.targetY = 32 + Math.random() * (this.height * TILE_SIZE - 64);
        npc.moving = false;
      } else {
        npc.moving = true;
        const dx = (npc.targetX - npc.x) / dist;
        const dy = (npc.targetY - npc.y) / dist;
        const newX = npc.x + dx * speed;
        const newY = npc.y + dy * speed;
        if (this.canMove(newX, newY)) {
          npc.x = newX;
          npc.y = newY;
          npc.dir = dx !== 0 ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        } else {
          npc.targetX = npc.x;
          npc.targetY = npc.y;
        }
      }
    }
  }

  sendUpdates() {
    if (this.tick % 3 !== 0) return;
    const npcStates = this.npcs.map(n => ({
      id: n.id, x: Math.round(n.x), y: Math.round(n.y),
    }));
    const playerStates = Array.from(this.players.values()).map(p => ({
      id: p.id, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir,
    }));
    this.broadcast({ type: 'update', players: playerStates, npcs: npcStates });
  }
}
