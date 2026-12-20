import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { planets } from './planets.js';
import './style.css';

// 部署 GAS 後，將 /exec 網址貼在這裡。請勿放 Gemini API 金鑰。
const GAS_URL = 'https://script.google.com/macros/s/AKfycbzCUH7iX7ztNejCqsf8ZPPwPicWd4ZdGDAWUTCSZ-oxcMR8qDuF8ZWWQYOwKl16bHqP/exec';

const sceneHost = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d2b);
scene.fog = new THREE.FogExp2(0x080d2b, 0.008);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
camera.position.set(0, 24, 31);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
sceneHost.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 7;
controls.maxDistance = 65;
controls.maxPolarAngle = Math.PI * 0.88;

scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const sunLight = new THREE.PointLight(0xffd58a, 1600, 100);
scene.add(sunLight);
const sun = new THREE.Mesh(new THREE.SphereGeometry(1.7, 40, 32), new THREE.MeshBasicMaterial({ color: 0xffc45e }));
scene.add(sun);
const sunGlow = new THREE.Mesh(new THREE.SphereGeometry(2.15, 32, 32), new THREE.MeshBasicMaterial({ color: 0xffa52e, transparent: true, opacity: .12 }));
scene.add(sunGlow);

const starGeometry = new THREE.BufferGeometry();
const starPositions = [];
for (let i = 0; i < 1600; i++) {
  starPositions.push((Math.random() - .5) * 110, (Math.random() - .5) * 75, (Math.random() - .5) * 110);
}
starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: .12 })));

const planetMeshes = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
planets.forEach((p, i) => {
  const orbit = new THREE.Mesh(
    new THREE.RingGeometry(p.orbit - .012, p.orbit + .012, 160),
    new THREE.MeshBasicMaterial({ color: 0x6675a8, transparent: true, opacity: .35, side: THREE.DoubleSide })
  );
  orbit.rotation.x = -Math.PI / 2;
  scene.add(orbit);
  const pivot = new THREE.Group();
  scene.add(pivot);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.size, 32, 24),
    new THREE.MeshStandardMaterial({ color: p.color, roughness: .82, metalness: .02 })
  );
  mesh.position.x = p.orbit;
  mesh.userData.index = i;
  pivot.add(mesh);
  planetMeshes.push({ pivot, mesh, data: p });
});

const resize = () => {
  const w = sceneHost.clientWidth, h = sceneHost.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
};
new ResizeObserver(resize).observe(sceneHost);
resize();

function animate() {
  requestAnimationFrame(animate);
  planetMeshes.forEach(({ pivot, mesh, data }) => {
    pivot.rotation.y += data.speed * .0018;
    mesh.rotation.y += .003;
  });
  sun.rotation.y += .001;
  controls.update();
  renderer.render(scene, camera);
}
animate();

const legend = document.querySelector('#planet-legend');
planets.forEach((p, i) => {
  const b = document.createElement('button');
  b.className = 'legend-item';
  b.innerHTML = `<i style="--planet:${new THREE.Color(p.color).getStyle()}"></i>${p.name}`;
  b.addEventListener('click', () => openPlanet(i));
  legend.appendChild(b);
});

let totalStars = 0;
const earned = planets.map(() => new Set());
let activePlanet = 0, questionIndex = 0, answered = false, questionSet = [];
const modal = document.querySelector('#planet-modal');
const $ = (s) => document.querySelector(s);
function updateScore() {
  totalStars = earned.reduce((sum, set) => sum + set.size, 0);
  $('#total-stars').textContent = totalStars;
  const done = earned.filter(s => s.size === 3).length;
  $('#progress-text').textContent = `${done} / 8 顆行星`;
  $('#progress-bar').style.width = `${done / 8 * 100}%`;
}
function openPlanet(index) {
  activePlanet = index;
  questionIndex = 0;
  const p = planets[index];
  $('#planet-order').textContent = `PLANET ${String(index + 1).padStart(2, '0')} · ${p.en.toUpperCase()}`;
  $('#planet-title').textContent = p.name;
  $('#planet-fact').textContent = p.fact;
  $('#fact-chips').innerHTML = p.chips.map(x => `<span>${x}</span>`).join('');
  questionSet = p.questions;
  modal.classList.remove('hidden');
  $('#quiz-count').textContent = 'AI 正在準備題目…';
  $('#question-text').textContent = '小星正在從宇宙知識庫挑選挑戰題！';
  $('#answers').innerHTML = '';
  $('#feedback').textContent = '';
  $('#next-question').classList.add('hidden');
  callGas('quiz', { planet: p.name }).then(result => {
    questionSet = result.questions;
    questionIndex = 0;
    showQuestion();
  }).catch(() => {
    // 若 AI 暫時無法連線，使用內建題目，遊戲仍可繼續。
    questionSet = p.questions;
    questionIndex = 0;
    showQuestion();
  });
  const mesh = planetMeshes[index].mesh;
  const target = new THREE.Vector3(mesh.position.x, 0, 0).applyMatrix4(planetMeshes[index].pivot.matrixWorld);
  controls.target.copy(target);
  camera.position.set(target.x + 4, 5, target.z + 8);
}
function showQuestion() {
  const q = questionSet[questionIndex];
  $('#quiz-count').textContent = `第 ${questionIndex + 1} / 3 題`;
  $('#question-text').textContent = q.q;
  $('#feedback').textContent = '';
  $('#next-question').classList.add('hidden');
  $('#answers').innerHTML = '';
  answered = false;
  q.a.forEach((answer, i) => {
    const b = document.createElement('button');
    b.className = 'answer-btn';
    b.textContent = `${String.fromCharCode(65 + i)}. ${answer}`;
    b.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      if (i === q.c) {
        earned[activePlanet].add(questionIndex);
        b.classList.add('correct');
        $('#feedback').textContent = `🎉 答對了！${q.why}`;
      } else {
        b.classList.add('wrong');
        $('#answers').children[q.c].classList.add('correct');
        $('#feedback').textContent = `再接再厲！${q.why}`;
      }
      [...$('#answers').children].forEach(x => x.disabled = true);
      updateScore();
      $('#next-question').textContent = questionIndex === questionSet.length - 1 ? '完成任務 ✓' : '下一題 →';
      $('#next-question').classList.remove('hidden');
    });
    $('#answers').appendChild(b);
  });
}
$('#next-question').addEventListener('click', () => {
  if (questionIndex < questionSet.length - 1) { questionIndex++; showQuestion(); }
  else modal.classList.add('hidden');
});
$('#close-modal').addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });

renderer.domElement.addEventListener('click', (event) => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(planetMeshes.map(x => x.mesh))[0];
  if (hit && !controls.dragging) openPlanet(hit.object.userData.index);
});

function callGas(action, params = {}) {
  return new Promise((resolve, reject) => {
    if (!GAS_URL.startsWith('https://script.google.com/macros/s/') || !GAS_URL.endsWith('/exec')) {
      reject(new Error('請先在 src/main.js 設定 GAS_URL（以 /exec 結尾）。'));
      return;
    }
    const callback = `gasCallback_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement('script');
    const timeout = setTimeout(() => finish(new Error('連線逾時，請稍後再試。')), 30000);
    function finish(error, data) {
      clearTimeout(timeout);
      delete window[callback];
      script.remove();
      error ? reject(error) : resolve(data);
    }
    window[callback] = data => {
      if (!data || data.ok !== true) finish(new Error(data?.error || 'AI 服務發生錯誤。'));
      else finish(null, data);
    };
    const query = new URLSearchParams({ action, callback, ...params });
    script.src = `${GAS_URL}?${query.toString()}`;
    script.onerror = () => finish(new Error('無法連接 GAS，請確認部署網址及存取權限。'));
    document.body.appendChild(script);
  });
}

const aiModal = $('#ai-modal');
$('#open-ai').addEventListener('click', () => aiModal.classList.remove('hidden'));
$('#close-ai').addEventListener('click', () => aiModal.classList.add('hidden'));
aiModal.addEventListener('click', e => { if (e.target === aiModal) aiModal.classList.add('hidden'); });
function addBubble(text, who) {
  const div = document.createElement('div');
  div.className = `bubble ${who}`;
  div.textContent = text;
  $('#chat-log').appendChild(div);
  $('#chat-log').scrollTop = $('#chat-log').scrollHeight;
  return div;
}
$('#chat-form').addEventListener('submit', async e => {
  e.preventDefault();
  const input = $('#chat-input');
  const question = input.value.trim();
  if (!question) return;
  input.value = '';
  addBubble(question, 'user');
  const waiting = addBubble('小星正在思考中… ✨', 'bot');
  const send = $('#chat-form button');
  send.disabled = true;
  try {
    const result = await callGas('chat', { question, planet: planets[activePlanet]?.name || '太陽系' });
    waiting.textContent = result.answer;
  } catch (err) {
    waiting.textContent = `連線遇到問題：${err.message}`;
  } finally { send.disabled = false; }
});

updateScore();
