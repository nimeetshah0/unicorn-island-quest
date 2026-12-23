/* =====================================================================
   Unicorn Island 3D — WebSocket Multiplayer Sync Client
   Connects to Cloudflare Durable Object relay rooms (default: ISLAND).
   Exports: createMultiplayerClient(opts), normalizeRoomCode(raw)
   ===================================================================== */

const DEFAULT_RELAY_URL = 'wss://unicorn-island-mp.nimeetshah.workers.dev/ws';

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || 'ISLAND').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'ISLAND';
}

function resolveRelayUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const override = params.get('mpServer');
    if (override && /^wss?:\/\//i.test(override)) return override;
  } catch {
    // ignore
  }
  return DEFAULT_RELAY_URL;
}

export function createMultiplayerClient({
  getLocalProfile,
  getLocalPose,
  onPeerJoin,
  onPeerUpdate,
  onPeerState,
  onPeerEmote,
  onPeerPowerBurst,
  onPeerLeave,
  onStatusChange,
} = {}) {
  const relayBase = resolveRelayUrl();

  let ws = null;
  let state = 'offline'; // 'offline' | 'connecting' | 'online'
  let room = null;
  let selfId = null;
  let wantsConnected = false;
  let reconnectTimer = null;
  let reconnectAttempt = 0;
  let pingTimer = null;
  let sendAccum = 0;
  let lastHeartbeatMs = 0;
  let lastSentPose = null;
  const peersMap = new Map();

  function getStatus() {
    return {
      state,
      room,
      selfId,
      peerCount: peersMap.size,
      peers: [...peersMap.values()],
    };
  }

  function emitStatus() {
    onStatusChange?.(getStatus());
  }

  function clearTimers() {
    if (reconnectTimer) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (pingTimer) {
      window.clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function sendJson(obj) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  function sendHello() {
    const profile = getLocalProfile?.() || {};
    const pose = getLocalPose?.() || {};
    sendJson({
      type: 'hello',
      name: profile.name || 'Explorer',
      unicornName: profile.unicornName || 'Starlight',
      bondLevel: profile.bondLevel || 1,
      appearance: profile.appearance || {},
      pose,
    });
  }

  function scheduleReconnect() {
    if (!wantsConnected || !room) return;
    const delays = [1200, 2400, 5000, 10000];
    const wait = delays[Math.min(reconnectAttempt, delays.length - 1)];
    reconnectAttempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      if (wantsConnected && room) openSocket(room);
    }, wait);
  }

  function clearPeersAndNotify() {
    for (const id of peersMap.keys()) {
      onPeerLeave?.(id);
    }
    peersMap.clear();
  }

  function openSocket(targetRoom) {
    clearTimers();
    if (ws) {
      try {
        ws.onclose = null;
        ws.onerror = null;
        ws.close();
      } catch {
        // ignore
      }
      ws = null;
    }

    state = 'connecting';
    room = targetRoom;
    emitStatus();

    const sep = relayBase.includes('?') ? '&' : '?';
    const socket = new WebSocket(`${relayBase}${sep}room=${encodeURIComponent(targetRoom)}`);
    ws = socket;

    socket.addEventListener('open', () => {
      if (ws !== socket) return;
      reconnectAttempt = 0;
      lastSentPose = null;
      sendHello();
      pingTimer = window.setInterval(() => {
        sendJson({ type: 'ping' });
      }, 20000);
    });

    socket.addEventListener('message', (ev) => {
      if (ws !== socket || typeof ev.data !== 'string') return;
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'welcome') {
        selfId = msg.selfId || null;
        room = msg.room || targetRoom;
        state = 'online';
        clearPeersAndNotify();
        const incoming = Array.isArray(msg.peers) ? msg.peers : [];
        for (const p of incoming) {
          if (!p?.id || p.id === selfId) continue;
          peersMap.set(p.id, p);
          onPeerJoin?.(p);
        }
        emitStatus();
      } else if (msg.type === 'peer_join' && msg.peer?.id && msg.peer.id !== selfId) {
        peersMap.set(msg.peer.id, msg.peer);
        onPeerJoin?.(msg.peer);
        emitStatus();
      } else if (msg.type === 'peer_update' && msg.peer?.id && msg.peer.id !== selfId) {
        peersMap.set(msg.peer.id, msg.peer);
        onPeerUpdate?.(msg.peer);
        emitStatus();
      } else if (msg.type === 'peer_state' && msg.id && msg.id !== selfId) {
        const existing = peersMap.get(msg.id);
        if (existing) existing.pose = msg.pose;
        onPeerState?.(msg.id, msg.pose);
      } else if (msg.type === 'peer_emote' && msg.id && msg.id !== selfId) {
        onPeerEmote?.(msg.id, msg.emoji, msg.text || '');
      } else if (msg.type === 'peer_powerburst' && msg.id && msg.id !== selfId) {
        onPeerPowerBurst?.(msg.id);
      } else if (msg.type === 'peer_leave' && msg.id) {
        if (peersMap.delete(msg.id)) {
          onPeerLeave?.(msg.id);
          emitStatus();
        }
      }
    });

    socket.addEventListener('close', () => {
      if (ws !== socket) return;
      ws = null;
      if (pingTimer) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
      clearPeersAndNotify();
      if (wantsConnected) {
        state = 'connecting';
        emitStatus();
        scheduleReconnect();
      } else {
        state = 'offline';
        room = null;
        selfId = null;
        emitStatus();
      }
    });

    socket.addEventListener('error', () => {
      // close event handles reconnect
    });
  }

  function connect(roomCode = 'ISLAND') {
    const clean = normalizeRoomCode(roomCode);
    wantsConnected = true;
    reconnectAttempt = 0;
    openSocket(clean);
    return clean;
  }

  function disconnect() {
    wantsConnected = false;
    reconnectAttempt = 0;
    clearTimers();
    if (ws) {
      const old = ws;
      ws = null;
      try {
        old.onclose = null;
        old.onerror = null;
        old.close(1000, 'user_left');
      } catch {
        // ignore
      }
    }
    clearPeersAndNotify();
    state = 'offline';
    room = null;
    selfId = null;
    lastSentPose = null;
    emitStatus();
  }

  function sendProfileUpdate() {
    if (state === 'online') {
      sendHello();
    }
  }

  function sendEmote(emoji, text = '') {
    if (state !== 'online') return false;
    return sendJson({ type: 'emote', emoji, text });
  }

  function sendPowerBurst() {
    if (state !== 'online') return false;
    return sendJson({ type: 'powerburst' });
  }

  function tick(dt) {
    if (state !== 'online' || !ws || ws.readyState !== WebSocket.OPEN) return;
    sendAccum += Math.min(0.1, Math.max(0, dt || 0.016));
    if (sendAccum < 0.1) return; // 10 Hz cap
    sendAccum = 0;

    const pose = getLocalPose?.();
    if (!pose?.pos) return;
    const nowMs = Date.now();
    const changed =
      !lastSentPose ||
      Math.hypot(pose.pos.x - lastSentPose.pos.x, pose.pos.z - lastSentPose.pos.z) > 0.04 ||
      Math.abs((pose.pos.y || 0) - (lastSentPose.pos.y || 0)) > 0.04 ||
      Math.abs((pose.yaw || 0) - (lastSentPose.yaw || 0)) > 0.04 ||
      Boolean(pose.riding) !== Boolean(lastSentPose.riding) ||
      Boolean(pose.moving) !== Boolean(lastSentPose.moving) ||
      pose.anim !== lastSentPose.anim ||
      Boolean(pose.grounded) !== Boolean(lastSentPose.grounded);

    if (changed || nowMs - lastHeartbeatMs > 2500) {
      lastHeartbeatMs = nowMs;
      lastSentPose = {
        pos: { x: pose.pos.x, y: pose.pos.y, z: pose.pos.z },
        yaw: pose.yaw,
        riding: pose.riding,
        moving: pose.moving,
        anim: pose.anim,
        grounded: pose.grounded,
      };
      sendJson({
        type: 'state',
        ...pose,
      });
    }
  }

  return {
    connect,
    disconnect,
    sendProfileUpdate,
    sendEmote,
    sendPowerBurst,
    getStatus,
    tick,
  };
}
