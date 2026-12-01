// Verdant Vale — tuning constants, crops, seasons, layout. One place for every number the
// rest of the game reads, so balance tweaks never hunt through logic.

export const W = 1280;
export const H = 720;

export const DAY_SECONDS = 40;      // one in-game day of play
export const SEASON_DAYS = 7;       // days per season; a year is 28 days
export const YEAR_GOAL = 600;       // coins earned across the year for the top rating
export const START_COINS = 40;

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: ['#aee3f5', '#e8f7e3'], grass: '#7ec850', grassDark: '#63ad3c', tree: '#f4b8d0', hill: '#9fd67e' },
  { id: 'summer', name: 'Summer', sky: ['#7ecbf2', '#dff6ff'], grass: '#69bd45', grassDark: '#4f9c33', tree: '#3f9e4d', hill: '#8ccc62' },
  { id: 'autumn', name: 'Autumn', sky: ['#f7c98b', '#fdeeda'], grass: '#a9b84e', grassDark: '#8b9a3c', tree: '#e08a3c', hill: '#c2b06a' },
  { id: 'winter', name: 'Winter', sky: ['#c9d9e8', '#f2f7fb'], grass: '#dfe9e4', grassDark: '#c3d4cb', tree: '#8a6f55', hill: '#e8f0ee' },
];

// seasons: indices into SEASONS where the crop can be planted and grows.
export const CROPS = [
  { id: 'turnip',    name: 'Turnip',    seed: 4,  sell: 11, days: 2, seasons: [0, 2],    body: '#f6eefb', accent: '#9b6bc3', leaf: '#57a83e' },
  { id: 'carrot',    name: 'Carrot',    seed: 6,  sell: 16, days: 3, seasons: [0, 1, 2], body: '#f08a2e', accent: '#d96f16', leaf: '#57a83e' },
  { id: 'tomato',    name: 'Tomato',    seed: 9,  sell: 26, days: 4, seasons: [1],       body: '#e2452f', accent: '#b9321f', leaf: '#3f9e4d' },
  { id: 'sunflower', name: 'Sunflower', seed: 12, sell: 38, days: 5, seasons: [1],       body: '#f6c945', accent: '#7a4a21', leaf: '#4f9c33' },
  { id: 'pumpkin',   name: 'Pumpkin',   seed: 14, sell: 46, days: 5, seasons: [2],       body: '#e97b1e', accent: '#c65f10', leaf: '#5b8c3e' },
  { id: 'kale',      name: 'Kale',      seed: 7,  sell: 20, days: 3, seasons: [2, 3],    body: '#4f9d8f', accent: '#2f6f63', leaf: '#63b8a6' },
];

export const cropById = (id) => CROPS.find((c) => c.id === id);

export const CUSTOMERS = ['Mabel', 'Old Bram', 'Priya', 'Tomas', 'Granny Fern', 'Kip', 'Sister Wren', 'Hugo'];

// Garden geometry: 4 raised beds, 6 plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const GARDEN = { x: 16, y: 66, w: 880, h: 590 };
export const BED = { x: 34, w: 844, h: 100, gap: 14, firstY: 208 };
export const PLOT_W = 132;
export const PLOT_H = 84;

export function plotRect(bed, index) {
  const x = BED.x + 10 + index * (PLOT_W + 6);
  const y = BED.firstY + bed * (BED.h + BED.gap) + 8;
  return { x, y, w: PLOT_W, h: PLOT_H, cx: x + PLOT_W / 2, cy: y + PLOT_H / 2 };
}

export const PANEL = { x: 912, y: 66, w: 352, h: 590 };
export const TOPBAR_H = 58;

export const TOOLS = [
  { id: 'plant',   name: 'Plant',   key: '1' },
  { id: 'water',   name: 'Water',   key: '2' },
  { id: 'harvest', name: 'Harvest', key: '3' },
  { id: 'clear',   name: 'Clear',   key: '4' },
];
