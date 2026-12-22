import * as THREE from 'three';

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
      uSunDir: { value: new THREE.Vector3(42, 34, 44).normalize() },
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

        // Rich Rayleigh/Mie Alpine Day sky palette
        vec3 dayZenith  = vec3(0.110, 0.341, 0.620); // #1c579e deep cobalt
        vec3 dayMid     = vec3(0.408, 0.698, 0.910); // #68b2e8 crisp alpine blue
        vec3 dayHorizon = vec3(1.000, 0.922, 0.816); // #ffebd0 warm sunlit horizon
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
        vec3 dayCelestial = vec3(1.0, 0.94, 0.80) * (mieGlow + sunHalo + sunDisc * 1.45);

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
      uSunDir: { value: new THREE.Vector3(42, 34, 44).normalize() },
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
