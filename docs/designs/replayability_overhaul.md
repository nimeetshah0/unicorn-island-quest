# Unicorn Island 3D Replayability Overhaul

*   **Author:** Nimeet Shah
*   **Status:** Proposed
*   **Date:** 2026-12-24

--------------------------------------------------------------------------------

## Overview

Unicorn Island 3D currently sends a 7-year-old player through a one-shot 8-chapter island tour where progression gates pause movement and open static multiple-choice `<dialog>` popups (`src/ui/questModal.js`). After one session of novelty, the player stopped returning.

This design replaces mandatory quiz popups with one repeatable **"Festival Day" loop**, delivered in two shippable slices:

*   **Slice 1 (Diegetic 3D Learning & Safe Co-Play):** Weave all 6 British Columbia (BC) Grade 2/3 subjects (`math`, `word`, `science`, `world`, `adst`, `artsPhe`) into movement-based 3D answer arches, stepping pads, and stationary Clue Pedestals paired with a non-blocking top prompt banner. Completions write through `src/state/gameState.js` into the existing Grown-Ups progress views (`src/ui/parentCorner.js` and `src/ui/curriculumAtlas.js`). On `workers/multiplayer-relay/worker.js`, strip the free-text `emote.text` channel, freeze display names after initial `hello`, add preset-only private-room adult helper events (`coop_ping`, `runway_theme`, `runway_vote`), and add a 1-tap **Narration Mute** toggle for playing while talking on a separate FaceTime device.
*   **Slice 2 (Multi-Unicorn Herd & Runway Finale):** Keep root save fields canonical for the active unicorn and add a `parkedStables[]` array holding up to 4 inactive unicorns across the circular stable (distance-culled and frozen on older iPads), plus a Sanctuary Plaza Dress-to-Impress runway finale that replaces the Slice 1 Rainbow Wellness Glade `artsPhe` station as the primary daily `artsPhe` stamp.

Voice calls with an adult family member run on a separate FaceTime device, so same-device Picture-in-Picture (PiP) RAM and audio-session engineering are excluded from scope. Older-iPadOS Safari budgets detailed under `## Non-Functional Requirements` remain required.

## The Problem

A 7-year-old player enjoyed caring for her unicorn, exploring the 3D world, and answering some questions during her first visit, then stopped playing once the initial novelty faded. Her daily habit is solo Roblox (with chat blocked) for about an hour a day across three genres: horse riding games, obstacle courses (obbys), and Dress to Impress. She also asked to play Unicorn Island live with a remote adult family member.

Five structural gaps explain the drop-off:

1.  **Quiz modals break movement momentum:** Pausing the 3D world to display a static multiple-choice dialog turns exploration and riding into a static quiz interruption.
2.  **One-shot tour with nothing waiting tomorrow:** After seeing the cabin, stable, shrines, and mini-games once, the island has no repeatable daily cycle or visible herd growth to pull her back.
3.  **Single-unicorn stable with 4 empty stalls:** The circular stable has 5 stalls, yet save state tracks only one unicorn, leaving no visible herd-raising progression across days. (Existing 4-bar care thresholds remain unchanged in this overhaul.)
4.  **Empty co-play roles:** Two people can stand in the same `IslandRoom` map, but an adult has no voice-friendly helper actions (scouting, calling themes, or sending runway feedback stickers), and `emote.text` allows up to 24 characters of arbitrary free text.
5.  **Audio clash during remote calls:** Built-in `speechSynthesis` narration cannot be muted separately from sound effects when a family member talks over FaceTime on a separate device.

Moving all 6 BC Grade 2/3 subjects into in-world 3D challenges preserves curriculum tracking while removing blocking quiz popups.

## Goals

*   **Cover all 6 BC Grade 2/3 subjects once per session inside 3D play (Slice 1):** Every session stamp card covers `math`, `word`, `science`, `world`, `adst`, and `artsPhe` as movement-based 3D challenges without requiring blocking `<dialog>` popups. Slice 1 places a dedicated `artsPhe` pad/pedestal station at Rainbow Wellness Glade; Slice 2 replaces it as the primary daily `artsPhe` stamp with the Sanctuary Plaza Runway while leaving Glade open for free-roam practice.
*   **Target 30–60 minute repeat sessions (solo or co-play):** Evaluated via parent observation after Slice 1 and Slice 2 rollout. Deliver 60–90 second micro-goals with visual, audio, and bounce feedback; wrong answers apply a backward impulse and hint banner instead of blocking error modals or losing progress.
*   **Preserve parent tracking accuracy:** Route every completed 3D challenge through the same `state.stats`, `state.topicStats`, and `seenPrompts` fields read by the `src/ui/parentCorner.js` 6-pillar summary and `src/ui/curriculumAtlas.js` 31-topic passport, keeping Grade 2 and Grade 3 difficulty selection intact.
*   **Enable asymmetric private-room remote co-play with zero live free-text chat:** Give a remote adult active helper actions (Theme Caller, Scout Beacon, 3-sticker Judge, off-device Read-Aloud Narrator) over `IslandRoom` using preset-only IDs and allowlisted emoji while stripping `msg.text` from `workers/multiplayer-relay/worker.js` and all client emote emitters. Join-time 16-character sanitized display names remain allowed on initial `hello` and are frozen against live updates.
*   **Stay within older-iPadOS Safari budgets:** Reuse the 5 existing Blender GLBs (`public/models/*.glb`) and `src/data/catalog.js` tints/accessories inside one persistent WebGL scene, add `webglcontextlost` / `webglcontextrestored` recovery with a 4-second reload fallback, and keep a 1-tap Narration Mute toggle independent of sound effects.
*   **Ship in two backward-compatible slices:** Deliver Slice 1 before Slice 2, preserving existing `unicorn_academy_3d_v1` saves through backward-compatible default migration.

## Non-Goals

*   Building three disconnected Roblox-style hubs (separate Obby, Dress-to-Impress, and Stable Tycoon menus, currencies, or WebGL scenes).
*   Same-device FaceTime Picture-in-Picture (PiP) RAM or iOS audio-session engineering (deferred because FaceTime runs on a separate device).
*   Live free-text chat, in-browser voice chat, user accounts, or persistent backend databases.
*   Authoring new high-poly Blender GLB models or loading extra high-resolution texture packs.
*   Paid randomness, real-money stores, or streak-loss timers.
*   Replacing `src/ui/parentCorner.js` / `src/ui/curriculumAtlas.js` or reducing BC Grade 2/3 curriculum coverage.
*   Changing existing unicorn care-meter decay rates (`tickCareDecay`, `drainCareForActivity`) or the 4-bar Bond Level Up care threshold (`>= 60` plus 4-action checklist in `getBondLevel()`).

## Open Questions

None currently open.

## Critical User Journeys (CUJs)

### CUJ 1: Solo 6-Subject Festival Day Session on an Older iPad

*   **Given**: The player opens Unicorn Island on an older iPadOS Safari (`?ipadSafe=1` / `lowPowerTier`) with onboarding complete and no adult in her room.
*   **When**: She starts Festival Day and rides through the 6 distinct subject stations (kinetic 3D answer arches for short-option prompts, stationary Clue Pedestals with floor pads for story/sentence prompts, and the Slice 1 Rainbow Wellness Glade `artsPhe` challenge).
*   **Then**: Each station displays a non-blocking top prompt banner and 2–3 in-world 3D answer choices without pausing the game with a quiz popup. Completing all 6 stamps fills her daily card, awards gems and cosmetics, updates `state.stats` and `state.topicStats`, and avoids planned WebGL context reloads.

### CUJ 2: Recovery on a Wrong Answer

*   **Given**: The player is galloping toward a 3-lane Math gate or stepping across a Science pad layout.
*   **When**: She rides through an incorrect gate or steps on an incorrect pad.
*   **Then**: Her unicorn bounces back, plays a sparkle effect, and updates the top banner with a hint; no modal dialog opens, no gems or streak items are deducted, and she can immediately steer into another lane and keep playing.

### CUJ 3: Remote Asymmetric Adult + Child Co-Play (Voice on Separate Device)

*   **Given**: The child and a remote adult join the same private `IslandRoom` code on separate devices while talking over FaceTime on a separate phone or tablet.
*   **When**: The child toggles **Narration Mute** ON (keeping chime sound effects ON), and the adult joins as `Adult Helper` to drop a `coop_ping` beacon on a lane/gate, pick a `runway_theme`, or send a preset `runway_vote` sticker (`🌟`, `💖`, `👑`).
*   **Then**: Built-in speech does not talk over the adult's voice, the beacon, theme badge, and floating preset stickers appear live in the child's 3D world, no live free-text message can be sent through `IslandRoom`, and the child still chooses and crosses the curriculum answers herself.

### CUJ 4: Parent Curriculum Audit in Grown-Ups Corner

*   **Given**: The child finished one or more 3D Festival Day stations in Slice 1 (or Slice 2).
*   **When**: A parent opens the Grown-Ups Corner (`src/ui/parentCorner.js`) and launches the 31-topic passport (`src/ui/curriculumAtlas.js`).
*   **Then**: The 6-pillar summary, 31-topic mastery passport, per-subject counts, and Grade 2 / Grade 3 stats update using the same fields (`state.stats`, `state.topicStats`, `seenPrompts`) as `questModal.js`.

### CUJ 5 (Slice 2): Multi-Unicorn Stable Raising & Dress-to-Impress Runway Finale

*   **Given**: The player owns an existing `unicorn_academy_3d_v1` save and has earned daily stamps.
*   **When**: She upgrades into Slice 2, parks or swaps between up to 5 unicorns in the circular stable stalls, styles the active unicorn for the active runway theme, and walks the Sanctuary Plaza Dress-to-Impress runway hitting 3 trot/jump/pose beats.
*   **Then**: Her original unicorn stays intact in Stall 1 with its name, appearance, and care preserved; parked unicorns incur 0 draw calls outside the 20–24 m hysteresis boundary and freeze animations/shadows inside the barn; the runway triggers celebration lights and preset stickers (from `Comet` in solo mode or the adult in co-play mode); and there are zero unplanned WebGL context reloads.

## Existing System Context & Glossary

| Term / Asset | Definition / Repository Location |
| --- | --- |
| `BC` | British Columbia (Canada) Grade 2 & Grade 3 curriculum across 6 pillars and 31 units (`src/data/curriculum.js`). |
| `adst` | Applied Design, Skills, and Technologies pillar (design cycle, strong structures, coding loops, digital safety). |
| `artsPhe` | Arts Education, Physical & Health Education, and Career Education pillar. |
| `Pip` / `Comet` | `Pip` (Pip the Fairy) is the in-world 3D guide sprite. `Comet` is the NPC rival/companion unicorn defined in `src/world/miniGames.js`. |
| 5 Blender GLBs | `public/models/`: `unicorn.glb`, `rider_avatar.glb`, `cedar_cabin.glb`, `unicorn_stable.glb`, `world_props.glb`. |
| 5 Mini-Games | `src/world/miniGames.js`: `race` (Unicorn Race), `hoops` (Sky-Hoops), `stars` (Star Catch), `melody` (Melody Steps), `flowers` (Flower Quest). |
| Existing `BIOMES` Zones | `src/data/catalog.js`: `sanctuary` `{0, 0}`, `meadow` `{-54, 34}`, `woods` `{56, 28}`, `glacier` `{-44, -62}`, `summit` `{44, -64}`, `tinker` `{-68, -14}`, `glade` `{68, -16}`. |
| Save Schema & Tracking | `unicorn_academy_3d_v1` in `localStorage` (`src/state/gameState.js`): `stats` (per-pillar solved counts), `topicStats` (per-unit solved counts; mastered at `>= 3`), `questsCompleted`, `seenPrompts` (400-entry LRU deduplication ring). `src/ui/parentCorner.js` renders the 6-pillar summary and opens `src/ui/curriculumAtlas.js` for the full 31-topic passport. |
| Bond Missions & Shrines | `completeBondMission()` advances `bondLevel` (`1..7`) after multi-step BC quizzes. `markShrineCleared(biomeId, 10)` awards a one-time `10`-gem first-clear bonus per shrine. |
| `?ipadSafe=1` / `lowPowerTier` | Older-iPadOS Safari capability profile in `src/utils/device.js`: `maxPixelRatio: 1.0`, `antialias: false`, `usePhysicalMaterials: false`, `usePlanarWater: false`, `shadowMapSize: 512`. |
| `ALLOWED_EMOTES` | Server allowlist in `workers/multiplayer-relay/worker.js`: `['👋', '❤️', '🦄', '✨', '🏁', '🌸']`. |

## Technical Plan (Architecture)

The overhaul introduces one repeatable **"Festival Day" loop** inside the existing single-scene Three.js world without adding code to `src/world/biomes.js` (already 4,123 lines). New 3D mechanics live in focused world modules, pure curriculum and festival rules live in headless state modules testable under Node, and remote co-play extends the existing `IslandRoom` Durable Object.

### System Data Flow

```text
  src/data/curriculum.js (31 BC topics, CURRICULUM_PILLARS, seenPrompts LRU)
        |
        | classifyPresentationMode() -> prepareDiegeticQuest()
        v
  src/state/festivalLoop.js (daily 6-subject card + BIOMES station anchors)
        |
        +------------------------------+------------------------------+
        | (kinetic: short options)     | (pedestal: story/sentences)  | (Slice 2 finale)
        v                              v                              v
  src/world/obbyGates.js         src/world/cluePedestals.js     src/world/runwayShow.js
  (1 pooled 3-arch assembly;     (1 pooled pedestal + 3 pads;   (Sanctuary Plaza strip +
   exported miniGames waypoints)  reuses createPillSign/SafePBR) 3 trot/jump/pose beats)
        |                              |                              |
        +--------------+---------------+                              |
                       | (HUD prompt & hint; sibling #diegetic-banner-root)
                       v                                              |
          src/ui/diegeticPromptBanner.js  <-- narrationMuted --> src/audio/sound.js
                       |                      (src/ui/hud.js)    (chimes on; speech off)
                       | (completeDiegeticChallenge)                  | (recordFestivalStamp)
                       +----------------------------------------------+
                       v
          src/state/gameState.js  (unicorn_academy_3d_v1: stats, topicStats,
                       |           seenPrompts, sessionFestival, narrationMuted;
                       |           Slice 2: activeStallIndex + parkedStables[0..4])
                       +-----------------------------+
                       |                             |
                       v                             v
          src/ui/parentCorner.js        src/world/stableSlots.js (Slice 2:
          -> curriculumAtlas.js          reads biomes.stableInfo; frozen stalls
             (31-topic passport)         culled outside 20-24 m hysteresis)

  Lifecycle: src/world/sceneManager.js (webglcontextlost/restored) -> src/main.js

  Remote Co-Play Path (Private Rooms for Helper Role; Zero Live Free-Text Chat):
  src/ui/multiplayerModal.js (role picker) + src/ui/hud.js (quick emotes)
        -> src/ui/helperPad.js (#helper-pad-root, private rooms only)
        -> src/net/multiplayerClient.js (emote | coop_ping | runway_theme | runway_vote)
        -> workers/multiplayer-relay/worker.js (IslandRoom DO + ctx.storage 'roomCoopState')
        -> welcome / coop_state / peer_emote / peer_vote
        -> Explorer client (theme badge, 3D beacon, EMOTE_LABELS bubble, floating stickers)
```

### Slice 1 Architecture: Diegetic 3D Learning, Unified Scoring & Safe Co-Play

#### 1. Curriculum Split-Routing (`src/data/curriculum.js`)
`curriculum.js` keeps all 31 BC Grade 2/3 topics and `seenPrompts` LRU deduplication intact and routes each generated quest into one of two layouts:

*   Classification runs **before** option trimming so the routing decision is deterministic across runs. Option lengths are coerced to strings so numeric Math answers classify safely.
*   Story units, long prompts, long options, and items containing positional meta-options (such as `"All of the above"` or `"Both A and B"`) route to `'pedestal'` with all options preserved.
*   Short-option units route to `'kinetic'`, keeping 2–3 option items as-is and trimming 4+ option items to the target answer plus random distractors without mutating `quest.options`.

#### 2. Festival Day Coordinator (`src/state/festivalLoop.js`)
A pure, Three.js-free module managing the repeatable daily 6-subject card persisted in `state.sessionFestival`, deriving pillar labels, emojis, and colours directly from `CURRICULUM_PILLARS` rather than duplicating them:

*   **Local-date reset:** Keyed by local calendar date so a fresh 6-stamp card appears each play day without streak-loss resets when a day is skipped.
*   **Distinct landmark per pillar:**
    *   `math`: Kinetic 3-lane answer arches on exported `race` / `hoops` waypoints (`meadow` anchor).
    *   `word`: Kinetic clue arches for short phonics/affix/grammar units; Clue Pedestal for `ela_stories` and long prompts (`woods` anchor).
    *   `science`: Kinetic stepping/arch choices for short units; Clue Pedestal for longer biodiversity/watershed items (`glacier` anchor).
    *   `world`: Kinetic landmark/compass arches for regions/innovations; Clue Pedestal for citizenship and First Peoples living-culture items (`summit` anchor).
    *   `adst`: Sequence/pattern pads at `MELODY_CENTER` for short coding/structures units; Clue Pedestal for longer design-cycle scenarios (`tinker` anchor).
    *   `artsPhe`: Dedicated temporary Slice 1 pad/pedestal station at Rainbow Wellness Glade (`glade` anchor, independent of `adst` / `MELODY_CENTER`). In Slice 2, the Sanctuary Plaza Runway replaces Glade as the primary daily `artsPhe` stamp station while Glade remains open for free-roam practice.
*   **Pip guidance:** Completing any station stamps its subject immediately; Pip the Fairy guides toward the next unstamped subject while keeping free roaming open.

#### 3. Single Pooled 3D Stations & Non-Blocking Prompt Banner
*   **Single-session 6-subject access:** Because locked `BIOMES` gates deflect fresh players (`woods`/`tinker`, `glacier`/`glade`, `summit`), `resolveStationAnchor(subjectId, unlockedBiomes)` runs unlocked subjects at their home biome anchor and temporarily places locked subjects' active pooled station at the open Festival Clearing (`{ x: -16, z: 18, yaw: 0.4 }`) without opening locked biome gates prematurely.
*   **Single active pooled assemblies:** `src/world/obbyGates.js` maintains **one active pooled 3-arch assembly** and `src/world/cluePedestals.js` maintains **one active pooled pedestal + 4 floor-pad assembly** (hiding unused pads for 2–3 option prompts and showing pad `D` for preserved 4-option `META_OPTION_RE` pedestal items). Both share a pooled `src/world/choiceLabelPool.js` helper (2-line wrapped `CanvasTexture` redraw using `drawRoundedRect` from `src/utils/device.js`) and `createSafePBRMaterial()` (`src/utils/device.js`).
*   **Decoupled from mini-game leaderboards:** `src/world/miniGames.js` only exports its existing waypoint constants (`RACE_WAYPOINTS`, `HOOP_WAYPOINTS`, `MELODY_CENTER`). Kinetic arch `anchorPoints` are computed via `computeArchAnchors(anchor, 4.2)` around each subject's resolved station anchor so wrong-answer pushback never alters solo timed high scores (`raceBestSec`, `hoopsBest`) or overlaps permanent `MELODY_CENTER` pads.
*   **Wrong-answer recovery & binary quests:** Wrong answers apply a `0.28 s` velocity-override recoil impulse through `controller.applyImpulse(vx, vz)` (clamped `<= 6.0 m/s`, resolved through existing obstacle colliders, island coast boundary, and locked-gate checks), spawn a sparkle puff, and show `quest.hint` in the top banner with a `1.1 s` cooldown to prevent double-bounces. Two-option binary questions hide arch/pad index 2 and skip its collision check. Exiting a station hides the banner and re-rolls a fresh least-recent quest on next entry.
*   **Sibling DOM root (`index.html`, `src/styles/main.css`, `src/ui/diegeticPromptBanner.js`):** Because `src/ui/hud.js:render()` clears `#hud-root` on every state update, `diegeticPromptBanner.js` mounts in a dedicated sibling `#diegetic-banner-root` container, `helperPad.js` mounts in `#helper-pad-root`, and WebGL recovery mounts in `#webgl-recovery-root`.

#### 4. Unified Scoring in `src/state/gameState.js`
Instead of adding a separate bridge file wrapping existing store mutators, `completeDiegeticChallenge(...)` lives directly in `src/state/gameState.js`:

*   Defaults `awardFestivalStamp` to `false` so manual `<dialog>` Atlas quizzes inside `src/ui/questModal.js` cannot grant daily Festival stamps; only 3D world stations pass `awardFestivalStamp: true`.
*   Enforces a single-shot `challengeId` guard so rapid physics ticks or overlapping pad contacts cannot double-award gems or increment `stats` / `topicStats` twice.
*   Returns the full `rewardInfo` object consumed by both 3D stations and `questModal.js` while keeping multi-step Bond Mission progression inside `questModal.js`.

#### 5. Independent Narration Mute (`src/audio/sound.js`, `src/state/gameState.js`, `src/ui/hud.js`)
*   Adds `narrationMuted: false` to `gameState.js` (`unicorn_academy_3d_v1`).
*   `playVoiceClip()` and `speakText()` return early (still invoking `onEnd`) when `muted || narrationMuted`, while `playSound()` and `playNote()` check only `muted`.
*   `src/ui/hud.js` adds a 1-tap `🗣️ Voice` / `🔇 Voice Off` toggle pill so built-in speech stays silent during off-device FaceTime calls while sound effects remain audible.

#### 6. Private-Room Zero-Chat Co-Play (`workers/multiplayer-relay/worker.js`, `src/net/multiplayerClient.js`, `src/ui/multiplayerModal.js`, `src/ui/hud.js`, `src/ui/helperPad.js`)
*   **Zero live free-text chat:** Delete `msg.text` from `emote` in `worker.js` and from all client emitters/renderers (`src/ui/hud.js` `quickEmoteRow`, `src/ui/multiplayerModal.js`, `src/net/multiplayerClient.js`, `src/entities/remotePlayers.js`, `src/main.js`). Keep kid-readable preset button/bubble text locally via `EMOTE_LABELS[emoji]` exported from shared browser/worker-safe `src/data/coopPresets.js` (alongside `THEME_DEFS`, `ALLOWED_THEMES`, `VOTE_STICKERS`). Freeze `att.peer.name` and `att.peer.unicornName` after initial `hello` registration and copy frozen names across `wasReplaced` reconnect sockets.
*   **Private-room helper boundary:** Force `role = 'explorer'` server-side whenever `room === 'ISLAND'`. Allow `role = 'helper'` only in non-default private room codes. The join-time role picker in `multiplayerModal.js` defaults to `Explorer` and enables `Adult Helper` only for private rooms.
*   **Hibernation-safe room state (`ctx.storage` `'roomCoopState'`):** Skipped entirely for public `'ISLAND'`. Stores `{ activeThemeId, activePing, activePingExpiresAt, lastIdleAt }`. Judge sticker votes (`runway_vote`) are ephemeral `peer_vote` broadcasts and are not persisted in storage. Lazy read-time expiry drops pings past their 30-second TTL and themes after a 10-minute idle grace window. A shared idle-cleanup helper runs from both `webSocketClose()` and `webSocketError()` filtering `sock !== ws && !att?.replaced` and zombie sockets (`now - lastSeen <= STALE_PEER_MS`). Per-socket helper throttling lives inside `ws.serializeAttachment()`. Server broadcasts `coop_state` and `peer_vote` via `this.broadcast(null, ...)` skipping `att?.replaced` sockets so the sending helper receives authoritative state.
*   **Slice 1 consumers:** `activeThemeId` displays as a HUD theme badge, `coop_ping` drops a glowing 3D Scout Beacon ring (auto-hides locally after 30 s), and `peer_vote` spawns floating 3D stickers (`'star'|'heart'|'crown'` rendered as `🌟`, `💖`, `👑`) over the active player anywhere on the island. The `'runway'` beacon button is deferred to Slice 2.

### Slice 2 Architecture: Multi-Unicorn Stable Herd & Sanctuary Runway Finale

#### 1. Multi-Unicorn Save Extension (`src/state/gameState.js`)
`unicorn_academy_3d_v1` keeps root fields (`unicornName`, `appearance.unicorn`, `care`, `careChecklist`, `bondLevel`) canonical for the active unicorn and adds `activeUnicornId`, `activeStallIndex`, and `parkedStables[]` (up to 4 inactive records). `swapActiveUnicorn(targetId)` executes as a single synchronous mutation validating uniqueness, slot bounds, and the 5-unicorn cap, rolling back in-memory state if `localStorage` persistence fails. `adoptUnicorn(spec)` unlocks milestone unicorns as `festivalDaysCompleted` grows.

#### 2. Distance-Culled Frozen 3D Stable Stalls (`src/world/stableSlots.js`)
Reads existing `sceneManager.biomes.stableInfo` (`center`, `stalls`) directly with zero edits to `src/world/biomes.js`. Reuses `createUnicornPet(entry.appearance, 1)` (preserving the `'./models/unicorn.glb'` cache key and full coat/mane/horn/accessory/tattoo hydration) with shadows disabled and skips `update()` while parked/culled. Applies enter/exit distance-culling hysteresis around the circular barn (`show: 10 m`, `hide: 13 m`) so parked stalls incur zero draw calls from Sanctuary Plaza `(0, 0)` (10.76 m away) and across the open world.

#### 3. Sanctuary Dress-to-Impress Runway Finale (`src/world/runwayShow.js`)
Builds a `12 m × 4 m` glowing runway strip and spotlight arch centered at `{ x: -11.5, z: 17.5 }` (clear of the default boot spawn at `(0, 6.5)` and signpost at `(-8.2, 7.8)`) using procedural primitives and `createSafePBRMaterial()` (zero new Blender GLBs). Uses `activeThemeId` from `coopState` when an adult helper sets one, or rolls from `THEME_DEFS` in `src/data/coopPresets.js` in solo mode (with `Comet` as judge). Crossing 3 beat markers at `z = 13.5, 17.5, 21.5` with trot, jump, or pose inputs pairs with 1 quick `artsPhe` prompt completed via `completeDiegeticChallenge(..., { awardFestivalStamp: true })` so `stats.artsPhe`, `topicStats`, and `seenPrompts` update on every Runway show. Once Slice 2 launches, Rainbow Wellness Glade switches to free-roam practice only (`awardFestivalStamp: false`).

## Alternatives Considered

### Product & Scope Alternatives

#### Three Separate Mini-Game Hubs (Obby, Dress-to-Impress, Stable Tycoon)
*   **Pros:** Mirrors Roblox menu separation and lets each genre grow independent UI and rules.
*   **Cons:** High scope, fragmented iPad navigation, extra WebGL scenes or reload cost, and three shallow loops competing for attention.
*   **Reason for Rejection:** Replaced by one unified 6-stamp daily Festival Day loop inside the existing single Three.js scene.

#### Cosmetic Refresh Only (Keep `questModal.js` Quiz Dialogs)
*   **Pros:** Lowest engineering effort; keeps existing question rendering untouched while adding outfits and extra stall unicorns.
*   **Cons:** Leaves blocking `<dialog>` interruptions intact during riding and exploration.
*   **Reason for Rejection:** Fails to remove the modal interruption that caused player drop-off.

#### Keep Free-Text `emote.text` in `IslandRoom`
*   **Pros:** Avoids editing the existing `emote` payload handler in `workers/multiplayer-relay/worker.js` and keeps typed phrases like `"Race me!"`.
*   **Cons:** Exposes an arbitrary 24-character free-text side channel that violates the zero-live-chat child-safety constraint.
*   **Reason for Rejection:** Replaced with allowlisted emoji IDs on the wire and a client-side `EMOTE_LABELS` map.

#### Same-Device FaceTime PiP Co-Play Engineering
*   **Pros:** Allows talking and playing on a single iPad via Picture-in-Picture.
*   **Cons:** Adds iOS audio-session ducking workarounds and extra RAM pressure on 2–3 GB older iPads.
*   **Reason for Rejection:** Out of scope because FaceTime voice runs on a separate device; an independent Narration Mute toggle handles off-device calls.

### Architectural Alternatives

#### 3D Prompt Packaging (vs. Split Routing to Arches & Clue Pedestals)
*   **Keyed `A / B / C` moving gates for all units:**
    *   *Pros:* Zero bank authoring work; single gate layout.
    *   *Cons:* Forces glancing up at a legend while galloping and risks crowding a 9.7" iPad screen on sentence-length options.
    *   *Reason for Rejection:** Split routing keeps short-option units on fast arches while moving story and sentence-heavy units to stationary Clue Pedestals.
*   **Authoring parallel `shortPrompt` & `shortOptions` on static banks:**
    *   *Pros:* Every 3D gate displays plain words directly with a 1-line top prompt banner.
    *   *Cons:* High authoring/maintenance burden across ~180+ entries; compressing Grade 3 reasoning choices risks losing nuance.
    *   *Reason for Rejection:** Split routing preserves full Grade 2/3 passages without rewriting the static banks.

#### Adult Helper Mode & Reconnect State (vs. Private-Room Role Picker + `ctx.storage`)
*   **Friends modal toggle with pure ephemeral broadcasts:**
    *   *Pros:* Smallest Durable Object diff; zero storage writes.
    *   *Cons:* Active `runway_theme` and `coop_ping` vanish whenever the child's iPad reloads Safari.
    *   *Reason for Rejection:** `ctx.storage` room state preserves active theme and beacon across brief reconnects on either device.
*   **Grown-Ups toggle + `?helper=1` link + socket attachment state:**
    *   *Pros:* Keeps the child's Friends menu uncluttered and avoids Durable Object storage writes.
    *   *Cons:* Theme and beacon state reset if the adult's own tab closes or refreshes.
    *   *Reason for Rejection:** `ctx.storage` with a 10-minute idle grace window survives temporary disconnects on both sides.

#### Slice 2 Multi-Unicorn Save Migration (vs. Root Active Fields + `parkedStables[]`)
*   **`stables[]` canonical with mirror to root fields:**
    *   *Pros:* Existing root readers stay unchanged while keeping all unicorns in one array.
    *   *Cons:* Duplicates the active unicorn in JSON, risking drift if future code mutates root fields directly.
    *   *Reason for Rejection:** Root fields + `parkedStables[]` avoids duplicating the active unicorn in storage.
*   **Clean `stables[]` under a new `unicorn_academy_3d_v2` key:**
    *   *Pros:* Single normalized array and an untouched `v1` backup on launch day.
    *   *Cons:* Touches more UI files and causes a Slice 2→1 rollback to lose post-upgrade gems and BC curriculum progress.
    *   *Reason for Rejection:** Root fields + `parkedStables[]` inside `v1` keeps the diff smaller and preserves active progress across rollbacks.

#### Older-iPad Parked Unicorn Rendering (vs. Distance-Culled Frozen 3D Stalls)
*   **Hard cap of 2 closest parked 3D unicorns on `lowPowerTier`:**
    *   *Pros:* Bounds worst-case inside-barn draw calls during co-play.
    *   *Cons:* Walking around the circular stable swaps unicorns between 3D meshes and plaques, which can confuse a 7-year-old.
    *   *Reason for Rejection:** Distance-culled frozen 3D stalls keep all occupied stalls visible together inside the barn while costing zero draw calls outside the culling boundary.
*   **Single 3D active unicorn + painted 2D stall plaques on `lowPowerTier`:**
    *   *Pros:* Lowest memory and draw-call footprint everywhere on the island.
    *   *Cons:* Never shows collected unicorns standing side by side inside the stable on older iPads (`lowPowerTier`).
    *   *Reason for Rejection:** Distance-culled frozen 3D stalls preserve visible 3D herd progression inside the barn.

## Non-Functional Requirements

### Security & Privacy (Child Safety)
*   **Zero live free-text chat:** `workers/multiplayer-relay/worker.js` deletes `msg.text` from `emote` and accepts no free-text string fields across co-play messages (allowlisted enum values and clamped finite numbers only). Join-time 16-character sanitized display names (`name`, `unicornName`) remain allowed on initial `hello` and are frozen against subsequent `peer_update` mutations.
*   **Role boundary & throttling:** Helper mutations (`coop_ping`, `runway_theme`, `runway_vote`) are blocked server-side in public room `'ISLAND'` and restricted to `role === 'helper'` sockets in private rooms. A shared 1,000 ms per-socket throttle stored in `ws.serializeAttachment()` silently drops excess helper frames.
*   **Data minimization:** No accounts, emails, or external databases. Durable Object `ctx.storage` holds only transient preset IDs and clamped coordinates, expired lazily after 30 s (`activePing`) or 10 minutes of room idleness (`activeThemeId`).

### Performance & Older-iPadOS Safari Budgets (`?ipadSafe=1` / `lowPowerTier`)
*   **Asset budget:** Zero new Blender `.glb` files or high-resolution texture packs; reuse the 5 cached GLB assets (`public/models/*.glb`). All new 3D modules must use `createSafePBRMaterial()` (`src/utils/device.js`) so `MeshPhysicalMaterial` is never instantiated on `lowPowerTier`.
*   **Draw-call & texture pooling:** `obbyGates.js` and `cluePedestals.js` relocate one pooled 3-arch / 3-pad assembly and reuse 3 `CanvasTexture` instances, avoiding per-prompt GPU texture allocations in those modules and capping per-station overhead at `<= 6` draw calls.
*   **Stable culling budget (Slice 2):** Parked unicorns incur `0` draw calls outside the 10–13 m hysteresis boundary and run `0` shadow passes and `0` per-frame limb animations inside the barn.
*   **WebGL context loss recovery (`src/world/sceneManager.js` + `src/main.js`):** On `webglcontextlost`, pause animation, flush `localStorage`, and show a non-blocking `"✨ Restoring Island Magic…"` overlay with a 4-second timer revealing a 1-tap `"Resume Island"` reload fallback (appending `?ipadSafe=1` if not already set). On `webglcontextrestored`, dispose stale `envTex`, construct a fresh `THREE.PMREMGenerator(renderer)`, regenerate `rawEnvTex` and `envTex`, dispose the temporary generator/raw texture, reassign `scene.environment`, set `renderer.shadowMap.needsUpdate = true` and `softSprite.needsUpdate = true`, resize, and invoke `onContextRestored()` to mark pooled `CanvasTexture`s dirty.

### Backward Compatibility, Rollout & Rollback
*   **Deployment order:** Deploy `workers/multiplayer-relay/` (`npx wrangler deploy`) **before** deploying the Firebase Hosting frontend (`unicorns-nimhq`) so the stricter Worker schema is live before clients send `role` and co-play frames.
*   **Two-slice rollout:** Ship and verify Slice 1 before starting Slice 2.
*   **Save compatibility:** `unicorn_academy_3d_v1` stays the sole **game-save** `localStorage` key (multiplayer room/role persistence uses existing `unicorn_island_last_room` and new `unicorn_island_mp_role`). `mergeWithDefaults()` supplies defaults for `narrationMuted`, `sessionFestival`, `festivalDaysCompleted`, `activeUnicornId`, `activeStallIndex` (`0..4`, shown as Stall 1–5), and `parkedStables` without resetting gems, cosmetics, story state, or 31-topic BC mastery.
*   **Rollback safety:**
    *   Reverting Slice 2 frontend code back to Slice 1 preserves the active unicorn, gems, `stats`, and `topicStats` on root fields in `unicorn_academy_3d_v1` (Slice 1 ignores extra `parkedStables` keys).
    *   Reverting Slice 1 frontend code stays compatible with the updated `workers/multiplayer-relay/worker.js` because `src/net/multiplayerClient.js:327` already handles missing `msg.text` via `msg.text || ''` and ignores unknown message types (`coop_state`, `peer_vote`).

## Risks & Limits

| Risk / Limit | Mitigation |
| --- | --- |
| Public `'ISLAND'` room helper hijacking | Server hard-codes `role = 'explorer'` whenever `room === 'ISLAND'`; helper role is permitted only in private room codes. |
| `IslandRoom` 16-peer cap & helper event bursts | Existing 16-peer cap stays unchanged; shared 1,000 ms attachment-backed throttle silently drops rapid helper frames without error storms. |
| Abrupt disconnect (`webSocketError`) or brief Safari reload wiping state | Shared `maybeMarkIdleOrClear(ws)` runs in both `webSocketClose()` and `webSocketError()` (filtering `sock !== ws && !att?.replaced`); lazy 10-minute idle grace window survives mobile reload blips while purging abandoned codes. |
| Too many questions routed to stationary Clue Pedestals | `prompt.length > 78` and `String(opt).length > 16` thresholds are unit-tested against all 31 BC topics; adjust thresholds in `src/data/curriculum.js` if kinetic coverage dips below target. |
| Local-date midnight rollover mid-challenge | Active challenge completes normally and stamps the current `getLocalDateKey()` card without losing gems, `stats`, or `topicStats`. |
| `localStorage` `QuotaExceededError` during `swapActiveUnicorn()` | `persist()` returns boolean success; `swapActiveUnicorn()` snapshots root + `parkedStables` and rolls back in memory on write failure. |
| Older-iPad inside-barn draw calls or WebGL memory eviction | `createSafePBRMaterial()`, zero shadows/particles/animations on parked stalls, 20–24 m culling hysteresis, and 4-second `?ipadSafe=1` reload fallback. |

### Future Improvements

*   **Care-meter rebalancing:** Revisit `tickCareDecay()` / `drainCareForActivity()` or the `>= 60` `careReady` threshold in `src/state/gameState.js` if parent observation shows the 4-bar care requirement creates friction during longer multi-unicorn sessions.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Changes are split into **Slice 1** (shipped and verified end-to-end first) and **Slice 2** (shipped after Slice 1 is live). Zero new Blender `.glb` files are required, and `src/world/biomes.js` is not modified.

### Target Files to Create/Modify

#### Slice 1 — Diegetic 3D Learning, Unified Scoring, Narration Mute & Zero-Chat Co-Play

##### 1. `index.html` (Modify)
*   **Type / Scope**: Entry HTML Container Layout
*   **Proposed Changes**: Add `<div id="diegetic-banner-root" hidden></div>` and `<div id="helper-pad-root" hidden></div>` as siblings of `#hud-root` (matching `#minigame-hud-root` and `#proximity-root`) so `hud.js:render()` clearing `#hud-root` never destroys those overlays.

##### 2. `src/data/curriculum.js` (Modify)
*   **Type / Scope**: Pure Data & Routing Module
*   **Proposed Changes**: Keep all 31 BC Grade 2/3 topics and `seenPrompts` LRU intact. Add and export:
    *   `PEDESTAL_TOPIC_IDS = new Set(['ela_stories', 'soc_citizenship', 'soc_indigenous_cultures', 'phe_feelings_mindset'])`
    *   `META_OPTION_RE = /all of the above|both .* and|none of the above/i`
    *   `classifyPresentationMode(quest)` -> run **before** trimming; coerce option strings via `String(opt)`; return `'pedestal'` if `PEDESTAL_TOPIC_IDS.has(quest.topicId)`, `Boolean(quest.story)`, `quest.prompt.length > 78`, any option has `String(opt).length > 16`, or any option matches `META_OPTION_RE`; otherwise return `'kinetic'`.
    *   `prepareDiegeticQuest(quest, maxChoices = 3)` -> call `classifyPresentationMode(quest)` first. Keep 2–3 option items as-is (shuffled), preserve all options on `META_OPTION_RE` pedestal items, and trim 4+ option non-meta items down to `quest.answer + (maxChoices - 1) shuffled distractors (2 by default)`. Return `{ ...quest, mode, displayOptions }` without mutating `quest.options` or `quest.prompt`.

##### 3. `src/state/festivalLoop.js` (Create)
*   **Type / Scope**: Pure Coordinator Module (Node-testable, zero Three.js imports)
*   **Proposed Changes**: Derive `FESTIVAL_SUBJECTS` directly from `CURRICULUM_PILLARS` (`src/data/curriculum.js`) merged with exact `BIOMES` anchor coordinates:
    *   `math`: `{ x: -54, z: 34, biomeId: 'meadow' }`
    *   `word`: `{ x: 56, z: 28, biomeId: 'woods' }`
    *   `science`: `{ x: -44, z: -62, biomeId: 'glacier' }`
    *   `world`: `{ x: 44, z: -64, biomeId: 'summit' }`
    *   `adst`: `{ x: -68, z: -14, biomeId: 'tinker' }`
    *   `artsPhe`: `{ x: 68, z: -16, biomeId: 'glade' }` (Slice 1 temporary daily stamp anchor; replaced by Sanctuary Plaza Runway in Slice 2)
    *   Export `getLocalDateKey(now = new Date())` (`'YYYY-MM-DD'`), `createEmptyFestivalCard(dateKey)` (`{ dateKey, stamps: { math: false, word: false, science: false, world: false, adst: false, artsPhe: false }, bonusClaimed: false }`), `getNextUnstampedSubject(card)`, and `isFestivalComplete(card)`.

##### 4. `src/state/gameState.js` (Modify — Slice 1)
*   **Type / Scope**: Persistent Reactive Store (`unicorn_academy_3d_v1`)
*   **Proposed Changes**:
    *   Add defaults: `narrationMuted: false`, `sessionFestival: createEmptyFestivalCard(getLocalDateKey())`, `festivalDaysCompleted: 0`.
    *   Add `'narrationMuted'` to `setOption()` allowlist with boolean coercion: `_state.narrationMuted = Boolean(val)`.
    *   In `mergeWithDefaults()`, repair malformed `sessionFestival` using `createEmptyFestivalCard(getLocalDateKey())` (normalizing each of the 6 stamp booleans) and clamp `festivalDaysCompleted` to a non-negative integer.
    *   Update `persist()` to return `true` on write success and `false` on caught storage errors (`QuotaExceededError`).
    *   Export `getSessionFestival()` (auto-rotates when `dateKey !== getLocalDateKey()`).
    *   Export `recordFestivalStamp(subject)` (auto-rotates stale `dateKey` first; sets `stamps[subject] = true`; when all 6 become `true` and `!bonusClaimed`, sets `bonusClaimed = true`, increments `festivalDaysCompleted`, awards `+40` bonus gems, notifies `'festival-complete'`; returns `{ festivalCard, newlyStamped, festivalJustCompleted, bonusGems }`).
    *   Export `completeDiegeticChallenge({ quest, biomeId = null, unlockItemId = null, gems = null, isBondMission = false, missionSubjects = [], missionTopicIds = [], storyChapterId = null, perk = '', challengeId = null, awardFestivalStamp = false })`:
        *   Single-shot guard using a bounded in-memory `Set` of up to 64 completed `challengeId` strings (no-op returning `{ duplicate: true }` if already recorded).
        *   `baseGems = gems ?? (isBondMission ? 20 : (unlockItemId ? 8 : 12))`.
        *   Calls `recordSeenPrompt(quest.prompt)`, then `completeBondMission(missionSubjects, baseGems, missionTopicIds)` or `awardQuestWin(quest.subject, baseGems, 0, unlockItemId, quest.topicId)`, optional `markShrineCleared(biomeId, 10)` and `unlockBiome(biomeId)`, and optional `recordFestivalStamp(quest.subject)` only when `awardFestivalStamp === true`.
        *   Returns full `rewardInfo`: `{ gemsEarned, bonusGems, shrineFirstClearBonus, leveledUp, newBondLevel, isBondMission, unlockedItem, unlockedBiomeNames, masteredTopicId, subject, topicName, storyChapterId, biomeId, why, perk, festivalCard, festivalJustCompleted }`.

##### 5. `src/audio/sound.js` (Modify)
*   **Type / Scope**: Web Audio Chimes & Voice/TTS Wrapper
*   **Proposed Changes**:
    *   In `playVoiceClip()` and `speakText()`, change guard to `if (getState()?.muted || getState()?.narrationMuted)` while still firing `onEnd?.()` so cutscenes and prompts never stall.
    *   Keep `playSound()` and `playNote()` gated solely on `getState()?.muted` so chimes remain active during off-device FaceTime calls.

##### 6. `src/ui/hud.js` (Modify)
*   **Type / Scope**: Top HUD Component
*   **Proposed Changes**:
    *   Add a 1-tap `🗣️ Voice` / `🔇 Voice Off` toggle button calling `setOption('narrationMuted', !s.narrationMuted)` (calls `stopSpeaking()` when `narrationMuted` becomes `true`).
    *   Render a 6-dot **Festival Day** stamp pill (`math`, `word`, `science`, `world`, `adst`, `artsPhe`) and an active theme badge consuming `coopState.activeThemeId` (Slice 1 consumer of `runway_theme`).
    *   Update `quickEmoteRow` (lines 398–420) to send allowlisted emoji IDs only: `callbacks.onSendEmote?.(em.emoji)` while preserving local preset `title` / `aria-label` strings.

##### 7. `src/ui/diegeticPromptBanner.js` (Create)
*   **Type / Scope**: Non-Blocking Top Prompt Overlay
*   **Proposed Changes**:
    *   Mount inside `#diegetic-banner-root` (capped at `<= 20%` viewport height on 9.7" iPad landscape; `pointer-events: none` wrapper, `pointer-events: auto` on speaker and exit buttons).
    *   Export `initDiegeticPromptBanner(hostEl, { onExit, onSpeak })` returning `{ show(quest, { mode, hintText, storyText }), showHint(text), clear() }`.
    *   Never opens a `<dialog>`, never traps focus, and leaves joystick, Ride, and Jump buttons interactive.

##### 8. `src/entities/controller.js` (Modify)
*   **Type / Scope**: Player Movement & Physics Controller
*   **Proposed Changes**:
    *   Export `applyImpulse(vx, vz)` on the controller return handle, adding clamped horizontal velocity into `velX` / `velZ` (resolved through the existing obstacle collider and island coast boundary checks).

##### 9. `src/world/miniGames.js` (Modify — Exports Only)
*   **Type / Scope**: Existing 5 Open-World 3D Mini-Games
*   **Proposed Changes**:
    *   Export existing private constants `RACE_WAYPOINTS`, `HOOP_WAYPOINTS`, and `MELODY_CENTER`. Make zero behavioral changes to the 5 standalone mini-games or timed leaderboards (`raceBestSec`, `hoopsBest`).

##### 10. `src/world/obbyGates.js` (Create)
*   **Type / Scope**: Single Pooled 3-Arch 3D Answer Gate System
*   **Proposed Changes**:
    *   Maintain one active pooled 3-arch assembly (`A`, `B`, `C`) relocated to the active station, built with `createSafePBRMaterial()` (`src/utils/device.js`) and 3 reused `CanvasTexture` planes styled via `createPillSign()` (`src/world/miniGames.js`).
    *   Export `createObbyGates(scene, { onCorrect, onWrong })` returning `{ mountForQuest(quest, anchorPoints), update(dt, playerPos, isRiding, applyImpulse), markTexturesDirty(), clear(), dispose() }`.
    *   `anchorPoints`: `Array<{ x, z, yaw }>` (length 3). Constants: `gateTriggerRadius = 1.9 m`, backward impulse `3.5 m/s`, `wrongCooldownSec = 1.1`.
    *   Single-shot `completed` guard per mounted quest. Binary 2-option quests set arch index 2 `visible = false` and skip its collision check.

##### 11. `src/world/cluePedestals.js` (Create)
*   **Type / Scope**: Single Pooled 3D Clue Pedestal + 3 Floor Pads
*   **Proposed Changes**:
    *   Maintain one active pooled pedestal + 3 colour-coded floor pads (`A`, `B`, `C`) using `createSafePBRMaterial()`, `createPillSign()`, and 3 reused `CanvasTexture` planes.
    *   Export `createCluePedestals(scene, { onEnter, onExit, onCorrect, onWrong })` returning `{ setStations(list), activateQuest(stationId, quest), update(dt, playerPos, applyImpulse), markTexturesDirty(), clear(), dispose() }`.
    *   `setStations(list)`: `Array<{ id, subject, biomeId, x, z, yaw }>`. Constants: `enterRadius = 4.5 m`, `exitRadius = 12 m`, `padTriggerRadius = 1.45 m`, backward impulse `3.5 m/s`, `wrongCooldownSec = 1.1`.
    *   Single-shot `completed` guard per mounted quest. Binary 2-option quests set pad index 2 `visible = false` and skip its collision check.

##### 12. `src/ui/questModal.js` (Modify)
*   **Type / Scope**: Legacy Atlas Topic-Practice Modal
*   **Proposed Changes**:
    *   Keep multi-step `missionStepIdx` / `missionSubjects` progression inside `questModal.js`.
    *   Delegate single-quest and terminal Bond Mission completion accounting to `gameState.completeDiegeticChallenge(..., { awardFestivalStamp: false })`.

##### 13. `workers/multiplayer-relay/worker.js` (Modify)
*   **Type / Scope**: Cloudflare Worker + SQLite Durable Object (`IslandRoom`)
*   **Proposed Changes**:
    *   **Strip free-text chat:** Delete `const text = sanitizeText(msg.text, '', 24);` in `emote`; emit strictly `{ type: 'peer_emote', id: att.id, emoji }` validated against `ALLOWED_EMOTES`.
    *   **Freeze display names:** Keep 16-character sanitized `name` / `unicornName` on initial `hello`; ignore changes to `name` / `unicornName` on subsequent `hello` (`peer_update`) messages on the same socket.
    *   **Allowlists:** `ALLOWED_ROLES = new Set(['explorer', 'helper'])`, `ALLOWED_THEMES = new Set(['aurora_royalty', 'starlight_meadow', 'glacier_sparkle', 'sunny_blossom', 'rainbow_rider', 'cozy_cabin'])`, `ALLOWED_PING_TARGETS = new Set(['gate', 'pedestal', 'station', 'runway'])`, `ALLOWED_VOTES = new Set(['star', 'heart', 'crown'])`.
    *   **Private-room role boundary:** Force `role = 'explorer'` server-side whenever `room === 'ISLAND'`. Broadcast `peer.role` in `peer_join` and `peer_update`.
    *   **`'roomCoopState'` in `ctx.storage`:** `{ activeThemeId: string|null, activeThemeAt: number, activePing: { targetKind, x, z, laneIdx, ts }|null, activePingExpiresAt: number, lastIdleAt: number|null }` (no `recentVotes`).
    *   **Lazy read-time expiry:** On `fetch()` (`welcome`), expire `activePing` when `now > activePingExpiresAt` (`30 s` TTL), expire `activeThemeId` when `lastIdleAt && now - lastIdleAt > 10 * 60 * 1000` (`10 min` idle grace window), clear `lastIdleAt = null` on active join, and delete `'roomCoopState'` if both fields are `null`. Include `coopState` in `welcome`.
    *   **Helper handlers & hibernation-safe throttle:** Require `att.peer?.role === 'helper'` and `room !== 'ISLAND'`; check shared `lastHelperEventAt` stored inside `ws.serializeAttachment()` (`>= 1000 ms` across all 3 helper event types; silently drop throttled frames). `runway_theme` and `coop_ping` (clamping `x, z` to `[-140, 140]`) update `'roomCoopState'` and broadcast `{ type: 'coop_state', coopState }`. `runway_vote` broadcasts `{ type: 'peer_vote', id: att.id, voteId }` only (no storage write).
    *   **Idle cleanup:** Extract `maybeMarkIdleOrClear(ws)` filtering `sock !== ws && !att?.replaced`; call it from **both** `webSocketClose()` and `webSocketError()` to stamp `lastIdleAt = Date.now()` when zero other active sockets remain.

##### 14. `src/net/multiplayerClient.js` (Modify)
*   **Type / Scope**: WebSocket Client
*   **Proposed Changes**:
    *   Update `connect(roomCode = 'ISLAND', role = 'explorer')`; expose `role` and `coopState` in `getStatus()`.
    *   Persist `unicorn_island_mp_role` in both `sessionStorage` and `localStorage` matching `getRestoredRoom()` fallback order (always forced to `'explorer'` when `room === 'ISLAND'`).
    *   Send `role` in `hello`; drop `text` from `sendEmote(emoji)` and `onPeerEmote({ id, emoji })` (line 327).
    *   Add outbound `sendRunwayTheme(themeId)`, `sendCoopPing({ targetKind, x, z, laneIdx })`, `sendRunwayVote(voteId)` and inbound callbacks `onCoopState(coopState)`, `onPeerVote({ id, voteId })`.

##### 15. `src/ui/multiplayerModal.js` (Modify)
*   **Type / Scope**: Friends & Private Room Modal
*   **Proposed Changes**:
    *   Add 2-option role selector (`🦄 Explorer` default, `🧭 Adult Helper` disabled/hidden for `Join Public Island`, enabled for private family room codes) passed to `onJoinRoom(code, role)`.
    *   Keep kid-readable preset button labels locally while calling `callbacks.onSendEmote?.(em.emoji)` (zero text on wire).

##### 16. `src/ui/helperPad.js` (Create)
*   **Type / Scope**: Docked Adult Helper Drawer
*   **Proposed Changes**:
    *   Mount inside `#helper-pad-root`; visible only when connected in a private room with `role === 'helper'`.
    *   Export `initHelperPad(hostEl, { onSelectTheme, onSendPing, onSendVote, getTargetCoords })` returning `{ setVisible(bool), setActiveTheme(themeId) }`.
    *   `getTargetCoords(targetKind)` maps `'gate'` / `'pedestal'` to the active station anchor + lane offset (`0 | 1 | 2`), `'station'` to the adult's current `{ x, z }`, and `'runway'` to `{ x: -11.5, z: 17.5, laneIdx: null }`.
    *   Controls: 6 preset theme buttons, 4 Scout Beacon buttons, 3 preset sticker buttons (`🌟`, `💖`, `👑`). Zero free-text inputs.

##### 17. `src/world/sceneManager.js` (Modify)
*   **Type / Scope**: Three.js Renderer & Lifecycle Manager
*   **Proposed Changes**:
    *   Accept optional `{ onContextLost, onContextRestored }` in `createSceneManager(hostEl, opts)`.
    *   Change `envTex` from `const` to `let`.
    *   On `webglcontextlost`: call `e.preventDefault()`, set `contextLost = true`, invoke `onContextLost?.()`.
    *   On `webglcontextrestored`: dispose stale `envTex`, construct a fresh `THREE.PMREMGenerator(renderer)`, regenerate `rawEnvTex` and `envTex` via `createAlpineEnvironmentTexture(renderer, device)`, dispose temporary generator and `rawEnvTex`, reassign `scene.environment = envTex`, set `renderer.shadowMap.needsUpdate = true` and `softSprite.needsUpdate = true`, call `resize()`, set `contextLost = false`, and invoke `onContextRestored?.()`.

##### 18. `src/main.js` (Modify — Slice 1)
*   **Type / Scope**: Main Application Orchestrator
*   **Proposed Changes**:
    *   Wire `festivalLoop`, `obbyGates`, `cluePedestals`, `diegeticPromptBanner` (`#diegetic-banner-root`), `helperPad` (`#helper-pad-root`), and `EMOTE_LABELS[emoji]` bubble map (`onSendEmote(emoji)` / `onPeerEmote({ id, emoji })`).
    *   Activate the nearest Festival station automatically at `<= 4.5 m` or when tapping Pip's `Go!` button; `✕ Exit` or walking `> 12 m` away clears the active challenge (re-rolling on next entry).
    *   Run untimed Festival kinetic gate sessions over exported `RACE_WAYPOINTS` / `HOOP_WAYPOINTS` using `controller.applyImpulse`.
    *   Subscribe to `'festival-complete'` to play fanfare, sparkle burst, and toast.
    *   Render the 3D Scout Beacon ring from `coopState.activePing` and floating 3D stickers from `peer_vote`.
    *   Mount `"✨ Restoring Island Magic…"` recovery overlay on `onContextLost` (flushing `localStorage` + 4-second timer showing `"Resume Island"` reload button appending `?ipadSafe=1` if unset) and call `markTexturesDirty()` on `obbyGates` / `cluePedestals` inside `onContextRestored`.

##### 19. Slice 1 Tests (Create)
*   `tests/helpers/registerCloudflareStub.mjs`: registers a Node module hook resolving `'cloudflare:workers'` to a minimal `DurableObject` base class.
*   `tests/helpers/localStorageStub.mjs`: installs an in-memory `Map`-backed `globalThis.localStorage` before importing `src/state/gameState.js`.
*   `tests/festivalAndRouting.test.mjs`: verify `classifyPresentationMode()` runs before trimming, routes kinetic-eligible units (`prompt.length <= 78`, `String(opt).length <= 16`, no `META_OPTION_RE`) to `'kinetic'` and story/long/numeric/meta-option units to `'pedestal'`; verify `prepareDiegeticQuest()` preserves `quest.answer`, `quest.prompt`, and `quest.options`; verify `festivalLoop` local-date rollover and `CURRICULUM_PILLARS` derivation; verify `completeDiegeticChallenge` defaults `awardFestivalStamp = false`, enforces `challengeId` idempotency, and returns all `rewardInfo` fields; verify `narrationMuted` coercion and chimes behavior.
*   `tests/workerCoop.test.mjs`: mock `IslandRoom` DO storage/sockets and verify `emote.text` is stripped, display names freeze after initial `hello`, `'ISLAND'` blocks `'helper'` mutations, private-room `'helper'` updates persist in `'roomCoopState'` and survive reconnect within the 10-minute grace window, `webSocketError()` stamps `lastIdleAt`, expired pings/themes prune lazily on `welcome`, `runway_vote` emits `peer_vote` only (no storage write), and the shared 1,000 ms attachment-backed throttle silently drops excess frames.

---

#### Slice 2 — Multi-Unicorn Stable Herd & Sanctuary Runway Finale

##### 20. `src/state/gameState.js` (Modify — Slice 2)
*   **Type / Scope**: Persistent Reactive Store (`unicorn_academy_3d_v1`)
*   **Proposed Changes**:
    *   Add `activeUnicornId: 'uni_1'`, `activeStallIndex: 0`, and `parkedStables: []` (max 4 entries).
    *   In `mergeWithDefaults()`, filter malformed `parkedStables` entries, deduplicate `id` and `stallIndex` in `0..4`, and cap length at 4.
    *   Define 4 milestone unicorn specs using verified `src/data/catalog.js` IDs (auto-unlocked with toast when `festivalDaysCompleted` hits milestone):
        *   Day 1: `{ id: 'uni_maple', name: 'Maple', appearance: { coat: 'warmCream', mane: 'honeyGold', horn: 'classicGold', accessory: 'flowerCrown', tattoo: 'mapleLeaf' } }`
        *   Day 3: `{ id: 'uni_aurora', name: 'Aurora', appearance: { coat: 'glacierBlue', mane: 'northernLights', horn: 'crystalSpiral', accessory: 'cozyScarf', tattoo: 'crystalSnowflake' } }`
        *   Day 6: `{ id: 'uni_clover', name: 'Clover', appearance: { coat: 'softBlush', mane: 'berrySwirl', horn: 'rainbowGem', accessory: 'rainbowSaddle', tattoo: 'rainbowHeart' } }`
        *   Day 10: `{ id: 'uni_comet_jr', name: 'Comet Jr.', appearance: { coat: 'starlightGalaxy', mane: 'crystalSilver', horn: 'starlightHalo', accessory: 'pegasusWings', tattoo: 'auroraButterfly' } }`
    *   Export `adoptUnicorn(spec)` assigning the lowest unused `stallIndex` in `0..4` (returns `{ ok: false, reason: 'full' | 'duplicate' }` if capped or already owned).
    *   Export `swapActiveUnicorn(targetId)` exchanging root fields with `parkedStables[]` as a single synchronous mutation; returns `{ ok: true, activeUnicornId }` or `{ ok: false, reason: 'missing' | 'already_active' | 'persist_failed' }` (rolling back in memory if `persist()` returns `false`).

##### 21. `src/world/stableSlots.js` (Create)
*   **Type / Scope**: Distance-Culled Frozen 3D Stable Stall Renderer
*   **Proposed Changes**:
    *   Consume existing `sceneManager.biomes.stableInfo` (`center`, `stalls`) directly with zero edits to `src/world/biomes.js`.
    *   Export `createStableSlots(scene, stableInfo)` returning `{ syncFromState(parkedStables), update(playerPos), getNearbyParkedStall(playerPos, radius = 2.4), dispose() }`.
    *   Reuse `createUnicornPet(entry.appearance, 1)` (preserving the `'./models/unicorn.glb'` cache key and full accessories/tattoos), disabling `castShadow = false` and `receiveShadow = false` both immediately and after GLB hydration, with zero particle emitters and zero per-frame `update()` calls.
    *   Distance-culling hysteresis: show when `distSq <= 100` (`10 m`), hide when `distSq >= 169` (`13 m`) so Sanctuary Plaza `(0, 0)` (10.76 m away) stays culled outside the barn.

##### 22. `src/world/runwayShow.js` (Create)
*   **Type / Scope**: Sanctuary Plaza Dress-to-Impress Runway Finale
*   **Proposed Changes**:
    *   Build a `12 m × 4 m` runway strip + spotlight arch at `{ x: -11.5, z: 17.5 }` using procedural primitives and `createSafePBRMaterial()` (zero new Blender GLBs).
    *   Export `createRunwayShow(scene, { center: { x: -11.5, z: 17.5 }, length: 12, width: 4.0 })` returning `{ start(themeId), update(dt, playerPos, playerState), stop(), isActive(), isNearEntrance(playerPos, radius), getCenter(), getActiveTheme(), getProgress(), dispose() }`.
    *   Use `activeThemeId` from `coopState` when set, or roll from `THEME_DEFS` in solo mode (with `Comet` as judge).
    *   Place 3 beat markers at `(-11.5, 13.5)`, `(-11.5, 17.5)`, `(-11.5, 21.5)` (`radius = 1.8 m`) satisfied by crossing with trot (`moving`), jump (`!grounded`), or pose (`celebrate` / jump). Completion pairs with 1 `artsPhe` prompt recorded via `completeDiegeticChallenge(..., { awardFestivalStamp: true })`, plays celebration sparkles and preset stickers, and checks the next `adoptUnicorn` milestone. Replaces Rainbow Wellness Glade as the primary daily `artsPhe` stamp station.

##### 23. `src/main.js` (Modify — Slice 2) & `tests/stableSwap.test.mjs` (Create)
*   **Type / Scope**: Wiring & Slice 2 Unit Tests
*   **Proposed Changes**:
    *   Mount `stableSlots` and `runwayShow` in `main.js`, wire stall proximity swap action (`🦄 Ride <Name>`) calling `swapActiveUnicorn()`, and trigger milestone adoption toast.
    *   `tests/stableSwap.test.mjs`: verify `v1` save missing all Slice 2 keys migrates cleanly into Stall 1, round-trip `swapActiveUnicorn` preserves name/appearance/care with zero duplicates, `unknown` / `already_active` return `{ ok: false }` without mutating state, `persist()` failure rolls back in-memory state, duplicate `stallIndex`/`id` entries repair in `mergeWithDefaults()`, and `adoptUnicorn` enforces the 5-unicorn cap.

### Verification Plan

*   **Compilation/Build:** Run `npm run build` in `/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest/` (exit `0`, zero bundle errors, zero new `.glb` files under `public/models/`).
*   **Unit Tests:** Run `node --import ./tests/helpers/registerCloudflareStub.mjs --test tests/*.test.mjs` (`package.json` stays unchanged).
*   **Browser Verification (`?ipadSafe=1` & Live Co-Play):**
    *   1024×768 iPad landscape with `?ipadSafe=1`: top prompt banner stays `<= 20%` viewport height with zero overlap over joystick, Ride, Jump, or `Voice Off`; all 6 BC subjects complete without `<dialog>` popups; wrong answers apply a `3.5 m/s` backward impulse + hint banner without deducting gems; `parentCorner.js` summary and `curriculumAtlas.js` 31-topic passport reflect completed topics.
    *   Dual-tab private room (`Explorer` + `Adult Helper`): verify `runway_theme`, `coop_ping`, and `runway_vote` propagate live; reloading either tab restores active theme/beacon within the 10-minute grace window; joining public `'ISLAND'` blocks helper controls; `emote` sends zero text while rendering `EMOTE_LABELS`; expired idle state yields default `coopState` with `null activeThemeId` and `null activePing`; Narration Mute silences speech while chimes remain audible.
    *   Slice 2 check: parked stall unicorns hide beyond 24 m and show within 20 m, swap via proximity action, and complete the Sanctuary Plaza Runway finale without unplanned WebGL reloads.
*   **Real-Device Gate:** Record the target older iPad model and iPadOS Safari version at test time. Pass a 30+ minute session alongside off-device FaceTime with: (1) zero page crashes or unexpected reloads, (2) zero unrecovered WebGL context losses, (3) prompt banner `<= 20%` viewport height with zero control overlap on landscape screen, and (4) chimes audible while `narrationMuted === true`.

--------------------------------------------------------------------------------

*Drafted with EGM*
