/* =====================================================================
   Unicorn Island 3D — Real-Time Multiplayer Relay
   Cloudflare Worker + SQLite Durable Object (WebSocket Hibernation)
   Routes:
     GET /health           -> { ok: true, service: 'unicorn-island-mp' }
     GET /ws?room=<CODE>   -> WebSocket upgrade into IslandRoom DO
   Child-safety invariants:
     - Zero free-text emote.text (allowlisted emoji IDs only)
     - Join-time 16-char sanitized display names frozen per socket/replace
     - role='helper' strictly blocked in public 'ISLAND' room
     - 'roomCoopState' skipped in 'ISLAND', lazy read-time expiry:
       activePing 30s TTL, activeThemeId 10-minute idle grace window
     - Shared 1,000 ms per-socket helper throttle persisted in attachment
   ===================================================================== */

import { DurableObject } from 'cloudflare:workers';
import {
  ALLOWED_EMOTES,
  ALLOWED_PING_TARGETS,
  ALLOWED_ROLES,
  ALLOWED_THEMES,
  ALLOWED_VOTES,
} from '../../src/data/coopPresets.js';

const MAX_PEERS_PER_ROOM = 16;
const STALE_PEER_MS = 45000;
const PING_TTL_MS = 30000;
const THEME_IDLE_GRACE_MS = 10 * 60 * 1000;
const HELPER_THROTTLE_MS = 1000;
const COOP_STORAGE_KEY = 'roomCoopState';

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

function sanitizeRole(rawRole, room) {
  if (room === 'ISLAND') return 'explorer';
  return ALLOWED_ROLES.has(rawRole) ? rawRole : 'explorer';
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

function createEmptyCoopState() {
  return {
    activeThemeId: null,
    activePing: null,
    activePingExpiresAt: 0,
    lastIdleAt: null,
  };
}

function expireCoopState(raw, now) {
  const base = createEmptyCoopState();
  if (!raw || typeof raw !== 'object') return { state: base, dirty: false };
  let dirty = false;

  let activeThemeId = ALLOWED_THEMES.has(raw.activeThemeId) ? raw.activeThemeId : null;
  let lastIdleAt = typeof raw.lastIdleAt === 'number' && Number.isFinite(raw.lastIdleAt) ? raw.lastIdleAt : null;
  if (activeThemeId && lastIdleAt !== null && now - lastIdleAt > THEME_IDLE_GRACE_MS) {
    activeThemeId = null;
    lastIdleAt = null;
    dirty = true;
  }

  let activePing = null;
  let activePingExpiresAt = 0;
  if (
    raw.activePing &&
    ALLOWED_PING_TARGETS.has(raw.activePing.targetKind) &&
    typeof raw.activePingExpiresAt === 'number' &&
    now <= raw.activePingExpiresAt
  ) {
    const laneRaw = raw.activePing.laneIdx;
    const laneIdx = laneRaw === 0 || laneRaw === 1 || laneRaw === 2 ? laneRaw : null;
    activePing = {
      targetKind: raw.activePing.targetKind,
      x: Math.round(clampNum(raw.activePing.x, -140, 140, 0) * 100) / 100,
      z: Math.round(clampNum(raw.activePing.z, -140, 140, 0) * 100) / 100,
      laneIdx,
      ts: Number(raw.activePing.ts) || now,
    };
    activePingExpiresAt = raw.activePingExpiresAt;
  } else if (raw.activePing) {
    dirty = true;
  }

  return {
    state: { activeThemeId, activePing, activePingExpiresAt, lastIdleAt },
    dirty,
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
  async loadCoopState(room, { clearIdle = false } = {}) {
    if (room === 'ISLAND') return createEmptyCoopState();
    const now = Date.now();
    const raw = await this.ctx.storage.get(COOP_STORAGE_KEY);
    const { state, dirty } = expireCoopState(raw, now);
    let needsWrite = dirty;
    if (clearIdle && state.lastIdleAt !== null) {
      state.lastIdleAt = null;
      needsWrite = true;
    }
    if (needsWrite) {
      if (!state.activeThemeId && !state.activePing) {
        await this.ctx.storage.delete(COOP_STORAGE_KEY);
      } else {
        await this.ctx.storage.put(COOP_STORAGE_KEY, state);
      }
    }
    return state;
  }

  async maybeMarkIdleOrClear(ws, room) {
    if (room === 'ISLAND') return;
    const now = Date.now();
    let hasOtherActive = false;
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === ws) continue;
      const otherAtt = sock.deserializeAttachment();
      if (!otherAtt || otherAtt.replaced) continue;
      if (now - (otherAtt.lastSeen || 0) <= STALE_PEER_MS) {
        hasOtherActive = true;
        break;
      }
    }
    if (hasOtherActive) return;

    const raw = await this.ctx.storage.get(COOP_STORAGE_KEY);
    if (!raw) return;
    const { state } = expireCoopState(raw, now);
    if (!state.activeThemeId && !state.activePing) {
      await this.ctx.storage.delete(COOP_STORAGE_KEY);
      return;
    }
    state.lastIdleAt = now;
    await this.ctx.storage.put(COOP_STORAGE_KEY, state);
  }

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

    let preservedName = null;
    let preservedUnicornName = null;
    let replacedExisting = false;
    for (const oldSock of sameIdSockets) {
      const oldAtt = oldSock.deserializeAttachment() || { id: selfId, room, peer: null };
      if (oldAtt.peer) {
        replacedExisting = true;
        preservedName = oldAtt.peer.name || preservedName;
        preservedUnicornName = oldAtt.peer.unicornName || preservedUnicornName;
      }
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
      frozenName: preservedName,
      frozenUnicornName: preservedUnicornName,
      lastSeen: Date.now(),
      lastHelperEventAt: 0,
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

    const coopState = await this.loadCoopState(room, { clearIdle: true });

    safeSend(server, {
      type: 'welcome',
      selfId,
      room,
      peers,
      coopState: {
        activeThemeId: coopState.activeThemeId,
        activePing: coopState.activePing,
        activePingExpiresAt: coopState.activePingExpiresAt,
      },
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(senderWs, payload) {
    const encoded = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      if (senderWs !== null && sock === senderWs) continue;
      const att = sock.deserializeAttachment();
      if (att?.replaced) continue;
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

    const now = Date.now();
    const att = ws.deserializeAttachment() || { id: crypto.randomUUID().slice(0, 8), room: 'ISLAND', peer: null };
    const room = sanitizeRoom(att.room);
    att.lastSeen = now;

    if (msg.type === 'ping') {
      ws.serializeAttachment(att);
      safeSend(ws, { type: 'pong', ts: now });
      return;
    }

    if (msg.type === 'hello') {
      const isNew = !att.peer && !att.wasReplaced;
      att.wasReplaced = false;
      const frozenName = att.frozenName || att.peer?.name || sanitizeText(msg.name, 'Explorer', 16);
      const frozenUnicornName =
        att.frozenUnicornName || att.peer?.unicornName || sanitizeText(msg.unicornName, 'Starlight', 16);
      att.frozenName = frozenName;
      att.frozenUnicornName = frozenUnicornName;

      const role = sanitizeRole(msg.role, room);
      const pose = msg.pose ? sanitizePose(msg.pose) : (att.peer?.pose || sanitizePose({}));
      const peer = {
        id: att.id,
        name: frozenName,
        unicornName: frozenUnicornName,
        role,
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
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: 'peer_emote', id: att.id, emoji });
      return;
    }

    if (msg.type === 'powerburst') {
      if (!att.peer) return;
      ws.serializeAttachment(att);
      this.broadcast(ws, { type: 'peer_powerburst', id: att.id });
      return;
    }

    // Helper-only preset co-play actions (blocked in public 'ISLAND')
    if (msg.type === 'runway_theme' || msg.type === 'coop_ping' || msg.type === 'runway_vote') {
      if (!att.peer || room === 'ISLAND' || att.peer.role !== 'helper') return;
      const lastEvt = Number(att.lastHelperEventAt) || 0;
      if (now - lastEvt < HELPER_THROTTLE_MS) {
        ws.serializeAttachment(att);
        return;
      }
      att.lastHelperEventAt = now;
      ws.serializeAttachment(att);

      if (msg.type === 'runway_vote') {
        if (!ALLOWED_VOTES.has(msg.voteId)) return;
        this.broadcast(null, { type: 'peer_vote', id: att.id, voteId: msg.voteId });
        return;
      }

      const coopState = await this.loadCoopState(room, { clearIdle: true });
      if (msg.type === 'runway_theme') {
        if (!ALLOWED_THEMES.has(msg.themeId)) return;
        coopState.activeThemeId = msg.themeId;
      } else if (msg.type === 'coop_ping') {
        if (!ALLOWED_PING_TARGETS.has(msg.targetKind)) return;
        const laneRaw = msg.laneIdx;
        const laneIdx = laneRaw === 0 || laneRaw === 1 || laneRaw === 2 ? laneRaw : null;
        coopState.activePing = {
          targetKind: msg.targetKind,
          x: Math.round(clampNum(msg.x, -140, 140, 0) * 100) / 100,
          z: Math.round(clampNum(msg.z, -140, 140, 0) * 100) / 100,
          laneIdx,
          ts: now,
        };
        coopState.activePingExpiresAt = now + PING_TTL_MS;
      }
      await this.ctx.storage.put(COOP_STORAGE_KEY, coopState);
      this.broadcast(null, {
        type: 'coop_state',
        coopState: {
          activeThemeId: coopState.activeThemeId,
          activePing: coopState.activePing,
          activePingExpiresAt: coopState.activePingExpiresAt,
        },
      });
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
    const room = sanitizeRoom(att?.room);
    if (att?.id && !att.replaced && !this.hasOtherActiveSocket(ws, att.id)) {
      this.broadcast(ws, { type: 'peer_leave', id: att.id });
    }
    if (!att?.replaced) {
      await this.maybeMarkIdleOrClear(ws, room);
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
    const room = sanitizeRoom(att?.room);
    if (att?.id && !att.replaced && !this.hasOtherActiveSocket(ws, att.id)) {
      this.broadcast(ws, { type: 'peer_leave', id: att.id });
    }
    if (!att?.replaced) {
      await this.maybeMarkIdleOrClear(ws, room);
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
