import * as THREE from 'three';
import { game } from './state.js';
import { CHARS, TUNE } from './config.js';
import { buildWorld, updateEnvironment } from './world.js';
import { createPlayer, updatePlayer, updateCamera } from './player.js';
import { spawnEnemy, updateEnemies, clearEnemies } from './enemies.js';
import { createSwingArc, swing, throwSpear, burst, updateProjectiles, hurt } from './combat.js';
import { toast, updateHud, updateObjective, drawMinimap } from './ui.js';

let pick = 'vikram';

/* ---------- boot ---------- */
game.scene = new THREE.Scene();
game.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 700);
game.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true });
game.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
game.renderer.setSize(innerWidth, innerHeight);
game.renderer.shadowMap.enabled = true;
game.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

buildWorld();
createPlayer();
createSwingArc();
game.stats = CHARS.vikram;

addEventListener('resize', () => {
  game.camera.aspect = innerWidth / innerHeight;
  game.camera.updateProjectionMatrix();
  game.renderer.setSize(innerWidth, innerHeight);
});

/* ---------- character select ---------- */
const charBox = document.getElementById('chars');
Object.entries(CHARS).forEach(([key, c]) => {
  const d = document.createElement('div');
  d.dataset.key = key;
  d.innerHTML = `<div class="nm">${c.name}</div><div class="rl">${c.role}</div>`;
  d.onclick = () => {
    pick = key;
    [...charBox.children].forEach(x => x.classList.toggle('on', x.dataset.key === key));
  };
  charBox.appendChild(d);
});
charBox.firstChild.classList.add('on');

/* ---------- input ---------- */
addEventListener('keydown', e => {
  game.keys[e.code] = true;
  if (e.code === 'Space' && game.grounded && game.alive) { game.vel.y = TUNE.jump; game.grounded = false; }
  if (e.code === 'KeyQ') burst();
  if (e.code === 'KeyE') tryInteract();
  if (e.code === 'KeyT' && game.running) setPhase(!game.isNight);
});
addEventListener('keyup', e => (game.keys[e.code] = false));

const cv = game.renderer.domElement;
let dragging = false, lx = 0, ly = 0;

cv.addEventListener('mousedown', e => {
  if (e.button === 2) { throwSpear(); return; }
  dragging = true; lx = e.clientX; ly = e.clientY;
  swing();
});
addEventListener('mouseup', () => (dragging = false));
addEventListener('mousemove', e => {
  if (!dragging) return;
  game.yaw -= (e.clientX - lx) * 0.005;
  game.pitch = Math.max(-0.15, Math.min(0.95, game.pitch + (e.clientY - ly) * 0.004));
  lx = e.clientX; ly = e.clientY;
});
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- touch ---------- */
let touchId = null, tx = 0, ty = 0;
cv.addEventListener('touchstart', e => {
  const t = e.changedTouches[0];
  touchId = t.identifier; tx = t.clientX; ty = t.clientY;
}, { passive: true });
cv.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier !== touchId) continue;
    game.yaw -= (t.clientX - tx) * 0.006;
    game.pitch = Math.max(-0.15, Math.min(0.95, game.pitch + (t.clientY - ty) * 0.005));
    tx = t.clientX; ty = t.clientY;
  }
}, { passive: true });

document.querySelectorAll('#touch [data-key]').forEach(b => {
  const k = b.dataset.key;
  const on = e => { e.preventDefault(); game.keys[k] = true; };
  const off = e => { e.preventDefault(); game.keys[k] = false; };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off);
});
document.querySelectorAll('#touch [data-act]').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    const a = b.dataset.act;
    if (a === 'attack') swing();
    if (a === 'burst') burst();
    if (a === 'interact') tryInteract();
  });
});

/* ---------- terminals ---------- */
const termMat = new THREE.MeshStandardMaterial({ color:0x1d3a44, emissive:0x2fd8d8, emissiveIntensity:1.2 });

function makeTerminal(x, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.35), termMat.clone());
  m.position.set(x, 0.7, z);
  m.castShadow = true;
  game.scene.add(m);
  game.terminals.push({ x, z, mesh: m, hacked: false, prog: 0 });
}

function tryInteract() {
  if (game.isNight || !game.alive) return;
  let best = null, bd = 3;
  game.terminals.forEach(t => {
    if (t.hacked) return;
    const d = Math.hypot(t.x - game.player.position.x, t.z - game.player.position.z);
    if (d < bd) { bd = d; best = t; }
  });
  if (best) best.hacking = true;
}

function hackTerminals(dt) {
  game.terminals.forEach(t => {
    if (t.hacked) return;
    const d = Math.hypot(t.x - game.player.position.x, t.z - game.player.position.z);
    if (d < 3 && game.keys.KeyE) {
      t.prog += dt / game.stats.hack;
      t.mesh.material.emissiveIntensity = 1.2 + t.prog * 2;
      if (t.prog >= 1) {
        t.hacked = true;
        game.intel++;
        t.mesh.material.emissive.setHex(0x2e8b57);
        game.crest = Math.min(100, game.crest + 12);
        toast('DATA SPIKE RECOVERED');
        updateObjective();
      }
    } else {
      t.prog = Math.max(0, t.prog - dt * 0.6);
    }
  });
}

/* ---------- sites ---------- */
const ringMat = new THREE.MeshBasicMaterial({ color:0x8b3ff0, transparent:true, opacity:.7, side:THREE.DoubleSide });

function makeSite(x, z) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.1, 32), ringMat.clone());
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.05, z);
  game.scene.add(ring);
  const s = { x, z, ring, left: 3, cleared: false };
  game.sites.push(s);
  for (let i = 0; i < 3; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1 + Math.random() * 2;
    spawnEnemy(x + Math.cos(a) * r, z + Math.sin(a) * r, Math.random() < 0.3, s);
  }
}

/* ---------- phases ---------- */
function setPhase(toNight) {
  const g = game;
  g.isNight = toNight;
  const phaseEl = document.getElementById('phase');

  if (toNight) {
    g.terminals.forEach(t => g.scene.remove(t.mesh));
    g.terminals.length = 0;
    for (let i = 0; i < TUNE.sitesPerNight; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 16 + i * 9;
      makeSite(g.player.position.x + Math.cos(a) * r, g.player.position.z + Math.sin(a) * r);
    }
    toast('THE VEIL DROPS');
    phaseEl.textContent = 'NIGHT — HUNT';
    phaseEl.style.color = '#c39bff';
  } else {
    g.sites.forEach(s => g.scene.remove(s.ring));
    g.sites.length = 0;
    clearEnemies();
    g.projectiles.forEach(p => g.scene.remove(p.mesh));
    g.projectiles.length = 0;
    for (let i = 0; i < TUNE.terminalsPerDay; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 14 + i * 7;
      makeTerminal(g.player.position.x + Math.cos(a) * r, g.player.position.z + Math.sin(a) * r);
    }
    toast('DAWN — THE PAPER TRAIL');
    phaseEl.textContent = 'DAY — INVESTIGATE';
    phaseEl.style.color = '#9fb4d0';
  }
  updateObjective();
}

/* ---------- start / respawn ---------- */
document.getElementById('start').onclick = () => {
  document.getElementById('title').style.display = 'none';
  game.stats = CHARS[pick];
  game.hp = game.stats.hp;
  game.crest = 0;
  game.bodyMat.color.setHex(game.stats.color);
  game.running = true;
  last = performance.now();
  setPhase(false);
  updateHud();
};

document.getElementById('respawn').onclick = () => {
  document.getElementById('dead').style.display = 'none';
  game.alive = true;
  game.hp = game.stats.hp;
  game.crest = 0;
  game.player.position.set(0, 0, 0);
  updateHud();
};

/* ---------- loop ---------- */
let last = performance.now();

function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.running) return;

  updatePlayer(dt);
  updateEnemies(dt);
  updateProjectiles(dt);
  hackTerminals(dt);
  updateCamera(dt);
  updateEnvironment(dt, now * 0.001);

  if (!game.isNight && game.hp < game.stats.hp) game.hp = Math.min(game.stats.hp, game.hp + dt * 2.4);
  if (game.swingArc) game.swingArc.material.opacity = Math.max(0, game.swingArc.material.opacity - dt * 3.4);

  if (game.kavacha > 0) {
    game.bodyMat.emissive.setHex(0xff9a1f);
    game.bodyMat.emissiveIntensity = 0.9;
  } else {
    game.bodyMat.emissive.setHex(0x552d00);
    game.bodyMat.emissiveIntensity = 0.3;
  }

  updateHud();
  drawMinimap();
  game.renderer.render(game.scene, game.camera);
}

game.camera.position.set(0, 9, 14);
game.camera.lookAt(0, 1, 0);
loop();
