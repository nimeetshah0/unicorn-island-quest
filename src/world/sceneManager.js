import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createTerrainAndSky, getTerrainHeight } from './terrainAndSky.js';
import { createBiomes } from './biomes.js';

function createSoftParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Create the WebGL2 PBR scene manager for Unicorn Island 3D.
 */
export function createSceneManager(hostEl) {
  const width = hostEl?.clientWidth || window.innerWidth;
  const height = hostEl?.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (hostEl) {
    hostEl.innerHTML = '';
    hostEl.appendChild(renderer.domElement);
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xdcebf7, 0.0052);

  // Subtle PMREM environment lighting via RoomEnvironment
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;

  const camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 420);
  camera.position.set(0, 6.5, 13.5);

  // Lighting: Directional Sun/Moon with 2048x2048 soft shadow map
  const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.15);
  sunLight.position.set(36, 48, -42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -58;
  sunLight.shadow.camera.right = 58;
  sunLight.shadow.camera.top = 58;
  sunLight.shadow.camera.bottom = -58;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x708fb5, 0.48);
  scene.add(hemiLight);

  // Cozy warm amber cabin hearth point light
  const cabinLight = new THREE.PointLight(0xffb347, 1.4, 18, 1.6);
  cabinLight.position.set(-4.2, 4.2, -3.6);
  scene.add(cabinLight);

  // Build world terrain, sky, water, rainbow arch, and biomes
  const terrain = createTerrainAndSky(scene);
  const biomes = createBiomes(scene);

  // GPU Snowfall & floating magic dust particles
  const snowCount = 380;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 96;
    snowPos[i * 3 + 1] = Math.random() * 28 + 1;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 96;
    snowSpeeds[i] = 0.7 + Math.random() * 1.1;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const softSprite = createSoftParticleTexture();
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    map: softSprite,
    size: 0.42,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.name = 'SnowfallParticles';
  scene.add(snowPoints);

  // Burst particle pool for sparkles / celebrations / gate shatters
  const activeBursts = [];
  const burstGeo = new THREE.OctahedronGeometry(0.16, 0);

  function spawnBurst(pos, color = 0xfbbf24, count = 18) {
    const origin = pos instanceof THREE.Vector3
      ? pos.clone()
      : new THREE.Vector3(pos?.x || 0, pos?.y || 2, pos?.z || 0);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.position.copy(origin);
      const speed = 2.4 + Math.random() * 4.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.8,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      scene.add(mesh);
      activeBursts.push({ mesh, vel, life: 0.75 + Math.random() * 0.55, maxLife: 1.2 });
    }
  }

  // Safe optional postprocessing composer with subtle UnrealBloomPass
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.10, // gentle magical bloom on emissive crystals/windows only
      0.38, // radius
      1.18  // threshold > 1.0 so bright snow never blooms out!
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch {
    composer = null;
    bloomPass = null;
  }

  // Sky mood & reduced-motion state
  let targetSkyFactor = 0.0; // 0 = day, 1 = twilight
  let currentSkyFactor = 0.0;
  let motionPaused = false;
  let internalElapsed = 0;

  const dayFogColor = new THREE.Color(0xdcebf7);
  const twFogColor = new THREE.Color(0x2d2458);
  const daySunColor = new THREE.Color(0xfff7e6);
  const twSunColor = new THREE.Color(0xb8d4ff);
  const dayHemiSky = new THREE.Color(0xdbeafe);
  const twHemiSky = new THREE.Color(0x6d5cae);
  const dayHemiGround = new THREE.Color(0x8fa8c8);
  const twHemiGround = new THREE.Color(0x1f2247);

  function setSkyMode(mode) {
    targetSkyFactor = mode === 'twilight' || mode === 'aurora' || mode === 'sunset' ? 1.0 : 0.0;
  }

  function setMotionPaused(paused) {
    motionPaused = Boolean(paused);
  }

  function renderFrame(dt = 0.016, elapsed = undefined, unlockedBiomes = []) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    const stepDt = motionPaused ? 0 : safeDt;
    if (!motionPaused) {
      internalElapsed = elapsed !== undefined ? elapsed : internalElapsed + safeDt;
    }

    // Smoothly interpolate skyFactor
    currentSkyFactor += (targetSkyFactor - currentSkyFactor) * Math.min(1, safeDt * 2.2);

    // Sync lighting & fog smoothly
    scene.fog.color.lerpColors(dayFogColor, twFogColor, currentSkyFactor);
    scene.fog.density = 0.0052 + currentSkyFactor * 0.0014;
    sunLight.color.lerpColors(daySunColor, twSunColor, currentSkyFactor);
    sunLight.intensity = 1.15 - currentSkyFactor * 0.58;
    hemiLight.color.lerpColors(dayHemiSky, twHemiSky, currentSkyFactor);
    hemiLight.groundColor.lerpColors(dayHemiGround, twHemiGround, currentSkyFactor);
    hemiLight.intensity = 0.48 - currentSkyFactor * 0.14;
    cabinLight.intensity = 1.2 + currentSkyFactor * 2.2 + Math.sin(internalElapsed * 5.2) * 0.18;

    if (bloomPass) {
      bloomPass.strength = 0.09 + currentSkyFactor * 0.08;
    }

    // Update sky dome, water ripples, rainbow arch
    terrain.update(internalElapsed, currentSkyFactor);
    biomes.update(internalElapsed, stepDt, unlockedBiomes);

    // Update drifting snowfall
    if (!motionPaused) {
      const attr = snowGeo.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        let x = attr.getX(i) + Math.sin(internalElapsed * 0.6 + i) * 0.45 * stepDt;
        let y = attr.getY(i) - snowSpeeds[i] * stepDt;
        const z = attr.getZ(i);
        if (y < 0.2) {
          y = 28 + Math.random() * 4;
          x = (Math.random() - 0.5) * 96;
        }
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }

    // Update burst particles
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const b = activeBursts[i];
      b.life -= safeDt;
      b.vel.y -= 7.8 * safeDt;
      b.mesh.position.addScaledVector(b.vel, safeDt);
      b.mesh.rotation.x += 5.5 * safeDt;
      b.mesh.rotation.y += 4.5 * safeDt;
      b.mesh.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        scene.remove(b.mesh);
        b.mesh.material.dispose();
        activeBursts.splice(i, 1);
      }
    }

    if (composer) {
      try {
        composer.render();
        return;
      } catch {
        composer = null;
      }
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const w = hostEl?.clientWidth || window.innerWidth;
    const h = hostEl?.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) {
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
  }

  function dispose() {
    activeBursts.forEach((b) => {
      scene.remove(b.mesh);
      b.mesh.material.dispose();
    });
    activeBursts.length = 0;
    snowGeo.dispose();
    snowMat.dispose();
    softSprite.dispose();
    envTex.dispose();
    pmremGenerator.dispose();
    if (composer && typeof composer.dispose === 'function') {
      composer.dispose();
    }
    renderer.dispose();
    if (renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  }

  return {
    scene,
    camera,
    renderer,
    terrain,
    biomes,
    getTerrainHeight,
    setSkyMode,
    setMotionPaused,
    spawnBurst,
    renderFrame,
    resize,
    dispose,
  };
}
