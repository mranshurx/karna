import * as THREE from 'three';
import { game } from './state.js';
import { WORLD } from './config.js';

export function buildWorld() {
  const scene = game.scene;
  scene.background = new THREE.Color(0x9fc4e8);
  scene.fog = new THREE.Fog(0x9fc4e8, WORLD.fogNear, WORLD.fogFar);

  const hemi = new THREE.HemisphereLight(0xbfd8f5, 0x2a3140, 0.85);
  scene.add(hemi);
  game.hemi = hemi;

  const sun = new THREE.DirectionalLight(0xfff2d0, 1.15);
  sun.position.set(60, 90, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera;
  c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 280;
  scene.add(sun);
  game.sun = sun;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.ground, WORLD.ground),
    new THREE.MeshStandardMaterial({ color:0x2b3038, roughness:.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color:0x1d2128, roughness:1 });
  for (let i = -4; i <= 4; i++) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(9, WORLD.ground), roadMat);
    a.rotation.x = -Math.PI / 2; a.position.set(i * WORLD.cell, 0.01, 0); scene.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.ground, 9), roadMat);
    b.rotation.x = -Math.PI / 2; b.position.set(0, 0.012, i * WORLD.cell); scene.add(b);
  }

  game.buildingMats = [0x3d4655, 0x4a5464, 0x333b48].map(col =>
    new THREE.MeshStandardMaterial({ color: col, roughness:.8, emissive:0x0a1220, emissiveIntensity:0 })
  );
  const geo = new THREE.BoxGeometry(1, 1, 1);

  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      if (gx === 0 && gz === 0) continue;
      const n = 1 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) {
        const w = 5 + Math.random() * 7;
        const d = 5 + Math.random() * 7;
        const h = 7 + Math.random() * 30;
        const x = gx * WORLD.cell + (Math.random() - .5) * 7;
        const z = gz * WORLD.cell + (Math.random() - .5) * 7;
        const m = new THREE.Mesh(geo, game.buildingMats[Math.floor(Math.random() * 3)]);
        m.scale.set(w, h, d);
        m.position.set(x, h / 2, z);
        m.castShadow = m.receiveShadow = true;
        scene.add(m);
        game.colliders.push({ x, z, hw: w / 2, hd: d / 2 });
      }
    }
  }
}

export function updateEnvironment(dt, t) {
  const g = game;
  g.nightT += ((g.isNight ? 1 : 0) - g.nightT) * Math.min(1, dt * 1.6);
  g.scene.background.setHex(0x9fc4e8).lerp(new THREE.Color(0x080d18), g.nightT);
  g.scene.fog.color.copy(g.scene.background);
  g.sun.intensity = 1.15 * (1 - g.nightT) + 0.16;
  g.hemi.intensity = 0.85 * (1 - g.nightT) + 0.22;
  g.buildingMats.forEach(m => m.emissiveIntensity = g.nightT * 0.55);
  const a = t * 0.05;
  g.sun.position.set(Math.cos(a) * 90, 80 * (1 - g.nightT) + 24, Math.sin(a) * 90);
}

export function resolveCollisions() {
  const p = game.player.position, r = 0.55;
  game.colliders.forEach(c => {
    const dx = p.x - c.x, dz = p.z - c.z;
    const ox = c.hw + r - Math.abs(dx);
    const oz = c.hd + r - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) p.x += Math.sign(dx || 1) * ox;
      else p.z += Math.sign(dz || 1) * oz;
    }
  });
  const lim = WORLD.half;
  p.x = Math.max(-lim, Math.min(lim, p.x));
  p.z = Math.max(-lim, Math.min(lim, p.z));
}
