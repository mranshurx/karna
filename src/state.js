import * as THREE from 'three';

export const game = {
  scene:null, camera:null, renderer:null,
  player:null, playerBody:null, aura:null,
  colliders:[], sites:[], enemies:[], terminals:[], projectiles:[],
  keys:{}, yaw:0, pitch:0.32,
  vel:new THREE.Vector3(),
  stats:null, hp:100, crest:0, kavacha:0, invuln:0,
  alive:true, grounded:true, running:false, isNight:false, nightT:0,
  kills:0, intel:0, sitesCleared:0
};
