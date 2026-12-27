import * as THREE from "three";

// === حماية الأرقام والـ AudioParam من قيم NaN ===
function safeNum(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

if (typeof AudioParam !== "undefined" && AudioParam.prototype.setTargetAtTime) {
  const origSetTarget = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (target, startTime, tc) {
    const t = Number.isFinite(target) ? target : 0;
    const s = Number.isFinite(startTime) && startTime >= 0 ? startTime : 0;
    const c = Number.isFinite(tc) && tc > 0 ? tc : 0.02;
    return origSetTarget.call(this, t, s, c);
  };
}

const dbgBox = document.getElementById("dbg-box");
function showError(msg) {
  if (!dbgBox) return;
  dbgBox.style.display = "block";
  dbgBox.textContent = String(msg || "خطأ غير معروف");
}
window.addEventListener("error", (e) => showError("خطأ: " + (e.message || "")));
window.addEventListener("unhandledrejection", (e) =>
  showError("وعد: " + String(e.reason || ""))
);

// === عناصر الواجهة ===
const root = document.getElementById("game-root") || document.body;
const speedPill = document.getElementById("speed-pill");
const challengePill = document.getElementById("challenge-pill");
const tiltLabel = document.getElementById("tilt-label");
const btnDriveMode = document.getElementById("btn-drive-mode");
const btnDiff = document.getElementById("btn-diff");
const btnCamera = document.getElementById("btn-camera");
const btnAudio = document.getElementById("btn-audio");
const btnReset = document.getElementById("btn-reset");

const radarCanvas = document.getElementById("radar");
const radarCtx = radarCanvas ? radarCanvas.getContext("2d") : null;
const tiltCanvas = document.getElementById("inclinometer");
const tiltCtx = tiltCanvas ? tiltCanvas.getContext("2d") : null;

// === إعداد المشهد ثلاثي الأبعاد ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcc29e);
scene.fog = new THREE.FogExp2(0xdcc29e, 0.0038);

const initW = Math.max(1, window.innerWidth || 1);
const initH = Math.max(1, window.innerHeight || 1);

const camera = new THREE.PerspectiveCamera(62, initW / initH, 0.5, 900);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setSize(initW, initH);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.appendChild(renderer.domElement);

renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  showError("فُقد سياق WebGL (webglcontextlost)");
});

// === الإضاءة ===
const hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x8b6b43, 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff2d6, 1.45);
sunLight.position.set(80, 110, 60);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -80;
sunLight.shadow.camera.right = 80;
sunLight.shadow.camera.top = 80;
sunLight.shadow.camera.bottom = -80;
scene.add(sunLight);

// === دالة ارتفاع الكثبان الرملية ===
function getTerrainHeight(x, z) {
  const sx = safeNum(x, 0);
  const sz = safeNum(z, 0);
  const d1 = Math.sin(sx * 0.022) * Math.cos(sz * 0.018) * 6.5;
  const d2 = Math.sin((sx + sz) * 0.011) * 9.5;
  const ridge = Math.exp(-Math.pow((sx - 22) * 0.026, 2)) * 11;
  return safeNum(d1 + d2 + ridge, 0);
}

// === أرضية الكثبان ===
const TERRAIN_SIZE = 720;
const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 120, 120);
terrainGeo.rotateX(-Math.PI / 2);
const posAttr = terrainGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  posAttr.setY(i, getTerrainHeight(x, z));
}
terrainGeo.computeVertexNormals();

const terrain = new THREE.Mesh(
  terrainGeo,
  new THREE.MeshStandardMaterial({
    color: 0xc99c62,
    roughness: 0.94,
    metalness: 0.03,
  })
);
terrain.receiveShadow = true;
scene.add(terrain);

// === نقاط التحدي (5 بوابات) ===
const checkpoints = [
  new THREE.Vector2(0, 55),
  new THREE.Vector2(28, 120),
  new THREE.Vector2(-24, 185),
  new THREE.Vector2(42, 245),
  new THREE.Vector2(0, 310),
];

const checkpointMeshes = checkpoints.map((pt, i) => {
  const y = getTerrainHeight(pt.x, pt.y);
  const mat = new THREE.MeshStandardMaterial({
    color: i === 0 ? 0x22c55e : 0xf59e0b,
    emissive: i === 0 ? 0x14532d : 0x78350f,
    roughness: 0.35,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.48, 10, 28), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(pt.x, y + 3.2, pt.y);
  scene.add(ring);

  // علم إرشادي بسيط فوق كل بوابة
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  pole.position.set(pt.x, y + 6, pt.y);
  scene.add(pole);
  return ring;
});

// === بناء سيارة تويوتا شاص LC70 مبسطة ===
const car = new THREE.Group();

const paintMat = new THREE.MeshStandardMaterial({
  color: 0xe8e4dc,
  roughness: 0.38,
  metalness: 0.22,
});
const bedMat = new THREE.MeshStandardMaterial({
  color: 0xd6d1c7,
  roughness: 0.55,
  metalness: 0.18,
});
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x1e293b,
  roughness: 0.15,
  metalness: 0.75,
});
const tireMat = new THREE.MeshStandardMaterial({
  color: 0x1f2937,
  roughness: 0.85,
});
const rimMat = new THREE.MeshStandardMaterial({
  color: 0xcbd5e1,
  roughness: 0.35,
  metalness: 0.65,
});

// الكابينة والغطاء والصندوق الخلفي
const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 5.8), tireMat);
chassis.position.set(0, 0.95, 0.2);
chassis.castShadow = true;
car.add(chassis);

const hood = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.9, 1.7), paintMat);
hood.position.set(0, 1.48, 2.35);
hood.castShadow = true;
car.add(hood);

const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.45, 2.0), paintMat);
cabin.position.set(0, 1.9, 0.65);
cabin.castShadow = true;
car.add(cabin);

const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.68, 0.12), glassMat);
windshield.position.set(0, 2.18, 1.66);
windshield.rotation.x = -0.18;
car.add(windshield);

const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.88, 2.55), bedMat);
bed.position.set(0, 1.45, -1.65);
bed.castShadow = true;
car.add(bed);

// أنوار أمامية
const lampMat = new THREE.MeshStandardMaterial({
  color: 0xfef9c3,
  emissive: 0xfef08a,
  emissiveIntensity: 0.7,
});
const lampGeo = new THREE.BoxGeometry(0.42, 0.24, 0.12);
const lampL = new THREE.Mesh(lampGeo, lampMat);
lampL.position.set(-0.78, 1.45, 3.21);
const lampR = lampL.clone();
lampR.position.x = 0.78;
car.add(lampL, lampR);

// العجلات الأربع
const wheelGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.56, 18);
wheelGeo.rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.59, 12);
rimGeo.rotateZ(Math.PI / 2);

const wheelCoords = [
  [-1.25, 0.72, 2.15],
  [1.25, 0.72, 2.15],
  [-1.25, 0.72, -1.85],
  [1.25, 0.72, -1.85],
];
const wheels = wheelCoords.map(([wx, wy, wz]) => {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(wheelGeo, tireMat);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  tire.castShadow = true;
  wg.add(tire, rim);
  wg.position.set(wx, wy, wz);
  car.add(wg);
  return wg;
});

scene.add(car);

// === حالة اللعبة ===
const state = {
  speed: 0,
  heading: 0,
  steer: 0,
  throttle: false,
  brake: false,
  handbrake: false,
  left: false,
  right: false,
  gear: 1,
  driveMode: "4H", // 4H | 4L
  diffLock: false,
  camMode: 0, // 0 مطاردة | 1 قريبة | 2 علوية
  audioOn: false,
  cpIndex: 0,
  elapsed: 0,
};

const camLabels = ["مطاردة", "قريبة", "علوية"];

function resetCar() {
  state.speed = 0;
  state.heading = 0;
  state.steer = 0;
  state.cpIndex = 0;
  state.elapsed = 0;
  const startY = getTerrainHeight(0, 0);
  car.position.set(0, startY + 0.12, 0);
  car.rotation.set(0, 0, 0);
  checkpointMeshes.forEach((m, i) => {
    m.material.color.setHex(i === 0 ? 0x22c55e : 0xf59e0b);
    m.material.emissive.setHex(i === 0 ? 0x14532d : 0x78350f);
  });
}
resetCar();

// === صوت محرك بسيط وآمن (Web Audio API) ===
let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function ensureAudio() {
  if (audioCtx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();
  engineOsc = audioCtx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 55;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 260;

  engineGain = audioCtx.createGain();
  engineGain.gain.value = 0.0;

  engineOsc.connect(filter);
  filter.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
}

function updateAudio() {
  if (!audioCtx || !engineOsc || !engineGain) return;
  const now = safeNum(audioCtx.currentTime, 0);
  if (!state.audioOn) {
    engineGain.gain.setTargetAtTime(0, now, 0.05);
    return;
  }
  const speedAbs = Math.abs(safeNum(state.speed, 0));
  const freq = THREE.MathUtils.clamp(52 + speedAbs * 5.2, 45, 220);
  const gain = THREE.MathUtils.clamp(0.03 + (speedAbs / 34) * 0.08, 0.025, 0.12);
  engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
  engineGain.gain.setTargetAtTime(gain, now, 0.08);
}

// === ربط أزرار اللمس ولوحة المفاتيح ===
function bindHold(id, prop) {
  const el = document.getElementById(id);
  if (!el) return;
  const on = (e) => {
    e.preventDefault();
    state[prop] = true;
    el.classList.add("pressed");
  };
  const off = () => {
    state[prop] = false;
    el.classList.remove("pressed");
  };
  el.addEventListener("pointerdown", on, { passive: false });
  el.addEventListener("pointerup", off);
  el.addEventListener("pointerleave", off);
  el.addEventListener("pointercancel", off);
}

bindHold("btn-throttle", "throttle");
bindHold("btn-brake", "brake");
bindHold("btn-handbrake", "handbrake");
bindHold("btn-left", "left");
bindHold("btn-right", "right");

if (btnDriveMode) {
  btnDriveMode.addEventListener("click", () => {
    state.driveMode = state.driveMode === "4H" ? "4L" : "4H";
    btnDriveMode.textContent = state.driveMode;
    btnDriveMode.classList.toggle("active", state.driveMode === "4H");
  });
}

if (btnDiff) {
  btnDiff.addEventListener("click", () => {
    state.diffLock = !state.diffLock;
    btnDiff.classList.toggle("active", state.diffLock);
  });
}

if (btnCamera) {
  btnCamera.addEventListener("click", () => {
    state.camMode = (state.camMode + 1) % camLabels.length;
    btnCamera.textContent = `الكاميرا: ${camLabels[state.camMode]}`;
  });
}

if (btnAudio) {
  btnAudio.addEventListener("click", () => {
    state.audioOn = !state.audioOn;
    try {
      ensureAudio();
      if (audioCtx && audioCtx.state === "suspended" && state.audioOn) {
        audioCtx.resume();
      }
    } catch (err) {
      showError("تعذر تشغيل الصوت: " + String(err));
    }
    btnAudio.textContent = state.audioOn ? "الصوت: مفعّل" : "الصوت: صامت";
    btnAudio.classList.toggle("active", state.audioOn);
  });
}

if (btnReset) {
  btnReset.addEventListener("click", resetCar);
}

const keys = new Set();
window.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase()));
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

// === رسم مؤشر الميلان والرادار ===
function drawInclinometer(pitchDeg, rollDeg) {
  if (!tiltCtx || !tiltCanvas) return;
  const w = tiltCanvas.width;
  const h = tiltCanvas.height;
  const cx = w / 2;
  const cy = h / 2;

  tiltCtx.clearRect(0, 0, w, h);
  tiltCtx.fillStyle = "#111827";
  tiltCtx.fillRect(0, 0, w, h);

  // خط الأفق
  tiltCtx.save();
  tiltCtx.translate(cx, cy);
  tiltCtx.rotate(THREE.MathUtils.degToRad(safeNum(-rollDeg)));
  const pitchOffset = THREE.MathUtils.clamp(safeNum(pitchDeg), -35, 35) * 0.7;
  tiltCtx.fillStyle = "#5c4028";
  tiltCtx.fillRect(-w, pitchOffset, w * 2, h);
  tiltCtx.strokeStyle = "#f59e0b";
  tiltCtx.lineWidth = 2;
  tiltCtx.beginPath();
  tiltCtx.moveTo(-w * 0.45, pitchOffset);
  tiltCtx.lineTo(w * 0.45, pitchOffset);
  tiltCtx.stroke();
  tiltCtx.restore();

  // رمز السيارة بالمنتصف
  tiltCtx.fillStyle = "#f8fafc";
  tiltCtx.fillRect(cx - 11, cy - 5, 22, 10);
  tiltCtx.fillRect(cx - 7, cy - 11, 14, 7);

  if (tiltLabel) {
    tiltLabel.textContent = `${safeNum(pitchDeg).toFixed(0)}° | ${safeNum(rollDeg).toFixed(0)}°`;
  }
}

function drawRadar() {
  if (!radarCtx || !radarCanvas) return;
  const w = radarCanvas.width;
  const h = radarCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 0.28;

  radarCtx.clearRect(0, 0, w, h);
  radarCtx.fillStyle = "#0f172a";
  radarCtx.fillRect(0, 0, w, h);

  // دوائر المسافة
  radarCtx.strokeStyle = "rgba(148,163,184,0.22)";
  radarCtx.lineWidth = 1;
  radarCtx.beginPath();
  radarCtx.arc(cx, cy, 24, 0, Math.PI * 2);
  radarCtx.arc(cx, cy, 42, 0, Math.PI * 2);
  radarCtx.stroke();

  // رسم نقاط التحدي نسبة لموقع السيارة
  checkpoints.forEach((pt, i) => {
    const dx = (pt.x - car.position.x) * scale;
    const dz = (pt.y - car.position.z) * scale;
    const rx = THREE.MathUtils.clamp(cx + dx, 8, w - 8);
    const ry = THREE.MathUtils.clamp(cy - dz, 8, h - 8);
    radarCtx.fillStyle = i === state.cpIndex ? "#22c55e" : "#f59e0b";
    radarCtx.beginPath();
    radarCtx.arc(rx, ry, i === state.cpIndex ? 5 : 3.5, 0, Math.PI * 2);
    radarCtx.fill();
  });

  // سهم السيارة في المنتصف
  radarCtx.save();
  radarCtx.translate(cx, cy);
  radarCtx.rotate(safeNum(state.heading));
  radarCtx.fillStyle = "#38bdf8";
  radarCtx.beginPath();
  radarCtx.moveTo(0, -7);
  radarCtx.lineTo(-5, 6);
  radarCtx.lineTo(5, 6);
  radarCtx.closePath();
  radarCtx.fill();
  radarCtx.restore();
}

// === حلقة التحديث والرسم ===
let lastTime = performance.now();
const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);

  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = THREE.MathUtils.clamp(safeNum(rawDt, 0.016), 0.001, 0.05);
  state.elapsed += dt;

  const throttle = state.throttle || keys.has("w") || keys.has("arrowup");
  const brake = state.brake || keys.has("s") || keys.has("arrowdown");
  const left = state.left || keys.has("a") || keys.has("arrowleft");
  const right = state.right || keys.has("d") || keys.has("arrowright");

  const maxSpeed = state.driveMode === "4L" ? 20 : 34;
  const accel = state.driveMode === "4L" ? 28 : 22;

  if (throttle) state.speed += accel * dt;
  if (brake) state.speed -= 28 * dt;
  if (state.handbrake) state.speed *= Math.pow(0.06, dt);
  if (!throttle && !brake && !state.handbrake) {
    state.speed *= Math.pow(0.42, dt);
  }

  state.speed = THREE.MathUtils.clamp(safeNum(state.speed), -12, maxSpeed);
  state.gear = Math.min(5, Math.max(1, Math.floor(Math.abs(state.speed) / 7) + 1));

  const targetSteer = (left ? 1 : 0) - (right ? 1 : 0);
  state.steer = THREE.MathUtils.lerp(state.steer, targetSteer, dt * 8);

  const turnGrip = state.diffLock ? 1.2 : 1.5;
  const turnDir = state.speed >= -0.2 ? 1 : -1;
  const speedScale = THREE.MathUtils.clamp(Math.abs(state.speed) / 7, 0.25, 1.15);
  state.heading += state.steer * turnGrip * speedScale * turnDir * dt;

  const half = TERRAIN_SIZE * 0.46;
  const nextX = THREE.MathUtils.clamp(
    safeNum(car.position.x + Math.sin(state.heading) * state.speed * dt),
    -half,
    half
  );
  const nextZ = THREE.MathUtils.clamp(
    safeNum(car.position.z + Math.cos(state.heading) * state.speed * dt),
    -half,
    half
  );

  const yC = getTerrainHeight(nextX, nextZ);
  const yF = getTerrainHeight(
    nextX + Math.sin(state.heading) * 2.5,
    nextZ + Math.cos(state.heading) * 2.5
  );
  const yL = getTerrainHeight(
    nextX - Math.cos(state.heading) * 1.4,
    nextZ + Math.sin(state.heading) * 1.4
  );
  const yR = getTerrainHeight(
    nextX + Math.cos(state.heading) * 1.4,
    nextZ - Math.sin(state.heading) * 1.4
  );

  const pitch = Math.atan2(yF - yC, 2.5);
  const roll = Math.atan2(yR - yL, 2.8);

  car.position.set(nextX, yC + 0.12, nextZ);
  car.rotation.order = "YXZ";
  car.rotation.y = state.heading;
  car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, -pitch * 0.72, dt * 8);
  car.rotation.z = THREE.MathUtils.lerp(car.rotation.z, roll * 0.72, dt * 8);

  // دوران العجلات
  for (const w of wheels) {
    w.rotation.x += state.speed * dt * 1.35;
  }

  // التحقق من بوابات التحدي
  const activeCp = checkpoints[state.cpIndex];
  if (activeCp) {
    const dist = Math.hypot(nextX - activeCp.x, nextZ - activeCp.y);
    if (dist < 10) {
      checkpointMeshes[state.cpIndex].material.color.setHex(0x38bdf8);
      checkpointMeshes[state.cpIndex].material.emissive.setHex(0x0c4a6e);
      state.cpIndex = (state.cpIndex + 1) % checkpoints.length;
      checkpointMeshes[state.cpIndex].material.color.setHex(0x22c55e);
      checkpointMeshes[state.cpIndex].material.emissive.setHex(0x14532d);
    }
  }

  // تحديث الكاميرا
  const distCam = state.camMode === 1 ? 8.5 : state.camMode === 2 ? 26 : 14;
  const heightCam = state.camMode === 1 ? 4.2 : state.camMode === 2 ? 32 : 6.8;

  camTarget.set(
    car.position.x - Math.sin(state.heading) * distCam,
    car.position.y + heightCam,
    car.position.z - Math.cos(state.heading) * distCam
  );
  camera.position.lerp(camTarget, dt * 6);

  lookTarget.set(
    car.position.x + Math.sin(state.heading) * 7,
    car.position.y + 1.8,
    car.position.z + Math.cos(state.heading) * 7
  );
  camera.lookAt(lookTarget);

  // تحديث العدادات والنصوص
  const kmh = Math.max(0, Math.round(Math.abs(state.speed) * 3.6));
  const gearStr = state.speed < -0.5 ? "R" : `G${state.gear}`;
  if (speedPill) {
    speedPill.textContent = `${state.driveMode} · ${gearStr} · ${kmh} km/h`;
  }
  if (challengePill) {
    const sec = Math.floor(state.elapsed);
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    challengePill.textContent = `التحدي: كثبان المدخل (${state.cpIndex + 1}/5) · ${mm}:${ss}`;
  }

  drawInclinometer(THREE.MathUtils.radToDeg(pitch), THREE.MathUtils.radToDeg(roll));
  drawRadar();
  updateAudio();

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

window.addEventListener("resize", () => {
  const w = Math.max(1, window.innerWidth || 1);
  const h = Math.max(1, window.innerHeight || 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
