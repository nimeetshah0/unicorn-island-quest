/* =====================================================================
   Unicorn Island 3D — Pooled Canvas Label Texture Helper
   Reuses a fixed pool of CanvasTextures (zero per-prompt GPU texture
   allocations) with 2-line word wrapping and iPadOS-safe rounded rects.
   ===================================================================== */

import * as THREE from 'three';
import { drawRoundedRect } from '../utils/device.js';

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let curr = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${curr} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      curr = candidate;
    } else {
      lines.push(curr);
      curr = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumed).join(' ');
  if (remaining) {
    let clipped = remaining;
    while (clipped.length > 1 && ctx.measureText(clipped).width > maxWidth) {
      clipped = `${clipped.slice(0, -2)}…`;
    }
    lines.push(clipped);
  }
  return lines.slice(0, maxLines);
}

export function createChoiceLabelPool(count = 3, { width = 512, height = 160, planeW = 2.9, planeH = 0.9 } = {}) {
  const geo = new THREE.PlaneGeometry(planeW, planeH);
  const items = [];

  for (let i = 0; i < count; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, material);
    items.push({ canvas, ctx, texture, material, mesh });
  }

  function setLabel(idx, badge, text, bgColor = '#4f46e5', borderColor = '#fde047') {
    const slot = items[idx];
    if (!slot || !slot.ctx) return;
    const { ctx, texture } = slot;
    ctx.clearRect(0, 0, width, height);

    const pad = 10;
    const w = width - pad * 2;
    const h = height - pad * 2;

    ctx.beginPath();
    drawRoundedRect(ctx, pad, pad, w, h, 34);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Left badge circle (A / B / C / D)
    const cx = pad + 56;
    const cy = height / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.fillStyle = bgColor;
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badge || ''), cx, cy + 2);

    // Wrapped label text
    const textLeft = pad + 112;
    const maxTextW = width - textLeft - pad - 18;
    const rawStr = String(text ?? '');
    const fontSize = rawStr.length <= 8 ? 48 : rawStr.length <= 16 ? 38 : 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lines = wrapLines(ctx, rawStr, maxTextW, 2);
    const lineGap = fontSize * 1.16;
    const startY = cy - ((lines.length - 1) * lineGap) / 2;
    for (let li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li], textLeft, startY + li * lineGap);
    }

    texture.needsUpdate = true;
  }

  function markAllDirty() {
    for (let i = 0; i < items.length; i++) {
      items[i].texture.needsUpdate = true;
    }
  }

  function dispose() {
    for (let i = 0; i < items.length; i++) {
      items[i].texture.dispose();
      items[i].material.dispose();
    }
    geo.dispose();
  }

  return {
    items,
    setLabel,
    markAllDirty,
    dispose,
  };
}
