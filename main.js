if (typeof AudioParam !== "undefined" && AudioParam.prototype.setTargetAtTime) {
  const origSetTargetAtTime = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (target, startTime, timeConstant) {
    const safeTarget = Number.isFinite(target) ? target : 0;
    const safeStart = Number.isFinite(startTime) && startTime >= 0 ? startTime : 0;
    const safeTc = Number.isFinite(timeConstant) && timeConstant > 0 ? timeConstant : 0.01;
    return origSetTargetAtTime.call(this, safeTarget, safeStart, safeTc);
  };
}

window.addEventListener("error", (e) => showErr("خطأ: " + e.message));
window.addEventListener("unhandledrejection", (e) => showErr("وعد: " + e.reason));
function showErr(msg) {
  let b = document.getElementById("dbg");
  if (!b) {
    b = document.createElement("pre");
    b.id = "dbg";
    b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;max-width:92vw;max-height:35vh;overflow:auto;background:#000;color:#ff6b6b;font-size:11px;padding:8px;border-radius:6px;pointer-events:none;";
    document.body.appendChild(b);
  }
  b.textContent += msg + "\n";
}
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Detect mobile GPU/viewport to auto-tune draw budgets for smooth Android APK FPS
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 960;

// =========================================================================
// SECTION 1: SCENE, RENDERER, CAMERA & LIGHTING
// =========================================================================
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8ba8c, 0.0040);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.15, 520);
camera.position.set(7.5, 4.4, 34);

const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 3.6;
controls.maxDistance = 52;
controls.target.set(0, 1.8, 24);

const hemiLight = new THREE.HemisphereLight(0xffe6bd, 0x7c5834, 0.88);
scene.add(hemiLight);

const sunDirBase = new THREE.Vector3(45, 52, 28).normalize();
const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.7);
sunLight.position.copy(sunDirBase).multiplyScalar(65);
sunLight.castShadow = true;
const shadowRes = isMobile ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 160;
const sd = 40;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

const lightningLight = new THREE.PointLight(0xd9eeff, 0, 190, 1.15);
lightningLight.position.set(20, 24, -18);
scene.add(lightningLight);

// =========================================================================
// SECTION 2: PROCEDURAL CANVAS PBR TEXTURES & BUMP MAPS
// =========================================================================
function makeCanvasTex(size, drawFn, rx = 1, ry = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  drawFn(c.getContext('2d'), size, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const sandMap = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#cfa366';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = Math.sin(y * 0.25) > 0 ? 'rgba(255,232,188,0.18)' : 'rgba(130,88,42,0.18)';
    ctx.fillRect(0, y, w, 2);
  }
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,245,220,0.16)' : 'rgba(95,62,28,0.16)';
    ctx.fillRect((i * 89) % w, (i * 151) % h, 2, 2);
  }
}, 24, 24);

const rockMap = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#8b6a4e';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 12) {
    ctx.fillStyle = (y % 24 === 0) ? '#73533a' : '#9c7858';
    ctx.fillRect(0, y, w, 10);
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,235,210,0.1)' : 'rgba(40,25,15,0.14)';
    ctx.fillRect((i * 53) % w, (i * 97) % h, 4, 3);
  }
}, 3, 3);

const woodMap = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#6f4e32';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 18) {
    ctx.fillStyle = y % 36 === 0 ? '#5c3f27' : '#7b583a';
    ctx.fillRect(0, y, w, 16);
    ctx.fillStyle = '#332012';
    ctx.fillRect(0, y + 16, w, 2);
  }
}, 2, 2);

const tireMap = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#181a1d';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2f343a';
  for (let y = 0; y < h; y += 22) {
    ctx.fillRect(8, y + 2, 102, 13);
    ctx.fillRect(146, y + 9, 102, 13);
  }
}, 1, 5);

const grilleMap = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#16181b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#383e45';
  ctx.lineWidth = 4;
  for (let y = 20; y < h - 18; y += 20) {
    ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(w - 14, y); ctx.stroke();
  }
  ctx.fillStyle = '#edf2f7';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOYOTA', w * 0.5, h * 0.52);
}, 1, 1);

const bodyPaintTex = makeCanvasTex(256, (ctx, w, h) => {
  ctx.fillStyle = '#d7c196';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e08a2a'; ctx.fillRect(0, 140, w, 11);
  ctx.fillStyle = '#c43a2b'; ctx.fillRect(0, 151, w, 11);
  ctx.fillStyle = '#7e2217'; ctx.fillRect(0, 162, w, 10);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = 'rgba(135,98,55,0.08)';
    ctx.fillRect((i * 71) % w, 174 + ((i * 37) % 82), 5, 3);
  }
}, 1, 1);

const dustSpriteTex = makeCanvasTex(128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.45, 'rgba(240, 235, 225, 0.48)');
  g.addColorStop(1.0, 'rgba(220, 210, 195, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}, 1, 1, true);

const trackCanvas = document.createElement('canvas');
trackCanvas.width = 512; trackCanvas.height = 512;
const trackCtx = trackCanvas.getContext('2d');
trackCtx.fillStyle = '#000000';
trackCtx.fillRect(0, 0, 512, 512);
const trackTex = new THREE.CanvasTexture(trackCanvas);

const truckBodyMat = new THREE.MeshStandardMaterial({ map: bodyPaintTex, bumpMap: bodyPaintTex, bumpScale: 0.02, roughness: 0.40, metalness: 0.22 });
const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x202429, roughness: 0.52, metalness: 0.72 });
const steelMat = new THREE.MeshStandardMaterial({ color: 0x7a838e, roughness: 0.35, metalness: 0.82 });
const woodMat = new THREE.MeshStandardMaterial({ map: woodMap, bumpMap: woodMap, bumpScale: 0.16, roughness: 0.78 });
const rockMat = new THREE.MeshStandardMaterial({ map: rockMap, bumpMap: rockMap, bumpScale: 0.28, roughness: 0.85 });
const tireMat = new THREE.MeshStandardMaterial({ map: tireMap, bumpMap: tireMap, bumpScale: 0.22, roughness: 0.86 });

// =========================================================================
// SECTION 3: SHARED DESERT TERRAIN + ROCK ARTICULATION TRACK (JS + GLSL)
// =========================================================================
const DUNE_WAVES = [
  { dx: 0.88, dz: 0.47, amp: 2.35, len: 68.0, speed: 0.00 },
  { dx: -0.62, dz: 0.78, amp: 1.55, len: 42.0, speed: 0.00 },
  { dx: 0.34, dz: -0.94, amp: 0.92, len: 25.0, speed: 0.00 },
  { dx: -0.91, dz: -0.41, amp: 0.44, len: 14.5, speed: 0.00 },
  { dx: 0.52, dz: 0.85, amp: 0.22, len: 7.4,  speed: 0.00 },
  { dx: -0.22, dz: 0.97, amp: 0.11, len: 4.1,  speed: 0.00 },
  { dx: 0.96, dz: -0.28, amp: 0.055, len: 2.8, speed: 0.55 }
];

function smoothstepJS(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

const OASIS_CENTER = new THREE.Vector2(-21, -18);
const OASIS_WATER_Y = -0.55;

function sampleTerrain(x, z, time = 0, storm = 0) {
  const twoPi = Math.PI * 2;
  let h = 0, crest = 0;
  for (let i = 0; i < DUNE_WAVES.length; i++) {
    const w = DUNE_WAVES[i];
    const k = twoPi / w.len;
    const a = w.amp * (i === 6 ? (1.0 + storm * 1.6) : 1.0);
    const s = Math.sin(k * (w.dx * x + w.dz * z) + w.speed * time);
    h += a * s;
    crest += Math.abs(k * a * s);
  }

  const roadCenter = Math.sin(z * 0.055) * 4.2;
  const roadMask = 1.0 - smoothstepJS(2.4, 7.5, Math.abs(x - roadCenter));
  const inTestZone = (1.0 - smoothstepJS(22.0, 32.0, z)) * smoothstepJS(-54.0, -42.0, z);
  const moguls = (
    Math.sin(z * 0.72 + (x - roadCenter) * 0.85) * 0.42 +
    Math.sin(z * 1.65) * 0.14
  ) * roadMask * inTestZone;
  h = h * (1.0 - roadMask * 0.68) + moguls;

  const artX = 1.0 - smoothstepJS(2.8, 6.2, Math.abs(x - 11.5));
  const artZ = (1.0 - smoothstepJS(14.0, 20.0, z)) * smoothstepJS(-38.0, -32.0, z);
  const artMask = artX * artZ;
  if (artMask > 0.0001) {
    const lx = x - 11.5;
    const prog = 0.55 + 0.55 * smoothstepJS(-32.0, 14.0, -z);
    const crossAxle = Math.sin(z * 0.92) * Math.sin(lx * 1.28) * 0.78 * prog;
    const rockSteps = Math.cos(z * 1.75 - lx * 0.65) * 0.18 * prog;
    h = h * (1.0 - artMask) + (0.55 + crossAxle + rockSteps) * artMask;
  }

  const artStartMask = 1.0 - smoothstepJS(3.2, 6.8, Math.hypot(x - 11.5, z - 21.5));
  h = h * (1.0 - artStartMask) + 0.55 * artStartMask;

  const padMask = 1.0 - smoothstepJS(9.5, 19.0, Math.hypot(x, z + 62));
  h = h * (1.0 - padMask) + 0.65 * padMask;

  const distOasis = Math.hypot(x - OASIS_CENTER.x, z - OASIS_CENTER.y);
  const oasisDip = (1.0 - smoothstepJS(4.0, 16.5, distOasis)) * 3.4;
  h -= oasisDip;

  const softness = THREE.MathUtils.clamp(1.0 - roadMask * 0.45 - artMask * 0.95 - padMask * 0.95, 0.05, 1.0);
  const waterDepth = distOasis < 15.5 ? Math.max(0, OASIS_WATER_Y - h) : 0;

  return { y: h, crest, artMask, softness, waterDepth };
}

// =========================================================================
// SECTION 4: DESERT MESH & BEER-LAMBERT OASIS
// =========================================================================
const WORLD_SIZE = 240;
const terrainUniforms = {
  uTime: { value: 0 },
  uStorm: { value: 0 },
  uLightning: { value: 0 },
  uTrackTex: { value: trackTex }
};

const tSegs = isMobile ? 160 : 240;
const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, tSegs, tSegs);
terrainGeo.rotateX(-Math.PI / 2);

const terrainMat = new THREE.MeshStandardMaterial({
  map: sandMap, bumpMap: sandMap, bumpScale: 0.18, roughness: 0.90, metalness: 0.02
});

terrainMat.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, terrainUniforms);
  shader.vertexShader = shader.vertexShader.replace(
    '#include <common>',
    `#include <common>
    uniform float uTime;
    uniform float uStorm;
    varying float vCrest;
    varying float vArtMask;
    varying vec3 vWorldPos;

    float evalTerrain(vec2 p, out float crestOut, out float artOut) {
      vec2 dirs[7];
      dirs[0] = vec2(0.88, 0.47); dirs[1] = vec2(-0.62, 0.78);
      dirs[2] = vec2(0.34, -0.94); dirs[3] = vec2(-0.91, -0.41);
      dirs[4] = vec2(0.52, 0.85); dirs[5] = vec2(-0.22, 0.97);
      dirs[6] = vec2(0.96, -0.28);
      float amps[7];
      amps[0] = 2.35; amps[1] = 1.55; amps[2] = 0.92; amps[3] = 0.44;
      amps[4] = 0.22; amps[5] = 0.11; amps[6] = 0.055;
      float lens[7];
      lens[0] = 68.0; lens[1] = 42.0; lens[2] = 25.0; lens[3] = 14.5;
      lens[4] = 7.4;  lens[5] = 4.1;  lens[6] = 2.8;
      float speeds[7];
      speeds[0] = 0.0; speeds[1] = 0.0; speeds[2] = 0.0; speeds[3] = 0.0;
      speeds[4] = 0.0; speeds[5] = 0.0; speeds[6] = 0.55;

      float h = 0.0, cr = 0.0;
      for (int i = 0; i < 7; i++) {
        float k = 6.2831853 / lens[i];
        float a = amps[i] * (i == 6 ? (1.0 + uStorm * 1.6) : 1.0);
        float s = sin(k * dot(dirs[i], p) + speeds[i] * uTime);
        h += a * s;
        cr += abs(k * a * s);
      }

      float roadCenter = sin(p.y * 0.055) * 4.2;
      float roadMask = 1.0 - smoothstep(2.4, 7.5, abs(p.x - roadCenter));
      float inTestZone = (1.0 - smoothstep(22.0, 32.0, p.y)) * smoothstep(-54.0, -42.0, p.y);
      float moguls = (sin(p.y * 0.72 + (p.x - roadCenter) * 0.85) * 0.42 + sin(p.y * 1.65) * 0.14) * roadMask * inTestZone;
      h = h * (1.0 - roadMask * 0.68) + moguls;

      float artX = 1.0 - smoothstep(2.8, 6.2, abs(p.x - 11.5));
      float artZ = (1.0 - smoothstep(14.0, 20.0, p.y)) * smoothstep(-38.0, -32.0, p.y);
      float artMask = artX * artZ;
      if (artMask > 0.0001) {
        float lx = p.x - 11.5;
        float prog = 0.55 + 0.55 * smoothstep(-32.0, 14.0, -p.y);
        float crossAxle = sin(p.y * 0.92) * sin(lx * 1.28) * 0.78 * prog;
        float rockSteps = cos(p.y * 1.75 - lx * 0.65) * 0.18 * prog;
        h = mix(h, 0.55 + crossAxle + rockSteps, artMask);
      }

      float artStartMask = 1.0 - smoothstep(3.2, 6.8, length(p - vec2(11.5, 21.5)));
      h = mix(h, 0.55, artStartMask);

      float padMask = 1.0 - smoothstep(9.5, 19.0, length(p - vec2(0.0, -62.0)));
      h = mix(h, 0.65, padMask);

      float oasisDip = (1.0 - smoothstep(4.0, 16.5, length(p - vec2(-21.0, -18.0)))) * 3.4;
      h -= oasisDip;

      crestOut = cr;
      artOut = artMask;
      return h;
    }`
  );

  shader.vertexShader = shader.vertexShader.replace(
    '#include <beginnormal_vertex>',
    `float c0, a0;
    float eps = 0.30;
    float hL = evalTerrain(position.xz + vec2(-eps, 0.0), c0, a0);
    float hR = evalTerrain(position.xz + vec2(eps, 0.0), c0, a0);
    float hD = evalTerrain(position.xz + vec2(0.0, -eps), c0, a0);
    float hU = evalTerrain(position.xz + vec2(0.0, eps), c0, a0);
    vec3 objectNormal = normalize(vec3(hL - hR, 2.0 * eps, hD - hU));`
  );

  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `vec3 transformed = vec3(position);
    float crestVal, artVal;
    transformed.y += evalTerrain(position.xz, crestVal, artVal);
    vCrest = crestVal;
    vArtMask = artVal;
    vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
  );

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>',
    `#include <common>
    uniform float uStorm;
    uniform float uLightning;
    uniform sampler2D uTrackTex;
    varying float vCrest;
    varying float vArtMask;
    varying vec3 vWorldPos;`
  );

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `#include <color_fragment>
    float roadCenterF = sin(vWorldPos.z * 0.055) * 4.2;
    float onRoad = 1.0 - smoothstep(1.8, 5.2, abs(vWorldPos.x - roadCenterF));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.40, 0.25), onRoad * 0.42);

    float rockBands = 0.5 + 0.5 * sin(vWorldPos.y * 6.5 + vWorldPos.z * 0.9);
    vec3 rockCol = mix(vec3(0.35, 0.30, 0.26), vec3(0.57, 0.46, 0.36), rockBands);
    diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, clamp(vArtMask * 0.85, 0.0, 0.85));

    float crestMask = smoothstep(0.65, 1.45, vCrest);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.85, 0.66), crestMask * 0.30 * (1.0 - vArtMask));

    float oasisShore = 1.0 - smoothstep(11.0, 17.0, length(vWorldPos.xz - vec2(-21.0, -18.0)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.24, 0.16), oasisShore * 0.55);

    vec2 tUv = (vWorldPos.xz / 240.0) + 0.5;
    float rut = texture2D(uTrackTex, tUv).r;
    diffuseColor.rgb *= (1.0 - rut * 0.45);

    diffuseColor.rgb *= mix(1.0, 0.64, uStorm * 0.8);
    diffuseColor.rgb += vec3(0.32, 0.38, 0.46) * uLightning * 0.35;`
  );
};

const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

const winchAnchors = [];
const poleMatY = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.4 });
const poleMatB = new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.5 });

for (let z = 16; z >= -34; z -= 6.25) {
  for (const side of [-1, 1]) {
    const px = 11.5 + side * 4.4;
    const py = sampleTerrain(px, z, 0, 0).y;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 1.4, 8), poleMatB);
    post.position.set(px, py + 0.65, z);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.32, 8), poleMatY);
    cap.position.set(px, py + 1.18, z);
    scene.add(post, cap);
    winchAnchors.push(new THREE.Vector3(px, py + 0.85, z));
  }
}

[[-6, 12], [6, -2], [-7, -20], [5, -36], [-12, -16], [-29, -18], [-21, -5], [-21, -31]].forEach(([px, pz]) => {
  const py = sampleTerrain(px, pz, 0, 0).y;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8), woodMat);
  post.position.set(px, py + 0.7, pz);
  post.castShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), poleMatY);
  ring.position.set(px, py + 1.25, pz);
  scene.add(post, ring);
  winchAnchors.push(new THREE.Vector3(px, py + 1.25, pz));
});

const oasisUniforms = {
  uTime: { value: 0 },
  uStorm: { value: 0 },
  uLightning: { value: 0 },
  uTruckPos: { value: new THREE.Vector3(0, 0, 24) }
};
const oasisGeo = new THREE.CircleGeometry(15.5, 42);
oasisGeo.rotateX(-Math.PI / 2);
const oasisMat = new THREE.ShaderMaterial({
  uniforms: oasisUniforms,
  transparent: true,
  vertexShader: `
    uniform float uTime;
    uniform float uStorm;
    varying vec3 vWorld;
    void main() {
      vec3 p = position;
      p.y += sin(p.x * 1.4 + uTime * 2.2) * cos(p.z * 1.3 - uTime * 1.8) * (0.03 + uStorm * 0.06);
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uStorm;
    uniform float uLightning;
    uniform vec3 uTruckPos;
    varying vec3 vWorld;
    void main() {
      float dist = length(vWorld.xz - vec2(-21.0, -18.0));
      float approxFloorY = -0.25 - (1.0 - smoothstep(4.0, 16.5, dist)) * 3.4;
      float depth = max(0.05, -0.55 - approxFloorY);
      vec3 sigma = vec3(0.75, 0.28, 0.14);
      vec3 trans = exp(-sigma * depth);
      vec3 shallowCol = vec3(0.24, 0.62, 0.56);
      vec3 deepCol = mix(vec3(0.03, 0.14, 0.24), vec3(0.02, 0.05, 0.09), uStorm);
      vec3 col = mix(deepCol, shallowCol, clamp(trans.g, 0.0, 1.0));

      float truckDist = length(vWorld.xz - uTruckPos.xz);
      float wakeRing = smoothstep(3.8, 1.2, truckDist) * (0.5 + 0.5 * sin(truckDist * 5.0 - uTime * 9.0));
      col = mix(col, vec3(0.88, 0.95, 1.0), wakeRing * 0.45);
      col += vec3(0.35, 0.45, 0.55) * uLightning * 0.45;
      float alpha = smoothstep(0.04, 0.62, depth) * mix(0.60, 0.93, clamp(depth / 2.6, 0.0, 1.0));
      gl_FragColor = vec4(col, alpha);
    }
  `
});
const oasisMesh = new THREE.Mesh(oasisGeo, oasisMat);
oasisMesh.position.set(OASIS_CENTER.x, OASIS_WATER_Y, OASIS_CENTER.y);
scene.add(oasisMesh);

for (let i = 0; i < 14; i++) {
  const ang = (i / 14) * Math.PI * 2;
  const rad = 4.5 + (i % 4) * 2.4;
  const rx = OASIS_CENTER.x + Math.cos(ang) * rad;
  const rz = OASIS_CENTER.y + Math.sin(ang) * rad;
  const ry = sampleTerrain(rx, rz, 0, 0).y;
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.22, 0), rockMat);
  stone.position.set(rx, ry + 0.1, rz);
  stone.scale.set(1.2, 0.55, 1.0);
  scene.add(stone);
}

// =========================================================================
// SECTION 5: TOYOTA LAND CRUISER 70 (الشاص), MECHANICALS, CARGO & LIGHTS
// =========================================================================
const truckRoot = new THREE.Group();
scene.add(truckRoot);
const chassisGroup = new THREE.Group();
truckRoot.add(chassisGroup);

const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 4.7), darkMetalMat);
frameMesh.position.set(0, 0.04, 0.05);
frameMesh.castShadow = true;
chassisGroup.add(frameMesh);

const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.9), steelMat);
skidPlate.position.set(0, -0.05, -1.95);
skidPlate.rotation.x = 0.35;
chassisGroup.add(skidPlate);

const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 1.62), truckBodyMat);
hood.position.set(0, 0.46, -1.52);
hood.castShadow = true; hood.receiveShadow = true;
chassisGroup.add(hood);

const grille = new THREE.Mesh(
  new THREE.PlaneGeometry(1.38, 0.42),
  new THREE.MeshStandardMaterial({ map: grilleMap, roughness: 0.4, metalness: 0.3 })
);
grille.position.set(0, 0.49, -2.34);
grille.rotation.y = Math.PI;
chassisGroup.add(grille);

const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 0.30), darkMetalMat);
bullbar.position.set(0, 0.26, -2.44);
bullbar.castShadow = true;
chassisGroup.add(bullbar);

const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 10), steelMat);
winchDrum.rotation.z = Math.PI / 2;
winchDrum.position.set(0, 0.34, -2.48);
chassisGroup.add(winchDrum);

const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8de, emissive: 0xffe6a3, emissiveIntensity: 1.3 });
const ledBarMat = new THREE.MeshStandardMaterial({ color: 0xe6f7ff, emissive: 0xbde8ff, emissiveIntensity: 0.2 });

[-0.78, 0.78].forEach((x) => {
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.08), hlMat);
  hl.position.set(x, 0.50, -2.33);
  chassisGroup.add(hl);
});

const ledHousing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 0.14), darkMetalMat);
ledHousing.position.set(0, 1.70, -0.58);
const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.04), ledBarMat);
ledStrip.position.set(0, 1.70, -0.66);
chassisGroup.add(ledHousing, ledStrip);

const beamConeGeo = new THREE.ConeGeometry(2.6, 16, 14, 1, true);
beamConeGeo.translate(0, -8, 0);
beamConeGeo.rotateX(Math.PI / 2);
const beamConeMat = new THREE.MeshBasicMaterial({
  color: 0xfff3cf, transparent: true, opacity: 0.0, side: THREE.DoubleSide,
  depthWrite: false, blending: THREE.AdditiveBlending
});
const beamL = new THREE.Mesh(beamConeGeo, beamConeMat);
beamL.position.set(-0.75, 0.50, -2.38);
const beamR = beamL.clone(); beamR.position.x = 0.75;
const beamRoof = new THREE.Mesh(beamConeGeo, beamConeMat);
beamRoof.position.set(0, 1.68, -0.70);
beamRoof.scale.set(1.35, 1.0, 1.45);
chassisGroup.add(beamL, beamR, beamRoof);

const headSpot = new THREE.SpotLight(0xfff4d6, 0, 52, Math.PI / 5, 0.55, 1.3);
headSpot.position.set(0, 1.65, -0.8);
const headSpotTarget = new THREE.Object3D();
headSpotTarget.position.set(0, -0.6, -24);
chassisGroup.add(headSpot, headSpotTarget);
headSpot.target = headSpotTarget;

const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.05, 0.12), truckBodyMat);
cabBack.position.set(0, 1.12, 0.44); cabBack.castShadow = true;
const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.10, 1.24), truckBodyMat);
cabRoof.position.set(0, 1.62, -0.14); cabRoof.castShadow = true;
const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 1.24), truckBodyMat);
doorL.position.set(-0.88, 0.58, -0.14);
const doorR = doorL.clone(); doorR.position.x = 0.88;
const pillarFL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.78, 0.10), truckBodyMat);
pillarFL.position.set(-0.88, 1.24, -0.70);
const pillarFR = pillarFL.clone(); pillarFR.position.x = 0.88;
const windshield = new THREE.Mesh(
  new THREE.PlaneGeometry(1.66, 0.68),
  new THREE.MeshStandardMaterial({ color: 0x8fb8cc, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
);
windshield.position.set(0, 1.24, -0.71);
windshield.rotation.x = 0.12;
chassisGroup.add(cabBack, cabRoof, doorL, doorR, pillarFL, pillarFR, windshield);

const dash = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.30, 0.42), darkMetalMat);
dash.position.set(0, 0.78, -0.54);
chassisGroup.add(dash);

const steeringWheel = new THREE.Group();
steeringWheel.position.set(-0.42, 0.96, -0.34);
steeringWheel.rotation.x = -0.35;
const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 18), darkMetalMat);
const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.03), steelMat);
const swTopMark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0xe74c3c }));
swTopMark.position.y = 0.18;
steeringWheel.add(swRing, swSpoke, swTopMark);
chassisGroup.add(steeringWheel);

const snorkelPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.32, 8), darkMetalMat);
snorkelPipe.position.set(0.99, 1.15, -0.72);
const snorkelHead = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.24), darkMetalMat);
snorkelHead.position.set(0.99, 1.80, -0.74);
chassisGroup.add(snorkelPipe, snorkelHead);

const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 2.08), darkMetalMat);
bedFloor.position.set(0, 0.26, 1.54); bedFloor.receiveShadow = true;
const bedL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 2.08), truckBodyMat);
bedL.position.set(-0.89, 0.56, 1.54); bedL.castShadow = true;
const bedR = bedL.clone(); bedR.position.x = 0.89;
const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.12), truckBodyMat);
tailgate.position.set(0, 0.56, 2.54); tailgate.castShadow = true;
chassisGroup.add(bedFloor, bedL, bedR, tailgate);

const rbL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 8), darkMetalMat);
rbL.position.set(-0.82, 1.12, 0.62);
const rbR = rbL.clone(); rbR.position.x = 0.82;
const rbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.68, 8), darkMetalMat);
rbTop.rotation.z = Math.PI / 2; rbTop.position.set(0, 1.64, 0.62);
const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.45, 8), steelMat);
exhaustTip.rotation.x = Math.PI / 2;
exhaustTip.position.set(-0.74, 0.12, 2.66);
chassisGroup.add(rbL, rbR, rbTop, exhaustTip);

const brakeLightMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xaa1111, emissiveIntensity: 0.6 });
const revLightMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0.0 });
[-0.82, 0.82].forEach((x) => {
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.07), brakeLightMat);
  bl.position.set(x, 0.58, 2.61);
  const rl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.07), revLightMat);
  rl.position.set(x * 0.72, 0.48, 2.61);
  chassisGroup.add(bl, rl);
});

const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16), tireMat);
spareTire.rotation.x = Math.PI / 2;
spareTire.position.set(-0.46, 0.78, 0.74);
spareTire.castShadow = true;
chassisGroup.add(spareTire);

const cargoItems = [
  { mesh: new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.22), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.45 })), half: [0.16, 0.23, 0.11], pos: new THREE.Vector3(0.45, 0.57, 1.35), vel: new THREE.Vector3(), home: new THREE.Vector3(0.45, 0.57, 1.35) },
  { mesh: new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.22), new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.50 })), half: [0.16, 0.23, 0.11], pos: new THREE.Vector3(0.42, 0.57, 1.85), vel: new THREE.Vector3(), home: new THREE.Vector3(0.42, 0.57, 1.85) },
  { mesh: new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.30, 0.38), new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.40, metalness: 0.65 })), half: [0.29, 0.15, 0.19], pos: new THREE.Vector3(-0.30, 0.49, 1.78), vel: new THREE.Vector3(), home: new THREE.Vector3(-0.30, 0.49, 1.78) }
];
cargoItems.forEach((c) => {
  c.mesh.position.copy(c.pos);
  c.mesh.castShadow = true;
  chassisGroup.add(c.mesh);
});

const WHEEL_RADIUS = 0.53;
const WHEEL_WIDTH = 0.37;
const wheelConfigs = [
  { id: 'FL', lx: -1.06, ly: 0.16, lz: -1.56, isFront: true,  barEl: document.getElementById('bFL'), dotEl: document.getElementById('dFL'), slipEl: document.getElementById('sFL') },
  { id: 'FR', lx:  1.06, ly: 0.16, lz: -1.56, isFront: true,  barEl: document.getElementById('bFR'), dotEl: document.getElementById('dFR'), slipEl: document.getElementById('sFR') },
  { id: 'RL', lx: -1.06, ly: 0.16, lz:  1.62, isFront: false, barEl: document.getElementById('bRL'), dotEl: document.getElementById('dRL'), slipEl: document.getElementById('sRL') },
  { id: 'RR', lx:  1.06, ly: 0.16, lz:  1.62, isFront: false, barEl: document.getElementById('bRR'), dotEl: document.getElementById('dRR'), slipEl: document.getElementById('sRR') }
];

const shockYellowMat = new THREE.MeshStandardMaterial({ color: 0xf1b421, roughness: 0.32, metalness: 0.5 });
const springRedMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.38, metalness: 0.45 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd4, roughness: 0.28, metalness: 0.82 });

function createCoilGeo() {
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36, a = t * 6 * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.11, -t, Math.sin(a) * 0.11));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 38, 0.024, 5, false);
}
const coilGeo = createCoilGeo();
const tireGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 20);
tireGeo.rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.56, WHEEL_RADIUS * 0.56, WHEEL_WIDTH + 0.02, 12);
rimGeo.rotateZ(Math.PI / 2);

const wheels = wheelConfigs.map((cfg) => {
  const steerPivot = new THREE.Group();
  steerPivot.position.set(cfg.lx, cfg.ly - 0.65, cfg.lz);
  chassisGroup.add(steerPivot);

  const spinMesh = new THREE.Group();
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  const rim = new THREE.Mesh(rimGeo, rimMat);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(WHEEL_WIDTH + 0.04, 0.09, WHEEL_RADIUS * 0.95), darkMetalMat);
  spinMesh.add(tire, rim, spoke);
  steerPivot.add(spinMesh);

  const shockTower = new THREE.Vector3(cfg.lx * 0.72, cfg.ly + 0.25, cfg.lz);
  const springMesh = new THREE.Mesh(coilGeo, springRedMat);
  springMesh.position.copy(shockTower);
  chassisGroup.add(springMesh);

  const shockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 8), shockYellowMat);
  shockBody.position.set(shockTower.x, shockTower.y - 0.22, shockTower.z);
  chassisGroup.add(shockBody);

  const armGeo = new THREE.BoxGeometry(0.68, 0.07, 0.16);
  armGeo.translate(cfg.lx > 0 ? 0.34 : -0.34, 0, 0);
  const controlArm = new THREE.Mesh(armGeo, darkMetalMat);
  controlArm.position.set(cfg.lx > 0 ? 0.36 : -0.36, cfg.ly - 0.05, cfg.lz);
  chassisGroup.add(controlArm);

  return {
    ...cfg,
    steerPivot, spinMesh, tire, springMesh, controlArm, shockTower,
    compression: 0.3, prevCompression: 0.3, currentLength: 0.84,
    grounded: true, load: 0.5, slip: 0, spin: 0, sink: 0, _force: 0,
    waterDepth: 0,
    worldContact: new THREE.Vector3()
  };
});

function createAxleRig() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.05, 8), darkMetalMat);
  tube.rotation.z = Math.PI / 2;
  const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), darkMetalMat);
  pumpkin.position.x = 0.16;
  g.add(tube, pumpkin);
  chassisGroup.add(g);
  return g;
}
const frontAxleMesh = createAxleRig();
const rearAxleMesh = createAxleRig();

const shaftGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8);
const frontDriveShaft = new THREE.Mesh(shaftGeo, steelMat);
const rearDriveShaft = new THREE.Mesh(shaftGeo, steelMat);
chassisGroup.add(frontDriveShaft, rearDriveShaft);

const tractionBoardsGroup = new THREE.Group();
const boardMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, roughness: 0.65 });
[-1.05, 1.05].forEach((x) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 1.55), boardMat);
  m.castShadow = true; m.receiveShadow = true;
  m.position.set(x, 0, 0);
  tractionBoardsGroup.add(m);
});
tractionBoardsGroup.visible = false;
scene.add(tractionBoardsGroup);

const winchLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const winchLine = new THREE.Line(winchLineGeo, new THREE.LineBasicMaterial({ color: 0xe2e8f0 }));
winchLine.visible = false;
scene.add(winchLine);

const veh = {
  pos: new THREE.Vector3(0, 3.2, 24),
  vel: new THREE.Vector3(0, 0, 0),
  prevVel: new THREE.Vector3(0, 0, 0),
  yaw: 0, pitch: 0, roll: 0,
  pitchVel: 0, rollVel: 0,
  steerAngle: 0,
  lowRange: false,
  diffLock: false,
  swayBar: true,
  lightsOn: false,
  cargoStrapped: false,
  winchActive: false,
  winchAnchor: null,
  boardsActive: false,
  boardsCenter: new THREE.Vector3(),
  tirePSI: 28,
  gear: 1,
  rpm: 850,
  engineTemp: 84,
  inWaterDepth: 0,
  camShake: 0,
  mass: 1920,
  inertiaPitch: 3750,
  inertiaRoll: 1580,
  restLength: 1.14,
  minLength: 0.25,
  springK: 36000,
  damperC: 4400,
  antiRollK: 11500
};

// =========================================================================
// SECTION 6: DYNAMIC PARTICLES (TIRE DUST, WATER SPLASH & EXHAUST SMOKE)
// =========================================================================
const MAX_FX = isMobile ? 550 : 1050;
const fxPos = new Float32Array(MAX_FX * 3);
const fxCol = new Float32Array(MAX_FX * 3);
const fxSize = new Float32Array(MAX_FX);
const fxAlpha = new Float32Array(MAX_FX);
const fxVel = Array.from({ length: MAX_FX }, () => new THREE.Vector3());
const fxAge = new Float32Array(MAX_FX);
const fxLife = new Float32Array(MAX_FX);
const fxGrav = new Float32Array(MAX_FX);
let fxCursor = 0;

const fxGeo = new THREE.BufferGeometry();
fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3));
fxGeo.setAttribute('aColor', new THREE.BufferAttribute(fxCol, 3));
fxGeo.setAttribute('aSize', new THREE.BufferAttribute(fxSize, 1));
fxGeo.setAttribute('aAlpha', new THREE.BufferAttribute(fxAlpha, 1));

const fxUniforms = { uSprite: { value: dustSpriteTex }, uStorm: { value: 0 }, uLightning: { value: 0 } };
const fxMat = new THREE.ShaderMaterial({
  uniforms: fxUniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    varying vec3 vCol;
    varying float vAlpha;
    void main() {
      vCol = aColor;
      vAlpha = aAlpha;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = clamp(aSize * (250.0 / max(1.0, -mv.z)), 2.0, 84.0);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform sampler2D uSprite;
    uniform float uStorm;
    uniform float uLightning;
    varying vec3 vCol;
    varying float vAlpha;
    void main() {
      if (vAlpha <= 0.01) discard;
      vec4 tex = texture2D(uSprite, gl_PointCoord);
      vec3 col = mix(vCol, vCol * 0.62, uStorm * 0.7) + vec3(0.25, 0.30, 0.36) * uLightning * 0.35;
      gl_FragColor = vec4(col, tex.a * vAlpha);
    }
  `
});
const fxPoints = new THREE.Points(fxGeo, fxMat);
fxPoints.frustumCulled = false;
scene.add(fxPoints);

function spawnFX(origin, velVec, r, g, b, size, life, alpha, grav = 0) {
  const i = fxCursor;
  fxCursor = (fxCursor + 1) % MAX_FX;
  fxPos[i * 3] = origin.x; fxPos[i * 3 + 1] = origin.y; fxPos[i * 3 + 2] = origin.z;
  fxCol[i * 3] = r; fxCol[i * 3 + 1] = g; fxCol[i * 3 + 2] = b;
  fxVel[i].copy(velVec);
  fxSize[i] = size;
  fxAge[i] = 0;
  fxLife[i] = life;
  fxAlpha[i] = alpha;
  fxGrav[i] = grav;
}

function updateFX(dt, stormFactor) {
  const windX = 1.2 + stormFactor * 5.0;
  for (let i = 0; i < MAX_FX; i++) {
    if (fxLife[i] <= 0) continue;
    fxAge[i] += dt;
    const t = fxAge[i] / fxLife[i];
    if (t >= 1) { fxLife[i] = 0; fxAlpha[i] = 0; continue; }
    fxVel[i].x += (windX - fxVel[i].x) * dt * 0.8;
    fxVel[i].y -= fxGrav[i] * dt;
    fxPos[i * 3]     += fxVel[i].x * dt;
    fxPos[i * 3 + 1] += fxVel[i].y * dt;
    fxPos[i * 3 + 2] += fxVel[i].z * dt;
    fxSize[i] += dt * (fxGrav[i] > 1 ? 0.9 : 2.3);
    fxAlpha[i] = (1.0 - t) * (1.0 - t) * 0.65;
  }
  fxGeo.attributes.position.needsUpdate = true;
  fxGeo.attributes.aColor.needsUpdate = true;
  fxGeo.attributes.aSize.needsUpdate = true;
  fxGeo.attributes.aAlpha.needsUpdate = true;
}

// =========================================================================
// SECTION 7: VERLET CLOTH SIMULATION (EXPEDITION DESERT FLAG)
// =========================================================================
const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.75, 6), darkMetalMat);
poleMesh.position.set(-0.80, 2.48, 0.62);
chassisGroup.add(poleMesh);

const fSegX = 8, fSegY = 4;
const flagGeo = new THREE.PlaneGeometry(1.15, 0.56, fSegX, fSegY);
const flagMat = new THREE.MeshStandardMaterial({ color: 0xd93829, side: THREE.DoubleSide, roughness: 0.85 });
const flagMesh = new THREE.Mesh(flagGeo, flagMat);
flagMesh.castShadow = true;
chassisGroup.add(flagMesh);

const fPos = flagGeo.attributes.position;
const fPrev = new Float32Array(fPos.array.length);
for (let i = 0; i < fPos.count; i++) {
  const ix = i % (fSegX + 1), iy = Math.floor(i / (fSegX + 1));
  const x = -0.80, y = 3.28 - (iy / fSegY) * 0.56, z = 0.62 + (ix / fSegX) * 1.15;
  fPos.setXYZ(i, x, y, z);
  fPrev[i * 3] = x; fPrev[i * 3 + 1] = y; fPrev[i * 3 + 2] = z;
}

// =========================================================================
// SECTION 8: GPU INSTANCED DESERT VEGETATION & BOULDERS
// =========================================================================
const scrubCount = isMobile ? 1400 : 2600;
const scrubGeo = new THREE.DodecahedronGeometry(0.55, 0);
scrubGeo.translate(0, 0.35, 0);
const scrubInst = new THREE.InstancedMesh(scrubGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), scrubCount);

const boulderCount = isMobile ? 550 : 900;
const boulderGeo = new THREE.IcosahedronGeometry(0.85, 0);
boulderGeo.translate(0, 0.35, 0);
const boulderInst = new THREE.InstancedMesh(boulderGeo, rockMat, boulderCount);

const dummy = new THREE.Object3D();
const tmpCol = new THREE.Color();
let sIdx = 0, bIdx = 0;

for (let i = 0; i < 6500 && (sIdx < scrubCount || bIdx < boulderCount); i++) {
  const x = (((i * 73856093) % 10000) / 10000 - 0.5) * 215;
  const z = (((i * 19349663) % 10000) / 10000 - 0.5) * 215;
  const roadC = Math.sin(z * 0.055) * 4.2;
  if (Math.abs(x - roadC) < 7.2) continue;
  if (x > 5.0 && x < 18.0 && z > -40.0 && z < 26.0) continue;
  if (Math.hypot(x, z + 62) < 16.5) continue;
  if (Math.hypot(x + 21, z + 18) < 14.5) continue;
  if (Math.hypot(x - 20, z + 18) < 7.0) continue;

  const y = sampleTerrain(x, z, 0, 0).y;
  const rotY = (i * 1.618) % (Math.PI * 2);

  if (i % 4 !== 0 && sIdx < scrubCount) {
    const s = 0.45 + ((i * 17) % 100) / 110;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, rotY, ((i % 7) - 3) * 0.05);
    dummy.scale.set(s * 1.15, s * 0.72, s * 1.15);
    dummy.updateMatrix();
    scrubInst.setMatrixAt(sIdx, dummy.matrix);
    tmpCol.setHSL(0.18 + ((i * 11) % 16) * 0.008, 0.36, 0.25 + ((i * 7) % 14) * 0.01);
    scrubInst.setColorAt(sIdx, tmpCol);
    sIdx++;
  } else if (bIdx < boulderCount) {
    const s = 0.45 + ((i * 29) % 100) / 65;
    dummy.position.set(x, y - 0.18, z);
    dummy.rotation.set(rotY * 0.4, rotY, rotY * 0.3);
    dummy.scale.set(s * 1.3, s * 0.65, s);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(bIdx, dummy.matrix);
    if (bIdx % 12 === 0 && Math.abs(x) < 60 && Math.abs(z) < 75) {
      winchAnchors.push(new THREE.Vector3(x, y + 0.5, z));
    }
    bIdx++;
  }
}
scrubInst.count = sIdx;
boulderInst.count = bIdx;
boulderInst.castShadow = !isMobile;
boulderInst.receiveShadow = true;
scene.add(scrubInst, boulderInst);

// =========================================================================
// SECTION 9: RAYMARCHED VOLUMETRIC CLOUDS (ADAPTIVE RESOLUTION) & 20s STORM
// =========================================================================
const cloudScale = isMobile ? 0.35 : 0.5;
const cloudRT = new THREE.WebGLRenderTarget(
  Math.max(2, Math.floor(window.innerWidth * cloudScale)),
  Math.max(2, Math.floor(window.innerHeight * cloudScale))
);
const cloudScene = new THREE.Scene();
const cloudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const cloudUniforms = {
  uTime: { value: 0 },
  uStorm: { value: 0 },
  uLightning: { value: 0 },
  uCamForward: { value: new THREE.Vector3(0, 0, -1) },
  uCamRight: { value: new THREE.Vector3(1, 0, 0) },
  uCamUp: { value: new THREE.Vector3(0, 1, 0) },
  uTanHalfFov: { value: Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) },
  uAspect: { value: camera.aspect },
  uSunDir: { value: sunDirBase.clone() }
};

const cloudMat = new THREE.ShaderMaterial({
  uniforms: cloudUniforms,
  depthWrite: false,
  depthTest: false,
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uStorm;
    uniform float uLightning;
    uniform vec3 uCamForward;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    uniform float uTanHalfFov;
    uniform float uAspect;
    uniform vec3 uSunDir;
    varying vec2 vUv;

    float hash3(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float noise3(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
            mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
            mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
        f.z
      );
    }

    float fbm3(vec3 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise3(p);
        p = p * 2.05 + vec3(13.1, 7.7, 5.3);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 ndc = vUv * 2.0 - 1.0;
      vec3 rd = normalize(uCamForward + ndc.x * uAspect * uTanHalfFov * uCamRight + ndc.y * uTanHalfFov * uCamUp);

      vec3 skyTop = mix(vec3(0.24, 0.54, 0.88), vec3(0.08, 0.11, 0.17), uStorm);
      vec3 skyHor = mix(vec3(0.88, 0.76, 0.58), vec3(0.28, 0.24, 0.22), uStorm);
      vec3 sky = mix(skyHor, skyTop, clamp(pow(max(rd.y, 0.0), 0.55), 0.0, 1.0));

      float sunDot = max(dot(rd, uSunDir), 0.0);
      sky += vec3(1.0, 0.88, 0.65) * pow(sunDot, 48.0) * (1.0 - uStorm * 0.85);

      if (rd.y > 0.03) {
        float tMin = 12.0 / rd.y;
        float tMax = min(26.0 / rd.y, 160.0);
        float dt = (tMax - tMin) / 10.0;
        float trans = 1.0;
        vec3 acc = vec3(0.0);
        float cover = mix(0.54, 0.30, uStorm);

        for (int i = 0; i < 10; i++) {
          float t = tMin + (float(i) + 0.5) * dt;
          vec3 pos = rd * t;
          vec3 q = pos * 0.032 + vec3(uTime * 0.055, 0.0, uTime * 0.03);
          float d = fbm3(q) - cover;
          if (d > 0.0) {
            float dens = d * mix(0.45, 1.05, uStorm);
            vec3 cLit = mix(vec3(0.98, 0.94, 0.88), vec3(0.24, 0.27, 0.33), uStorm) + vec3(0.55, 0.68, 0.85) * uLightning * 1.15;
            vec3 cDark = mix(vec3(0.58, 0.56, 0.55), vec3(0.10, 0.11, 0.15), uStorm);
            float hNorm = clamp((pos.y - 12.0) / 14.0, 0.0, 1.0);
            float aStep = 1.0 - exp(-dens * dt * 0.14);
            acc += trans * aStep * mix(cDark, cLit, hNorm * 0.8 + 0.2);
            trans *= (1.0 - aStep);
            if (trans < 0.04) break;
          }
        }
        sky = acc + trans * sky;
      }
      gl_FragColor = vec4(sky, 1.0);
    }
  `
});
cloudScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cloudMat));
scene.background = cloudRT.texture;

// =========================================================================
// SECTION 10: GPU STORM RAIN PARTICLES
// =========================================================================
const particleCount = isMobile ? 12000 : 30000;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(particleCount * 3);
const pSeed = new Float32Array(particleCount);
for (let i = 0; i < particleCount; i++) {
  pPos[i * 3] = (Math.random() - 0.5) * 90;
  pPos[i * 3 + 1] = Math.random() * 36;
  pPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  pSeed[i] = Math.random() * 36;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));

const rainUniforms = { uTime: { value: 0 }, uStrength: { value: 0 }, uFocus: { value: new THREE.Vector3() } };
const rainMat = new THREE.ShaderMaterial({
  uniforms: rainUniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: `
    uniform float uTime;
    uniform float uStrength;
    uniform vec3 uFocus;
    attribute float aSeed;
    void main() {
      vec3 p = position;
      p.y = mod(p.y - uTime * 26.0 + aSeed, 36.0);
      p.x = mod(p.x + (36.0 - p.y) * 0.32 * uStrength + 45.0, 90.0) - 45.0;
      vec3 wp = vec3(uFocus.x + p.x, p.y - 2.0, uFocus.z + p.z);
      vec4 mv = modelViewMatrix * vec4(wp, 1.0);
      gl_PointSize = clamp(22.0 / -mv.z, 1.0, 3.2) * uStrength;
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform float uStrength;
    void main() {
      if (uStrength < 0.03) discard;
      gl_FragColor = vec4(0.82, 0.86, 0.92, 0.48 * uStrength);
    }
  `
});
scene.add(new THREE.Points(pGeo, rainMat));

// =========================================================================
// SECTION 11: FRACTAL LIGHTNING & VORONOI FRACTURE WATCHTOWER
// =========================================================================
const towerOrigin = new THREE.Vector3(20, sampleTerrain(20, -18, 0, 0).y, -18);
winchAnchors.push(new THREE.Vector3(towerOrigin.x, towerOrigin.y + 1.2, towerOrigin.z));
const towerPieces = [];
const towerGroup = new THREE.Group();
scene.add(towerGroup);

function buildWatchtowerPieces() {
  towerPieces.forEach((p) => towerGroup.remove(p));
  towerPieces.length = 0;

  const legCoords = [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]];
  for (const [lx, lz] of legCoords) {
    for (let seg = 0; seg < 3; seg++) {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.35, 0.42), woodMat);
      shard.position.set(towerOrigin.x + lx, towerOrigin.y + 1.15 + seg * 2.38, towerOrigin.z + lz);
      shard.castShadow = true;
      shard.userData = { vel: new THREE.Vector3(), rotVel: new THREE.Vector3() };
      towerGroup.add(shard);
      towerPieces.push(shard);
    }
  }
  for (let i = 0; i < 12; i++) {
    const w = 0.55 + (i % 3) * 0.22;
    const l = 3.8 + ((i * 7) % 5) * 0.22;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(l, 0.24, w), i % 3 === 0 ? rockMat : woodMat);
    const layer = i < 6 ? 7.2 : 9.6;
    plank.position.set(towerOrigin.x + ((i % 2) - 0.5) * 0.3, towerOrigin.y + layer, towerOrigin.z - 1.65 + (i % 6) * 0.66);
    plank.castShadow = true;
    plank.userData = { vel: new THREE.Vector3(), rotVel: new THREE.Vector3() };
    towerGroup.add(plank);
    towerPieces.push(plank);
  }
}
buildWatchtowerPieces();

let boltLines = null;
let lightningFlash = 0;
let towerBroken = false;

function triggerLightning() {
  if (boltLines) { scene.remove(boltLines); boltLines = null; }
  const pts = [];
  const impact = new THREE.Vector3(towerOrigin.x, towerOrigin.y + 7.5, towerOrigin.z);
  const skyTop = new THREE.Vector3(towerOrigin.x + (Math.random() - 0.5) * 8, 44, towerOrigin.z + (Math.random() - 0.5) * 8);

  function midpointBranch(a, b, disp, depth, canFork) {
    if (depth === 0) { pts.push(a.clone(), b.clone()); return; }
    const mid = a.clone().lerp(b, 0.5);
    mid.x += (Math.random() - 0.5) * disp;
    mid.z += (Math.random() - 0.5) * disp;
    midpointBranch(a, mid, disp * 0.54, depth - 1, canFork);
    midpointBranch(mid, b, disp * 0.54, depth - 1, canFork);
    if (canFork && depth >= 2 && Math.random() < 0.48) {
      const forkEnd = mid.clone().add(new THREE.Vector3((Math.random() - 0.5) * 9, -7 - Math.random() * 5, (Math.random() - 0.5) * 9));
      midpointBranch(mid, forkEnd, disp * 0.45, depth - 2, false);
    }
  }
  midpointBranch(skyTop, impact, 7.5, 5, true);

  boltLines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xeef8ff })
  );
  scene.add(boltLines);
  lightningFlash = 1.0;

  playThunderAndCrash(!towerBroken);

  if (!towerBroken) {
    towerBroken = true;
    for (const piece of towerPieces) {
      const dir = piece.position.clone().sub(impact);
      if (dir.lengthSq() < 0.01) dir.set(1, 1, 0);
      dir.normalize();
      const speed = 7.5 + Math.random() * 8.5;
      piece.userData.vel.set(dir.x * speed, Math.abs(dir.y) * speed + 5.5, dir.z * speed);
      piece.userData.rotVel.set((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
    }
  }
}

// =========================================================================
// SECTION 12: DESERT OUTPOST RECOVERY CRANE WITH FABRIK IK
// =========================================================================
const outpostY = sampleTerrain(0, -62, 0, 0).y;
const padMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 7.8), darkMetalMat);
padMesh.position.set(0, outpostY + 0.12, -62);
padMesh.receiveShadow = true;
scene.add(padMesh);

const dropDeck = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.2, 7.5), rockMat);
dropDeck.position.set(-10.5, outpostY + 0.55, -62);
dropDeck.receiveShadow = true; dropDeck.castShadow = true;
scene.add(dropDeck);

const craneBase = new THREE.Group();
craneBase.position.set(-5.6, outpostY + 0.2, -67.5);
scene.add(craneBase);
winchAnchors.push(new THREE.Vector3(-5.6, outpostY + 2.0, -67.5));

const craneMast = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 1.8), shockYellowMat);
craneMast.position.y = 3.75; craneMast.castShadow = true;
craneBase.add(craneMast);

const ikJoints = [
  new THREE.Vector3(0, 7.5, 0),
  new THREE.Vector3(2.2, 12.0, 2.2),
  new THREE.Vector3(4.8, 10.5, 5.2),
  new THREE.Vector3(5.6, 5.8, 5.5)
];
const ikLens = [
  ikJoints[0].distanceTo(ikJoints[1]),
  ikJoints[1].distanceTo(ikJoints[2]),
  ikJoints[2].distanceTo(ikJoints[3])
];
const ikArms = ikLens.map((len, i) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.03, 0.28 - i * 0.03, len, 10), shockYellowMat);
  m.castShadow = true;
  craneBase.add(m);
  return m;
});

const jawGroup = new THREE.Group();
const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.7), darkMetalMat); jawL.position.set(-0.95, -0.55, 0);
const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.7), darkMetalMat); jawR.position.set(0.95, -0.55, 0);
const jawBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.5), darkMetalMat);
jawGroup.add(jawBar, jawL, jawR);
craneBase.add(jawGroup);

function solveFABRIK(targetLocal) {
  const root = new THREE.Vector3(0, 7.5, 0);
  for (let iter = 0; iter < 10; iter++) {
    ikJoints[3].copy(targetLocal);
    for (let i = 2; i >= 0; i--) {
      const dir = ikJoints[i].clone().sub(ikJoints[i + 1]).normalize();
      ikJoints[i].copy(ikJoints[i + 1]).addScaledVector(dir, ikLens[i]);
    }
    ikJoints[0].copy(root);
    for (let i = 0; i < 3; i++) {
      const dir = ikJoints[i + 1].clone().sub(ikJoints[i]).normalize();
      ikJoints[i + 1].copy(ikJoints[i]).addScaledVector(dir, ikLens[i]);
    }
  }
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) {
    const a = ikJoints[i], b = ikJoints[i + 1];
    ikArms[i].position.copy(a).add(b).multiplyScalar(0.5);
    ikArms[i].quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
  }
  jawGroup.position.copy(ikJoints[3]);
}
solveFABRIK(new THREE.Vector3(5.6, 5.8, 5.5));

// =========================================================================
// SECTION 13: OPTIONAL DESERT CHECKPOINT CHALLENGE
// =========================================================================
const checkpoints = [
  { x: 2.0,   z: 4.0,   label: 'كثبان المدخل' },
  { x: 11.5,  z: -8.0,  label: 'مضمار الصخور' },
  { x: -16.0, z: -18.0, label: 'عبور الواحة' },
  { x: -3.5,  z: -42.0, label: 'الطريق الوعر' },
  { x: 0.0,   z: -62.0, label: 'منصة الرافعة' }
];
let cpIndex = 0;
let cpTimer = 0;
let cpComplete = false;
let cargoShakenScore = 100;

const cpRing = new THREE.Mesh(
  new THREE.TorusGeometry(2.6, 0.14, 10, 28),
  new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.85 })
);
const cpBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.85, 16, 10, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
);
cpBeam.position.y = 8;
const cpGroup = new THREE.Group();
cpGroup.add(cpRing, cpBeam);
scene.add(cpGroup);

function positionCheckpoint() {
  if (cpIndex >= checkpoints.length) {
    cpGroup.visible = false;
    return;
  }
  cpGroup.visible = true;
  const cp = checkpoints[cpIndex];
  const cy = Math.max(OASIS_WATER_Y + 0.3, sampleTerrain(cp.x, cp.z, 0, 0).y);
  cpGroup.position.set(cp.x, cy + 2.4, cp.z);
}
positionCheckpoint();

// =========================================================================
// SECTION 14: PROCEDURAL WEB AUDIO ENGINE (100% OFFLINE)
// =========================================================================
let audioCtx = null;
let audioEnabled = false;
let engOsc1 = null, engOsc2 = null, engFilter = null, engGain = null;
let rainGain = null, winchOsc = null, winchGain = null, noiseBuffer = null;

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();

  noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  engOsc1 = audioCtx.createOscillator();
  engOsc2 = audioCtx.createOscillator();
  engOsc1.type = 'sawtooth';
  engOsc2.type = 'triangle';
  engFilter = audioCtx.createBiquadFilter();
  engFilter.type = 'lowpass';
  engFilter.frequency.value = 180;
  engGain = audioCtx.createGain();
  engGain.gain.value = 0.0;

  engOsc1.connect(engFilter);
  engOsc2.connect(engFilter);
  engFilter.connect(engGain);
  engGain.connect(audioCtx.destination);
  engOsc1.start();
  engOsc2.start();

  const rainSrc = audioCtx.createBufferSource();
  rainSrc.buffer = noiseBuffer;
  rainSrc.loop = true;
  const rainFilter = audioCtx.createBiquadFilter();
  rainFilter.type = 'bandpass';
  rainFilter.frequency.value = 720;
  rainGain = audioCtx.createGain();
  rainGain.gain.value = 0.0;
  rainSrc.connect(rainFilter);
  rainFilter.connect(rainGain);
  rainGain.connect(audioCtx.destination);
  rainSrc.start();

  winchOsc = audioCtx.createOscillator();
  winchOsc.type = 'square';
  winchOsc.frequency.value = 140;
  const winchFilter = audioCtx.createBiquadFilter();
  winchFilter.type = 'lowpass';
  winchFilter.frequency.value = 420;
  winchGain = audioCtx.createGain();
  winchGain.gain.value = 0.0;
  winchOsc.connect(winchFilter);
  winchFilter.connect(winchGain);
  winchGain.connect(audioCtx.destination);
  winchOsc.start();
}

function playThump(strength = 0.6) {
  if (!audioEnabled || !audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(95, t);
  osc.frequency.exponentialRampToValueAtTime(28, t + 0.14);
  g.gain.setValueAtTime(Math.min(0.24, strength * 0.22), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + 0.17);
}

function playChime() {
  if (!audioEnabled || !audioCtx) return;
  const t = audioCtx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t + idx * 0.07);
    g.gain.setValueAtTime(0.09, t + idx * 0.07);
    g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.28);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t + idx * 0.07); osc.stop(t + idx * 0.07 + 0.30);
  });
}

function playThunderAndCrash(withCrash) {
  if (!audioEnabled || !audioCtx || !noiseBuffer) return;
  const t = audioCtx.currentTime + 0.65;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer;
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(220, t);
  lp.frequency.exponentialRampToValueAtTime(55, t + 1.8);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.35, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
  src.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
  src.start(t); src.stop(t + 1.95);
  if (withCrash) playThump(1.0);
}

function updateAudio(stormFactor, throttleAmt) {
  if (!audioCtx || !engGain) return;
  const t = audioCtx.currentTime;
  if (!audioEnabled) {
    engGain.gain.setTargetAtTime(0, t, 0.08);
    rainGain.gain.setTargetAtTime(0, t, 0.08);
    winchGain.gain.setTargetAtTime(0, t, 0.05);
    return;
  }
  const baseHz = 36 + (veh.rpm / 5400) * 115 + (veh.lowRange ? 14 : 0);
  engOsc1.frequency.setTargetAtTime(baseHz, t, 0.05);
  engOsc2.frequency.setTargetAtTime(baseHz * 1.5, t, 0.05);
  engFilter.frequency.setTargetAtTime(140 + throttleAmt * 380 + (veh.rpm / 5400) * 260, t, 0.06);
  engGain.gain.setTargetAtTime(0.045 + throttleAmt * 0.055, t, 0.06);
  rainGain.gain.setTargetAtTime(stormFactor * 0.085, t, 0.15);
  winchGain.gain.setTargetAtTime(veh.winchActive ? 0.045 : 0.0, t, 0.05);
}

// =========================================================================
// SECTION 15: INSTRUMENTS (CLASSIC TOYOTA CLINOMETER & RADAR MINI-MAP)
// =========================================================================
const clinoCanvas = document.getElementById('clinometer');
const clinoCtx = clinoCanvas.getContext('2d');
const clinoTxt = document.getElementById('clinoTxt');
const mapCanvas = document.getElementById('minimap');
const mapCtx = mapCanvas.getContext('2d');

function drawClinometer() {
  const w = clinoCanvas.width, h = clinoCanvas.height, cx = w * 0.5, cy = h * 0.5;
  clinoCtx.clearRect(0, 0, w, h);

  clinoCtx.fillStyle = '#0e131b';
  clinoCtx.beginPath(); clinoCtx.arc(cx, cy, cx - 5, 0, Math.PI * 2); clinoCtx.fill();

  const rollDeg = Math.round(THREE.MathUtils.radToDeg(veh.roll));
  const pitchDeg = Math.round(THREE.MathUtils.radToDeg(veh.pitch));
  const danger = Math.abs(rollDeg) > 26 || Math.abs(pitchDeg) > 26;

  clinoCtx.save();
  clinoCtx.translate(cx, cy);
  clinoCtx.rotate(-veh.roll);
  const pitchOffset = THREE.MathUtils.clamp(veh.pitch * 30, -20, 20);
  clinoCtx.fillStyle = 'rgba(196, 140, 74, 0.25)';
  clinoCtx.fillRect(-44, pitchOffset, 88, 48);
  clinoCtx.strokeStyle = danger ? '#e74c3c' : '#f5b942';
  clinoCtx.lineWidth = 2;
  clinoCtx.beginPath(); clinoCtx.moveTo(-38, pitchOffset); clinoCtx.lineTo(38, pitchOffset); clinoCtx.stroke();

  clinoCtx.fillStyle = danger ? '#ff6b6b' : '#e2e8f0';
  clinoCtx.fillRect(-12, -8, 24, 10);
  clinoCtx.fillRect(-8, -14, 16, 7);
  clinoCtx.fillRect(-12, 2, 5, 6);
  clinoCtx.fillRect(7, 2, 5, 6);
  clinoCtx.restore();

  clinoCtx.strokeStyle = danger ? '#e74c3c' : 'rgba(255,255,255,0.28)';
  clinoCtx.lineWidth = 2;
  clinoCtx.beginPath(); clinoCtx.arc(cx, cy, cx - 6, 0, Math.PI * 2); clinoCtx.stroke();
  clinoTxt.textContent = `${rollDeg}° | ${pitchDeg}°`;
  clinoTxt.style.color = danger ? '#ff7675' : '#e2e8f0';
}

function drawMiniMap() {
  const w = mapCanvas.width, h = mapCanvas.height;
  mapCtx.fillStyle = '#1b1d22';
  mapCtx.fillRect(0, 0, w, h);

  const toMap = (x, z) => [((x + 65) / 130) * w, ((z + 82) / 126) * h];

  mapCtx.strokeStyle = 'rgba(214, 165, 98, 0.55)';
  mapCtx.lineWidth = 3.5;
  mapCtx.beginPath();
  for (let z = 34; z >= -64; z -= 4) {
    const [mx, my] = toMap(Math.sin(z * 0.055) * 4.2, z);
    if (z === 34) mapCtx.moveTo(mx, my); else mapCtx.lineTo(mx, my);
  }
  mapCtx.stroke();

  const [rx1, ry1] = toMap(7.5, -36);
  const [rx2, ry2] = toMap(15.5, 18);
  mapCtx.fillStyle = 'rgba(155, 130, 110, 0.7)';
  mapCtx.fillRect(rx1, ry1, rx2 - rx1, ry2 - ry1);

  const [ox, oy] = toMap(OASIS_CENTER.x, OASIS_CENTER.y);
  mapCtx.fillStyle = '#2980b9';
  mapCtx.beginPath(); mapCtx.arc(ox, oy, 10, 0, Math.PI * 2); mapCtx.fill();

  const [cx, cy] = toMap(0, -62);
  mapCtx.fillStyle = '#f1c40f';
  mapCtx.fillRect(cx - 4, cy - 4, 8, 8);

  const [tx, ty] = toMap(towerOrigin.x, towerOrigin.z);
  mapCtx.fillStyle = towerBroken ? '#7f8c8d' : '#e74c3c';
  mapCtx.beginPath(); mapCtx.arc(tx, ty, 3, 0, Math.PI * 2); mapCtx.fill();

  if (cpIndex < checkpoints.length) {
    const cp = checkpoints[cpIndex];
    const [px, py] = toMap(cp.x, cp.z);
    mapCtx.strokeStyle = '#f5b942';
    mapCtx.lineWidth = 2;
    mapCtx.beginPath(); mapCtx.arc(px, py, 5, 0, Math.PI * 2); mapCtx.stroke();
  }

  const [vx, vy] = toMap(veh.pos.x, veh.pos.z);
  mapCtx.save();
  mapCtx.translate(vx, vy);
  mapCtx.rotate(-veh.yaw);
  mapCtx.fillStyle = '#2ecc71';
  mapCtx.beginPath();
  mapCtx.moveTo(0, -5); mapCtx.lineTo(4, 4); mapCtx.lineTo(-4, 4);
  mapCtx.closePath(); mapCtx.fill();
  mapCtx.restore();
}

// =========================================================================
// SECTION 16: CONTROLS, MULTI-TOUCH, CAMERA MODES & MAIN LOOP
// =========================================================================
const keys = {};
let autoDrive = true;
let craneActive = false;
let craneT = 0;
let craneStartPos = new THREE.Vector3();
// Start in Dynamic Chase Cam on Android so driving feels natural immediately
let camMode = isMobile ? 1 : 0;
const camNames = ['حرة OrbitControls', 'مطاردة ديناميكية', 'كاميرا المساعدات', 'المقصورة الداخلية'];

const ui = {
  hud: document.getElementById('hud'),
  camBadge: document.getElementById('camBadge'),
  missionBadge: document.getElementById('missionBadge'),
  speedBadge: document.getElementById('speedBadge'),
  rpmTxt: document.getElementById('rpmTxt'),
  rpmBar: document.getElementById('rpmBar'),
  tempTxt: document.getElementById('tempTxt'),
  tempBar: document.getElementById('tempBar'),
  telemetry: document.getElementById('telemetry'),
  gearBtn: document.getElementById('gearBtn'),
  diffBtn: document.getElementById('diffBtn'),
  swayBtn: document.getElementById('swayBtn'),
  winchBtn: document.getElementById('winchBtn'),
  boardsBtn: document.getElementById('boardsBtn'),
  lightsBtn: document.getElementById('lightsBtn'),
  audioBtn: document.getElementById('audioBtn'),
  strapBtn: document.getElementById('strapBtn'),
  autoBtn: document.getElementById('autoBtn'),
  q4L: document.getElementById('q4L'),
  qDiff: document.getElementById('qDiff'),
  qWinch: document.getElementById('qWinch'),
  qAudio: document.getElementById('qAudio'),
  psiSlider: document.getElementById('psiSlider'),
  springSlider: document.getElementById('springSlider'),
  damperSlider: document.getElementById('damperSlider'),
  heightSlider: document.getElementById('heightSlider'),
  psiVal: document.getElementById('psiVal'),
  springVal: document.getElementById('springVal'),
  damperVal: document.getElementById('damperVal'),
  heightVal: document.getElementById('heightVal')
};

// Collapse tuning panel by default on mobile so full 3D view is clear
if (isMobile) {
  ui.hud.classList.add('collapsed');
}
controls.enabled = (camMode === 0);
ui.camBadge.innerHTML = `<strong>الكاميرا:</strong> ${camNames[camMode]}`;

// Multi-touch safe pointer bindings (drive + steer simultaneously on Android!)
function bindHold(id, keyName) {
  const el = document.getElementById(id);
  const activePointers = new Set();
  const down = (e) => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    activePointers.add(e.pointerId);
    keys[keyName] = true;
    el.classList.add('pressed');
    setAuto(false);
  };
  const up = (e) => {
    e.preventDefault();
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      keys[keyName] = false;
      el.classList.remove('pressed');
    }
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
bindHold('tGas', 'w');
bindHold('tBrake', 's');
bindHold('tLeft', 'a');
bindHold('tRight', 'd');
bindHold('tHandbrake', ' ');

function setAuto(v) {
  autoDrive = v;
  ui.autoBtn.textContent = `قيادة تلقائية: ${autoDrive ? 'تشغيل' : 'إيقاف'}`;
  ui.autoBtn.classList.toggle('warn', autoDrive);
}

function setLowRange(v) {
  veh.lowRange = v;
  ui.gearBtn.textContent = v ? 'دبل: 4L ثقيل (G)' : 'دبل: 4H (G)';
  ui.gearBtn.classList.toggle('on', v);
  ui.q4L.textContent = v ? '4L' : '4H';
  ui.q4L.classList.toggle('on', v);
}

function setDiffLock(v) {
  veh.diffLock = v;
  ui.diffBtn.textContent = v ? 'دفرنس: مغلق (X)' : 'دفرنس: مفتوح (X)';
  ui.diffBtn.classList.toggle('on', v);
  ui.qDiff.classList.toggle('on', v);
}

function setSwayBar(v) {
  veh.swayBar = v;
  ui.swayBtn.textContent = v ? 'التوازن: متصل (B)' : 'التوازن: مفصول (B)';
  ui.swayBtn.classList.toggle('on', v);
}

function setLights(v) {
  veh.lightsOn = v;
  ui.lightsBtn.textContent = v ? 'كشافات LED: مضاءة (H)' : 'كشافات LED (H)';
  ui.lightsBtn.classList.toggle('warn', v);
  ledBarMat.emissiveIntensity = v ? 2.8 : 0.15;
  hlMat.emissiveIntensity = v ? 3.2 : 1.1;
  headSpot.intensity = v ? 55 : 0;
  beamConeMat.opacity = v ? 0.11 : 0.0;
}

function toggleAudio() {
  initAudio();
  audioEnabled = !audioEnabled;
  ui.audioBtn.textContent = audioEnabled ? 'الصوت: مفعل' : 'الصوت: صامت';
  ui.audioBtn.classList.toggle('on', audioEnabled);
  ui.qAudio.classList.toggle('on', audioEnabled);
}

function toggleWinch() {
  if (veh.winchActive) {
    veh.winchActive = false;
    veh.winchAnchor = null;
    winchLine.visible = false;
    ui.winchBtn.textContent = 'الونش: مطفأ (V)';
    ui.winchBtn.classList.remove('on');
    ui.qWinch.classList.remove('on');
    return;
  }
  const fwd = new THREE.Vector3(-Math.sin(veh.yaw), 0, -Math.cos(veh.yaw));
  let best = null, bestDist = 28;
  for (const a of winchAnchors) {
    const toA = a.clone().sub(veh.pos);
    const d = toA.length();
    if (d < 3.5 || d > bestDist) continue;
    toA.y = 0; toA.normalize();
    if (toA.dot(fwd) > 0.25) { bestDist = d; best = a; }
  }
  if (best) {
    veh.winchActive = true;
    veh.winchAnchor = best.clone();
    winchLine.visible = true;
    ui.winchBtn.textContent = 'الونش: يسحب! (V)';
    ui.winchBtn.classList.add('on');
    ui.qWinch.classList.add('on');
    setAuto(false);
  } else {
    ui.winchBtn.textContent = 'لا يوجد عمود أمامك';
    setTimeout(() => { if (!veh.winchActive) ui.winchBtn.textContent = 'الونش: مطفأ (V)'; }, 1200);
  }
}

function deployTractionBoards() {
  veh.boardsActive = !veh.boardsActive;
  if (veh.boardsActive) {
    const fwdX = -Math.sin(veh.yaw), fwdZ = -Math.cos(veh.yaw);
    veh.boardsCenter.set(veh.pos.x + fwdX * 0.4, 0, veh.pos.z + fwdZ * 0.4);
    const by = sampleTerrain(veh.boardsCenter.x, veh.boardsCenter.z, simTime, 0).y + 0.05;
    tractionBoardsGroup.position.set(veh.boardsCenter.x, by, veh.boardsCenter.z);
    tractionBoardsGroup.rotation.set(0, veh.yaw, 0);
    tractionBoardsGroup.visible = true;
    for (const w of wheels) w.sink = 0;
  } else {
    tractionBoardsGroup.visible = false;
  }
  ui.boardsBtn.classList.toggle('on', veh.boardsActive);
}

function applyPreset(name) {
  ['preStock', 'preBaja', 'preRock'].forEach((id) => document.getElementById(id).classList.remove('on'));
  if (name === 'stock') {
    document.getElementById('preStock').classList.add('on');
    veh.springK = 36000; veh.damperC = 4400; veh.restLength = 1.14; veh.tirePSI = 28; setSwayBar(true);
  } else if (name === 'baja') {
    document.getElementById('preBaja').classList.add('on');
    veh.springK = 52000; veh.damperC = 6400; veh.restLength = 1.24; veh.tirePSI = 18; setSwayBar(true);
  } else if (name === 'rock') {
    document.getElementById('preRock').classList.add('on');
    veh.springK = 26000; veh.damperC = 3200; veh.restLength = 1.38; veh.tirePSI = 16; setSwayBar(false);
  }
  syncSliders();
}

function syncSliders() {
  ui.psiSlider.value = veh.tirePSI; ui.psiVal.textContent = `${veh.tirePSI} PSI`;
  ui.springSlider.value = veh.springK; ui.springVal.textContent = `${Math.round(veh.springK / 1000)}k`;
  ui.damperSlider.value = veh.damperC; ui.damperVal.textContent = `${(veh.damperC / 1000).toFixed(1)}k`;
  ui.heightSlider.value = veh.restLength; ui.heightVal.textContent = `${veh.restLength.toFixed(2)}m`;
}

function cycleCamera() {
  camMode = (camMode + 1) % 4;
  ui.camBadge.innerHTML = `<strong>الكاميرا:</strong> ${camNames[camMode]}`;
  controls.enabled = (camMode === 0);
  if (camMode === 0) {
    camera.position.copy(veh.pos).add(new THREE.Vector3(7.5, 4.2, 10));
    controls.target.copy(veh.pos);
  }
}

function teleportTruck(x, z, yaw = 0) {
  craneActive = false;
  setAuto(false);
  if (veh.winchActive) toggleWinch();
  const oldPos = veh.pos.clone();
  const gy = Math.max(OASIS_WATER_Y + 0.2, sampleTerrain(x, z, simTime, 0).y);
  veh.pos.set(x, gy + 1.45, z);
  veh.vel.set(0, 0, 0);
  veh.yaw = yaw; veh.pitch = 0; veh.roll = 0;
  veh.pitchVel = 0; veh.rollVel = 0;
  const shift = veh.pos.clone().sub(oldPos);
  camera.position.add(shift);
  controls.target.add(shift);
}

function flipTruck() {
  veh.pos.y += 1.5;
  veh.vel.set(0, 1.5, 0);
  veh.pitch = 0; veh.roll = 0; veh.pitchVel = 0; veh.rollVel = 0;
  for (const w of wheels) w.sink = 0;
}

document.getElementById('collapseBtn').addEventListener('click', () => {
  ui.hud.classList.toggle('collapsed');
  document.getElementById('collapseBtn').textContent = ui.hud.classList.contains('collapsed') ? 'الإعدادات' : 'إغلاق';
});
document.getElementById('qCam').addEventListener('click', cycleCamera);
ui.q4L.addEventListener('click', () => setLowRange(!veh.lowRange));
ui.qDiff.addEventListener('click', () => setDiffLock(!veh.diffLock));
ui.qWinch.addEventListener('click', toggleWinch);
ui.qAudio.addEventListener('click', toggleAudio);

document.getElementById('preStock').addEventListener('click', () => applyPreset('stock'));
document.getElementById('preBaja').addEventListener('click', () => applyPreset('baja'));
document.getElementById('preRock').addEventListener('click', () => applyPreset('rock'));
ui.gearBtn.addEventListener('click', () => setLowRange(!veh.lowRange));
ui.diffBtn.addEventListener('click', () => setDiffLock(!veh.diffLock));
ui.swayBtn.addEventListener('click', () => setSwayBar(!veh.swayBar));
ui.winchBtn.addEventListener('click', toggleWinch);
ui.boardsBtn.addEventListener('click', deployTractionBoards);
ui.lightsBtn.addEventListener('click', () => setLights(!veh.lightsOn));
document.getElementById('camBtn').addEventListener('click', cycleCamera);
ui.audioBtn.addEventListener('click', toggleAudio);
ui.strapBtn.addEventListener('click', () => {
  veh.cargoStrapped = !veh.cargoStrapped;
  ui.strapBtn.textContent = veh.cargoStrapped ? 'الحمولة: مربوطة' : 'الحمولة: حرة';
  ui.strapBtn.classList.toggle('on', veh.cargoStrapped);
});
document.getElementById('flipBtn').addEventListener('click', flipTruck);
document.getElementById('rocksBtn').addEventListener('click', () => { teleportTruck(11.5, 21.5, 0); applyPreset('rock'); setLowRange(true); ui.hud.classList.add('collapsed'); });
document.getElementById('oasisBtn').addEventListener('click', () => { teleportTruck(-8.5, -18.0, Math.PI * 0.5); ui.hud.classList.add('collapsed'); });
ui.autoBtn.addEventListener('click', () => setAuto(!autoDrive));
document.getElementById('lightningBtn').addEventListener('click', triggerLightning);
document.getElementById('craneBtn').addEventListener('click', () => {
  teleportTruck(0, -62, 0);
  craneActive = true; craneT = 0; craneStartPos.copy(veh.pos);
  ui.hud.classList.add('collapsed');
});
document.getElementById('resetBtn').addEventListener('click', resetAll);

ui.psiSlider.addEventListener('input', (e) => { veh.tirePSI = Number(e.target.value); syncSliders(); });
ui.springSlider.addEventListener('input', (e) => { veh.springK = Number(e.target.value); syncSliders(); });
ui.damperSlider.addEventListener('input', (e) => { veh.damperC = Number(e.target.value); syncSliders(); });
ui.heightSlider.addEventListener('input', (e) => { veh.restLength = Number(e.target.value); syncSliders(); });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) setAuto(false);
  if (k === 'g') setLowRange(!veh.lowRange);
  if (k === 'x') setDiffLock(!veh.diffLock);
  if (k === 'b') setSwayBar(!veh.swayBar);
  if (k === 'v') toggleWinch();
  if (k === 't') deployTractionBoards();
  if (k === 'h') setLights(!veh.lightsOn);
  if (k === 'c') cycleCamera();
  if (k === 'f') flipTruck();
  if (k === 'l') triggerLightning();
  if (k === 'r') resetAll();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

let simTime = 0;
function resetAll() {
  simTime = 0;
  craneActive = false; craneT = 0;
  towerBroken = false; lightningFlash = 0;
  cpIndex = 0; cpTimer = 0; cpComplete = false; cargoShakenScore = 100;
  positionCheckpoint();
  if (boltLines) { scene.remove(boltLines); boltLines = null; }
  buildWatchtowerPieces();
  teleportTruck(0, 24, 0);
  trackCtx.fillStyle = '#000000'; trackCtx.fillRect(0, 0, 512, 512); trackTex.needsUpdate = true;
  applyPreset('stock');
  setLowRange(false); setDiffLock(false); setLights(false);
  if (veh.boardsActive) deployTractionBoards();
  cargoItems.forEach((c) => { c.pos.copy(c.home); c.vel.set(0, 0, 0); c.mesh.position.copy(c.home); c.mesh.rotation.set(0, 0, 0); });
  setAuto(true);
}

const clock = new THREE.Clock();
const prevTruckPos = veh.pos.clone();
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();
const tmpUp = new THREE.Vector3(0, 1, 0);
const kickVec = new THREE.Vector3();
const camF = new THREE.Vector3(), camR = new THREE.Vector3(), camU = new THREE.Vector3();
const chaseCamPos = new THREE.Vector3();
const chaseLook = new THREE.Vector3();
let exhaustTimer = 0;
let frameCount = 0;

function stepPhysics(dt, stormFactor) {
  let throttle = 0, steerInput = 0, handbrake = !!keys[' '];
  if (keys['w'] || keys['arrowup']) throttle += 1;
  if (keys['s'] || keys['arrowdown']) throttle -= 1;
  if (keys['a'] || keys['arrowleft']) steerInput += 1;
  if (keys['d'] || keys['arrowright']) steerInput -= 1;

  if (autoDrive) {
    const targetZ = veh.pos.z - 6.0;
    const targetX = Math.sin(targetZ * 0.055) * 4.2;
    const desiredAngle = Math.atan2(veh.pos.x - targetX, veh.pos.z - targetZ);
    let diff = desiredAngle - veh.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steerInput = THREE.MathUtils.clamp(diff * 1.9, -1, 1);
    throttle = veh.pos.z > -59 ? 0.64 : 0.0;
    if (veh.pos.z <= -59 && veh.vel.length() < 1.2) {
      setAuto(false); craneActive = true; craneT = 0; craneStartPos.copy(veh.pos);
    }
  }

  veh.steerAngle = THREE.MathUtils.lerp(veh.steerAngle, steerInput * 0.48, Math.min(1, dt * 8));
  const fwdX = -Math.sin(veh.yaw), fwdZ = -Math.cos(veh.yaw);
  const rgtX = Math.cos(veh.yaw),  rgtZ = -Math.sin(veh.yaw);

  veh.prevVel.copy(veh.vel);

  const airedDown = (35 - veh.tirePSI) / 20;
  const psiCushionK = veh.springK * (0.86 + (1.0 - airedDown) * 0.18);
  const onBoards = veh.boardsActive && veh.pos.distanceTo(veh.boardsCenter) < 3.6;

  const substeps = 4;
  const subDt = dt / substeps;
  let hitBumpStop = false;
  let maxWaterDepth = 0;
  let avgSoftness = 0;

  for (let step = 0; step < substeps; step++) {
    tmpEuler.set(veh.pitch, veh.yaw, veh.roll, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);

    let totalFy = -veh.mass * 9.81;
    let torquePitch = 0;
    let torqueRoll = 0;
    let groundedCount = 0;

    for (let i = 0; i < 4; i++) {
      const w = wheels[i];
      tmpVec.set(w.lx, w.ly, w.lz).applyQuaternion(tmpQuat).add(veh.pos);
      const sample = sampleTerrain(tmpVec.x, tmpVec.z, simTime, stormFactor);
      w.waterDepth = sample.waterDepth;
      maxWaterDepth = Math.max(maxWaterDepth, sample.waterDepth);
      avgSoftness += sample.softness * 0.25;

      if (!onBoards && sample.softness > 0.55 && Math.abs(throttle) > 0.35 && airedDown < 0.45) {
        w.sink = Math.min(0.24, w.sink + subDt * 0.14 * (1.0 - airedDown));
      } else {
        w.sink = Math.max(0, w.sink - subDt * 0.35);
      }

      const effectiveGroundY = sample.y - w.sink + (onBoards ? 0.08 : 0);
      const dist = tmpVec.y - (effectiveGroundY + WHEEL_RADIUS);

      w.prevCompression = w.compression;
      if (dist < veh.restLength) {
        if (dist <= veh.minLength + 0.03 && w.compression - w.prevCompression > 0.008) hitBumpStop = true;
        const clampedDist = Math.max(veh.minLength, dist);
        w.currentLength = clampedDist;
        w.compression = veh.restLength - clampedDist;
        w.grounded = true;
        groundedCount++;
        w.worldContact.set(tmpVec.x, effectiveGroundY, tmpVec.z);

        const compVel = THREE.MathUtils.clamp((w.compression - w.prevCompression) / subDt, -6, 6);
        const bumpStopF = dist < veh.minLength + 0.08 ? (veh.minLength + 0.08 - dist) * 65000 : 0;
        w._force = Math.max(0, psiCushionK * w.compression + veh.damperC * compVel + bumpStopF);
        w.load = THREE.MathUtils.clamp(w._force / 6800, 0.08, 1.45);
      } else {
        w.currentLength = veh.restLength;
        w.compression = 0;
        w.grounded = false;
        w._force = 0;
        w.load = 0;
      }
    }

    const arbK = veh.swayBar ? (veh.lowRange ? veh.antiRollK * 0.6 : veh.antiRollK) : 0;
    if (arbK > 0) {
      const antiF = (wheels[0].compression - wheels[1].compression) * arbK;
      wheels[0]._force = Math.max(0, wheels[0]._force + antiF);
      wheels[1]._force = Math.max(0, wheels[1]._force - antiF);
      const antiR = (wheels[2].compression - wheels[3].compression) * arbK;
      wheels[2]._force = Math.max(0, wheels[2]._force + antiR);
      wheels[3]._force = Math.max(0, wheels[3]._force - antiR);
    }

    for (let i = 0; i < 4; i++) {
      const w = wheels[i];
      totalFy += w._force;
      torquePitch += -w.lz * w._force;
      torqueRoll  +=  w.lx * w._force;
    }

    const frontAxle = veh.diffLock ? (wheels[0].load + wheels[1].load) * 0.56 : Math.min(wheels[0].load, wheels[1].load) * 0.92;
    const rearAxle  = veh.diffLock ? (wheels[2].load + wheels[3].load) * 0.56 : Math.min(wheels[2].load, wheels[3].load) * 0.92;
    const sandGripFactor = onBoards ? 1.35 : (1.0 - (1.0 - airedDown) * avgSoftness * 0.28);

    const slopePull = -Math.sin(veh.pitch) * 9.81;
    const forwardSpeed = veh.vel.x * fwdX + veh.vel.z * fwdZ;
    const lateralSpeed = veh.vel.x * rgtX + veh.vel.z * rgtZ;

    if (maxWaterDepth > 0.05) {
      totalFy += maxWaterDepth * 3400;
      const waterDrag = 1.0 - Math.min(0.65, maxWaterDepth * 0.35) * subDt * 4.5;
      veh.vel.x *= waterDrag;
      veh.vel.z *= waterDrag;
    }

    if (groundedCount > 0) {
      const grip = groundedCount / 4;
      const driveTraction = THREE.MathUtils.clamp((frontAxle + rearAxle) * 0.58 * sandGripFactor, 0.05, 1.45);
      const maxSpd = veh.lowRange ? 9.2 : 24.5;
      const torquePower = veh.lowRange ? 32.5 : 15.8;

      let engineAccel = throttle * torquePower * driveTraction;
      if (Math.abs(forwardSpeed) > maxSpd && Math.sign(forwardSpeed) === Math.sign(throttle)) {
        engineAccel *= 0.08;
      }
      const sinkDrag = (wheels[0].sink + wheels[1].sink + wheels[2].sink + wheels[3].sink) * 2.4;
      const drag = -forwardSpeed * (handbrake ? 5.8 : (veh.lowRange ? 1.45 : 0.45) + sinkDrag);
      const latFriction = -lateralSpeed * (handbrake ? 2.0 : 7.0) * grip;

      veh.vel.x += (fwdX * (engineAccel + drag + slopePull) + rgtX * latFriction) * subDt;
      veh.vel.z += (fwdZ * (engineAccel + drag + slopePull) + rgtZ * latFriction) * subDt;

      torquePitch += engineAccel * 165;
      torqueRoll  += -lateralSpeed * 305;

      veh.yaw += (forwardSpeed / 3.05) * Math.tan(veh.steerAngle) * grip * subDt;
    }

    if (veh.winchActive && veh.winchAnchor) {
      tmpVec2.copy(veh.winchAnchor).sub(veh.pos);
      const distW = tmpVec2.length();
      if (distW < 2.6) {
        toggleWinch();
      } else {
        tmpVec2.normalize();
        veh.vel.addScaledVector(tmpVec2, 11.5 * subDt);
      }
    }

    veh.vel.y += (totalFy / veh.mass) * subDt;
    veh.vel.y *= Math.pow(0.96, subDt * 60);
    veh.pos.addScaledVector(veh.vel, subDt);

    veh.pitchVel += (torquePitch / veh.inertiaPitch) * subDt;
    veh.rollVel  += (torqueRoll / veh.inertiaRoll) * subDt;
    veh.pitchVel *= Math.pow(0.84, subDt * 60);
    veh.rollVel  *= Math.pow(0.82, subDt * 60);
    veh.pitch = THREE.MathUtils.clamp(veh.pitch + veh.pitchVel * subDt, -0.68, 0.68);
    veh.roll  = THREE.MathUtils.clamp(veh.roll + veh.rollVel * subDt, -0.66, 0.66);

    const centerGround = sampleTerrain(veh.pos.x, veh.pos.z, simTime, stormFactor).y;
    if (veh.pos.y < centerGround + 0.72) {
      veh.pos.y = centerGround + 0.72;
      if (veh.vel.y < -2.2) hitBumpStop = true;
      if (veh.vel.y < 0) veh.vel.y *= -0.15;
    }
  }

  veh.inWaterDepth = maxWaterDepth;
  if (hitBumpStop) {
    veh.camShake = Math.min(0.28, veh.camShake + 0.14);
    playThump(0.85);
  }

  const fwdSpd = veh.vel.x * fwdX + veh.vel.z * fwdZ;
  const latSpd = veh.vel.x * rgtX + veh.vel.z * rgtZ;
  const absSpd = Math.abs(fwdSpd);
  const kmh = absSpd * 3.6;

  const gearTops = veh.lowRange ? [6, 12, 18, 25, 34] : [18, 36, 56, 76, 98];
  let g = 1;
  for (let i = 0; i < 5; i++) { if (kmh > gearTops[i] * 0.85 && i < 4) g = i + 2; }
  veh.gear = fwdSpd < -0.5 ? 'R' : g;

  const gearTop = gearTops[(typeof veh.gear === 'number' ? veh.gear : 1) - 1];
  const targetRpm = 850 + (kmh / gearTop) * 3400 + Math.abs(throttle) * 1150;
  veh.rpm = THREE.MathUtils.lerp(veh.rpm, THREE.MathUtils.clamp(targetRpm, 820, 5400), Math.min(1, dt * 8));

  const heatDelta = (Math.abs(throttle) * (veh.lowRange ? 3.2 : 1.5) - (0.9 + stormFactor * 0.8 + (maxWaterDepth > 0.2 ? 2.5 : 0))) * dt;
  veh.engineTemp = THREE.MathUtils.clamp(veh.engineTemp + heatDelta, 78, 114);

  const braking = handbrake || (throttle < -0.1 && fwdSpd > 0.5);
  brakeLightMat.emissiveIntensity = braking ? 3.2 : 0.6;
  revLightMat.emissiveIntensity = fwdSpd < -0.35 ? 2.8 : 0.0;

  let maxSlip = 0;
  for (const [iA, iB] of [[0, 1], [2, 3]]) {
    const wA = wheels[iA], wB = wheels[iB];
    for (const [w, mate] of [[wA, wB], [wB, wA]]) {
      let slip = 0;
      if (handbrake && !w.isFront && absSpd > 0.8) {
        slip = 0.92;
      } else if (!veh.diffLock && Math.abs(throttle) > 0.1 && w.load < mate.load * 0.55) {
        slip = THREE.MathUtils.clamp(Math.abs(throttle) * (1.0 - w.load / Math.max(0.25, mate.load)), 0.35, 1.0);
      } else {
        const torqueSlip = (Math.abs(throttle) > 0.55 && w.grounded) ? (veh.lowRange ? 0.22 : 0.15) / Math.max(0.4, w.load) : 0;
        const driftSlip = THREE.MathUtils.clamp(Math.abs(latSpd) / 6.5, 0, 0.85);
        slip = THREE.MathUtils.clamp(torqueSlip + driftSlip, 0, 1.0);
      }
      w.slip = THREE.MathUtils.lerp(w.slip, slip, Math.min(1, dt * 12));
      maxSlip = Math.max(maxSlip, w.slip);

      if (handbrake && !w.isFront) {
        // locked
      } else if (!veh.diffLock && w.slip > 0.45 && Math.abs(throttle) > 0.1) {
        w.spin -= throttle * (16.0 + (veh.lowRange ? 10.0 : 4.0)) * dt;
      } else {
        w.spin -= (fwdSpd / WHEEL_RADIUS) * dt;
      }

      if (w.grounded) {
        const rearBoost = w.isFront ? 0.65 : 1.35;
        const intensity = (absSpd * 0.085 + w.slip * 1.15) * rearBoost;
        if (intensity > 0.16 && Math.random() < Math.min(1, intensity)) {
          kickVec.set(
            -fwdX * (absSpd * 0.35 + w.slip * 2.2) + (Math.random() - 0.5) * 1.4,
            0.85 + Math.random() * 1.4 * intensity,
            -fwdZ * (absSpd * 0.35 + w.slip * 2.2) + (Math.random() - 0.5) * 1.4
          );
          if (w.waterDepth > 0.08) {
            spawnFX(w.worldContact, kickVec.multiplyScalar(1.15), 0.78, 0.90, 0.98, 0.55 + intensity * 0.45, 0.55, 0.65, 6.5);
          } else {
            spawnFX(w.worldContact, kickVec, 0.84, 0.68, 0.46, 0.7 + intensity * 0.6, 0.85, 0.52, 0.2);
          }
        }
      }
    }
  }

  exhaustTimer += dt * (1.5 + Math.abs(throttle) * 5.0);
  if (exhaustTimer > 0.24) {
    exhaustTimer = 0;
    exhaustTip.getWorldPosition(tmpVec);
    kickVec.set(-fwdX * 1.6 + (Math.random() - 0.5) * 0.4, 0.65, -fwdZ * 1.6 + (Math.random() - 0.5) * 0.4);
    const dark = Math.abs(throttle) > 0.6 ? 0.25 : 0.52;
    spawnFX(tmpVec, kickVec, dark, dark, dark + 0.02, 0.38, 0.65, 0.34, -0.4);
  }

  const accelWorld = veh.vel.clone().sub(veh.prevVel).divideScalar(Math.max(0.008, dt));
  const invQuat = tmpQuat.clone().invert();
  const accelLocal = accelWorld.applyQuaternion(invQuat);
  const gravLocal = new THREE.Vector3(0, -9.81, 0).applyQuaternion(invQuat);

  for (const c of cargoItems) {
    if (veh.cargoStrapped) {
      c.pos.lerp(c.home, Math.min(1, dt * 10));
      c.vel.set(0, 0, 0);
      c.mesh.rotation.set(0, 0, 0);
    } else {
      c.vel.x += (gravLocal.x - accelLocal.x * 0.42) * dt;
      c.vel.y += (gravLocal.y - accelLocal.y * 0.42) * dt;
      c.vel.z += (gravLocal.z - accelLocal.z * 0.42) * dt;
      c.vel.multiplyScalar(0.94);
      c.pos.addScaledVector(c.vel, dt);

      const floorY = 0.34 + c.half[1];
      if (c.pos.y < floorY) {
        if (c.vel.y < -1.8) cargoShakenScore = Math.max(0, cargoShakenScore - 1.5);
        c.pos.y = floorY; c.vel.y *= -0.25; c.vel.x *= 0.82; c.vel.z *= 0.82;
      }
      const maxX = 0.82 - c.half[0];
      if (c.pos.x < -maxX) { c.pos.x = -maxX; c.vel.x *= -0.35; }
      if (c.pos.x >  maxX) { c.pos.x =  maxX; c.vel.x *= -0.35; }
      const minZ = 0.96 + c.half[2], maxZ = 2.46 - c.half[2];
      if (c.pos.z < minZ) { c.pos.z = minZ; c.vel.z *= -0.35; }
      if (c.pos.z > maxZ) { c.pos.z = maxZ; c.vel.z *= -0.35; }

      c.mesh.rotation.z = THREE.MathUtils.clamp(-c.vel.x * 0.08, -0.35, 0.35);
      c.mesh.rotation.x = THREE.MathUtils.clamp(c.vel.z * 0.08, -0.35, 0.35);
    }
    c.mesh.position.copy(c.pos);
  }

  trackCtx.fillStyle = 'rgba(0,0,0,0.004)';
  trackCtx.fillRect(0, 0, 512, 512);
  for (const w of wheels) {
    if (w.grounded && w.waterDepth < 0.08) {
      trackCtx.fillStyle = w.slip > 0.45 ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.32)';
      const u = ((w.worldContact.x / WORLD_SIZE) + 0.5) * 512;
      const v = ((w.worldContact.z / WORLD_SIZE) + 0.5) * 512;
      trackCtx.beginPath();
      trackCtx.arc(u, v, w.slip > 0.45 ? 2.8 : 2.1, 0, Math.PI * 2);
      trackCtx.fill();
    }
  }
  trackTex.needsUpdate = true;

  ui.speedBadge.textContent = `${Math.round(kmh)} km/h · G${veh.gear} · ${veh.lowRange ? '4L' : '4H'}`;
  ui.rpmTxt.textContent = Math.round(veh.rpm);
  ui.rpmBar.style.width = `${Math.round((veh.rpm / 5500) * 100)}%`;
  ui.tempTxt.textContent = `${Math.round(veh.engineTemp)}°C`;
  ui.tempBar.style.width = `${Math.round(((veh.engineTemp - 65) / 55) * 100)}%`;

  if (!cpComplete && cpIndex < checkpoints.length) {
    cpTimer += dt;
    const cp = checkpoints[cpIndex];
    if (Math.hypot(veh.pos.x - cp.x, veh.pos.z - cp.z) < 4.5) {
      cpIndex++;
      playChime();
      if (cpIndex >= checkpoints.length) cpComplete = true;
      positionCheckpoint();
    }
  }
  const mins = String(Math.floor(cpTimer / 60)).padStart(2, '0');
  const secs = String(Math.floor(cpTimer % 60)).padStart(2, '0');
  if (cpComplete) {
    ui.missionBadge.innerHTML = `<strong>اكتمل التحدي!</strong> ${mins}:${secs} · الحمولة ${Math.round(cargoShakenScore)}%`;
  } else {
    ui.missionBadge.innerHTML = `<strong>التحدي:</strong> ${checkpoints[cpIndex].label} (${cpIndex + 1}/5) · ${mins}:${secs}`;
  }

  if (!craneActive && Math.hypot(veh.pos.x, veh.pos.z + 62) < 4.5 && absSpd < 1.5) {
    craneActive = true; craneT = 0; craneStartPos.copy(veh.pos);
  }

  updateAudio(stormFactor, Math.abs(throttle));
  return maxSlip;
}

function updateMechanicalVisuals() {
  const maxTravel = Math.max(0.01, veh.restLength - veh.minLength);
  const airedDown = (35 - veh.tirePSI) / 20;

  for (const w of wheels) {
    w.steerPivot.position.y = w.ly - w.currentLength;
    w.steerPivot.rotation.y = w.isFront ? veh.steerAngle : 0;
    w.spinMesh.rotation.x = w.spin;
    w.tire.scale.set(1.0 + airedDown * 0.10, 1.0 - airedDown * 0.04, 1.0 - airedDown * 0.04);

    const springLen = Math.max(0.24, w.currentLength + 0.14);
    w.springMesh.scale.set(1, springLen, 1);
    const armAngle = Math.atan2(w.steerPivot.position.y - (w.ly - 0.05), 0.68);
    w.controlArm.rotation.z = w.lx > 0 ? armAngle : -armAngle;

    const pct = Math.round(THREE.MathUtils.clamp(w.compression / maxTravel, 0, 1) * 100);
    w.barEl.style.height = `${pct}%`;

    const slipPct = Math.round(w.slip * 100);
    w.slipEl.textContent = `${slipPct}%`;
    w.dotEl.style.background = !w.grounded ? '#e74c3c' : (slipPct > 55 ? '#e74c3c' : (slipPct > 22 ? '#f1c40f' : '#2ecc71'));
  }

  const fyL = wheels[0].steerPivot.position.y, fyR = wheels[1].steerPivot.position.y;
  frontAxleMesh.position.set(0, (fyL + fyR) * 0.5, -1.56);
  frontAxleMesh.rotation.z = Math.atan2(fyR - fyL, 2.12);

  const ryL = wheels[2].steerPivot.position.y, ryR = wheels[3].steerPivot.position.y;
  rearAxleMesh.position.set(0, (ryL + ryR) * 0.5, 1.62);
  rearAxleMesh.rotation.z = Math.atan2(ryR - ryL, 2.12);

  const tCase = new THREE.Vector3(0, -0.02, 0.0);
  const orientShaft = (mesh, target, spinVal) => {
    const dir = target.clone().sub(tCase);
    const len = dir.length();
    mesh.position.copy(tCase).addScaledVector(dir, 0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(tmpUp, dir.normalize());
    mesh.rotateY(spinVal * 2.5);
  };
  orientShaft(frontDriveShaft, frontAxleMesh.position, wheels[0].spin);
  orientShaft(rearDriveShaft, rearAxleMesh.position, wheels[2].spin);

  steeringWheel.rotation.z = veh.steerAngle * 2.6;

  if (veh.winchActive && veh.winchAnchor) {
    winchDrum.getWorldPosition(tmpVec);
    const posArr = winchLine.geometry.attributes.position;
    posArr.setXYZ(0, tmpVec.x, tmpVec.y, tmpVec.z);
    posArr.setXYZ(1, veh.winchAnchor.x, veh.winchAnchor.y, veh.winchAnchor.z);
    posArr.needsUpdate = true;
  }
}

function updateCamera(dt) {
  veh.camShake = Math.max(0, veh.camShake - dt * 1.4);
  const sx = (Math.random() - 0.5) * veh.camShake;
  const sy = (Math.random() - 0.5) * veh.camShake;

  if (camMode === 0) {
    const deltaPos = veh.pos.clone().sub(prevTruckPos);
    camera.position.add(deltaPos);
    controls.target.add(deltaPos);
    controls.update();
  } else if (camMode === 1) {
    const fwdX = -Math.sin(veh.yaw), fwdZ = -Math.cos(veh.yaw);
    const spdBoost = THREE.MathUtils.clamp(veh.vel.length() * 0.14, 0, 2.4);
    chaseCamPos.set(
      veh.pos.x - fwdX * (8.2 + spdBoost),
      veh.pos.y + 3.4 - veh.pitch * 1.8,
      veh.pos.z - fwdZ * (8.2 + spdBoost)
    );
    camera.position.lerp(chaseCamPos, Math.min(1, dt * 6.5));
    chaseLook.set(veh.pos.x + fwdX * 4.5, veh.pos.y + 1.1, veh.pos.z + fwdZ * 4.5);
    camera.lookAt(chaseLook);
  } else if (camMode === 2) {
    tmpEuler.set(0, veh.yaw, 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    chaseCamPos.set(-3.15, 0.08, -0.35).applyQuaternion(tmpQuat).add(veh.pos);
    const minCamY = sampleTerrain(chaseCamPos.x, chaseCamPos.z, simTime, 0).y + 0.35;
    chaseCamPos.y = Math.max(chaseCamPos.y, minCamY);
    camera.position.lerp(chaseCamPos, Math.min(1, dt * 14));
    chaseLook.set(-0.55, -0.25, -1.48).applyQuaternion(tmpQuat).add(veh.pos);
    camera.lookAt(chaseLook);
  } else if (camMode === 3) {
    tmpEuler.set(veh.pitch, veh.yaw, veh.roll, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    chaseCamPos.set(-0.42, 1.32, 0.05).applyQuaternion(tmpQuat).add(veh.pos);
    camera.position.copy(chaseCamPos);
    chaseLook.set(-0.42, 1.10, -10.0).applyQuaternion(tmpQuat).add(veh.pos);
    camera.lookAt(chaseLook);
  }

  if (veh.camShake > 0.005) {
    camera.position.x += sx;
    camera.position.y += sy;
  }
}

let autoStormLightsDone = false;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.045);
  simTime += dt;
  frameCount++;

  const stormFactor = THREE.MathUtils.clamp((simTime - 8) / 20, 0, 1);
  if (stormFactor > 0.55 && !autoStormLightsDone) {
    autoStormLightsDone = true;
    setLights(true);
  }

  lightningFlash = Math.max(0, lightningFlash - dt * 1.35);
  lightningLight.intensity = lightningFlash * 17;
  if (boltLines && lightningFlash < 0.03) { scene.remove(boltLines); boltLines = null; }

  sunLight.intensity = THREE.MathUtils.lerp(2.7, 0.52, stormFactor) + lightningFlash * 2.2;
  hemiLight.intensity = THREE.MathUtils.lerp(0.88, 0.28, stormFactor) + lightningFlash * 0.5;
  scene.fog.color.lerpColors(new THREE.Color(0xd8ba8c), new THREE.Color(0x2e2d2e), stormFactor);
  truckBodyMat.roughness = THREE.MathUtils.lerp(0.40, 0.13, stormFactor);
  rockMat.roughness = THREE.MathUtils.lerp(0.85, 0.26, stormFactor);
  woodMat.roughness = THREE.MathUtils.lerp(0.78, 0.24, stormFactor);
  terrainMat.roughness = THREE.MathUtils.lerp(0.90, 0.34, stormFactor);

  terrainUniforms.uTime.value = simTime;
  terrainUniforms.uStorm.value = stormFactor;
  terrainUniforms.uLightning.value = lightningFlash;
  oasisUniforms.uTime.value = simTime;
  oasisUniforms.uStorm.value = stormFactor;
  oasisUniforms.uLightning.value = lightningFlash;
  oasisUniforms.uTruckPos.value.copy(veh.pos);
  rainUniforms.uTime.value = simTime;
  rainUniforms.uStrength.value = stormFactor;
  rainUniforms.uFocus.value.copy(veh.pos);
  fxUniforms.uStorm.value = stormFactor;
  fxUniforms.uLightning.value = lightningFlash;

  prevTruckPos.copy(veh.pos);

  if (!craneActive) {
    const maxSlip = stepPhysics(dt, stormFactor);
    const wTxt = stormFactor < 0.2 ? 'صحو' : (stormFactor < 0.85 ? 'عاصفة مقتربة' : 'عاصفة');
    const extra = veh.inWaterDepth > 0.25
      ? 'عبور الواحة (الشنوركل يعمل)'
      : (maxSlip > 0.55 ? (veh.diffLock ? 'انزلاق عالٍ (مغلق)' : 'انزلاق! فعّل الدفرنس') : 'تماسك ممتاز');
    ui.telemetry.textContent = `الطقس: ${wTxt} · ${extra}`;
  } else {
    craneT = Math.min(1, craneT + dt * 0.14);
    const grabWorld = craneStartPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const liftWorld = new THREE.Vector3(-5.2, outpostY + 6.4, -62);
    const dropWorld = new THREE.Vector3(-10.5, outpostY + 2.55, -62);
    const targetW = new THREE.Vector3();

    if (craneT < 0.28) {
      const u = craneT / 0.28;
      targetW.lerpVectors(new THREE.Vector3(0, outpostY + 5.6, -62), grabWorld, u);
      jawL.position.x = THREE.MathUtils.lerp(-1.25, -0.92, u);
      jawR.position.x = THREE.MathUtils.lerp(1.25, 0.92, u);
    } else if (craneT < 0.64) {
      const u = (craneT - 0.28) / 0.36;
      targetW.lerpVectors(grabWorld, liftWorld, u);
      veh.pos.copy(targetW).add(new THREE.Vector3(0, -1.55, 0));
      veh.pitch *= 0.92; veh.roll *= 0.92;
      for (const w of wheels) { w.currentLength = THREE.MathUtils.lerp(w.currentLength, veh.restLength, 0.15); w.compression = 0; w.grounded = false; w.slip = 0; }
    } else {
      const u = (craneT - 0.64) / 0.36;
      targetW.lerpVectors(liftWorld, dropWorld, u);
      veh.pos.copy(targetW).add(new THREE.Vector3(0, -1.55, 0));
      if (u > 0.85) {
        jawL.position.x = THREE.MathUtils.lerp(-0.92, -1.35, (u - 0.85) / 0.15);
        jawR.position.x = THREE.MathUtils.lerp(0.92, 1.35, (u - 0.85) / 0.15);
      }
    }
    solveFABRIK(craneBase.worldToLocal(targetW.clone()));
    ui.telemetry.textContent = `رافعة FABRIK تنقل الشاص (${Math.round(craneT * 100)}%)`;
  }

  updateFX(dt, stormFactor);

  truckRoot.position.copy(veh.pos);
  tmpEuler.set(veh.pitch, veh.yaw, veh.roll, 'YXZ');
  truckRoot.quaternion.setFromEuler(tmpEuler);
  updateMechanicalVisuals();
  updateCamera(dt);

  if (cpGroup.visible) cpRing.rotation.y += dt * 1.4;

  sunLight.position.copy(veh.pos).addScaledVector(sunDirBase, 55);
  sunLight.target.position.copy(veh.pos);

  const windPush = 0.025 + stormFactor * 0.045 + veh.vel.length() * 0.004;
  for (let i = 0; i < fPos.count; i++) {
    const ix = i % (fSegX + 1), iy = Math.floor(i / (fSegX + 1));
    if (ix === 0) {
      fPos.setXYZ(i, -0.80, 3.28 - (iy / fSegY) * 0.56, 0.62);
      continue;
    }
    const x = fPos.getX(i), y = fPos.getY(i), z = fPos.getZ(i);
    const vx = (x - fPrev[i * 3]) * 0.94;
    const vy = (y - fPrev[i * 3 + 1]) * 0.94;
    const vz = (z - fPrev[i * 3 + 2]) * 0.94;
    fPrev[i * 3] = x; fPrev[i * 3 + 1] = y; fPrev[i * 3 + 2] = z;
    const flutter = Math.sin(simTime * 10.0 + ix * 0.85 + iy * 0.5) * (0.012 + stormFactor * 0.02);
    fPos.setXYZ(i, x + vx + flutter, y + vy - 0.0025, Math.min(0.62 + (ix / fSegX) * 1.18, z + vz + windPush));
  }
  fPos.needsUpdate = true;
  flagGeo.computeVertexNormals();

  if (towerBroken) {
    for (const piece of towerPieces) {
      piece.userData.vel.y -= 9.81 * dt;
      piece.position.addScaledVector(piece.userData.vel, dt);
      piece.rotation.x += piece.userData.rotVel.x * dt;
      piece.rotation.y += piece.userData.rotVel.y * dt;
      piece.rotation.z += piece.userData.rotVel.z * dt;
      const floorY = sampleTerrain(piece.position.x, piece.position.z, simTime, stormFactor).y + 0.16;
      if (piece.position.y < floorY) {
        piece.position.y = floorY;
        piece.userData.vel.y *= -0.32;
        piece.userData.vel.x *= 0.84;
        piece.userData.vel.z *= 0.84;
        piece.userData.rotVel.multiplyScalar(0.82);
      }
    }
  }

  // Update 2D dashboard instruments every 2 frames on mobile to save CPU
  if (!isMobile || frameCount % 2 === 0) {
    drawClinometer();
    drawMiniMap();
  }

  camera.getWorldDirection(camF);
  camR.set(1, 0, 0).applyQuaternion(camera.quaternion);
  camU.set(0, 1, 0).applyQuaternion(camera.quaternion);
  cloudUniforms.uTime.value = simTime;
  cloudUniforms.uStorm.value = stormFactor;
  cloudUniforms.uLightning.value = lightningFlash;
  cloudUniforms.uCamForward.value.copy(camF);
  cloudUniforms.uCamRight.value.copy(camR);
  cloudUniforms.uCamUp.value.copy(camU);

  renderer.setRenderTarget(cloudRT);
  renderer.render(cloudScene, cloudCam);
  renderer.setRenderTarget(null);

  renderer.render(scene, camera);

  // Hide splash loader after first rendered frame
  if (frameCount === 2) {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  cloudUniforms.uAspect.value = camera.aspect;
  renderer.setSize(window.innerWidth, window.innerHeight);
  cloudRT.setSize(
    Math.max(2, Math.floor(window.innerWidth * cloudScale)),
    Math.max(2, Math.floor(window.innerHeight * cloudScale))
  );
});

syncSliders();
animate();
