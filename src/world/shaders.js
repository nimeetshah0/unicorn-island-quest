import * as THREE from 'three';
import { getDeviceProfile } from '../utils/device.js';

/**
 * Custom GLSL atmospheric sky dome shader.
 * Smoothly transitions between crisp Alpine Day (uSkyFactor = 0.0)
 * and Magical Twilight (uSkyFactor = 1.0) with twinkling stars
 * and shimmering emerald/violet Northern Lights aurora ribbons.
 */
export function createSkyDomeMaterial(skyMode = 'day') {
  const initialFactor = skyMode === 'twilight' ? 1.0 : 0.0;

  return new THREE.ShaderMaterial({
    name: 'UnicornSkyDomeShader',
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: initialFactor },
      uSunnyFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(44, 28, 42).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSkyFactor;
      uniform float uSunnyFactor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          val += amp * noise2D(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        float horizonMask = pow(1.0 - smoothstep(0.0, 0.42, h), 1.65);

        // Rich Rayleigh/Mie Alpine Day sky palette, warmed & brightened in Sunny World
        vec3 winterZenith  = vec3(0.110, 0.341, 0.620); // #1c579e deep cobalt
        vec3 winterMid     = vec3(0.408, 0.698, 0.910); // #68b2e8 crisp alpine blue
        vec3 winterHorizon = vec3(1.000, 0.922, 0.816); // #ffebd0 warm sunlit horizon
        vec3 sunnyZenith   = vec3(0.080, 0.440, 0.800);
        vec3 sunnyMid      = vec3(0.380, 0.780, 0.980);
        vec3 sunnyHorizon  = vec3(1.000, 0.960, 0.840);
        vec3 dayZenith  = mix(winterZenith, sunnyZenith, uSunnyFactor);
        vec3 dayMid     = mix(winterMid, sunnyMid, uSunnyFactor);
        vec3 dayHorizon = mix(winterHorizon, sunnyHorizon, uSunnyFactor);
        vec3 daySky = mix(dayMid, dayZenith, smoothstep(0.06, 0.78, h));
        daySky = mix(daySky, dayHorizon, horizonMask * 0.90);

        // Deep starry sapphire Magical Twilight sky palette
        vec3 twZenith  = vec3(0.032, 0.055, 0.165);
        vec3 twMid     = vec3(0.088, 0.115, 0.320);
        vec3 twHorizon = vec3(0.280, 0.180, 0.420);
        vec3 twSky = mix(twMid, twZenith, smoothstep(0.08, 0.75, h));
        twSky = mix(twSky, twHorizon, horizonMask * 0.82);

        vec3 skyColor = mix(daySky, twSky, uSkyFactor);

        // Below-horizon soft snow-bounce tint for water & PBR reflections
        if (dir.y < 0.0) {
          vec3 lowDay = vec3(0.56, 0.74, 0.90);
          vec3 lowTw = vec3(0.09, 0.11, 0.24);
          skyColor = mix(skyColor, mix(lowDay, lowTw, uSkyFactor), smoothstep(0.0, -0.28, dir.y));
        }

        // Mie forward scattering + soft glowing sun disc (Day)
        vec3 sunDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sunDir), 0.0);
        float mieGlow = pow(sunDot, 5.0) * 0.26 * (0.4 + 0.6 * horizonMask);
        float sunHalo = pow(sunDot, 16.0) * 0.36 + pow(sunDot, 96.0) * 0.55;
        float sunDisc = smoothstep(0.9968, 0.9988, sunDot);
        vec3 dayCelestial = vec3(1.0, 0.94, 0.80) * (mieGlow + sunHalo + sunDisc * 1.45) * (1.0 + uSunnyFactor * 0.25);

        // Crisp glowing crescent moon (Twilight)
        vec3 moonDir = normalize(vec3(-0.42, 0.42, -0.80));
        float moonDot = max(dot(dir, moonDir), 0.0);
        float moonOuter = smoothstep(0.9970, 0.9980, moonDot);
        vec3 moonCutDir = normalize(moonDir + vec3(0.022, 0.015, 0.0));
        float moonInner = smoothstep(0.9972, 0.9982, max(dot(dir, moonCutDir), 0.0));
        float crescent = clamp(moonOuter - moonInner * 0.96, 0.0, 1.0);
        float moonHalo = pow(moonDot, 18.0) * 0.22 + pow(moonDot, 90.0) * 0.35;
        vec3 twCelestial = vec3(0.86, 0.93, 1.0) * (moonHalo + crescent * 1.45);

        skyColor += mix(dayCelestial, twCelestial, uSkyFactor);

        // Layered drifting wispy alpine clouds (prominent in Day, subtle backlit in Twilight)
        if (dir.y > 0.02) {
          float fadeEdge = smoothstep(0.02, 0.16, dir.y) * (1.0 - smoothstep(0.68, 0.96, dir.y));
          // High wispy cirrus layer
          vec2 uvHigh = dir.xz / (dir.y + 0.24) * 1.35 + vec2(uTime * 0.0055, -uTime * 0.0022);
          float highC = fbm(uvHigh * vec2(1.8, 0.95));
          float highMask = smoothstep(0.50, 0.82, highC) * fadeEdge;

          // Lower drifting cumulus wisps with warm sunward rim shading
          vec2 uvLow = dir.xz / (dir.y + 0.34) * 1.9 + vec2(uTime * 0.0095, -uTime * 0.0038);
          float lowC = fbm(uvLow * 1.55 + vec2(4.2, 2.7));
          float lowShadowSample = fbm(uvLow * 1.55 + vec2(4.2, 2.7) + sunDir.xz * 0.08);
          float lowMask = smoothstep(0.54, 0.80, lowC) * fadeEdge;
          float cloudLit = clamp(0.58 + (lowC - lowShadowSample) * 2.2 + pow(sunDot, 4.0) * 0.35, 0.25, 1.0);

          vec3 cDayLit = mix(vec3(1.0, 0.97, 0.92), vec3(1.0, 0.91, 0.78), pow(sunDot, 3.0) * 0.55);
          vec3 cDayShade = vec3(0.68, 0.79, 0.91);
          vec3 cDay = mix(cDayShade, cDayLit, cloudLit);
          vec3 cTw = mix(vec3(0.18, 0.22, 0.42), vec3(0.42, 0.36, 0.62), cloudLit * 0.65);

          vec3 cloudCol = mix(cDay, cTw, uSkyFactor);
          skyColor = mix(skyColor, mix(vec3(0.96, 0.98, 1.0), vec3(0.32, 0.36, 0.56), uSkyFactor), highMask * mix(0.28, 0.14, uSkyFactor));
          skyColor = mix(skyColor, cloudCol, lowMask * mix(0.52, 0.22, uSkyFactor));
        }

        // Procedural twinkling starfield (prominent in Twilight)
        if (dir.y > 0.03) {
          float az = atan(dir.z, dir.x);
          vec2 starGrid = vec2(az * 28.0, asin(clamp(dir.y, -1.0, 1.0)) * 38.0);
          vec2 cell = floor(starGrid);
          vec2 local = fract(starGrid) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.895) {
            vec2 offset = (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.58;
            float dist = length(local - offset);
            float twinkle = 0.52 + 0.48 * sin(uTime * (2.0 + rnd * 4.5) + rnd * 62.83);
            float star = smoothstep(0.115, 0.012, dist) * twinkle;
            float starVis = smoothstep(0.03, 0.24, dir.y) * smoothstep(0.22, 0.88, uSkyFactor);
            vec3 starCol = mix(vec3(0.84, 0.93, 1.0), vec3(1.0, 0.93, 0.78), fract(rnd * 17.3));
            skyColor += starCol * star * starVis * 1.25;
          }
        }

        // Sweeping emerald / cyan / violet Northern Lights aurora curtains
        if (dir.y > 0.08) {
          float auroraVis = smoothstep(0.08, 0.26, dir.y) * (1.0 - smoothstep(0.68, 0.94, dir.y));
          float bandCoord = dir.x * 2.6 + sin(dir.z * 3.1 + uTime * 0.20) * 0.72;
          float warp = fbm(vec2(dir.x * 2.8 + uTime * 0.04, dir.z * 2.8 - uTime * 0.03));
          float wave1 = sin(bandCoord * 2.4 + uTime * 0.32 + warp * 2.2);
          float wave2 = cos(bandCoord * 1.7 - uTime * 0.26 + dir.z * 2.0 + warp * 1.6);

          float curtain1 = pow(clamp(1.0 - abs(dir.y - (0.33 + wave1 * 0.095)) * 4.6, 0.0, 1.0), 1.8);
          float curtain2 = pow(clamp(1.0 - abs(dir.y - (0.45 + wave2 * 0.085)) * 5.2, 0.0, 1.0), 2.0);
          float rays = 0.60 + 0.40 * sin(dir.x * 22.0 - uTime * 0.95 + dir.z * 11.0 + warp * 4.0);

          vec3 auroraEmerald = vec3(0.10, 0.95, 0.66);
          vec3 auroraCyan    = vec3(0.18, 0.80, 0.98);
          vec3 auroraViolet  = vec3(0.64, 0.30, 0.98);

          vec3 ribbonColor = mix(auroraEmerald, auroraCyan, 0.4 + 0.4 * sin(dir.x * 3.2 + uTime * 0.18));
          vec3 ribbonColor2 = mix(auroraViolet, auroraEmerald, 0.45 + 0.45 * cos(dir.z * 2.8 - uTime * 0.22));

          vec3 aurora = (ribbonColor * curtain1 + ribbonColor2 * curtain2) * rays * auroraVis;
          float auroraStrength = mix(0.05, 0.86, uSkyFactor);
          skyColor += aurora * auroraStrength;
        }

        gl_FragColor = vec4(skyColor, 1.0);
      }
    `,
  });
}

/**
 * Generate a seamless tileable 256x256 tangent-space water normal map
 * analytically from 5 periodic octaves of directional gravity & capillary waves.
 * Used by THREE.Water for crisp animated surface ripples.
 */
export function createWaterNormalMap() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const twoPi = Math.PI * 2;

  // Periodic wave components: (freqX, freqY, amp, phase)
  const waves = [
    [2, 3, 0.34, 0.4],
    [4, -3, 0.24, 1.7],
    [-5, 6, 0.16, 2.9],
    [9, 7, 0.095, 0.8],
    [13, -11, 0.055, 4.2],
    [-16, -9, 0.035, 5.1],
  ];

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * twoPi;
      let h = 0;
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        h += Math.sin(nx * w[0] + ny * w[1] + w[3]) * w[2];
        h += Math.cos(nx * w[1] - ny * w[0] + w[3] * 1.3) * (w[2] * 0.42);
      }
      heights[y * size + x] = h;
    }
  }

  const data = new Uint8Array(size * size * 4);
  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(dX, dY, 1.0);

      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(((-dX / len) * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(((-dY / len) * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(((1.0 / len) * 0.5 + 0.5) * 255)));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  if (getDeviceProfile().useDataTextureMipmaps) {
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
  } else {
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL shader for the submerged riverbed of the Sanctuary Glacial Pond.
 * Renders wet alpine slate-sand & smooth cobbles with animated dual-layer
 * Voronoi sunlight caustics shimmering beneath the clear water.
 */
export function createRiverbedCausticsMaterial() {
  return new THREE.ShaderMaterial({
    name: 'UnicornRiverbedCausticsShader',
    fog: true,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: 0 },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uSkyFactor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float voronoi(vec2 p, float t) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.45 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            md = min(md, dot(r, r));
          }
        }
        return sqrt(md);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float distEdge = length((vUv - 0.5) * 2.0);
        float depth = clamp(1.0 - distEdge, 0.0, 1.0);

        // Wet alpine slate-sand & smooth submerged river cobble pattern
        float pebble = voronoi(p * 3.1, 0.0);
        float sandGrain = fract(sin(dot(floor(p * 18.0), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 shallowBed = vec3(0.24, 0.30, 0.34);
        vec3 deepBed = vec3(0.05, 0.14, 0.19);
        vec3 cobbleCol = mix(vec3(0.14, 0.19, 0.23), vec3(0.32, 0.36, 0.38), smoothstep(0.18, 0.72, pebble));
        vec3 bed = mix(shallowBed, deepBed, smoothstep(0.05, 0.75, depth));
        bed = mix(bed, cobbleCol, 0.45 + 0.15 * sandGrain);

        // Dual-layer animated Voronoi sunlight caustics
        float c1 = voronoi(p * 2.4 + vec2(uTime * 0.22, -uTime * 0.14), uTime * 1.15);
        float c2 = voronoi(p * 3.2 - vec2(uTime * 0.16, uTime * 0.21) + 4.3, uTime * 0.92);
        float caustic = pow(clamp(1.0 - abs(c1 - c2) * 1.65, 0.0, 1.0), 4.0) * 0.72
                      + pow(smoothstep(0.32, 0.92, c1), 3.0) * 0.45;
        vec3 causticDay = vec3(0.55, 0.94, 0.98);
        vec3 causticTw = vec3(0.20, 0.68, 0.85);
        vec3 causticCol = mix(causticDay, causticTw, uSkyFactor);

        vec3 col = bed + causticCol * caustic * mix(0.68, 0.32, uSkyFactor) * (0.35 + 0.65 * depth);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * Custom GLSL shader for crystal-clear alpine pools (fountain basin, stable trough,
 * glacier waterfall plunge pool, thermal spring) without extra planar reflection passes.
 */
export function createClearPoolWaterMaterial(options = {}) {
  const shallowHex = options.shallowColor ?? 0x22c4d6;
  const deepHex = options.deepColor ?? 0x0a536c;
  const opacity = options.opacity ?? 0.82;
  const causticStrength = options.causticStrength ?? 0.45;
  const rippleScale = options.rippleScale ?? 2.8;

  return new THREE.ShaderMaterial({
    name: 'UnicornClearPoolWaterShader',
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(44, 28, 42).normalize() },
      uShallowColor: { value: new THREE.Color(shallowHex) },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uOpacity: { value: opacity },
      uCausticStrength: { value: causticStrength },
      uRippleScale: { value: rippleScale },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uSkyFactor;
      uniform float uSunnyFactor;
      uniform vec3 uSunDir;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform float uOpacity;
      uniform float uCausticStrength;
      uniform float uRippleScale;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float voronoi(vec2 p, float t) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + 19.7));
            o = 0.5 + 0.42 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            md = min(md, dot(r, r));
          }
        }
        return sqrt(md);
      }

      void main() {
        vec2 p = vWorldPos.xz * uRippleScale;
        float rimDist = length((vUv - 0.5) * 2.0);

        // Multi-octave animated ripple normal
        float nx = cos(p.x * 1.4 + uTime * 1.8) * 0.08
                 + sin(p.y * 2.2 - uTime * 2.3) * 0.05
                 + cos((p.x - p.y) * 3.1 + uTime * 2.9) * 0.03;
        float nz = sin(p.y * 1.3 + uTime * 1.6) * 0.08
                 + cos(p.x * 2.4 + uTime * 2.1) * 0.05
                 + sin((p.x + p.y) * 2.9 - uTime * 2.6) * 0.03;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 bodyCol = mix(uShallowColor, uDeepColor, smoothstep(0.0, 0.85, 1.0 - rimDist));
        bodyCol = mix(bodyCol, bodyCol * vec3(0.45, 0.58, 0.82), uSkyFactor * 0.72);

        // Underwater shimmering caustics
        float c1 = voronoi(p * 1.15 + vec2(uTime * 0.25, -uTime * 0.18), uTime * 1.4);
        float caustic = pow(smoothstep(0.36, 0.92, c1), 3.0) * uCausticStrength;
        bodyCol += mix(vec3(0.60, 0.95, 1.0), vec3(0.30, 0.72, 0.92), uSkyFactor) * caustic;

        // Sky reflection tint
        vec3 skyDay = mix(vec3(0.95, 0.92, 0.84), vec3(0.30, 0.62, 0.90), clamp(R.y, 0.0, 1.0));
        vec3 skyTw = mix(vec3(0.24, 0.22, 0.45), vec3(0.08, 0.16, 0.36), clamp(R.y, 0.0, 1.0));
        vec3 col = mix(bodyCol, mix(skyDay, skyTw, uSkyFactor), fresnel * 0.72);

        // Sparkling sun/moon specular highlight
        vec3 L = normalize(mix(uSunDir, vec3(-0.42, 0.42, -0.80), uSkyFactor));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 160.0) * 1.4 + pow(max(dot(N, H), 0.0), 32.0) * 0.18;
        col += mix(vec3(1.0, 0.95, 0.84), vec3(0.75, 0.90, 1.0), uSkyFactor) * spec;

        // Subtle rim meniscus foam
        float meniscus = smoothstep(0.84, 0.99, rimDist) * (0.45 + 0.55 * sin(atan(vUv.y - 0.5, vUv.x - 0.5) * 10.0 + uTime * 1.8));
        col = mix(col, vec3(0.92, 0.97, 1.0), meniscus * 0.42);

        gl_FragColor = vec4(col, clamp(uOpacity + fresnel * 0.16 + meniscus * 0.12, 0.0, 0.96));
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * Custom GLSL shader for Glacier Falls — multi-speed turbulent white-water streaks,
 * translucent aerated turquoise core, and frothy plunge spray at the base.
 */
export function createRealisticWaterfallMaterial() {
  return new THREE.ShaderMaterial({
    name: 'UnicornWaterfallShader',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: 0 },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uSkyFactor;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Multi-speed vertical turbulent streaks scrolling downward
        float n1 = noise2D(vec2(vUv.x * 12.0, vUv.y * 5.0 + uTime * 2.1));
        float n2 = noise2D(vec2(vUv.x * 24.0 + 3.1, vUv.y * 9.0 + uTime * 3.4));
        float n3 = noise2D(vec2(vUv.x * 6.0 - 1.7, vUv.y * 3.5 + uTime * 1.4));
        float streak = n1 * 0.5 + n2 * 0.35 + n3 * 0.15;

        // Aerated turquoise core transitioning to white foam streaks
        vec3 coreDay = vec3(0.14, 0.62, 0.78);
        vec3 coreTw = vec3(0.09, 0.34, 0.56);
        vec3 col = mix(mix(coreDay, coreTw, uSkyFactor), vec3(0.92, 0.98, 1.0), smoothstep(0.46, 0.80, streak));

        // Frothy plunge spray at the bottom (vUv.y < 0.22) and crest shimmer at top
        float plunge = smoothstep(0.24, 0.0, vUv.y) * (0.65 + 0.35 * n2);
        float crest = smoothstep(0.84, 1.0, vUv.y) * (0.55 + 0.45 * n1);
        col = mix(col, vec3(0.95, 0.99, 1.0), clamp(plunge * 0.92 + crest * 0.55, 0.0, 1.0));

        // Sunlit edge feathering
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float alpha = edgeX * clamp(0.68 + streak * 0.32 + plunge * 0.28, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * Custom GLSL shader for subtle animated coastal surf foam lapping onto
 * the island pebble shoreline over the reflective THREE.Water ocean.
 */
export function createShoreFoamMaterial() {
  return new THREE.ShaderMaterial({
    name: 'UnicornShoreFoamShader',
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: 0 },
      uShoreInner: { value: 46.5 },
      uShoreOuter: { value: 56.5 },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uSkyFactor;
      uniform float uShoreInner;
      uniform float uShoreOuter;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);
        float n1 = noise2D(p * 0.34 + vec2(uTime * 0.14, -uTime * 0.11));
        float n2 = noise2D(p * 1.05 - vec2(uTime * 0.24, uTime * 0.18));
        float band = smoothstep(uShoreInner, uShoreInner + 2.5, r) * (1.0 - smoothstep(uShoreOuter - 3.2, uShoreOuter, r));
        float wave = sin(r * 1.05 - uTime * 1.8 + n1 * 4.2) * 0.5 + 0.5;
        float foam = smoothstep(0.45, 0.88, wave * (0.55 + 0.65 * n2)) * band;
        vec3 col = mix(vec3(0.94, 0.98, 1.0), vec3(0.68, 0.82, 0.96), uSkyFactor);
        gl_FragColor = vec4(col, foam * 0.68);
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * Stylized coastal inlet water shader with multi-octave animated ripples,
 * Fresnel sky reflection, sun/moon specular glints, and soft shoreline foam.
 */
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    name: 'UnicornWaterShader',
    transparent: true,
    depthWrite: true,
    fog: true,
    uniforms: {
      uTime: { value: 0 },
      uSkyFactor: { value: 0 },
      uSunDir: { value: new THREE.Vector3(44, 28, 42).normalize() },
      uShoreRadius: { value: 52.0 },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 0.14 + uTime * 1.15) * cos(pos.y * 0.12 + uTime * 0.85) * 0.14;
        float w2 = sin((pos.x * 0.27 - pos.y * 0.21) + uTime * 1.65) * 0.06;
        pos.z += w1 + w2;

        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uSkyFactor;
      uniform float uSunnyFactor;
      uniform vec3 uSunDir;
      uniform float uShoreRadius;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);

        // Multi-directional animated swell + capillary ripple normals
        float nx = cos(p.x * 0.34 + uTime * 1.15) * 0.095
                 + sin(p.y * 0.58 - uTime * 1.48) * 0.072
                 + cos((p.x * 0.85 + p.y * 0.62) + uTime * 2.15) * 0.045
                 + sin((p.x * 1.65 - p.y * 1.42) - uTime * 2.75) * 0.025;
        float nz = sin(p.y * 0.32 + uTime * 1.08) * 0.095
                 + cos(p.x * 0.54 + uTime * 1.38) * 0.072
                 + sin((p.x * 0.68 - p.y * 0.92) - uTime * 1.92) * 0.045
                 + cos((p.x * 1.38 + p.y * 1.72) + uTime * 2.55) * 0.025;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        // Sharper physically-inspired Fresnel sky reflection
        float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.2);

        // Deep glacial teal-sapphire absorption
        vec3 deepDay   = vec3(0.025, 0.215, 0.355);
        vec3 shallDay  = vec3(0.105, 0.525, 0.620);
        vec3 deepTw    = vec3(0.028, 0.080, 0.215);
        vec3 shallTw   = vec3(0.100, 0.265, 0.440);

        float shallowBand = 1.0 - smoothstep(uShoreRadius - 2.0, uShoreRadius + 26.0, r);
        vec3 waterBase = mix(
          mix(deepDay, shallDay, pow(shallowBand, 0.85)),
          mix(deepTw, shallTw, pow(shallowBand, 0.85)),
          uSkyFactor
        );

        // Reflected sky gradient matching alpine horizon/zenith
        float reflH = clamp(R.y, 0.0, 1.0);
        vec3 skyReflDay = mix(vec3(0.95, 0.91, 0.83), vec3(0.24, 0.54, 0.84), smoothstep(0.0, 0.65, reflH));
        vec3 skyReflTw  = mix(vec3(0.28, 0.20, 0.46), vec3(0.07, 0.12, 0.30), smoothstep(0.0, 0.65, reflH));
        vec3 col = mix(waterBase, mix(skyReflDay, skyReflTw, uSkyFactor), clamp(fresnel * 0.88, 0.0, 0.90));

        // Crisp sun/moon specular glints + sparkling diamond ripples
        vec3 L = normalize(mix(uSunDir, vec3(-0.42, 0.42, -0.80), uSkyFactor));
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 220.0);
        float specBroad = pow(max(dot(N, H), 0.0), 42.0);
        float microGrid = hash21(floor(p * 1.9 + vec2(uTime * 0.42, -uTime * 0.31)));
        float sparkle = smoothstep(0.945, 0.998, microGrid) * (0.45 + 0.55 * sin(uTime * 5.2 + microGrid * 44.0));
        vec3 glintCol = mix(vec3(1.0, 0.96, 0.86), vec3(0.76, 0.92, 1.0), uSkyFactor);
        col += glintCol * (specTight * 1.65 + specBroad * 0.24 + sparkle * 0.38 * (0.35 + fresnel));

        // Organic noise-broken shoreline foam
        float nFoam = noise2D(p * 0.38 + vec2(uTime * 0.12, -uTime * 0.10));
        float nFine = noise2D(p * 1.15 - vec2(uTime * 0.22, uTime * 0.16));
        float shoreWave = sin(r * 0.88 - uTime * 1.9 + nFoam * 3.8) * 0.5 + 0.5;
        float foamEdge = smoothstep(uShoreRadius + 8.5, uShoreRadius - 0.8, r)
                       * smoothstep(uShoreRadius - 5.5, uShoreRadius + 1.2, r);
        float foamLine = smoothstep(0.42, 0.86, shoreWave * (0.65 + 0.55 * nFine)) * foamEdge;
        float lapFoam = smoothstep(uShoreRadius + 3.4, uShoreRadius - 0.3, r)
                      * (1.0 - smoothstep(uShoreRadius + 2.8, uShoreRadius + 6.2, r))
                      * (0.45 + 0.55 * nFine);
        vec3 foamCol = mix(vec3(0.93, 0.97, 1.0), vec3(0.68, 0.80, 0.96), uSkyFactor);
        col = mix(col, foamCol, clamp(foamLine * 0.62 + lapFoam * 0.48, 0.0, 0.82));

        // Subtle outer distance alpha fade so horizon blends softly
        float edgeFade = 1.0 - smoothstep(138.0, 210.0, r);
        float alpha = mix(0.86, 0.96, fresnel) * edgeFade;
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * Luminous 6-band translucent rainbow arch shader spanning the island sky
 * with gentle iridescent shimmer.
 */
export function createRainbowArchMaterial() {
  return new THREE.ShaderMaterial({
    name: 'UnicornRainbowShader',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.42 },
      uSkyFactor: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSkyFactor;
      varying vec2 vUv;

      void main() {
        // Delicate atmospheric optical rainbow with soft Gaussian spectral falloff
        float t = clamp(vUv.y, 0.0, 1.0);

        float rBand = exp(-pow((t - 0.16) / 0.13, 2.0));
        float oBand = exp(-pow((t - 0.30) / 0.12, 2.0));
        float yBand = exp(-pow((t - 0.44) / 0.12, 2.0));
        float gBand = exp(-pow((t - 0.58) / 0.13, 2.0));
        float bBand = exp(-pow((t - 0.72) / 0.13, 2.0));
        float vBand = exp(-pow((t - 0.86) / 0.12, 2.0));

        vec3 spectral = vec3(0.98, 0.42, 0.40) * rBand
                      + vec3(0.98, 0.66, 0.36) * oBand
                      + vec3(0.96, 0.90, 0.52) * yBand
                      + vec3(0.42, 0.88, 0.64) * gBand
                      + vec3(0.40, 0.70, 0.98) * bBand
                      + vec3(0.66, 0.48, 0.94) * vBand;

        float weightSum = rBand + oBand + yBand + gBand + bBand + vBand + 0.001;
        spectral /= max(weightSum * 0.72, 1.0);

        // Soft mist blend so colors feel refracted through alpine air, never cartoon neon
        vec3 mistCol = mix(vec3(0.94, 0.96, 0.99), vec3(0.55, 0.64, 0.88), uSkyFactor);
        vec3 col = mix(mistCol, spectral, 0.72);

        // Soft radial and arch-foot feathering
        float edgeY = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.78, 1.0, t));
        float edgeX = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
        float shimmer = 0.88 + 0.12 * sin(vUv.x * 12.0 - uTime * 0.9 + t * 3.5);
        float moodAlpha = mix(0.72, 0.95, uSkyFactor);

        float alpha = edgeY * edgeX * shimmer * uOpacity * moodAlpha;
        gl_FragColor = vec4(col * 0.88, alpha);
      }
    `,
  });
}

/**
 * Single-pass animated alpine water shader for iOS / iPadOS Safari.
 * Eliminates expensive planar-reflection FBO double-scene-renders while
 * preserving crisp dual-octave scrolling wave normals, Fresnel sky/aurora
 * reflection, specular sun glints, and exponential fog blending.
 * Exposes matching `time`, `waterColor`, and `sunColor` uniforms for drop-in
 * compatibility with THREE.Water update loops.
 */
export function createFastAlpineWaterMaterial(options = {}) {
  const alpha = options.alpha ?? 0.94;
  return new THREE.ShaderMaterial({
    name: 'UnicornFastAlpineWaterShader',
    transparent: alpha < 1,
    depthWrite: alpha >= 0.99,
    fog: true,
    uniforms: {
      time: { value: 0 },
      waterColor: { value: new THREE.Color(options.waterColor ?? 0x073850) },
      sunColor: { value: new THREE.Color(options.sunColor ?? 0xfff0cc) },
      uSkyFactor: { value: 0 },
      uSunDir: { value: (options.sunDirection ? options.sunDirection.clone() : new THREE.Vector3(44, 28, 42)).normalize() },
      uNormalMap: { value: options.waterNormals || null },
      uRippleScale: { value: options.rippleScale ?? 0.085 },
      uAlpha: { value: alpha },
      uSunSpec: { value: options.sunSpec ?? 1.25 },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float time;
      uniform vec3 waterColor;
      uniform vec3 sunColor;
      uniform float uSkyFactor;
      uniform vec3 uSunDir;
      uniform sampler2D uNormalMap;
      uniform float uRippleScale;
      uniform float uAlpha;
      uniform float uSunSpec;
      varying vec3 vWorldPos;

      void main() {
        vec2 uv1 = vWorldPos.xz * uRippleScale + vec2(time * 0.042, time * 0.026);
        vec2 uv2 = vWorldPos.xz * (uRippleScale * 1.62) + vec2(-time * 0.031, time * 0.038);

        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
        vec2 tilt = (n1.xy + n2.xy) * 0.24;
        vec3 N = normalize(vec3(tilt.x, 1.0, tilt.y));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 R = reflect(-V, N);

        // Schlick Fresnel sky reflection blending alpine day <-> twilight aurora
        float fresnel = 0.08 + 0.92 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 daySkyLow = vec3(0.72, 0.86, 0.96);
        vec3 daySkyHigh = vec3(0.24, 0.56, 0.84);
        vec3 twSkyLow = vec3(0.18, 0.28, 0.48);
        vec3 twSkyHigh = vec3(0.08, 0.34, 0.42);
        vec3 skyDay = mix(daySkyLow, daySkyHigh, clamp(R.y, 0.0, 1.0));
        vec3 skyTw = mix(twSkyLow, twSkyHigh, clamp(R.y, 0.0, 1.0));
        vec3 skyRefl = mix(skyDay, skyTw, uSkyFactor);

        // Crisp specular sun glints + soft broad sheen
        float sunDot = max(dot(R, L), 0.0);
        float glint = pow(sunDot, 96.0) * 1.45 + pow(sunDot, 18.0) * 0.24;

        vec3 col = mix(waterColor, skyRefl, clamp(fresnel * 0.82, 0.08, 0.88));
        col += sunColor * glint * uSunSpec;

        gl_FragColor = vec4(col, uAlpha);
        #include <fog_fragment>
      }
    `,
  });
}
