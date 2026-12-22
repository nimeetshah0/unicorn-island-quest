/* =====================================================================
   Unicorn Island 3D — Sculpted PBR Unicorn Pet Rig & Behaviour AI
   Exports: createUnicornPet(initialAppearance, initialBondLevel)
   ===================================================================== */

import * as THREE from 'three';
import {
  UNICORN_COATS,
  UNICORN_MANES,
  UNICORN_HORNS,
  findCatalogItem,
} from '../data/catalog.js';

const MANE_PALETTES = {
  rosePink: [0xec4899, 0xf472b6, 0xfb7185, 0xf9a8d4],
  skyBlue: [0x0ea5e9, 0x38bdf8, 0x7dd3fc, 0xbae6fd],
  honeyGold: [0xd97706, 0xf59e0b, 0xfbbf24, 0xfde68a],
  rainbowPrism: [0xec4899, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7],
  northernLights: [0x2dd4bf, 0x06b6d4, 0x34d399, 0x818cf8, 0xc084fc],
  berrySwirl: [0x7e22ce, 0xa855f7, 0xd946ef, 0xf472b6],
  crystalSilver: [0x94a3b8, 0xcbd5e1, 0xe2e8f0, 0xf8fafc],
};

function getHex(id, list, fallback) {
  const found = findCatalogItem(id) || list?.find((i) => i.id === id);
  return found?.hex ?? fallback;
}

function tagEntity(obj, name) {
  obj.traverse((child) => {
    child.userData.entity = name;
  });
}

function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

export function createUnicornPet(initialAppearance = {}, initialBondLevel = 1) {
  const group = new THREE.Group();
  group.name = 'UnicornPet';

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.78, 0);
  group.add(bodyPivot);

  // Materials
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.48,
    metalness: 0.04,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.74,
    roughness: 0.24,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.75,
  });
  const snoutMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    roughness: 0.62,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 });
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e1628, roughness: 0.1, metalness: 0.12 });

  // -------------------------------------------------------------------
  // Sculpted Rounded Barrel Body
  // -------------------------------------------------------------------
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.56, 12, 22), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.96, 1.0, 1.04);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyPivot.add(barrel);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.295, 18, 16), coatMat);
  chest.position.set(0, 0.03, 0.28);
  chest.scale.set(0.92, 0.98, 0.92);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.295, 18, 16), coatMat);
  rump.position.set(0, 0.02, -0.3);
  rump.scale.set(0.94, 0.96, 0.95);
  rump.castShadow = true;
  bodyPivot.add(rump);

  // Subtle galaxy stars container (visible for starlightGalaxy coat)
  const galaxyStars = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.018, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xbae6fd })
    );
    const side = i % 2 === 0 ? 1 : -1;
    s.position.set(
      side * (0.25 + (i % 3) * 0.01),
      0.08 + Math.sin(i * 1.7) * 0.14,
      -0.32 + (i * 0.045)
    );
    galaxyStars.add(s);
  }
  bodyPivot.add(galaxyStars);

  // -------------------------------------------------------------------
  // 4 Articulated Legs with Metallic Golden Hooves (touch y = 0)
  // -------------------------------------------------------------------
  const anklets = [];
  function buildLeg(x, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, -0.1, z);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 8, 14), coatMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    pivot.add(upper);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.3, 12), coatMat);
    lower.position.y = -0.42;
    lower.castShadow = true;
    pivot.add(lower);

    // Cute feathered fetlock
    const fetlock = new THREE.Mesh(new THREE.ConeGeometry(0.086, 0.11, 10), coatMat);
    fetlock.position.set(0, -0.54, -0.012);
    fetlock.castShadow = true;
    pivot.add(fetlock);

    // Golden Hoof (bottom reaches y = -0.68 from pivot => 0.78 - 0.1 - 0.68 = 0)
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.08, 0.11, 14), hoofMat);
    hoof.position.y = -0.625;
    hoof.castShadow = true;
    pivot.add(hoof);

    // Starlight anklet ring (toggled by accessory)
    const anklet = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.015, 8, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.75,
        metalness: 0.5,
        roughness: 0.2,
      })
    );
    anklet.rotation.x = Math.PI / 2;
    anklet.position.y = -0.55;
    anklet.visible = false;
    pivot.add(anklet);
    anklets.push(anklet);

    return pivot;
  }

  const legFL = buildLeg(-0.16, 0.32);
  const legFR = buildLeg(0.16, 0.32);
  const legBL = buildLeg(-0.17, -0.32);
  const legBR = buildLeg(0.17, -0.32);
  bodyPivot.add(legFL, legFR, legBL, legBR);

  // -------------------------------------------------------------------
  // Articulated Neck & Head Pivot (dips smoothly to graze in snow!)
  // -------------------------------------------------------------------
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.12, 0.36);
  bodyPivot.add(neckPivot);

  const neckMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.34, 10, 16), coatMat);
  neckMesh.position.set(0, 0.26, 0.12);
  neckMesh.rotation.x = 0.42;
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, 0.24);
  neckPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), coatMat);
  cranium.scale.set(0.92, 0.96, 1.05);
  cranium.castShadow = true;
  headPivot.add(cranium);

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.14, 10, 16), snoutMat);
  snout.rotation.x = Math.PI / 2 + 0.18;
  snout.position.set(0, -0.055, 0.22);
  snout.scale.set(0.95, 1, 0.9);
  snout.castShadow = true;
  headPivot.add(snout);

  // Cute tiny nostrils
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x9d5b74, roughness: 0.7 });
  [-0.042, 0.042].forEach((nx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), nostrilMat);
    nostril.position.set(nx, -0.055, 0.35);
    headPivot.add(nostril);
  });

  // Perky Ears
  function buildEar(side) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.115, 0.185, -0.02);
    ear.rotation.z = -side * 0.22;
    ear.rotation.x = 0.12;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 12), coatMat);
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 10), innerEarMat);
    inner.position.set(0, -0.01, 0.022);
    ear.add(outer, inner);
    return ear;
  }
  const earL = buildEar(-1);
  const earR = buildEar(1);
  headPivot.add(earL, earR);

  // Expressive Blinking Eyes
  function buildEye(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.145, 0.045, 0.145);
    g.rotation.y = side * 0.72;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), eyeDarkMat);
    iris.scale.set(0.95, 1.08, 0.55);
    const sp1 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeWhiteMat);
    sp1.position.set(0.014, 0.018, 0.025);
    const sp2 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), eyeWhiteMat);
    sp2.position.set(-0.012, -0.014, 0.025);
    g.add(iris, sp1, sp2);
    return g;
  }
  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headPivot.add(eyeL, eyeR);

  // Head anchor for apple/pet targeting
  const headTipAnchor = new THREE.Object3D();
  headTipAnchor.position.set(0, 0.02, 0.34);
  headPivot.add(headTipAnchor);

  // -------------------------------------------------------------------
  // Dynamic Containers for Mane, Tail, Horn, Accessories, Aura
  // -------------------------------------------------------------------
  const maneContainer = new THREE.Group();
  neckPivot.add(maneContainer);

  const forelockContainer = new THREE.Group();
  headPivot.add(forelockContainer);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.16, -0.53);
  bodyPivot.add(tailPivot);

  const hornContainer = new THREE.Group();
  hornContainer.position.set(0, 0.19, 0.12);
  hornContainer.rotation.x = 0.52;
  headPivot.add(hornContainer);

  const neckAccContainer = new THREE.Group();
  neckPivot.add(neckAccContainer);

  const bodyAccContainer = new THREE.Group();
  bodyPivot.add(bodyAccContainer);

  const headAccContainer = new THREE.Group();
  headPivot.add(headAccContainer);

  // Glowing golden Bond Aura ring at bondLevel >= 4
  const auraGroup = new THREE.Group();
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.028, 10, 40),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.72,
    })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.04;
  auraGroup.add(auraRing);
  const auraOrbList = [];
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.045, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    auraGroup.add(orb);
    auraOrbList.push(orb);
  }
  auraGroup.visible = initialBondLevel >= 4;
  group.add(auraGroup);

  // State tracking
  let currentAppearance = {
    coat: 'snowWhite',
    mane: 'rosePink',
    horn: 'classicGold',
    accessory: 'cozyScarf',
    ...initialAppearance,
  };
  let bondLevel = initialBondLevel;
  let hornHaloMesh = null;
  let wingL = null;
  let wingR = null;
  let scarfTail = null;

  let state = 'follow';
  let stateTimer = 0;
  let idleStillTime = 0;
  let manualApple = null;
  let blinkTimer = 2.1;
  let isBlinking = false;
  let gaitPhase = 0;
  let lastSpeed = 0;
  let posInitialized = false;

  const tmpVec = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();

  function clearContainer(c) {
    while (c.children.length) {
      const ch = c.children[0];
      disposeGroup(ch);
      c.remove(ch);
    }
  }

  function buildManeAndTail(maneId) {
    clearContainer(maneContainer);
    clearContainer(forelockContainer);
    clearContainer(tailPivot);

    const palette = MANE_PALETTES[maneId] || MANE_PALETTES.rosePink;
    const mats = palette.map((hex) => new THREE.MeshStandardMaterial({
      color: hex,
      roughness: maneId === 'crystalSilver' ? 0.25 : 0.42,
      metalness: maneId === 'crystalSilver' ? 0.35 : 0.08,
      emissive: hex,
      emissiveIntensity: maneId === 'northernLights' || maneId === 'rainbowPrism' ? 0.18 : 0.05,
    }));

    // Layered mane along neck back
    for (let i = 0; i < 8; i++) {
      const m = mats[i % mats.length];
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.068 - i * 0.003, 0.16, 8, 12), m);
      tuft.position.set(
        (i % 2 === 0 ? 1 : -1) * 0.025,
        0.5 - i * 0.068,
        0.03 - i * 0.015
      );
      tuft.rotation.x = -0.35;
      tuft.rotation.z = (i % 2 === 0 ? 0.15 : -0.15);
      tuft.castShadow = true;
      maneContainer.add(tuft);
    }

    // Cute forelock on forehead
    for (let i = 0; i < 3; i++) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 - i * 0.006, 0.1, 8, 10), mats[i % mats.length]);
      lock.position.set((i - 1) * 0.045, 0.17, 0.145);
      lock.rotation.x = 0.55;
      lock.rotation.z = (i - 1) * -0.22;
      forelockContainer.add(lock);
    }

    // Flowing multi-strand tail
    for (let i = 0; i < palette.length; i++) {
      const spread = (i - (palette.length - 1) / 2) * 0.048;
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.44 - Math.abs(spread) * 0.5, 8, 12), mats[i]);
      strand.position.set(spread, -0.22, -0.14 - Math.abs(spread) * 0.4);
      strand.rotation.x = 0.52;
      strand.rotation.z = -spread * 1.4;
      strand.castShadow = true;
      tailPivot.add(strand);
    }
  }

  function buildHorn(hornId) {
    clearContainer(hornContainer);
    hornHaloMesh = null;

    const hex = getHex(hornId, UNICORN_HORNS, 0xfbbf24);
    const isCrystal = hornId === 'crystalSpiral';
    const isRainbow = hornId === 'rainbowGem';
    const isHalo = hornId === 'starlightHalo';

    const hornMat = new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness: isCrystal ? 0.15 : 0.72,
      roughness: isCrystal ? 0.08 : 0.18,
      transmission: isCrystal ? 0.55 : 0,
      transparent: isCrystal,
      opacity: isCrystal ? 0.92 : 1,
      emissive: hex,
      emissiveIntensity: isRainbow ? 0.38 : isHalo ? 0.45 : 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const core = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.38, 14), hornMat);
    core.position.y = 0.19;
    core.castShadow = true;
    hornContainer.add(core);

    // Spiral ridges
    for (let i = 0; i < 6; i++) {
      const rHex = isRainbow ? MANE_PALETTES.rainbowPrism[i % 6] : hex;
      const ringMat = isRainbow
        ? new THREE.MeshStandardMaterial({ color: rHex, emissive: rHex, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.4 })
        : hornMat;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044 - i * 0.0056, 0.01, 8, 14), ringMat);
      ring.rotation.x = Math.PI / 2 + 0.22;
      ring.position.y = 0.055 + i * 0.05;
      hornContainer.add(ring);
    }

    if (isHalo) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.014, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.42;
      hornContainer.add(halo);
      hornHaloMesh = halo;
    }
  }

  function buildAccessories(accId) {
    clearContainer(neckAccContainer);
    clearContainer(bodyAccContainer);
    clearContainer(headAccContainer);
    wingL = null;
    wingR = null;
    scarfTail = null;
    anklets.forEach((a) => { a.visible = accId === 'starlightAnklets'; });

    if (accId === 'cozyScarf') {
      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.9 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 });
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.048, 10, 20), scarfMat);
      loop.rotation.x = Math.PI / 2 - 0.35;
      loop.position.set(0, 0.14, 0.06);
      loop.castShadow = true;
      neckAccContainer.add(loop);

      scarfTail = new THREE.Group();
      scarfTail.position.set(0.16, 0.12, 0.14);
      const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.03), scarfMat);
      tail1.position.set(0, -0.12, 0);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.04, 0.034), stripeMat);
      stripe.position.set(0, -0.2, 0);
      scarfTail.add(tail1, stripe);
      neckAccContainer.add(scarfTail);
    } else if (accId === 'pegasusWings') {
      const wMat = new THREE.MeshPhysicalMaterial({
        color: 0xf0f9ff,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.16,
        roughness: 0.35,
        metalness: 0.08,
        clearcoat: 0.4,
      });
      function makeWing(side) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.22, 0.18, 0.08);
        for (let i = 0; i < 4; i++) {
          const feather = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.068 - i * 0.01, 0.48 - i * 0.09, 8, 12),
            wMat
          );
          feather.position.set(side * (0.24 - i * 0.04), 0.12 - i * 0.08, -0.05 - i * 0.075);
          feather.rotation.z = -side * (1.1 - i * 0.14);
          feather.rotation.y = side * 0.28;
          feather.scale.set(0.45, 1, 1);
          feather.castShadow = true;
          pivot.add(feather);
        }
        return pivot;
      }
      wingL = makeWing(-1);
      wingR = makeWing(1);
      bodyAccContainer.add(wingL, wingR);
    } else if (accId === 'rainbowSaddle') {
      const blanket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.295, 0.295, 0.42, 20, 1, true, Math.PI * 0.22, Math.PI * 0.56),
        new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.65, side: THREE.DoubleSide })
      );
      blanket.rotation.z = Math.PI / 2;
      blanket.rotation.y = Math.PI / 2;
      blanket.position.set(0, 0.02, -0.02);
      bodyAccContainer.add(blanket);

      // Trim bands
      [-0.19, 0.19].forEach((zOff) => {
        const trim = new THREE.Mesh(
          new THREE.TorusGeometry(0.3, 0.022, 8, 22, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.55, roughness: 0.3 })
        );
        trim.position.set(0, 0.02, zOff);
        bodyAccContainer.add(trim);
      });
    } else if (accId === 'flowerCrown') {
      const colors = [0xfb7185, 0xfde047, 0xf472b6, 0xfff7ed, 0x67e8f9];
      for (let i = 0; i < 6; i++) {
        const a = -0.8 + (i / 5) * 1.6;
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 10, 8),
          new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.5 })
        );
        fl.position.set(Math.sin(a) * 0.15, 0.18, Math.cos(a) * 0.11);
        headAccContainer.add(fl);
      }
    } else if (accId === 'royalTiara') {
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 18, Math.PI * 0.8), gold);
      arc.position.set(0, 0.2, 0.06);
      arc.rotation.z = Math.PI * 0.1;
      headAccContainer.add(arc);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.035, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.45 })
      );
      gem.position.set(0, 0.26, 0.15);
      headAccContainer.add(gem);
    }
  }

  function applyAppearance(unicornConfig = {}, nextBondLevel = bondLevel) {
    currentAppearance = { ...currentAppearance, ...unicornConfig };
    bondLevel = nextBondLevel;

    const coatHex = getHex(currentAppearance.coat, UNICORN_COATS, 0xf8fafc);
    coatMat.color.setHex(coatHex);
    const isGalaxy = currentAppearance.coat === 'starlightGalaxy';
    coatMat.emissive.setHex(isGalaxy ? 0x1e1b4b : 0x000000);
    coatMat.emissiveIntensity = isGalaxy ? 0.28 : 0;
    galaxyStars.visible = isGalaxy;

    buildManeAndTail(currentAppearance.mane || 'rosePink');
    buildHorn(currentAppearance.horn || 'classicGold');
    buildAccessories(currentAppearance.accessory || 'none');

    auraGroup.visible = bondLevel >= 4;
    tagEntity(group, 'unicorn');
  }

  function setState(name) {
    state = name;
    stateTimer = 0;
  }

  function setTargetApple(appleObj) {
    manualApple = appleObj || null;
    if (manualApple) {
      state = 'seekApple';
      stateTimer = 0;
    }
  }

  function getHeadWorldPos() {
    headTipAnchor.getWorldPosition(tmpVec);
    return tmpVec.clone();
  }

  function update(dt, elapsed, ctx = {}) {
    const {
      playerPos,
      playerYaw = 0,
      isMoving = false,
      isRiding = false,
      getTerrainHeight = () => 0,
      activeApple = null,
      onEatApple = null,
    } = ctx;

    // Blink animation
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      isBlinking = !isBlinking;
      blinkTimer = isBlinking ? 0.13 : 2.2 + Math.random() * 2.5;
    }
    const eyeY = isBlinking ? 0.12 : 1.0;
    eyeL.scale.y += (eyeY - eyeL.scale.y) * Math.min(1, dt * 22);
    eyeR.scale.y += (eyeY - eyeR.scale.y) * Math.min(1, dt * 22);

    // Bond Aura animation
    if (auraGroup.visible) {
      auraRing.rotation.z = elapsed * 0.7;
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.05;
      auraRing.scale.set(pulse, pulse, 1);
      auraOrbList.forEach((orb, i) => {
        const a = elapsed * (bondLevel >= 5 ? 2.2 : 1.3) + (i / auraOrbList.length) * Math.PI * 2;
        const r = 0.85;
        orb.position.set(Math.cos(a) * r, 0.35 + Math.sin(elapsed * 3 + i) * 0.25, Math.sin(a) * r);
        orb.visible = bondLevel >= 5 || i % 2 === 0;
      });
    }

    if (hornHaloMesh) {
      hornHaloMesh.rotation.z = elapsed * 2.4;
      hornHaloMesh.position.y = 0.42 + Math.sin(elapsed * 4) * 0.02;
    }

    if (scarfTail) {
      scarfTail.rotation.x = 0.15 + Math.sin(elapsed * 5.2) * 0.14 + Math.min(0.45, lastSpeed * 0.08);
    }

    // Wings flap
    if (wingL && wingR) {
      const flapRate = isRiding || state === 'celebrate' ? 9.5 : 3.2;
      const flapAmp = isRiding || state === 'celebrate' ? 0.48 : 0.12;
      const flap = Math.sin(elapsed * flapRate) * flapAmp;
      wingL.rotation.z = 0.15 + flap;
      wingR.rotation.z = -0.15 - flap;
    }

    // Initial spawn next to player
    if (!posInitialized && playerPos) {
      const px = playerPos.x + 1.65;
      const pz = playerPos.z - 0.55;
      group.position.set(px, getTerrainHeight(px, pz), pz);
      posInitialized = true;
    }

    stateTimer += dt;
    const apple = activeApple || manualApple;

    // Riding mode: parent controller drives group position, we animate galloping nicely
    if (isRiding) {
      idleStillTime = 0;
      if (isMoving) gaitPhase += dt * 11.5;
      else gaitPhase += dt * 1.8;

      const stride = isMoving ? 0.62 : 0.03;
      const bodyBounce = isMoving ? Math.abs(Math.sin(gaitPhase)) * 0.1 : Math.sin(elapsed * 2.5) * 0.015;
      bodyPivot.position.y = 0.78 + bodyBounce;
      bodyPivot.rotation.x = isMoving ? Math.sin(gaitPhase) * 0.06 : 0;
      legFL.rotation.x = Math.sin(gaitPhase) * stride;
      legBR.rotation.x = Math.sin(gaitPhase) * stride;
      legFR.rotation.x = -Math.sin(gaitPhase) * stride;
      legBL.rotation.x = -Math.sin(gaitPhase) * stride;
      neckPivot.rotation.x += (0.04 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 8);
      tailPivot.rotation.y = Math.sin(elapsed * (isMoving ? 9 : 3)) * 0.25;
      tailPivot.rotation.x = isMoving ? 0.28 : 0.06;
      return;
    }

    // Choose state transitions when not riding
    if (apple && state !== 'seekApple' && state !== 'celebrate') {
      state = 'seekApple';
      stateTimer = 0;
    }

    if (isMoving) {
      idleStillTime = 0;
      if (state === 'graze') setState('follow');
    } else if (state === 'follow') {
      idleStillTime += dt;
      if (idleStillTime > 2.5) {
        setState('graze');
      }
    }

    if ((state === 'pet' || state === 'groom' || state === 'celebrate') && stateTimer > 2.3) {
      setState('follow');
    }

    let speed = 0;

    if (state === 'seekApple' && apple) {
      const dx = apple.x - group.position.x;
      const dz = apple.z - group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.78) {
        const moveStep = Math.min(dist, dt * 5.2);
        speed = 5.2;
        group.position.x += (dx / dist) * moveStep;
        group.position.z += (dz / dist) * moveStep;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 8);
        neckPivot.rotation.x += (0.18 - neckPivot.rotation.x) * Math.min(1, dt * 6);
      } else {
        // Dip head to eat apple
        neckPivot.rotation.x += (1.15 - neckPivot.rotation.x) * Math.min(1, dt * 8);
        headPivot.rotation.x += (-0.25 + Math.sin(elapsed * 16) * 0.12 - headPivot.rotation.x) * Math.min(1, dt * 10);
        if (stateTimer > 0.9 || dist < 0.78 && neckPivot.rotation.x > 0.85) {
          const eatenId = apple.id;
          manualApple = null;
          if (typeof onEatApple === 'function') onEatApple(eatenId);
          setState('celebrate');
        }
      }
    } else if (playerPos && (state === 'follow' || state === 'graze')) {
      // Follow beside player on right-rear flank
      const sideOffsetX = Math.cos(playerYaw) * 1.55 - Math.sin(playerYaw) * 0.6;
      const sideOffsetZ = -Math.sin(playerYaw) * 1.55 - Math.cos(playerYaw) * 0.6;
      desiredPos.set(playerPos.x + sideOffsetX, 0, playerPos.z + sideOffsetZ);

      const dx = desiredPos.x - group.position.x;
      const dz = desiredPos.z - group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.45 && (state === 'follow' || dist > 2.2)) {
        if (state === 'graze') setState('follow');
        const targetSpeed = Math.min(6.4, 2.2 + dist * 1.25);
        speed = targetSpeed;
        const step = Math.min(dist, dt * targetSpeed);
        group.position.x += (dx / dist) * step;
        group.position.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 7);
      } else if (state === 'follow') {
        const targetYaw = Math.atan2(playerPos.x - group.position.x, playerPos.z - group.position.z);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 2.2);
      }
    }

    lastSpeed = speed;
    const terrainY = getTerrainHeight(group.position.x, group.position.z);
    group.position.y = terrainY;

    // Animate body, neck, legs & tail
    if (state === 'graze' && speed < 0.2) {
      // Smoothly dip neck all the way down near the snow with gentle nibbling bob!
      neckPivot.rotation.x += (1.28 - neckPivot.rotation.x) * Math.min(1, dt * 4.5);
      headPivot.rotation.x += (-0.28 + Math.sin(elapsed * 9.5) * 0.08 - headPivot.rotation.x) * Math.min(1, dt * 8);
      bodyPivot.position.y += (0.76 - bodyPivot.position.y) * Math.min(1, dt * 6);
      bodyPivot.rotation.x += (0.06 - bodyPivot.rotation.x) * Math.min(1, dt * 6);
      legFL.rotation.x += (0.08 - legFL.rotation.x) * Math.min(1, dt * 6);
      legFR.rotation.x += (-0.08 - legFR.rotation.x) * Math.min(1, dt * 6);
      legBL.rotation.x *= 0.85;
      legBR.rotation.x *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.35;
    } else if (state === 'groom') {
      group.rotation.y += dt * 4.2;
      bodyPivot.position.y = 0.78 + Math.abs(Math.sin(elapsed * 10)) * 0.12;
      neckPivot.rotation.x += (-0.1 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      legFL.rotation.x = Math.sin(elapsed * 14) * 0.4;
      legFR.rotation.x = -Math.sin(elapsed * 14) * 0.4;
      legBL.rotation.x = -Math.sin(elapsed * 14) * 0.35;
      legBR.rotation.x = Math.sin(elapsed * 14) * 0.35;
      tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.5;
    } else if (state === 'pet') {
      bodyPivot.position.y = 0.78 + Math.sin(elapsed * 4.5) * 0.03;
      neckPivot.rotation.x += (0.14 + Math.sin(elapsed * 6) * 0.14 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      headPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.16;
      legFL.rotation.x *= 0.85;
      legFR.rotation.x *= 0.85;
      legBL.rotation.x *= 0.85;
      legBR.rotation.x *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 8.5) * 0.45;
    } else if (state === 'celebrate') {
      // Joyful rearing prance
      const rear = Math.max(0, Math.sin(elapsed * 7.5));
      bodyPivot.position.y = 0.78 + rear * 0.24;
      bodyPivot.rotation.x = -rear * 0.35;
      neckPivot.rotation.x += (-0.22 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      legFL.rotation.x = -rear * 0.8;
      legFR.rotation.x = -rear * 0.55;
      legBL.rotation.x = rear * 0.25;
      legBR.rotation.x = rear * 0.25;
      tailPivot.rotation.y = Math.sin(elapsed * 11) * 0.55;
    } else if (speed > 0.25) {
      gaitPhase += dt * (4.5 + speed * 1.4);
      const stride = Math.min(0.65, speed * 0.12);
      bodyPivot.position.y = 0.78 + Math.abs(Math.sin(gaitPhase)) * 0.085;
      bodyPivot.rotation.x = Math.sin(gaitPhase) * 0.04;
      legFL.rotation.x = Math.sin(gaitPhase) * stride;
      legBR.rotation.x = Math.sin(gaitPhase) * stride;
      legFR.rotation.x = -Math.sin(gaitPhase) * stride;
      legBL.rotation.x = -Math.sin(gaitPhase) * stride;
      neckPivot.rotation.x += (0.08 - neckPivot.rotation.x) * Math.min(1, dt * 6);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 6);
      headPivot.rotation.z *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 7) * 0.28;
    } else {
      bodyPivot.position.y = 0.78 + Math.sin(elapsed * 2.2) * 0.015;
      bodyPivot.rotation.x *= 0.88;
      neckPivot.rotation.x += (0.02 - neckPivot.rotation.x) * Math.min(1, dt * 5);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 5);
      headPivot.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
      legFL.rotation.x *= 0.86;
      legFR.rotation.x *= 0.86;
      legBL.rotation.x *= 0.86;
      legBR.rotation.x *= 0.86;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
    }
  }

  function dispose() {
    disposeGroup(group);
  }

  applyAppearance(currentAppearance, initialBondLevel);

  return {
    group,
    applyAppearance,
    setState,
    setTargetApple,
    update,
    getHeadWorldPos,
    dispose,
  };
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}
