// 주루마블 실시간 동기화 서버
// 하는 일: 같은 "방 코드"에 접속한 클라이언트끼리 메시지를 그대로 전달(중계)만 함.
// 게임 로직/저장은 전혀 하지 않음 - 그래서 코드가 아주 짧음.

const http = require('http');
const WebSocket = require('ws');

const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'text/plain'});
  res.end('jurumarble sync server is running');
});

const wss = new WebSocket.Server({ server });
const rooms = new Map(); // roomId -> Set of sockets

wss.on('connection', (ws) => {
  ws.room = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }

    if (msg.type === 'join' && msg.room) {
      ws.room = msg.room;
      if (!rooms.has(msg.room)) rooms.set(msg.room, new Set());
      rooms.get(msg.room).add(ws);
      return;
    }

    if (msg.type === 'state' && ws.room && rooms.has(ws.room)) {
      for (const client of rooms.get(ws.room)) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: 'state', data: msg.data }));
        }
      }
    }
  });

  ws.on('close', () => {
    if (ws.room && rooms.has(ws.room)) {
      rooms.get(ws.room).delete(ws);
      if (rooms.get(ws.room).size === 0) rooms.delete(ws.room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('sync server listening on port', PORT));
