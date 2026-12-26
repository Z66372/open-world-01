// main.js — Emberwick Vale: The Five Beacons. An open-world courier
// adventure: cross one hand-painted valley on foot or by cart,
// talk to its people, follow the golden route, and relight the
// five beacons from Bramblewick Village to Auroraspire Lighthouse.

import {
  WORLD, VIEW, BEACONS, LANDMARKS, HOUSES, NPCS, ROADS, FIELDS, LAKE, BRIDGE,
  STARPETALS, buildForest, blocked, onRoad, riverCenterX, dist, hash2,
} from './world.js';
import {
  makeGround, drawTree, drawHouse, drawWindmill, drawTower, drawLighthouse,
  drawShrine, drawBeacon, drawTraveller, drawCart, drawStarpetal,
  drawBridgeRails, roundRect,
} from './art.js';
import { ValeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ground = makeGround();
const trees = buildForest();
const audio = new ValeAudio();

const game = {
  screen: 'title', helpReturn: 'title', time: 0, playTime: 0,
  stage: 0, // 0 talk to Maren, 1..5 light beacon stage-1, 6 done
  lit: [false, false, false, false, false],
  petals: 0, muted: false, driving: false,
  player: { x: 650, y: 2140, vx: 0, vy: 0, face: 1, walk: 0, moving: false, stamina: 1 },
  cart: { x: 820, y: 2110, angle: -0.5, speed: 0, wheel: 0 },
  cam: { x: 650, y: 2060 }, dialogue: null, waypoint: null,
  toast: null, banner: null, bannerPlace: '', particles: [],
  pendingComplete: 0, best: null, finishedAt: 0, bumpCooldown: 0, stepSound: 0,
};
try { game.best = JSON.parse(localStorage.getItem('emberwick-best') || 'null'); } catch { game.best = null; }
const npcs = NPCS.map(n => ({ ...n, tx: n.x, ty: n.y, face: 1, walk: Math.random() * 6, wait: Math.random() * 3, line: 0 }));
const petals = STARPETALS.map(p => ({ ...p }));
const keys = new Set();
let buttons = [];

function resetGame(toTitle = false) {
  game.stage = 0; game.lit = [false, false, false, false, false];
  game.petals = 0; game.playTime = 0; game.driving = false;
  game.player = { x: 650, y: 2140, vx: 0, vy: 0, face: 1, walk: 0, moving: false, stamina: 1 };
  game.cart = { x: 820, y: 2110, angle: -0.5, speed: 0, wheel: 0 };
  game.cam = { x: 650, y: 2060 };
  game.dialogue = null; game.waypoint = null; game.toast = null;
  game.banner = null; game.bannerPlace = ''; game.particles = [];
  game.pendingComplete = 0; game.finishedAt = 0;
  for (const p of petals) p.taken = false;
  for (const n of npcs) { n.x = n.home[0]; n.y = n.home[1]; n.tx = n.x; n.ty = n.y; n.line = 0; }
  game.screen = toTitle ? 'title' : 'play';
}

function objective() {
  if (game.stage === 0) {
    const m = npcs[0];
    return { title: 'The Five Beacons', text: 'Talk to Elder Maren in Bramblewick Village', x: m.x, y: m.y };
  }
  if (game.stage <= 5) {
    const b = BEACONS[game.stage - 1];
    return { title: `Task — beacon ${game.stage} of 5`,
      text: `Relight the ${b.name} at ${b.place}`, x: b.x, y: b.y };
  }
  return { title: 'The vale is lit', text: 'All five beacons burn — explore freely, courier', x: 3150, y: 900 };
}

function toast(text, secs = 3.6) { game.toast = { text, t: secs }; }
function heroPos() { return game.driving ? game.cart : game.player; }

function burst(x, y, colors, n = 42, power = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random() * 0.7) * power;
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: 0.9 + Math.random() * 0.9, max: 1.8, r: 2.4 + Math.random() * 3.6,
      color: colors[i % colors.length], grav: 190 });
  }
}

function fireworks() {
  const colors = ['#ffd98a', '#e86a8a', '#7cc0d8', '#a9d97c', '#f2a65a'];
  for (let k = 0; k < 5; k++) {
    burst(game.cam.x + (Math.random() - 0.5) * 900, game.cam.y - 240 - Math.random() * 160,
      colors, 46, 320);
  }
}

// ---------- input ----------
function pressInteract() {
  audio.ensure();
  if (game.screen !== 'play') return;
  if (game.dialogue) { advanceDialogue(); return; }
  if (game.driving) { exitCart(); return; }
  const p = game.player;
  const bi = BEACONS.findIndex(b => dist(p.x, p.y, b.x, b.y) < 118);
  if (bi >= 0) { lightBeacon(bi); return; }
  const npc = npcs.find(n => dist(p.x, p.y, n.x, n.y) < 100);
  if (npc) {
    game.dialogue = { npc, line: 0 };
    audio.talk();
    return;
  }
  if (dist(p.x, p.y, game.cart.x, game.cart.y) < 112) { boardCart(); return; }
  toast('Nothing to do here — follow the golden motes, or press M for the map.');
}

function advanceDialogue() {
  const d = game.dialogue;
  if (!d) return;
  audio.talk();
  if (d.line < d.npc.lines.length - 1) { d.line++; return; }
  const wasMaren = d.npc.id === 'maren';
  game.dialogue = null;
  if (wasMaren && game.stage === 0) {
    game.stage = 1;
    toast('Quest begun: relight the five beacons. The cart by the green is yours — press E beside it.');
    burst(game.player.x, game.player.y - 70, ['#ffd98a', '#f2a65a'], 26, 170);
  }
}

function lightBeacon(i) {
  const b = BEACONS[i];
  if (game.lit[i]) { toast(`The ${b.name} already burns bright.`); return; }
  if (game.stage === 0) { toast('Elder Maren must send you first — she waits by the village green.'); return; }
  if (i !== game.stage - 1) {
    toast(`The beacons light in order. Next: the ${BEACONS[game.stage - 1].name}.`);
    return;
  }
  game.lit[i] = true;
  game.stage++;
  audio.beacon();
  burst(b.x, b.y - 110, ['#ffd98a', '#f2a65a', '#e86a4b', '#fff3c8'], 70, 330);
  if (game.stage > 5) {
    game.finishedAt = game.playTime;
    game.pendingComplete = 1.6;
    audio.fanfare();
    fireworks();
    toast('The fifth beacon catches — Auroraspire answers!');
    const prev = game.best;
    if (!prev || game.finishedAt < prev.time || game.petals > prev.petals) {
      game.best = { time: Math.round(game.finishedAt), petals: game.petals };
      try { localStorage.setItem('emberwick-best', JSON.stringify(game.best)); } catch { /* private mode */ }
    }
  } else {
    toast(`${b.name} lit (${i + 1} of 5). Next: ${BEACONS[game.stage - 1].name} — follow the motes.`);
  }
}

function boardCart() {
  game.driving = true;
  game.cart.speed = 0;
  audio.board();
  toast('Driving the courier cart — W/S throttle and brake, A/D steer, E to hop off.');
}

function exitCart() {
  const c = game.cart;
  const side = c.angle + Math.PI / 2;
  let placed = false;
  for (const [dx, dy] of [[Math.cos(side) * 74, Math.sin(side) * 74],
                          [-Math.cos(side) * 74, -Math.sin(side) * 74],
                          [-Math.cos(c.angle) * 92, -Math.sin(c.angle) * 92]]) {
    if (!blocked(c.x + dx, c.y + dy, 20, trees)) {
      game.player.x = c.x + dx; game.player.y = c.y + dy; placed = true; break;
    }
  }
  if (!placed) { game.player.x = c.x; game.player.y = c.y + 80; }
  game.player.vx = 0; game.player.vy = 0;
  c.speed = 0;
  game.driving = false;
  audio.board();
}

function toggleMute() {
  game.muted = !game.muted;
  audio.ensure(); audio.setMuted(game.muted);
  toast(game.muted ? 'Sound off.' : 'Sound on.');
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  audio.ensure();
  const s = game.screen;
  if (e.code === 'KeyM') {
    if (s === 'play') { game.screen = 'map'; audio.ui(); }
    else if (s === 'map') { game.screen = 'play'; audio.ui(); }
  } else if (e.code === 'KeyN') toggleMute();
  else if (e.code === 'KeyH') {
    if (s === 'play' || s === 'title') { game.helpReturn = s; game.screen = 'help'; audio.ui(); }
    else if (s === 'help') game.screen = game.helpReturn;
  } else if (e.code === 'KeyP') {
    if (s === 'play') { game.screen = 'pause'; audio.ui(); }
    else if (s === 'pause') game.screen = 'play';
  } else if (e.code === 'Escape') {
    if (s === 'map' || s === 'pause') game.screen = 'play';
    else if (s === 'help') game.screen = game.helpReturn;
    else if (s === 'play') { if (game.dialogue) game.dialogue = null; else game.screen = 'pause'; }
  } else if (e.code === 'KeyE' || e.code === 'Space') pressInteract();
  else if (e.code === 'KeyR') {
    if (s === 'play' || s === 'pause' || s === 'complete') { resetGame(); toast('A new morning in Emberwick Vale.'); }
  } else if (e.code === 'Enter') {
    if (s === 'title') { resetGame(); toast('Talk to Elder Maren by the village green.'); }
    else if (s === 'complete') game.screen = 'play';
    else if (s === 'pause') game.screen = 'play';
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('pointerdown', (e) => {
  audio.ensure();
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * VIEW.w / rect.width;
  const my = (e.clientY - rect.top) * VIEW.h / rect.height;
  const btn = buttons.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
  if (btn) { audio.ui(); btn.action(); return; }
  if (game.screen === 'map') {
    const m = mapRect();
    if (mx >= m.x && mx <= m.x + m.w && my >= m.y && my <= m.y + m.h) {
      game.waypoint = { x: (mx - m.x) / m.w * WORLD.w, y: (my - m.y) / m.h * WORLD.h };
      toast('Waypoint pinned on the map.');
      audio.ui();
    }
    return;
  }
  if (game.screen !== 'play') return;
  if (game.dialogue) { advanceDialogue(); return; }
  // Click the minimap or the world to pin a waypoint.
  const mini = { x: VIEW.w - 276, y: 18, w: 258, h: 186 };
  if (mx >= mini.x && mx <= mini.x + mini.w && my >= mini.y && my <= mini.y + mini.h) {
    game.waypoint = { x: (mx - mini.x) / mini.w * WORLD.w, y: (my - mini.y) / mini.h * WORLD.h };
  } else {
    game.waypoint = { x: game.cam.x + mx - VIEW.w / 2, y: game.cam.y + my - VIEW.h / 2 };
  }
  toast('Waypoint pinned — the compass ribbon will point to it.');
  audio.ui();
});

// ---------- simulation ----------
function update(dt) {
  game.time += dt;
  // Particles live on every screen so title and finale stay alive.
  for (const p of game.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.grav || 0) * dt; p.vx *= (1 - dt * 0.7);
  }
  game.particles = game.particles.filter(p => p.life > 0);
  if (game.toast) { game.toast.t -= dt; if (game.toast.t <= 0) game.toast = null; }
  if (game.banner) { game.banner.t -= dt; if (game.banner.t <= 0) game.banner = null; }
  if (game.screen === 'title') {
    game.cam.x = 650 + Math.sin(game.time * 0.07) * 260;
    game.cam.y = 2000 + Math.cos(game.time * 0.05) * 120;
    updateNpcs(dt);
    return;
  }
  if (game.screen !== 'play') return;
  game.playTime += dt;
  game.bumpCooldown = Math.max(0, game.bumpCooldown - dt);

  if (game.pendingComplete > 0) {
    game.pendingComplete -= dt;
    if (Math.random() < dt * 2.4) fireworks();
    if (game.pendingComplete <= 0) game.screen = 'complete';
  }

  const up = keys.has('KeyW') || keys.has('ArrowUp');
  const down = keys.has('KeyS') || keys.has('ArrowDown');
  const left = keys.has('KeyA') || keys.has('ArrowLeft');
  const right = keys.has('KeyD') || keys.has('ArrowRight');

  if (game.driving) updateCart(dt, up, down, left, right);
  else if (!game.dialogue) updatePlayer(dt, up, down, left, right);
  else game.player.moving = false;

  updateNpcs(dt);

  // Starpetals drift into the satchel.
  const hero = heroPos();
  for (const p of petals) {
    if (!p.taken && dist(hero.x, hero.y, p.x, p.y) < 62) {
      p.taken = true; game.petals++;
      audio.petal();
      burst(p.x, p.y, ['#ffd98a', '#f6c453', '#fff3c8'], 20, 150);
      toast(`Starpetal gathered (${game.petals} of 12).`);
    }
  }

  // Place banners as landmarks are reached.
  let nearest = null, nd = 1e9;
  for (const l of LANDMARKS) {
    const d = dist(hero.x, hero.y, l.x, l.y);
    if (d < nd) { nd = d; nearest = l; }
  }
  if (nearest && nd < 330 && nearest.name !== game.bannerPlace) {
    game.bannerPlace = nearest.name;
    game.banner = { text: nearest.name, t: 3.2 };
  } else if (nd > 520) game.bannerPlace = '';

  // Camera glides after the hero with a little look-ahead.
  const look = game.driving
    ? { x: Math.cos(game.cart.angle) * game.cart.speed * 0.34, y: Math.sin(game.cart.angle) * game.cart.speed * 0.34 }
    : { x: game.player.vx * 0.32, y: game.player.vy * 0.32 };
  const tx = clamp(hero.x + look.x, VIEW.w / 2 - 60, WORLD.w - VIEW.w / 2 + 60);
  const ty = clamp(hero.y + look.y, VIEW.h / 2 - 40, WORLD.h - VIEW.h / 2 + 40);
  const k = 1 - Math.exp(-dt * 3.4);
  game.cam.x += (tx - game.cam.x) * k;
  game.cam.y += (ty - game.cam.y) * k;

  // Ambient drifting petals and fireflies around the camera.
  if (Math.random() < dt * 7) {
    game.particles.push({
      x: game.cam.x + (Math.random() - 0.5) * VIEW.w,
      y: game.cam.y + (Math.random() - 0.5) * VIEW.h,
      vx: 14 + Math.random() * 22, vy: 10 + Math.random() * 16,
      life: 3.4, max: 3.4, r: 2 + Math.random() * 2.4,
      color: Math.random() < 0.5 ? 'rgba(255,214,140,0.9)' : 'rgba(246,200,210,0.9)', grav: -6,
    });
  }
  audio.update(dt, game.driving ? game.cart.speed : 0);
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function updatePlayer(dt, up, down, left, right) {
  const p = game.player;
  let dx = (right ? 1 : 0) - (left ? 1 : 0);
  let dy = (down ? 1 : 0) - (up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  const sprinting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && p.stamina > 0.02 && len > 0;
  const speed = sprinting ? 372 : 238;
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.34);
  else p.stamina = Math.min(1, p.stamina + dt * 0.22);
  const tvx = len ? dx / len * speed : 0;
  const tvy = len ? dy / len * speed : 0;
  const k = 1 - Math.exp(-dt * 10);
  p.vx += (tvx - p.vx) * k;
  p.vy += (tvy - p.vy) * k;
  if (!blocked(p.x + p.vx * dt, p.y, 20, trees)) p.x += p.vx * dt; else p.vx = 0;
  if (!blocked(p.x, p.y + p.vy * dt, 20, trees)) p.y += p.vy * dt; else p.vy = 0;
  p.moving = Math.hypot(p.vx, p.vy) > 26;
  if (p.moving) {
    p.walk += dt * (sprinting ? 13.5 : 10);
    if (Math.abs(p.vx) > 18) p.face = p.vx > 0 ? 1 : -1;
    game.stepSound -= dt;
    if (game.stepSound <= 0) { audio.footstep(); game.stepSound = sprinting ? 0.27 : 0.36; }
  }
}

function updateCart(dt, up, down, left, right) {
  const c = game.cart;
  const road = onRoad(c.x, c.y) || (Math.abs(c.x - BRIDGE.x) < BRIDGE.halfW && Math.abs(c.y - BRIDGE.y) < BRIDGE.halfH);
  const maxF = road ? 545 : 335;
  if (up) c.speed += 430 * dt;
  else if (down) c.speed -= (c.speed > 8 ? 620 : 300) * dt;
  else c.speed -= c.speed * dt * 0.55;
  c.speed = clamp(c.speed, -185, maxF);
  if (Math.abs(c.speed) > 4) {
    const steer = (right ? 1 : 0) - (left ? 1 : 0);
    c.angle += steer * dt * 1.85 * clamp(c.speed / 300, -1, 1);
  }
  const nx = c.x + Math.cos(c.angle) * c.speed * dt;
  const ny = c.y + Math.sin(c.angle) * c.speed * dt;
  if (!blocked(nx, ny, 36, trees)) { c.x = nx; c.y = ny; }
  else if (!blocked(nx, c.y, 36, trees)) { c.x = nx; c.speed *= 0.55; }
  else if (!blocked(c.x, ny, 36, trees)) { c.y = ny; c.speed *= 0.55; }
  else {
    if (Math.abs(c.speed) > 130 && game.bumpCooldown <= 0) {
      audio.bump(); game.bumpCooldown = 0.7;
      toast('The cart thumps to a halt — water and stone always win.');
    }
    c.speed = -c.speed * 0.22;
  }
  c.wheel += c.speed * dt / 21;
  game.player.x = c.x; game.player.y = c.y;
  if (Math.abs(c.speed) > 190 && Math.random() < dt * 22) {
    game.particles.push({
      x: c.x - Math.cos(c.angle) * 58 + (Math.random() - 0.5) * 30,
      y: c.y - Math.sin(c.angle) * 58 + (Math.random() - 0.5) * 30,
      vx: -Math.cos(c.angle) * 40, vy: -26 - Math.random() * 30,
      life: 0.85, max: 0.85, r: 5 + Math.random() * 7,
      color: 'rgba(216,188,130,0.55)', grav: -30,
    });
  }
}

function updateNpcs(dt) {
  for (const n of npcs) {
    if (game.dialogue && game.dialogue.npc === n) continue;
    const d = dist(n.x, n.y, n.tx, n.ty);
    if (d < 12) {
      n.wait -= dt;
      if (n.wait <= 0) {
        n.tx = n.home[0] + (Math.random() - 0.5) * 2 * n.wander;
        n.ty = n.home[1] + (Math.random() - 0.5) * 2 * n.wander;
        if (blocked(n.tx, n.ty, 20, trees)) { n.tx = n.home[0]; n.ty = n.home[1]; }
        n.wait = 1.6 + Math.random() * 3;
      }
    } else {
      const vx = (n.tx - n.x) / d * 62, vy = (n.ty - n.y) / d * 62;
      if (!blocked(n.x + vx * dt, n.y + vy * dt, 20, trees)) { n.x += vx * dt; n.y += vy * dt; }
      else { n.tx = n.home[0]; n.ty = n.home[1]; }
      n.walk += dt * 8.5;
      if (Math.abs(vx) > 8) n.face = vx > 0 ? 1 : -1;
      n.moving = true;
      continue;
    }
    n.moving = false;
  }
}

function interactPrompt() {
  if (game.screen !== 'play' || game.dialogue) return null;
  if (game.driving) return 'E — hop off the cart';
  const p = game.player;
  const bi = BEACONS.findIndex(b => dist(p.x, p.y, b.x, b.y) < 118);
  if (bi >= 0) return game.lit[bi] ? `${BEACONS[bi].name} — burning bright` : `E — relight the ${BEACONS[bi].name}`;
  const npc = npcs.find(n => dist(p.x, p.y, n.x, n.y) < 100);
  if (npc) return `E — talk to ${npc.name}`;
  if (dist(p.x, p.y, game.cart.x, game.cart.y) < 112) return 'E — drive the courier cart';
  return null;
}

// ---------- drawing ----------
function panel(x, y, w, h, fill = 'rgba(43,32,20,0.86)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,182,76,0.85)'; ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.28)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.stroke();
}

function text(str, x, y, size, color = '#fff7df', align = 'left', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, primary = false) {
  buttons.push({ x, y, w, h, action });
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) { grad.addColorStop(0, '#e8a83c'); grad.addColorStop(1, '#c97a26'); }
  else { grad.addColorStop(0, 'rgba(84,62,38,0.95)'); grad.addColorStop(1, 'rgba(58,42,26,0.95)'); }
  ctx.fillStyle = grad; roundRect(ctx, x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = primary ? '#ffe2a0' : 'rgba(232,182,76,0.8)'; ctx.lineWidth = 2.2;
  roundRect(ctx, x, y, w, h, 13); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 21, primary ? '#3a2410' : '#fff0c8', 'center');
}

function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function drawWorld() {
  const camX = game.cam.x - VIEW.w / 2, camY = game.cam.y - VIEW.h / 2;
  ctx.drawImage(ground, camX, camY, VIEW.w, VIEW.h, 0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.translate(-camX, -camY);

  drawRouteMotes();
  if (game.waypoint) drawWaypointPin(game.waypoint.x, game.waypoint.y);
  for (const p of petals) {
    if (!p.taken && inView(p.x, p.y, camX, camY, 90)) drawStarpetal(ctx, p, game.time);
  }
  drawBridgeRails(ctx);

  // Depth-sorted cast: trees, houses, landmarks, people, cart.
  const cast = [];
  for (const t of trees) if (inView(t.x, t.y, camX, camY, 170)) cast.push({ y: t.y + 6, fn: () => drawTree(ctx, t, game.time) });
  for (const h of HOUSES) if (inView(h.x, h.y, camX, camY, 260)) cast.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, game.time) });
  cast.push({ y: 1180 + 70, fn: () => drawWindmill(ctx, 520, 1180, game.time) });
  cast.push({ y: 560 + 82, fn: () => drawTower(ctx, 1180, 560, game.time, game.lit[1]) });
  cast.push({ y: 900 + 100, fn: () => drawLighthouse(ctx, 3150, 900, game.time, game.lit[4]) });
  cast.push({ y: 1660 + 40, fn: () => drawShrine(ctx, 2860, 1660, game.time) });
  BEACONS.forEach((b, i) => cast.push({
    y: b.y + 14,
    fn: () => drawBeacon(ctx, b, game.lit[i], game.time, game.stage === i + 1),
  }));
  for (const n of npcs) cast.push({ y: n.y + 4, fn: () => {
    drawTraveller(ctx, n.x, n.y, { coat: n.coat, hood: n.hat, scarf: '#f2e3c2',
      face: n.face, walk: n.walk, moving: n.moving, time: game.time, scale: 0.96 });
    nameTag(n.name, n.x, n.y - 104);
  } });
  cast.push({ y: game.cart.y + 30, fn: () => drawCart(ctx, game.cart, game.time, game.driving) });
  if (!game.driving) cast.push({ y: game.player.y + 4, fn: () => {
    drawTraveller(ctx, game.player.x, game.player.y, { coat: '#2e6e63', hood: '#b23a2e',
      scarf: '#f2c14e', face: game.player.face, walk: game.player.walk,
      moving: game.player.moving, lantern: true, time: game.time });
    nameTag('Pip the courier (you)', game.player.x, game.player.y - 108, true);
  } });
  cast.sort((a, b) => a.y - b.y);
  for (const c of cast) c.fn();

  // Particles.
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life / (p.max || 1), 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Drifting cloud shadows and golden-hour warmth.
  ctx.fillStyle = 'rgba(38,66,58,0.13)';
  for (let i = 0; i < 4; i++) {
    const cx = ((game.time * (16 + i * 5) + i * 470) % (VIEW.w + 700)) - 350;
    const cy = 90 + i * 170 + Math.sin(game.time * 0.11 + i * 2) * 46;
    ctx.beginPath(); ctx.ellipse(cx, cy, 300, 74, -0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 180, cy + 26, 210, 56, -0.12, 0, Math.PI * 2); ctx.fill();
  }
  const warm = ctx.createRadialGradient(VIEW.w * 0.72, VIEW.h * 0.16, 80, VIEW.w * 0.5, VIEW.h * 0.5, 980);
  warm.addColorStop(0, 'rgba(255,196,110,0.20)'); warm.addColorStop(0.62, 'rgba(255,170,90,0.05)');
  warm.addColorStop(1, 'rgba(30,26,52,0.30)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function inView(x, y, camX, camY, pad) {
  return x > camX - pad && x < camX + VIEW.w + pad && y > camY - pad && y < camY + VIEW.h + pad;
}

function nameTag(label, x, y, hero = false) {
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = hero ? 'rgba(94,44,24,0.82)' : 'rgba(38,32,22,0.72)';
  roundRect(ctx, x - w / 2, y - 14, w, 28, 14); ctx.fill();
  ctx.strokeStyle = hero ? 'rgba(255,210,130,0.9)' : 'rgba(240,220,170,0.55)';
  ctx.lineWidth = 1.6; roundRect(ctx, x - w / 2, y - 14, w, 28, 14); ctx.stroke();
  text(label, x, y + 1, 16, hero ? '#ffe9bd' : '#f6ecd2', 'center');
}

function drawRouteMotes() {
  if (game.stage < 1 || game.stage > 5) return;
  const route = BEACONS[game.stage - 1].route;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,214,120,0.5)'; ctx.lineWidth = 6;
  ctx.setLineDash([3, 26]); ctx.lineCap = 'round';
  ctx.lineDashOffset = -game.time * 46;
  ctx.beginPath();
  ctx.moveTo(route[0][0], route[0][1]);
  for (let i = 1; i < route.length; i++) ctx.lineTo(route[i][0], route[i][1]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Bright motes streaming along the road to the next beacon.
  let total = 0;
  const segs = [];
  for (let i = 0; i < route.length - 1; i++) {
    const len = dist(route[i][0], route[i][1], route[i + 1][0], route[i + 1][1]);
    segs.push({ a: route[i], b: route[i + 1], len, from: total });
    total += len;
  }
  for (let d = (game.time * 130) % 150; d < total; d += 150) {
    const seg = segs.find(s => d >= s.from && d <= s.from + s.len);
    if (!seg) continue;
    const t = (d - seg.from) / seg.len;
    const x = seg.a[0] + (seg.b[0] - seg.a[0]) * t;
    const y = seg.a[1] + (seg.b[1] - seg.a[1]) * t - 14 - Math.sin(game.time * 3 + d * 0.05) * 5;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
    glow.addColorStop(0, 'rgba(255,226,150,0.95)'); glow.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c8'; ctx.beginPath(); ctx.arc(x, y, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWaypointPin(x, y) {
  const bob = Math.sin(game.time * 3) * 5;
  ctx.strokeStyle = 'rgba(124,192,216,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 30 + Math.sin(game.time * 3) * 5, 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4d94b8';
  ctx.beginPath();
  ctx.moveTo(x, y - 6 + bob);
  ctx.quadraticCurveTo(x - 17, y - 34 + bob, x - 13, y - 50 + bob);
  ctx.arc(x, y - 52 + bob, 14, Math.PI, 0);
  ctx.quadraticCurveTo(x + 17, y - 34 + bob, x, y - 6 + bob);
  ctx.fill();
  ctx.fillStyle = '#eaf7fc'; ctx.beginPath(); ctx.arc(x, y - 52 + bob, 6, 0, Math.PI * 2); ctx.fill();
}

function flameIcon(x, y, lit, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (lit) {
    const glow = ctx.createRadialGradient(0, -4, 1, 0, -4, 24);
    glow.addColorStop(0, 'rgba(255,205,110,0.8)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e86e2c';
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-7, -6, 0, -17);
    ctx.quadraticCurveTo(7, -6, 8, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.quadraticCurveTo(-3, -1, 0, -8);
    ctx.quadraticCurveTo(3, -1, 4, 8); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(240,224,190,0.65)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-7, -6, 0, -17);
    ctx.quadraticCurveTo(7, -6, 8, 8); ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}

function drawHud() {
  const obj = objective();
  const hero = heroPos();
  const metres = Math.round(dist(hero.x, hero.y, obj.x, obj.y) / 10);
  // Quest panel.
  panel(18, 18, 428, 128);
  text('✦ ' + obj.title.toUpperCase(), 40, 44, 17, '#e8b64c');
  wrapText(obj.text, 40, 74, 384, 23, 21, '#fff7df');
  text(game.stage > 5 ? 'Vale lit!' : `${metres} m — follow the golden motes`,
    40, 122, 17, '#ffd98a', 'left', 'normal');
  for (let i = 0; i < 5; i++) flameIcon(330 + i * 26, 122, game.lit[i], 0.82);
  // Petals and clock under the quest.
  panel(18, 158, 252, 46, 'rgba(43,32,20,0.72)');
  text(`✿ Starpetals ${game.petals}/12`, 38, 182, 18, '#ffe9bd');
  text(fmtTime(game.playTime), 248, 182, 18, '#ffe9bd', 'right');

  drawMinimap();
  drawCompass(obj);

  // Stamina and controls, bottom left.
  if (!game.driving) {
    panel(18, VIEW.h - 76, 300, 58, 'rgba(43,32,20,0.72)');
    text('Stamina', 38, VIEW.h - 56, 16, '#ffe9bd');
    ctx.fillStyle = 'rgba(255,240,200,0.22)';
    roundRect(ctx, 118, VIEW.h - 65, 178, 15, 7); ctx.fill();
    ctx.fillStyle = game.player.stamina > 0.25 ? '#a9d97c' : '#e86a4b';
    if (game.player.stamina > 0.01) {
      roundRect(ctx, 118, VIEW.h - 65, 178 * game.player.stamina, 15, 7); ctx.fill();
    }
    text('WASD walk · Shift sprint · E interact', 38, VIEW.h - 32, 15.5, '#e9dcbc', 'left', 'normal');
  } else {
    panel(18, VIEW.h - 76, 348, 58, 'rgba(43,32,20,0.72)');
    const kmh = Math.round(Math.abs(game.cart.speed) / 9);
    text(`Courier cart — ${kmh} km/h`, 38, VIEW.h - 56, 18, '#ffe9bd');
    text('W/S throttle · A/D steer · E hop off', 38, VIEW.h - 32, 15.5, '#e9dcbc', 'left', 'normal');
  }
  text('M map · H help · P pause · N sound' + (game.muted ? ' (off)' : ''),
    VIEW.w - 24, VIEW.h - 28, 16, 'rgba(255,240,200,0.92)', 'right', 'normal');

  const prompt = interactPrompt();
  if (prompt) {
    ctx.font = 'bold 21px Georgia, serif';
    const w = ctx.measureText(prompt).width + 48;
    panel(VIEW.w / 2 - w / 2, VIEW.h - 92, w, 52, 'rgba(64,42,20,0.92)');
    text(prompt, VIEW.w / 2, VIEW.h - 65, 21, '#ffe9bd', 'center');
  }
  if (game.banner) {
    const a = clamp(game.banner.t, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    text('— ' + game.banner.text + ' —', VIEW.w / 2, 116, 34, '#fff3d0', 'center');
    ctx.restore();
  }
  if (game.toast) {
    ctx.font = 'bold 19px Georgia, serif';
    const w = Math.min(920, ctx.measureText(game.toast.text).width + 52);
    panel(VIEW.w / 2 - w / 2, VIEW.h - 152, w, 48, 'rgba(43,32,20,0.88)');
    text(game.toast.text, VIEW.w / 2, VIEW.h - 127, 19, '#fff0c8', 'center');
  }
  if (game.dialogue) drawDialogue();
}

function wrapText(str, x, y, maxW, lineH, size, color) {
  ctx.font = `bold ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(line, x, yy, size, color); line = word; yy += lineH;
    } else line = trial;
  }
  if (line) text(line, x, yy, size, color);
}

function drawCompass(obj) {
  const hero = heroPos();
  const target = game.waypoint || obj;
  const ang = Math.atan2(target.y - hero.y, target.x - hero.x);
  const cx = VIEW.w / 2, cy = 44;
  panel(cx - 118, 16, 236, 56, 'rgba(43,32,20,0.72)');
  text('N', cx, 34, 15, '#e9dcbc', 'center');
  ctx.save(); ctx.translate(cx, cy + 8); ctx.rotate(ang + Math.PI / 2);
  ctx.fillStyle = game.waypoint ? '#7cc0d8' : '#ffd98a';
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(-8, 8); ctx.lineTo(0, 3); ctx.lineTo(8, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const label = game.waypoint ? 'waypoint' : (game.stage === 0 ? 'Elder Maren' :
    game.stage <= 5 ? BEACONS[game.stage - 1].name : 'Auroraspire');
  const m = Math.round(dist(hero.x, hero.y, target.x, target.y) / 10);
  text(`${label} · ${m} m`, cx, 62, 15.5, '#ffe9bd', 'center', 'normal');
}

function mapRect() { return { x: 150, y: 92, w: 980, h: 500 }; }

function drawMinimap() {
  const m = { x: VIEW.w - 276, y: 18, w: 258, h: 186 };
  panel(m.x - 8, m.y - 8, m.w + 16, m.h + 16, 'rgba(43,32,20,0.82)');
  drawMapTerrain(m, true);
  text('M — full map', m.x + m.w - 6, m.y + m.h - 12, 14.5, '#fff0c8', 'right');
}

function drawMapTerrain(m, mini) {
  const sx = (x) => m.x + x / WORLD.w * m.w;
  const sy = (y) => m.y + y / WORLD.h * m.h;
  ctx.save();
  roundRect(ctx, m.x, m.y, m.w, m.h, mini ? 10 : 14); ctx.clip();
  const bg = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
  bg.addColorStop(0, '#7cab57'); bg.addColorStop(1, '#93b95e');
  ctx.fillStyle = bg; ctx.fillRect(m.x, m.y, m.w, m.h);
  ctx.fillStyle = 'rgba(46,84,48,0.5)'; // Pinewatch wood
  ctx.beginPath(); ctx.ellipse(sx(760), sy(620), m.w * 0.27, m.h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(139,133,124,0.75)'; // spire highlands
  ctx.beginPath(); ctx.ellipse(sx(3180), sy(420), m.w * 0.24, m.h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  for (const f of FIELDS) {
    ctx.fillStyle = f.hue;
    ctx.fillRect(sx(f.x), sy(f.y), f.w / WORLD.w * m.w, f.h / WORLD.h * m.h);
  }
  // River and lake.
  ctx.strokeStyle = '#4d94b8'; ctx.lineCap = 'round';
  ctx.lineWidth = mini ? 9 : 26;
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 90) {
    const px = sx(riverCenterX(y)), py = sy(y);
    if (y === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#5aa7c4';
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), LAKE.rx / WORLD.w * m.w, LAKE.ry / WORLD.h * m.h, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roads.
  ctx.strokeStyle = '#e3cd96'; ctx.lineWidth = mini ? 3.4 : 8; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
    ctx.stroke();
  }
  // The golden route to the current beacon.
  if (game.stage >= 1 && game.stage <= 5) {
    const route = BEACONS[game.stage - 1].route;
    ctx.strokeStyle = '#ffbe3c'; ctx.lineWidth = mini ? 3.6 : 7;
    ctx.setLineDash(mini ? [5, 4] : [13, 9]);
    ctx.lineDashOffset = -game.time * 30;
    ctx.beginPath();
    route.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Mountains.
  ctx.fillStyle = '#aeb4ba';
  for (const [x, y, s] of [[3000, 240, 300], [3320, 170, 340], [3460, 430, 280], [260, 220, 240]]) {
    const px = sx(x), py = sy(y), ps = s / WORLD.w * m.w;
    ctx.beginPath();
    ctx.moveTo(px - ps * 0.6, py + ps * 0.4); ctx.lineTo(px, py - ps * 0.62);
    ctx.lineTo(px + ps * 0.6, py + ps * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f7f5';
    ctx.beginPath();
    ctx.moveTo(px - ps * 0.16, py - ps * 0.34); ctx.lineTo(px, py - ps * 0.62);
    ctx.lineTo(px + ps * 0.16, py - ps * 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb4ba';
  }
  // Landmarks and beacons.
  for (const l of LANDMARKS) {
    ctx.fillStyle = '#fff7df';
    ctx.strokeStyle = 'rgba(76,61,42,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), mini ? 3.4 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  BEACONS.forEach((b, i) => {
    flameIcon(sx(b.x), sy(b.y) - (mini ? 6 : 10), game.lit[i], mini ? 0.62 : 1.05);
    if (!mini) {
      ctx.fillStyle = game.lit[i] ? '#8a5a1e' : '#5d5142';
      ctx.beginPath(); ctx.arc(sx(b.x) + 17, sy(b.y) + 12, 11, 0, Math.PI * 2); ctx.fill();
      text(String(i + 1), sx(b.x) + 17, sy(b.y) + 13, 14, '#fff7df', 'center');
    }
  });
  // Cart, waypoint, hero arrow.
  ctx.fillStyle = '#8a5a33';
  ctx.strokeStyle = '#fff0c8'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(sx(game.cart.x), sy(game.cart.y), mini ? 4.6 : 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (game.waypoint) {
    ctx.fillStyle = '#2e7ea6';
    ctx.beginPath(); ctx.arc(sx(game.waypoint.x), sy(game.waypoint.y), mini ? 5 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eaf7fc';
    ctx.beginPath(); ctx.arc(sx(game.waypoint.x), sy(game.waypoint.y), mini ? 2.2 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  const hero = heroPos();
  const ang = game.driving ? game.cart.angle
    : Math.atan2(game.player.vy, game.player.vx || 0.001);
  ctx.save(); ctx.translate(sx(hero.x), sy(hero.y)); ctx.rotate(ang);
  ctx.fillStyle = '#b23a2e'; ctx.strokeStyle = '#fff7df'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mini ? 10 : 15, 0); ctx.lineTo(mini ? -7 : -10, mini ? -6 : -9);
  ctx.lineTo(mini ? -3 : -5, 0); ctx.lineTo(mini ? -7 : -10, mini ? 6 : 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,182,76,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, m.x, m.y, m.w, m.h, mini ? 10 : 14); ctx.stroke();
}

function drawDialogue() {
  const d = game.dialogue;
  const w = 860, x = VIEW.w / 2 - w / 2, y = VIEW.h - 196;
  panel(x, y, w, 132, 'rgba(250,240,214,0.96)');
  const npc = d.npc;
  drawTraveller(ctx, x + 74, y + 112, { coat: npc.coat, hood: npc.hat, scarf: '#f2e3c2',
    face: 1, walk: 0, moving: false, time: game.time, scale: 1.06 });
  text(npc.name, x + 138, y + 34, 25, '#5d3a1e');
  text(npc.role, x + 138, y + 62, 17, '#8a6a44', 'left', 'italic');
  wrapText('“' + npc.lines[d.line] + '”', x + 138, y + 96, w - 190, 26, 21, '#3d2c1c');
  text(d.line < npc.lines.length - 1 ? 'E — continue ▸' : 'E — farewell ▸',
    x + w - 30, y + 34, 17, '#8a5a1e', 'right');
}

function dim(alpha = 0.45) {
  ctx.fillStyle = `rgba(18,24,20,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawTitle() {
  const grad = ctx.createLinearGradient(0, 0, VIEW.w * 0.78, 0);
  grad.addColorStop(0, 'rgba(24,30,24,0.88)');
  grad.addColorStop(0.62, 'rgba(24,30,24,0.62)');
  grad.addColorStop(1, 'rgba(24,30,24,0.05)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text('EMBERWICK VALE', 74, 128, 72, '#fff3d0');
  text('The Five Beacons', 78, 190, 42, '#e8b64c', 'left', 'italic');
  for (let i = 0; i < 5; i++) flameIcon(96 + i * 44, 248, true, 1.15);
  wrapText('One open valley, five dark beacons. Walk the pine woods, drive the courier cart over Stonebridge, and bring the light home — village to lighthouse.',
    78, 306, 560, 31, 22, '#f6ecd2');
  button(78, 424, 300, 62, '▶  Begin the journey', () => {
    resetGame(); toast('Talk to Elder Maren by the village green.');
  }, true);
  button(78, 502, 300, 54, 'How to play (H)', () => { game.helpReturn = 'title'; game.screen = 'help'; });
  text('WASD / arrows move · E talk, light, drive · M map', 78, 606, 18, '#e9dcbc', 'left', 'normal');
  text('Shift sprint · mouse pins waypoints · P pause · N sound', 78, 636, 18, '#e9dcbc', 'left', 'normal');
  if (game.best) {
    text(`Best lighting: ${fmtTime(game.best.time)} · ${game.best.petals}/12 starpetals`,
      78, 676, 18, '#ffd98a', 'left', 'normal');
  }
}

function drawMapScreen() {
  dim(0.55);
  panel(104, 36, 1072, 648, 'rgba(250,240,214,0.97)');
  text('Map of Emberwick Vale', VIEW.w / 2, 70, 36, '#5d3a1e', 'center');
  const m = mapRect();
  drawMapTerrain(m, false);
  const sx = (x) => m.x + x / WORLD.w * m.w;
  const sy = (y) => m.y + y / WORLD.h * m.h;
  const labels = [
    ['Bramblewick Village', 640, 2060, 0, 34], ['Millbrook Windmill', 520, 1180, -6, -26],
    ['Pinewatch Tower', 1180, 560, 0, -28], ['Stonebridge', 1780, 1480, 0, 36],
    ['River Liss', 1980, 820, 0, 0], ['Sunpetal Fields', 2520, 2020, 0, 40],
    ['Listening Shrine', 2860, 1660, 26, 30], ['Auroraspire Lighthouse', 3150, 900, -30, 40],
    ['Mirrormere Lake', 3020, 430, 0, 6], ['Pinewatch Wood', 700, 560, 0, 0],
  ];
  for (const [label, x, y, dx, dy] of labels) {
    ctx.font = 'bold 19px Georgia, serif';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(250,240,214,0.82)';
    roundRect(ctx, sx(x) + dx - w / 2, sy(y) + dy - 15, w, 30, 15); ctx.fill();
    text(label, sx(x) + dx, sy(y) + dy + 1, 19, '#4c3a22', 'center');
  }
  // Compass rose.
  ctx.save(); ctx.translate(m.x + m.w - 52, m.y + 54);
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b23a2e';
  ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(-8, 4); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(-8, -4); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
  text('N', 0, -46, 20, '#5d3a1e', 'center');
  ctx.restore();
  const obj = objective();
  text('✦ ' + obj.text, 150, 632, 22, '#7a4a1e');
  text('Click the map to pin a waypoint · M / Esc to close', 150, 664, 18, '#8a6a44', 'left', 'normal');
  for (let i = 0; i < 5; i++) flameIcon(1030 + i * 34, 646, game.lit[i], 1);
  button(1076, 52, 64, 44, '✕', () => { game.screen = 'play'; });
}

function drawPause() {
  dim(0.5);
  panel(VIEW.w / 2 - 250, 150, 500, 420);
  text('Paused', VIEW.w / 2, 216, 46, '#fff3d0', 'center');
  text(objective().text, VIEW.w / 2, 268, 19, '#e9dcbc', 'center', 'normal');
  button(VIEW.w / 2 - 170, 306, 340, 58, 'Resume (P)', () => { game.screen = 'play'; }, true);
  button(VIEW.w / 2 - 170, 380, 340, 54, 'How to play (H)', () => {
    game.helpReturn = 'play'; game.screen = 'help';
  });
  button(VIEW.w / 2 - 170, 448, 340, 54, game.muted ? 'Sound: off (N)' : 'Sound: on (N)', toggleMute);
  button(VIEW.w / 2 - 170, 516, 340, 54, 'Restart the journey (R)', () => resetGame());
}

function drawHelp() {
  dim(0.55);
  panel(VIEW.w / 2 - 430, 74, 860, 572, 'rgba(250,240,214,0.97)');
  text('How to play', VIEW.w / 2, 128, 40, '#5d3a1e', 'center');
  const rows = [
    ['W A S D / arrows', 'Walk the vale — or steer and throttle the cart'],
    ['Shift (hold)', 'Sprint, while your stamina lasts'],
    ['E / Space', 'Talk · relight a beacon · board or leave the cart'],
    ['M', 'Full map: route, landmarks, beacons, waypoint pins'],
    ['Mouse click', 'Pin a waypoint in the world, minimap or map'],
    ['P / Esc', 'Pause'],
    ['H / N / R', 'Help · sound on/off · restart the journey'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 188 + i * 46;
    ctx.fillStyle = i % 2 ? 'rgba(200,170,110,0.18)' : 'rgba(200,170,110,0.34)';
    roundRect(ctx, VIEW.w / 2 - 386, y - 21, 772, 42, 10); ctx.fill();
    text(k, VIEW.w / 2 - 360, y + 1, 21, '#7a4a1e');
    text(v, VIEW.w / 2 - 96, y + 1, 20, '#3d2c1c', 'left', 'normal');
  });
  wrapText('The task: Elder Maren sends you to relight five beacons in order — Millbrook, Pinewatch, Stonebridge, Sunpetal, Auroraspire. Golden motes stream along the road to the next one, so you can roam freely and never be lost. The river can only be crossed at Stonebridge; the cart is faster on roads. Gather 12 drifting starpetals if your satchel has room.',
    VIEW.w / 2 - 386, 536, 772, 27, 19, '#4c3a22');
  button(VIEW.w / 2 - 150, 596, 300, 54, 'Back (H)', () => { game.screen = game.helpReturn; }, true);
}

function drawComplete() {
  const grad = ctx.createLinearGradient(0, 0, VIEW.w * 0.8, 0);
  grad.addColorStop(0, 'rgba(24,30,24,0.86)');
  grad.addColorStop(0.6, 'rgba(24,30,24,0.55)');
  grad.addColorStop(1, 'rgba(24,30,24,0.04)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text('THE VALE IS LIT', 74, 132, 58, '#fff3d0');
  text('All five beacons burn again, courier.', 78, 186, 27, '#e8b64c', 'left', 'italic');
  for (let i = 0; i < 5; i++) flameIcon(98 + i * 48, 242, true, 1.35);
  const lines = [
    `Journey time — ${fmtTime(game.finishedAt || game.playTime)}`,
    `Starpetals gathered — ${game.petals} of 12`,
    game.best ? `Best lighting — ${fmtTime(game.best.time)} · ${game.best.petals}/12 petals` : '',
    'From Bramblewick green to Auroraspire,',
    'the road home glows for everyone now.',
  ];
  lines.forEach((line, i) => { if (line) text(line, 78, 306 + i * 38, 23, '#f6ecd2', 'left', 'normal'); });
  button(78, 524, 330, 60, 'Keep exploring (Enter)', () => { game.screen = 'play'; }, true);
  button(78, 600, 330, 54, 'Journey again (R)', () => resetGame());
}

function draw() {
  buttons = [];
  drawWorld();
  if (game.screen === 'title') drawTitle();
  else if (game.screen === 'map') drawMapScreen();
  else if (game.screen === 'pause') { drawHud(); drawPause(); }
  else if (game.screen === 'help') { if (game.helpReturn === 'play') drawHud(); drawHelp(); }
  else if (game.screen === 'complete') drawComplete();
  else drawHud();
}

// ---------- screenshot states (?shot=village|map|bridge|finale) ----------
function seedShot(name) {
  resetGame();
  game.time = 14;
  if (name === 'village') {
    game.stage = 1; game.petals = 3; game.playTime = 96;
    petals.slice(0, 3).forEach(p => { p.taken = true; });
    game.player.x = 712; game.player.y = 2112; game.player.face = -1;
    game.cart.x = 872; game.cart.y = 2078; game.cart.angle = -0.42;
    game.cam.x = 680; game.cam.y = 2030;
    game.dialogue = { npc: npcs[0], line: 1 };
    game.banner = { text: 'Bramblewick Village', t: 3 };
  } else if (name === 'map') {
    game.stage = 3; game.lit = [true, true, false, false, false];
    game.petals = 5; game.playTime = 412;
    petals.slice(0, 5).forEach(p => { p.taken = true; });
    game.player.x = 1540; game.player.y = 1440;
    game.cart.x = 1470; game.cart.y = 1520; game.cart.angle = 0.1;
    game.cam.x = 1540; game.cam.y = 1440;
    game.waypoint = { x: 2860, y: 1660 };
    game.screen = 'map';
  } else if (name === 'bridge') {
    game.stage = 3; game.lit = [true, true, false, false, false];
    game.petals = 6; game.playTime = 468;
    petals.slice(0, 6).forEach(p => { p.taken = true; });
    game.driving = true;
    game.cart.x = 1560; game.cart.y = 1480; game.cart.angle = -0.03; game.cart.speed = 380;
    game.player.x = 1560; game.player.y = 1480;
    game.cam.x = 1640; game.cam.y = 1460;
    game.banner = { text: 'Stonebridge', t: 3 };
    toast('Driving the courier cart — Stonebridge beacon ahead, across the River Liss.');
  } else if (name === 'finale') {
    game.stage = 6; game.lit = [true, true, true, true, true];
    game.petals = 10; game.playTime = 754; game.finishedAt = 754;
    game.best = { time: 754, petals: 10 };
    petals.slice(0, 10).forEach(p => { p.taken = true; });
    game.player.x = 3096; game.player.y = 1036; game.player.face = 1;
    game.cart.x = 2952; game.cart.y = 1108; game.cart.angle = -0.7;
    game.cam.x = 2956; game.cam.y = 880;
    game.screen = 'complete';
    fireworks(); fireworks();
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) seedShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test handle: lets the headless play-test seed long journeys and
// then drive the real inputs across the interesting thresholds.
window.__emberwick = {
  game, npcs, petals, constants: { WORLD, BEACONS, LANDMARKS },
  teleport(x, y) { game.player.x = x; game.player.y = y; game.cam.x = x; game.cam.y = y; },
  placeCart(x, y, angle = 0, speed = 0) {
    game.cart.x = x; game.cart.y = y; game.cart.angle = angle; game.cart.speed = speed;
  },
};
