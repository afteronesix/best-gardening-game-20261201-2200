// Verdant Vale world: the whole game state and every rule that changes it — planting,
// watering, growth, harvest, the seed shop, the basket, customer orders and the
// season calendar. Rendering reads this state; input calls these functions.

import { BEDS, PLOTS_PER_BED, CROPS, cropById, CUSTOMERS, DAY_SECONDS, SEASON_DAYS, SEASONS, START_COINS, YEAR_GOAL, plotRect, GARDEN } from './config.js';
import { makeRng, clamp, dist, pick } from './random.js';
import { sfx, setSeasonMusic } from './audio.js';

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return 4;
  const p = plot.growth;
  if (p < 0.15) return 0; // seed
  if (p < 0.45) return 1; // sprout
  if (p < 0.85) return 2; // growing
  return 3;               // mature
}

export function newGame(seed = 20261201) {
  const plots = [];
  for (let bed = 0; bed < BEDS; bed++) {
    for (let i = 0; i < PLOTS_PER_BED; i++) {
      plots.push({ bed, index: i, crop: null, growth: 0, moisture: 0.4, withered: false, sway: Math.random() * 6.28 });
    }
  }
  const state = {
    rng: makeRng(seed),
    screen: 'title',           // title | play | summary
    paused: false,
    time: 0,
    season: 0,
    day: 1,
    dayTime: 0,                // seconds into the current day
    coins: START_COINS,
    earned: 0,                 // gross coins earned this year (the year goal)
    score: 0,
    harvested: 0,
    ordersDone: 0,
    seeds: { turnip: 4, carrot: 2, tomato: 0, sunflower: 0, pumpkin: 0, kale: 0 },
    basket: { turnip: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0, kale: 0 },
    plots,
    tool: 'plant',
    selectedCrop: 'turnip',
    gardener: { x: 470, y: 560, tx: 470, ty: 560, facing: 1, walking: false, walkPhase: 0, action: null, actionT: 0, pendingPlot: null },
    orders: [],
    particles: [],
    floaters: [],              // floating "+11c" texts
    banner: null,              // { text, sub, t }
    toast: null,               // { text, t }
    hoverPlot: null,
    mouse: { x: 0, y: 0 },
    buttons: [],               // rebuilt by render each frame: { id, x, y, w, h, data }
    freezeClock: false,        // screenshot scenes hold the day still
    summary: null,
  };
  state.orders = [makeOrder(state), makeOrder(state)];
  setSeasonMusic(0);
  return state;
}

export function seasonName(state) {
  return SEASONS[state.season].name;
}

export function inSeason(crop, season) {
  return crop.seasons.includes(season);
}

function makeOrder(state) {
  const available = CROPS.filter((c) => inSeason(c, state.season));
  const crop = pick(state.rng, available.length ? available : CROPS);
  const qty = 2 + Math.floor(state.rng() * 4); // 2..5
  const reward = Math.round(crop.sell * qty * 1.6) + 5;
  return { customer: pick(state.rng, CUSTOMERS), crop: crop.id, qty, reward, fresh: 0 };
}

export function toast(state, text) {
  state.toast = { text, t: 0 };
}

export function banner(state, text, sub) {
  state.banner = { text, sub, t: 0 };
}

function floatText(state, x, y, text, color = '#fff7c4') {
  state.floaters.push({ x, y, text, color, t: 0 });
}

function burst(state, x, y, kind, n = 10) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      kind, x: x + (state.rng() - 0.5) * 40, y: y + (state.rng() - 0.5) * 14,
      vx: (state.rng() - 0.5) * 60, vy: -30 - state.rng() * 70, t: 0, life: 0.6 + state.rng() * 0.5,
    });
  }
}

// ---- gardener movement -------------------------------------------------

export function sendGardenerTo(state, x, y, plot = null) {
  const g = state.gardener;
  g.tx = clamp(x, GARDEN.x + 24, GARDEN.x + GARDEN.w - 24);
  g.ty = clamp(y, 190, GARDEN.y + GARDEN.h - 16);
  g.pendingPlot = plot;
  g.walking = true;
}

function updateGardener(state, dt) {
  const g = state.gardener;
  if (g.action) {
    g.actionT -= dt;
    if (g.action.kind === 'water' && g.actionT > 0.1) {
      const r = plotRect(g.action.plot.bed, g.action.plot.index);
      for (let i = 0; i < 4; i++) {
        state.particles.push({
          kind: 'drop', x: g.x + g.facing * 27 + (state.rng() - 0.5) * 8, y: g.y - 27,
          vx: g.facing * (45 + state.rng() * 55), vy: -14 + state.rng() * 22, t: 0, life: 0.6,
        });
      }
    }
    if (g.actionT <= 0) g.action = null;
    return;
  }
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const d = Math.hypot(dx, dy);
  const speed = 230;
  if (d <= Math.max(4, speed * dt)) {
    g.x = g.tx;
    g.y = g.ty;
    g.walking = false;
    if (g.pendingPlot) {
      const plot = g.pendingPlot;
      g.pendingPlot = null;
      applyTool(state, plot);
    }
    return;
  }
  g.x += (dx / d) * speed * dt;
  g.y += (dy / d) * speed * dt;
  g.facing = dx < -2 ? -1 : dx > 2 ? 1 : g.facing;
  g.walkPhase += dt * 11;
  g.walking = true;
}

// ---- tools --------------------------------------------------------------

export function applyTool(state, plot) {
  const r = plotRect(plot.bed, plot.index);
  const g = state.gardener;
  g.facing = r.cx >= g.x ? 1 : -1;
  if (state.tool === 'plant') {
    if (plot.crop) { toast(state, 'That plot is already planted.'); sfx.error(); return; }
    const crop = cropById(state.selectedCrop);
    if (!inSeason(crop, state.season)) { toast(state, `${crop.name} does not grow in ${seasonName(state)}.`); sfx.error(); return; }
    if (state.seeds[crop.id] <= 0) { toast(state, `No ${crop.name} seeds — buy some in the seed shop.`); sfx.error(); return; }
    state.seeds[crop.id]--;
    plot.crop = crop.id;
    plot.growth = 0.02;
    plot.withered = false;
    plot.moisture = Math.max(plot.moisture, 0.35);
    g.action = { kind: 'plant', plot }; g.actionT = 0.35;
    burst(state, r.cx, r.cy + 10, 'dust', 7);
    sfx.plant();
  } else if (state.tool === 'water') {
    plot.moisture = 1;
    g.action = { kind: 'water', plot }; g.actionT = 0.7;
    sfx.water();
  } else if (state.tool === 'harvest') {
    if (!plot.crop) { toast(state, 'Nothing to harvest there yet.'); sfx.error(); return; }
    if (plot.withered) { toast(state, 'That crop withered — clear the plot.'); sfx.error(); return; }
    if (stageOf(plot) < 3) { toast(state, 'Not ripe yet — keep it watered.'); sfx.error(); return; }
    const crop = cropById(plot.crop);
    state.basket[crop.id]++;
    state.harvested++;
    state.score += 2;
    floatText(state, r.cx, r.cy - 34, `+1 ${crop.name}`, '#d8ffd0');
    burst(state, r.cx, r.cy - 8, 'spark', 12);
    plot.crop = null; plot.growth = 0; plot.moisture = Math.max(plot.moisture, 0.3);
    g.action = { kind: 'harvest', plot }; g.actionT = 0.35;
    sfx.harvest();
  } else if (state.tool === 'clear') {
    if (!plot.crop) { toast(state, 'That plot is already clear.'); sfx.error(); return; }
    plot.crop = null; plot.growth = 0; plot.withered = false;
    burst(state, r.cx, r.cy + 8, 'dust', 8);
    g.action = { kind: 'clear', plot }; g.actionT = 0.3;
    sfx.clear();
  }
}

export function clickPlot(state, plot) {
  const r = plotRect(plot.bed, plot.index);
  const standY = r.y + r.h + 14;
  const g = state.gardener;
  if (dist(g.x, g.y, r.cx, standY) < 26) {
    g.pendingPlot = null;
    applyTool(state, plot);
  } else {
    sendGardenerTo(state, r.cx, standY, plot);
  }
}

// ---- economy -------------------------------------------------------------

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seed) { toast(state, `Not enough coins for ${crop.name} seeds.`); sfx.error(); return; }
  state.coins -= crop.seed;
  state.seeds[cropId]++;
  state.selectedCrop = cropId;
  sfx.buy();
}

export function basketValue(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id] * c.sell, 0);
}

export function basketCount(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id], 0);
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) { toast(state, 'The basket is empty — harvest something first.'); sfx.error(); return; }
  for (const c of CROPS) state.basket[c.id] = 0;
  state.coins += value;
  state.earned += value;
  state.score += value;
  floatText(state, 1088, 430, `+${value} coins`, '#ffe98a');
  sfx.coin();
}

export function deliverOrder(state, index) {
  const order = state.orders[index];
  if (!order) return;
  if (state.basket[order.crop] < order.qty) {
    toast(state, `${order.customer} needs ${order.qty} ${cropById(order.crop).name} — you have ${state.basket[order.crop]}.`);
    sfx.error();
    return;
  }
  state.basket[order.crop] -= order.qty;
  state.coins += order.reward;
  state.earned += order.reward;
  state.score += 25 + order.reward;
  state.ordersDone++;
  floatText(state, 1088, 540 + index * 64, `+${order.reward} coins`, '#ffe98a');
  toast(state, `${order.customer} is delighted! Order complete.`);
  state.orders[index] = makeOrder(state);
  sfx.order();
}

// ---- calendar -------------------------------------------------------------

function endOfDay(state) {
  state.day++;
  if (state.day > SEASON_DAYS) {
    state.day = 1;
    state.season++;
    if (state.season > 3) {
      finishYear(state);
      return;
    }
    setSeasonMusic(state.season);
    banner(state, `${seasonName(state)} arrives`, seasonBlurb(state.season));
    sfx.season();
    // Crops that cannot live in the new season wither where they stand.
    let withered = 0;
    for (const plot of state.plots) {
      if (plot.crop && !inSeason(cropById(plot.crop), state.season) && !plot.withered) {
        plot.withered = true;
        withered++;
      }
    }
    if (withered > 0) toast(state, `${withered} crop${withered > 1 ? 's' : ''} withered in the new season.`);
    // Orders for crops the new season cannot grow are swapped for fresh ones.
    state.orders = state.orders.map((o) => (inSeason(cropById(o.crop), state.season) ? o : makeOrder(state)));
  } else {
    banner(state, `Day ${state.day}`, `${seasonName(state)} · Year 1`);
    sfx.bell();
  }
  state.dayTime = 0;
}

function seasonBlurb(season) {
  return [
    'Turnips and carrots love the mild soil.',
    'Tomatoes and sunflowers soak up the sun.',
    'Pumpkin season — and the last turnips.',
    'Only hardy kale grows under the snow.',
  ][season];
}

function finishYear(state) {
  const rating = state.earned >= YEAR_GOAL ? 'Master Gardener'
    : state.earned >= 420 ? 'Green Thumb'
    : state.earned >= 260 ? 'Seasoned Gardener'
    : state.earned >= 130 ? 'Budding Gardener' : 'Seedling';
  state.summary = {
    earned: state.earned,
    harvested: state.harvested,
    ordersDone: state.ordersDone,
    score: state.score,
    rating,
    goalMet: state.earned >= YEAR_GOAL,
  };
  state.screen = 'summary';
  sfx.season();
}

export function ratingFor(earned) {
  return earned >= YEAR_GOAL ? 'Master Gardener' : earned >= 420 ? 'Green Thumb' : earned >= 260 ? 'Seasoned Gardener' : earned >= 130 ? 'Budding Gardener' : 'Seedling';
}

// ---- per-frame update ------------------------------------------------------

export function update(state, dt) {
  state.time += dt;
  if (state.banner) { state.banner.t += dt; if (state.banner.t > 2.6) state.banner = null; }
  if (state.toast) { state.toast.t += dt; if (state.toast.t > 3.2) state.toast = null; }

  // particles and floating texts always drift, even on menus
  for (const p of state.particles) {
    p.t += dt;
    if (p.kind === 'drop') { p.vy += 420 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const f of state.floaters) { f.t += dt; f.y -= 26 * dt; }
  state.floaters = state.floaters.filter((f) => f.t < 1.4);

  if (state.screen !== 'play' || state.paused) return;

  updateGardener(state, dt);

  // weather particles by season
  if (state.rng() < dt * 6) {
    const kind = state.season === 3 ? 'snow' : state.season === 2 ? 'leaf' : state.season === 0 ? 'petal' : 'pollen';
    state.particles.push({
      kind, x: GARDEN.x + state.rng() * GARDEN.w, y: 70, vx: -14 + state.rng() * 28,
      vy: 16 + state.rng() * 22, t: 0, life: 9, sway: state.rng() * 6.28,
    });
  }

  // growth + moisture
  const dayRate = dt / DAY_SECONDS; // fraction of a day
  for (const plot of state.plots) {
    plot.moisture = clamp(plot.moisture - dayRate * 0.7, 0, 1);
    if (plot.crop && !plot.withered && plot.moisture > 0.22 && plot.growth < 1) {
      const crop = cropById(plot.crop);
      const before = stageOf(plot);
      plot.growth = clamp(plot.growth + dayRate / crop.days, 0, 1);
      if (stageOf(plot) > before && stageOf(plot) === 3) {
        const r = plotRect(plot.bed, plot.index);
        burst(state, r.cx, r.cy - 16, 'spark', 8);
        floatText(state, r.cx, r.cy - 40, 'Ripe!', '#fff3a6');
      }
    }
  }

  // clock
  if (!state.freezeClock) {
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) endOfDay(state);
  }
}

export function dayProgress(state) {
  return clamp(state.dayTime / DAY_SECONDS, 0, 1);
}

export function plotAtPoint(state, x, y) {
  for (const plot of state.plots) {
    const r = plotRect(plot.bed, plot.index);
    if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 10 && y <= r.y + r.h + 6) return plot;
  }
  return null;
}

export function nearestPlot(state) {
  const g = state.gardener;
  let best = null;
  let bestD = Infinity;
  for (const plot of state.plots) {
    const r = plotRect(plot.bed, plot.index);
    const d = dist(g.x, g.y, r.cx, r.cy);
    if (d < bestD) { bestD = d; best = plot; }
  }
  return best;
}
