import * as THREE from "three";
import {
  clampCameraToWalkableBounds,
  DEFAULT_WALKABLE_BOUNDS,
  detectQualityTier,
  HOI_AN_LANDMARKS,
  type LandmarkHotspot,
  type QualityTier,
  type WalkableBounds,
} from "./hybrid-immersive";
import {
  evaluateRealWorldJourney,
  REAL_WORLD_JOURNEY_STOPS,
} from "./real-world-journey";

export interface ProjectedLandmark {
  landmark: LandmarkHotspot;
  xPct: number;
  yPct: number;
  visible: boolean;
}

export interface RealWorldCanvasStatus {
  firstSceneReady: boolean;
  loadedStops: number;
  totalStops: number;
  failedStops: number;
  qualityTier: QualityTier;
}

export interface RealWorldCanvasOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  walkableBounds?: WalkableBounds;
  landmarks?: LandmarkHotspot[];
  onStatusChange?: (status: RealWorldCanvasStatus) => void;
  onLandmarksProjected?: (markers: ProjectedLandmark[]) => void;
}

export interface RealWorldCanvasInstance {
  setProgress(unboundedProgress: number): void;
  setPointer(nx: number, ny: number): void;
  resize(width: number, height: number): void;
  setActive(active: boolean): void;
  loadOptionalGltfMesh(meshUrl: string | null, collisionUrl: string | null): Promise<void>;
  retryFailed(): void;
  dispose(): void;
}

const VERTEX_SHADER = `
  uniform sampler2D uDepthA;
  uniform sampler2D uDepthB;
  uniform float uBlend;
  uniform float uDepthScale;
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    float dA = texture2D(uDepthA, uv).r;
    float dB = texture2D(uDepthB, uv).r;
    float depth = mix(dA, dB, uBlend);
    vDepth = depth;

    vec3 radialDir = normalize(vec3(position.x, 0.0, position.z));
    vec3 displaced = position - radialDir * (depth - 0.35) * uDepthScale;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform sampler2D uDepthA;
  uniform sampler2D uDepthB;
  uniform float uBlend;
  uniform vec2 uPointer;
  uniform float uTime;
  varying vec2 vUv;
  varying float vDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(9.2, 4.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float dA = texture2D(uDepthA, vUv).r;
    float dB = texture2D(uDepthB, vUv).r;

    vec2 uvA = clamp(vUv + uPointer * (dA - 0.35) * 0.014, vec2(0.004), vec2(0.996));
    vec2 uvB = clamp(vUv + uPointer * (dB - 0.35) * 0.014, vec2(0.004), vec2(0.996));

    vec3 colA = texture2D(uTexA, uvA).rgb;
    vec3 colB = texture2D(uTexB, uvB).rgb;

    float mist = fbm(vUv * 3.0 + vec2(uTime * 0.015, -uBlend * 0.9));
    float mixT = smoothstep(
      clamp(uBlend - 0.22, 0.0, 1.0),
      clamp(uBlend + 0.22, 0.0, 1.0),
      uBlend * 1.1 + (mist - 0.5) * 0.26
    );
    vec3 col = mix(colA, colB, clamp(mixT, 0.0, 1.0));
    col = mix(col, vec3(0.75, 0.83, 0.91), (1.0 - vDepth) * 0.09);

    vec2 c = vUv - 0.5;
    col *= mix(0.84, 1.0, smoothstep(0.92, 0.32, length(c)));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function createFallbackDepthTexture(): THREE.DataTexture {
  const w = 16;
  const h = 32;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const val = Math.round((1 - y / (h - 1)) * 220);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

export function createRealWorldJourneyCanvas(
  options: RealWorldCanvasOptions,
): RealWorldCanvasInstance {
  const {
    canvas,
    reducedMotion,
    walkableBounds = DEFAULT_WALKABLE_BOUNDS,
    landmarks = HOI_AN_LANDMARKS,
    onStatusChange,
    onLandmarksProjected,
  } = options;

  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const quality = detectQualityTier({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    deviceMemory: nav?.deviceMemory,
    hardwareConcurrency: nav?.hardwareConcurrency,
  });

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality.antialias,
    alpha: false,
    powerPreference: quality.tier === "high" ? "high-performance" : "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06111c);

  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 0.34);

  // Curved 130° First-Person Panoramic Cylinder Arc with adaptive quality subdivision
  const thetaLength = Math.PI * 0.72;
  const thetaStart = Math.PI - thetaLength * 0.5;
  const cylGeo = new THREE.CylinderGeometry(
    4.6,
    4.6,
    5.6,
    quality.segX,
    quality.segY,
    true,
    thetaStart,
    thetaLength,
  );
  const uvAttr = cylGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setX(i, 1 - uvAttr.getX(i));
  }

  const placeholderColor = new THREE.DataTexture(new Uint8Array([8, 22, 36, 255]), 1, 1);
  placeholderColor.needsUpdate = true;
  const fallbackDepth = createFallbackDepthTexture();

  const totalStops = REAL_WORLD_JOURNEY_STOPS.length;
  const colorTextures: THREE.Texture[] = REAL_WORLD_JOURNEY_STOPS.map(() => placeholderColor);
  const depthTextures: THREE.Texture[] = REAL_WORLD_JOURNEY_STOPS.map(() => fallbackDepth);
  const stopState: ("idle" | "loading" | "loaded" | "failed")[] = REAL_WORLD_JOURNEY_STOPS.map(
    () => "idle",
  );

  // Optional Photogrammetry / Collision GLB containers (loaded on-demand via GLTFLoader when metadata provides URLs)
  let loadedMeshRoot: THREE.Object3D | null = null;
  const activeBounds: WalkableBounds = {
    min: [...walkableBounds.min],
    max: [...walkableBounds.max],
  };

  const loader = new THREE.TextureLoader();

  const emitStatus = () => {
    const loadedStops = stopState.filter((s) => s === "loaded").length;
    const failedStops = stopState.filter((s) => s === "failed").length;
    onStatusChange?.({
      firstSceneReady: stopState[0] === "loaded",
      loadedStops,
      totalStops,
      failedStops,
      qualityTier: quality.tier,
    });
  };

  const loadStop = (idx: number) => {
    const wrapped = ((idx % totalStops) + totalStops) % totalStops;
    if (stopState[wrapped] === "loading" || stopState[wrapped] === "loaded") return;
    stopState[wrapped] = "loading";
    const stop = REAL_WORLD_JOURNEY_STOPS[wrapped];

    let colorDone = false;
    let depthDone = false;
    let colorFailed = false;

    const finishCheck = () => {
      if (!colorDone || !depthDone) return;
      stopState[wrapped] = colorFailed ? "failed" : "loaded";
      emitStatus();
      const nextIdx = (wrapped + 1) % totalStops;
      const prevIdx = (wrapped - 1 + totalStops) % totalStops;
      if (stopState[nextIdx] === "idle") loadStop(nextIdx);
      if (stopState[prevIdx] === "idle") loadStop(prevIdx);
    };

    loader.load(
      stop.imageUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        colorTextures[wrapped] = tex;
        colorDone = true;
        finishCheck();
      },
      undefined,
      () => {
        colorFailed = true;
        colorDone = true;
        finishCheck();
      },
    );

    loader.load(
      stop.depthMapUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        depthTextures[wrapped] = tex;
        depthDone = true;
        finishCheck();
      },
      undefined,
      () => {
        depthTextures[wrapped] = fallbackDepth;
        depthDone = true;
        finishCheck();
      },
    );
  };

  loadStop(0);

  const uniforms = {
    uTexA: { value: placeholderColor as THREE.Texture },
    uTexB: { value: placeholderColor as THREE.Texture },
    uDepthA: { value: fallbackDepth as THREE.Texture },
    uDepthB: { value: fallbackDepth as THREE.Texture },
    uBlend: { value: 0 },
    uDepthScale: { value: 0.9 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    side: THREE.BackSide,
  });

  scene.add(new THREE.Mesh(cylGeo, mat));

  let targetRawProgress = 0;
  let currentRawProgress = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let currentPtrX = 0;
  let currentPtrY = 0;
  let active = true;
  let disposed = false;
  let rafId = 0;
  let frameCounter = 0;
  const timer = new THREE.Timer();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const projVec = new THREE.Vector3();

  const lerpVal = (a: number, b: number, t: number) => a + (b - a) * t;

  const renderFrame = (ts?: number) => {
    if (disposed) return;
    if (active) {
      timer.update(ts);
      const elapsed = timer.getElapsed();
      currentRawProgress = lerpVal(currentRawProgress, targetRawProgress, reducedMotion ? 1 : 0.055);
      currentPtrX = lerpVal(currentPtrX, targetPtrX, 0.05);
      currentPtrY = lerpVal(currentPtrY, targetPtrY, 0.05);

      const st = evaluateRealWorldJourney(currentRawProgress);
      const stopA = REAL_WORLD_JOURNEY_STOPS[st.currentIndex];
      const stopB = REAL_WORLD_JOURNEY_STOPS[st.nextIndex];

      if (stopState[st.currentIndex] === "idle") loadStop(st.currentIndex);
      if (stopState[st.nextIndex] === "idle") loadStop(st.nextIndex);
      if (stopState[st.prevIndex] === "idle") loadStop(st.prevIndex);

      uniforms.uTexA.value = colorTextures[st.currentIndex];
      uniforms.uTexB.value = colorTextures[st.nextIndex];
      uniforms.uDepthA.value = depthTextures[st.currentIndex];
      uniforms.uDepthB.value = depthTextures[st.nextIndex];
      uniforms.uBlend.value = st.blend;
      uniforms.uDepthScale.value = lerpVal(stopA.depthStrength, stopB.depthStrength, st.blend);
      uniforms.uPointer.value.set(
        reducedMotion ? 0 : currentPtrX,
        reducedMotion ? 0 : -currentPtrY,
      );
      uniforms.uTime.value = reducedMotion ? 0 : elapsed;

      const camAX = lerpVal(stopA.camStart[0], stopA.camEnd[0], st.localT);
      const camAY = lerpVal(stopA.camStart[1], stopA.camEnd[1], st.localT);
      const camAZ = lerpVal(stopA.camStart[2], stopA.camEnd[2], st.localT);

      // Enforce 3D AABB walkable collision bounds so camera never clips outside verified space
      const [clampedX, clampedY, clampedZ] = clampCameraToWalkableBounds(
        [
          lerpVal(camAX, stopB.camStart[0], st.blend),
          lerpVal(camAY, stopB.camStart[1], st.blend),
          lerpVal(camAZ, stopB.camStart[2], st.blend),
        ],
        activeBounds,
      );

      const yawA = lerpVal(stopA.yawStart, stopA.yawEnd, st.localT);
      const pitchA = lerpVal(stopA.pitchStart, stopA.pitchEnd, st.localT);
      const yaw = lerpVal(yawA, stopB.yawStart, st.blend) + (reducedMotion ? 0 : -currentPtrX * 0.065);
      const pitch =
        lerpVal(pitchA, stopB.pitchStart, st.blend) + (reducedMotion ? 0 : -currentPtrY * 0.035);

      camera.position.set(clampedX, clampedY, clampedZ);
      euler.set(pitch, yaw, 0, "YXZ");
      camera.quaternion.setFromEuler(euler);
      camera.updateMatrixWorld();

      renderer.render(scene, camera);

      // Project world-space 3D Landmark Discovery hotspots every 4 frames (~15Hz) to avoid React overhead
      frameCounter += 1;
      if (onLandmarksProjected && frameCounter % 4 === 0) {
        const activeStopId = st.blend > 0.5 ? stopB.id : stopA.id;
        const projected: ProjectedLandmark[] = landmarks
          .filter((lm) => lm.stopId === activeStopId)
          .map((lm) => {
            projVec.set(lm.worldPosition[0], lm.worldPosition[1], lm.worldPosition[2]);
            projVec.project(camera);
            const visible =
              projVec.z > -1 &&
              projVec.z < 1 &&
              projVec.x > -0.88 &&
              projVec.x < 0.88 &&
              projVec.y > -0.75 &&
              projVec.y < 0.75;
            return {
              landmark: lm,
              xPct: Number(((projVec.x * 0.5 + 0.5) * 100).toFixed(1)),
              yPct: Number(((-projVec.y * 0.5 + 0.5) * 100).toFixed(1)),
              visible,
            };
          });
        onLandmarksProjected(projected);
      }
    }
    rafId = window.requestAnimationFrame(renderFrame);
  };

  rafId = window.requestAnimationFrame(renderFrame);

  return {
    setProgress(unboundedProgress: number) {
      targetRawProgress = unboundedProgress;
    },
    setPointer(nx: number, ny: number) {
      targetPtrX = Math.max(-1, Math.min(1, nx));
      targetPtrY = Math.max(-1, Math.min(1, ny));
    },
    resize(width: number, height: number) {
      if (width <= 0 || height <= 0 || disposed) return;
      const aspect = width / height;
      camera.aspect = aspect;
      camera.fov = aspect < 0.85 ? 64 : 52;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    setActive(isActive: boolean) {
      active = isActive;
    },
    async loadOptionalGltfMesh(meshUrl: string | null, collisionUrl: string | null) {
      if (disposed || (!meshUrl && !collisionUrl)) return;
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const gltfLoader = new GLTFLoader();
      if (meshUrl) {
        const gltf = await gltfLoader.loadAsync(meshUrl);
        if (disposed) return;
        if (loadedMeshRoot) scene.remove(loadedMeshRoot);
        loadedMeshRoot = gltf.scene;
        scene.add(loadedMeshRoot);
      }
      if (collisionUrl) {
        const colGltf = await gltfLoader.loadAsync(collisionUrl);
        if (disposed) return;
        const box = new THREE.Box3().setFromObject(colGltf.scene);
        if (!box.isEmpty()) {
          activeBounds.min = [box.min.x, box.min.y, box.min.z];
          activeBounds.max = [box.max.x, box.max.y, box.max.z];
        }
      }
    },
    retryFailed() {
      for (let i = 0; i < totalStops; i++) {
        if (stopState[i] === "failed") {
          stopState[i] = "idle";
          loadStop(i);
        }
      }
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      timer.dispose();
      if (loadedMeshRoot) scene.remove(loadedMeshRoot);
      cylGeo.dispose();
      mat.dispose();
      placeholderColor.dispose();
      fallbackDepth.dispose();
      for (const tex of colorTextures) {
        if (tex !== placeholderColor) tex.dispose();
      }
      for (const tex of depthTextures) {
        if (tex !== fallbackDepth) tex.dispose();
      }
      renderer.dispose();
    },
  };
}
