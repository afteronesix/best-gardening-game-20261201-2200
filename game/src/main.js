// Verdant Vale bootstrap: canvas, state, input, the frame loop, and the ?shot= / ?test=
// hooks the screenshot and headless-playtest tooling drives.

import { newGame, update } from './world.js';
import { render } from './render.js';
import { attachInput, applyKeys } from './input.js';
import { setupShot, runTests } from './shots.js';
import { updateMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const errorBox = document.getElementById('errors');

window.addEventListener('error', (ev) => {
  if (errorBox) errorBox.textContent += `${ev.message}\n`;
});

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261201;
let state = newGame(seed);

function restart(toTitle = false) {
  Object.assign(state, newGame(seed));
  if (!toTitle) state.screen = 'play';
}

attachInput(canvas, state, restart);

const shot = params.get('shot');
if (shot) setupShot(state, shot);
if (params.get('test') === '1') runTests();

let last = performance.now();
let announced = '';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  applyKeys(state, dt);
  update(state, dt);
  updateMusic(dt, state.screen === 'play' && !state.paused);
  render(ctx, state);
  const line = state.screen === 'play'
    ? `${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]} day ${state.day}, ${state.coins} coins`
    : state.screen;
  if (line !== announced) { announced = line; if (status) status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
