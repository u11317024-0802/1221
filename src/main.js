import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { planets } from './planets.js';
import './style.css';

// 沿用 V3 已部署的 GAS /exec。前端只放 Web App 網址，不放 Gemini API Key。
const GAS_URL = 'https://script.google.com/macros/s/AKfycbzCUH7iX7ztNejCqsf8ZPPwPicWd4ZdGDAWUTCSZ-oxcMR8qDuF8ZWWQYOwKl16bHqP/exec';
const $ = (s) => document.querySelector(s);
const earned = planets.map(() => new Set());
let activePlanet = 0, questionIndex = 0, questionSet = [], answered = false, toastTimer;

// Progress is kept on this device so children can continue their collection later.
try { const saved = JSON.parse(localStorage.getItem('solar-v4-stars') || '[]'); saved.forEach((arr, i) => (arr || []).forEach(n => { if (earned[i] && n >= 0 && n < 3) earned[i].add(n); })); } catch {}
function saveProgress(){ try{localStorage.setItem('solar-v4-stars',JSON.stringify(earned.map(s=>[...s])))}catch{} }
function updateScore(){ const total=earned.reduce((n,s)=>n+s.size,0),done=earned.filter(s=>s.size===3).length; $('#total-stars').textContent=total;$('#header-stars').textContent=total;$('#done-planets').textContent=done;$('#progress-percent').textContent=`${Math.round(done/8*100)}%` ;$('#progress-fill').style.width=`${done/8*100}%`;renderCards(); }
function showToast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function renderCards(){const grid=$('#planet-grid');grid.innerHTML='';planets.forEach((p,i)=>{const card=document.createElement('button');card.className='planet-card';card.type='button';const count=earned[i].size;card.innerHTML=`<div class="planet-card-top"><span class="planet-index">PLANET 0${i+1}</span><span class="planet-status">${count===3?'✦ 已完成':count?`${count} / 3 ✦`:'未探索'}</span></div><div class="planet-dot ${p.name==='土星'?'ring':''}" style="background:radial-gradient(circle at 32% 27%,#fff8,${p.color} 43%,#172838 100%)"></div><h3>${p.name}</h3><p>${p.en} · ${p.tag}</p><div class="card-progress"><span style="width:${count/3*100}%"></span></div>`;card.addEventListener('click',()=>openPlanet(i));grid.appendChild(card);});}

// --- Three.js 3D observatory ---
const host=$('#scene'),scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x142235,.009);
const camera=new THREE.PerspectiveCamera(45,1,.1,180);camera.position.set(0,23,30);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.domElement.style.touchAction='none';renderer.domElement.style.pointerEvents='auto';host.appendChild(renderer.domElement);
// Remove the decorative loading layer as soon as the WebGL canvas is ready.
// Leaving it in place covers the canvas and blocks OrbitControls/tap events.
host.querySelector('.scene-loading')?.remove();
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=8;controls.maxDistance=58;controls.maxPolarAngle=Math.PI*.88;
scene.add(new THREE.AmbientLight(0xcbd8e4,1.25));const sunLight=new THREE.PointLight(0xffd9a1,1100,100,1.4);scene.add(sunLight);
const sunGroup=new THREE.Group();scene.add(sunGroup);
const sun=new THREE.Mesh(new THREE.SphereGeometry(1.55,64,48),new THREE.MeshBasicMaterial({color:0xf0cf91}));sunGroup.add(sun);
const corona=new THREE.Mesh(new THREE.SphereGeometry(1.82,48,32),new THREE.MeshBasicMaterial({color:0xd7ad70,transparent:true,opacity:.12,side:THREE.BackSide}));sunGroup.add(corona);
// A soft radial canvas texture prevents the old square-shaped glow sprite.
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=256;
const glowCtx=glowCanvas.getContext('2d');
const glowGradient=glowCtx.createRadialGradient(128,128,8,128,128,128);
glowGradient.addColorStop(0,'rgba(255,235,177,0.62)');
glowGradient.addColorStop(.22,'rgba(255,211,143,0.30)');
glowGradient.addColorStop(.55,'rgba(255,190,130,0.09)');
glowGradient.addColorStop(1,'rgba(255,190,130,0)');
glowCtx.fillStyle=glowGradient;glowCtx.fillRect(0,0,256,256);
const glowTexture=new THREE.CanvasTexture(glowCanvas);
const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
halo.scale.set(9,9,1);sunGroup.add(halo);
// Procedural surface maps add subtle bands and mottling without external image dependencies.
function makeTexture(base,seed=1,kind='rock',planetName=''){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const x=c.getContext('2d');
  x.fillStyle=`#${base.toString(16).padStart(6,'0')}`;x.fillRect(0,0,1024,512);
  let s=seed;const rand=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  // Subtle surface variation keeps the texture natural without making it noisy.
  for(let i=0;i<1800;i++){
    const y=rand()*512,h=1+rand()*(kind==='gas'?18:8),a=.025+rand()*.10;
    x.fillStyle=rand()>.5?`rgba(255,245,229,${a})`:`rgba(30,37,48,${a})`;
    x.fillRect(0,y,1024,h);
  }
  if(planetName==='水星'){
    for(let i=0;i<85;i++){const px=rand()*1024,py=rand()*512,r=3+rand()*23;
      x.fillStyle='rgba(54,49,48,.18)';x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();
      x.strokeStyle='rgba(235,220,201,.24)';x.lineWidth=2;x.beginPath();x.arc(px,py,r*.78,0,Math.PI*2);x.stroke();}
  } else if(planetName==='金星'){
    for(let i=0;i<55;i++){const y=rand()*512;
      x.fillStyle=`rgba(255,235,190,${.08+rand()*.14})`;x.beginPath();x.ellipse(rand()*1024,y,90+rand()*180,5+rand()*18,rand()*.2,0,Math.PI*2);x.fill();}
  } else if(planetName==='地球'){
    // Blue oceans with soft green/tan continent-like patches.
    for(let i=0;i<42;i++){const px=rand()*1024,py=rand()*512;
      x.fillStyle=`rgba(${rand()>.5?'118,151,112':'190,177,135'},${.28+rand()*.28})`;
      x.beginPath();x.ellipse(px,py,18+rand()*55,10+rand()*30,rand()*3,0,Math.PI*2);x.fill();}
    for(let i=0;i<35;i++){x.fillStyle='rgba(255,255,255,.16)';x.beginPath();x.ellipse(rand()*1024,rand()*512,35+rand()*90,2+rand()*6,rand()*2,0,Math.PI*2);x.fill();}
  } else if(planetName==='火星'){
    for(let i=0;i<65;i++){const px=rand()*1024,py=rand()*512,r=4+rand()*30;
      x.fillStyle='rgba(85,42,34,.18)';x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();
      x.strokeStyle='rgba(244,190,151,.22)';x.lineWidth=2;x.stroke();}
  } else if(planetName==='木星'){
    for(let i=0;i<32;i++){const y=i*16+rand()*7;x.fillStyle=`rgba(${i%2?'255,230,199':'112,75,57'},${.13+rand()*.12})`;x.fillRect(0,y,1024,7+rand()*10);}
    x.fillStyle='rgba(170,91,73,.78)';x.beginPath();x.ellipse(710,305,62,31,-.12,0,Math.PI*2);x.fill();
    x.strokeStyle='rgba(255,218,190,.45)';x.lineWidth=5;x.stroke();
  } else if(planetName==='土星'){
    for(let i=0;i<42;i++){const y=i*12+rand()*4;x.fillStyle=`rgba(${i%2?'255,242,215':'130,107,77'},${.10+rand()*.13})`;x.fillRect(0,y,1024,4+rand()*7);}
  } else if(planetName==='天王星'){
    for(let i=0;i<25;i++){const y=rand()*512;x.fillStyle=`rgba(226,255,250,${.05+rand()*.12})`;x.fillRect(0,y,1024,2+rand()*7);}
  } else if(planetName==='海王星'){
    for(let i=0;i<28;i++){const y=rand()*512;x.fillStyle=`rgba(190,220,255,${.08+rand()*.13})`;x.fillRect(0,y,1024,3+rand()*8);}
    x.fillStyle='rgba(35,56,110,.45)';x.beginPath();x.ellipse(690,290,75,34,-.2,0,Math.PI*2);x.fill();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const starGeo=new THREE.BufferGeometry(),starPos=[];for(let i=0;i<2100;i++)starPos.push((Math.random()-.5)*115,(Math.random()-.5)*72,(Math.random()-.5)*115);starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xd9e1e6,size:.105,transparent:true,opacity:.8,sizeAttenuation:true})));
const planetObjects=[];const ringMeshes=[];
// Mean orbital elements: semi-major axis (AU), eccentricity, sidereal orbital period (Earth years),
// sidereal rotation period (Earth days). Values are rounded for an elementary-school model.
const scienceData=[
 {a:.3871,e:.2056,period:.2408,rotation:58.646},
 {a:.7233,e:.0068,period:.6152,rotation:-243.025},
 {a:1,e:.0167,period:1,rotation:.9973},
 {a:1.5237,e:.0934,period:1.8808,rotation:1.02596},
 {a:5.2028,e:.0489,period:11.862,rotation:.4135},
 {a:9.5388,e:.0565,period:29.457,rotation:.444},
 {a:19.1914,e:.0472,period:84.0168,rotation:-.7183},
 {a:30.0611,e:.0086,period:164.8,rotation:.6713}
];
const distanceScale=.68; // scene units per AU; planet and Sun display sizes remain enlarged for visibility.
let currentMode='explore';let simulatedSeconds=0;let lastFrameTime=null;
function orbitPoints(a,e,segments=240){const pts=[];for(let j=0;j<segments;j++){const E=j/segments*Math.PI*2;pts.push(new THREE.Vector3(a*(Math.cos(E)-e),0,a*Math.sqrt(1-e*e)*Math.sin(E)));}return pts;}
function makeOrbitLine(a,e,mode){const pts=mode==='science'?orbitPoints(a,e):Array.from({length:240},(_,j)=>new THREE.Vector3(a*Math.cos(j/240*Math.PI*2),0,a*Math.sin(j/240*Math.PI*2)));const geo=new THREE.BufferGeometry().setFromPoints(pts);return new THREE.LineLoop(geo,new THREE.LineBasicMaterial({color:0x9aabb7,transparent:true,opacity:.27}));}
planets.forEach((p,i)=>{const orbit=makeOrbitLine(p.orbit,0,'explore');scene.add(orbit);const pivot=new THREE.Group();scene.add(pivot);const kinds=['rock','rock','earth','rock','gas','gas','gas','gas'];const mesh=new THREE.Mesh(new THREE.SphereGeometry(p.size,48,36),new THREE.MeshStandardMaterial({map:makeTexture(p.hex,i+3,kinds[i],p.name),roughness:.88,metalness:.01}));mesh.position.set(p.orbit,0,0);if(p.name==='天王星')mesh.rotation.z=Math.PI*.46;mesh.userData.planetIndex=i;pivot.add(mesh);planetObjects.push({pivot,mesh,data:p,orbit,ring:null});if(p.name==='土星'){const ring=new THREE.Mesh(new THREE.RingGeometry(p.size*1.25,p.size*2.0,96),new THREE.MeshStandardMaterial({color:0xbcae91,roughness:.95,side:THREE.DoubleSide,transparent:true,opacity:.72}));ring.rotation.x=-Math.PI/2.35;ring.position.x=p.orbit;pivot.add(ring);ringMeshes.push(ring);planetObjects[i].ring=ring;}});
const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};new ResizeObserver(resize).observe(host);resize();
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down=null;return;}const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([sun,...planetObjects.map(o=>o.mesh)]);if(hits.length){if(hits[0].object===sun)openSun();else openPlanet(hits[0].object.userData.planetIndex);}down=null;});
function solveKepler(meanAnomaly,e){let E=meanAnomaly;for(let k=0;k<7;k++)E-=(E-e*Math.sin(E)-meanAnomaly)/(1-e*Math.cos(E));return E;}
function setMode(mode){currentMode=mode;document.querySelectorAll('.mode-button').forEach(b=>{const active=b.dataset.mode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});$('#mode-description').textContent=mode==='science'?'科學模擬：軌道距離、橢圓率與週期依天文數據設定；大小與時間倍率為教學呈現':'視覺化探索：行星大小、距離與速度經過調整';
  planetObjects.forEach(({pivot,mesh,data,orbit,ring},i)=>{pivot.rotation.y=0;const d=scienceData[i];const a=mode==='science'?d.a*distanceScale:data.orbit;const e=mode==='science'?d.e:0;const replacement=makeOrbitLine(a,e,mode);scene.add(replacement);scene.remove(orbit);orbit.geometry.dispose();orbit.material.dispose();planetObjects[i].orbit=replacement;
    if(ring)ring.position.x=a;
    if(mode==='science'){sun.scale.setScalar(.11);corona.scale.setScalar(.11);halo.scale.set(2.8,2.8,1);mesh.scale.setScalar(.45);if(ring)ring.scale.setScalar(.45);}else{sun.scale.setScalar(1);corona.scale.setScalar(1);halo.scale.set(9,9,1);mesh.scale.setScalar(1);if(ring)ring.scale.setScalar(1);}
  });
}
document.querySelectorAll('.mode-button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
function animate(t){requestAnimationFrame(animate);const time=t*.001;const dt=lastFrameTime===null?0:Math.min((t-lastFrameTime)*.001,.05);lastFrameTime=t;simulatedSeconds+=dt;planetObjects.forEach(({pivot,mesh,data},i)=>{if(currentMode==='science'){const d=scienceData[i];const mean=(simulatedSeconds/20)*(Math.PI*2/d.period);const E=solveKepler(mean%(Math.PI*2),d.e);const a=d.a*distanceScale;mesh.position.set(a*(Math.cos(E)-d.e),0,a*Math.sqrt(1-d.e*d.e)*Math.sin(E));if(planetObjects[i].ring)planetObjects[i].ring.position.copy(mesh.position);mesh.rotation.y+=dt*(Math.PI*2/(Math.abs(d.rotation)*120))*(d.rotation<0?-1:1);}
    else{mesh.position.set(data.orbit,0,0);if(planetObjects[i].ring)planetObjects[i].ring.position.set(data.orbit,0,0);pivot.rotation.y+=data.speed*.0009;mesh.rotation.y+=.002+(i%3)*.0003;}});sun.rotation.y+=.001;const pulse=1+Math.sin(time*1.5)*.025;if(currentMode==='explore'){sun.scale.setScalar(pulse);corona.scale.setScalar(1+Math.sin(time*1.5)*.035);}controls.update();renderer.render(scene,camera);}requestAnimationFrame(animate);
$('#reset-view').addEventListener('click',()=>{camera.position.set(0,23,30);controls.target.set(0,0,0);controls.update();});

// --- Learning mission and 3-star quiz ---
async function openPlanet(index){activePlanet=index;questionIndex=0;answered=false;const p=planets[index];$('#planet-order').textContent=`PLANET 0${index+1} · ${p.en.toUpperCase()}`;$('#planet-title').textContent=p.name;$('#planet-intro').textContent=p.intro;$('#planet-feature').textContent=p.feature;$('#planet-trivia').textContent=p.trivia;$('#planet-chips').innerHTML=p.chips.map(x=>`<span>${x}</span>`).join('');$('#planet-visual').style.setProperty('--planet-color',p.color);$('#planet-modal').classList.remove('hidden');$('#quiz-source').textContent='AI 智慧出題';$('#quiz-count').textContent='小星正在準備題目…';$('#question-text').textContent='正在為你挑選三道專屬挑戰！';$('#answers').innerHTML='';$('#feedback').textContent='';$('#next-question').classList.add('hidden');$('#retry-quiz').classList.add('hidden');$('#quiz-stars').textContent=starsText(earned[index].size);const obj=planetObjects[index];const target=new THREE.Vector3(obj.mesh.position.x,0,0).applyMatrix4(obj.pivot.matrixWorld);controls.target.copy(target);camera.position.set(target.x+4.5,5.5,target.z+8.5);try{const result=await callGas('quiz',{planet:p.name});questionSet=validateQuestions(result.questions)?result.questions:p.questions;$('#quiz-source').textContent=validateQuestions(result.questions)?'Gemini AI 出題':'知識庫題目';}catch{questionSet=p.questions;$('#quiz-source').textContent='知識庫題目';}if(!$('#planet-modal').classList.contains('hidden')&&activePlanet===index)showQuestion();}
function validateQuestions(qs){return Array.isArray(qs)&&qs.length===3&&qs.every(q=>typeof q.q==='string'&&Array.isArray(q.a)&&q.a.length===3&&Number.isInteger(q.c)&&q.c>=0&&q.c<3&&typeof q.why==='string');}
function starsText(n){return Array.from({length:3},(_,i)=>i<n?'✦':'☆').join(' ')}
function showQuestion(){const q=questionSet[questionIndex];if(!q)return;answered=false;$('#quiz-count').textContent=`第 ${questionIndex+1} / 3 題` ;$('#question-text').textContent=q.q;$('#feedback').textContent='';$('#answers').innerHTML='';$('#next-question').classList.add('hidden');q.a.forEach((a,i)=>{const b=document.createElement('button');b.className='answer-btn';b.textContent=`${String.fromCharCode(65+i)}. ${a}`;b.addEventListener('click',()=>{if(answered)return;answered=true;if(i===q.c){earned[activePlanet].add(questionIndex);b.classList.add('correct');$('#feedback').textContent=`答對了！✦ ${q.why}`;showToast('獲得一顆知識星星！');}else{b.classList.add('wrong');$('#answers').children[q.c].classList.add('correct');$('#feedback').textContent=`再想一想！正確答案是「${q.a[q.c]}」。${q.why}`;}[...$('#answers').children].forEach(x=>x.disabled=true);saveProgress();updateScore();$('#quiz-stars').textContent=starsText(earned[activePlanet].size);$('#next-question').textContent=questionIndex===2?'完成任務 ✓':'下一題 →';$('#next-question').classList.remove('hidden');});$('#answers').appendChild(b);});}
$('#next-question').addEventListener('click',()=>{if(questionIndex<2){questionIndex++;showQuestion();}else{$('#planet-modal').classList.add('hidden');const n=earned[activePlanet].size;showToast(n===3?'太棒了！這顆星球已經三星完成！':`任務完成！你收集了 ${n} 顆星星。`);}});
$('#retry-quiz').addEventListener('click',()=>{questionIndex=0;showQuestion();});
$('#close-planet').addEventListener('click',()=>$('#planet-modal').classList.add('hidden'));$('#planet-modal').addEventListener('click',e=>{if(e.target===$('#planet-modal'))$('#planet-modal').classList.add('hidden');});
function openSun(){ $('#sun-modal').classList.remove('hidden'); }
$('#close-sun').addEventListener('click',()=>$('#sun-modal').classList.add('hidden'));$('#sun-modal').addEventListener('click',e=>{if(e.target===$('#sun-modal'))$('#sun-modal').classList.add('hidden');});

// JSONP bridge is retained for static GitHub Pages + existing GAS deployment.
function callGas(action,params={}){return new Promise((resolve,reject)=>{if(!GAS_URL.startsWith('https://script.google.com/macros/s/')||!GAS_URL.endsWith('/exec'))return reject(new Error('GAS 網址尚未設定。'));const callback=`solarCallback_${Date.now()}_${Math.floor(Math.random()*1e6)}`,script=document.createElement('script');let settled=false;const timer=setTimeout(()=>finish(new Error('連線逾時，請稍後再試。')),25000);function finish(err,data){if(settled)return;settled=true;clearTimeout(timer);delete window[callback];script.remove();err?reject(err):resolve(data);}window[callback]=data=>{if(!data||data.ok!==true)finish(new Error(data?.error||'AI 服務暫時無法使用。'));else finish(null,data);};const query=new URLSearchParams({action,callback,...params});script.src=`${GAS_URL}?${query}`;script.onerror=()=>finish(new Error('無法連接 GAS。'));document.body.appendChild(script);});}

// --- AI space guide ---
function openGuide(){$('#guide-panel').classList.remove('hidden');$('#chat-input').focus();}$('#open-guide').addEventListener('click',openGuide);$('#open-guide-bottom').addEventListener('click',openGuide);$('#close-guide').addEventListener('click',()=>$('#guide-panel').classList.add('hidden'));
function addBubble(text,who){const el=document.createElement('div');el.className=`chat-bubble ${who}`;el.textContent=text;$('#chat-log').appendChild(el);$('#chat-log').scrollTop=$('#chat-log').scrollHeight;return el;}
async function sendQuestion(question){if(!question.trim())return;addBubble(question,'user');$('#chat-input').value='';const pending=addBubble('小星正在翻閱宇宙手冊…','guide');const activeName=planets[activePlanet]?.name||'太陽系';try{const result=await callGas('chat',{question,planet:activeName});pending.textContent=result.answer;}catch{pending.textContent='抱歉，我現在暫時連不上宇宙通訊站。你可以稍後再試，或先到行星收藏室探索內建知識！';}}
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();sendQuestion($('#chat-input').value);});document.querySelectorAll('.chat-suggestions button').forEach(b=>b.addEventListener('click',()=>sendQuestion(b.textContent)));
updateScore();
