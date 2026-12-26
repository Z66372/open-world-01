// art.js — Emberwick Vale is painted, not loaded: the whole valley
// floor is pre-rendered once to an offscreen canvas, and every
// house, tree, beacon, cart and courier is drawn with paths.

import { WORLD, BRIDGE, LAKE, FIELDS, ROADS, MOUNTAINS, riverCenterX, hash2 } from './world.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokePath(ctx, pts, width, style, dash = null) {
  ctx.save();
  ctx.strokeStyle = style; ctx.lineWidth = width;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

function riverPoints() {
  const pts = [];
  for (let y = -80; y <= WORLD.h + 80; y += 60) pts.push([riverCenterX(y), y]);
  return pts;
}

export function makeGround() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const g = c.getContext('2d');

  // Meadow base, warmer toward the south fields.
  const base = g.createLinearGradient(0, 0, WORLD.w * 0.4, WORLD.h);
  base.addColorStop(0, '#6f9e52'); base.addColorStop(0.45, '#7cab57');
  base.addColorStop(1, '#93b95e');
  g.fillStyle = base; g.fillRect(0, 0, WORLD.w, WORLD.h);

  // Hand-painted patches of grass tone.
  const tones = ['#67984c', '#84b45e', '#749f4e', '#8fb964', '#5f8f4a', '#9cbf68'];
  for (let gy = 0; gy < WORLD.h; gy += 150) {
    for (let gx = 0; gx < WORLD.w; gx += 150) {
      const h = hash2(gx, gy);
      g.fillStyle = tones[Math.floor(h * tones.length)];
      g.globalAlpha = 0.32 + h * 0.3;
      g.beginPath();
      g.ellipse(gx + h * 120, gy + hash2(gy, gx) * 120,
        130 + h * 170, 80 + hash2(gx * 3, gy) * 110, h * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  // Deep forest floor under Pinewatch wood.
  const wood = g.createRadialGradient(760, 620, 120, 760, 620, 1050);
  wood.addColorStop(0, 'rgba(46,84,48,0.55)'); wood.addColorStop(1, 'rgba(46,84,48,0)');
  g.fillStyle = wood; g.fillRect(0, 0, 1900, 1700);

  // Rocky high ground in the north-east, under Auroraspire.
  const rock = g.createRadialGradient(3180, 420, 140, 3180, 420, 980);
  rock.addColorStop(0, 'rgba(139,133,124,0.85)'); rock.addColorStop(0.65, 'rgba(126,124,110,0.45)');
  rock.addColorStop(1, 'rgba(126,124,110,0)');
  g.fillStyle = rock; g.fillRect(2200, 0, 1400, 1500);
  for (const m of MOUNTAINS) drawMountain(g, m);

  // Crop fields with ploughed rows.
  for (const f of FIELDS) {
    g.save();
    roundRect(g, f.x, f.y, f.w, f.h, 26); g.clip();
    g.fillStyle = f.hue; g.fillRect(f.x, f.y, f.w, f.h);
    for (let x = f.x - f.h; x < f.x + f.w; x += 34) {
      g.strokeStyle = 'rgba(120,72,28,0.35)'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(x, f.y + f.h); g.lineTo(x + f.h * 0.55, f.y); g.stroke();
      g.strokeStyle = 'rgba(255,240,190,0.4)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x + 14, f.y + f.h); g.lineTo(x + 14 + f.h * 0.55, f.y); g.stroke();
    }
    g.restore();
    g.strokeStyle = 'rgba(101,67,33,0.7)'; g.lineWidth = 5;
    roundRect(g, f.x, f.y, f.w, f.h, 26); g.stroke();
  }

  // The River Liss: sand banks, then layered water.
  const river = riverPoints();
  strokePath(g, river, 300, '#d9c28d');
  strokePath(g, river, 268, '#cbb27e');
  const water = g.createLinearGradient(1500, 0, 2100, 0);
  water.addColorStop(0, '#3d7ea6'); water.addColorStop(0.5, '#5aa7c4'); water.addColorStop(1, '#35708f');
  strokePath(g, river, 236, water);
  strokePath(g, river, 150, 'rgba(122,196,220,0.5)');
  g.strokeStyle = 'rgba(230,248,255,0.55)'; g.lineWidth = 5; g.lineCap = 'round';
  for (let y = 40; y < WORLD.h; y += 74) {
    const cx = riverCenterX(y) + (hash2(y, 7) - 0.5) * 130;
    g.beginPath(); g.moveTo(cx - 34, y); g.quadraticCurveTo(cx, y + 10, cx + 38, y); g.stroke();
  }
  // Mirrormere Lake.
  g.fillStyle = '#d9c28d';
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, Math.PI * 2); g.fill();
  const lakeGrad = g.createRadialGradient(LAKE.x - 120, LAKE.y - 70, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#7cc0d8'); lakeGrad.addColorStop(1, '#3a7ca3');
  g.fillStyle = lakeGrad;
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(235,250,255,0.6)'; g.lineWidth = 5;
  for (let i = 0; i < 26; i++) {
    const x = LAKE.x + (hash2(i, 31) - 0.5) * LAKE.rx * 1.5;
    const y = LAKE.y + (hash2(31, i) - 0.5) * LAKE.ry * 1.4;
    g.beginPath(); g.moveTo(x - 30, y); g.quadraticCurveTo(x, y + 8, x + 34, y); g.stroke();
  }

  // Roads: packed earth with pale wheel ruts.
  for (const road of ROADS) {
    strokePath(g, road, 104, 'rgba(146,110,66,0.55)');
    strokePath(g, road, 88, '#c9a86f');
    strokePath(g, road, 70, '#d8bc82');
    strokePath(g, road, 5, 'rgba(146,110,66,0.5)', [2, 46]);
  }
  // Bramblewick village green and cobbled plaza.
  g.fillStyle = '#86b45e';
  g.beginPath(); g.ellipse(650, 2060, 430, 300, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#cfb98a';
  g.beginPath(); g.ellipse(650, 2060, 190, 128, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(140,110,70,0.55)'; g.lineWidth = 3;
  for (let r = 34; r < 190; r += 34) {
    g.beginPath(); g.ellipse(650, 2060, r, r * 0.67, 0, 0, Math.PI * 2); g.stroke();
  }
  for (let i = 0; i < 90; i++) { // plaza flower beds
    const a = hash2(i, 91) * Math.PI * 2, r = 215 + hash2(91, i) * 150;
    g.fillStyle = ['#e86a8a', '#f2c14e', '#f6f0dc', '#c95f9e'][i % 4];
    g.beginPath(); g.arc(650 + Math.cos(a) * r, 2060 + Math.sin(a) * r * 0.68, 5, 0, Math.PI * 2); g.fill();
  }

  drawBridgeDeck(g);

  // Grass tufts and wildflowers everywhere the roads are not.
  for (let i = 0; i < 2600; i++) {
    const x = hash2(i, 13) * WORLD.w, y = hash2(13, i) * WORLD.h;
    if (Math.abs(x - riverCenterX(y)) < 150) continue;
    g.strokeStyle = hash2(i, 17) < 0.5 ? 'rgba(70,120,52,0.7)' : 'rgba(150,190,95,0.8)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x - 4, y - 10);
    g.moveTo(x + 3, y); g.lineTo(x + 6, y - 12);
    g.stroke();
    if (hash2(i, 19) < 0.14) {
      g.fillStyle = ['#f2c14e', '#f6f0dc', '#e86a8a'][i % 3];
      g.beginPath(); g.arc(x + 2, y - 12, 3.4, 0, Math.PI * 2); g.fill();
    }
  }
  // Rim hills so the valley edge reads as a place, not a wall.
  g.strokeStyle = 'rgba(74,110,62,0.9)'; g.lineWidth = 90;
  g.strokeRect(20, 20, WORLD.w - 40, WORLD.h - 40);
  g.strokeStyle = 'rgba(96,138,76,0.8)'; g.lineWidth = 44;
  g.strokeRect(46, 46, WORLD.w - 92, WORLD.h - 92);
  return c;
}

function drawMountain(g, m) {
  const { x, y, s } = m;
  g.fillStyle = 'rgba(60,70,66,0.35)';
  g.beginPath(); g.ellipse(x, y + s * 0.34, s * 0.62, s * 0.2, 0, 0, Math.PI * 2); g.fill();
  const grad = g.createLinearGradient(x - s / 2, y, x + s / 2, y);
  grad.addColorStop(0, '#8d9299'); grad.addColorStop(0.52, '#b9bec4'); grad.addColorStop(1, '#6f767e');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - s * 0.62, y + s * 0.36); g.lineTo(x - s * 0.18, y - s * 0.3);
  g.lineTo(x, y - s * 0.52); g.lineTo(x + s * 0.24, y - s * 0.22);
  g.lineTo(x + s * 0.62, y + s * 0.36); g.closePath(); g.fill();
  g.fillStyle = '#f4f7f5'; // snow cap
  g.beginPath();
  g.moveTo(x - s * 0.13, y - s * 0.36); g.lineTo(x, y - s * 0.52);
  g.lineTo(x + s * 0.15, y - s * 0.33); g.lineTo(x + s * 0.05, y - s * 0.27);
  g.lineTo(x - s * 0.04, y - s * 0.32); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(70,78,86,0.5)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(x, y - s * 0.5); g.lineTo(x - s * 0.1, y + s * 0.1);
  g.lineTo(x + s * 0.14, y + s * 0.36); g.stroke();
}

export function drawBridgeDeck(g) {
  const { x, y, halfW, halfH } = BRIDGE;
  g.fillStyle = 'rgba(40,60,70,0.35)';
  roundRect(g, x - halfW, y - halfH + 16, halfW * 2, halfH * 2, 18); g.fill();
  const stone = g.createLinearGradient(x, y - halfH, x, y + halfH);
  stone.addColorStop(0, '#b7ab94'); stone.addColorStop(0.5, '#cfc2a6'); stone.addColorStop(1, '#a3967d');
  g.fillStyle = stone;
  roundRect(g, x - halfW, y - halfH, halfW * 2, halfH * 2, 18); g.fill();
  g.strokeStyle = 'rgba(110,98,76,0.65)'; g.lineWidth = 3;
  for (let px = x - halfW + 42; px < x + halfW; px += 42) {
    g.beginPath(); g.moveTo(px, y - halfH + 8); g.lineTo(px, y + halfH - 8); g.stroke();
  }
  g.beginPath(); g.moveTo(x - halfW + 8, y); g.lineTo(x + halfW - 8, y); g.stroke();
  // Arch piers dropping into the river.
  g.fillStyle = '#8d8069';
  for (const px of [x - 190, x, x + 190]) {
    roundRect(g, px - 34, y - halfH - 6, 68, halfH * 2 + 12, 10); g.fill();
  }
}

export function drawBridgeRails(ctx) {
  const { x, y, halfW, halfH } = BRIDGE;
  for (const side of [-1, 1]) {
    const ry = y + side * (halfH - 12);
    ctx.fillStyle = '#7d6c50';
    ctx.fillRect(x - halfW, ry - 7, halfW * 2, 14);
    ctx.fillStyle = '#97835f';
    for (let px = x - halfW + 18; px < x + halfW; px += 66) ctx.fillRect(px, ry - 20, 16, 40);
    ctx.fillStyle = '#c9b183';
    ctx.fillRect(x - halfW, ry - 22, halfW * 2, 9);
  }
  // Lantern posts at the four corners.
  for (const [px, py] of [[x - halfW + 30, y - halfH + 4], [x + halfW - 30, y - halfH + 4],
                          [x - halfW + 30, y + halfH - 4], [x + halfW - 30, y + halfH - 4]]) {
    ctx.fillStyle = '#4c3d2a'; ctx.fillRect(px - 3, py - 44, 6, 44);
    const glow = ctx.createRadialGradient(px, py - 52, 2, px, py - 52, 44);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py - 52, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a'; roundRect(ctx, px - 8, py - 62, 16, 20, 4); ctx.fill();
    ctx.strokeStyle = '#4c3d2a'; ctx.lineWidth = 2.4; roundRect(ctx, px - 8, py - 62, 16, 20, 4); ctx.stroke();
  }
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.x * 0.05 + t.y * 0.03) * 2.2;
  ctx.fillStyle = 'rgba(40,64,36,0.35)';
  ctx.beginPath(); ctx.ellipse(t.x + 14, t.y + 8, 34 * t.s, 12 * t.s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(t.x - 5 * t.s, t.y - 26 * t.s, 10 * t.s, 30 * t.s);
  if (t.pine) {
    const greens = ['#2e5d3e', '#386e46', '#458254'];
    for (let i = 0; i < 3; i++) {
      const w = (56 - i * 13) * t.s, top = t.y - (52 + i * 34) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2 + sway * i * 0.4, top + 44 * t.s);
      ctx.lineTo(t.x + sway * (i + 1) * 0.5, top);
      ctx.lineTo(t.x + w / 2 + sway * i * 0.4, top + 44 * t.s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.beginPath(); ctx.arc(t.x + sway * 1.6, t.y - 122 * t.s, 3.4 * t.s, 0, Math.PI * 2); ctx.fill();
  } else {
    const tones = ['#4d7f3a', '#5d9043', '#6fa34c', '#7fae52'];
    const blobs = [[0, -66, 40], [-30, -48, 30], [30, -50, 32], [-12, -84, 30], [16, -82, 28]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = tones[Math.floor(t.tone * 2 + i) % tones.length];
      ctx.beginPath();
      ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,236,170,0.35)';
    ctx.beginPath(); ctx.arc(t.x - 14 * t.s + sway, t.y - 88 * t.s, 17 * t.s, 0, Math.PI * 2); ctx.fill();
    if (t.tone > 0.72) { // orchard fruit
      ctx.fillStyle = '#e86a4b';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(t.x + (hash2(t.x, i) - 0.5) * 70 * t.s + sway,
          t.y - (44 + hash2(i, t.y) * 52) * t.s, 4.2 * t.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawHouse(ctx, h, time) {
  const { x, y, w, h: hh } = h;
  ctx.fillStyle = 'rgba(40,64,36,0.32)';
  ctx.beginPath(); ctx.ellipse(x + 16, y + hh / 2 + 8, w * 0.58, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = h.wall;
  roundRect(ctx, x - w / 2, y - hh / 2 + 16, w, hh - 16, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(120,86,50,0.5)'; ctx.lineWidth = 3;
  roundRect(ctx, x - w / 2, y - hh / 2 + 16, w, hh - 16, 8); ctx.stroke();
  // Timber framing.
  ctx.strokeStyle = 'rgba(107,74,47,0.75)'; ctx.lineWidth = 6;
  for (const fx of [-w / 2 + 8, 0, w / 2 - 8]) {
    ctx.beginPath(); ctx.moveTo(x + fx, y - hh / 2 + 20); ctx.lineTo(x + fx, y + hh / 2 - 4); ctx.stroke();
  }
  // Roof with ridge and shingle lines.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 22, y - hh / 2 + 24);
  ctx.lineTo(x, y - hh / 2 - 58);
  ctx.lineTo(x + w / 2 + 22, y - hh / 2 + 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - (w / 2 + 22) * (1 - t), y - hh / 2 + 24 - 82 * t);
    ctx.lineTo(x + (w / 2 + 22) * (1 - t), y - hh / 2 + 24 - 82 * t);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 22, y - hh / 2 + 24); ctx.lineTo(x, y - hh / 2 - 58);
  ctx.lineTo(x, y - hh / 2 + 24); ctx.closePath(); ctx.fill();
  // Chimney with drifting smoke.
  ctx.fillStyle = '#9a8a76'; ctx.fillRect(x + w * 0.24, y - hh / 2 - 62, 22, 44);
  for (let i = 0; i < 3; i++) {
    const p = ((time * 0.16 + i / 3 + hash2(x, y)) % 1);
    ctx.fillStyle = `rgba(248,248,244,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + w * 0.24 + 11 + p * 34, y - hh / 2 - 70 - p * 52, 8 + p * 15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Door, glowing windows, flower box.
  ctx.fillStyle = '#6b4a2f';
  roundRect(ctx, x - 17, y + hh / 2 - 58, 34, 58, 14); ctx.fill();
  ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(x + 9, y + hh / 2 - 28, 3.4, 0, Math.PI * 2); ctx.fill();
  for (const wx of [x - w / 2 + 30, x + w / 2 - 30]) {
    const glow = ctx.createRadialGradient(wx, y + 6, 2, wx, y + 6, 42);
    glow.addColorStop(0, 'rgba(255,205,110,0.55)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(wx, y + 6, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a'; roundRect(ctx, wx - 14, y - 12, 28, 34, 5); ctx.fill();
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3;
    roundRect(ctx, wx - 14, y - 12, 28, 34, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, y - 12); ctx.lineTo(wx, y + 22);
    ctx.moveTo(wx - 14, y + 5); ctx.lineTo(wx + 14, y + 5); ctx.stroke();
    ctx.fillStyle = '#c95f6e';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(wx + i * 11, y + 28, 4.6, 0, Math.PI * 2); ctx.fill(); }
  }
}

export function drawWindmill(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(40,64,36,0.32)';
  ctx.beginPath(); ctx.ellipse(x + 20, y + 66, 86, 22, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(x - 58, y, x + 58, y);
  grad.addColorStop(0, '#e8dcc0'); grad.addColorStop(0.55, '#f8f0da'); grad.addColorStop(1, '#d8c8a4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 58, y + 66); ctx.lineTo(x - 34, y - 120);
  ctx.lineTo(x + 34, y - 120); ctx.lineTo(x + 58, y + 66); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,86,50,0.45)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    const t = i / 4, yy = y + 66 - 186 * t, half = 58 - 24 * t;
    ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
  }
  ctx.fillStyle = '#a84a3a';
  ctx.beginPath(); ctx.moveTo(x - 46, y - 116); ctx.lineTo(x, y - 172); ctx.lineTo(x + 46, y - 116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2f'; roundRect(ctx, x - 16, y + 8, 32, 58, 14); ctx.fill();
  ctx.fillStyle = '#ffd98a'; roundRect(ctx, x - 12, y - 74, 24, 30, 5); ctx.fill();
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3; roundRect(ctx, x - 12, y - 74, 24, 30, 5); ctx.stroke();
  // Four lattice sails, turning slowly.
  const hubY = y - 128, ang = time * 0.32;
  ctx.save(); ctx.translate(x, hubY); ctx.rotate(ang);
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -128); ctx.stroke();
    ctx.fillStyle = 'rgba(250,244,224,0.94)';
    ctx.beginPath();
    ctx.moveTo(4, -30); ctx.lineTo(44, -44); ctx.lineTo(40, -124); ctx.lineTo(4, -122);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(122,90,56,0.6)'; ctx.lineWidth = 2.6;
    for (let s = 0; s < 4; s++) {
      ctx.beginPath(); ctx.moveTo(4, -44 - s * 22); ctx.lineTo(42 - s, -52 - s * 20); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTower(ctx, x, y, time, lit) {
  ctx.fillStyle = 'rgba(40,64,36,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 18, y + 78, 78, 20, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(x - 46, y, x + 46, y);
  grad.addColorStop(0, '#8d9299'); grad.addColorStop(0.5, '#bcc1c7'); grad.addColorStop(1, '#767d85');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 78); ctx.lineTo(x - 38, y - 150);
  ctx.lineTo(x + 38, y - 150); ctx.lineTo(x + 46, y + 78); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,78,86,0.5)'; ctx.lineWidth = 3;
  for (let yy = y - 110; yy < y + 70; yy += 36) {
    ctx.beginPath(); ctx.moveTo(x - 44, yy); ctx.lineTo(x + 44, yy); ctx.stroke();
  }
  ctx.fillStyle = '#5d8a3c'; // ivy
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(x - 34 + hash2(i, x) * 30, y + 60 - hash2(y, i) * 190, 9 + hash2(i, y) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6f767e'; ctx.fillRect(x - 54, y - 168, 108, 22);
  for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 22 - 8, y - 188, 16, 22);
  ctx.fillStyle = '#3f6e57';
  ctx.beginPath(); ctx.moveTo(x - 40, y - 188); ctx.lineTo(x, y - 252); ctx.lineTo(x + 40, y - 188);
  ctx.closePath(); ctx.fill();
  const flagWave = Math.sin(time * 3.2) * 6;
  ctx.strokeStyle = '#4c3d2a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y - 250); ctx.lineTo(x, y - 292); ctx.stroke();
  ctx.fillStyle = lit ? '#e8b64c' : '#b0552f';
  ctx.beginPath();
  ctx.moveTo(x, y - 292); ctx.quadraticCurveTo(x + 26, y - 288 + flagWave, x + 48, y - 280 + flagWave);
  ctx.quadraticCurveTo(x + 24, y - 272, x, y - 266); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; roundRect(ctx, x - 11, y - 96, 22, 36, 10); ctx.fill();
  ctx.fillStyle = '#4c3d2a'; roundRect(ctx, x - 16, y + 20, 32, 58, 14); ctx.fill();
}

export function drawLighthouse(ctx, x, y, time, lit) {
  ctx.fillStyle = 'rgba(50,60,66,0.4)';
  ctx.beginPath(); ctx.ellipse(x + 22, y + 96, 96, 24, 0, 0, Math.PI * 2); ctx.fill();
  // Rocky plinth.
  ctx.fillStyle = '#7d838a';
  ctx.beginPath();
  ctx.moveTo(x - 92, y + 96); ctx.lineTo(x - 52, y + 34); ctx.lineTo(x + 52, y + 34);
  ctx.lineTo(x + 96, y + 96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#98a0a7';
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 34); ctx.lineTo(x, y + 52); ctx.lineTo(x + 52, y + 34);
  ctx.lineTo(x + 70, y + 96); ctx.lineTo(x - 66, y + 96); ctx.closePath(); ctx.fill();
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5, t1 = (i + 1) / 5;
    const y0 = y + 40 - 268 * t0, y1 = y + 40 - 268 * t1;
    const w0 = 52 - 20 * t0, w1 = 52 - 20 * t1;
    ctx.fillStyle = i % 2 ? '#f4ead2' : '#c14b3a';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x - w1, y1); ctx.lineTo(x + w1, y1); ctx.lineTo(x + w0, y0);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd98a';
  for (const wy of [y - 60, y - 140]) { roundRect(ctx, x - 10, wy, 20, 30, 9); ctx.fill(); }
  ctx.fillStyle = '#4c3d2a'; roundRect(ctx, x - 16, y - 18, 32, 58, 14); ctx.fill();
  // Lamp room.
  ctx.fillStyle = '#33526e'; ctx.fillRect(x - 42, y - 252, 84, 16);
  if (lit) {
    const sweep = Math.sin(time * 0.55) * 0.85;
    for (const dir of [sweep, sweep + Math.PI]) {
      const beam = ctx.createLinearGradient(x, y - 276, x + Math.cos(dir) * 620, y - 276 + Math.sin(dir) * 620);
      beam.addColorStop(0, 'rgba(255,226,150,0.5)'); beam.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x, y - 276);
      ctx.lineTo(x + Math.cos(dir - 0.11) * 620, y - 276 + Math.sin(dir - 0.11) * 620);
      ctx.lineTo(x + Math.cos(dir + 0.11) * 620, y - 276 + Math.sin(dir + 0.11) * 620);
      ctx.closePath(); ctx.fill();
    }
  }
  const lampGlow = ctx.createRadialGradient(x, y - 276, 3, x, y - 276, lit ? 130 : 40);
  lampGlow.addColorStop(0, lit ? 'rgba(255,232,160,0.95)' : 'rgba(255,220,150,0.35)');
  lampGlow.addColorStop(1, 'rgba(255,232,160,0)');
  ctx.fillStyle = lampGlow; ctx.beginPath(); ctx.arc(x, y - 276, lit ? 130 : 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = lit ? '#ffe9a8' : '#cbbfa4';
  roundRect(ctx, x - 26, y - 300, 52, 50, 8); ctx.fill();
  ctx.strokeStyle = '#33526e'; ctx.lineWidth = 5; roundRect(ctx, x - 26, y - 300, 52, 50, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 300); ctx.lineTo(x, y - 250); ctx.stroke();
  ctx.fillStyle = '#33526e';
  ctx.beginPath(); ctx.moveTo(x - 38, y - 298); ctx.lineTo(x, y - 344); ctx.lineTo(x + 38, y - 298);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(x, y - 350, 7, 0, Math.PI * 2); ctx.fill();
}

export function drawShrine(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(40,64,36,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 96, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(216,188,130,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(x, y + 26, 88, 30, 0, 0, Math.PI * 2); ctx.stroke();
  const stones = [[-62, 10, 74], [-24, -6, 104], [20, -10, 92], [60, 8, 66]];
  for (const [dx, dy, h] of stones) {
    const grad = ctx.createLinearGradient(x + dx - 18, y, x + dx + 18, y);
    grad.addColorStop(0, '#8d9299'); grad.addColorStop(0.55, '#c2c7cc'); grad.addColorStop(1, '#767d85');
    ctx.fillStyle = grad;
    roundRect(ctx, x + dx - 19, y + dy - h, 38, h + 30, 15); ctx.fill();
    ctx.fillStyle = 'rgba(93,138,60,0.8)';
    ctx.beginPath(); ctx.ellipse(x + dx - 8, y + dy - h + 16, 13, 9, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#a8adb3';
  roundRect(ctx, x - 78, y - 122, 156, 26, 12); ctx.fill();
  // Hanging chimes that sway.
  for (let i = -2; i <= 2; i++) {
    const cx = x + i * 30 + Math.sin(time * 1.7 + i) * 5;
    ctx.strokeStyle = 'rgba(76,61,42,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + i * 30, y - 96); ctx.lineTo(cx, y - 62); ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(cx, y - 56, 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBeacon(ctx, b, lit, time, isTarget) {
  const { x, y } = b;
  if (lit || isTarget) {
    const pulse = 0.75 + Math.sin(time * 2.4) * 0.25;
    const glow = ctx.createRadialGradient(x, y - 92, 4, x, y - 92, lit ? 190 : 120);
    glow.addColorStop(0, `rgba(255,196,92,${(lit ? 0.5 : 0.3) * pulse})`);
    glow.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 92, lit ? 190 : 120, 0, Math.PI * 2); ctx.fill();
  }
  if (lit) { // a pillar of light the whole vale can steer by
    const beam = ctx.createLinearGradient(x, y - 110, x, y - 560);
    beam.addColorStop(0, 'rgba(255,214,120,0.4)'); beam.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 104); ctx.lineTo(x - 44, y - 560);
    ctx.lineTo(x + 44, y - 560); ctx.lineTo(x + 17, y - 104); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(40,64,36,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 12, y + 16, 62, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d8069';
  ctx.beginPath(); ctx.ellipse(x, y + 10, 58, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a3967d';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 48, 17, 0, 0, Math.PI * 2); ctx.fill();
  // Tapered stone pillar with a carved sun.
  const grad = ctx.createLinearGradient(x - 26, y, x + 26, y);
  grad.addColorStop(0, '#979da4'); grad.addColorStop(0.5, '#c8ccd1'); grad.addColorStop(1, '#7d838a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 27, y + 4); ctx.lineTo(x - 18, y - 78);
  ctx.lineTo(x + 18, y - 78); ctx.lineTo(x + 27, y + 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = lit ? '#e8a83c' : 'rgba(90,98,106,0.8)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(x, y - 40, 11, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 15, y - 40 + Math.sin(a) * 15);
    ctx.lineTo(x + Math.cos(a) * 21, y - 40 + Math.sin(a) * 21);
    ctx.stroke();
  }
  // Bronze brazier.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 78); ctx.lineTo(x + 34, y - 78);
  ctx.lineTo(x + 20, y - 58); ctx.lineTo(x - 20, y - 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5762f'; ctx.fillRect(x - 37, y - 86, 74, 10);
  if (lit) {
    const flick = Math.sin(time * 9 + x) * 4 + Math.sin(time * 15.7) * 2.4;
    const flame = (w, h, style, lean) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.moveTo(x - w, y - 84);
      ctx.quadraticCurveTo(x - w * 0.7, y - 84 - h * 0.55, x + lean, y - 84 - h);
      ctx.quadraticCurveTo(x + w * 0.7, y - 84 - h * 0.55, x + w, y - 84);
      ctx.closePath(); ctx.fill();
    };
    flame(25, 74 + flick, 'rgba(232,110,44,0.92)', flick * 0.7);
    flame(16, 54 + flick, 'rgba(247,169,60,0.95)', flick * 0.5);
    flame(8.5, 34 + flick * 0.6, '#ffe9a8', flick * 0.3);
    for (let i = 0; i < 5; i++) { // rising embers
      const p = (time * 0.4 + hash2(x, i)) % 1;
      ctx.fillStyle = `rgba(255,196,92,${0.9 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(p * 9 + i * 2.4) * 22, y - 96 - p * 130, 3.2 - p * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4c4038';
    ctx.beginPath(); ctx.ellipse(x, y - 84, 27, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,150,70,0.65)';
    ctx.beginPath(); ctx.arc(x + Math.sin(time * 3) * 6, y - 86, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (isTarget && !lit) { // bouncing marker over the next beacon
    const bob = Math.sin(time * 3.4) * 7;
    ctx.fillStyle = '#ffd98a';
    ctx.strokeStyle = '#8a5a1e'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y - 196 + bob); ctx.lineTo(x - 15, y - 228 + bob); ctx.lineTo(x + 15, y - 228 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

// A little traveller seen from a friendly three-quarter height:
// cloak, scarf, satchel, lantern. `walk` is a phase in radians.
export function drawTraveller(ctx, x, y, o) {
  const { coat, hood, scarf, face = 1, walk = 0, moving = false, lantern = false, time = 0, scale = 1 } = o;
  ctx.save();
  ctx.translate(x, y); ctx.scale(face * scale, scale);
  ctx.fillStyle = 'rgba(40,64,36,0.38)';
  ctx.beginPath(); ctx.ellipse(3, 4, 21, 8, 0, 0, Math.PI * 2); ctx.fill();
  const bob = moving ? Math.abs(Math.sin(walk)) * 3.4 : Math.sin(time * 1.8 + x * 0.01) * 0.8;
  const swing = moving ? Math.sin(walk) * 10 : 0;
  // Boots.
  ctx.fillStyle = '#4c3626';
  roundRect(ctx, -11 + swing * 0.7, -13 - Math.max(0, Math.sin(walk)) * (moving ? 6 : 0), 10, 14, 4); ctx.fill();
  roundRect(ctx, 2 - swing * 0.7, -13 - Math.max(0, -Math.sin(walk)) * (moving ? 6 : 0), 10, 14, 4); ctx.fill();
  ctx.translate(0, -bob);
  // Cloak body.
  const grad = ctx.createLinearGradient(-18, -58, 18, -6);
  grad.addColorStop(0, coat); grad.addColorStop(1, shade(coat, -34));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-17, -8);
  ctx.quadraticCurveTo(-20, -42, -11, -56);
  ctx.lineTo(12, -56);
  ctx.quadraticCurveTo(20, -40, 17, -8);
  ctx.quadraticCurveTo(0, -2, -17, -8);
  ctx.closePath(); ctx.fill();
  // Satchel with a brass clasp.
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, -19, -34, 17, 19, 5); ctx.fill();
  ctx.fillStyle = '#a8743f'; roundRect(ctx, -19, -34, 17, 8, 4); ctx.fill();
  ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(-10.5, -25, 3, 0, Math.PI * 2); ctx.fill();
  // Belt and tunic front.
  ctx.fillStyle = 'rgba(255,246,220,0.85)';
  ctx.beginPath(); ctx.moveTo(-6, -54); ctx.lineTo(7, -54); ctx.lineTo(5, -26); ctx.lineTo(-4, -26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4028'; ctx.fillRect(-15, -27, 31, 7);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(-3, -27, 8, 7);
  // Arm swinging opposite the stride; lantern hand stays raised.
  ctx.strokeStyle = shade(coat, -18); ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-13, -48);
  ctx.lineTo(-19 - swing * 0.55, -26 + Math.abs(swing) * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -48);
  if (lantern) ctx.lineTo(24, -34); else ctx.lineTo(19 + swing * 0.55, -26);
  ctx.stroke();
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(-19 - swing * 0.55, -24, 4.6, 0, Math.PI * 2); ctx.fill();
  if (lantern) {
    const lx = 27, ly = -30 + Math.sin(time * 2.6) * 1.6;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
    glow.addColorStop(0, 'rgba(255,205,110,0.6)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 66, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4c3d2a'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, -34); ctx.lineTo(lx, ly - 12); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; roundRect(ctx, lx - 7, ly - 11, 14, 19, 4); ctx.fill();
    ctx.strokeStyle = '#4c3d2a'; roundRect(ctx, lx - 7, ly - 11, 14, 19, 4); ctx.stroke();
    ctx.fillStyle = '#fff3c8'; ctx.beginPath(); ctx.arc(lx, ly - 1, 3.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(19 + swing * 0.55, -24, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  // Head, hood, scarf tail streaming behind.
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.moveTo(-8, -56);
  ctx.quadraticCurveTo(-30 - (moving ? 10 : 2), -52 + Math.sin(time * 4 + walk) * 3, -36 - (moving ? 14 : 3), -40);
  ctx.quadraticCurveTo(-22, -42, -9, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(2, -66, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hood;
  ctx.beginPath();
  ctx.arc(0, -68, 16.5, Math.PI * 0.72, Math.PI * 2.02);
  ctx.quadraticCurveTo(15, -52, 6, -50);
  ctx.quadraticCurveTo(-4, -56, -13, -52);
  ctx.quadraticCurveTo(-17, -60, -14.5, -71);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(hood, 26);
  ctx.beginPath(); ctx.arc(-4, -76, 9, Math.PI, Math.PI * 1.75); ctx.lineTo(-4, -76); ctx.fill();
  // Hair fringe, eyes, cheek.
  ctx.fillStyle = '#5d3a24';
  ctx.beginPath(); ctx.arc(4, -74, 10, Math.PI * 1.02, Math.PI * 1.92); ctx.lineTo(4, -70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(7.5, -65, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -65, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,130,110,0.55)';
  ctx.beginPath(); ctx.arc(11, -59.5, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(10, -60, 3.6, 0.25, Math.PI * 0.72); ctx.stroke();
  // Scarf wrap.
  ctx.fillStyle = scarf;
  roundRect(ctx, -11, -57, 25, 9, 4.5); ctx.fill();
  ctx.fillStyle = shade(scarf, -26); ctx.fillRect(-11, -51, 25, 3);
  ctx.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

// The courier cart: striped canopy, crates, lanterns, spoked wheels.
export function drawCart(ctx, cart, time, occupied) {
  ctx.save();
  ctx.translate(cart.x, cart.y); ctx.rotate(cart.angle);
  ctx.fillStyle = 'rgba(40,64,36,0.4)';
  ctx.beginPath(); ctx.ellipse(4, 10, 74, 30, 0, 0, Math.PI * 2); ctx.fill();
  // Shafts and bed.
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -16); ctx.lineTo(92, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46, 16); ctx.lineTo(92, 10); ctx.stroke();
  const bed = ctx.createLinearGradient(0, -34, 0, 34);
  bed.addColorStop(0, '#a8743f'); bed.addColorStop(1, '#7d5527');
  ctx.fillStyle = bed;
  roundRect(ctx, -58, -34, 112, 68, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,20,0.65)'; ctx.lineWidth = 3;
  for (let px = -44; px <= 44; px += 22) {
    ctx.beginPath(); ctx.moveTo(px, -32); ctx.lineTo(px, 32); ctx.stroke();
  }
  roundRect(ctx, -58, -34, 112, 68, 12); ctx.stroke();
  // Driver's bench at the front.
  ctx.fillStyle = '#8a5a33'; roundRect(ctx, 30, -30, 24, 60, 8); ctx.fill();
  ctx.fillStyle = '#b5762f'; roundRect(ctx, 34, -26, 16, 52, 6); ctx.fill();
  if (occupied) {
    ctx.fillStyle = '#b23a2e'; // courier hood over the bench
    ctx.beginPath(); ctx.arc(42, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0c49a'; ctx.beginPath(); ctx.arc(48, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e'; roundRect(ctx, 30, -13, 10, 26, 5); ctx.fill();
  }
  // Striped canopy over the cargo.
  ctx.save();
  roundRect(ctx, -56, -32, 78, 64, 16); ctx.clip();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f2e3c2' : '#c14b3a';
    ctx.fillRect(-56 + i * 13.5, -34, 13.5, 68);
  }
  const sheen = ctx.createLinearGradient(0, -34, 0, 34);
  sheen.addColorStop(0, 'rgba(255,255,255,0.34)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(80,40,20,0.3)');
  ctx.fillStyle = sheen; ctx.fillRect(-56, -34, 78, 68);
  ctx.restore();
  ctx.strokeStyle = 'rgba(110,60,40,0.7)'; ctx.lineWidth = 3;
  roundRect(ctx, -56, -32, 78, 64, 16); ctx.stroke();
  // Crates and a barrel peeking out the back.
  ctx.fillStyle = '#c9a86f'; roundRect(ctx, -70, -24, 26, 26, 4); ctx.fill();
  ctx.strokeStyle = '#7d5527'; roundRect(ctx, -70, -24, 26, 26, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-70, -24); ctx.lineTo(-44, 2); ctx.moveTo(-44, -24); ctx.lineTo(-70, 2); ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.ellipse(-58, 18, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(-58, 18, 15, 13, 0, 0, Math.PI * 2); ctx.stroke();
  // Wheels with spokes, turning with distance travelled.
  for (const wy of [-38, 38]) {
    ctx.save(); ctx.translate(-6, wy); ctx.rotate(cart.wheel);
    ctx.fillStyle = '#4c3626';
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8bc82';
    ctx.beginPath(); ctx.arc(0, 0, 16.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7d5527'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke();
    }
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Corner lanterns.
  for (const [lx, ly] of [[56, -34], [56, 34]]) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 52);
    glow.addColorStop(0, 'rgba(255,205,110,0.65)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a'; roundRect(ctx, lx - 7, ly - 9, 14, 18, 4); ctx.fill();
    ctx.strokeStyle = '#4c3d2a'; ctx.lineWidth = 2.4; roundRect(ctx, lx - 7, ly - 9, 14, 18, 4); ctx.stroke();
  }
  ctx.restore();
}

export function drawStarpetal(ctx, p, time) {
  const bob = Math.sin(time * 2.2 + p.id * 1.7) * 6;
  const glow = ctx.createRadialGradient(p.x, p.y + bob, 2, p.x, p.y + bob, 52);
  glow.addColorStop(0, 'rgba(255,226,150,0.75)'); glow.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 52, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y + bob); ctx.rotate(Math.sin(time * 1.4 + p.id) * 0.35);
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate(i * Math.PI * 2 / 5);
    ctx.fillStyle = i % 2 ? '#f6c453' : '#f9d976';
    ctx.beginPath();
    ctx.ellipse(0, -15, 8.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a83c';
  ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
