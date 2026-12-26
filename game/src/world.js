// world.js — the geography of Emberwick Vale: one valley, five
// beacons, a river that must be crossed at Stonebridge, and every
// road, landmark and collision fact the rest of the game reads.

export const WORLD = { w: 3600, h: 2600 };
export const VIEW = { w: 1280, h: 720 };

// The River Liss runs north to south; its centre line is a sine
// around x = 1780. Stonebridge (the only dry crossing) sits at
// y = 1480 where the east road meets it.
export const BRIDGE = { x: 1780, y: 1480, halfW: 330, halfH: 74 };
export function riverCenterX(y) {
  return 1780 + Math.sin(y * 0.0016) * 150 + Math.sin(y * 0.00043 + 1.7) * 90;
}
export const LAKE = { x: 3020, y: 430, rx: 430, ry: 250 };

export const LANDMARKS = [
  { id: 'village', name: 'Bramblewick Village', x: 640, y: 2060, kind: 'village' },
  { id: 'windmill', name: 'Millbrook Windmill', x: 520, y: 1180, kind: 'windmill' },
  { id: 'tower', name: 'Pinewatch Tower', x: 1180, y: 560, kind: 'tower' },
  { id: 'bridge', name: 'Stonebridge', x: 1780, y: 1480, kind: 'bridge' },
  { id: 'fields', name: 'Sunpetal Fields', x: 2520, y: 2020, kind: 'fields' },
  { id: 'shrine', name: 'The Listening Shrine', x: 2860, y: 1660, kind: 'shrine' },
  { id: 'spire', name: 'Auroraspire Lighthouse', x: 3150, y: 900, kind: 'lighthouse' },
  { id: 'lake', name: 'Mirrormere Lake', x: 3020, y: 430, kind: 'lake' },
];

// The quest: relight the five beacons in order. Each route is the
// road the golden guide-motes follow, so a player is never lost.
export const BEACONS = [
  { id: 'mill', name: 'Millbrook Beacon', place: 'Millbrook Windmill', x: 660, y: 1080,
    route: [[640, 1980], [560, 1660], [520, 1380], [600, 1160], [660, 1080]] },
  { id: 'pine', name: 'Pinewatch Beacon', place: 'Pinewatch Tower', x: 1300, y: 500,
    route: [[660, 1080], [760, 820], [980, 640], [1180, 560], [1300, 500]] },
  { id: 'bridge', name: 'Stonebridge Beacon', place: 'Stonebridge', x: 2180, y: 1420,
    route: [[1300, 500], [1420, 900], [1500, 1300], [1520, 1480], [1780, 1480], [2050, 1480], [2180, 1420]] },
  { id: 'petal', name: 'Sunpetal Beacon', place: 'Sunpetal Fields', x: 2860, y: 1580,
    route: [[2180, 1420], [2320, 1720], [2520, 1960], [2700, 1800], [2860, 1580]] },
  { id: 'aurora', name: 'Auroraspire Beacon', place: 'Auroraspire Lighthouse', x: 3150, y: 820,
    route: [[2860, 1580], [2960, 1280], [3060, 1040], [3150, 820]] },
];

export const HOUSES = [
  { x: 470, y: 1980, w: 150, h: 110, roof: '#a84a3a', wall: '#f2dfba' },
  { x: 820, y: 1960, w: 140, h: 104, roof: '#7a5aa0', wall: '#f6e8c8' },
  { x: 420, y: 2200, w: 132, h: 100, roof: '#3f7d74', wall: '#efe0bd' },
  { x: 880, y: 2190, w: 158, h: 112, roof: '#b5762f', wall: '#f8ecd0' },
  { x: 348, y: 1876, w: 170, h: 118, roof: '#93455c', wall: '#f4e3c0' },
  { x: 2380, y: 1880, w: 146, h: 106, roof: '#a84a3a', wall: '#f2dfba' },
  { x: 2660, y: 2160, w: 138, h: 100, roof: '#3f7d74', wall: '#efe0bd' },
  { x: 760, y: 1240, w: 128, h: 96, roof: '#b5762f', wall: '#f8ecd0' },
];

export const NPCS = [
  { id: 'maren', name: 'Elder Maren', role: 'keeper of the beacon law', x: 660, y: 2020,
    home: [660, 2020], coat: '#7a4a8c', hat: '#e8b64c', wander: 60,
    lines: ['The five beacons have gone dark, little courier.',
      'Follow the golden motes. Light them in order, and the vale will remember the way home.'] },
  { id: 'bram', name: 'Bram the Miller', role: 'Millbrook windmill', x: 700, y: 1210,
    home: [700, 1210], coat: '#b5762f', hat: '#f2dfba', wander: 70,
    lines: ['Wind is fair today. My sails have not turned this gladly in years.',
      'The cart by the village green? She is yours — roads love her, rivers do not.'] },
  { id: 'sella', name: 'Sella', role: 'fisher of the River Liss', x: 1560, y: 1400,
    home: [1560, 1400], coat: '#3f7d74', hat: '#d95f4b', wander: 46,
    lines: ['Mind the bridge stones, they sing when the river is high.',
      'East of the Liss the sunpetals open at dusk. Worth the walk. Worth the drive, too.'] },
  { id: 'tovin', name: 'Tovin', role: 'sunpetal farmer', x: 2500, y: 1980,
    home: [2500, 1980], coat: '#5d8a3c', hat: '#e8b64c', wander: 90,
    lines: ['Starpetals drift wherever the old light used to fall. Gather a few, eh?',
      'The shrine north of here listens. Nobody knows to what.'] },
  { id: 'wren', name: 'Wren', role: 'Auroraspire lightkeeper', x: 3060, y: 980,
    home: [3060, 980], coat: '#33526e', hat: '#f6e8c8', wander: 54,
    lines: ['I kept the lamp trimmed every night, waiting for the other four.',
      'Light mine last, courier, and watch what the vale does.'] },
];

// Roads the cart loves: drawn on the ground, faster to drive on.
export const ROADS = [
  [[640, 2260], [640, 1980], [560, 1660], [520, 1380], [560, 1180], [760, 900], [980, 640], [1180, 560], [1300, 500]],
  [[640, 1980], [980, 1900], [1320, 1720], [1520, 1520], [1780, 1480], [2080, 1480], [2320, 1720], [2520, 1960], [2700, 1800], [2860, 1580], [2960, 1280], [3060, 1040], [3150, 900]],
  [[1180, 560], [1420, 900], [1500, 1300], [1520, 1480]],
  [[640, 2060], [420, 2060], [300, 2260], [640, 2360], [980, 2260], [1200, 2060]],
];

export const FIELDS = [
  { x: 2240, y: 1860, w: 560, h: 300, hue: '#e9b949' },
  { x: 2380, y: 2220, w: 620, h: 260, hue: '#d97b3f' },
  { x: 300, y: 1480, w: 420, h: 240, hue: '#a9c25e' },
  { x: 900, y: 2260, w: 520, h: 240, hue: '#e3cf6b' },
];

// Twelve drifting starpetals to gather on the way.
export const STARPETALS = [
  [640, 1760], [520, 1300], [900, 760], [1240, 620], [1480, 1180], [1780, 1480],
  [2140, 1560], [2520, 2020], [2760, 1720], [2960, 1200], [3120, 960], [980, 2060],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

// Deterministic scatter so every visit grows the same forest.
export function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function nearRoad(x, y, pad) {
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < pad) return true;
    }
  }
  return false;
}

export function buildForest() {
  const trees = [];
  for (let gy = 90; gy < WORLD.h - 60; gy += 92) {
    for (let gx = 80; gx < WORLD.w - 60; gx += 92) {
      const jx = gx + (hash2(gx, gy) - 0.5) * 64;
      const jy = gy + (hash2(gy, gx) - 0.5) * 64;
      const pineBias = jy < 1050 || jx < 1450 ? 0.72 : 0.3;
      const density = (jx < 1550 && jy < 1250) ? 0.86 : 0.34; // Pinewatch wood
      if (hash2(gx * 3, gy * 7) > density) continue;
      if (Math.abs(jx - riverCenterX(jy)) < 190) continue;
      const lakeD = ((jx - LAKE.x) / (LAKE.rx + 70)) ** 2 + ((jy - LAKE.y) / (LAKE.ry + 60)) ** 2;
      if (lakeD < 1) continue;
      if (nearRoad(jx, jy, 96)) continue;
      if (HOUSES.some(h => Math.abs(jx - h.x) < h.w && Math.abs(jy - h.y) < h.h)) continue;
      if (LANDMARKS.some(l => Math.hypot(jx - l.x, jy - l.y) < 190)) continue;
      if (FIELDS.some(f => jx > f.x - 40 && jx < f.x + f.w + 40 && jy > f.y - 40 && jy < f.y + f.h + 40)) continue;
      if (jx > 2780 && jy < 1150 && hash2(gx, gy * 9) < 0.55) continue; // rocky spire slopes
      trees.push({ x: jx, y: jy, s: 0.8 + hash2(gx * 5, gy) * 0.55,
        pine: hash2(gx, gy * 13) < pineBias, tone: hash2(gx * 11, gy * 3) });
    }
  }
  return trees;
}

export const MOUNTAINS = [
  [2860, 210, 300], [3220, 150, 360], [3480, 320, 320], [3300, 620, 260],
  [2620, 120, 240], [3520, 90, 300], [2980, 760, 200], [240, 180, 260], [90, 520, 220],
].map(([x, y, s]) => ({ x, y, s }));

// Can a body of radius r stand at (x, y)? Water says no, except on
// Stonebridge; houses and landmark stones say no; the vale's rim
// of hills says no.
export function blocked(x, y, r, trees) {
  if (x < 70 + r || y < 70 + r || x > WORLD.w - 70 - r || y > WORLD.h - 70 - r) return true;
  const onBridge = Math.abs(x - BRIDGE.x) < BRIDGE.halfW && Math.abs(y - BRIDGE.y) < BRIDGE.halfH - 8;
  if (!onBridge && Math.abs(x - riverCenterX(y)) < 118 + r * 0.4) return true;
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1.02) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + r * 0.55 && Math.abs(y - h.y + 14) < h.h / 2 + r * 0.4) return true;
  }
  for (const b of BEACONS) if (Math.hypot(x - b.x, y - b.y) < 30 + r * 0.5) return true;
  if (Math.hypot(x - 520, y - 1180) < 58 + r * 0.5) return true;   // windmill
  if (Math.hypot(x - 1180, y - 560) < 52 + r * 0.5) return true;   // tower
  if (Math.hypot(x - 3150, y - 900) < 62 + r * 0.5) return true;   // lighthouse
  if (Math.hypot(x - 2860, y - 1660) < 54 + r * 0.5) return true;  // shrine stones
  if (trees) {
    for (const t of trees) {
      if (Math.abs(t.x - x) > 60 || Math.abs(t.y - y) > 60) continue;
      if (Math.hypot(x - t.x, y - t.y + 6) < 15 * t.s + r * 0.45) return true;
    }
  }
  return false;
}

export function onRoad(x, y) { return nearRoad(x, y, 58); }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
