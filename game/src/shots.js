// Screenshot scenes and the headless test harness. `?shot=cover|title|autumn|yearend`
// stages a deterministic scene for the dossier screenshots; `?test=1` plays a scripted
// session and writes PASS/FAIL lines into #test-results for headless verification.

import { newGame, update, applyTool, clickPlot, buySeed, sellBasket, deliverOrder, stageOf } from './world.js';
import { cropById, DAY_SECONDS } from './config.js';

function setPlot(state, bed, index, crop, growth, moisture = 0.85) {
  const plot = state.plots[bed * 6 + index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.withered = false;
  return plot;
}

export function setupShot(state, name) {
  if (name === 'title') {
    state.screen = 'title';
    return;
  }
  state.screen = 'play';
  state.freezeClock = true;

  if (name === 'cover') {
    // Spring Day 3: every growth stage on show, gardener mid-watering.
    state.season = 0; state.day = 3; state.dayTime = DAY_SECONDS * 0.35;
    state.coins = 86; state.earned = 132; state.score = 214; state.ordersDone = 1; state.harvested = 9;
    state.seeds = { turnip: 3, carrot: 5, tomato: 0, sunflower: 0, pumpkin: 0, kale: 0 };
    state.basket = { turnip: 2, carrot: 3, tomato: 0, sunflower: 0, pumpkin: 0, kale: 0 };
    setPlot(state, 0, 0, 'turnip', 1); setPlot(state, 0, 1, 'turnip', 0.6); setPlot(state, 0, 2, 'carrot', 0.25);
    setPlot(state, 0, 3, 'carrot', 1); setPlot(state, 0, 4, 'turnip', 0.08); setPlot(state, 0, 5, 'carrot', 0.5);
    setPlot(state, 1, 0, 'carrot', 0.7); setPlot(state, 1, 1, 'turnip', 0.4); setPlot(state, 1, 2, 'carrot', 0.12);
    setPlot(state, 1, 3, 'turnip', 1); setPlot(state, 1, 4, 'carrot', 0.9); setPlot(state, 1, 5, 'turnip', 0.55);
    setPlot(state, 2, 0, 'turnip', 0.3, 0.15); setPlot(state, 2, 1, 'carrot', 0.45); setPlot(state, 2, 2, 'turnip', 0.95);
    setPlot(state, 2, 3, null, 0, 0.3); setPlot(state, 2, 4, 'carrot', 0.18); setPlot(state, 2, 5, 'turnip', 0.7);
    setPlot(state, 3, 0, 'carrot', 1); setPlot(state, 3, 1, 'turnip', 0.5); setPlot(state, 3, 2, 'carrot', 0.65);
    setPlot(state, 3, 3, 'turnip', 0.22); setPlot(state, 3, 4, null, 0, 0.2); setPlot(state, 3, 5, 'carrot', 0.4);
    state.tool = 'water';
    state.selectedCrop = 'carrot';
    const g = state.gardener;
    g.x = 470; g.y = 434; g.tx = g.x; g.ty = g.y; g.facing = 1; g.walking = false;
    g.action = { kind: 'water', plot: state.plots[9] }; g.actionT = 999;
    state.orders = [
      { customer: 'Mabel', crop: 'carrot', qty: 3, reward: 82, fresh: 0 },
      { customer: 'Old Bram', crop: 'turnip', qty: 4, reward: 75, fresh: 0 },
    ];
  } else if (name === 'autumn') {
    // Autumn Day 5: ripe pumpkins, kale coming on, leaves falling.
    state.season = 2; state.day = 5; state.dayTime = DAY_SECONDS * 0.55;
    state.coins = 214; state.earned = 388; state.score = 502; state.ordersDone = 4; state.harvested = 31;
    state.seeds = { turnip: 2, carrot: 1, tomato: 0, sunflower: 0, pumpkin: 3, kale: 4 };
    state.basket = { turnip: 1, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 2, kale: 2 };
    setPlot(state, 0, 0, 'pumpkin', 1); setPlot(state, 0, 1, 'pumpkin', 0.7); setPlot(state, 0, 2, 'kale', 0.5);
    setPlot(state, 0, 3, 'pumpkin', 1); setPlot(state, 0, 4, 'turnip', 0.85); setPlot(state, 0, 5, 'kale', 0.3);
    setPlot(state, 1, 0, 'kale', 1); setPlot(state, 1, 1, 'pumpkin', 0.45); setPlot(state, 1, 2, 'carrot', 0.6);
    setPlot(state, 1, 3, 'pumpkin', 0.9); setPlot(state, 1, 4, 'kale', 0.75); setPlot(state, 1, 5, 'turnip', 0.2);
    setPlot(state, 2, 0, 'pumpkin', 0.25); setPlot(state, 2, 1, 'kale', 0.9); setPlot(state, 2, 2, 'pumpkin', 1);
    setPlot(state, 2, 3, 'turnip', 0.5); setPlot(state, 2, 4, 'kale', 0.4); setPlot(state, 2, 5, 'pumpkin', 0.6);
    setPlot(state, 3, 0, 'kale', 0.65); setPlot(state, 3, 1, 'pumpkin', 0.35); setPlot(state, 3, 2, 'turnip', 1);
    setPlot(state, 3, 3, 'kale', 0.15); setPlot(state, 3, 4, 'pumpkin', 0.8); setPlot(state, 3, 5, 'carrot', 0.9);
    state.tool = 'harvest';
    const g = state.gardener;
    g.x = 300; g.y = 470; g.tx = g.x; g.ty = g.y; g.facing = 1; g.walking = false;
    state.orders = [
      { customer: 'Granny Fern', crop: 'pumpkin', qty: 2, reward: 152, fresh: 0 },
      { customer: 'Priya', crop: 'kale', qty: 3, reward: 101, fresh: 0 },
    ];
  } else if (name === 'yearend') {
    state.season = 3; state.day = 7; state.dayTime = DAY_SECONDS * 0.9;
    state.coins = 342; state.earned = 648; state.score = 811; state.ordersDone = 9; state.harvested = 87;
    setPlot(state, 0, 0, 'kale', 1); setPlot(state, 0, 1, 'kale', 0.7); setPlot(state, 0, 3, 'kale', 0.45);
    setPlot(state, 1, 2, 'kale', 0.9); setPlot(state, 2, 1, 'kale', 0.3);
    state.summary = { earned: 648, harvested: 87, ordersDone: 9, score: 811, rating: 'Master Gardener', goalMet: true };
    state.screen = 'summary';
  }
}

// ---- headless playtest ---------------------------------------------------------

export function runTests() {
  const lines = [];
  let passed = 0;
  let failed = 0;
  const check = (name, cond) => {
    lines.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
    if (cond) passed++; else failed++;
  };
  const step = (state, seconds) => {
    const steps = Math.ceil(seconds / 0.05);
    for (let i = 0; i < steps; i++) update(state, 0.05);
  };

  const s = newGame(42);
  s.screen = 'play';
  check('game starts in spring day 1', s.season === 0 && s.day === 1);
  check('starting coins and seeds', s.coins === 40 && s.seeds.turnip === 4 && s.seeds.carrot === 2);
  check('two orders dealt', s.orders.length === 2);

  // plant a turnip
  const plot = s.plots[0];
  s.tool = 'plant'; s.selectedCrop = 'turnip';
  applyTool(s, plot);
  check('planting consumes a seed and sets the crop', plot.crop === 'turnip' && s.seeds.turnip === 3);
  check('fresh crop is at seed stage', stageOf(plot) === 0);

  // out-of-season planting is refused
  const plot2 = s.plots[1];
  s.selectedCrop = 'pumpkin'; s.seeds.pumpkin = 2;
  applyTool(s, plot2);
  check('out-of-season planting refused', plot2.crop === null && s.seeds.pumpkin === 2);

  // watering + growth over two days (turnip needs 2 moist days)
  s.tool = 'water';
  applyTool(s, plot);
  check('watering soaks the soil', plot.moisture === 1);
  step(s, DAY_SECONDS * 1.05);
  check('crop advances past sprout after a moist day', stageOf(plot) >= 1);
  s.tool = 'water'; applyTool(s, plot);
  step(s, DAY_SECONDS * 1.05);
  check('turnip is ripe after two moist days', stageOf(plot) === 3);
  check('calendar advanced', s.day === 3);

  // harvest + sell
  s.tool = 'harvest';
  applyTool(s, plot);
  check('harvest puts produce in the basket', s.basket.turnip === 1 && plot.crop === null);
  const coinsBefore = s.coins;
  sellBasket(s);
  check('selling pays the sell price', s.coins === coinsBefore + cropById('turnip').sell && s.basket.turnip === 0);
  check('earnings tracked toward the year goal', s.earned === cropById('turnip').sell);

  // buy seeds
  buySeed(s, 'carrot');
  check('buying a seed spends coins and stocks inventory', s.seeds.carrot === 3 && s.coins === coinsBefore + 11 - 6);

  // dry soil stalls growth
  const dry = s.plots[2];
  s.tool = 'plant'; s.selectedCrop = 'carrot';
  applyTool(s, dry);
  dry.moisture = 0;
  const g0 = dry.growth;
  step(s, DAY_SECONDS * 0.5);
  check('dry soil stalls growth', dry.growth === g0);

  // walk-to-plot click
  const far = s.plots[23];
  s.tool = 'water';
  clickPlot(s, far);
  step(s, 3);
  check('clicking a far plot walks there and waters it', far.moisture > 0.9);

  // order delivery
  s.basket.carrot = 5;
  s.orders[0] = { customer: 'Test', crop: 'carrot', qty: 3, reward: 82, fresh: 0 };
  const c1 = s.coins;
  deliverOrder(s, 0);
  check('delivering an order pays and consumes produce', s.coins === c1 + 82 && s.basket.carrot === 2 && s.ordersDone === 1);
  check('a fresh order replaces the delivered one', s.orders[0].customer !== 'Test' || s.orders[0].qty !== 3);

  // season change withers out-of-season crops
  const springCrop = s.plots[3];
  s.tool = 'plant'; s.selectedCrop = 'turnip'; s.seeds.turnip = 3;
  applyTool(s, springCrop);
  s.season = 0; s.day = 7; s.dayTime = DAY_SECONDS - 0.1;
  step(s, 0.3);
  check('summer arrives after spring day 7', s.season === 1 && s.day === 1);
  check('spring-only turnip withers in summer', springCrop.withered === true);
  s.tool = 'clear';
  applyTool(s, springCrop);
  check('clearing removes a withered crop', springCrop.crop === null);

  // year end -> summary
  s.season = 3; s.day = 7; s.dayTime = DAY_SECONDS - 0.1;
  step(s, 0.3);
  check('year end opens the summary screen', s.screen === 'summary' && !!s.summary);

  // pause freezes the clock
  const s2 = newGame(7);
  s2.screen = 'play'; s2.paused = true;
  step(s2, 5);
  check('pause freezes the day clock', s2.dayTime === 0);

  lines.push(`RESULT ${passed} passed, ${failed} failed`);
  const el = document.getElementById('test-results');
  if (el) el.textContent = lines.join('\n');
  return lines;
}
