import * as THREE from "three";
import { evaluateIntroTimeline, lerp } from "./Travel3DController";

export interface Travel3DSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
}

export interface Travel3DSceneInstance {
  setProgress(progress: number): void;
  setPointer(nx: number, ny: number): void;
  resize(width: number, height: number): void;
  setActive(active: boolean): void;
  dispose(): void;
}

// ---------- Deterministic 2D FBM + Ridged Noise (for natural karst terrain) ----------
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm(x: number, y: number, octaves = 5): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum;
}

function ridgedKarstHeight(wx: number, wz: number): number {
  // Carve a graceful winding Vietnamese river/bay channel down the center
  const riverCenter = Math.sin(wz * 0.042) * 9.5 + Math.cos(wz * 0.019) * 4.5;
  const distFromRiver = Math.abs(wx - riverCenter);
  const channelWidth = 10.5 + Math.sin(wz * 0.03) * 2.5;
  const bankMask = Math.max(0, Math.min(1, (distFromRiver - channelWidth * 0.55) / 14.0));
  const smoothBank = bankMask * bankMask * (3 - 2 * bankMask);

  // Ridged multifractal for organic limestone cliffs (Hạ Long / Tràng An / Ninh Bình)
  const n1 = 1.0 - Math.abs(valueNoise(wx * 0.036 + 3.1, wz * 0.036 - 1.7) * 2 - 1);
  const n2 = 1.0 - Math.abs(valueNoise(wx * 0.075 - 5.4, wz * 0.075 + 2.3) * 2 - 1);
  const detail = fbm(wx * 0.14 + 1.2, wz * 0.14 + 4.8, 4);
  const ridge = Math.pow(n1, 1.8) * 16.5 + Math.pow(n2, 2.2) * 8.5 + detail * 4.2;

  // Dramatic distant mountain range rising behind the bay
  const farRange = Math.max(0, (-wz - 28) / 70);
  const backPeaks = farRange * farRange * (18 + Math.pow(n1, 1.5) * 22);

  // Subtle limestone islets rising naturally from the bay
  const isletNoise = fbm(wx * 0.06 + 8.3, wz * 0.06 - 4.1, 3);
  const islet = isletNoise > 0.66 && distFromRiver > 5.0 ? Math.pow((isletNoise - 0.66) / 0.34, 1.4) * 14.5 : 0;

  return smoothBank * ridge + backPeaks + islet - 1.4;
}

// ---------- Atmospheric Rayleigh/Mie Sunset Sky + Drifting Volumetric Clouds ----------
const SKY_VERTEX = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT = `
  uniform float uTime;
  uniform float uProgress;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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
  float fbmCloud(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, 0.0, 1.0);

    vec3 zenith = mix(vec3(0.05, 0.13, 0.24), vec3(0.08, 0.22, 0.36), uProgress);
    vec3 mid = mix(vec3(0.18, 0.34, 0.46), vec3(0.28, 0.46, 0.56), uProgress);
    vec3 horizon = mix(vec3(0.95, 0.62, 0.38), vec3(0.98, 0.78, 0.52), uProgress);

    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, elev));
    col = mix(col, zenith, smoothstep(0.22, 0.78, elev));

    // Warm golden sun + Mie atmospheric glow
    vec3 sunDir = normalize(vec3(0.18, 0.13 + uProgress * 0.05, -1.0));
    float sunDot = max(dot(dir, sunDir), 0.0);
    col += vec3(1.0, 0.72, 0.42) * pow(sunDot, 10.0) * 0.42;
    col += vec3(1.0, 0.90, 0.72) * pow(sunDot, 120.0) * 0.95;

    // Soft layered clouds drifting above the mountains
    if (dir.y > 0.03) {
      vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.012, -uTime * 0.008);
      float c = fbmCloud(cloudUv);
      float cloudMask = smoothstep(0.48, 0.80, c) * smoothstep(0.03, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
      vec3 cloudLight = mix(vec3(0.88, 0.68, 0.55), vec3(1.0, 0.86, 0.66), pow(sunDot, 3.0));
      col = mix(col, cloudLight, cloudMask * 0.62);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ---------- Photorealistic Vietnamese Karst Terrain Shader (Limestone + Jungle + Aerial Fog) ----------
const TERRAIN_VERTEX = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const TERRAIN_FRAGMENT = `
  uniform vec3 uCamPos;
  uniform float uProgress;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(vec3(0.28, 0.34, -0.90));
    vec3 V = normalize(uCamPos - vWorldPos);

    // Fine micro-texture variation across rock & forest canopy
    float micro = noise(vWorldPos.xz * 0.45) * 0.5 + noise(vWorldPos.xz * 1.35) * 0.5;
    float slope = clamp(N.y, 0.0, 1.0);

    vec3 limestone = mix(vec3(0.18, 0.21, 0.23), vec3(0.30, 0.32, 0.31), micro);
    vec3 jungle = mix(vec3(0.07, 0.21, 0.14), vec3(0.15, 0.33, 0.20), micro);
    vec3 shoreline = vec3(0.24, 0.23, 0.19);

    // Natural biome blending: lush jungle on gentle slopes, weathered limestone on steep cliffs
    vec3 albedo = mix(limestone, jungle, smoothstep(0.48, 0.78, slope) * smoothstep(0.3, 2.2, vWorldPos.y));
    albedo = mix(shoreline, albedo, smoothstep(-0.2, 1.3, vWorldPos.y));

    float diff = max(dot(N, L), 0.0);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * smoothstep(0.0, 14.0, vWorldPos.y);
    float ao = smoothstep(-1.0, 9.0, vWorldPos.y) * 0.45 + 0.55;

    vec3 sunColor = vec3(1.0, 0.74, 0.48);
    vec3 skyAmb = vec3(0.22, 0.36, 0.46);
    vec3 col = albedo * (skyAmb * ao + sunColor * diff * 1.35) + vec3(0.95, 0.64, 0.38) * rim * 0.32;

    // Exponential atmospheric aerial perspective + valley mist
    float dist = length(vWorldPos - uCamPos);
    float distFog = 1.0 - exp(-dist * 0.0155);
    float valleyMist = exp(-max(vWorldPos.y, 0.0) * 0.16) * smoothstep(14.0, 75.0, dist);
    vec3 fogColor = mix(vec3(0.36, 0.44, 0.50), vec3(0.76, 0.58, 0.46), clamp(dot(-V, L) * 0.5 + 0.5, 0.0, 1.0));
    col = mix(col, fogColor, clamp(distFog * 0.85 + valleyMist * 0.45, 0.0, 0.94));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ---------- Photorealistic Bay & River Water Shader ----------
const WATER_VERTEX = `
  uniform float uTime;
  varying vec3 vWorldPos;
  void main() {
    vec3 pos = position;
    pos.z += sin(pos.x * 0.16 + uTime * 0.9) * 0.08 + cos(pos.y * 0.19 - uTime * 0.7) * 0.07;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uCamPos;
  varying vec3 vWorldPos;

  float wave(vec2 p, float t) {
    return sin(p.x * 0.42 + t * 1.2) * 0.35
         + cos(p.y * 0.38 - t * 0.95) * 0.30
         + sin((p.x + p.y) * 0.72 + t * 1.55) * 0.18
         + cos((p.x - p.y) * 1.15 - t * 1.8) * 0.10;
  }

  void main() {
    vec2 uv = vWorldPos.xz;
    float e = 0.25;
    float h0 = wave(uv, uTime);
    float hx = wave(uv + vec2(e, 0.0), uTime);
    float hz = wave(uv + vec2(0.0, e), uTime);
    vec3 N = normalize(vec3((h0 - hx) * 0.38, 1.0, (h0 - hz) * 0.38));

    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(vec3(0.18, 0.18, -1.0));
    float fresnel = pow(1.0 - max(dot(V, N), 0.0), 4.0);

    vec3 deepEmerald = vec3(0.02, 0.14, 0.19);
    vec3 jadeShallow = vec3(0.05, 0.28, 0.31);
    vec3 skyMirror = vec3(0.76, 0.56, 0.44);

    vec3 col = mix(deepEmerald, jadeShallow, clamp(h0 * 0.4 + 0.45, 0.0, 1.0));
    col = mix(col, skyMirror, clamp(fresnel * 0.78, 0.0, 0.85));

    // Crisp sun shimmer glints across ripples
    vec3 H = normalize(L + V);
    float specBroad = pow(max(dot(N, H), 0.0), 36.0) * 0.45;
    float specCrisp = pow(max(dot(N, H), 0.0), 220.0) * 1.45;
    col += vec3(1.0, 0.82, 0.54) * (specBroad + specCrisp);

    float dist = length(vWorldPos - uCamPos);
    float fog = 1.0 - exp(-dist * 0.0145);
    vec3 fogColor = vec3(0.46, 0.48, 0.50);
    col = mix(col, fogColor, clamp(fog * 0.85, 0.0, 0.92));

    gl_FragColor = vec4(col, 0.96);
  }
`;

// ---------- Soft Circular Bokeh Glow Shader for Floating Lanterns (NO square pixels) ----------
const LANTERN_VERTEX = `
  attribute float aScale;
  varying float vAlpha;
  uniform float uPixelRatio;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aScale * uPixelRatio * (190.0 / max(1.0, -mvPos.z)), 4.0, 34.0);
    vAlpha = smoothstep(95.0, 12.0, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LANTERN_FRAGMENT = `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = smoothstep(0.24, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.2);
    vec3 col = mix(vec3(1.0, 0.56, 0.20), vec3(1.0, 0.94, 0.76), core);
    gl_FragColor = vec4(col, (halo * 0.65 + core * 0.55) * vAlpha);
  }
`;

// ---------- Soft Volumetric Mist Ribbon Shader ----------
const MIST_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MIST_FRAGMENT = `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    vec2 p = vec2(vUv.x * 3.8 + uTime * 0.035 + uSeed, vUv.y * 2.2);
    float n = noise(p) * 0.65 + noise(p * 2.2 - vec2(uTime * 0.02, 0.0)) * 0.35;
    float edgeFade = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x)
                   * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float alpha = smoothstep(0.32, 0.78, n) * edgeFade * 0.26;
    gl_FragColor = vec4(vec3(0.86, 0.80, 0.74), alpha);
  }
`;

export function createTravel3DScene(options: Travel3DSceneOptions): Travel3DSceneInstance {
  const { canvas, reducedMotion } = options;
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: false,
    powerPreference: isMobile ? "low-power" : "high-performance",
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.4, 280);

  // 1. Atmospheric Sky + Volumetric Clouds
  const skyUniforms = { uTime: { value: 0 }, uProgress: { value: 0 } };
  const skyGeo = new THREE.SphereGeometry(190, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Sculpted Multi-Octave FBM Karst Mountain Terrain (smooth, natural cliffs & valleys)
  const segs = isMobile ? 96 : 150;
  const terrainGeo = new THREE.PlaneGeometry(240, 220, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i);
    const wz = posAttr.getZ(i) - 34;
    posAttr.setZ(i, wz);
    posAttr.setY(i, ridgedKarstHeight(wx, wz));
  }
  terrainGeo.computeVertexNormals();

  const terrainUniforms = {
    uCamPos: { value: new THREE.Vector3(0, 8.5, 34) },
    uProgress: { value: 0 },
  };
  const terrainMat = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VERTEX,
    fragmentShader: TERRAIN_FRAGMENT,
    uniforms: terrainUniforms,
  });
  scene.add(new THREE.Mesh(terrainGeo, terrainMat));

  // 3. Photorealistic Bay & River Water
  const waterUniforms = {
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3(0, 8.5, 34) },
  };
  const waterGeo = new THREE.PlaneGeometry(240, 240, isMobile ? 48 : 80, isMobile ? 48 : 80);
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    uniforms: waterUniforms,
    transparent: true,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0, -24);
  scene.add(water);

  // 4. Layered Drifting Volumetric Mist Ribbons between mountain ridges
  const mistGeo = new THREE.PlaneGeometry(78, 16);
  const mistMaterials: THREE.ShaderMaterial[] = [];
  const mistCoords: [number, number, number][] = [
    [-8, 3.6, -6],
    [10, 4.8, -22],
    [-4, 6.2, -40],
  ];
  mistCoords.forEach(([mx, my, mz], idx) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: MIST_VERTEX,
      fragmentShader: MIST_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uSeed: { value: idx * 3.7 } },
      transparent: true,
      depthWrite: false,
    });
    mistMaterials.push(mat);
    const ribbon = new THREE.Mesh(mistGeo, mat);
    ribbon.position.set(mx, my, mz);
    scene.add(ribbon);
  });

  // 5. Soft Circular Bokeh Floating Lanterns (warm organic glow, zero square pixels)
  const lanternCount = isMobile ? 75 : 140;
  const lanternGeo = new THREE.BufferGeometry();
  const lanternPos = new Float32Array(lanternCount * 3);
  const lanternScales = new Float32Array(lanternCount);
  const lanternSpeeds = new Float32Array(lanternCount);
  for (let i = 0; i < lanternCount; i++) {
    lanternPos[i * 3] = (Math.random() - 0.5) * 42;
    lanternPos[i * 3 + 1] = 0.8 + Math.random() * 14;
    lanternPos[i * 3 + 2] = 22 - Math.random() * 76;
    lanternScales[i] = 0.7 + Math.random() * 1.5;
    lanternSpeeds[i] = 0.22 + Math.random() * 0.42;
  }
  lanternGeo.setAttribute("position", new THREE.BufferAttribute(lanternPos, 3));
  lanternGeo.setAttribute("aScale", new THREE.BufferAttribute(lanternScales, 1));

  const lanternMat = new THREE.ShaderMaterial({
    vertexShader: LANTERN_VERTEX,
    fragmentShader: LANTERN_FRAGMENT,
    uniforms: { uPixelRatio: { value: pixelRatio } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(lanternGeo, lanternMat));

  // Runtime state decoupled from React renders
  let targetProgress = 0;
  let currentProgress = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let currentPtrX = 0;
  let currentPtrY = 0;
  let active = true;
  let disposed = false;
  let rafId = 0;
  let aspect = 16 / 9;
  const timer = new THREE.Timer();
  const lookTarget = new THREE.Vector3();

  const renderFrame = (ts?: number) => {
    if (disposed) return;
    if (active) {
      timer.update(ts);
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();

      currentProgress = lerp(currentProgress, targetProgress, reducedMotion ? 1 : 0.075);
      currentPtrX = lerp(currentPtrX, targetPtrX, 0.06);
      currentPtrY = lerp(currentPtrY, targetPtrY, 0.06);

      const state = evaluateIntroTimeline(currentProgress, currentPtrX, currentPtrY, reducedMotion);

      // Smooth autonomous camera breathing so scene is immediately cinematic
      const idleX = reducedMotion ? 0 : Math.sin(elapsed * 0.32) * 0.65;
      const idleY = reducedMotion ? 0 : Math.cos(elapsed * 0.45) * 0.24;

      camera.position.set(
        state.position[0] + idleX,
        state.position[1] + idleY,
        state.position[2],
      );
      lookTarget.set(state.lookAt[0], state.lookAt[1], state.lookAt[2]);
      camera.lookAt(lookTarget);

      // Widen FOV slightly on narrow portrait phones so mountain peaks stay framed
      const responsiveFov = aspect < 0.85 ? state.fov + 10 : state.fov;
      if (Math.abs(camera.fov - responsiveFov) > 0.05) {
        camera.fov = responsiveFov;
        camera.updateProjectionMatrix();
      }

      skyUniforms.uTime.value = reducedMotion ? 0 : elapsed;
      skyUniforms.uProgress.value = currentProgress;
      terrainUniforms.uCamPos.value.copy(camera.position);
      terrainUniforms.uProgress.value = currentProgress;
      waterUniforms.uTime.value = reducedMotion ? 0 : elapsed;
      waterUniforms.uCamPos.value.copy(camera.position);

      for (const m of mistMaterials) {
        m.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      }

      if (!reducedMotion) {
        const attr = lanternGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < lanternCount; i++) {
          let y = attr.getY(i) + lanternSpeeds[i] * dt * 1.1;
          const x = attr.getX(i) + Math.sin(elapsed * 0.6 + i) * dt * 0.14;
          if (y > 16.5) y = 0.8;
          attr.setXY(i, x, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    }
    rafId = window.requestAnimationFrame(renderFrame);
  };

  rafId = window.requestAnimationFrame(renderFrame);

  return {
    setProgress(progress: number) {
      targetProgress = Math.max(0, Math.min(1, progress));
    },
    setPointer(nx: number, ny: number) {
      targetPtrX = Math.max(-1, Math.min(1, nx));
      targetPtrY = Math.max(-1, Math.min(1, ny));
    },
    resize(width: number, height: number) {
      if (width <= 0 || height <= 0 || disposed) return;
      aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    setActive(isActive: boolean) {
      active = isActive;
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      timer.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      mistGeo.dispose();
      mistMaterials.forEach((m) => m.dispose());
      lanternGeo.dispose();
      lanternMat.dispose();
      renderer.dispose();
    },
  };
}
