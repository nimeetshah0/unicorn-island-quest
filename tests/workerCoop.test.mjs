import test from 'node:test';
import assert from 'node:assert/strict';
import { IslandRoom } from '../workers/multiplayer-relay/worker.js';

function createMockSocket() {
  let attachment = null;
  const sent = [];
  let closed = false;
  return {
    sent,
    get closed() { return closed; },
    serializeAttachment(obj) { attachment = JSON.parse(JSON.stringify(obj)); },
    deserializeAttachment() { return attachment ? JSON.parse(JSON.stringify(attachment)) : null; },
    send(raw) { sent.push(JSON.parse(raw)); },
    close() { closed = true; },
  };
}

function createMockRoom() {
  const storageMap = new Map();
  const sockets = [];
  const ctx = {
    storage: {
      async get(k) { return storageMap.has(k) ? JSON.parse(JSON.stringify(storageMap.get(k))) : undefined; },
      async put(k, v) { storageMap.set(k, JSON.parse(JSON.stringify(v))); },
      async delete(k) { storageMap.delete(k); },
    },
    getWebSockets() { return sockets; },
    acceptWebSocket(s) { sockets.push(s); },
  };
  const room = new IslandRoom(ctx, {});
  return { room, ctx, sockets, storageMap };
}

function seedSocket(sockets, { id, roomName, role = 'explorer', name = 'Explorer', unicornName = 'Starlight', lastSeen = Date.now(), lastHelperEventAt = 0, frozenName = null, frozenUnicornName = null }) {
  const sock = createMockSocket();
  sock.serializeAttachment({
    id,
    room: roomName,
    peer: {
      id,
      name: frozenName || name,
      unicornName: frozenUnicornName || unicornName,
      role: roomName === 'ISLAND' ? 'explorer' : role,
      bondLevel: 1,
      appearance: {},
      pose: { pos: { x: 0, y: 1.2, z: 4.5 }, yaw: 0, riding: false, moving: false, speedRatio: 0, anim: 'idle', grounded: true, ts: lastSeen },
    },
    frozenName: frozenName || name,
    frozenUnicornName: frozenUnicornName || unicornName,
    lastSeen,
    lastHelperEventAt,
    replaced: false,
    wasReplaced: false,
  });
  sockets.push(sock);
  return sock;
}

test('emote strips msg.text completely and emits allowlisted emoji only', async () => {
  const { room, sockets } = createMockRoom();
  const s1 = seedSocket(sockets, { id: 'p1_test', roomName: 'STAR42' });
  const s2 = seedSocket(sockets, { id: 'p2_test', roomName: 'STAR42' });

  await room.webSocketMessage(s1, JSON.stringify({ type: 'emote', emoji: '🦄', text: 'secret free text!' }));
  assert.equal(s2.sent.length, 1);
  assert.deepEqual(s2.sent[0], { type: 'peer_emote', id: 'p1_test', emoji: '🦄' });
  assert.equal('text' in s2.sent[0], false);
});

test('public ISLAND room blocks helper actions and forces role=explorer', async () => {
  const { room, sockets, storageMap } = createMockRoom();
  const s1 = seedSocket(sockets, { id: 'pub_1', roomName: 'ISLAND', role: 'helper' });
  const s2 = seedSocket(sockets, { id: 'pub_2', roomName: 'ISLAND', role: 'explorer' });

  await room.webSocketMessage(s1, JSON.stringify({ type: 'hello', role: 'helper', name: 'Renamed' }));
  assert.equal(s1.deserializeAttachment().peer.role, 'explorer');
  assert.equal(s1.deserializeAttachment().peer.name, 'Explorer'); // frozen!

  await room.webSocketMessage(s1, JSON.stringify({ type: 'runway_theme', themeId: 'aurora_royalty' }));
  await room.webSocketMessage(s1, JSON.stringify({ type: 'runway_vote', voteId: 'star' }));
  await room.webSocketMessage(s1, JSON.stringify({ type: 'coop_ping', targetKind: 'gate', x: 5, z: 5, laneIdx: 1 }));
  assert.equal(storageMap.size, 0);
  assert.equal(s2.sent.filter((m) => m.type === 'coop_state' || m.type === 'peer_vote').length, 0);
});

test('private room helper actions persist roomCoopState, broadcast to all, throttle at 1000ms, and vote is ephemeral', async () => {
  const { room, sockets, storageMap } = createMockRoom();
  const helper = seedSocket(sockets, { id: 'hlp_1', roomName: 'STAR42', role: 'helper', lastHelperEventAt: 0 });
  const child = seedSocket(sockets, { id: 'kid_1', roomName: 'STAR42', role: 'explorer' });

  await room.webSocketMessage(helper, JSON.stringify({ type: 'runway_theme', themeId: 'aurora_royalty' }));
  assert.equal(storageMap.get('roomCoopState').activeThemeId, 'aurora_royalty');
  // broadcast(null, ...) delivers authoritative coop_state to both helper and child
  assert.equal(helper.sent.at(-1).type, 'coop_state');
  assert.equal(child.sent.at(-1).coopState.activeThemeId, 'aurora_royalty');

  // Immediate second helper action within 1000 ms is silently dropped
  await room.webSocketMessage(helper, JSON.stringify({ type: 'runway_theme', themeId: 'cozy_cabin' }));
  assert.equal(storageMap.get('roomCoopState').activeThemeId, 'aurora_royalty');

  // Advance helper throttle timestamp past 1000 ms
  const hAtt = helper.deserializeAttachment();
  hAtt.lastHelperEventAt = Date.now() - 1500;
  helper.serializeAttachment(hAtt);

  await room.webSocketMessage(helper, JSON.stringify({ type: 'coop_ping', targetKind: 'gate', x: 999, z: -999, laneIdx: 2 }));
  const ping = storageMap.get('roomCoopState').activePing;
  assert.equal(ping.x, 140);
  assert.equal(ping.z, -140);
  assert.equal(ping.laneIdx, 2);

  hAtt.lastHelperEventAt = Date.now() - 1500;
  helper.serializeAttachment(hAtt);

  await room.webSocketMessage(helper, JSON.stringify({ type: 'runway_vote', voteId: 'crown' }));
  assert.deepEqual(child.sent.at(-1), { type: 'peer_vote', id: 'hlp_1', voteId: 'crown' });
  assert.equal('recentVotes' in storageMap.get('roomCoopState'), false);
});

test('webSocketError stamps lastIdleAt and loadCoopState expires stale themes after 10-min grace window', async () => {
  const { room, sockets, storageMap } = createMockRoom();
  const helper = seedSocket(sockets, { id: 'hlp_2', roomName: 'STAR42', role: 'helper', lastHelperEventAt: 0 });

  await room.webSocketMessage(helper, JSON.stringify({ type: 'runway_theme', themeId: 'sunny_blossom' }));
  await room.webSocketError(helper);
  const saved = storageMap.get('roomCoopState');
  assert.equal(typeof saved.lastIdleAt, 'number');

  // Simulate 11 minutes idle
  saved.lastIdleAt = Date.now() - 11 * 60 * 1000;
  storageMap.set('roomCoopState', saved);

  const loaded = await room.loadCoopState('STAR42', { clearIdle: true });
  assert.equal(loaded.activeThemeId, null);
  assert.equal(storageMap.has('roomCoopState'), false);
});
