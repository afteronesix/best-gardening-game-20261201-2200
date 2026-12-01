// Keyboard and mouse: movement keys, tool shortcuts, plot clicks and panel buttons.
// Buttons are registered by render each frame; a click checks buttons first, then plots.

import { W, H, TOOLS, cropById } from './config.js';
import { clickPlot, applyTool, nearestPlot, plotAtPoint, buySeed, sellBasket, deliverOrder, sendGardenerTo, newGame } from './world.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const keys = new Set();

export function attachInput(canvas, state, restart) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = toGame(ev);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.hoverPlot = state.screen === 'play' ? plotAtPoint(state, p.x, p.y) : null;
  });

  canvas.addEventListener('mousedown', (ev) => {
    unlockAudio();
    const p = toGame(ev);
    // buttons first (last registered wins, so overlapping rows behave)
    for (let i = state.buttons.length - 1; i >= 0; i--) {
      const b = state.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        handleButton(state, b, restart);
        return;
      }
    }
    if (state.screen !== 'play' || state.paused) return;
    const plot = plotAtPoint(state, p.x, p.y);
    if (plot) clickPlot(state, plot);
    else if (p.x < 896 && p.y > 150) sendGardenerTo(state, p.x, p.y);
  });

  window.addEventListener('keydown', (ev) => {
    unlockAudio();
    const k = ev.key.toLowerCase();
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
    if (state.screen === 'title' && (k === 'enter' || k === ' ')) { startGame(state); return; }
    if (state.screen === 'summary' && k === 'enter') { restart(); return; }
    if (k === 'm') { toggleMute(); return; }
    if (state.screen !== 'play') return;
    if (k === 'p' || k === 'escape') { state.paused = !state.paused; return; }
    if (state.paused) return;
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) { state.tool = tool.id; sfx.click(); return; }
    if (k === 'q') {
      const ids = ['turnip', 'carrot', 'tomato', 'sunflower', 'pumpkin', 'kale'];
      const next = ids[(ids.indexOf(state.selectedCrop) + 1) % ids.length];
      state.selectedCrop = next;
      state.tool = 'plant';
      sfx.click();
      return;
    }
    if (k === 'b') { sellBasket(state); return; }
    if (k === ' ' || k === 'e') {
      const plot = nearestPlot(state);
      if (plot) applyTool(state, plot);
    }
  });

  window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
}

export function startGame(state) {
  state.screen = 'play';
  sfx.season();
}

function handleButton(state, b, restart) {
  if (b.id === 'start') { startGame(state); return; }
  if (b.id === 'again') { restart(); return; }
  if (b.id === 'title') { restart(true); return; }
  if (state.screen !== 'play' || state.paused) return;
  if (b.id === 'tool') { state.tool = b.data; sfx.click(); }
  else if (b.id === 'buy') buySeed(state, b.data);
  else if (b.id === 'seedrow') { state.selectedCrop = b.data; state.tool = 'plant'; sfx.click(); }
  else if (b.id === 'sell') sellBasket(state);
  else if (b.id === 'deliver') deliverOrder(state, b.data);
}

// Held-key movement, applied each frame before the world update.
export function applyKeys(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  const g = state.gardener;
  let dx = 0;
  let dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  const speed = 230;
  g.x += (dx / len) * speed * dt;
  g.y += (dy / len) * speed * dt;
  g.x = Math.max(40, Math.min(872, g.x));
  g.y = Math.max(190, Math.min(648, g.y));
  g.tx = g.x;
  g.ty = g.y;
  g.pendingPlot = null;
  g.facing = dx < 0 ? -1 : dx > 0 ? 1 : g.facing;
  g.walkPhase += dt * 11;
  g.walking = true;
}
