/* =====================================================================
   Unicorn Island 3D — Stylized Kid Avatar Rig
   Exports: createKidAvatar(initialAppearance)
   ===================================================================== */

import * as THREE from 'three';
import {
  SKIN_TONES,
  HAIR_COLORS,
  OUTFITS,
  findCatalogItem,
} from '../data/catalog.js';

const RAINBOW_HEXES = [0xec4899, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7];

function getHex(id, list, fallback) {
  const found = findCatalogItem(id) || list?.find((item) => item.id === id);
  return found?.hex ?? fallback;
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.02,
    ...opts,
  });
}

function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

export function createKidAvatar(initialAppearance = {}) {
  const group = new THREE.Group();
  group.name = 'KidAvatar';

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Shared dynamic materials
  const skinMat = makeMat(0xdba174, { roughness: 0.58 });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xff8fab,
    roughness: 0.85,
    transparent: true,
    opacity: 0.55,
  });
  const eyeWhiteMat = makeMat(0xffffff, { roughness: 0.15 });
  const eyeDarkMat = makeMat(0x1f1926, { roughness: 0.12, metalness: 0.08 });
  const mouthMat = makeMat(0x9b4658, { roughness: 0.55 });
  const coatMat = makeMat(0x0d9488, { roughness: 0.72 });
  const coatAccentMat = makeMat(0x14b8a6, { roughness: 0.65 });
  const furMat = makeMat(0xf8fafc, { roughness: 0.92 });
  const pantsMat = makeMat(0x28344a, { roughness: 0.82 });
  const bootMat = makeMat(0x5b3a29, { roughness: 0.58 });
  const bootSoleMat = makeMat(0x26212c, { roughness: 0.9 });
  const hairBaseMat = makeMat(0x221f26, { roughness: 0.42, metalness: 0.05 });

  // -------------------------------------------------------------------
  // Legs & Snow Boots (feet rest cleanly at y = 0)
  // -------------------------------------------------------------------
  function buildLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.115, 0.44, 0);

    // Thigh/leg
    const legGeo = new THREE.CapsuleGeometry(0.068, 0.22, 8, 12);
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.16;
    leg.castShadow = true;
    pivot.add(leg);

    // Boot cuff (cozy fur)
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.025, 8, 16), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.27;
    cuff.castShadow = true;
    pivot.add(cuff);

    // Boot shaft
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.14, 14), bootMat);
    bootShaft.position.y = -0.34;
    bootShaft.castShadow = true;
    pivot.add(bootShaft);

    // Boot foot
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.09, 6, 12), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1, 1, 0.72);
    foot.position.set(0, -0.395, 0.04);
    foot.castShadow = true;
    pivot.add(foot);

    // Boot sole
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.21), bootSoleMat);
    sole.position.set(0, -0.426, 0.035);
    pivot.add(sole);

    return pivot;
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  bodyRoot.add(legL, legR);

  // -------------------------------------------------------------------
  // Cozy Winter Parka / Tunic Torso
  // -------------------------------------------------------------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.62, 0);
  bodyRoot.add(torsoGroup);

  const coatBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.255, 0.44, 18), coatMat);
  coatBody.position.y = -0.02;
  coatBody.castShadow = true;
  coatBody.receiveShadow = true;
  torsoGroup.add(coatBody);

  // Rounded shoulders cap
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), coatMat);
  shoulderCap.scale.set(1.08, 0.56, 0.85);
  shoulderCap.position.y = 0.17;
  shoulderCap.castShadow = true;
  torsoGroup.add(shoulderCap);

  // Fluffy lower hem trim
  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 10, 24), furMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = -0.22;
  hemTrim.castShadow = true;
  torsoGroup.add(hemTrim);

  // Cozy collar around neck
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.046, 10, 20), furMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.21;
  collar.castShadow = true;
  torsoGroup.add(collar);

  // Front placket / toggle line
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.38, 0.03), coatAccentMat);
  placket.position.set(0, -0.02, 0.19);
  placket.rotation.x = -0.2;
  torsoGroup.add(placket);

  const buttonMat = makeMat(0xfde68a, { roughness: 0.3, metalness: 0.55 });
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), buttonMat);
    btn.position.set(0, 0.09 - i * 0.11, 0.205 + i * 0.018);
    torsoGroup.add(btn);
  }

  // Belt / sash
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.02, 8, 24), coatAccentMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.07;
  torsoGroup.add(belt);

  // -------------------------------------------------------------------
  // Arms & Mittens
  // -------------------------------------------------------------------
  function buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.205, 0.16, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 8, 12), coatMat);
    sleeve.position.set(side * 0.025, -0.12, 0);
    sleeve.rotation.z = side * 0.2;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.02, 8, 14), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.05, -0.23, 0);
    pivot.add(cuff);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), coatAccentMat);
    mitten.position.set(side * 0.056, -0.27, 0.012);
    mitten.scale.set(0.92, 1.08, 0.92);
    mitten.castShadow = true;
    pivot.add(mitten);

    return pivot;
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);
  torsoGroup.add(armL, armR);

  // -------------------------------------------------------------------
  // Head Pivot (Pixar / Animal Crossing rounded cute proportions)
  // -------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.26, 0);
  torsoGroup.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.1, 12), skinMat);
  neck.position.y = -0.02;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 28, 24), skinMat);
  head.position.y = 0.21;
  head.scale.set(1.04, 0.98, 1.0);
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Cute ears
  const earGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.255, 0.19, -0.01);
  earL.scale.set(0.65, 1.0, 0.72);
  const earR = earL.clone();
  earR.position.x = 0.255;
  headPivot.add(earL, earR);

  // Button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), skinMat);
  nose.position.set(0, 0.175, 0.248);
  nose.scale.set(1.05, 0.85, 0.9);
  headPivot.add(nose);

  // Expressive Eyes with specular highlights + blinking group
  function buildEye(side) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.095, 0.215, 0.222);
    eyeGroup.rotation.y = side * 0.28;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), eyeWhiteMat);
    sclera.scale.set(0.95, 1.05, 0.5);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.033, 14, 12), eyeDarkMat);
    pupil.scale.set(0.92, 1.06, 0.55);
    pupil.position.z = 0.01;
    eyeGroup.add(pupil);

    const specBig = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), eyeWhiteMat);
    specBig.position.set(0.011, 0.013, 0.028);
    eyeGroup.add(specBig);

    const specSmall = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), eyeWhiteMat);
    specSmall.position.set(-0.01, -0.01, 0.028);
    eyeGroup.add(specSmall);

    return eyeGroup;
  }

  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headPivot.add(eyeL, eyeR);

  // Rosy blush cheeks
  const blushGeo = new THREE.SphereGeometry(0.042, 12, 10);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(-0.145, 0.145, 0.205);
  blushL.scale.set(1.2, 0.65, 0.3);
  blushL.rotation.y = -0.5;
  const blushR = blushL.clone();
  blushR.position.x = 0.145;
  blushR.rotation.y = 0.5;
  headPivot.add(blushL, blushR);

  // Curved warm smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.008, 8, 16, Math.PI),
    mouthMat
  );
  smile.position.set(0, 0.138, 0.238);
  smile.rotation.z = Math.PI;
  smile.rotation.x = 0.15;
  headPivot.add(smile);

  // -------------------------------------------------------------------
  // Dynamic Containers for Hair & Accessories
  // -------------------------------------------------------------------
  const hairContainer = new THREE.Group();
  headPivot.add(hairContainer);

  const headAccContainer = new THREE.Group();
  headPivot.add(headAccContainer);

  const backAccContainer = new THREE.Group();
  torsoGroup.add(backAccContainer);

  let fairyWingL = null;
  let fairyWingR = null;
  let capeMesh = null;
  let currentHairGroups = [];
  let currentAppearance = {
    skinTone: 'skinHoney',
    hairStyle: 'braids',
    hairColor: 'midnight',
    outfit: 'cozyTeal',
    accessory: 'knitBeanie',
    ...initialAppearance,
  };
  let animState = 'idle';
  let blinkTimer = 2.4;
  let isBlinking = false;

  function clearContainer(c) {
    while (c.children.length) {
      const child = c.children[0];
      disposeGroup(child);
      c.remove(child);
    }
  }

  function makeTipMaterial(isRainbow, tipIndex, baseHex) {
    const hex = isRainbow ? RAINBOW_HEXES[tipIndex % RAINBOW_HEXES.length] : baseHex;
    return makeMat(hex, {
      roughness: 0.36,
      metalness: isRainbow ? 0.12 : 0.05,
      emissive: isRainbow ? hex : 0x000000,
      emissiveIntensity: isRainbow ? 0.14 : 0,
    });
  }

  function buildHair(styleId, colorId) {
    clearContainer(hairContainer);
    currentHairGroups = [];

    const baseHex = getHex(colorId, HAIR_COLORS, 0x221f26);
    const isRainbow = colorId === 'rainbowTips';
    const rootHex = isRainbow ? 0x3b2a4a : baseHex;
    hairBaseMat.color.setHex(rootHex);
    hairBaseMat.needsUpdate = true;

    const baseMat = hairBaseMat.clone();

    // Base hair cap covering crown & back
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.268, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.63),
      baseMat
    );
    cap.position.y = 0.22;
    cap.rotation.x = -0.18;
    cap.castShadow = true;
    hairContainer.add(cap);

    // Soft side bangs framing forehead
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), baseMat);
      bang.position.set(i * 0.068, 0.355 - Math.abs(i) * 0.022, 0.195 - Math.abs(i) * 0.026);
      bang.scale.set(0.95, 0.88, 0.65);
      bang.castShadow = true;
      hairContainer.add(bang);
    }

    if (styleId === 'braids') {
      [-1, 1].forEach((side, sIdx) => {
        const braidPivot = new THREE.Group();
        braidPivot.position.set(side * 0.215, 0.18, -0.05);
        for (let i = 0; i < 6; i++) {
          const isTip = i >= 3;
          const segMat = isTip ? makeTipMaterial(isRainbow, i + sIdx * 2, baseHex) : baseMat;
          const seg = new THREE.Mesh(
            new THREE.SphereGeometry(0.058 - i * 0.005, 10, 10),
            segMat
          );
          seg.position.set(side * i * 0.012, -i * 0.072, -0.015 * i);
          seg.castShadow = true;
          braidPivot.add(seg);
        }
        // Hair tie
        const tie = new THREE.Mesh(
          new THREE.TorusGeometry(0.036, 0.011, 8, 12),
          makeMat(0xf472b6, { roughness: 0.45 })
        );
        tie.rotation.x = Math.PI / 2;
        tie.position.set(side * 0.052, -0.32, -0.068);
        braidPivot.add(tie);
        hairContainer.add(braidPivot);
        currentHairGroups.push({ pivot: braidPivot, phase: sIdx * 1.4, baseZ: 0 });
      });
    } else if (styleId === 'pigtails') {
      [-1, 1].forEach((side, sIdx) => {
        const pigPivot = new THREE.Group();
        pigPivot.position.set(side * 0.255, 0.29, -0.04);

        const scrunchie = new THREE.Mesh(
          new THREE.TorusGeometry(0.05, 0.02, 8, 14),
          makeMat(sIdx === 0 ? 0xf472b6 : 0x38bdf8, { roughness: 0.5 })
        );
        scrunchie.rotation.y = Math.PI / 2;
        pigPivot.add(scrunchie);

        const puffCount = 4;
        for (let i = 0; i < puffCount; i++) {
          const m = i >= 1 ? makeTipMaterial(isRainbow, i + sIdx * 2, baseHex) : baseMat;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095 - i * 0.014, 14, 12), m);
          puff.position.set(side * (0.06 + i * 0.035), 0.02 - i * 0.055, -0.02 - i * 0.01);
          puff.castShadow = true;
          pigPivot.add(puff);
        }
        hairContainer.add(pigPivot);
        currentHairGroups.push({ pivot: pigPivot, phase: sIdx * 2.0, baseZ: 0 });
      });
    } else if (styleId === 'long') {
      const backLocks = new THREE.Group();
      backLocks.position.set(0, 0.2, -0.14);
      for (let i = -3; i <= 3; i++) {
        const strand = new THREE.Group();
        strand.position.set(i * 0.058, 0, -Math.abs(i) * 0.008);
        for (let s = 0; s < 5; s++) {
          const isTip = s >= 2;
          const m = isTip ? makeTipMaterial(isRainbow, i + 3 + s, baseHex) : baseMat;
          const blob = new THREE.Mesh(new THREE.SphereGeometry(0.072 - s * 0.006, 12, 10), m);
          blob.position.set(0, -s * 0.088, -s * 0.018);
          blob.scale.set(0.95, 1.25, 0.65);
          blob.castShadow = true;
          strand.add(blob);
        }
        backLocks.add(strand);
      }
      hairContainer.add(backLocks);
      currentHairGroups.push({ pivot: backLocks, phase: 0, baseZ: 0 });
    } else if (styleId === 'curly') {
      const curlGroup = new THREE.Group();
      const ringCount = 12;
      for (let i = 0; i < ringCount; i++) {
        const angle = (i / ringCount) * Math.PI * 2;
        const r = 0.235;
        const y = 0.22 + Math.sin(i * 1.9) * 0.08;
        const m = isRainbow ? makeTipMaterial(true, i, baseHex) : baseMat;
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), m);
        curl.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r * 0.9 - 0.05);
        // keep face open
        if (curl.position.z > 0.12 && curl.position.y < 0.3) continue;
        curl.castShadow = true;
        curlGroup.add(curl);
      }
      // Crown puffs
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = isRainbow ? makeTipMaterial(true, i + 1, baseHex) : baseMat;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), m);
        puff.position.set(Math.cos(a) * 0.12, 0.43, Math.sin(a) * 0.1 - 0.02);
        puff.castShadow = true;
        curlGroup.add(puff);
      }
      hairContainer.add(curlGroup);
    } else if (styleId === 'bob') {
      const bobShell = new THREE.Group();
      for (let i = -4; i <= 4; i++) {
        const angle = (i / 4) * Math.PI * 0.62;
        const x = Math.sin(angle) * 0.245;
        const z = -Math.cos(angle) * 0.22 - 0.01;
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), baseMat);
        top.position.set(x, 0.2, z);
        top.scale.set(0.95, 1.35, 0.85);
        top.castShadow = true;
        bobShell.add(top);

        const tipMat = isRainbow ? makeTipMaterial(true, i + 4, baseHex) : baseMat;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), tipMat);
        tip.position.set(x * 0.92, 0.09, z * 0.95);
        tip.scale.set(1.0, 0.9, 0.88);
        tip.castShadow = true;
        bobShell.add(tip);
      }
      hairContainer.add(bobShell);
    }
  }

  function buildAccessories(accId) {
    clearContainer(headAccContainer);
    clearContainer(backAccContainer);
    fairyWingL = null;
    fairyWingR = null;
    capeMesh = null;

    if (accId === 'knitBeanie') {
      const beanieMat = makeMat(0xf43f5e, { roughness: 0.9 });
      const brimMat = makeMat(0xfef2f2, { roughness: 0.92 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.285, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        beanieMat
      );
      dome.position.set(0, 0.285, -0.025);
      dome.rotation.x = -0.22;
      dome.castShadow = true;
      headAccContainer.add(dome);

      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.045, 10, 24), brimMat);
      brim.rotation.x = Math.PI / 2 - 0.2;
      brim.position.set(0, 0.305, -0.01);
      brim.castShadow = true;
      headAccContainer.add(brim);

      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), brimMat);
      pom.position.set(0, 0.56, -0.09);
      pom.castShadow = true;
      headAccContainer.add(pom);
    } else if (accId === 'starlightCrown') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.82,
        roughness: 0.2,
        emissive: 0x92400e,
        emissiveIntensity: 0.18,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 10, 24), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.455, 0.01);
      headAccContainer.add(band);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.032, i % 2 === 0 ? 0.12 : 0.08, 6), goldMat);
        spire.position.set(Math.cos(a) * 0.18, 0.505 + (i % 2 === 0 ? 0.015 : 0), Math.sin(a) * 0.18 + 0.01);
        headAccContainer.add(spire);
        if (i % 2 === 0) {
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.022, 0),
            new THREE.MeshPhysicalMaterial({
              color: i === 0 ? 0xf472b6 : 0x38bdf8,
              emissive: i === 0 ? 0xec4899 : 0x0ea5e9,
              emissiveIntensity: 0.45,
              roughness: 0.1,
            })
          );
          gem.position.set(Math.cos(a) * 0.18, 0.575, Math.sin(a) * 0.18 + 0.01);
          headAccContainer.add(gem);
        }
      }
    } else if (accId === 'flowerGarland') {
      const vine = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.022, 8, 24),
        makeMat(0x22c55e, { roughness: 0.72 })
      );
      vine.rotation.x = Math.PI / 2 - 0.12;
      vine.position.set(0, 0.41, 0);
      headAccContainer.add(vine);

      const flowerColors = [0xfb7185, 0xfde047, 0xf472b6, 0xfff7ed, 0xa78bfa];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const f = new THREE.Group();
        f.position.set(Math.cos(a) * 0.255, 0.425 + Math.sin(a) * 0.01, Math.sin(a) * 0.235);
        f.lookAt(f.position.x * 2, f.position.y + 0.05, f.position.z * 2);
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 8, 8),
          makeMat(flowerColors[i % flowerColors.length], { roughness: 0.55 })
        );
        petal.scale.set(1, 1, 0.5);
        const center = new THREE.Mesh(
          new THREE.SphereGeometry(0.016, 8, 8),
          makeMat(0xfacc15, { roughness: 0.4 })
        );
        center.position.z = 0.018;
        f.add(petal, center);
        headAccContainer.add(f);
      }
    } else if (accId === 'crystalCape') {
      const capeGeo = new THREE.CylinderGeometry(0.15, 0.34, 0.54, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7);
      const capeMat = new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        emissive: 0x0891b2,
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      });
      capeMesh = new THREE.Mesh(capeGeo, capeMat);
      capeMesh.position.set(0, -0.04, -0.04);
      capeMesh.rotation.x = 0.18;
      backAccContainer.add(capeMesh);
    } else if (accId === 'fairyWings') {
      const wingMat = new THREE.MeshPhysicalMaterial({
        color: 0xf0abfc,
        emissive: 0xd946ef,
        emissiveIntensity: 0.22,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      function buildWing(side) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.06, 0.12, -0.17);
        const upper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), wingMat);
        upper.scale.set(1.15, 0.72, 0.1);
        upper.position.set(side * 0.2, 0.1, -0.03);
        upper.rotation.z = side * 0.45;
        const lower = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), wingMat);
        lower.scale.set(1.0, 0.62, 0.1);
        lower.position.set(side * 0.15, -0.08, -0.02);
        lower.rotation.z = -side * 0.35;
        pivot.add(upper, lower);
        return pivot;
      }
      fairyWingL = buildWing(-1);
      fairyWingR = buildWing(1);
      backAccContainer.add(fairyWingL, fairyWingR);
    }
  }

  function applyAppearance(avatarConfig = {}) {
    currentAppearance = { ...currentAppearance, ...avatarConfig };
    const { skinTone, hairStyle, hairColor, outfit, accessory } = currentAppearance;

    skinMat.color.setHex(getHex(skinTone, SKIN_TONES, 0xdba174));

    const outfitHex = getHex(outfit, OUTFITS, 0x0d9488);
    coatMat.color.setHex(outfitHex);
    const accent = new THREE.Color(outfitHex).offsetHSL(0.03, 0.05, 0.12);
    coatAccentMat.color.copy(accent);

    if (outfit === 'academyStarlight' || outfit === 'crystalRoyal' || outfit === 'auroraCloak') {
      coatMat.emissive.setHex(outfitHex);
      coatMat.emissiveIntensity = 0.12;
      coatMat.roughness = 0.45;
    } else {
      coatMat.emissive.setHex(0x000000);
      coatMat.emissiveIntensity = 0;
      coatMat.roughness = 0.72;
    }

    buildHair(hairStyle || 'braids', hairColor || 'midnight');
    buildAccessories(accessory || 'none');
  }

  function setAnimationState(name) {
    if (name && name !== animState) animState = name;
  }

  function update(dt, elapsed) {
    // Periodic cute blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      isBlinking = !isBlinking;
      blinkTimer = isBlinking ? 0.13 : 2.3 + Math.random() * 2.2;
    }
    const targetEyeY = isBlinking ? 0.12 : 1.0;
    eyeL.scale.y += (targetEyeY - eyeL.scale.y) * Math.min(1, dt * 22);
    eyeR.scale.y += (targetEyeY - eyeR.scale.y) * Math.min(1, dt * 22);

    // Fairy wing flutter
    if (fairyWingL && fairyWingR) {
      const flap = Math.sin(elapsed * (animState === 'run' || animState === 'ride' ? 14 : 7.5)) * 0.34;
      fairyWingL.rotation.y = 0.28 + flap;
      fairyWingR.rotation.y = -0.28 - flap;
    }
    if (capeMesh) {
      const billow = animState === 'run' || animState === 'ride' ? 0.42 : 0.18;
      capeMesh.rotation.x = billow + Math.sin(elapsed * 4.2) * 0.06;
    }

    // Subtle hair sway
    for (const h of currentHairGroups) {
      const amp = animState === 'run' || animState === 'ride' ? 0.12 : 0.04;
      h.pivot.rotation.x = (animState === 'run' || animState === 'ride' ? 0.2 : 0.04) + Math.sin(elapsed * 3.8 + h.phase) * amp;
    }

    // Pose blending based on animation state
    let bodyY = 0;
    let bodyTiltX = 0;
    let legLX = 0;
    let legRX = 0;
    let legLZ = 0;
    let legRZ = 0;
    let armLX = 0;
    let armRX = 0;
    let armLZ = -0.1;
    let armRZ = 0.1;
    let headY = 0.26;
    let headX = 0;
    let headZ = 0;

    if (animState === 'walk') {
      const t = elapsed * 8.5;
      bodyY = Math.abs(Math.sin(t)) * 0.04;
      bodyTiltX = 0.06;
      legLX = Math.sin(t) * 0.48;
      legRX = -Math.sin(t) * 0.48;
      armLX = -Math.sin(t) * 0.42;
      armRX = Math.sin(t) * 0.42;
    } else if (animState === 'run') {
      const t = elapsed * 13.5;
      bodyY = Math.abs(Math.sin(t)) * 0.095;
      bodyTiltX = 0.16;
      legLX = Math.sin(t) * 0.78;
      legRX = -Math.sin(t) * 0.78;
      armLX = -Math.sin(t) * 0.68;
      armRX = Math.sin(t) * 0.68;
      headX = -0.08;
    } else if (animState === 'ride') {
      const t = elapsed * 7.2;
      bodyY = Math.sin(t * 2) * 0.035;
      bodyTiltX = 0.1;
      legLX = -0.35;
      legRX = -0.35;
      legLZ = -0.58;
      legRZ = 0.58;
      armLX = -0.62;
      armRX = -0.62;
      armLZ = -0.22;
      armRZ = 0.22;
    } else if (animState === 'pet') {
      bodyY = Math.sin(elapsed * 3.5) * 0.015;
      bodyTiltX = 0.12;
      armRX = -1.15 + Math.sin(elapsed * 9) * 0.22;
      armRZ = 0.25 + Math.cos(elapsed * 9) * 0.14;
      armLX = -0.15;
      headX = 0.12;
      headZ = -0.12;
    } else if (animState === 'celebrate') {
      const t = elapsed * 10;
      bodyY = Math.abs(Math.sin(t * 0.7)) * 0.22;
      armLX = -2.45 + Math.sin(t) * 0.25;
      armRX = -2.45 - Math.sin(t) * 0.25;
      armLZ = -0.35;
      armRZ = 0.35;
      legLX = Math.sin(t * 0.7) * 0.22;
      legRX = -Math.sin(t * 0.7) * 0.22;
      headZ = Math.sin(t * 0.5) * 0.1;
    } else {
      // idle
      bodyY = Math.sin(elapsed * 2.4) * 0.012;
      armLZ = -0.12 - Math.sin(elapsed * 2.4) * 0.03;
      armRZ = 0.12 + Math.sin(elapsed * 2.4) * 0.03;
      headZ = Math.sin(elapsed * 1.1) * 0.04;
    }

    const lerp = Math.min(1, dt * 11);
    bodyRoot.position.y += (bodyY - bodyRoot.position.y) * lerp;
    torsoGroup.rotation.x += (bodyTiltX - torsoGroup.rotation.x) * lerp;
    legL.rotation.x += (legLX - legL.rotation.x) * lerp;
    legR.rotation.x += (legRX - legR.rotation.x) * lerp;
    legL.rotation.z += (legLZ - legL.rotation.z) * lerp;
    legR.rotation.z += (legRZ - legR.rotation.z) * lerp;
    armL.rotation.x += (armLX - armL.rotation.x) * lerp;
    armR.rotation.x += (armRX - armR.rotation.x) * lerp;
    armL.rotation.z += (armLZ - armL.rotation.z) * lerp;
    armR.rotation.z += (armRZ - armR.rotation.z) * lerp;
    headPivot.position.y += (headY - headPivot.position.y) * lerp;
    headPivot.rotation.x += (headX - headPivot.rotation.x) * lerp;
    headPivot.rotation.z += (headZ - headPivot.rotation.z) * lerp;
  }

  function dispose() {
    disposeGroup(group);
  }

  applyAppearance(currentAppearance);

  return {
    group,
    applyAppearance,
    setAnimationState,
    update,
    dispose,
  };
}
