import * as THREE from 'three';
import { game } from './state.js';
import { TUNE } from './config.js';
import { resolveCollisions } from './world.js';

export function createPlayer() {
  const p = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color:0xe0a24a, roughness:.5, emissive:0x552d00, emissiveIntensity:.3 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.85, 4, 8), bodyMat);
  body.position.y = 0.9; body.castShadow = true; p.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    new THREE.MeshStandardMaterial({ color:0xd9a978, roughness:.6 })
  );
  head.position.y = 1.62; head.castShadow = true; p.add(head);

  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 12),
    new THREE.MeshBasicMaterial({ color:0xffc247, transparent:true, opacity:0, side:THREE.DoubleSide })
  );
  aura.position.y = 0.95; p.add(aura);

  game.scene.add(p);
  game.player = p;
  game.playerBody = body;
  game.bodyMat = bodyMat;
  game.aura = aura;
}

export function updatePlayer(dt) {
  const g = game;
  if (g.atkCd > 0) g.atkCd -= dt;
  if (g.spearCd > 0) g.spearCd -= dt;
  if (g.invuln > 0) g.invuln -= dt;
  if (g.kavacha > 0) { g.kavacha -= dt; if (g.kavacha < 0) g.kavacha = 0; }

  const t = performance.now() * 0.001;
  g.aura.material.opacity = g.kavacha > 0 ? 0.18 + Math.sin(t * 9) * 0.06 : 0;

  if (!g.alive) return;

  const f = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
  const r = new THREE.Vector3(-f.z, 0, f.x);
  const mv = new THREE.Vector3();
  if (g.keys.KeyW) mv.add(f);
  if (g.keys.KeyS) mv.sub(f);
  if (g.keys.KeyD) mv.add(r);
  if (g.keys.KeyA) mv.sub(r);

  const sprinting = !!(g.keys.ShiftLeft || g.keys.ShiftRight);
  const speed = g.stats.speed * (sprinting ? TUNE.sprint : 1) * (g.kavacha > 0 ? 1.5 : 1);
  if (mv.lengthSq() > 0) mv.normalize().multiplyScalar(speed);
  g.vel.x = mv.x; g.vel.z = mv.z;
  g.vel.y -= TUNE.gravity * dt;

  g.player.position.addScaledVector(g.vel, dt);
  if (g.player.position.y <= 0) { g.player.position.y = 0; g.vel.y = 0; g.grounded = true; }
  resolveCollisions();

  g.playerBody.rotation.y = THREE.MathUtils.lerp(
    g.playerBody.rotation.y,
    Math.atan2(mv.x || f.x, mv.z || f.z),
    0.2
  );
}

export function updateCamera(dt) {
  const g = game;
  const off = new THREE.Vector3(
    Math.sin(g.yaw) * Math.cos(g.pitch),
    Math.sin(g.pitch),
    Math.cos(g.yaw) * Math.cos(g.pitch)
  ).multiplyScalar(9);
  const want = g.player.position.clone().add(off).add(new THREE.Vector3(0, 2, 0));
  g.camera.position.lerp(want, Math.min(1, dt * 9));
  g.camera.lookAt(g.player.position.x, g.player.position.y + 1.3, g.player.position.z);
}
