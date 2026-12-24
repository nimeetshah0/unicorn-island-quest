/* =====================================================================
   Unicorn Island 3D — iPadOS-Safe Web Audio Chimes, Voice Playback & TTS
   Uses fetch() + Web Audio decodeAudioData() for cutscene .m4a narration
   so Apple CoreMedia never blocks on missing HTTP 206 byte-ranges or
   exhausts AVPlayer decoders. Includes hardened speechSynthesis fallback.
   ===================================================================== */

import { getState } from '../state/gameState.js';

let _ctx = null;
let _audioUnlocked = false;
let _unlockInstalled = false;

const VOICE_CACHE_VER = '2';
const RAW_CACHE_MAX = 14;
const DECODED_CACHE_MAX = 10;

const _rawAudioCache = new Map();
const _decodedAudioCache = new Map();
let _activeVoiceSource = null;
let _voicePlaySeq = 0;

let _activeUtterance = null;
let _speakSeq = 0;
let _speakTimer = null;
let _cachedVoices = [];

function lruGet(map, key) {
  if (!map.has(key)) return null;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}

function lruSet(map, key, val, max) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > max) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
}

function getCtx() {
  if (_ctx) return _ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    _ctx = new AudioCtx();
  } catch {
    return null;
  }
  return _ctx;
}

function ensureCtxRunning(ctx) {
  if (!ctx) return;
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume().catch(() => {});
  }
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function refreshVoices() {
  if (!canSpeak()) return [];
  try {
    const v = window.speechSynthesis.getVoices();
    if (Array.isArray(v) && v.length > 0) _cachedVoices = v;
  } catch {
    // ignore
  }
  return _cachedVoices;
}

function pickBestEnglishVoice() {
  const voices = refreshVoices();
  if (!voices.length) return null;
  const byName = (re) => voices.find((v) => re.test(v.name || '') && /^en/i.test(v.lang || ''));
  return (
    voices.find((v) => /^en-CA/i.test(v.lang || '')) ||
    byName(/samantha|ava|allison|siri|zoe|nicky|kate|serena/i) ||
    voices.find((v) => /^en-US/i.test(v.lang || '')) ||
    voices.find((v) => /^en/i.test(v.lang || '')) ||
    null
  );
}

export function unlockAudio() {
  const ctx = getCtx();
  if (ctx) {
    ensureCtxRunning(ctx);
    if (!_audioUnlocked) {
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        _audioUnlocked = true;
      } catch {
        // ignore until next gesture
      }
    }
  }
  if (canSpeak()) {
    refreshVoices();
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }
}

export function installAudioUnlock() {
  if (_unlockInstalled || typeof window === 'undefined') return;
  _unlockInstalled = true;

  const onGesture = () => unlockAudio();
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('touchstart', onGesture, { passive: true });
  window.addEventListener('click', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      _audioUnlocked = false;
    }
  });
  window.addEventListener('pageshow', () => {
    _audioUnlocked = false;
  });

  if (canSpeak()) {
    refreshVoices();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    } catch {
      // ignore
    }
  }
}

function tone(ctx, freq, startOffset, duration, type = 'sine', peakGain = 0.14) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSound(kind = 'tap') {
  if (getState()?.muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  ensureCtxRunning(ctx);

  switch (kind) {
    case 'success':
      tone(ctx, 523.25, 0.0, 0.18, 'triangle', 0.16);
      tone(ctx, 659.25, 0.09, 0.2, 'triangle', 0.16);
      tone(ctx, 783.99, 0.18, 0.28, 'sine', 0.15);
      break;
    case 'coin':
      tone(ctx, 987.77, 0.0, 0.12, 'sine', 0.12);
      tone(ctx, 1318.51, 0.08, 0.22, 'sine', 0.12);
      break;
    case 'pet':
      tone(ctx, 440, 0.0, 0.18, 'sine', 0.1);
      tone(ctx, 554.37, 0.11, 0.22, 'sine', 0.1);
      break;
    case 'munch':
      tone(ctx, 240, 0.0, 0.08, 'square', 0.06);
      tone(ctx, 310, 0.09, 0.08, 'square', 0.06);
      tone(ctx, 390, 0.18, 0.1, 'triangle', 0.08);
      break;
    case 'hop':
      tone(ctx, 320, 0.0, 0.14, 'sine', 0.1);
      tone(ctx, 540, 0.06, 0.12, 'sine', 0.08);
      break;
    case 'shatter':
      tone(ctx, 880, 0.0, 0.1, 'triangle', 0.11);
      tone(ctx, 1174.66, 0.04, 0.14, 'sine', 0.11);
      tone(ctx, 1567.98, 0.09, 0.22, 'sine', 0.1);
      break;
    case 'levelup':
      tone(ctx, 523.25, 0.0, 0.18, 'triangle', 0.16);
      tone(ctx, 659.25, 0.1, 0.18, 'triangle', 0.16);
      tone(ctx, 783.99, 0.2, 0.18, 'triangle', 0.16);
      tone(ctx, 1046.5, 0.3, 0.42, 'sine', 0.18);
      break;
    case 'powerup':
      tone(ctx, 523.25, 0.0, 0.22, 'triangle', 0.14);
      tone(ctx, 659.25, 0.08, 0.22, 'triangle', 0.14);
      tone(ctx, 783.99, 0.16, 0.24, 'triangle', 0.15);
      tone(ctx, 987.77, 0.24, 0.26, 'sine', 0.14);
      tone(ctx, 1046.5, 0.33, 0.36, 'triangle', 0.16);
      tone(ctx, 1318.51, 0.42, 0.42, 'sine', 0.16);
      tone(ctx, 1567.98, 0.52, 0.58, 'sine', 0.18);
      break;
    case 'flower':
      tone(ctx, 783.99, 0.0, 0.12, 'sine', 0.12);
      tone(ctx, 1046.5, 0.06, 0.16, 'triangle', 0.12);
      tone(ctx, 1318.51, 0.12, 0.24, 'sine', 0.11);
      break;
    case 'retry':
      tone(ctx, 330, 0.0, 0.14, 'sine', 0.1);
      tone(ctx, 293.66, 0.12, 0.18, 'sine', 0.1);
      break;
    case 'countdown':
      tone(ctx, 520, 0.0, 0.14, 'triangle', 0.14);
      break;
    case 'go':
      tone(ctx, 523.25, 0.0, 0.16, 'triangle', 0.16);
      tone(ctx, 659.25, 0.08, 0.16, 'triangle', 0.16);
      tone(ctx, 783.99, 0.16, 0.18, 'triangle', 0.16);
      tone(ctx, 1046.5, 0.24, 0.36, 'sine', 0.18);
      break;
    case 'boost':
      tone(ctx, 440, 0.0, 0.09, 'triangle', 0.14);
      tone(ctx, 659.25, 0.06, 0.11, 'triangle', 0.14);
      tone(ctx, 987.77, 0.12, 0.18, 'sine', 0.16);
      break;
    case 'hoop':
      tone(ctx, 587.33, 0.0, 0.12, 'triangle', 0.14);
      tone(ctx, 739.99, 0.06, 0.14, 'sine', 0.14);
      tone(ctx, 880.0, 0.12, 0.24, 'sine', 0.15);
      break;
    case 'star':
      tone(ctx, 1174.66, 0.0, 0.1, 'sine', 0.12);
      tone(ctx, 1567.98, 0.06, 0.2, 'triangle', 0.11);
      break;
    case 'rest':
      tone(ctx, 392.0, 0.0, 0.34, 'sine', 0.09);
      tone(ctx, 329.63, 0.16, 0.38, 'sine', 0.09);
      tone(ctx, 261.63, 0.32, 0.48, 'sine', 0.09);
      tone(ctx, 523.25, 0.44, 0.52, 'sine', 0.08);
      break;
    case 'tap':
    default:
      tone(ctx, 620, 0.0, 0.06, 'sine', 0.07);
      break;
  }
}

export function playNote(freq = 440, duration = 0.34) {
  if (getState()?.muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  ensureCtxRunning(ctx);
  const f = Math.max(120, Math.min(2400, Number(freq) || 440));
  tone(ctx, f, 0.0, duration, 'triangle', 0.15);
  tone(ctx, f * 2, 0.01, duration * 0.72, 'sine', 0.05);
}

function decodeAudioBuffer(ctx, arrayBuf) {
  // Always copy because decodeAudioData detaches the passed ArrayBuffer on Safari/WebKit
  const copy = arrayBuf.slice(0);
  return new Promise((resolve, reject) => {
    try {
      const maybePromise = ctx.decodeAudioData(copy, resolve, reject);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.catch(reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function fetchRawClip(clipId) {
  const cached = lruGet(_rawAudioCache, clipId);
  if (cached) return cached;
  const url = `/audio/cutscenes/${clipId}.m4a?v=${VOICE_CACHE_VER}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading voice clip ${clipId}`);
  }
  const buf = await res.arrayBuffer();
  if (!buf || buf.byteLength < 1000) {
    throw new Error(`Empty voice clip ${clipId}`);
  }
  lruSet(_rawAudioCache, clipId, buf, RAW_CACHE_MAX);
  return buf;
}

export function stopVoiceClip() {
  _voicePlaySeq += 1;
  if (_activeVoiceSource) {
    try {
      _activeVoiceSource.onended = null;
      _activeVoiceSource.stop(0);
      _activeVoiceSource.disconnect();
    } catch {
      // ignore
    }
    _activeVoiceSource = null;
  }
}

export function preloadVoiceClip(clipId) {
  if (!clipId || typeof fetch === 'undefined') return;
  if (_rawAudioCache.has(clipId) || _decodedAudioCache.has(clipId)) return;
  fetchRawClip(clipId).catch(() => {});
}

export function stopSpeaking() {
  stopVoiceClip();
  _speakSeq += 1;
  if (_speakTimer) {
    window.clearTimeout(_speakTimer);
    _speakTimer = null;
  }
  _activeUtterance = null;
  if (!canSpeak()) return;
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function playVoiceClip(clipId, fallbackText = '', { onStart, onEnd, onBlocked } = {}) {
  const s = getState();
  if (s?.muted || s?.narrationMuted) {
    onEnd?.();
    return false;
  }
  stopSpeaking();
  if (!clipId) {
    if (fallbackText) speakText(fallbackText, { onStart, onEnd });
    else onEnd?.();
    return true;
  }

  const ctx = getCtx();
  if (!ctx || typeof fetch === 'undefined') {
    if (fallbackText) speakText(fallbackText, { onStart, onEnd });
    else onEnd?.();
    return false;
  }

  // Kick resume synchronously inside the user gesture callstack on iPadOS Safari
  ensureCtxRunning(ctx);
  const seq = ++_voicePlaySeq;

  (async () => {
    try {
      let audioBuf = lruGet(_decodedAudioCache, clipId);
      if (!audioBuf) {
        const raw = await fetchRawClip(clipId);
        if (seq !== _voicePlaySeq) return;
        audioBuf = await decodeAudioBuffer(ctx, raw);
        if (seq !== _voicePlaySeq) return;
        lruSet(_decodedAudioCache, clipId, audioBuf, DECODED_CACHE_MAX);
      }

      if (ctx.state !== 'running') {
        try {
          await ctx.resume();
        } catch {
          // ignore
        }
      }
      if (seq !== _voicePlaySeq) return;
      if (ctx.state !== 'running') {
        onBlocked?.();
        return;
      }

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.connect(ctx.destination);
      _activeVoiceSource = src;
      src.onended = () => {
        if (_activeVoiceSource === src) _activeVoiceSource = null;
        try {
          src.disconnect();
        } catch {
          // ignore
        }
        if (seq === _voicePlaySeq) onEnd?.();
      };
      src.start(0);
      onStart?.();
    } catch {
      if (seq !== _voicePlaySeq) return;
      if (fallbackText) speakText(fallbackText, { onStart, onEnd });
      else onEnd?.();
    }
  })();

  return true;
}

export function speakText(text, { onStart, onEnd } = {}) {
  const s = getState();
  if (!canSpeak() || !text || s?.muted || s?.narrationMuted) {
    onEnd?.();
    return false;
  }
  stopVoiceClip();
  if (_speakTimer) {
    window.clearTimeout(_speakTimer);
    _speakTimer = null;
  }
  const seq = ++_speakSeq;

  let wasBusy = false;
  try {
    wasBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    if (wasBusy) window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  } catch {
    // ignore
  }

  const doSpeak = () => {
    if (seq !== _speakSeq) return;
    try {
      const utter = new SpeechSynthesisUtterance(String(text));
      const voice = pickBestEnglishVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang || 'en-US';
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.96;
      utter.pitch = 1.05;
      _activeUtterance = utter;
      utter.onstart = () => {
        if (seq === _speakSeq) onStart?.();
      };
      utter.onend = () => {
        if (_activeUtterance === utter) _activeUtterance = null;
        if (seq === _speakSeq) onEnd?.();
      };
      utter.onerror = () => {
        if (_activeUtterance === utter) _activeUtterance = null;
        if (seq === _speakSeq) onEnd?.();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      if (seq === _speakSeq) onEnd?.();
    }
  };

  if (wasBusy) {
    _speakTimer = window.setTimeout(doSpeak, 45);
  } else {
    doSpeak();
  }
  return true;
}
