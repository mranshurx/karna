import * as THREE from 'three';
import { game } from './state.js';
import { TUNE } from './config.js';
import { toast, updateObjective } from './ui.js';

const spearGeo = new THREE.ConeGeometry(0.16, 1.5, 6);
const spearMat = new THREE.MeshBasicMaterial({ color:0xffcf5c });

export function createSwingArc() {
  const arc = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 3.0, 16, 1, -0.9, 1.8),
    new THREE.MeshBasicMaterial({ color:0xffd479, transparent:true, opacity:0, side:THREE.DoubleSide })
  );
  arc.rotation.x = -Math.PI / 2;
  arc.position.y = 0.9;
  game.player.add(arc);
  game.swingArc = arc;
}

export function swing() {
  const g = game;
  if (!g.alive || g.atkCd > 0) return;
  g.atkCd = TUNE.atkCooldown;
  const dir = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
  const dmg = g.stats.dmg * (g.kavacha > 0 ? TUNE.burstMult : 1);

  g.enemies.forEach(e => {
    if (!e.alive) return;
    const to = e.mesh.position.clone().sub(g.player.position).setY(0);
    if (to.length() < TUNE.atkRange && to.normalize().dot(dir) > TUNE.atkArc) hitEnemy(e, dmg);
  });

  g.swingArc.rotation.z = -g.yaw;
  g.swingArc.material.opacity = 0.85;
}

export function hitEnemy(e, dmg) {
  const g = game;
  e.hp -= dmg;
  const dir = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
  e.mesh.position.addScaledVector(dir, 0.55);

  if (e.hp <= 0) {
    e.alive = false;
    g.kills++;
    g.crest = Math.min(100, g.crest + TUNE.crestPerKill);
    g.scene.remove(e.mesh);
    if (e.site) {
      e.site.left--;
      if (e.site.left <= 0 && !e.site.cleared) {
        e.site.cleared = true;
        g.sitesCleared++;
        g.crest = Math.min(100, g.crest + TUNE.crestPerSite);
        toast('RITUAL SEVERED');
      }
    }
    updateObjective();
  }
}

export function throwSpear() {
  const g = game;
  if (!g.alive || g.spearCd > 0 || g.crest < TUNE.spearCost) return;
  g.crest -= TUNE.spearCost;
  g.spearCd = TUNE.spearCooldown;
  const dir = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
  const m = new THREE.Mesh(spearGeo, spearMat);
  m.position.copy(g.player.position).addScaledVector(dir, 1).setY(1.2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.scene.add(m);
  g.projectiles.push({ mesh:m, dir, life:1.6 });
}

export function updateProjectiles(dt) {
  const g = game;
  for (let i = g.projectiles.length - 1; i >= 0; i--) {
    const p = g.projectiles[i];
    p.mesh.position.addScaledVector(p.dir, 26 * dt);
    p.life -= dt;
    let done = p.life <= 0;
    g.enemies.forEach(e => {
      if (e.alive && p.mesh.position.distanceTo(e.mesh.position) < 1.5) {
        hitEnemy(e, TUNE.spearDamage);
        done = true;
      }
    });
    if (done) { g.scene.remove(p.mesh); g.projectiles.splice(i, 1); }
  }
}

export function burst() {
  const g = game;
  if (!g.alive || g.crest < TUNE.burstCost) return;
  g.crest -= TUNE.burstCost;
  g.kavacha = TUNE.burstTime;
  toast('KAVACHA — SURYA SHIELD');
}

export function hurt(n) {
  const g = game;
  if (!g.alive || g.invuln > 0 || g.kavacha > 0) return;
  g.hp -= n;
  g.invuln = TUNE.hitInvuln;
  if (g.hp <= 0) { g.hp = 0; die(); }
}

export function die() {
  const g = game;
  g.alive = false;
  document.getElementById('deadstat').textContent =
    `Asuras slain: ${g.kills} · Rituals severed: ${g.sitesCleared}`;
  document.getElementById('dead').style.display = 'flex';
}
