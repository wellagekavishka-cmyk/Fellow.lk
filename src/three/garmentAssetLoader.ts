import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BuiltGarment, GarmentProfile } from './garmentBuilder';

export interface GarmentModelStatus {
  male: boolean;
  female: boolean;
  paths: {
    male: string;
    female: string;
  };
  requiredMeshes: string[];
}

const MODEL_PATHS = {
  male: '/assets/models/mens-tee.glb',
  female: '/assets/models/womens-tee.glb',
} as const;

let cachedStatus: GarmentModelStatus | null = null;
let statusPromise: Promise<GarmentModelStatus> | null = null;

/**
 * Checks server-side /api/models/status once per session so missing optional GLB files
 * never trigger noisy browser 404 console errors.
 */
export async function getAvailableGarmentModels(): Promise<GarmentModelStatus> {
  if (cachedStatus) return cachedStatus;
  if (!statusPromise) {
    statusPromise = fetch('/api/models/status')
      .then((res) => (res.ok ? (res.json() as Promise<GarmentModelStatus>) : null))
      .then((data) => {
        cachedStatus = data || {
          male: false,
          female: false,
          paths: { male: MODEL_PATHS.male, female: MODEL_PATHS.female },
          requiredMeshes: ['front', 'back', 'left_sleeve', 'right_sleeve', 'collar', 'inner_neck'],
        };
        return cachedStatus;
      })
      .catch(() => {
        cachedStatus = {
          male: false,
          female: false,
          paths: { male: MODEL_PATHS.male, female: MODEL_PATHS.female },
          requiredMeshes: ['front', 'back', 'left_sleeve', 'right_sleeve', 'collar', 'inner_neck'],
        };
        return cachedStatus;
      });
  }
  return statusPromise;
}

/**
 * Loads a real UV-mapped GLB/GLTF garment asset (mens-tee.glb / womens-tee.glb) when present,
 * binds dynamic artwork CanvasTextures to named print meshes, normalizes scale/centering for the
 * studio podium, and exposes the identical BuiltGarment interface as procedural geometry.
 */
export async function loadOptionalGlbGarment(
  profile: GarmentProfile,
  weaveBump: THREE.CanvasTexture,
  textures: {
    front: THREE.CanvasTexture;
    back: THREE.CanvasTexture;
    leftSleeve: THREE.CanvasTexture;
    rightSleeve: THREE.CanvasTexture;
  },
): Promise<BuiltGarment | null> {
  const status = await getAvailableGarmentModels();
  const hasAsset = profile.gender === 'female' ? status.female : status.male;
  if (!hasAsset) return null;

  const url = profile.gender === 'female' ? status.paths.female : status.paths.male;
  const loader = new GLTFLoader();

  try {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;
    const group = new THREE.Group();
    const disposables: Array<{ dispose: () => void }> = [];

    const makeFabricMat = (map: THREE.CanvasTexture) =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map,
        bumpMap: weaveBump,
        bumpScale: 0.004,
        roughness: 0.9,
        metalness: 0.0,
        sheen: 0.34,
        sheenRoughness: 0.74,
        sheenColor: new THREE.Color('#DCE6F5'),
        envMapIntensity: 0.24,
        side: THREE.DoubleSide,
      });

    const frontMaterial = makeFabricMat(textures.front);
    const backMaterial = makeFabricMat(textures.back);
    const leftSleeveMaterial = makeFabricMat(textures.leftSleeve);
    const rightSleeveMaterial = makeFabricMat(textures.rightSleeve);
    const collarMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.3,
      side: THREE.DoubleSide,
    });
    const trimMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const innerMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    disposables.push(
      frontMaterial,
      backMaterial,
      leftSleeveMaterial,
      rightSleeveMaterial,
      collarMaterial,
      trimMaterial,
      innerMaterial,
    );

    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.geometry) disposables.push(obj.geometry);
      const name = (obj.name || '').toLowerCase();

      if (name.includes('front')) {
        obj.material = frontMaterial;
      } else if (name.includes('back')) {
        obj.material = backMaterial;
      } else if (name.includes('left') && name.includes('sleeve')) {
        obj.material = leftSleeveMaterial;
      } else if (name.includes('right') && name.includes('sleeve')) {
        obj.material = rightSleeveMaterial;
      } else if (name.includes('collar') || name.includes('neck_rib')) {
        obj.material = collarMaterial;
      } else if (name.includes('inner')) {
        obj.material = innerMaterial;
      } else {
        obj.material = trimMaterial;
      }
    });

    // Normalize scale & center cleanly above studio podium
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.y, 0.001);
    const targetHeight = profile.gender === 'female' ? 1.18 : 1.24;
    const scale = targetHeight / maxDim;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    group.add(root);

    const setGarmentColor = (hex: string) => {
      const base = new THREE.Color(hex);
      const lum = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;
      collarMaterial.color.copy(base).multiplyScalar(lum > 0.7 ? 0.96 : 0.98);
      trimMaterial.color.copy(base).multiplyScalar(lum > 0.7 ? 0.92 : 0.88);
      innerMaterial.color.copy(base).multiplyScalar(lum > 0.65 ? 0.66 : lum < 0.08 ? 0.45 : 0.56);
    };

    return {
      group,
      frontMaterial,
      backMaterial,
      leftSleeveMaterial,
      rightSleeveMaterial,
      collarMaterial,
      trimMaterial,
      setGarmentColor,
      dispose: () => {
        disposables.forEach((d) => d.dispose());
      },
    };
  } catch {
    return null;
  }
}
