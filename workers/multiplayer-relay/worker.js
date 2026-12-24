/* =====================================================================
   Unicorn Island 3D — Real-Time Multiplayer Relay
   Cloudflare Worker + SQLite Durable Object (WebSocket Hibernation)
   Routes:
     GET /health           -> { ok: true, service: 'unicorn-island-mp' }
     GET /ws?room=<CODE>   -> WebSocket upgrade into IslandRoom DO
   ===================================================================== */

import { DurableObject } from 'cloudflare:workers';

const MAX_PEERS_PER_ROOM = 16;
const STALE_PEER_MS = 45000;
const ALLOWED_EMOTES = new Set(['👋', '❤️', '🦄', '✨', '🏁', '🌸']);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function sanitizeRoom(raw) {
  const cleaned = String(raw || 'ISLAND').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'ISLAND';
}

function sanitizeClientId(raw) {
  const s = String(raw || '').trim();
  return /^[a-zA-Z0-9_-]{4,24}$/.test(s) ? s : null;
}

function sanitizeText(raw, fallback = 'Explorer', maxLen = 16) {
  const s = String(raw || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return s || fallback;
}

function clampNum(v, min, max, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeAppearance(raw) {
  const pickStr = (v, max = 24) => String(v || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, max);
  return {
    avatar: {
      skinTone: pickStr(raw?.avatar?.skinTone) || 'skinHoney',
      hairStyle: pickStr(raw?.avatar?.hairStyle) || 'braids',
      hairColor: pickStr(raw?.avatar?.hairColor) || 'midnight',
      outfit: pickStr(raw?.avatar?.outfit) || 'cozyTeal',
      accessory: pickStr(raw?.avatar?.accessory) || 'knitBeanie',
    },
    unicorn: {
      coat: pickStr(raw?.unicorn?.coat) || 'snowWhite',
      mane: pickStr(raw?.unicorn?.mane) || 'rosePink',
      horn: pickStr(raw?.unicorn?.horn) || 'classicGold',
      accessory: pickStr(raw?.unicorn?.accessory) || 'cozyScarf',
      tattoo: pickStr(raw?.unicorn?.tattoo) || 'none',
    },
  };
}

function sanitizePose(raw) {
  return {
    pos: {
      x: Math.round(clampNum(raw?.pos?.x, -140, 140, 0) * 100) / 100,
      y: Math.round(clampNum(raw?.pos?.y, -10, 80, 1.2) * 100) / 100,
      z: Math.round(clampNum(raw?.pos?.z, -140, 140, 4.5) * 100) / 100,
    },
    yaw: Math.round(clampNum(raw?.yaw, -100, 100, 0) * 1000) / 1000,
    riding: Boolean(raw?.riding),
    moving: Boolean(raw?.moving),
    speedRatio: Math.round(clampNum(raw?.speedRatio, 0, 2, 0) * 100) / 100,
    anim: ['idle', 'walk', 'run', 'jump', 'ride', 'celebrate'].includes(raw?.anim) ? raw.anim : 'idle',
    grounded: raw?.grounded !== false,
    ts: Date.now(),
  };
}

function safeSend(ws, obj) {
  try {
    ws.send(JSON.stringify(obj));
  } catch {
    // ignore closed socket
  }
}

export class IslandRoom extends DurableObject {
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const room = sanitizeRoom(url.searchParams.get('room'));
    const selfId = sanitizeClientId(url.searchParams.get('clientId')) || crypto.randomUUID().slice(0, 8);
    const existing = this.ctx.getWebSockets();
    const sameIdSockets = [];
    const otherActiveSockets = [];
    for (const sock of existing) {
      const att = sock.deserializeAttachment();
      if (att?.replaced) continue;
      if (att?.id === selfId) {
        sameIdSockets.push(sock);
      } else {
        otherActiveSockets.push(sock);
      }
    }
    if (otherActiveSockets.length >= MAX_PEERS_PER_ROOM) {
      return new Response(JSON.stringify({ error: 'room_full' }), {
        status: 429,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const replacedExisting = sameIdSockets.some((sock) => Boolean(sock.deserializeAttachment()?.peer));
    for (const oldSock of sameIdSockets) {
      const oldAtt = oldSock.deserializeAttachment() || { id: selfId, room, peer: null };
      oldAtt.replaced = true;
      oldSock.serializeAttachment(oldAtt);
      try {
        oldSock.close(1000, 'replaced');
      } catch {
        // ignore closed socket
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      id: selfId,
      room,
      peer: null,
      lastSeen: Date.now(),
      replaced: false,
      wasReplaced: replacedExisting,
    });

    const now = Date.now();
    const peers = [];
    for (const sock of otherActiveSockets) {
      const att = sock.deserializeAttachment();
      if (!att?.peer || att.replaced || att.id === selfId || now - (att.lastSeen || 0) > STALE_PEER_MS) continue;
      peers.push(att.peer);
    }

    safeSend(server, {
      type: 'welcome',
      selfId,
      room,
      peers,
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(senderWs, payload) {
    const encoded = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === senderWs) continue;
      try {
        sock.send(encoded);
      } catch {
        // ignore broken socket
      }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4096) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const att = ws.deserializeAttachment() || { id: crypto.randomUUID().slice(0, 8), room: 'ISLAND', peer: null };
    att.lastSeen = Date.now();

    if (msg.type === 'ping') {
      ws.serializeAttachment(att);
      safeSend(ws, { type: 'pong', ts: Date.now() });
      return;
    }

    if (msg.type === 'hello') {
      const isNew = !att.peer && !att.wasReplaced;
      att.wasReplaced = false;
      const pose = msg.pose ? sanitizePose(msg.pose) : (att.peer?.pose || sanitizePose({}));
      const peer = {
        id: att.id,
        name: sanitizeText(msg.name, 'Explorer', 16),
        unicornName: sanitizeText(msg.unicornName, 'Starlight', 16),
        bondLevel: Math.max(1, Math.min(7, Math.round(clampNum(msg.bondLevel, 1, 7, 1)))),
        appearance: sanitizeAppearance(msg.appearance),
        pose,
      };
      att.peer = peer;
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: isNew ? 'peer_join' : 'peer_update', peer });
      return;
    }

    if (msg.type === 'state') {
      if (!att.peer) return;
      const pose = sanitizePose(msg);
      att.peer.pose = pose;
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: 'peer_state', id: att.id, pose });
      return;
    }

    if (msg.type === 'emote') {
      if (!att.peer) return;
      const emoji = ALLOWED_EMOTES.has(msg.emoji) ? msg.emoji : '👋';
      const text = sanitizeText(msg.text, '', 24);
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: 'peer_emote', id: att.id, emoji, text });
      return;
    }

    if (msg.type === 'powerburst') {
      if (!att.peer) return;
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: 'peer_powerburst', id: att.id });
    }
  }

  hasOtherActiveSocket(ws, id) {
    if (!id) return false;
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === ws) continue;
      const otherAtt = sock.deserializeAttachment();
      if (otherAtt?.id === id && !otherAtt?.replaced) return true;
    }
    return false;
  }

  async webSocketClose(ws, code, reason) {
    const att = ws.deserializeAttachment();
    if (att?.id && !att.replaced && !this.hasOtherActiveSocket(ws, att.id)) {
      this.broadcast(ws, { type: 'peer_leave', id: att.id });
    }
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) {
        ws.close(code, reason || '');
      } else {
        ws.close();
      }
    } catch {
      // ignore
    }
  }

  async webSocketError(ws) {
    const att = ws.deserializeAttachment();
    if (att?.id && !att.replaced && !this.hasOtherActiveSocket(ws, att.id)) {
      this.broadcast(ws, { type: 'peer_leave', id: att.id });
    }
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true, service: 'unicorn-island-mp' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/ws') {
      const room = sanitizeRoom(url.searchParams.get('room'));
      const stub = env.ISLAND_ROOM.get(env.ISLAND_ROOM.idFromName(room));
      return stub.fetch(request);
    }

    return new Response('Unicorn Island Multiplayer Relay', { status: 200, headers: CORS_HEADERS });
  },
};
