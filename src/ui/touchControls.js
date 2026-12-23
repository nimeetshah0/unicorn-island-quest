/* =====================================================================
   Unicorn Island 3D — Roblox-on-iPad Persistent Touch Controls
   Lives outside #hud-root so HUD re-renders never cancel an active touch.
   Exports: initTouchControls(rootEl, callbacks)
   ===================================================================== */

export function initTouchControls(rootEl, callbacks = {}) {
  if (!rootEl) {
    return {
      setVisible() {},
      setRiding() {},
      setParked() {},
      setMounting() {},
      setGlideHint() {},
      dispose() {},
    };
  }

  rootEl.textContent = '';

  // ── Left Virtual Thumbstick ──────────────────────────────────────────
  const stickZone = document.createElement('div');
  stickZone.className = 'roblox-stick-zone';
  stickZone.setAttribute('role', 'group');
  stickZone.setAttribute('aria-label', 'Movement thumbstick');

  const stickBase = document.createElement('div');
  stickBase.className = 'roblox-stick-base';

  const stickKnob = document.createElement('div');
  stickKnob.className = 'roblox-stick-knob';

  stickBase.appendChild(stickKnob);
  stickZone.appendChild(stickBase);

  // ── Right Action Pad (Ride / Jump) ───────────────────────────────────
  const actionPad = document.createElement('div');
  actionPad.className = 'roblox-action-pad';
  actionPad.setAttribute('role', 'group');
  actionPad.setAttribute('aria-label', 'Action buttons');

  const rideBtn = document.createElement('button');
  rideBtn.type = 'button';
  rideBtn.className = 'roblox-ride-btn';
  rideBtn.setAttribute('aria-label', 'Ride unicorn');
  rideBtn.innerHTML = '<span class="roblox-btn-icon" aria-hidden="true">🦄</span><span class="roblox-btn-label">Ride</span>';

  const jumpBtn = document.createElement('button');
  jumpBtn.type = 'button';
  jumpBtn.className = 'roblox-jump-btn';
  jumpBtn.setAttribute('aria-label', 'Jump');
  jumpBtn.innerHTML = '<span class="roblox-btn-icon" aria-hidden="true">↑</span><span class="roblox-btn-label">Jump</span>';

  actionPad.append(rideBtn, jumpBtn);
  rootEl.append(stickZone, actionPad);

  // Thumbstick pointer tracking (bound on window so drags never drop outside the stick box on old iPadOS Safari)
  const MAX_RADIUS = 42;
  const DEADZONE = 0.10;
  let stickPointerId = null;
  let centerX = 0;
  let centerY = 0;

  function setKnobOffset(dx, dy) {
    stickKnob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  }

  function resetStick() {
    stickPointerId = null;
    stickZone.classList.remove('is-active');
    stickBase.style.left = '';
    stickBase.style.top = '';
    setKnobOffset(0, 0);
    callbacks.onMove?.(0, 0);
  }

  function updateStickFromPointer(clientX, clientY) {
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    let dist = Math.hypot(dx, dy);

    // Roblox-style floating follow-stick: gently drag center when thumb pushes well past rim
    const followLimit = MAX_RADIUS * 1.42;
    if (dist > followLimit) {
      const pull = dist - followLimit;
      const nx = dx / dist;
      const ny = dy / dist;
      const rect = stickZone.getBoundingClientRect();
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      centerX = Math.max(48, Math.min(vw * 0.46, centerX + nx * pull));
      centerY = Math.max(vh * 0.45, Math.min(vh - 48, centerY + ny * pull));
      stickBase.style.left = `${centerX - rect.left}px`;
      stickBase.style.top = `${centerY - rect.top}px`;
      dx = clientX - centerX;
      dy = clientY - centerY;
      dist = Math.hypot(dx, dy);
    }

    if (dist > MAX_RADIUS) {
      const s = MAX_RADIUS / dist;
      dx *= s;
      dy *= s;
    }
    setKnobOffset(dx, dy);

    // Radial deadzone + smooth non-linear analog response curve
    const rawMag = Math.min(1, dist / MAX_RADIUS);
    if (rawMag <= DEADZONE) {
      callbacks.onMove?.(0, 0);
      return;
    }
    const remapped = (rawMag - DEADZONE) / (1 - DEADZONE);
    const curved = 0.42 * remapped + 0.58 * remapped * remapped;
    const dirX = dist > 0.0001 ? dx / dist : 0;
    const dirY = dist > 0.0001 ? -dy / dist : 0;
    // Normalize: +X = right, +Y = forward (pushing stick UP on screen)
    callbacks.onMove?.(dirX * curved, dirY * curved);
  }

  function onStickDown(e) {
    if (stickPointerId !== null) return;
    e.stopPropagation();
    e.preventDefault();
    stickPointerId = e.pointerId;
    stickZone.classList.add('is-active');

    const rect = stickZone.getBoundingClientRect();
    const baseHalf = 59; // 118px / 2
    const relX = Math.max(baseHalf * 0.65, Math.min(rect.width - baseHalf * 0.65, e.clientX - rect.left));
    const relY = Math.max(baseHalf * 0.65, Math.min(rect.height - baseHalf * 0.65, e.clientY - rect.top));
    stickBase.style.left = `${relX}px`;
    stickBase.style.top = `${relY}px`;
    centerX = rect.left + relX;
    centerY = rect.top + relY;
    updateStickFromPointer(e.clientX, e.clientY);
  }

  function onStickMove(e) {
    if (stickPointerId === null || e.pointerId !== stickPointerId) return;
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  }

  function onStickUp(e) {
    if (stickPointerId === null || e.pointerId !== stickPointerId) return;
    resetStick();
  }

  stickZone.addEventListener('pointerdown', onStickDown);
  window.addEventListener('pointermove', onStickMove, { passive: false });
  window.addEventListener('pointerup', onStickUp);
  window.addEventListener('pointercancel', onStickUp);

  // Instant-response zero-latency Jump & Ride buttons
  function bindInstantButton(btn, handler) {
    let suppressNextClick = false;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      suppressNextClick = true;
      btn.classList.add('is-pressed');
      handler?.();
    });
    const clearPress = (e) => {
      e.stopPropagation();
      btn.classList.remove('is-pressed');
    };
    btn.addEventListener('pointerup', clearPress);
    btn.addEventListener('pointercancel', clearPress);
    btn.addEventListener('pointerleave', clearPress);
    // Keyboard accessibility fallback
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      handler?.();
    });
  }

  bindInstantButton(jumpBtn, () => callbacks.onJump?.());
  bindInstantButton(rideBtn, () => callbacks.onToggleRide?.());

  function setVisible(flag) {
    const show = Boolean(flag);
    rootEl.hidden = !show;
    if (!show) resetStick();
  }

  let isCurrentlyRiding = false;
  let isCurrentlyParked = false;
  let isCurrentlyMounting = false;

  function syncRideLabel() {
    rideBtn.classList.toggle('is-riding', isCurrentlyRiding);
    rideBtn.setAttribute('aria-pressed', String(isCurrentlyRiding));
    if (isCurrentlyRiding) {
      rideBtn.setAttribute('aria-label', 'Hop off unicorn');
    } else if (isCurrentlyMounting) {
      rideBtn.setAttribute('aria-label', 'Unicorn is coming to you — tap to cancel');
    } else if (isCurrentlyParked) {
      rideBtn.setAttribute('aria-label', 'Unicorn is stabled — visit stable to call');
    } else {
      rideBtn.setAttribute('aria-label', 'Ride unicorn');
    }
    const lbl = rideBtn.querySelector('.roblox-btn-label');
    if (lbl) {
      lbl.textContent = isCurrentlyRiding
        ? 'Hop Off'
        : isCurrentlyMounting
          ? 'Coming…'
          : isCurrentlyParked
            ? 'Stabled'
            : 'Ride';
    }
  }

  function setRiding(flag) {
    isCurrentlyRiding = Boolean(flag);
    if (isCurrentlyRiding) isCurrentlyMounting = false;
    syncRideLabel();
  }

  function setParked(flag) {
    isCurrentlyParked = Boolean(flag);
    syncRideLabel();
  }

  function setMounting(flag) {
    isCurrentlyMounting = Boolean(flag);
    syncRideLabel();
  }

  function setGlideHint(flag) {
    const glide = Boolean(flag);
    const lbl = jumpBtn.querySelector('.roblox-btn-label');
    if (lbl) lbl.textContent = glide ? 'Glide' : 'Jump';
  }

  function dispose() {
    stickZone.removeEventListener('pointerdown', onStickDown);
    window.removeEventListener('pointermove', onStickMove);
    window.removeEventListener('pointerup', onStickUp);
    window.removeEventListener('pointercancel', onStickUp);
  }

  return { setVisible, setRiding, setParked, setMounting, setGlideHint, dispose };
}
