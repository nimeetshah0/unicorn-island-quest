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
      uSunDir: { value: new THREE.Vector3(0.45, 0.58, -0.68).normalize() },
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

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        float horizonMask = 1.0 - smoothstep(0.0, 0.35, h);

        // Alpine Day sky palette
        vec3 dayZenith = vec3(0.20, 0.49, 0.88);
        vec3 dayMid    = vec3(0.48, 0.78, 0.98);
        vec3 dayHorizon = vec3(0.95, 0.93, 0.88);
        vec3 daySky = mix(dayMid, dayZenith, smoothstep(0.08, 0.82, h));
        daySky = mix(daySky, dayHorizon, horizonMask * 0.88);

        // Magical Twilight sky palette
        vec3 twZenith  = vec3(0.05, 0.07, 0.22);
        vec3 twMid     = vec3(0.18, 0.14, 0.44);
        vec3 twHorizon = vec3(0.55, 0.28, 0.58);
        vec3 twSky = mix(twMid, twZenith, smoothstep(0.1, 0.78, h));
        twSky = mix(twSky, twHorizon, horizonMask * 0.82);

        vec3 skyColor = mix(daySky, twSky, uSkyFactor);

        // Below-horizon soft bounce tint for water reflections
        if (dir.y < 0.0) {
          vec3 lowDay = vec3(0.68, 0.84, 0.95);
          vec3 lowTw = vec3(0.16, 0.14, 0.34);
          skyColor = mix(skyColor, mix(lowDay, lowTw, uSkyFactor), smoothstep(0.0, -0.25, dir.y));
        }

        // Sun (Day) & Moon (Twilight) disc + soft glow
        vec3 sunDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sunDir), 0.0);
        float sunDisc = smoothstep(0.9965, 0.9985, sunDot);
        float sunHalo = pow(sunDot, 12.0) * 0.35 + pow(sunDot, 64.0) * 0.45;
        vec3 dayCelestial = vec3(1.0, 0.95, 0.78) * (sunHalo + sunDisc * 1.35);

        vec3 moonDir = normalize(vec3(-0.42, 0.44, -0.78));
        float moonDot = max(dot(dir, moonDir), 0.0);
        float moonDisc = smoothstep(0.9972, 0.9987, moonDot);
        float moonHalo = pow(moonDot, 18.0) * 0.25 + pow(moonDot, 90.0) * 0.4;
        vec3 twCelestial = vec3(0.84, 0.91, 1.0) * (moonHalo + moonDisc * 1.15);

        skyColor += mix(dayCelestial, twCelestial, uSkyFactor);

        // Soft wispy alpine clouds
        if (dir.y > 0.02) {
          vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.6 + vec2(uTime * 0.008, -uTime * 0.003);
          float c1 = noise2D(cloudUv * 2.1);
          float c2 = noise2D(cloudUv * 4.3 + vec2(3.7, 1.9));
          float cloudMask = smoothstep(0.56, 0.86, c1 * 0.65 + c2 * 0.35);
          cloudMask *= smoothstep(0.02, 0.18, dir.y) * (1.0 - smoothstep(0.65, 0.95, dir.y));
          vec3 cloudDay = vec3(1.0, 0.99, 0.97);
          vec3 cloudTw = vec3(0.52, 0.42, 0.68);
          skyColor = mix(skyColor, mix(cloudDay, cloudTw, uSkyFactor), cloudMask * mix(0.45, 0.22, uSkyFactor));
        }

        // Procedural twinkling starfield (prominent in twilight)
        if (dir.y > 0.03) {
          float az = atan(dir.z, dir.x);
          vec2 starGrid = vec2(az * 24.0, asin(clamp(dir.y, -1.0, 1.0)) * 34.0);
          vec2 cell = floor(starGrid);
          vec2 local = fract(starGrid) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.91) {
            vec2 offset = (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.55;
            float dist = length(local - offset);
            float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + rnd * 4.0) + rnd * 62.83);
            float star = smoothstep(0.11, 0.015, dist) * twinkle;
            float starVis = smoothstep(0.03, 0.25, dir.y) * smoothstep(0.25, 0.92, uSkyFactor);
            vec3 starCol = mix(vec3(0.85, 0.93, 1.0), vec3(1.0, 0.94, 0.8), fract(rnd * 17.3));
            skyColor += starCol * star * starVis * 1.15;
          }
        }

        // Shimmering emerald / teal / violet Northern Lights aurora ribbons
        if (dir.y > 0.08) {
          float auroraVis = smoothstep(0.08, 0.28, dir.y) * (1.0 - smoothstep(0.68, 0.94, dir.y));
          float bandCoord = dir.x * 2.8 + sin(dir.z * 3.2 + uTime * 0.22) * 0.65;
          float wave1 = sin(bandCoord * 2.6 + uTime * 0.35 + noise2D(vec2(dir.x * 4.0, uTime * 0.12)) * 1.8);
          float wave2 = cos(bandCoord * 1.8 - uTime * 0.28 + dir.z * 2.1);

          float curtain1 = pow(clamp(1.0 - abs(dir.y - (0.34 + wave1 * 0.085)) * 5.2, 0.0, 1.0), 1.9);
          float curtain2 = pow(clamp(1.0 - abs(dir.y - (0.44 + wave2 * 0.075)) * 5.8, 0.0, 1.0), 2.1);
          float shimmer = 0.68 + 0.32 * sin(dir.x * 16.0 - uTime * 0.9 + dir.z * 9.0);

          vec3 auroraEmerald = vec3(0.14, 0.95, 0.68);
          vec3 auroraCyan    = vec3(0.20, 0.82, 0.98);
          vec3 auroraViolet  = vec3(0.68, 0.34, 0.98);

          vec3 ribbonColor = mix(auroraEmerald, auroraCyan, 0.4 + 0.4 * sin(dir.x * 3.5 + uTime * 0.2));
          vec3 ribbonColor2 = mix(auroraViolet, auroraEmerald, 0.45 + 0.45 * cos(dir.z * 3.0 - uTime * 0.25));

          vec3 aurora = (ribbonColor * curtain1 + ribbonColor2 * curtain2) * shimmer * auroraVis;
          // Subtle magical shimmer even in day, full vivid display in twilight
          float auroraStrength = mix(0.12, 0.72, uSkyFactor);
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
      uSunDir: { value: new THREE.Vector3(0.45, 0.58, -0.68).normalize() },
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

      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);

        // Multi-octave animated ripple normal perturbation
        float nx = cos(p.x * 0.42 + uTime * 1.2) * 0.09
                 + sin(p.y * 0.65 - uTime * 1.55) * 0.06
                 + cos((p.x + p.y) * 0.9 + uTime * 2.1) * 0.035;
        float nz = sin(p.y * 0.38 + uTime * 1.05) * 0.09
                 + cos(p.x * 0.61 + uTime * 1.4) * 0.06
                 + sin((p.x - p.y) * 0.85 - uTime * 1.9) * 0.035;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Fresnel reflection factor
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

        // Deep coastal inlet teal -> twilight midnight sapphire
        vec3 deepDay   = vec3(0.04, 0.36, 0.56);
        vec3 shallDay  = vec3(0.14, 0.68, 0.78);
        vec3 deepTw    = vec3(0.05, 0.14, 0.32);
        vec3 shallTw   = vec3(0.16, 0.36, 0.58);

        float shallowBand = 1.0 - smoothstep(uShoreRadius - 2.0, uShoreRadius + 24.0, r);
        vec3 waterBase = mix(
          mix(deepDay, shallDay, shallowBand),
          mix(deepTw, shallTw, shallowBand),
          uSkyFactor
        );

        vec3 skyReflDay = vec3(0.68, 0.88, 1.0);
        vec3 skyReflTw  = vec3(0.32, 0.28, 0.62);
        vec3 col = mix(waterBase, mix(skyReflDay, skyReflTw, uSkyFactor), fresnel * 0.72);

        // Sparkling sun/moon specular glints
        vec3 L = normalize(mix(uSunDir, vec3(-0.42, 0.44, -0.78), uSkyFactor));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0);
        float microGrid = hash21(floor(p * 1.6 + vec2(uTime * 0.35, -uTime * 0.28)));
        float sparkle = smoothstep(0.955, 0.998, microGrid) * (0.45 + 0.55 * sin(uTime * 5.0 + microGrid * 40.0));
        vec3 glintCol = mix(vec3(1.0, 0.97, 0.86), vec3(0.75, 0.92, 1.0), uSkyFactor);
        col += glintCol * (spec * 1.25 + sparkle * 0.42 * (0.4 + fresnel));

        // Soft animated shoreline foam around the island edge
        float shoreWave = sin(r * 0.95 - uTime * 2.0 + sin(p.x * 0.22) * 1.5) * 0.5 + 0.5;
        float foamEdge = smoothstep(uShoreRadius + 7.5, uShoreRadius - 0.5, r)
                       * smoothstep(uShoreRadius - 6.0, uShoreRadius + 1.5, r);
        float foamLine = smoothstep(0.35, 0.82, shoreWave) * foamEdge;
        float staticFoam = smoothstep(uShoreRadius + 3.2, uShoreRadius - 0.2, r)
                         * (1.0 - smoothstep(uShoreRadius + 3.4, uShoreRadius + 6.0, r));
        vec3 foamCol = mix(vec3(0.92, 0.98, 1.0), vec3(0.72, 0.84, 0.98), uSkyFactor);
        col = mix(col, foamCol, clamp(foamLine * 0.65 + staticFoam * 0.38, 0.0, 0.82));

        // Subtle outer distance alpha fade so horizon blends softly
        float edgeFade = 1.0 - smoothstep(138.0, 210.0, r);
        float alpha = mix(0.84, 0.94, fresnel) * edgeFade;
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
        // 6 luminous rainbow bands across vUv.y (0..1)
        float t = clamp(vUv.y, 0.0, 1.0);
        vec3 c0 = vec3(1.00, 0.28, 0.38); // red-rose
        vec3 c1 = vec3(1.00, 0.62, 0.22); // orange
        vec3 c2 = vec3(1.00, 0.92, 0.32); // yellow
        vec3 c3 = vec3(0.24, 0.92, 0.56); // green
        vec3 c4 = vec3(0.26, 0.66, 1.00); // blue
        vec3 c5 = vec3(0.68, 0.38, 1.00); // violet

        vec3 col = c0;
        col = mix(col, c1, smoothstep(0.08, 0.24, t));
        col = mix(col, c2, smoothstep(0.26, 0.42, t));
        col = mix(col, c3, smoothstep(0.44, 0.60, t));
        col = mix(col, c4, smoothstep(0.62, 0.78, t));
        col = mix(col, c5, smoothstep(0.80, 0.94, t));

        // Soft top/bottom and arch-foot feathering
        float edgeY = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.86, 1.0, t));
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float shimmer = 0.84 + 0.16 * sin(vUv.x * 18.0 - uTime * 1.4 + t * 5.0);
        float nightBoost = mix(1.0, 1.25, uSkyFactor);

        float alpha = edgeY * edgeX * shimmer * uOpacity * nightBoost;
        gl_FragColor = vec4(col * (0.95 + 0.18 * shimmer), alpha);
      }
    `,
  });
}
