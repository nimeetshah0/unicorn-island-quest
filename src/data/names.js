/* =====================================================================
   Unicorn Island 3D — Cycling Random Two-Word Explorer & Unicorn Names
   Safe in browser (localStorage-persisted cycle) and Node tests (in-memory).
   ===================================================================== */

const CYCLE_STORAGE_KEY = 'unicorn_island_name_cycle_v1';

export const DEFAULT_EXPLORER_NAMES = [
  'Ridiculous Raccoon',
  'Sparkly Squirrel',
  'Bouncy Beaver',
  'Giggling Giraffe',
  'Cosmic Capybara',
  'Dazzling Dolphin',
  'Mighty Moose',
  'Fluffy Fox',
  'Silly Salamander',
  'Glittery Gecko',
  'Magical Marmot',
  'Twinkling Turtle',
  'Happy Hedgehog',
  'Jolly Jellyfish',
  'Snazzy Snowshoe',
  'Wiggly Walrus',
  'Zooming Zebra',
  'Curly Chipmunk',
  'Brave Bear',
  'Cheery Chickadee',
  'Playful Puffin',
  'Starry Seaotter',
  'Dizzy Dragonfly',
  'Peachy Penguin',
  'Wondrous Wolf',
  'Nifty Narwhal',
  'Peppy Panda',
  'Sunny Sparrow',
];

export const DEFAULT_UNICORN_NAMES = [
  'Starlight',
  'Moonbeam',
  'Aurora',
  'Sprinkle',
  'Prism',
  'Comet',
  'Cloudberry',
  'Dewdrop',
  'Sunbeam',
  'Shimmer',
  'Crystal',
  'Maple',
  'Nova',
  'Glimmer',
  'Twinkle',
  'Rainbow',
];

let memoryState = {
  explorerOrder: [],
  explorerIdx: 0,
  unicornOrder: [],
  unicornIdx: 0,
};

function shuffledIndices(len) {
  const arr = [];
  for (let i = 0; i < len; i++) arr.push(i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadCycleState() {
  try {
    if (typeof localStorage === 'undefined') return memoryState;
    const raw = localStorage.getItem(CYCLE_STORAGE_KEY);
    if (!raw) return memoryState;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      memoryState = {
        explorerOrder: Array.isArray(parsed.explorerOrder) ? parsed.explorerOrder : [],
        explorerIdx: Number.isFinite(parsed.explorerIdx) ? parsed.explorerIdx : 0,
        unicornOrder: Array.isArray(parsed.unicornOrder) ? parsed.unicornOrder : [],
        unicornIdx: Number.isFinite(parsed.unicornIdx) ? parsed.unicornIdx : 0,
      };
    }
  } catch {
    // Ignore storage access errors gracefully
  }
  return memoryState;
}

function saveCycleState(st) {
  memoryState = st;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CYCLE_STORAGE_KEY, JSON.stringify(st));
    }
  } catch {
    // Ignore storage quota/private mode errors gracefully
  }
}

function nextFromDeck(list, orderKey, idxKey, currentName = '') {
  const st = loadCycleState();
  const cur = String(currentName || '').trim().toLowerCase();
  if (!Array.isArray(st[orderKey]) || st[orderKey].length !== list.length || st[idxKey] >= list.length) {
    st[orderKey] = shuffledIndices(list.length);
    st[idxKey] = 0;
  }
  let chosen = list[st[orderKey][st[idxKey]]];
  st[idxKey] += 1;
  if (cur && chosen.toLowerCase() === cur && list.length > 1) {
    if (st[idxKey] >= list.length) {
      st[orderKey] = shuffledIndices(list.length);
      st[idxKey] = 0;
    }
    chosen = list[st[orderKey][st[idxKey]]];
    st[idxKey] += 1;
  }
  saveCycleState(st);
  return chosen;
}

export function getNextExplorerName(currentName = '') {
  return nextFromDeck(DEFAULT_EXPLORER_NAMES, 'explorerOrder', 'explorerIdx', currentName);
}

export function getNextUnicornName(currentName = '') {
  return nextFromDeck(DEFAULT_UNICORN_NAMES, 'unicornOrder', 'unicornIdx', currentName);
}
