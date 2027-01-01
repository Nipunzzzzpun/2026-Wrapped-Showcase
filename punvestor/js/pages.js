/* Punvestor: what is on each page. All of it is test content for now.
   ready: false = grayed out and does nothing. Change it to true once the page is designed and built. */
const CARDS = [
  { id: 'pun', name: 'Pun’s Stocks', letters: 'PU', color: '#5170ff', value: '1,468.94', change: '+0.09%' },
  { id: 'ur', name: 'Ur Stocks', letters: 'UR', color: '#ff751f', value: '60,377.67', change: '+0.72%' },
  { id: 'atmosphere', name: 'Atmosphere', letters: 'AT', color: '#ff66c4', value: '7,418.97', change: '-0.18%' },
  { id: 'damages', name: 'Damages', letters: 'DA', color: '#8c52ff', value: '25,090.63', change: '-0.38%' }
];
// the graph of the trending stock on Insights: [year, value]. Test values, like the cards above
const TREND = [['2021', 8], ['2022', 18], ['2023', 20], ['2024', 33], ['2025', 36]];
const CARD_VIEW_READY = false; // the View button on a card

const MENU = [
  { id: 'settings', name: 'Settings', icon: 'settings', ready: true },
  { id: 'insights', name: 'Insights', icon: 'search_insights', ready: true },
  { id: 'goals', name: 'Goals', icon: 'task_alt', ready: false },
  { id: 'taxation', name: 'Taxation', icon: 'attach_money', ready: false },
  { id: 'watchlist', name: 'Watchlist', icon: 'favorite', ready: false }
];
const HOME = { id: 'overview', name: 'Overview', icon: 'overview', ready: true };

const SETTINGS = [
  { id: 'general', name: 'General', ready: true },
  { id: 'appearance', name: 'Appearance', ready: true },
  { id: 'permissions', name: 'Permissions', ready: true },
  { id: 'billing', name: 'Billing and Information', ready: true },
  { id: 'updates', name: 'Updates', ready: true },
  { id: 'others', name: 'Others', ready: true },
  { id: 'defaults', name: 'Restoring Defaults', ready: true },
  { id: 'accessibility', name: 'Accessibility', ready: true },
  { id: 'help', name: 'Help', ready: true },
  { id: 'credits', name: 'Credits', ready: true, act: 'credits' } // stays at the bottom, and opens js/credits.js
];

/* The Example Buttons page in Help. These values reset when the page is reloaded and are never saved or sent. */
const TEST = { username: 'Example', email: 'Example', password: '', code: '+66', phone: '-00-000-0000', color: '#5170ff', theme: 'light', off: false, on: true, slider: 50, list: [{ id: 'one', name: 'Item One', color: '#5170ff', slider: 50, switch: false }] };

const VERSION = '0.34'; // change this and version.json together when you publish an update

/* ---------- saved settings ---------- */
const DEFAULTS = { revolve: false, main: '', mode: 'dark', adv: false, base: '', over: {}, save: true, autoCheck: false, motion: true, particles: true, speed: 100, hide: false, percent: true, baht: false, hollow: false, openStart: true, lastCard: 'damages', username: '', typos: true,
  // accessibility. Contrast starts on for people whose device already asks for it
  textSize: 100, boldText: false, spacing: false, contrast: matchMedia('(prefers-contrast: more)').matches, blind: false, calm: false, big: false, handles: false, noHold: false, announce: true, speak: false, hadRevolve: false };
let S = { ...DEFAULTS, over: {} };
try {
  const x = JSON.parse(localStorage.getItem('showcase.punvestor.settings')) || {};
  for (const k in DEFAULTS) if (typeof x[k] === typeof DEFAULTS[k]) S[k] = x[k];
  if (!/^#[0-9a-f]{6}$/i.test(S.main)) S.main = ''; if (S.base !== 'auto' && !/^#[0-9a-f]{6}$/i.test(S.base)) S.base = ''; if (S.mode !== 'light') S.mode = 'dark'; S.speed = Math.min(200, Math.max(50, S.speed)); S.textSize = Math.min(150, Math.max(80, S.textSize)); S.over = { ...S.over };
} catch { S = { ...DEFAULTS, over: {} }; }
function store() { try { S.save ? localStorage.setItem('showcase.punvestor.settings', JSON.stringify(S)) : localStorage.removeItem('showcase.punvestor.settings'); } catch { /* works for this visit */ } }
