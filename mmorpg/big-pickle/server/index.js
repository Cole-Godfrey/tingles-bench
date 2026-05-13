import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { World } from './world.js';
import { MapData } from './map.js';

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.static('public'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const world = new World(MapData);

wss.on('connection', (ws, req) => {
  const player = world.addPlayer(ws);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      world.handleMessage(player, msg);
    } catch (e) {
      // ignore bad messages
    }
  });

  ws.on('close', () => {
    world.removePlayer(player.id);
  });

  ws.send(JSON.stringify({
    type: 'init',
    id: player.id,
    map: MapData,
    players: world.getPlayersState(),
    npcs: world.getNpcsState(),
    time: world.timeOfDay,
  }));
});

server.listen(PORT, () => {
  console.log(`MMORPG server running on http://localhost:${PORT}`);
});
