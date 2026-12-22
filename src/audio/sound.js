/* =====================================================================
   Unicorn Island 3D — Lazy Web Audio Chimes & Read-Aloud Speech Helper
   ===================================================================== */

import { getState } from '../state/gameState.js';

let _ctx = null;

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
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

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
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const f = Math.max(120, Math.min(2400, Number(freq) || 440));
  tone(ctx, f, 0.0, duration, 'triangle', 0.15);
  tone(ctx, f * 2, 0.01, duration * 0.72, 'sine', 0.05);
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

const VOICE_CACHE_VER = '2';
let _activeVoiceAudio = null;
const _preloadedVoiceUrls = new Set();

export function stopVoiceClip() {
  if (_activeVoiceAudio) {
    try {
      _activeVoiceAudio.pause();
      _activeVoiceAudio.currentTime = 0;
    } catch {
      // ignore
    }
    _activeVoiceAudio = null;
  }
}

export function preloadVoiceClip(clipId) {
  if (!clipId || typeof Audio === 'undefined') return;
  const url = `/audio/cutscenes/${clipId}.m4a?v=${VOICE_CACHE_VER}`;
  if (_preloadedVoiceUrls.has(url)) return;
  _preloadedVoiceUrls.add(url);
  try {
    const a = new Audio();
    a.preload = 'auto';
    a.src = url;
  } catch {
    // ignore
  }
}

export function stopSpeaking() {
  stopVoiceClip();
  if (!canSpeak()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function playVoiceClip(clipId, fallbackText = '', { onStart, onEnd, onBlocked } = {}) {
  if (getState()?.muted) {
    onEnd?.();
    return false;
  }
  stopSpeaking();
  if (!clipId || typeof Audio === 'undefined') {
    if (fallbackText) speakText(fallbackText);
    return false;
  }

  const url = `/audio/cutscenes/${clipId}.m4a?v=${VOICE_CACHE_VER}`;
  const audio = new Audio(url);
  _activeVoiceAudio = audio;
  let settled = false;

  audio.addEventListener('playing', () => {
    if (_activeVoiceAudio === audio) onStart?.();
  });
  audio.addEventListener('ended', () => {
    if (_activeVoiceAudio === audio) _activeVoiceAudio = null;
    if (!settled) {
      settled = true;
      onEnd?.();
    }
  });
  audio.addEventListener('error', () => {
    if (_activeVoiceAudio === audio) _activeVoiceAudio = null;
    if (!settled) {
      settled = true;
      if (fallbackText) {
        speakText(fallbackText);
        onEnd?.();
      } else {
        onEnd?.();
      }
    }
  });

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch((err) => {
      if (_activeVoiceAudio === audio) _activeVoiceAudio = null;
      if (err && err.name === 'NotAllowedError') {
        onBlocked?.();
      } else if (!settled) {
        settled = true;
        if (fallbackText) speakText(fallbackText);
        onEnd?.();
      }
    });
  }
  return true;
}

export function speakText(text) {
  if (!canSpeak() || !text || getState()?.muted) return false;
  stopSpeaking();
  try {
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'en-CA';
    utter.rate = 0.96;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
