import * as THREE from 'three';
import { game } from './state.js';
import { TUNE } from './config.js';
import { hurt } from './combat.js';

const bodyMat = new THREE.MeshStandardMaterial({ color:0x5a1f2e, roughness:.7, emissive:0x8c1f2e, emissiveIntensity:.55 });
const eyeMat = new THREE.MeshBasicMaterial({ color:0xff4a4a });

export function spawnEnemy(x, z, tough, site) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 7), bodyMat);
  b.position.y = 0.85; b.castShadow = true; g.add(b);
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), eyeMat);
  e1.position.set(-0.16, 1.35, 0.34); g.add(e1);
  const e2 = e1.clone(); e2.position.x = 0.16; g.add(e2);
  g.position.set(x, 0, z);
  game.scene.add(g);

  const e = { mesh:g, hp: tough ? 75 : 42, dmg: tough ? 16 : 10, speed: tough ? 5.2 : 4.4, cd:0, alive:true, site };
  game.enemies.push(e);
  return e;
}

export function updateEnemies(dt) {
  const g = game;
  g.enemies.forEach(e => {
    if (!e.alive) return;
    const d = e.mesh.position.distanceTo(g.player.position);
    e.mesh.rotation.y = Math.atan2(g.player.position.x - e.mesh.position.x, g.player.position.z - e.mesh.position.z);
    if (d < TUNE.enemyAggro) {
      const dir = g.player.position.clone().sub(e.mesh.position).setY(0).normalize();
      e.mesh.position.addScaledVector(dir, e.speed * dt);
    }
    e.cd -= dt;
    if (d < TUNE.enemyReach && e.cd <= 0) { e.cd = TUNE.enemyCooldown; hurt(e.dmg); }
  });
}

export function clearEnemies() {
  game.enemies.forEach(e => { if (e.alive) game.scene.remove(e.mesh); });
  game.enemies.length = 0;
}
