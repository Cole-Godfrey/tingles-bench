const COLORS = ['#f55', '#5bf', '#fb5', '#5fb', '#f5b', '#bf5', '#55f', '#f85'];

export class Player {
  constructor(ws) {
    this.ws = ws;
    this.id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.name = `Adventurer_${this.id.slice(-4)}`;
    this.x = 200 + Math.random() * 300;
    this.y = 200 + Math.random() * 300;
    this.dir = 0;
    this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    this.hp = 100;
    this.maxHp = 100;
    this.lastAttack = 0;
  }

  getState() {
    return {
      id: this.id,
      name: this.name,
      x: Math.round(this.x),
      y: Math.round(this.y),
      dir: this.dir,
      color: this.color,
      hp: this.hp,
      maxHp: this.maxHp,
    };
  }
}
