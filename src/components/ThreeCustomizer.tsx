import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Eye, EyeOff, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { CustomLayer, GarmentSide } from '../shared/types';
import {
  buildGarmentAssembly,
  createContactShadowTexture,
  createCottonWeaveTexture,
  createStudioBackdropTexture,
  type BuiltGarment,
} from '../three/garmentBuilder';
import { loadOptionalGlbGarment } from '../three/garmentAssetLoader';
import { drawStudioSideCanvas } from '../three/studioDraw';

export type CameraViewPreset = 'front' | 'back' | 'back_neck' | 'left_sleeve' | 'right_sleeve' | 'side';
export type ThreeDisplayLayout = 'dual' | 'single';

export interface ThreeCustomizerControls {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
}

interface ThreeCustomizerProps {
  gender: 'male' | 'female';
  fit: string;
  size?: string;
  colorHex: string;
  layers: CustomLayer[];
  cameraPreset: CameraViewPreset;
  onCameraPresetChange: (preset: CameraViewPreset) => void;
  displayLayout?: ThreeDisplayLayout;
  onDisplayLayoutChange?: (layout: ThreeDisplayLayout) => void;
  onReadyExport?: (exporter: () => Record<GarmentSide, string>) => void;
  onReadyControls?: (controls: ThreeCustomizerControls) => void;
  showBoundaries?: boolean;
  selectedLayerId?: string | null;
  hideHud?: boolean;
  minHeightClass?: string;
}

const CAMERA_PRESETS: Record<CameraViewPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  front: { pos: [0, 0.04, 2.75], target: [0, -0.06, 0] },
  back: { pos: [0, 0.04, -2.75], target: [0, -0.06, 0] },
  back_neck: { pos: [0, 0.44, -1.78], target: [0, 0.28, 0] },
  left_sleeve: { pos: [2.42, 0.16, 0.52], target: [0.22, 0.04, 0] },
  right_sleeve: { pos: [-2.42, 0.16, 0.52], target: [-0.22, 0.04, 0] },
  side: { pos: [2.52, 0.06, 0.14], target: [0, -0.06, 0] },
};

const DUAL_CAMERA = { pos: [0, 0.08, 5.22] as [number, number, number], target: [0, -0.10, 0] as [number, number, number] };

export function ThreeCustomizer({
  gender,
  fit,
  size = 'L',
  colorHex,
  layers,
  cameraPreset,
  onCameraPresetChange,
  displayLayout = 'dual',
  onDisplayLayoutChange,
  onReadyExport,
  onReadyControls,
  showBoundaries = false,
  selectedLayerId = null,
  hideHud = false,
  minHeightClass = 'min-h-[400px] lg:min-h-[580px]',
}: ThreeCustomizerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneStateRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    garment?: BuiltGarment;
    backGarment?: BuiltGarment;
    shadowPlane?: THREE.Mesh;
    backShadowPlane?: THREE.Mesh;
    weaveBump?: THREE.CanvasTexture;
    canvases?: Record<GarmentSide, HTMLCanvasElement>;
    textures?: Record<GarmentSide, THREE.CanvasTexture>;
    imageCache: Map<string, HTMLImageElement>;
    isSoftwareGl: boolean;
    targetCamPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
    transitioning: boolean;
    requestRender: () => void;
    rebuildGarment: (g: 'male' | 'female', f: string, sz?: string) => void;
    applyLayout: (layout: ThreeDisplayLayout, preset: CameraViewPreset) => void;
    repaintAll: (hex: string, ls: CustomLayer[], bounds?: boolean, selId?: string | null) => void;
    latestHex: string;
    latestSize: string;
    latestLayers: CustomLayer[];
    latestShowBounds: boolean;
    latestSelectedId: string | null;
    latestLayout: ThreeDisplayLayout;
    latestPreset: CameraViewPreset;
  }>({
    imageCache: new Map(),
    isSoftwareGl: false,
    targetCamPos: new THREE.Vector3(0, 0.08, 4.18),
    targetLookAt: new THREE.Vector3(0, -0.03, 0),
    transitioning: false,
    requestRender: () => {},
    rebuildGarment: () => {},
    applyLayout: () => {},
    repaintAll: () => {},
    latestHex: colorHex,
    latestSize: size,
    latestLayers: layers,
    latestShowBounds: showBoundaries,
    latestSelectedId: selectedLayerId,
    latestLayout: displayLayout,
    latestPreset: cameraPreset,
  });

  // Initialize Three.js WebGL renderer once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglError('WebGL is unavailable on this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 560);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D viewport context was paused. Reload to restore.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050812');
    scene.fog = new THREE.FogExp2('#050812', 0.045);

    // Subtle studio reflection environment (kept restrained so matte cotton stays rich and deep)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.24;
    }
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      (mount.clientWidth || 640) / Math.max(1, mount.clientHeight || 560),
      0.1,
      50,
    );
    camera.position.set(0, 0.14, 3.05);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, -0.08, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.4;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.enablePan = true;

    // 3-Point Luxury Studio Lighting Rig (balanced key + soft fill + Galaxy Blue rim)
    const hemi = new THREE.HemisphereLight('#C8DBFF', '#121B2E', 0.56);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBF4', 1.62);
    keyLight.position.set(2.2, 3.0, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.8;
      keyLight.shadow.camera.right = 2.8;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#3B82F6', 1.25);
    rimLight.position.set(-2.5, 2.1, -2.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#B8D0FA', 0.62);
    fillLight.position.set(-2.6, 0.7, 2.6);
    scene.add(fillLight);

    const backFill = new THREE.DirectionalLight('#DCE8FF', 1.38);
    backFill.position.set(1.8, 2.0, -3.5);
    scene.add(backFill);

    // Subtle luminous Galaxy Blue radial atmospheric backdrop (screen-space, aspect-corrected on resize!)
    const backdropTex = createStudioBackdropTexture();
    backdropTex.colorSpace = THREE.SRGBColorSpace;
    backdropTex.wrapS = THREE.ClampToEdgeWrapping;
    backdropTex.wrapT = THREE.ClampToEdgeWrapping;
    const syncBackdropAspect = (w: number, h: number) => {
      const viewAspect = w / Math.max(1, h);
      // Cover-fit texture inside viewport without stretching the circular halo ring into an oval!
      if (viewAspect > 1) {
        backdropTex.repeat.set(1, 1 / viewAspect);
        backdropTex.offset.set(0, (1 - 1 / viewAspect) / 2);
      } else {
        backdropTex.repeat.set(viewAspect, 1);
        backdropTex.offset.set((1 - viewAspect) / 2, 0);
      }
      backdropTex.needsUpdate = true;
    };
    syncBackdropAspect(mount.clientWidth || 640, mount.clientHeight || 560);
    scene.background = backdropTex;

    // Sleek floating dark metallic circular studio podium disc (no harsh horizon plane slicing across halo ring!)
    const podiumY = -0.68;
    const podiumGeo = new THREE.CylinderGeometry(1.68, 1.78, 0.085, 96);
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x0a1122,
      roughness: 0.30,
      metalness: 0.72,
    });
    const podiumMesh = new THREE.Mesh(podiumGeo, podiumMat);
    podiumMesh.position.y = podiumY - 0.043;
    podiumMesh.receiveShadow = true;
    scene.add(podiumMesh);

    const podiumRingGeo = new THREE.RingGeometry(1.61, 1.682, 96);
    const podiumRingMat = new THREE.MeshBasicMaterial({
      color: 0x4ca3ff,
      transparent: true,
      opacity: 0.90,
      side: THREE.DoubleSide,
    });
    const podiumRing = new THREE.Mesh(podiumRingGeo, podiumRingMat);
    podiumRing.rotation.x = -Math.PI / 2;
    podiumRing.position.y = podiumY + 0.002;
    scene.add(podiumRing);

    const podiumLowerRingGeo = new THREE.TorusGeometry(1.775, 0.013, 12, 96);
    const podiumLowerRingMat = new THREE.MeshBasicMaterial({
      color: 0x1677ff,
      transparent: true,
      opacity: 0.78,
    });
    const podiumLowerRing = new THREE.Mesh(podiumLowerRingGeo, podiumLowerRingMat);
    podiumLowerRing.rotation.x = Math.PI / 2;
    podiumLowerRing.position.y = podiumY - 0.078;
    scene.add(podiumLowerRing);

    const floorGlowGeo = new THREE.CircleGeometry(2.35, 64);
    const floorGlowMat = new THREE.MeshBasicMaterial({
      color: 0x1677ff,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const floorMesh = new THREE.Mesh(floorGlowGeo, floorGlowMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = podiumY - 0.095;
    scene.add(floorMesh);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.42, 1.15);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(-0.88, podiumY + 0.004, 0);
    scene.add(shadowPlane);

    const backShadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    backShadowPlane.rotation.x = -Math.PI / 2;
    backShadowPlane.position.set(0.88, podiumY + 0.004, 0);
    scene.add(backShadowPlane);

    // Procedural knit fabric weave & per-side dynamic CanvasTextures
    const weaveBump = createCottonWeaveTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Match front/back canvas to natural torso proportion (4:5) so typography never stretches
    const makeSideCanvas = (w = 512, h = 640) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };
    const makeSideTexture = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    };

    const canvases: Record<GarmentSide, HTMLCanvasElement> = {
      front: makeSideCanvas(512, 640),
      back: makeSideCanvas(512, 640),
      left_sleeve: makeSideCanvas(512, 512),
      right_sleeve: makeSideCanvas(512, 512),
    };
    const textures: Record<GarmentSide, THREE.CanvasTexture> = {
      front: makeSideTexture(canvases.front),
      back: makeSideTexture(canvases.back),
      left_sleeve: makeSideTexture(canvases.left_sleeve),
      right_sleeve: makeSideTexture(canvases.right_sleeve),
    };

    // On-demand render scheduler with software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        if (sceneStateRef.current.transitioning) {
          if (isSoftwareGl) {
            camera.position.copy(sceneStateRef.current.targetCamPos);
            controls.target.copy(sceneStateRef.current.targetLookAt);
            sceneStateRef.current.transitioning = false;
          } else {
            camera.position.lerp(sceneStateRef.current.targetCamPos, 0.14);
            controls.target.lerp(sceneStateRef.current.targetLookAt, 0.14);
            if (
              camera.position.distanceTo(sceneStateRef.current.targetCamPos) < 0.015 &&
              controls.target.distanceTo(sceneStateRef.current.targetLookAt) < 0.015
            ) {
              camera.position.copy(sceneStateRef.current.targetCamPos);
              controls.target.copy(sceneStateRef.current.targetLookAt);
              sceneStateRef.current.transitioning = false;
            } else {
              renderDirty = true;
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('start', () => {
      sceneStateRef.current.transitioning = false;
    });
    controls.addEventListener('change', requestRender);

    const positionGarmentsForLayout = (layout: ThreeDisplayLayout) => {
      const gFront = sceneStateRef.current.garment;
      const gBack = sceneStateRef.current.backGarment;
      const sFront = sceneStateRef.current.shadowPlane;
      const sBack = sceneStateRef.current.backShadowPlane;
      if (!gFront || !gBack) return;

      if (layout === 'dual') {
        gFront.group.position.set(-0.88, -0.02, 0);
        gFront.group.rotation.set(0, 0.05, 0);
        gFront.group.visible = true;
        gBack.group.position.set(0.88, -0.02, 0);
        gBack.group.rotation.set(0, Math.PI - 0.05, 0);
        gBack.group.visible = true;
        if (sFront) {
          sFront.position.set(-0.88, podiumY + 0.004, 0);
          sFront.visible = true;
        }
        if (sBack) {
          sBack.position.set(0.88, podiumY + 0.004, 0);
          sBack.visible = true;
        }
      } else {
        gFront.group.position.set(0, 0.0, 0);
        gFront.group.rotation.set(0, 0, 0);
        gFront.group.visible = true;
        gBack.group.visible = false;
        if (sFront) {
          sFront.position.set(0, podiumY + 0.004, 0);
          sFront.visible = true;
        }
        if (sBack) sBack.visible = false;
      }
    };

    const applyLayout = (layout: ThreeDisplayLayout, preset: CameraViewPreset) => {
      sceneStateRef.current.latestLayout = layout;
      sceneStateRef.current.latestPreset = preset;
      positionGarmentsForLayout(layout);

      const aspect = mount && mount.clientHeight > 0 ? mount.clientWidth / mount.clientHeight : 1.3;
      if (layout === 'dual') {
        const dualFactor =
          aspect < 0.62 ? 2.04 : aspect < 0.78 ? 1.58 : aspect < 0.98 ? 1.28 : aspect < 1.22 ? 1.1 : 1;
        sceneStateRef.current.targetCamPos.set(
          DUAL_CAMERA.pos[0],
          DUAL_CAMERA.pos[1],
          DUAL_CAMERA.pos[2] * dualFactor,
        );
        sceneStateRef.current.targetLookAt.set(...DUAL_CAMERA.target);
      } else {
        const p = CAMERA_PRESETS[preset] || CAMERA_PRESETS.front;
        const factor = aspect < 0.85 ? 1.48 : aspect < 1.1 ? 1.2 : 1;
        sceneStateRef.current.targetCamPos.set(p.pos[0] * factor, p.pos[1], p.pos[2] * factor);
        sceneStateRef.current.targetLookAt.set(...p.target);
      }
      sceneStateRef.current.transitioning = true;
      requestRender();
    };

    let rebuildToken = 0;
    const rebuildGarment = (g: 'male' | 'female', f: string, sz = sceneStateRef.current.latestSize) => {
      const token = ++rebuildToken;
      sceneStateRef.current.latestSize = sz;
      if (sceneStateRef.current.garment) {
        scene.remove(sceneStateRef.current.garment.group);
        sceneStateRef.current.garment.dispose();
      }
      if (sceneStateRef.current.backGarment) {
        scene.remove(sceneStateRef.current.backGarment.group);
        sceneStateRef.current.backGarment.dispose();
      }
      const sharedTextures = {
        front: textures.front,
        back: textures.back,
        leftSleeve: textures.left_sleeve,
        rightSleeve: textures.right_sleeve,
      };
      const builtFront = buildGarmentAssembly({ gender: g, fit: f, size: sz }, weaveBump, sharedTextures);
      const builtBack = buildGarmentAssembly({ gender: g, fit: f, size: sz }, weaveBump, sharedTextures);
      sceneStateRef.current.garment = builtFront;
      sceneStateRef.current.backGarment = builtBack;
      scene.add(builtFront.group, builtBack.group);
      positionGarmentsForLayout(sceneStateRef.current.latestLayout);
      builtFront.setGarmentColor(sceneStateRef.current.latestHex);
      builtBack.setGarmentColor(sceneStateRef.current.latestHex);
      requestRender();

      // Upgrade silently to optional scanned GLB/GLTF assets when deployed under /public/assets/models/
      void Promise.all([
        loadOptionalGlbGarment({ gender: g, fit: f, size: sz }, weaveBump, sharedTextures),
        loadOptionalGlbGarment({ gender: g, fit: f, size: sz }, weaveBump, sharedTextures),
      ]).then(([glbFront, glbBack]) => {
        if (disposed || token !== rebuildToken || !glbFront || !glbBack) {
          glbFront?.dispose();
          glbBack?.dispose();
          return;
        }
        if (sceneStateRef.current.garment) {
          scene.remove(sceneStateRef.current.garment.group);
          sceneStateRef.current.garment.dispose();
        }
        if (sceneStateRef.current.backGarment) {
          scene.remove(sceneStateRef.current.backGarment.group);
          sceneStateRef.current.backGarment.dispose();
        }
        sceneStateRef.current.garment = glbFront;
        sceneStateRef.current.backGarment = glbBack;
        scene.add(glbFront.group, glbBack.group);
        positionGarmentsForLayout(sceneStateRef.current.latestLayout);
        glbFront.setGarmentColor(sceneStateRef.current.latestHex);
        glbBack.setGarmentColor(sceneStateRef.current.latestHex);
        requestRender();
      });
    };

    const repaintAll = (
      hex: string,
      ls: CustomLayer[],
      bounds = sceneStateRef.current.latestShowBounds,
      selId = sceneStateRef.current.latestSelectedId,
    ) => {
      sceneStateRef.current.latestHex = hex;
      sceneStateRef.current.latestLayers = ls;
      sceneStateRef.current.latestShowBounds = bounds;
      sceneStateRef.current.latestSelectedId = selId;

      // Load any new image layers first
      ls.forEach((l) => {
        if (l.type === 'image' && l.src && !sceneStateRef.current.imageCache.has(l.src)) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            repaintAll(
              sceneStateRef.current.latestHex,
              sceneStateRef.current.latestLayers,
              sceneStateRef.current.latestShowBounds,
              sceneStateRef.current.latestSelectedId,
            );
          };
          img.src = l.src;
          sceneStateRef.current.imageCache.set(l.src, img);
        }
      });

      (['front', 'back', 'left_sleeve', 'right_sleeve'] as GarmentSide[]).forEach((side) => {
        drawStudioSideCanvas(canvases[side], hex, side, ls, sceneStateRef.current.imageCache, {
          transparent: false,
          showBoundaries: bounds,
          selectedLayerId: null, // keep 3D garment realistic without dashed selection box
        });
        textures[side].needsUpdate = true;
      });
      sceneStateRef.current.garment?.setGarmentColor(hex);
      sceneStateRef.current.backGarment?.setGarmentColor(hex);
      requestRender();
    };

    Object.assign(sceneStateRef.current, {
      renderer,
      scene,
      camera,
      controls,
      shadowPlane,
      backShadowPlane,
      weaveBump,
      canvases,
      textures,
      isSoftwareGl,
      requestRender,
      rebuildGarment,
      applyLayout,
      repaintAll,
    });

    rebuildGarment(gender, fit, size);
    repaintAll(colorHex, layers);
    applyLayout(displayLayout, cameraPreset);
    // Jump immediately on first paint so there's zero awkward zoom-in flash
    camera.position.copy(sceneStateRef.current.targetCamPos);
    controls.target.copy(sceneStateRef.current.targetLookAt);
    sceneStateRef.current.transitioning = false;
    requestRender();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!mount || disposed) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      const aspect = w / h;
      syncBackdropAspect(w, h);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      applyLayout(sceneStateRef.current.latestLayout, sceneStateRef.current.latestPreset);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    // Repaint once Google Fonts (Cormorant Garamond / Cinzel / Playfair Display) finish loading
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          repaintAll(
            sceneStateRef.current.latestHex,
            sceneStateRef.current.latestLayers,
            sceneStateRef.current.latestShowBounds,
            sceneStateRef.current.latestSelectedId,
          );
        }
      }).catch(() => {});
    }

    return () => {
      disposed = true;
      ro.disconnect();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (sceneStateRef.current.garment) {
        sceneStateRef.current.garment.dispose();
      }
      if (sceneStateRef.current.backGarment) {
        sceneStateRef.current.backGarment.dispose();
      }
      weaveBump.dispose();
      shadowTex.dispose();
      backdropTex.dispose();
      podiumGeo.dispose();
      podiumMat.dispose();
      podiumRingGeo.dispose();
      podiumRingMat.dispose();
      podiumLowerRingGeo.dispose();
      podiumLowerRingMat.dispose();
      floorGlowGeo.dispose();
      floorGlowMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      Object.values(textures).forEach((t) => t.dispose());
      controls.dispose();
      renderer.dispose();
    };
    // Mount WebGL canvas once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild geometry only when gender, fit, or size changes
  useEffect(() => {
    sceneStateRef.current.rebuildGarment(gender, fit, size);
    sceneStateRef.current.repaintAll(colorHex, layers, showBoundaries, selectedLayerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender, fit, size]);

  // Repaint garment canvases whenever color, layers, or boundary guide change
  useEffect(() => {
    sceneStateRef.current.repaintAll(colorHex, layers, showBoundaries, selectedLayerId);
  }, [colorHex, layers, showBoundaries, selectedLayerId]);

  // Update dual/single layout & smooth camera transition when preset or layout changes
  useEffect(() => {
    sceneStateRef.current.applyLayout(displayLayout, cameraPreset);
  }, [displayLayout, cameraPreset]);

  // Register imperative zoom/reset camera controls
  useEffect(() => {
    if (!onReadyControls) return;
    const adjustZoom = (factor: number) => {
      const cam = sceneStateRef.current.camera;
      const ctrl = sceneStateRef.current.controls;
      if (!cam || !ctrl) return;
      const dir = cam.position.clone().sub(ctrl.target);
      const dist = Math.max(ctrl.minDistance, Math.min(ctrl.maxDistance, dir.length() * factor));
      dir.normalize().multiplyScalar(dist);
      sceneStateRef.current.targetCamPos.copy(ctrl.target).add(dir);
      sceneStateRef.current.targetLookAt.copy(ctrl.target);
      sceneStateRef.current.transitioning = true;
      sceneStateRef.current.requestRender();
    };
    onReadyControls({
      zoomIn: () => adjustZoom(0.84),
      zoomOut: () => adjustZoom(1.2),
      resetZoom: () => {
        sceneStateRef.current.applyLayout(displayLayout, cameraPreset);
      },
    });
  }, [displayLayout, cameraPreset, onReadyControls]);

  // Register high-resolution transparent PNG production print file exporter (1600×2000 front/back, 1200×1200 sleeves)
  useEffect(() => {
    if (!onReadyExport) return;
    onReadyExport(() => {
      const out = {} as Record<GarmentSide, string>;
      (['front', 'back', 'left_sleeve', 'right_sleeve'] as GarmentSide[]).forEach((side) => {
        const isSleeve = side === 'left_sleeve' || side === 'right_sleeve';
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = isSleeve ? 1200 : 1600;
        exportCanvas.height = isSleeve ? 1200 : 2000;
        drawStudioSideCanvas(exportCanvas, colorHex, side, layers, sceneStateRef.current.imageCache, {
          transparent: true,
          showBoundaries: false,
          selectedLayerId: null,
        });
        out[side] = exportCanvas.toDataURL('image/png');
      });
      return out;
    });
  }, [colorHex, layers, onReadyExport]);

  const zoomStep = (factor: number) => {
    const cam = sceneStateRef.current.camera;
    const ctrl = sceneStateRef.current.controls;
    if (!cam || !ctrl) return;
    const dir = cam.position.clone().sub(ctrl.target);
    const dist = Math.max(ctrl.minDistance, Math.min(ctrl.maxDistance, dir.length() * factor));
    dir.normalize().multiplyScalar(dist);
    sceneStateRef.current.targetCamPos.copy(ctrl.target).add(dir);
    sceneStateRef.current.targetLookAt.copy(ctrl.target);
    sceneStateRef.current.transitioning = true;
    sceneStateRef.current.requestRender();
  };

  return (
    <div
      className={`relative w-full h-full ${minHeightClass} bg-[#060913] overflow-hidden select-none`}
      data-testid="three-customizer-viewport"
      data-layout={displayLayout}
    >
      {/* Dedicated WebGL Mount Ref (Zero React siblings inside) */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#060913] px-6 text-center">
          <p className="text-sm text-[#AAB4C3]">{webglError}</p>
        </div>
      )}

      {/* Minimal Top-Left Viewport Info */}
      {!hideHud && (
        <div className="absolute top-3 left-3 pointer-events-none">
          <div className="px-2.5 py-1 bg-[#03040A]/82 border border-white/10 text-[10px] font-mono text-[#E8EDF7] uppercase tracking-[0.12em]">
            {gender} <span aria-hidden="true">·</span> {fit} <span aria-hidden="true">·</span>{' '}
            {displayLayout === 'dual' ? 'Dual Front & Back' : '360° Drag'}
          </div>
        </div>
      )}

      {/* Quick Top-Right Zoom Controls */}
      {!hideHud && (
        <div className="absolute top-3 right-3 flex items-center gap-1 bg-[#03040A]/82 border border-white/12 p-0.5">
          <button
            type="button"
            onClick={() => zoomStep(0.84)}
            aria-label="Zoom in 3D view"
            className="p-1.5 text-[#AAB4C3] hover:text-white hover:bg-white/10"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomStep(1.2)}
            aria-label="Zoom out 3D view"
            className="p-1.5 text-[#AAB4C3] hover:text-white hover:bg-white/10"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtle Dual Side-by-Side Labels (clickable to zoom into that view) */}
      {!hideHud && displayLayout === 'dual' && (
        <div className="absolute bottom-[104px] sm:bottom-[92px] inset-x-0 pointer-events-none flex justify-around px-4 sm:px-6 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => {
              onCameraPresetChange('front');
              onDisplayLayoutChange?.('single');
            }}
            className="pointer-events-auto text-[10px] font-mono uppercase tracking-[0.2em] text-[#AAB4C3] hover:text-[#8EC5FF] transition-colors bg-[#03040A]/70 px-2.5 py-0.5 border border-white/10"
          >
            Front View
          </button>
          <button
            type="button"
            onClick={() => {
              onCameraPresetChange('back');
              onDisplayLayoutChange?.('single');
            }}
            className="pointer-events-auto text-[10px] font-mono uppercase tracking-[0.2em] text-[#AAB4C3] hover:text-[#8EC5FF] transition-colors bg-[#03040A]/70 px-2.5 py-0.5 border border-white/10"
          >
            Back View
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Camera Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[96%]">
        <button
          type="button"
          onClick={() => setControlsCollapsed((v) => !v)}
          aria-expanded={!controlsCollapsed}
          className="mb-1.5 px-2.5 py-1 bg-[#03040A]/85 border border-white/15 text-[10px] font-mono uppercase tracking-[0.14em] text-[#AAB4C3] hover:text-white inline-flex items-center gap-1.5"
        >
          {controlsCollapsed ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {controlsCollapsed ? 'Show Views' : 'Hide Views'}
        </button>
        {!controlsCollapsed && (
          <div className="flex items-center gap-1 p-1 bg-[#03040A]/88 border border-white/15 overflow-x-auto max-w-full">
            {onDisplayLayoutChange && (
              <>
                <button
                  type="button"
                  onClick={() => onDisplayLayoutChange('dual')}
                  className={`px-2.5 py-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors ${
                    displayLayout === 'dual'
                      ? 'bg-[#1677FF] text-white font-semibold'
                      : 'text-[#AAB4C3] hover:text-white hover:bg-white/5'
                  }`}
                >
                  Dual View
                </button>
                <span className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
              </>
            )}
            {(
              [
                { id: 'front', label: 'Front' },
                { id: 'back', label: 'Back' },
                { id: 'back_neck', label: 'Back Neck' },
                { id: 'left_sleeve', label: 'L Sleeve' },
                { id: 'right_sleeve', label: 'R Sleeve' },
                { id: 'side', label: 'Side' },
              ] as Array<{ id: CameraViewPreset; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  onCameraPresetChange(btn.id);
                  onDisplayLayoutChange?.('single');
                }}
                className={`px-2.5 py-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors ${
                  displayLayout === 'single' && cameraPreset === btn.id
                    ? 'bg-[#1677FF] text-white font-semibold'
                    : 'text-[#AAB4C3] hover:text-white hover:bg-white/5'
                }`}
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              aria-label="Reset 3D camera"
              onClick={() => {
                onDisplayLayoutChange?.('dual');
                onCameraPresetChange('front');
              }}
              className="px-2 py-1.5 text-[#AAB4C3] hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

