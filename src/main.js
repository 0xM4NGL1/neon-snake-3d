import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const GRID = 20;
const CELL = 1;
const HALF = (GRID - 1) / 2;
const BASE_INTERVAL = 150; // ms per step
const MIN_INTERVAL = 70;

const COLORS = {
  cyan: 0x00f0ff,
  mint: 0x59ffd0,
  magenta: 0xff2bd6,
  violet: 0x8a2be2,
  dark: 0x05050f,
};

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const canvas = document.querySelector('#game-canvas');
const overlay = document.querySelector('#overlay');
const panelKicker = document.querySelector('#panel-kicker');
const panelTitle = document.querySelector('#panel-title');
const panelSub = document.querySelector('#panel-sub');
const panelScore = document.querySelector('#panel-score');
const finalScore = document.querySelector('#final-score');
const startBtn = document.querySelector('#start-btn');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const statusEl = document.querySelector('#status');
const dpad = document.querySelector('#dpad');

let best = Number(localStorage.getItem('neon-snake-best') || 0);
bestEl.textContent = best;

// ---------------------------------------------------------------------------
// Three.js setup
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.dark);
scene.fog = new THREE.FogExp2(COLORS.dark, 0.022);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 17.5, 16.5);
camera.lookAt(0, 0, 0);

// Lighting — bloom does the heavy lifting for the neon look.
scene.add(new THREE.AmbientLight(0x2a3a6a, 0.7));
const keyLight = new THREE.DirectionalLight(0x9fd8ff, 0.9);
keyLight.position.set(6, 18, 8);
scene.add(keyLight);
const rimLight = new THREE.PointLight(COLORS.magenta, 30, 40, 2);
rimLight.position.set(-9, 5, -9);
scene.add(rimLight);

// Floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(GRID + 0.5, GRID + 0.5),
  new THREE.MeshStandardMaterial({ color: 0x071024, roughness: 0.55, metalness: 0.35 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.06;
scene.add(floor);

// Play grid
const grid = new THREE.GridHelper(GRID, GRID, 0x0a8fa8, 0x07384a);
grid.position.y = 0;
grid.material.transparent = true;
grid.material.opacity = 0.75;
scene.add(grid);

// Outer neon frame
function makeFrame(size, color, y, opacity) {
  const h = size / 2;
  const pts = [
    new THREE.Vector3(-h, y, -h), new THREE.Vector3(h, y, -h),
    new THREE.Vector3(h, y, h), new THREE.Vector3(-h, y, h),
    new THREE.Vector3(-h, y, -h),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.Line(geo, mat);
}
scene.add(makeFrame(GRID + 0.5, COLORS.cyan, 0.02, 0.95));
scene.add(makeFrame(GRID + 1.3, COLORS.magenta, 0.01, 0.35));

// Distant star particles for depth
{
  const count = 420;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 160;
    positions[i * 3 + 1] = Math.random() * 40 - 5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 160;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x4aa8ff, size: 0.12, transparent: true, opacity: 0.55 })));
}

// Post-processing — the neon glow
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.8, 0.35, 0.42);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------
// Game objects
// ---------------------------------------------------------------------------
const cellToWorld = (x, z) => new THREE.Vector3((x - HALF) * CELL, 0.42, (z - HALF) * CELL);

const bodyMat = new THREE.MeshStandardMaterial({
  color: 0x062830, emissive: COLORS.cyan, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.4,
});
const headMat = new THREE.MeshStandardMaterial({
  color: 0x0a3a35, emissive: COLORS.mint, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.35,
});
const eyeMat = new THREE.MeshBasicMaterial({ color: COLORS.magenta });
const cubeGeo = new THREE.BoxGeometry(0.82, 0.82, 0.82);
const eyeGeo = new THREE.SphereGeometry(0.075, 8, 8);

const segments = [];

function makeSegment(isHead) {
  const group = new THREE.Group();
  const cube = new THREE.Mesh(cubeGeo, isHead ? headMat : bodyMat);
  group.add(cube);
  if (isHead) {
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.22, 0.14, -0.42);
    eyeR.position.set(0.22, 0.14, -0.42);
    group.add(eyeL, eyeR);
  }
  scene.add(group);
  return group;
}

// Food
const foodGroup = new THREE.Group();
const foodCore = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.32, 0),
  new THREE.MeshStandardMaterial({ color: 0x5a0035, emissive: COLORS.magenta, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0.5 })
);
const foodShell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.46, 0),
  new THREE.MeshBasicMaterial({ color: COLORS.magenta, wireframe: true, transparent: true, opacity: 0.45 })
);
const foodLight = new THREE.PointLight(COLORS.magenta, 8, 7, 2);
foodGroup.add(foodCore, foodShell, foodLight);
scene.add(foodGroup);

// Eat particles
const particles = [];
const particleGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const particleMats = [
  new THREE.MeshBasicMaterial({ color: COLORS.magenta }),
  new THREE.MeshBasicMaterial({ color: COLORS.cyan }),
];

function spawnParticles(pos) {
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(particleGeo, particleMats[i % 2]);
    mesh.position.copy(pos);
    scene.add(mesh);
    particles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 4 + 1, (Math.random() - 0.5) * 5),
      life: 0.65,
    });
  }
}

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------
let state = 'ready'; // ready | playing | gameover
let snake = [];
let prevSnake = [];
let food = { x: 0, z: 0 };
let dir = { x: 1, z: 0 };
let inputQueue = [];
let score = 0;
let accumulator = 0;
let stepInterval = BASE_INTERVAL;
let shake = 0;
let elapsed = 0;

const dirs = {
  up: { x: 0, z: -1 }, down: { x: 0, z: 1 }, left: { x: -1, z: 0 }, right: { x: 1, z: 0 },
};

function resetGame() {
  snake = [
    { x: 8, z: 10 }, { x: 7, z: 10 }, { x: 6, z: 10 }, { x: 5, z: 10 },
  ];
  prevSnake = snake.map((s) => ({ ...s }));
  dir = { x: 1, z: 0 };
  inputQueue = [];
  score = 0;
  accumulator = 0;
  stepInterval = BASE_INTERVAL;
  shake = 0;
  scoreEl.textContent = '0';
  placeFood();
  syncSegments();
}

function placeFood() {
  const occupied = new Set(snake.map((s) => `${s.x},${s.z}`));
  const free = [];
  for (let x = 0; x < GRID; x++) {
    for (let z = 0; z < GRID; z++) {
      if (!occupied.has(`${x},${z}`)) free.push({ x, z });
    }
  }
  if (free.length === 0) return;
  food = free[Math.floor(Math.random() * free.length)];
  const p = cellToWorld(food.x, food.z);
  foodGroup.position.set(p.x, 0.55, p.z);
}

function syncSegments() {
  while (segments.length < snake.length) segments.push(makeSegment(segments.length === 0));
  segments.forEach((seg, i) => {
    if (i < snake.length) {
      seg.visible = true;
      const s = i === 0 ? 1 : Math.max(0.55, 0.92 - i * 0.018);
      seg.scale.setScalar(s);
    } else {
      seg.visible = false;
    }
  });
}

function setDirection(name) {
  if (state !== 'playing') return;
  const next = dirs[name];
  const last = inputQueue.length ? inputQueue[inputQueue.length - 1] : dir;
  if (!next) return;
  // No reversing, and ignore duplicates.
  if (next.x === -last.x && next.z === -last.z) return;
  if (next.x === last.x && next.z === last.z) return;
  if (inputQueue.length < 2) inputQueue.push(next);
}

function step() {
  if (inputQueue.length) dir = inputQueue.shift();

  const head = snake[0];
  const nx = head.x + dir.x;
  const nz = head.z + dir.z;

  const willEat = nx === food.x && nz === food.z;
  const body = willEat ? snake : snake.slice(0, -1);
  const hitSelf = body.some((s) => s.x === nx && s.z === nz);
  const hitWall = nx < 0 || nx >= GRID || nz < 0 || nz >= GRID;

  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  prevSnake = snake.map((s) => ({ ...s }));
  snake.unshift({ x: nx, z: nz });
  if (willEat) {
    score += 10;
    scoreEl.textContent = score;
    stepInterval = Math.max(MIN_INTERVAL, BASE_INTERVAL - Math.floor(score / 10) * 4);
    spawnParticles(cellToWorld(nx, nz));
    playTone(660, 0.09, 'square', 0.05);
    placeFood();
  } else {
    snake.pop();
  }
  syncSegments();
}

function startGame() {
  resetGame();
  state = 'playing';
  overlay.classList.add('hidden');
  dpad.classList.add('visible');
  statusEl.textContent = 'LIVE';
  playTone(440, 0.07, 'sine', 0.04);
}

function gameOver() {
  state = 'gameover';
  shake = 0.6;
  playTone(120, 0.35, 'sawtooth', 0.06);
  if (score > best) {
    best = score;
    localStorage.setItem('neon-snake-best', String(best));
    bestEl.textContent = best;
  }
  panelKicker.textContent = '// SIGNAL LOST';
  panelTitle.textContent = 'GAME OVER';
  panelSub.textContent = score >= 200 ? 'Legendary run, mate. Go again?' : 'The grid got you. Go again?';
  finalScore.textContent = score;
  panelScore.hidden = false;
  startBtn.querySelector('span').textContent = 'PLAY AGAIN';
  overlay.classList.remove('hidden');
  dpad.classList.remove('visible');
  statusEl.textContent = 'OFFLINE';
}

// Tiny WebAudio blips (created on first gesture)
let audioCtx = null;
function playTone(freq, duration, type = 'sine', volume = 0.05) {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch { /* audio is optional */ }
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
const keyMap = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};

window.addEventListener('keydown', (e) => {
  if (keyMap[e.code]) {
    e.preventDefault();
    if (state !== 'playing') startGame();
    setDirection(keyMap[e.code]);
  } else if ((e.code === 'Enter' || e.code === 'Space') && state !== 'playing') {
    e.preventDefault();
    startGame();
  }
});

startBtn.addEventListener('click', startGame);

dpad.querySelectorAll('.dpad-btn').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state !== 'playing') startGame();
    setDirection(btn.dataset.dir);
  });
});

let touchStart = null;
canvas.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: true });
canvas.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  touchStart = null;
  if (Math.hypot(dx, dy) < 24) return;
  if (state !== 'playing') startGame();
  setDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
}, { passive: true });

// ---------------------------------------------------------------------------
// Render loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (state === 'playing') {
    accumulator += dt * 1000;
    while (accumulator >= stepInterval && state === 'playing') {
      accumulator -= stepInterval;
      step();
    }
  }

  // Smooth snake interpolation
  const t = state === 'playing' ? Math.min(accumulator / stepInterval, 1) : 1;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg.visible || !snake[i]) continue;
    const to = cellToWorld(snake[i].x, snake[i].z);
    const from = prevSnake[i] ? cellToWorld(prevSnake[i].x, prevSnake[i].z) : to;
    seg.position.x = THREE.MathUtils.lerp(from.x, to.x, t);
    seg.position.z = THREE.MathUtils.lerp(from.z, to.z, t);
    seg.position.y = 0.42 + Math.sin(elapsed * 4 - i * 0.45) * 0.035;
  }
  if (segments[0]?.visible) {
    const h = snake[0];
    const look = cellToWorld(h.x + dir.x, h.z + dir.z);
    segments[0].lookAt(look.x, segments[0].position.y, look.z);
  }

  // Food animation
  foodGroup.rotation.y += dt * 1.4;
  foodShell.rotation.x += dt * 0.9;
  foodCore.position.y = Math.sin(elapsed * 3) * 0.09;
  foodShell.position.y = foodCore.position.y;

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.vel.y -= 6 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += dt * 6;
    p.mesh.scale.setScalar(Math.max(0, p.life / 0.65));
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }

  // Gentle camera sway + crash shake
  const sway = Math.sin(elapsed * 0.18) * 1.2;
  let sx = 0, sy = 0;
  if (shake > 0) {
    shake = Math.max(0, shake - dt * 1.6);
    sx = (Math.random() - 0.5) * shake;
    sy = (Math.random() - 0.5) * shake;
  }
  camera.position.x = sway + sx;
  camera.position.y = 17.5 + sy;
  camera.lookAt(0, 0, 0);

  composer.render();
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

resetGame();
animate();
