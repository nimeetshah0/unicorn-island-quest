/* =====================================================================
   Unicorn Island 3D — Device Detection, Old iPadOS Safari Shims &
   Safe PBR Material / Canvas Drawing Helpers
   ===================================================================== */

let _cachedProfile = null;

/**
 * Compute and cache a device capability profile once per page load.
 * Accurately detects iOS / iPadOS (including iPadOS 13+ reporting Macintosh
 * with maxTouchPoints > 1), older Safari versions, and supports ?ipadSafe=1
 * for live testing of the exact iPadOS Safe Mode path in Chromium.
 */
export function getDeviceProfile() {
  if (_cachedProfile) return _cachedProfile;

  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const platform = typeof navigator !== 'undefined' ? (navigator.platform || '') : '';
  const maxTouchPoints = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints || 0) : 0;
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;

  let forceSafe = false;
  try {
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      forceSafe = params.get('ipadSafe') === '1';
    }
  } catch {
    forceSafe = false;
  }

  const isLegacyIOS = /iPad|iPhone|iPod/i.test(ua);
  const isIPadOSDesktopUA = (/Macintosh/i.test(ua) || platform === 'MacIntel') && maxTouchPoints > 1;
  const isIOS = isLegacyIOS || isIPadOSDesktopUA;

  let safariMajor = 0;
  let safariMinor = 0;
  const verMatch = ua.match(/Version\/(\d+)\.(\d+)/i);
  if (verMatch) {
    safariMajor = parseInt(verMatch[1], 10) || 0;
    safariMinor = parseInt(verMatch[2], 10) || 0;
  }

  const isOldSafari =
    forceSafe ||
    (isIOS && safariMajor > 0 && (safariMajor < 16 || (safariMajor === 16 && safariMinor < 4)));
  const useIOSSafeGraphics = forceSafe || isIOS;
  const lowPowerTier = forceSafe || isOldSafari || (isIOS && cores <= 4);

  _cachedProfile = {
    isIOS,
    isOldSafari,
    forceSafe,
    safariMajor,
    safariMinor,
    useIOSSafeGraphics,
    lowPowerTier,
    maxPixelRatio: lowPowerTier ? 1.0 : (useIOSSafeGraphics ? 1.2 : 1.5),
    antialias: !lowPowerTier,
    usePlanarWater: !useIOSSafeGraphics,
    usePhysicalMaterials: !useIOSSafeGraphics,
    useFloatEnv: !useIOSSafeGraphics,
    useDataTextureMipmaps: !useIOSSafeGraphics,
    shadowMapSize: lowPowerTier ? 512 : (useIOSSafeGraphics ? 1024 : 1536),
    terrainSegs: lowPowerTier ? 88 : (useIOSSafeGraphics ? 112 : 144),
    snowCount: lowPowerTier ? 140 : (useIOSSafeGraphics ? 220 : 380),
    disableBackdropBlur: useIOSSafeGraphics,
  };

  return _cachedProfile;
}

/**
 * Draw a rounded rectangle path using universally supported arcTo commands
 * (works on iPadOS 14 / 15.0-15.3 where ctx.roundRect does not exist).
 */
export function drawRoundedRect(ctx, x, y, w, h, r = 8) {
  const rawR = Array.isArray(r) ? (r[0] || 0) : (r || 0);
  const rad = Math.max(0, Math.min(rawR, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

const PHYSICAL_ONLY_KEYS = [
  'sheen',
  'sheenRoughness',
  'sheenColor',
  'clearcoat',
  'clearcoatRoughness',
  'iridescence',
  'iridescenceIOR',
  'iridescenceThicknessRange',
  'ior',
  'specularIntensity',
  'specularColor',
  'transmission',
  'thickness',
  'attenuationColor',
  'attenuationDistance',
];

/**
 * Create a MeshPhysicalMaterial on capable desktop GPUs, or fall back cleanly
 * to a lighter MeshStandardMaterial on iOS/iPadOS Safari to avoid multi-lobe
 * fragment shader stalls and driver glitches on older Apple GPUs.
 */
export function createSafePBRMaterial(THREE, opts = {}) {
  if (getDeviceProfile().usePhysicalMaterials) {
    return new THREE.MeshPhysicalMaterial(opts);
  }
  const cleanOpts = { ...opts };
  for (let i = 0; i < PHYSICAL_ONLY_KEYS.length; i++) {
    delete cleanOpts[PHYSICAL_ONLY_KEYS[i]];
  }
  return new THREE.MeshStandardMaterial(cleanOpts);
}

let _shimsInstalled = false;

/**
 * Install lightweight compatibility shims for older iPadOS Safari (14 / 15.x):
 * - CanvasRenderingContext2D.prototype.roundRect polyfill
 * - <dialog> showModal / close / open shim if missing
 * - html.is-ios-safari class toggle for WebKit-over-WebGL blur mitigation
 * - gesturestart/gesturechange/gestureend zoom prevention
 */
export function installSafariCompatShims() {
  if (_shimsInstalled || typeof document === 'undefined') return;
  _shimsInstalled = true;

  const profile = getDeviceProfile();

  // 1. Canvas roundRect polyfill (Safari < 15.4)
  if (
    typeof CanvasRenderingContext2D !== 'undefined' &&
    typeof CanvasRenderingContext2D.prototype.roundRect !== 'function'
  ) {
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, radii = 0) {
      drawRoundedRect(this, x, y, w, h, radii);
      return this;
    };
  }

  // 2. Toggle iOS Safari CSS mitigation class
  if (document.documentElement) {
    document.documentElement.classList.toggle('is-ios-safari', profile.disableBackdropBlur);
  }

  // 3. Native <dialog> fallback shim (Safari < 15.4)
  const testDialog = document.createElement('dialog');
  const needsDialogShim =
    typeof HTMLDialogElement === 'undefined' ||
    typeof testDialog.showModal !== 'function';

  if (needsDialogShim) {
    const dialogs = document.querySelectorAll('dialog');
    const closeDialog = (dlg) => {
      if (!dlg.hasAttribute('open')) return;
      dlg.removeAttribute('open');
      dlg.classList.remove('is-shim-open');
      dlg.dispatchEvent(new Event('close'));
    };

    dialogs.forEach((dlg) => {
      Object.defineProperty(dlg, 'open', {
        configurable: true,
        get() {
          return dlg.hasAttribute('open');
        },
        set(val) {
          if (val) {
            dlg.setAttribute('open', '');
            dlg.classList.add('is-shim-open');
          } else {
            dlg.removeAttribute('open');
            dlg.classList.remove('is-shim-open');
          }
        },
      });
      dlg.showModal = () => {
        dlg.setAttribute('open', '');
        dlg.classList.add('is-shim-open');
      };
      dlg.close = (returnValue) => {
        if (returnValue !== undefined) dlg.returnValue = String(returnValue);
        closeDialog(dlg);
      };
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg && dlg.getAttribute('closedby') === 'any') {
          closeDialog(dlg);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openList = document.querySelectorAll('dialog[open].is-shim-open');
      const top = openList[openList.length - 1];
      if (top) closeDialog(top);
    });
  }

  // 4. Prevent accidental Safari pinch-zoom gestures during multi-touch play
  const blockGesture = (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    e.preventDefault();
  };
  document.addEventListener('gesturestart', blockGesture, { passive: false });
  document.addEventListener('gesturechange', blockGesture, { passive: false });
  document.addEventListener('gestureend', blockGesture, { passive: false });
}
