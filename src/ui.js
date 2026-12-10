import { game } from './state.js';

const hpEl = () => document.getElementById('hp');
const crestEl = () => document.getElementById('crest');
const toastEl = () => document.getElementById('toast');

export function toast(text) {
  const el = toastEl();
  el.textContent = text;
  el.style.opacity = 1;
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.style.opacity = 0), 1400);
}

export function updateHud() {
  hpEl().style.width = (game.hp / game.stats.hp) * 100 + '%';
  crestEl().style.width = game.crest + '%';
}

export function updateObjective() {
  const el = document.getElementById('objective');
  if (game.isNight) {
    const left = game.sites.filter(s => !s.cleared).length;
    el.textContent = `Sever the ritual sites. ${left} remain. Enemies drop crest — hold Q to arm Kavacha.`;
  } else {
    el.textContent = `Find a cyan terminal and hold E to hack it. ${game.intel} intel recovered. Press T to meditate into night.`;
  }
}

const ctx = () => document.getElementById('minimap').getContext('2d');

export function drawMinimap() {
  const c = ctx(), g = game, R = 75, S = 0.62;
  c.clearRect(0, 0, 150, 150);
  c.fillStyle = 'rgba(12,16,24,.55)';
  c.fillRect(0, 0, 150, 150);
  c.save();
  c.translate(R, R);
  c.rotate(-g.yaw);

  g.colliders.forEach(b => {
    const dx = (b.x - g.player.position.x) * S;
    const dz = (b.z - g.player.position.z) * S;
    if (Math.hypot(dx, dz) > 100) return;
    c.fillStyle = 'rgba(140,160,190,.35)';
    c.fillRect(dx - b.hw * S, dz - b.hd * S, b.hw * 2 * S, b.hd * 2 * S);
  });
  g.sites.forEach(s => {
    if (s.cleared) return;
    c.fillStyle = '#a06bff';
    c.beginPath();
    c.arc((s.x - g.player.position.x) * S, (s.z - g.player.position.z) * S, 3, 0, 7);
    c.fill();
  });
  g.terminals.forEach(t => {
    if (t.hacked) return;
    c.fillStyle = '#2fd8d8';
    c.fillRect((t.x - g.player.position.x) * S - 2, (t.z - g.player.position.z) * S - 2, 4, 4);
  });
  g.enemies.forEach(e => {
    if (!e.alive) return;
    c.fillStyle = '#ff5555';
    c.beginPath();
    c.arc((e.mesh.position.x - g.player.position.x) * S, (e.mesh.position.z - g.player.position.z) * S, 2, 0, 7);
    c.fill();
  });
  c.restore();

  c.fillStyle = '#f2b53c';
  c.beginPath();
  c.moveTo(R, R - 6); c.lineTo(R - 4.5, R + 5); c.lineTo(R + 4.5, R + 5);
  c.closePath(); c.fill();
}
