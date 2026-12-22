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

  // Thumbstick pointer tracking
  const MAX_RADIUS = 42;
  let stickPointerId = null;
  let centerX = 0;
  let centerY = 0;

  function setKnobOffset(dx, dy) {
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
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
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      const s = MAX_RADIUS / dist;
      dx *= s;
      dy *= s;
    }
    setKnobOffset(dx, dy);
    // Normalize: +X = right, +Y = forward (pushing stick UP on screen)
    callbacks.onMove?.(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  }

  function onStickDown(e) {
    if (stickPointerId !== null) return;
    e.stopPropagation();
    e.preventDefault();
    stickPointerId = e.pointerId;
    stickZone.classList.add('is-active');
    try {
      stickZone.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointers
    }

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
    if (e.pointerId !== stickPointerId) return;
    e.stopPropagation();
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  }

  function onStickUp(e) {
    if (e.pointerId !== stickPointerId) return;
    e.stopPropagation();
    resetStick();
  }

  stickZone.addEventListener('pointerdown', onStickDown);
  stickZone.addEventListener('pointermove', onStickMove);
  stickZone.addEventListener('pointerup', onStickUp);
  stickZone.addEventListener('pointercancel', onStickUp);
  stickZone.addEventListener('lostpointercapture', onStickUp);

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

  function setRiding(flag) {
    const riding = Boolean(flag);
    rideBtn.classList.toggle('is-riding', riding);
    rideBtn.setAttribute('aria-pressed', String(riding));
    rideBtn.setAttribute('aria-label', riding ? 'Hop off unicorn' : 'Ride unicorn');
    const lbl = rideBtn.querySelector('.roblox-btn-label');
    if (lbl) lbl.textContent = riding ? 'Hop Off' : 'Ride';
  }

  function setGlideHint(flag) {
    const glide = Boolean(flag);
    const lbl = jumpBtn.querySelector('.roblox-btn-label');
    if (lbl) lbl.textContent = glide ? 'Glide' : 'Jump';
  }

  function dispose() {
    stickZone.removeEventListener('pointerdown', onStickDown);
    stickZone.removeEventListener('pointermove', onStickMove);
    stickZone.removeEventListener('pointerup', onStickUp);
    stickZone.removeEventListener('pointercancel', onStickUp);
    stickZone.removeEventListener('lostpointercapture', onStickUp);
  }

  return { setVisible, setRiding, setGlideHint, dispose };
}
