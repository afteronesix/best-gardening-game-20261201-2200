// Verdant Vale rendering: every pixel is drawn with canvas shapes — the garden, the
// gardener with a tool in hand, crops at four growth stages, the season calendar,
// the seed shop, the harvest basket and the order board. Render also registers the
// clickable buttons each frame for input.js to dispatch.

import { W, H, SEASONS, CROPS, cropById, GARDEN, BED, PANEL, TOPBAR_H, TOOLS, YEAR_GOAL, plotRect } from './config.js';
import { stageOf, dayProgress, basketValue, basketCount, inSeason } from './world.js';
import { clamp, lerp } from './random.js';
import { isMuted } from './audio.js';

const INK = '#3a2a1a';
const PARCH = '#f7ecd2';
const WOOD = '#8a5a33';
const WOOD_D = '#6e4525';
const GOLD = '#e8a81c';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold', font = 'Verdana') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ellipse(ctx, x, y, r, r, color);
}

// ---- small glyphs ---------------------------------------------------------

export function drawSeasonIcon(ctx, season, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (season === 0) { // spring flower
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ellipse(ctx, Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.3, s * 0.2, '#f48fb1');
    }
    circle(ctx, 0, 0, s * 0.24, '#ffd54f');
  } else if (season === 1) { // summer sun
    ctx.strokeStyle = '#f9a825';
    ctx.lineWidth = s * 0.14;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45);
      ctx.lineTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72);
      ctx.stroke();
    }
    circle(ctx, 0, 0, s * 0.4, '#ffca28');
  } else if (season === 2) { // autumn leaf
    ctx.fillStyle = '#e07b2a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.65, -s * 0.2, s * 0.3, s * 0.35);
    ctx.quadraticCurveTo(s * 0.12, s * 0.55, 0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.12, s * 0.55, -s * 0.3, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.65, -s * 0.2, 0, -s * 0.7);
    ctx.fill();
    ctx.strokeStyle = '#a8541a';
    ctx.lineWidth = s * 0.1;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.45);
    ctx.lineTo(0, s * 0.75);
    ctx.stroke();
  } else { // winter snowflake
    ctx.strokeStyle = '#7fb3d5';
    ctx.lineWidth = s * 0.13;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = Math.cos(a) * s * 0.65;
      const ey = Math.sin(a) * s * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.moveTo(ex * 0.62, ey * 0.62);
      ctx.lineTo(ex * 0.62 + Math.cos(a + 0.7) * s * 0.22, ey * 0.62 + Math.sin(a + 0.7) * s * 0.22);
      ctx.moveTo(ex * 0.62, ey * 0.62);
      ctx.lineTo(ex * 0.62 + Math.cos(a - 0.7) * s * 0.22, ey * 0.62 + Math.sin(a - 0.7) * s * 0.22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  circle(ctx, x, y, r, '#f6c945');
  ctx.strokeStyle = '#c9930a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'c', x, y + 1, r * 1.1, '#a87a08', 'center');
}

// The mature-fruit glyph used in the shop, basket and orders.
export function drawCropIcon(ctx, crop, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const u = s / 20;
  if (crop.id === 'turnip') {
    ellipse(ctx, 0, 3 * u, 7 * u, 6.5 * u, crop.body);
    ellipse(ctx, 0, -1 * u, 7 * u, 3 * u, crop.accent);
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2 * u;
    for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(dx * u, -2 * u); ctx.quadraticCurveTo(dx * 1.6 * u, -8 * u, dx * 2 * u, -11 * u); ctx.stroke(); }
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.moveTo(-5 * u, -2 * u); ctx.lineTo(5 * u, -2 * u); ctx.lineTo(0, 11 * u); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = crop.accent; ctx.lineWidth = 1.4 * u;
    ctx.beginPath(); ctx.moveTo(-3 * u, 2 * u); ctx.lineTo(1 * u, 2 * u); ctx.moveTo(-2 * u, 5.5 * u); ctx.lineTo(2 * u, 5.5 * u); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2 * u;
    for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(0, -2 * u); ctx.quadraticCurveTo(dx * u, -8 * u, dx * 1.8 * u, -11 * u); ctx.stroke(); }
  } else if (crop.id === 'tomato') {
    circle(ctx, 0, 2 * u, 8 * u, crop.body);
    ellipse(ctx, -3 * u, -1 * u, 2.6 * u, 1.8 * u, 'rgba(255,255,255,.45)');
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.moveTo(-5 * u, -5 * u); ctx.lineTo(0, -9 * u); ctx.lineTo(5 * u, -5 * u); ctx.lineTo(2 * u, -3 * u); ctx.lineTo(-2 * u, -3 * u); ctx.closePath(); ctx.fill();
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.body;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 6.5 * u, Math.sin(a) * 6.5 * u, 3.4 * u, 2 * u, crop.body);
    }
    circle(ctx, 0, 0, 5 * u, crop.accent);
    circle(ctx, -1.5 * u, -1 * u, 1.1 * u, '#5d3a17'); circle(ctx, 1.6 * u, 1.2 * u, 1.1 * u, '#5d3a17');
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, 0, 2 * u, 9 * u, 7.5 * u, crop.body);
    ctx.strokeStyle = crop.accent; ctx.lineWidth = 1.6 * u;
    for (const dx of [-4.5, 0, 4.5]) { ctx.beginPath(); ctx.ellipse(dx * u, 2 * u, 3.4 * u, 7 * u, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(-1.4 * u, -8 * u, 2.8 * u, 3.4 * u);
  } else { // kale
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 5 * u, Math.sin(a) * 4 * u + 1 * u, 4.6 * u, 3.4 * u, crop.body);
    }
    ellipse(ctx, 0, 0, 4.4 * u, 3.6 * u, crop.leaf);
  }
  ctx.restore();
}

// ---- crops in the beds ------------------------------------------------------

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, x, baseY, stage, sway) {
  const s = [0.32, 0.55, 0.85, 1.12][stage] || 1;
  const lean = Math.sin(sway) * 0.05;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(lean);
  if (stage === 0) { // seed: mound + seeds
    ellipse(ctx, 0, 0, 13, 5, '#5d3d22');
    circle(ctx, -5, -3, 2.2, '#e8dcc0'); circle(ctx, 3, -4, 2.2, '#e8dcc0'); circle(ctx, 8, -2, 2, '#e8dcc0');
    ctx.restore();
    return;
  }
  const leaf = crop.leaf;
  if (crop.id === 'sunflower') {
    const hgt = 74 * s;
    ctx.strokeStyle = '#4f9c33'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -hgt * 0.5, 0, -hgt); ctx.stroke();
    drawLeaf(ctx, 0, -hgt * 0.45, 18 * s, -0.5, leaf);
    drawLeaf(ctx, 0, -hgt * 0.65, 16 * s, Math.PI + 0.5, leaf);
    if (stage === 3) drawCropIcon(ctx, crop, 0, -hgt - 6, 30);
    else circle(ctx, 0, -hgt - 3, 6 * s, '#8a6d2f');
  } else if (crop.id === 'tomato') {
    for (const [dx, dy, r] of [[-10, -14, 11], [10, -14, 11], [0, -24, 13], [-6, -6, 9], [7, -7, 9]]) {
      circle(ctx, dx * s, dy * s, r * s, leaf);
    }
    if (stage === 3) {
      circle(ctx, -9 * s, -12 * s, 5.5, crop.body); circle(ctx, 8 * s, -18 * s, 6, crop.body);
      circle(ctx, 1 * s, -7 * s, 5, crop.body); circle(ctx, -2 * s, -25 * s, 5.5, crop.body);
    } else if (stage === 2) {
      circle(ctx, -6 * s, -16 * s, 3, '#a8d08d'); circle(ctx, 7 * s, -10 * s, 3, '#a8d08d');
    }
  } else if (crop.id === 'pumpkin') {
    ctx.strokeStyle = '#5b8c3e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16 * s, -2); ctx.quadraticCurveTo(0, -8 * s, 16 * s, -2); ctx.stroke();
    drawLeaf(ctx, -10 * s, -5 * s, 17 * s, -2.6, leaf);
    drawLeaf(ctx, 8 * s, -6 * s, 18 * s, -0.4, leaf);
    drawLeaf(ctx, -2 * s, -10 * s, 15 * s, -1.5, leaf);
    if (stage === 3) {
      ellipse(ctx, -8 * s, -6, 11, 8.5, crop.body);
      ctx.strokeStyle = crop.accent; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(-8 * s, -6, 5, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ellipse(ctx, 10 * s, -5, 8.5, 6.5, crop.body);
    } else if (stage === 2) {
      circle(ctx, 6 * s, -5, 3.4, '#f6c945');
    }
  } else if (crop.id === 'carrot') {
    for (let i = -1; i <= 1; i++) drawLeaf(ctx, 0, -4 * s, (16 + (i === 0 ? 6 : 0)) * s, -Math.PI / 2 + i * 0.45, leaf);
    if (stage >= 2) ellipse(ctx, 0, -1, 6 * s, 3.4 * s, crop.body);
    if (stage === 3) ellipse(ctx, 0, -2, 7.5, 4.4, crop.body);
  } else if (crop.id === 'turnip') {
    for (let i = -1; i <= 1; i++) drawLeaf(ctx, 0, -5 * s, 15 * s, -Math.PI / 2 + i * 0.5, leaf);
    if (stage >= 2) {
      ellipse(ctx, 0, -2, 7 * s, 5 * s, crop.body);
      ellipse(ctx, 0, -5 * s, 7 * s, 2.6 * s, crop.accent);
    }
    if (stage === 3) ellipse(ctx, 0, -3, 8.5, 6, crop.body);
  } else { // kale
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      drawLeaf(ctx, 0, -2, 20 * s, a, i % 2 ? crop.body : crop.leaf);
    }
    if (stage === 3) ellipse(ctx, 0, -8, 8, 6, crop.leaf);
  }
  ctx.restore();
}

function drawCropInPlot(ctx, state, plot, r) {
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  const baseY = r.y + r.h - 14;
  if (stage === 4) { // withered
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 3;
    for (const dx of [-32, 0, 32]) {
      ctx.beginPath(); ctx.moveTo(r.cx + dx, baseY);
      ctx.quadraticCurveTo(r.cx + dx + 6, baseY - 14, r.cx + dx + 12, baseY - 8); ctx.stroke();
      drawLeaf(ctx, r.cx + dx + 10, baseY - 8, 11, 0.7, '#a08b5f');
    }
    return;
  }
  if (stage === 3) { // ripe glow
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3 + plot.sway);
    ctx.fillStyle = `rgba(255, 233, 138, ${0.10 + pulse * 0.08})`;
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8); ctx.fill();
  }
  for (const dx of [-34, 0, 34]) {
    drawPlant(ctx, crop, r.cx + dx, baseY, stage, state.time * 1.6 + plot.sway + dx);
  }
  if (stage === 3) text(ctx, 'RIPE', r.cx, r.y + 10, 10, '#7a5b00', 'center');
}

// ---- the gardener ------------------------------------------------------------

function drawWateringCan(ctx, x, y, tilt, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);
  // body
  ctx.fillStyle = '#4a90a4';
  rr(ctx, -11, -8, 22, 17, 4); ctx.fill();
  ctx.fillStyle = '#3a7688';
  rr(ctx, -11, -8, 22, 5, 3); ctx.fill();
  // spout + rose
  ctx.strokeStyle = '#4a90a4'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(22, -9); ctx.stroke();
  ellipse(ctx, 24, -10, 4.5, 3.2, '#3a7688');
  // handle
  ctx.strokeStyle = '#3a7688'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-2, -10, 8, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, -2); ctx.quadraticCurveTo(-18, 2, -11, 7); ctx.stroke();
  ctx.restore();
}

function drawHeldTool(ctx, state, x, y, facing) {
  const tool = state.tool;
  const watering = state.gardener.action && state.gardener.action.kind === 'water';
  if (tool === 'water') {
    drawWateringCan(ctx, x, y, watering ? -0.55 : -0.08, facing);
  } else if (tool === 'plant') {
    // seed pouch
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
    ctx.fillStyle = '#c9a15c';
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.quadraticCurveTo(0, -13, 8, -8);
    ctx.quadraticCurveTo(11, 4, 6, 9); ctx.quadraticCurveTo(0, 12, -6, 9);
    ctx.quadraticCurveTo(-11, 4, -8, -8); ctx.fill();
    ctx.strokeStyle = '#a37f3d'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.quadraticCurveTo(0, -5, 8, -8); ctx.stroke();
    circle(ctx, -2, 1, 1.8, '#e8dcc0'); circle(ctx, 3, 3, 1.8, '#e8dcc0');
    ctx.restore();
  } else if (tool === 'harvest') {
    // basket
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
    ctx.fillStyle = '#b07f3f';
    ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(12, -4); ctx.lineTo(9, 9); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5f2c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-11, 1); ctx.lineTo(11, 1); ctx.moveTo(-10, 5.5); ctx.lineTo(10, 5.5); ctx.stroke();
    ctx.strokeStyle = '#8a5f2c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, -4, 10, Math.PI, Math.PI * 2); ctx.stroke();
    circle(ctx, -5, -5, 3.4, '#e2452f'); circle(ctx, 3, -6, 3.6, '#f08a2e'); circle(ctx, 8, -4, 3, '#57a83e');
    ctx.restore();
  } else { // hoe
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.rotate(0.5);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 12); ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(11, 14); ctx.lineTo(11, 18); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.walking ? Math.abs(Math.sin(g.walkPhase)) * 3 : Math.sin(state.time * 2) * 0.8;
  const x = g.x;
  const y = g.y - bob;
  ellipse(ctx, x, g.y + 3, 20, 5.5, 'rgba(0,0,0,.22)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(g.facing, 1);
  // legs + boots
  const step = g.walking ? Math.sin(g.walkPhase) * 5 : 0;
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-8 + step * 0.6, -16, 6.5, 13);
  ctx.fillRect(2 - step * 0.6, -16, 6.5, 13);
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(-9 + step * 0.6, -4, 9, 4);
  ctx.fillRect(1 - step * 0.6, -4, 9, 4);
  // overalls body + shirt
  ctx.fillStyle = '#4a6fa5';
  rr(ctx, -10, -34, 20, 20, 4); ctx.fill();
  ctx.fillStyle = '#d9534f';
  rr(ctx, -11, -44, 22, 13, 5); ctx.fill();
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-8, -42, 4, 10); ctx.fillRect(4, -42, 4, 10);
  circle(ctx, -6, -33, 1.6, GOLD); circle(ctx, 6, -33, 1.6, GOLD);
  // arm reaching to the tool
  ctx.strokeStyle = '#d9534f'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(8, -40); ctx.lineTo(17, -30); ctx.stroke();
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(17, -30); ctx.lineTo(20, -27); ctx.stroke();
  // back arm
  ctx.strokeStyle = '#d9534f'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-8, -40); ctx.lineTo(-13, -29 + (g.walking ? Math.sin(g.walkPhase) * 2 : 0)); ctx.stroke();
  // head
  circle(ctx, 1, -52, 10, '#f2c49b');
  circle(ctx, 4.5, -53, 1.5, '#333'); circle(ctx, -2.5, -53, 1.5, '#333');
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(1.5, -48.5, 3.4, 0.15 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ellipse(ctx, 7, -49, 2.4, 1.6, 'rgba(240,130,130,.55)');
  // straw hat
  ellipse(ctx, 1, -59, 16, 4.6, '#e8c96a');
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.arc(1, -59, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c65f10';
  ctx.fillRect(-8, -61, 18, 3);
  ctx.restore();
  drawHeldTool(ctx, state, x + g.facing * 21, y - 27, g.facing);
}

// ---- garden scenery -----------------------------------------------------------

function drawTree(ctx, season, x, y, s, sway) {
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 3 * s, y - 26 * s, x, y - 44 * s); ctx.stroke();
  if (season === 3) {
    ctx.lineWidth = 3.4 * s;
    for (const [dx, dy] of [[-16, -58], [14, -62], [0, -70], [-8, -66], [9, -52]]) {
      ctx.beginPath(); ctx.moveTo(x, y - 40 * s); ctx.lineTo(x + dx * s, y + dy * s); ctx.stroke();
    }
    ellipse(ctx, x, y - 62 * s, 12 * s, 4 * s, 'rgba(255,255,255,.8)');
  } else {
    const c = SEASONS[season].tree;
    const wob = Math.sin(sway) * 1.6;
    circle(ctx, x - 14 * s + wob, y - 52 * s, 15 * s, c);
    circle(ctx, x + 14 * s + wob, y - 54 * s, 16 * s, c);
    circle(ctx, x + wob, y - 66 * s, 17 * s, c);
    if (season === 0) { circle(ctx, x - 8 * s, y - 58 * s, 2.4 * s, '#fff'); circle(ctx, x + 10 * s, y - 62 * s, 2.2 * s, '#fff'); }
    if (season === 2) { circle(ctx, x - 6 * s, y - 56 * s, 2.4 * s, '#c65f10'); circle(ctx, x + 9 * s, y - 60 * s, 2.2 * s, '#f6c945'); }
  }
}

function drawGarden(ctx, state) {
  const season = SEASONS[state.season];
  const p = dayProgress(state);
  const gx = GARDEN.x;
  const gy = GARDEN.y;
  const gw = GARDEN.w;
  const gh = GARDEN.h;
  ctx.save();
  rr(ctx, gx, gy, gw, gh, 10);
  ctx.clip();
  // sky
  const sky = ctx.createLinearGradient(0, gy, 0, gy + 150);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(gx, gy, gw, 150);
  // sun arc
  const sunX = gx + 70 + p * (gw - 140);
  const sunY = gy + 96 - Math.sin(p * Math.PI) * 58;
  circle(ctx, sunX, sunY, 17, state.season === 3 ? '#f2e3b3' : '#ffd94d');
  circle(ctx, sunX, sunY, 24, 'rgba(255,217,77,.25)');
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 3; i++) {
    const cx = gx + ((state.time * (6 + i * 3) + i * 300) % (gw + 160)) - 80;
    const cy = gy + 26 + i * 22;
    ellipse(ctx, cx, cy, 34, 11, 'rgba(255,255,255,.85)');
    ellipse(ctx, cx + 22, cy + 3, 24, 9, 'rgba(255,255,255,.85)');
    ellipse(ctx, cx - 24, cy + 3, 22, 8, 'rgba(255,255,255,.85)');
  }
  // hills + trees
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(gx, gy + 150);
  ctx.quadraticCurveTo(gx + gw * 0.25, gy + 96, gx + gw * 0.5, gy + 132);
  ctx.quadraticCurveTo(gx + gw * 0.75, gy + 100, gx + gw, gy + 140);
  ctx.lineTo(gx + gw, gy + 150);
  ctx.closePath(); ctx.fill();
  drawTree(ctx, state.season, gx + 52, gy + 150, 1, state.time);
  drawTree(ctx, state.season, gx + gw - 56, gy + 150, 1.1, state.time + 2);
  drawTree(ctx, state.season, gx + gw * 0.52, gy + 146, 0.7, state.time + 4);
  // fence
  ctx.fillStyle = '#a97c4f';
  ctx.fillRect(gx, gy + 138, gw, 5);
  ctx.fillRect(gx, gy + 152, gw, 5);
  for (let x = gx + 8; x < gx + gw; x += 42) ctx.fillRect(x, gy + 130, 7, 34);
  // grass with mowing stripes
  ctx.fillStyle = season.grass;
  ctx.fillRect(gx, gy + 150, gw, gh - 150);
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 8; i++) if (i % 2 === 0) ctx.fillRect(gx + i * (gw / 8), gy + 150, gw / 8, gh - 150);
  if (state.season === 3) {
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(gx, gy + 150, gw, 10);
  }
  // dusk tint
  const dusk = p > 0.78 ? (p - 0.78) / 0.22 : p < 0.08 ? (0.08 - p) / 0.08 : 0;
  if (dusk > 0) { ctx.fillStyle = `rgba(70, 50, 110, ${dusk * 0.16})`; ctx.fillRect(gx, gy, gw, gh); }

  // beds + plots
  for (let bed = 0; bed < 4; bed++) {
    const by = BED.firstY + bed * (BED.h + BED.gap);
    ctx.fillStyle = WOOD_D;
    rr(ctx, BED.x, by, BED.w, BED.h, 8); ctx.fill();
    ctx.fillStyle = WOOD;
    rr(ctx, BED.x + 3, by + 3, BED.w - 6, BED.h - 6, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(BED.x + 6, by + BED.h / 2); ctx.lineTo(BED.x + BED.w - 6, by + BED.h / 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const plot = state.plots[bed * 6 + i];
      const r = plotRect(bed, i);
      const dry = plot.moisture < 0.22;
      const soil = state.season === 3
        ? (dry ? '#a89a86' : '#7d6a52')
        : (dry ? '#b08954' : '#6e4a2f');
      ctx.fillStyle = soil;
      rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
      // furrows
      ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 3;
      for (const fy of [0.3, 0.55, 0.8]) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + r.h * fy); ctx.lineTo(r.x + r.w - 8, r.y + r.h * fy); ctx.stroke();
      }
      if (plot.moisture > 0.55) { ctx.fillStyle = 'rgba(90,140,200,.14)'; rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill(); }
      if (plot.crop) drawCropInPlot(ctx, state, plot, r);
      if (plot.crop && dry && !plot.withered) {
        // thirst droplet
        ctx.save(); ctx.translate(r.cx + 46, r.y + 14);
        ctx.fillStyle = '#5aa7d6';
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(5, 2, 4, 5); ctx.quadraticCurveTo(0, 8, -4, 5); ctx.quadraticCurveTo(-5, 2, 0, -6); ctx.fill();
        ctx.restore();
      }
      if (state.hoverPlot === plot && state.screen === 'play') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8); ctx.stroke();
      }
    }
  }
  drawGardener(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 3;
  rr(ctx, gx, gy, gw, gh, 10); ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = clamp(1 - p.t / p.life, 0, 1);
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(90,167,214,${a})`;
      ellipse(ctx, p.x, p.y, 2.6, 4.2, ctx.fillStyle);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(176,137,84,${a * 0.8})`;
      circle(ctx, p.x, p.y, 3.5, ctx.fillStyle);
    } else if (p.kind === 'spark') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.t * 3);
      ctx.fillStyle = `rgba(255,217,77,${a})`;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(1.8, -1.8); ctx.lineTo(6, 0); ctx.lineTo(1.8, 1.8); ctx.lineTo(0, 6); ctx.lineTo(-1.8, 1.8); ctx.lineTo(-6, 0); ctx.lineTo(-1.8, -1.8);
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else if (p.kind === 'petal') {
      ellipse(ctx, p.x + Math.sin(state.time * 2 + (p.sway || 0)) * 8, p.y, 4, 2.6, `rgba(244,143,177,${a * 0.9})`);
    } else if (p.kind === 'leaf') {
      ellipse(ctx, p.x + Math.sin(state.time * 2.4 + (p.sway || 0)) * 10, p.y, 4.4, 2.8, `rgba(224,123,42,${a * 0.9})`);
    } else if (p.kind === 'snow') {
      circle(ctx, p.x + Math.sin(state.time * 1.6 + (p.sway || 0)) * 7, p.y, 2.6, `rgba(255,255,255,${a})`);
    } else if (p.kind === 'pollen') {
      circle(ctx, p.x, p.y, 1.6, `rgba(255,236,150,${a * 0.8})`);
    }
  }
}

// ---- top bar: the season calendar ---------------------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(0, 0, W, TOPBAR_H);
  ctx.fillStyle = '#243d1f';
  ctx.fillRect(0, TOPBAR_H - 4, W, 4);
  // calendar card
  ctx.fillStyle = PARCH;
  rr(ctx, 12, 7, 330, 44, 8); ctx.fill();
  drawSeasonIcon(ctx, state.season, 42, 29, 30);
  text(ctx, SEASONS[state.season].name.toUpperCase(), 66, 21, 17, INK);
  text(ctx, `Day ${state.day} of 7 · Year 1`, 66, 40, 12.5, '#6b543a');
  // year dots
  for (let i = 0; i < 4; i++) {
    circle(ctx, 190 + i * 17, 21, 5.5, i < state.season ? '#9db38f' : i === state.season ? '#4f9c33' : '#d8cbb0');
  }
  // day progress
  ctx.fillStyle = '#e2d3ae';
  rr(ctx, 186, 33, 144, 10, 5); ctx.fill();
  const grad = ctx.createLinearGradient(186, 0, 330, 0);
  grad.addColorStop(0, '#f6c945'); grad.addColorStop(0.6, '#7ecbf2'); grad.addColorStop(1, '#7a6fb0');
  ctx.fillStyle = grad;
  rr(ctx, 186, 33, Math.max(10, 144 * dayProgress(state)), 10, 5); ctx.fill();
  circle(ctx, 186 + 144 * dayProgress(state), 38, 5, '#fff3a6');
  // title + year goal
  text(ctx, 'VERDANT VALE', 640, 19, 19, '#f2e7c8', 'center', 'bold', 'Georgia');
  ctx.fillStyle = '#3c5c33';
  rr(ctx, 500, 32, 280, 13, 6); ctx.fill();
  ctx.fillStyle = '#8fd45e';
  rr(ctx, 502, 34, 276 * clamp(state.earned / YEAR_GOAL, 0, 1), 9, 5); ctx.fill();
  text(ctx, `Year goal ${state.earned} / ${YEAR_GOAL}c`, 640, 38.5, 10.5, '#f2e7c8', 'center');
  // coins + score
  drawCoin(ctx, 968, 29, 13);
  text(ctx, `${state.coins}`, 990, 29, 19, '#ffe98a');
  text(ctx, `Score ${state.score}`, 1080, 29, 15, '#f2e7c8');
  text(ctx, `Orders ${state.ordersDone}`, 1196, 29, 15, '#f2e7c8');
}

// ---- right panel: tools, seed shop, basket, orders ------------------------------

function button(ctx, state, id, x, y, w, h, draw, data = null, enabled = true, selected = false) {
  const hover = enabled && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.fillStyle = !enabled ? '#d8cbb0' : selected ? '#5da244' : hover ? '#ffe9a8' : '#f2e2bc';
  rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = selected ? '#3f7a2c' : '#b89b62'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 7); ctx.stroke();
  draw(hover);
  if (enabled) state.buttons.push({ id, x, y, w, h, data });
}

function sectionHeader(ctx, x, y, label) {
  ctx.fillStyle = WOOD;
  rr(ctx, x, y, PANEL.w - 20, 20, 5); ctx.fill();
  text(ctx, label, x + 10, y + 10.5, 12.5, '#f7ecd2');
}

function drawToolIcon(ctx, toolId, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (toolId === 'water') {
    drawWateringCan(ctx, 0, 2, -0.15, 1);
  } else if (toolId === 'plant') {
    drawLeaf(ctx, -2, 6, 15, -1.9, '#57a83e');
    drawLeaf(ctx, 2, 6, 15, -1.2, '#6fc24f');
    ctx.strokeStyle = '#57a83e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -2); ctx.stroke();
    ellipse(ctx, 0, 9, 9, 3, '#6e4a2f');
  } else if (toolId === 'harvest') {
    ctx.fillStyle = '#b07f3f';
    ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5f2c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -2, 10, Math.PI, Math.PI * 2); ctx.stroke();
    circle(ctx, -4, -4, 3.4, '#e2452f'); circle(ctx, 4, -5, 3.4, '#f08a2e');
  } else {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(4, -10); ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(13, -8); ctx.lineTo(11, -3); ctx.lineTo(1, -6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawPanel(ctx, state) {
  const px = PANEL.x;
  const py = PANEL.y;
  ctx.fillStyle = PARCH;
  rr(ctx, px, py, PANEL.w, PANEL.h, 10); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 3;
  rr(ctx, px, py, PANEL.w, PANEL.h, 10); ctx.stroke();
  let y = py + 10;
  const innerX = px + 10;
  const innerW = PANEL.w - 20;

  // tools
  sectionHeader(ctx, innerX, y, 'TOOLS'); y += 26;
  const tw = (innerW - 18) / 4;
  TOOLS.forEach((tool, i) => {
    button(ctx, state, 'tool', innerX + i * (tw + 6), y, tw, 52, () => {
      drawToolIcon(ctx, tool.id, innerX + i * (tw + 6) + tw / 2, y + 18);
      text(ctx, tool.name, innerX + i * (tw + 6) + tw / 2, y + 40, 11.5, state.tool === tool.id ? '#fff' : INK, 'center');
      text(ctx, tool.key, innerX + i * (tw + 6) + tw - 9, y + 10, 10, state.tool === tool.id ? '#e8f5d8' : '#9a7d4f', 'center');
    }, tool.id, true, state.tool === tool.id);
  });
  y += 60;

  // seed shop / inventory
  sectionHeader(ctx, innerX, y, 'SEED SHOP · INVENTORY'); y += 26;
  for (const crop of CROPS) {
    const ok = inSeason(crop, state.season);
    const selected = state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#e6f3d8' : 'rgba(255,255,255,.35)';
    rr(ctx, innerX, y, innerW, 30, 6); ctx.fill();
    if (selected) { ctx.strokeStyle = '#5da244'; ctx.lineWidth = 2; rr(ctx, innerX, y, innerW, 30, 6); ctx.stroke(); }
    drawCropIcon(ctx, crop, innerX + 18, y + 15, 24);
    text(ctx, crop.name, innerX + 38, y + 11, 13, ok ? INK : '#9a8a6d');
    text(ctx, ok ? `${crop.days}d to grow · sells ${crop.sell}c` : 'out of season', innerX + 38, y + 23, 10, '#8a7550', 'left', 'normal');
    text(ctx, `×${state.seeds[crop.id]}`, innerX + innerW - 92, y + 15, 15, state.seeds[crop.id] > 0 ? INK : '#b0a07e', 'center');
    button(ctx, state, 'buy', innerX + innerW - 64, y + 4, 58, 22, () => {
      drawCoin(ctx, innerX + innerW - 50, y + 15, 6.5);
      text(ctx, `${crop.seed}`, innerX + innerW - 30, y + 15, 12, state.coins >= crop.seed ? INK : '#b0a07e', 'center');
    }, crop.id, state.coins >= crop.seed);
    state.buttons.push({ id: 'seedrow', x: innerX, y, w: innerW - 70, h: 30, data: crop.id });
    y += 32;
  }
  y += 4;

  // harvest basket
  sectionHeader(ctx, innerX, y, 'HARVEST BASKET'); y += 26;
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = innerX + col * (innerW / 3);
    const by = y + row * 27;
    drawCropIcon(ctx, crop, bx + 16, by + 13, 22);
    text(ctx, `×${state.basket[crop.id]}`, bx + 34, by + 13, 14, state.basket[crop.id] > 0 ? INK : '#b0a07e');
  });
  y += 58;
  button(ctx, state, 'sell', innerX, y, innerW, 28, () => {
    text(ctx, basketCount(state) > 0 ? `Sell basket · ${basketValue(state)} coins` : 'Sell basket (empty)', innerX + innerW / 2, y + 14, 13.5, basketCount(state) > 0 ? INK : '#9a8a6d', 'center');
  }, null, basketCount(state) > 0);
  y += 34;

  // orders
  sectionHeader(ctx, innerX, y, 'CUSTOMER ORDERS'); y += 26;
  state.orders.forEach((order, i) => {
    const crop = cropById(order.crop);
    const have = state.basket[order.crop];
    const ready = have >= order.qty;
    ctx.fillStyle = ready ? '#e6f3d8' : 'rgba(255,255,255,.35)';
    rr(ctx, innerX, y, innerW, 50, 7); ctx.fill();
    ctx.strokeStyle = ready ? '#5da244' : '#cbb98d'; ctx.lineWidth = 2;
    rr(ctx, innerX, y, innerW, 50, 7); ctx.stroke();
    drawCropIcon(ctx, crop, innerX + 24, y + 24, 30);
    text(ctx, `${order.customer} wants ${order.qty} ${crop.name}`, innerX + 46, y + 13, 12.5, INK);
    text(ctx, `You have ${have} / ${order.qty}`, innerX + 46, y + 29, 11.5, ready ? '#3f7a2c' : '#8a7550', 'left', 'normal');
    drawCoin(ctx, innerX + 52, y + 42, 6);
    text(ctx, `${order.reward}`, innerX + 62, y + 42, 11.5, '#a87a08');
    button(ctx, state, 'deliver', innerX + innerW - 92, y + 11, 84, 28, () => {
      text(ctx, 'Deliver', innerX + innerW - 50, y + 25, 12.5, ready ? INK : '#9a8a6d', 'center');
    }, i, ready);
    y += 55;
  });
}

// ---- bottom bar, banner, toast ---------------------------------------------------

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(0, 664, W, 56);
  const tool = TOOLS.find((t) => t.id === state.tool);
  const crop = cropById(state.selectedCrop);
  const hint = state.tool === 'plant'
    ? `Planting ${crop.name} (${state.seeds[crop.id]} seeds) — click a plot, or click a seed row to change crop`
    : state.tool === 'water' ? 'Watering can ready — click a plot to soak it; moist soil grows crops'
    : state.tool === 'harvest' ? 'Click a RIPE crop to pick it into the basket'
    : 'Click a plot to clear it (withered or unwanted crops)';
  text(ctx, `${tool.name}: ${hint}`, 20, 682, 13.5, '#f2e7c8');
  text(ctx, 'WASD move · Space use tool · B sell basket · P pause · M mute', 20, 702, 11.5, '#b9cf9f', 'left', 'normal');
  text(ctx, isMuted() ? 'Sound off (M)' : 'Sound on (M)', 1260, 692, 11.5, '#b9cf9f', 'right', 'normal');
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const t = state.banner.t;
  const a = t < 0.3 ? t / 0.3 : t > 2.1 ? Math.max(0, (2.6 - t) / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#2e4a26';
  rr(ctx, 290, 92, 340, 62, 10); ctx.fill();
  ctx.strokeStyle = '#f2e7c8'; ctx.lineWidth = 2;
  rr(ctx, 290, 92, 340, 62, 10); ctx.stroke();
  drawSeasonIcon(ctx, state.season, 330, 123, 34);
  text(ctx, state.banner.text, 470, 112, 21, '#f7ecd2', 'center', 'bold', 'Georgia');
  text(ctx, state.banner.sub, 470, 136, 12, '#cfe3b8', 'center', 'normal');
  ctx.restore();
}

function drawToast(ctx, state) {
  if (!state.toast) return;
  const t = state.toast.t;
  const a = t < 0.2 ? t / 0.2 : t > 2.7 ? Math.max(0, (3.2 - t) / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'bold 14px Verdana, sans-serif';
  const w = ctx.measureText(state.toast.text).width + 36;
  ctx.fillStyle = 'rgba(46,74,38,.95)';
  rr(ctx, 640 - w / 2, 616, w, 32, 16); ctx.fill();
  text(ctx, state.toast.text, 640, 632, 14, '#f7ecd2', 'center');
  ctx.restore();
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    const a = clamp(1 - f.t / 1.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(40,30,10,.8)'; ctx.lineWidth = 3.5;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// ---- screens ---------------------------------------------------------------------

function drawTitleBackdrop(ctx, state) {
  // A scenic spring garden behind the title card: reuse the real garden renderer with a
  // decorative plot pattern so the title screen already shows beds, stages and the can.
  const demo = {
    ...state,
    screen: 'play',
    plots: state.plots.map((p, i) => {
      const pattern = [
        ['turnip', 1], ['carrot', 0.6], [null, 0], ['turnip', 0.3], ['carrot', 1], ['turnip', 0.75],
        ['carrot', 0.2], ['turnip', 1], ['carrot', 0.85], [null, 0], ['turnip', 0.5], ['carrot', 0.35],
        [null, 0], ['turnip', 0.9], ['carrot', 1], ['turnip', 0.15], [null, 0], ['carrot', 0.55],
        ['turnip', 0.65], [null, 0], ['carrot', 0.45], ['turnip', 1], ['carrot', 0.25], [null, 0],
      ];
      const [crop, growth] = pattern[i % pattern.length];
      return { ...p, crop, growth, moisture: 0.8, withered: false };
    }),
    gardener: { ...state.gardener, x: 470, y: 470, facing: 1, walking: false, action: { kind: 'water' }, actionT: 0.5 },
    tool: 'water',
    hoverPlot: null,
  };
  drawGarden(ctx, demo);
}

function drawTitle(ctx, state) {
  drawTitleBackdrop(ctx, state);
  ctx.fillStyle = 'rgba(24, 38, 20, .45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PARCH;
  rr(ctx, 330, 96, 620, 520, 16); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 4;
  rr(ctx, 330, 96, 620, 520, 16); ctx.stroke();
  drawSeasonIcon(ctx, 0, 430, 158, 40);
  drawSeasonIcon(ctx, 1, 560, 158, 40);
  drawSeasonIcon(ctx, 2, 690, 158, 40);
  drawSeasonIcon(ctx, 3, 820, 158, 40);
  text(ctx, 'VERDANT VALE', 640, 222, 52, '#2e4a26', 'center', 'bold', 'Georgia');
  text(ctx, 'A Year in the Garden', 640, 262, 22, '#7a5b2e', 'center', 'normal', 'Georgia');
  const lines = [
    ['Plant', 'Choose seeds and click a garden bed to sow them.'],
    ['Water', 'Keep soil moist with the watering can so crops grow.'],
    ['Harvest', 'Pick ripe crops into your basket and sell them for coins.'],
    ['Orders', 'Fill customer orders for bonus coins across four seasons.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 318 + i * 44;
    if (i === 3) { // orders: a gold star
      ctx.save(); ctx.translate(420, y); ctx.fillStyle = '#e8a81c';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const rad = k % 2 === 0 ? 13 : 5.5;
        ctx[k === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else {
      drawToolIcon(ctx, ['plant', 'water', 'harvest'][i], 420, y);
    }
    text(ctx, head, 452, y - 8, 16, INK);
    text(ctx, body, 452, y + 11, 12.5, '#6b543a', 'left', 'normal');
  });
  text(ctx, `Earn ${YEAR_GOAL} coins in one year to become Master Gardener.`, 640, 512, 14, '#3f7a2c', 'center');
  button(ctx, state, 'start', 520, 532, 240, 52, () => {
    text(ctx, 'Start Gardening', 640, 558, 19, '#fff', 'center');
  }, null, true, true);
  text(ctx, 'WASD / arrows move · mouse clicks plots & buttons · 1-4 tools · B sell · P pause · M mute', 640, 600, 11.5, '#8a7550', 'center', 'normal');
}

function drawSummary(ctx, state) {
  drawGarden(ctx, state);
  ctx.fillStyle = 'rgba(24, 38, 20, .55)';
  ctx.fillRect(0, 0, W, H);
  const s = state.summary;
  ctx.fillStyle = PARCH;
  rr(ctx, 360, 110, 560, 500, 16); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 4;
  rr(ctx, 360, 110, 560, 500, 16); ctx.stroke();
  drawSeasonIcon(ctx, 0, 470, 162, 34);
  drawSeasonIcon(ctx, 1, 575, 162, 34);
  drawSeasonIcon(ctx, 2, 680, 162, 34);
  drawSeasonIcon(ctx, 3, 785, 162, 34);
  text(ctx, 'Year One Complete!', 640, 216, 34, '#2e4a26', 'center', 'bold', 'Georgia');
  text(ctx, s.rating, 640, 258, 26, '#b8860b', 'center', 'bold', 'Georgia');
  text(ctx, s.goalMet ? `Year goal reached — ${s.earned} / ${YEAR_GOAL} coins` : `Year goal: ${s.earned} / ${YEAR_GOAL} coins`, 640, 288, 14, s.goalMet ? '#3f7a2c' : '#8a7550', 'center');
  const rows = [
    ['Coins earned', `${s.earned}c`],
    ['Crops harvested', `${s.harvested}`],
    ['Orders filled', `${s.ordersDone}`],
    ['Final score', `${s.score}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 340 + i * 44;
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    rr(ctx, 440, y - 17, 400, 36, 8); ctx.fill();
    text(ctx, label, 460, y + 1, 15, INK);
    text(ctx, value, 820, y + 1, 16, INK, 'right');
  });
  button(ctx, state, 'again', 470, 528, 160, 48, () => {
    text(ctx, 'Play Again', 550, 552, 16, '#fff', 'center');
  }, null, true, true);
  button(ctx, state, 'title', 650, 528, 160, 48, () => {
    text(ctx, 'Title', 730, 552, 16, INK, 'center');
  });
}

function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(24, 38, 20, .5)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PARCH;
  rr(ctx, 490, 290, 300, 140, 14); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 3;
  rr(ctx, 490, 290, 300, 140, 14); ctx.stroke();
  text(ctx, 'Paused', 640, 340, 30, '#2e4a26', 'center', 'bold', 'Georgia');
  text(ctx, 'Press P or Esc to keep gardening', 640, 384, 13, '#6b543a', 'center', 'normal');
}

// ---- frame ------------------------------------------------------------------------

export function render(ctx, state) {
  state.buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawGarden(ctx, state);
  drawPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawBanner(ctx, state);
  drawToast(ctx, state);
  drawFloaters(ctx, state);
  if (state.screen === 'summary') drawSummary(ctx, state);
  else if (state.paused) drawPause(ctx, state);
}
