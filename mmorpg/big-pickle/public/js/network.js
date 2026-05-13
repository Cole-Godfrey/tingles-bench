class Network {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.listeners = {};
  }

  connect(url) {
    this.ws = new WebSocket(url);
    this.ws.onopen = () => {
      this.connected = true;
      this.emit('connected');
    };
    this.ws.onclose = () => {
      this.connected = false;
      this.emit('disconnected');
    };
    this.ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        this.emit(msg.type, msg);
      } catch (err) { /* skip */ }
    };
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  on(event, fn) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
  }

  emit(event, data) {
    const fns = this.listeners[event] || [];
    for (const fn of fns) fn(data);
  }
}

const net = new Network();
