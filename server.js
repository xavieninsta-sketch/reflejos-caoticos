const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

// rooms[code] = { code, host, players:[{id,name,ws,score}], state, round, mgSequence }
const rooms = {};

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length:4}, ()=>chars[Math.floor(Math.random()*chars.length)]).join('');
}

function broadcast(room, msg) {
  room.players.forEach(p => {
    if(p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(JSON.stringify(msg));
    }
  });
}

function roomInfo(room) {
  return {
    code: room.code,
    host: room.host,
    state: room.state,
    round: room.round,
    mgSequence: room.mgSequence,
    players: room.players.map(p=>({ id:p.id, name:p.name, score:p.score }))
  };
}

const MINIGAMES = ['tap','color','type','shake','memory'];
const ROUNDS = 3;

wss.on('connection', (ws) => {
  let myId = null;
  let myRoom = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch(e) { return; }

    if(msg.type === 'create') {
      const code = genCode();
      myId = msg.id;
      const room = {
        code, host: myId, state: 'lobby', round: 0, mgSequence: [],
        players: [{ id:myId, name:msg.name, ws, score:0 }],
        submitted: {}
      };
      rooms[code] = room;
      myRoom = room;
      ws.send(JSON.stringify({ type:'created', room: roomInfo(room) }));
    }

    else if(msg.type === 'join') {
      const room = rooms[msg.code];
      if(!room) { ws.send(JSON.stringify({ type:'error', msg:'Sala no encontrada' })); return; }
      if(room.players.length >= 6) { ws.send(JSON.stringify({ type:'error', msg:'Sala llena' })); return; }
      myId = msg.id;
      myRoom = room;
      room.players.push({ id:myId, name:msg.name, ws, score:0 });
      ws.send(JSON.stringify({ type:'joined', room: roomInfo(room) }));
      broadcast(room, { type:'room_update', room: roomInfo(room) });
      broadcast(room, { type:'system_message', text: `${msg.name} se ha unido a la sala` });
    }

    else if(msg.type === 'start') {
      const room = myRoom;
      if(!room || room.host !== myId) return;
      const shuffled = [...MINIGAMES].sort(()=>Math.random()-0.5).slice(0, ROUNDS);
      room.mgSequence = shuffled;
      room.state = 'countdown';
      room.round = 0;
      room.submitted = {};
      broadcast(room, { type:'start_game', room: roomInfo(room) });
    }

    else if(msg.type === 'submit_score') {
      const room = myRoom;
      if(!room) return;
      const roundKey = `${room.round}_${myId}`;
      if(room.submitted[roundKey]) return; // already submitted
      room.submitted[roundKey] = true;

      const player = room.players.find(p=>p.id===myId);
      if(player) {
        player.score += msg.pts;
      }

      broadcast(room, { type:'score_update', playerId:myId, pts:msg.pts, scores: room.players.map(p=>({id:p.id,name:p.name,score:p.score})) });

      // Check if all submitted
      const allDone = room.players.every(p => room.submitted[`${room.round}_${p.id}`]);
      if(allDone) {
        broadcast(room, { type:'round_end', round:room.round, scores: room.players.map(p=>({id:p.id,name:p.name,score:p.score})) });
      }
    }

    else if(msg.type === 'next_round') {
      const room = myRoom;
      if(!room || room.host !== myId) return;
      room.round++;
      room.state = 'countdown';
      broadcast(room, { type:'next_round', room: roomInfo(room) });
    }

    else if(msg.type === 'show_winner') {
      const room = myRoom;
      if(!room || room.host !== myId) return;
      room.state = 'winner';
      broadcast(room, { type:'show_winner', scores: room.players.map(p=>({id:p.id,name:p.name,score:p.score})) });
    }

    else if(msg.type === 'chat_message') {
      const room = myRoom;
      if(!room) return;
      const sender = room.players.find(p=>p.id===myId);
      if(!sender) return;
      const text = String(msg.text || '').slice(0, 200).trim();
      if(!text) return;
      broadcast(room, { type:'chat_message', id: myId, name: sender.name, text, ts: Date.now() });
    }

    else if(msg.type === 'play_again') {
      const room = myRoom;
      if(!room || room.host !== myId) return;
      room.state = 'lobby';
      room.round = 0;
      room.mgSequence = [];
      room.submitted = {};
      room.players.forEach(p=>p.score=0);
      broadcast(room, { type:'play_again', room: roomInfo(room) });
    }
  });

  ws.on('close', () => {
    if(!myRoom || !myId) return;
    const leaver = myRoom.players.find(p=>p.id===myId);
    myRoom.players = myRoom.players.filter(p=>p.id!==myId);
    if(myRoom.players.length === 0) {
      delete rooms[myRoom.code];
    } else {
      // If host left, assign new host
      if(myRoom.host === myId) myRoom.host = myRoom.players[0].id;
      broadcast(myRoom, { type:'room_update', room: roomInfo(myRoom) });
      if(leaver) broadcast(myRoom, { type:'system_message', text: `${leaver.name} ha salido de la sala` });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`⚡ Reflejos Caóticos server on port ${PORT}`));
