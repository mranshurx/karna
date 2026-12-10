export const WORLD = { half: 128, cell: 26, ground: 300, fogNear: 40, fogFar: 170 };

export const CHARS = {
  vikram: { name:'Vikram', role:'Karna reincarnate — balanced', color:0xe0a24a, hp:100, speed:8.4, dmg:22, hack:1.5 },
  meera:  { name:'Meera',  role:'Hacker — fast, fragile, quick hands', color:0x4fd1c5, hp:72,  speed:10.6, dmg:17, hack:0.8 },
  kabir:  { name:'Kabir',  role:'Bruiser — slow, heavy, soaks damage', color:0xb0705a, hp:145, speed:6.6, dmg:33, hack:2.1 }
};

export const TUNE = {
  gravity: 22, jump: 8.5, sprint: 1.45,
  atkCooldown: 0.42, atkRange: 3.1, atkArc: 0.35,
  spearCooldown: 0.75, spearCost: 15, spearDamage: 60,
  burstCost: 50, burstTime: 8, burstMult: 2.6,
  hitInvuln: 0.5, crestPerKill: 16, crestPerSite: 30,
  enemyAggro: 26, enemyReach: 2.3, enemyCooldown: 1.15,
  sitesPerNight: 3, terminalsPerDay: 3
};
