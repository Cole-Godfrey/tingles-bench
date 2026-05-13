class InputManager {
  constructor() {
    this.keys = {};
    this.lastSent = {};
    this.chatFocused = false;

    window.addEventListener('keydown', (e) => {
      this.keys[e.key] = true;
      if (e.key === 'Enter') {
        const chatInput = document.getElementById('chat-input');
        if (document.activeElement === chatInput) {
          this.sendChat();
        } else {
          chatInput.focus();
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        net.send({ type: 'attack' });
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key] = false;
    });

    document.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (!this.chatFocused) e.preventDefault();
      }
    });

    const chatInput = document.getElementById('chat-input');
    chatInput.addEventListener('focus', () => { this.chatFocused = true; });
    chatInput.addEventListener('blur', () => { this.chatFocused = false; });
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.sendChat();
    });
  }

  sendChat() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (text) {
      net.send({ type: 'chat', text });
    }
    input.value = '';
    input.blur();
  }

  getMovement() {
    if (this.chatFocused) return null;
    return {
      up: this.keys['ArrowUp'] || this.keys['w'] || this.keys['W'],
      down: this.keys['ArrowDown'] || this.keys['s'] || this.keys['S'],
      left: this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A'],
      right: this.keys['ArrowRight'] || this.keys['d'] || this.keys['D'],
    };
  }

  sendMovement() {
    if (this.chatFocused) return;
    const m = this.getMovement();
    if (!m) return;
    const key = `${m.up}|${m.down}|${m.left}|${m.right}`;
    if (key !== this.lastSent.key) {
      net.send({ type: 'move', ...m });
      this.lastSent = { key };
    }
  }
}

const input = new InputManager();
