/* =====================================================================
   Unicorn Island 3D — WebSocket Multiplayer Sync Client
   Connects to Cloudflare Durable Object relay rooms (default: ISLAND).
   Exports: createMultiplayerClient(opts), normalizeRoomCode(raw)
   ===================================================================== */

const DEFAULT_RELAY_URL = 'wss://unicorn-island-mp.nimeetshah.workers.dev/ws';
const SESSION_ROOM_KEY = 'unicorn_island_active_room';
const LOCAL_ROOM_KEY = 'unicorn_island_last_room';
const ROLE_STORAGE_KEY = 'unicorn_island_mp_role';
const CLIENT_ID_KEY = 'unicorn_island_mp_client_id';

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || 'ISLAND').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'ISLAND';
}

function sanitizeClientId(raw) {
  const s = String(raw || '').trim();
  return /^[a-zA-Z0-9_-]{4,24}$/.test(s) ? s : null;
}

export function getOrCreateClientId() {
  if (typeof window === 'undefined') {
    return 'srv000000001';
  }
  try {
    const existing = sanitizeClientId(window.sessionStorage?.getItem(CLIENT_ID_KEY));
    if (existing) return existing;
  } catch {
    // ignore storage access errors
  }
  let generated = '';
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      generated = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    }
  } catch {
    // ignore
  }
  if (!generated) {
    generated = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.slice(0, 12);
  }
  try {
    window.sessionStorage?.setItem(CLIENT_ID_KEY, generated);
  } catch {
    // ignore storage access errors
  }
  return generated;
}

export function syncRoomToUrl(roomCodeOrNull) {
  if (typeof window === 'undefined' || !window.location || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (roomCodeOrNull) {
      url.searchParams.set('room', normalizeRoomCode(roomCodeOrNull));
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    // ignore
  }
}

export function persistActiveRoom(roomCode) {
  const clean = normalizeRoomCode(roomCode);
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage?.setItem(SESSION_ROOM_KEY, clean);
    } catch {
      // ignore
    }
    try {
      window.localStorage?.setItem(LOCAL_ROOM_KEY, clean);
    } catch {
      // ignore
    }
    syncRoomToUrl(clean);
  }
  return clean;
}

export function persistActiveRole(role, roomCode = null) {
  const cleanRole = roomCode === 'ISLAND' ? 'explorer' : (role === 'helper' ? 'helper' : 'explorer');
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage?.setItem(ROLE_STORAGE_KEY, cleanRole);
    } catch {
      // ignore
    }
    try {
      window.localStorage?.setItem(ROLE_STORAGE_KEY, cleanRole);
    } catch {
      // ignore
    }
  }
  return cleanRole;
}

export function getRestoredRole(roomCode = null) {
  if (roomCode === 'ISLAND') return 'explorer';
  if (typeof window === 'undefined') return 'explorer';
  try {
    const rawSession = window.sessionStorage?.getItem(ROLE_STORAGE_KEY);
    if (rawSession === 'helper' || rawSession === 'explorer') return rawSession;
  } catch {
    // ignore
  }
  try {
    const rawLocal = window.localStorage?.getItem(ROLE_STORAGE_KEY);
    if (rawLocal === 'helper' || rawLocal === 'explorer') return rawLocal;
  } catch {
    // ignore
  }
  return 'explorer';
}

export function clearPersistedRoom() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.removeItem(SESSION_ROOM_KEY);
    window.sessionStorage?.removeItem(ROLE_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage?.removeItem(LOCAL_ROOM_KEY);
    window.localStorage?.removeItem(ROLE_STORAGE_KEY);
  } catch {
    // ignore
  }
  syncRoomToUrl(null);
}

export function getRestoredRoom() {
  if (typeof window === 'undefined') return null;
  try {
    const rawUrl = new URLSearchParams(window.location?.search || '').get('room');
    if (rawUrl && String(rawUrl).trim()) {
      return { room: normalizeRoomCode(rawUrl), source: 'url' };
    }
  } catch {
    // ignore
  }
  try {
    const rawSession = window.sessionStorage?.getItem(SESSION_ROOM_KEY);
    if (rawSession && String(rawSession).trim()) {
      return { room: normalizeRoomCode(rawSession), source: 'session' };
    }
  } catch {
    // ignore
  }
  try {
    const rawLocal = window.localStorage?.getItem(LOCAL_ROOM_KEY);
    if (rawLocal && String(rawLocal).trim()) {
      return { room: normalizeRoomCode(rawLocal), source: 'local' };
    }
  } catch {
    // ignore
  }
  return null;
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
  onCoopState,
  onPeerVote,
  onPeerLeave,
  onStatusChange,
} = {}) {
  const relayBase = resolveRelayUrl();
  const clientId = getOrCreateClientId();

  let ws = null;
  let state = 'offline'; // 'offline' | 'connecting' | 'online'
  let room = null;
  let role = 'explorer';
  let coopState = { activeThemeId: null, activePing: null, activePingExpiresAt: 0 };
  let selfId = null;
  let wantsConnected = false;
  let isUnloading = false;
  let reconnectTimer = null;
  let reconnectAttempt = 0;
  let pingTimer = null;
  let sendAccum = 0;
  let lastHeartbeatMs = 0;
  let lastSentPose = null;
  const peersMap = new Map();

  function handleUnload() {
    isUnloading = true;
    clearTimers();
    if (ws) {
      try {
        ws.close(1000, 'page_unload');
      } catch {
        // ignore
      }
    }
  }

  function handlePageShow(ev) {
    if (ev?.persisted) {
      isUnloading = false;
      if (wantsConnected && room && (!ws || ws.readyState !== WebSocket.OPEN)) {
        openSocket(room);
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pageshow', handlePageShow);
  }

  function getStatus() {
    return {
      state,
      room,
      role,
      coopState,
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
      clientId,
      role: room === 'ISLAND' ? 'explorer' : role,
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
    const socket = new WebSocket(
      `${relayBase}${sep}room=${encodeURIComponent(targetRoom)}&clientId=${encodeURIComponent(clientId)}`
    );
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
        if (room === 'ISLAND') role = 'explorer';
        coopState = msg.coopState && typeof msg.coopState === 'object'
          ? {
              activeThemeId: msg.coopState.activeThemeId || null,
              activePing: msg.coopState.activePing || null,
              activePingExpiresAt: Number(msg.coopState.activePingExpiresAt) || 0,
            }
          : { activeThemeId: null, activePing: null, activePingExpiresAt: 0 };
        state = 'online';
        clearPeersAndNotify();
        const incoming = Array.isArray(msg.peers) ? msg.peers : [];
        for (const p of incoming) {
          if (!p?.id || p.id === selfId) continue;
          peersMap.set(p.id, p);
          onPeerJoin?.(p);
        }
        onCoopState?.(coopState);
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
        onPeerEmote?.(msg.id, msg.emoji);
      } else if (msg.type === 'peer_powerburst' && msg.id && msg.id !== selfId) {
        onPeerPowerBurst?.(msg.id);
      } else if (msg.type === 'coop_state' && msg.coopState) {
        coopState = {
          activeThemeId: msg.coopState.activeThemeId || null,
          activePing: msg.coopState.activePing || null,
          activePingExpiresAt: Number(msg.coopState.activePingExpiresAt) || 0,
        };
        onCoopState?.(coopState);
        emitStatus();
      } else if (msg.type === 'peer_vote' && msg.voteId) {
        onPeerVote?.(msg.id, msg.voteId);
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
      if (isUnloading) return;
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

  function connect(roomCode = 'ISLAND', requestedRole = null) {
    const clean = persistActiveRoom(roomCode);
    const resolvedRole =
      requestedRole === 'helper' || requestedRole === 'explorer'
        ? requestedRole
        : getRestoredRole(clean);
    role = persistActiveRole(resolvedRole, clean);
    wantsConnected = true;
    isUnloading = false;
    reconnectAttempt = 0;
    openSocket(clean);
    return clean;
  }

  function disconnect() {
    wantsConnected = false;
    isUnloading = false;
    reconnectAttempt = 0;
    clearPersistedRoom();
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
    role = 'explorer';
    coopState = { activeThemeId: null, activePing: null, activePingExpiresAt: 0 };
    selfId = null;
    lastSentPose = null;
    emitStatus();
  }

  function sendProfileUpdate() {
    if (state === 'online') {
      sendHello();
    }
  }

  function sendEmote(emoji) {
    if (state !== 'online') return false;
    return sendJson({ type: 'emote', emoji });
  }

  function sendRunwayTheme(themeId) {
    if (state !== 'online' || room === 'ISLAND' || role !== 'helper') return false;
    return sendJson({ type: 'runway_theme', themeId });
  }

  function sendCoopPing({ targetKind, x, z, laneIdx = null } = {}) {
    if (state !== 'online' || room === 'ISLAND' || role !== 'helper') return false;
    return sendJson({ type: 'coop_ping', targetKind, x, z, laneIdx });
  }

  function sendRunwayVote(voteId) {
    if (state !== 'online' || room === 'ISLAND' || role !== 'helper') return false;
    return sendJson({ type: 'runway_vote', voteId });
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
    sendRunwayTheme,
    sendCoopPing,
    sendRunwayVote,
    sendPowerBurst,
    getStatus,
    tick,
  };
}
