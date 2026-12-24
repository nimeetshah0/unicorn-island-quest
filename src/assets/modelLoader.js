/* =====================================================================
   Unicorn Island 3D — Cached Progressive GLB Asset Loader & Material Sanitizer
   Safe for older iPadOS Safari & headless Node environments.
   ===================================================================== */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getDeviceProfile } from '../utils/device.js';

const _gltfCache = new Map();
let _loader = null;

function getLoader() {
  if (!_loader) _loader = new GLTFLoader();
  return _loader;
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
 * Convert MeshPhysicalMaterial exported by Blender into a lighter
 * MeshStandardMaterial when running on iOS/iPadOS Safari.
 */
export function sanitizeGLBMaterial(mat) {
  if (!mat) return mat;
  if (getDeviceProfile().usePhysicalMaterials) return mat;
  if (mat.isMeshPhysicalMaterial) {
    const std = new THREE.MeshStandardMaterial({
      name: mat.name,
      color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
      map: mat.map || null,
      normalMap: mat.normalMap || null,
      normalScale: mat.normalScale ? mat.normalScale.clone() : new THREE.Vector2(1, 1),
      roughness: mat.roughness ?? 0.65,
      roughnessMap: mat.roughnessMap || null,
      metalness: mat.metalness ?? 0.05,
      metalnessMap: mat.metalnessMap || null,
      emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
      emissiveMap: mat.emissiveMap || null,
      emissiveIntensity: mat.emissiveIntensity ?? 1.0,
      transparent: Boolean(mat.transparent),
      opacity: mat.opacity ?? 1.0,
      alphaTest: mat.alphaTest ?? 0,
      side: mat.side ?? THREE.FrontSide,
      vertexColors: Boolean(mat.vertexColors),
    });
    for (let i = 0; i < PHYSICAL_ONLY_KEYS.length; i++) {
      if (PHYSICAL_ONLY_KEYS[i] in std) delete std[PHYSICAL_ONLY_KEYS[i]];
    }
    return std;
  }
  return mat;
}

/**
 * Load and cache a GLB asset once across all entity instances and peers.
 * Returns null cleanly in headless Node environments or if loading fails.
 */
export function loadGLB(url) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(null);
  }
  if (_gltfCache.has(url)) {
    return _gltfCache.get(url);
  }
  const promise = new Promise((resolve) => {
    getLoader().load(
      url,
      (gltf) => {
        if (gltf && gltf.scene) {
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((obj) => {
            if (obj.isMesh && obj.geometry) {
              obj.geometry.userData.sharedAsset = true;
              if (Array.isArray(obj.material)) {
                obj.material = obj.material.map((m) => sanitizeGLBMaterial(m));
              } else if (obj.material) {
                obj.material = sanitizeGLBMaterial(obj.material);
              }
            }
          });
        }
        resolve(gltf || null);
      },
      undefined,
      (err) => {
        console.warn(`[modelLoader] Failed to load GLB "${url}":`, err?.message || err);
        resolve(null);
      }
    );
  });
  _gltfCache.set(url, promise);
  return promise;
}

/**
 * Strip Blender auto-suffixes like ".001" if needed when indexing mesh names.
 */
export function stripBlenderSuffix(name = '') {
  return String(name).replace(/\.\d{3}$/, '');
}

/**
 * Index all meshes in a GLTF scene by exact name and stripped name.
 */
export function getNamedMeshMap(gltf) {
  const map = new Map();
  if (!gltf || !gltf.scene) return map;
  gltf.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name && !map.has(obj.name)) {
      map.set(obj.name, obj);
    }
    const clean = stripBlenderSuffix(obj.name);
    if (clean && !map.has(clean)) {
      map.set(clean, obj);
    }
    if (obj.parent && obj.parent.isObject3D && obj.parent !== gltf.scene) {
      const pName = obj.parent.name;
      if (pName && !map.has(pName)) {
        // Store parent reference only via fallback if needed
        const cleanParent = stripBlenderSuffix(pName);
        if (cleanParent && !map.has(`${cleanParent}::${clean}`)) {
          map.set(`${cleanParent}::${clean}`, obj);
        }
      }
    }
  });
  return map;
}

/**
 * Find all mesh objects under a GLTF scene matching a predicate.
 */
export function getMatchingMeshes(gltf, matchFn) {
  const out = [];
  if (!gltf || !gltf.scene) return out;
  gltf.scene.traverse((obj) => {
    if (obj.isMesh && matchFn(obj)) {
      out.push(obj);
    }
  });
  return out;
}

/**
 * Create a lightweight THREE.Mesh sharing a cached GLB geometry, with optional
 * live material override or per-material-name resolver function.
 */
export function createBoundMesh(sourceMesh, materialOverrideOrResolver = null, opts = {}) {
  if (!sourceMesh || !sourceMesh.geometry) return null;
  const { castShadow = true, receiveShadow = true } = opts;

  let mat = sourceMesh.material;
  if (typeof materialOverrideOrResolver === 'function') {
    if (Array.isArray(sourceMesh.material)) {
      mat = sourceMesh.material.map((m) => materialOverrideOrResolver(m?.name || '', m));
    } else {
      mat = materialOverrideOrResolver(sourceMesh.material?.name || '', sourceMesh.material);
    }
  } else if (materialOverrideOrResolver) {
    mat = materialOverrideOrResolver;
  }

  const mesh = new THREE.Mesh(sourceMesh.geometry, mat);
  mesh.name = sourceMesh.name || '';
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Build a THREE.Group of matching named meshes positioned at their GLB node
 * local transforms relative to the scene root.
 */
export function createBoundGroup(gltf, matchFn, materialResolver = null, opts = {}) {
  const group = new THREE.Group();
  if (!gltf || !gltf.scene) return group;
  gltf.scene.updateMatrixWorld(true);
  const { castShadow = true, receiveShadow = true } = opts;
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();

  gltf.scene.traverse((obj) => {
    if (!obj.isMesh || !matchFn(obj)) return;
    const mesh = createBoundMesh(obj, materialResolver, { castShadow, receiveShadow });
    if (!mesh) return;
    obj.matrixWorld.decompose(tmpPos, tmpQuat, tmpScale);
    mesh.position.copy(tmpPos);
    mesh.quaternion.copy(tmpQuat);
    mesh.scale.copy(tmpScale);
    group.add(mesh);
  });

  return group;
}

/**
 * Resolve a single mesh or multi-material submesh set belonging to a named Blender
 * object. When Blender exports a multi-material object as glTF, GLTFLoader splits
 * it into a parent Group named <objName> containing primitive child Meshes.
 */
export function createBoundPart(gltf, partName, materialResolver = null, opts = {}) {
  if (!gltf || !gltf.scene) return null;
  const { castShadow = true, receiveShadow = true } = opts;
  let found = null;
  gltf.scene.traverse((obj) => {
    if (found) return;
    const clean = stripBlenderSuffix(obj.name);
    if (obj.name === partName || clean === partName) {
      found = obj;
    }
  });
  if (!found) return null;

  if (found.isMesh) {
    return createBoundMesh(found, materialResolver, { castShadow, receiveShadow });
  }

  // Multi-material Blender object exported as a GLTF Group of primitive Meshes
  const group = new THREE.Group();
  group.name = partName;
  found.children.forEach((child) => {
    if (child.isMesh) {
      const m = createBoundMesh(child, materialResolver, { castShadow, receiveShadow });
      if (m) {
        m.position.copy(child.position);
        m.quaternion.copy(child.quaternion);
        m.scale.copy(child.scale);
        group.add(m);
      }
    }
  });
  return group.children.length > 0 ? group : null;
}

/**
 * Find the first BufferGeometry for a named Blender object or group child.
 */
export function getPartGeometry(gltf, partName) {
  if (!gltf || !gltf.scene) return null;
  let found = null;
  gltf.scene.traverse((obj) => {
    if (found) return;
    const clean = stripBlenderSuffix(obj.name);
    if (obj.name === partName || clean === partName) {
      found = obj;
    }
  });
  if (!found) return null;
  if (found.isMesh) return found.geometry;
  const firstMesh = found.children.find((c) => c.isMesh);
  return firstMesh ? firstMesh.geometry : null;
}
