'use strict';
// Pure game logic: no DOM access, so it can be tested without a browser.
// All balance numbers live in CONFIG below.

const CONFIG = {
  DAY_SECONDS: 60,        // one in-game day = 60 ticks (1 tick = 1 second)
  START_CASH: 120,        // fallback; the real value depends on the difficulty (START_CASH_BY)
  START_CASH_BY: { easy: 300, normal: 250, hard: 200 },
  FOUNDER_SALARY_MAX: 10, // the founder (first dev) is never expensive...
  FOUNDER_NO_SLOW: true,  // ...and never slow: a bad first hire would sink most runs
  SALARY_MIN: 6,          // each hire gets a random daily salary in [MIN, MAX]
  SALARY_MAX: 16,
  SALARY_DEFAULT: 10,     // only used to fill in devs from old saves
  TOKEN_PRICE_MIN: 0.7,   // token price does a bounded random walk between MIN and MAX
  TOKEN_PRICE_MAX: 1.5,
  TOKEN_PRICE_START: 1.0,
  TOKEN_PRICE_STEP: 0.12, // max change per update
  TOKEN_PRICE_EVERY_S: 10,
  TOKEN_BATCH: 50,        // min tokens per purchase target (scaled by dev count)
  TOKEN_MIN_BUY: 10,
  TOKENS_LOW_PER_DEV: 30, // buy more when stock falls under devs * this
  TASK_MIN: 20,           // tokens needed per task
  TASK_MAX: 50,
  PAY_MULT: 2.2,          // cash earned per token spent on a finished task
  BRAND_BONUS: 0.1,       // +10% task pay per brand level (clients pay more)
  BRAND_MAX: 10,
  BRAND_BASE_COST: 800,
  BRAND_GROWTH: 1.9,
  START_DESKS: 2,
  MAX_DESKS: 12,
  DESK_BASE_COST: 200,
  DESK_GROWTH: 1.8,
  HIRE_BASE_COST: 60,
  HIRE_GROWTH: 1.6,
  RESERVE_DAYS: 6,        // days of payroll kept in cash before investing
  BUFFER: 200,            // extra cash the company keeps when investing
  MOOD_PAID: 12,
  MOOD_UNPAID: 25,
  CLICK_VALUE: 10,        // cash injected per owner click
  PARTY: { icon: '🎉', name: 'Party', price: 20000 }, // repeatable once every luxury item is owned
  // Owner's luxury list, bought in this order with company cash (one button).
  LUXURY: [
    { icon: '⌚', name: 'Watch', price: 500 }, { icon: '👔', name: 'Suit', price: 1000 }, { icon: '🏍️', name: 'Motorcycle', price: 5000 },
    { icon: '🚤', name: 'Jet ski', price: 10000 }, { icon: '💍', name: 'Diamond ring', price: 15000 }, { icon: '🚗', name: 'Car', price: 50000 },
    { icon: '⛵', name: 'Boat', price: 150000 }, { icon: '🏠', name: 'House', price: 300000 }, { icon: '✈️', name: 'Plane', price: 500000 },
    { icon: '🏝️', name: 'Private island', price: 1000000 },
  ],

  // ---- random elements (everything here can be tuned or set to 0 to disable) ----
  EVENTS_FROM_DAY: 3,     // no random events / daily rolls during the first days
  EVENT_CHANCE: 0.35,     // chance per day of one global event
  SPIKE_MULT_MIN: 1.5, SPIKE_MULT_MAX: 2.2, SPIKE_DAYS_MIN: 2, SPIKE_DAYS_MAX: 4,
  OUTAGE_MIN_S: 15, OUTAGE_MAX_S: 40,
  AUDIT_PCT_MIN: 0.10, AUDIT_PCT_MAX: 0.20, AUDIT_MIN: 50, AUDIT_NEEDS_CASH: 100,
  NOPAY_MIN: 1, NOPAY_MAX: 3,        // next N finished tasks pay nothing
  LUCKY_BASE: 150, LUCKY_PER_DEV: 50,
  MARKET_BULL: 1.25, MARKET_BEAR: 0.75, MARKET_DAYS_MIN: 3, MARKET_DAYS_MAX: 6,
  DESK_MULT_MIN: 0.8, DESK_MULT_MAX: 1.4, DESK_MULT_STEP: 0.15, // desk price drift per day
  FAIL_CHANCE: 0.06,      // finished task pays nothing
  REWORK_CHANCE: 0.08,    // bug found halfway: task needs more tokens
  REWORK_EXTRA: 0.4,
  PAY_VAR: 0.3,           // each payout varies +-30%
  BIG_CHANCE: 0.03,       // rare big contract
  BIG_SIZE_MULT: 4,
  BIG_PAY_MULT: 1.8,
  SICK_CHANCE: 0.06,      // per dev per day, sick = no work that day
  QUIT_CHANCE: 0.006,     // per dev per day
  QUIT_UNHAPPY: 0.04,     // extra chance while mood < 45
  RAISE_CHANCE: 0,        // random daily raise demand (0 = off: raises now come from monthly reviews)
  RAISE_MIN: 0.15, RAISE_MAX: 0.30,
  // Monthly performance review: score = revenue the dev's tasks earned / salary paid for those days.
  MONTH_DAYS: 30,
  REVIEW_MIN_DAYS: 10,    // devs employed fewer days are skipped (their numbers carry over)
  // Review thresholds (fired below / raise request above), raise outcomes and raise size depend on
  // the difficulty: see DIFF_REVIEW below.
  BURNOUT_CHANCE: 0.06,   // per day, only for devs that worked > BURNOUT_WORK of the day
  BURNOUT_WORK: 0.8,
  BURNOUT_MOOD: 20,
  HAUNT_CHANCE: 0.15,     // per ghost per day
  HAUNT_MIN: 10, HAUNT_MAX: 25,
  SKILLS: [               // hidden trait rolled at hire: progress per token
    { name: 'fast', mult: 1.3, w: 0.25 },
    { name: 'steady', mult: 1.0, w: 0.5 },
    { name: 'slow', mult: 0.7, w: 0.25 },
  ],

  BIG_FROM_DAY: 10,       // rare big events start later than the regular ones
  SALE_MULT_MIN: 0.55, SALE_MULT_MAX: 0.8,   // token sale
  REFUND_PCT_MIN: 0.10, REFUND_PCT_MAX: 0.20, REFUND_MIN: 50,
  HACK_DAYS: 7,
  CRASH_MIN: 0.30, CRASH_MAX: 0.45, CRASH_BEAR_DAYS: 5,
  HOLIDAY_PCT_MIN: 0.40, HOLIDAY_PCT_MAX: 0.60, HOLIDAY_NEEDS_CASH: 300,
  PANDEMIC_MOOD_MIN: 30, PANDEMIC_MOOD_MAX: 40,
  FLOP_MIN: 0.30, FLOP_MAX: 0.50,
  BOSS_BASE: 400, BOSS_PER_DEV: 250,
  SURGE_MIN: 0.40, SURGE_MAX: 0.70,
  MEGADEAL_MULT: 3, MEGADEAL_DAYS: 3,
  PARTY_MOOD_MIN: 30, PARTY_MOOD_MAX: 40,
  STOCK_START: 100000,   // market value at the start (all stock effects are percentages)
  STOCK_TASK: 0.0001,     // +0.01% per finished task
  STOCK_FAIL: -0.002,
  STOCK_BIG: 0.01,
  STOCK_HIRE: 0.03,
  STOCK_DESK: 0.01,
  STOCK_BRAND: 0.025,       // one-time bump per brand level bought
  BRAND_DRIFT: 0.0001,    // daily stock growth per brand level
  BRAND_SHIELD: 0.03,     // per level: bad stock hits shrink by this fraction
  STOCK_DEATH: -0.12,
  STOCK_QUIT: -0.04,
  STOCK_REVIEW_FIRE: -0.04, // a review firing hurts less than a dev dying of anger
  STOCK_UNPAID: -0.02,    // per unpaid dev at payday
  STOCK_OUTAGE: -0.02,
  STOCK_AUDIT: -0.03,
  STOCK_LUCKY: 0.03,
  STOCK_MARKET: 0.01,     // per day while a bull (+) or bear (-) market lasts
  STOCK_CASH_WEIGHT: 0.05, // daily cash growth (clamped) * this
  STOCK_CASH_CLAMP: 0.3,
  STOCK_SAMPLE_S: 10,     // history sample interval (game seconds)
  STOCK_HIST_MAX: 60,     // 60 samples x 10s = the stock's average over the last ~10 game days
  // Stock health = stock / its average over that window. Each state changes how the company runs:
  // mood = change at payday, quit = quit chance x, hire = hire cost x, fast/slow = chance a new hire
  // has that trait, creditDays = payroll can run this many days of payroll into debt,
  // bad/good = size of bad event damage / good event rewards.
  HEALTH_STRONG: 1.10, HEALTH_STABLE: 0.92, HEALTH_WEAK: 0.75, // lower bounds of each state (below WEAK = crisis)
  HEALTH: {
    strong: { label: 'Strong', mood: 4,  quit: 0.5, hire: 0.85, fast: 0.40, slow: 0.15, creditDays: 3, bad: 0.75, good: 1.2 },
    stable: { label: 'Stable', mood: 0,  quit: 1,   hire: 1,    fast: 0.25, slow: 0.25, creditDays: 1, bad: 1,    good: 1 },
    weak:   { label: 'Weak',   mood: -4, quit: 1.5, hire: 1.15, fast: 0.15, slow: 0.35, creditDays: 0, bad: 1.2,  good: 0.9 },
    crisis: { label: 'Crisis', mood: -8, quit: 2,   hire: 1.3,  fast: 0.10, slow: 0.45, creditDays: 0, bad: 1.4,  good: 0.8 },
  },
  RECORDS_PER_DIFF: 5,    // best stock peaks kept per difficulty
  SPEEDS: [1, 2, 10],
  OFFLINE_CAP_S: 8 * 3600,
  MAX_GHOSTS: 12,
  LOG_MAX: 400,           // older entries are reachable by scrolling the log
  FX_MAX: 30,             // queue of visual effects waiting to be drawn
  SAVE_VERSION: 1,
};

// ---- difficulty ----
// Chances are per game day (events), per finished task, or per dev per day. "bad" values are scaled
// by `bad`, "good" values by `good`; normal keeps good and bad totals equal.
const DIFF_BASE = {
  ev: { // per game day
    spike: 0.04, outage: 0.03, audit: 0.03, nopay: 0.03, bear: 0.02,           // regular bad  (total 15%)
    lucky: 0.045, bull: 0.035, discount: 0.04, refund: 0.03,                    // regular good (total 15%)
    hack: 0.0008, crash: 0.0008, holiday: 0.0008, pandemic: 0.0008, flop: 0.0008, // big bad  (total 0.4%)
    boss: 0.001, surge: 0.001, megadeal: 0.001, party: 0.001,                     // big good (total 0.4%)
  },
  bad: { fail: 0.06, rework: 0.08, sick: 0.06, quit: 0.006, quitUnhappy: 0.04, burnout: 0.06, haunt: 0.15 },
  good: { bigTask: 0.03 },
};
// Hard is x1.6 (not a mirror of easy): at x2 and above the company collapses in most runs.
const DIFF_MULT = { easy: { bad: 0.5, good: 1.5 }, normal: { bad: 1, good: 1 }, hard: { bad: 1.6, good: 0.5 } };
const DIFF_INFO = {
  easy:   { label: 'Easy',   desc: 'More good events, fewer bad ones. A relaxed run.' },
  normal: { label: 'Normal', desc: 'Good and bad events are equally likely.' },
  hard:   { label: 'Hard',   desc: 'Few good events and many bad ones. Expect crises.' },
};
const BAD_EVENTS = ['spike', 'outage', 'audit', 'nopay', 'bear', 'hack', 'crash', 'holiday', 'pandemic', 'flop'];
function makeDiff(m) {
  const d = { ev: {} };
  for (const k in DIFF_BASE.ev) d.ev[k] = DIFF_BASE.ev[k] * (BAD_EVENTS.indexOf(k) >= 0 ? m.bad : m.good);
  for (const k in DIFF_BASE.bad) d[k] = DIFF_BASE.bad[k] * m.bad;
  for (const k in DIFF_BASE.good) d[k] = DIFF_BASE.good[k] * m.good;
  return d;
}
CONFIG.DIFF = { easy: makeDiff(DIFF_MULT.easy), normal: makeDiff(DIFF_MULT.normal), hard: makeDiff(DIFF_MULT.hard) };

// Monthly review per difficulty. score = revenue / salary paid (typical devs score ~8-25, median ~14).
// low = fired below this; high = asks for a raise at or above this; outcomes = random result of the raise request.
const DIFF_REVIEW = {
  // Hard devs also fail more tasks, so their scores run lower: the thresholds differ less than the outcomes do.
  easy:   { low: 7, high: 17, outcomes: { given: 0.60, quit: 0.20, fired: 0.20 }, raiseMin: 0.10, raiseMax: 0.20 },
  normal: { low: 8, high: 17, outcomes: { given: 0.50, quit: 0.25, fired: 0.25 }, raiseMin: 0.15, raiseMax: 0.30 },
  hard:   { low: 9, high: 19, outcomes: { given: 0.35, quit: 0.30, fired: 0.35 }, raiseMin: 0.20, raiseMax: 0.40 },
};
for (const k in DIFF_REVIEW) CONFIG.DIFF[k].review = DIFF_REVIEW[k];
// Names are ASCII and at most 8 letters (the pixel font only has A-Z and fits a desk).
const NAMES = [
  'Alex', 'Maria', 'Jon', 'Sofia', 'Liam', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Mia',
  'Lucas', 'Ava', 'Mateo', 'Zoe', 'Leo', 'Nina', 'Omar', 'Chloe', 'Hugo', 'Ines',
  'Diego', 'Lena', 'Ravi', 'Yuki', 'Anna', 'Felix', 'Clara', 'Marco', 'Eva', 'Theo',
  'Priya', 'Kenji', 'Sara', 'Tomas', 'Julia', 'Victor', 'Laura', 'Ivan', 'Elena', 'Pablo',
  'Nora', 'Sam', 'Ruby', 'Max', 'Isla', 'Kai', 'Lola', 'Dan', 'Rosa', 'Eli',
  'Ada', 'Bruno', 'Cora', 'Dario', 'Fiona', 'Gael', 'Hana', 'Igor', 'Jade', 'Kira',
];

function pickName(G) {
  const used = {};
  for (const d of G.devs) used[d.name] = true;
  for (const g of G.ghosts) used[g.name] = true;
  let name = NAMES[Math.floor(Math.random() * NAMES.length)];
  for (let i = 0; i < 20 && used[name]; i++) name = NAMES[Math.floor(Math.random() * NAMES.length)];
  return name;
}

// ---- small helpers ----
function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
function randRange(lo, hi) { return lo + Math.random() * (hi - lo); }
function round2(n) { return Math.round(n * 100) / 100; }
function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
function payroll(G) { let s = 0; for (const d of G.devs) s += d.salary; return s; }
function dc(G) { return CONFIG.DIFF[G.difficulty] || CONFIG.DIFF.normal; }

// Stock health: the stock compared with its own recent average, so crashes and surges matter
// but slow compounding growth does not.
function stockHealth(G) {
  const h = G.stockHist;
  if (h.length < 6) return 'stable'; // not enough history yet
  let sum = 0;
  for (let i = 0; i < h.length; i++) sum += h[i];
  const ratio = G.stock / (sum / h.length);
  const C = CONFIG;
  return ratio >= C.HEALTH_STRONG ? 'strong' : ratio >= C.HEALTH_STABLE ? 'stable' : ratio >= C.HEALTH_WEAK ? 'weak' : 'crisis';
}
function hm(G) { return CONFIG.HEALTH[stockHealth(G)]; } // modifiers for the current health state

function updateHealth(G) {
  const s = stockHealth(G);
  if (s !== G.health) {
    log(G, 'Company health: ' + CONFIG.HEALTH[G.health].label + ' -> ' + CONFIG.HEALTH[s].label + '.');
    G.health = s;
  }
}

// ---- records: best stock peaks across runs (the page stores them outside the run save) ----
function makeRecord(G) { return { v: 2, peak: Math.round(G.peakStock), diff: G.difficulty, days: G.day, date: Date.now() }; }
function addRecord(records, rec) {
  const list = records[rec.diff] || (records[rec.diff] = []);
  list.push(rec);
  list.sort(function (a, b) { return b.peak - a.peak; });
  if (list.length > CONFIG.RECORDS_PER_DIFF) list.length = CONFIG.RECORDS_PER_DIFF;
  return records;
}
function bump(G, pct) {
  if (pct < 0) pct *= 1 - CONFIG.BRAND_SHIELD * G.brand; // a known brand holds its value
  G.stock = Math.max(0.01, G.stock * (1 + pct));
}

function log(G, msg) {
  G.log.push({ day: G.day, msg });
  if (G.log.length > CONFIG.LOG_MAX) G.log.shift();
}

// Visual effects are queued here and drained by the renderer (text must be UPPERCASE).
function fx(G, o) {
  G.fx.push(o);
  if (G.fx.length > CONFIG.FX_MAX) G.fx.shift();
}
function fxDev(G, dev, slot, text, color) { fx(G, { t: 'pop', id: dev.id, slot: slot, text: text, color: color }); }
function banner(G, text, color, flash, big) {
  fx(G, { t: 'banner', text: text, color: color, big: !!big });
  if (flash) fx(G, { t: 'flash', color: flash });
}

function newGame(difficulty) {
  const diff = CONFIG.DIFF[difficulty] ? difficulty : 'normal';
  const startCash = CONFIG.START_CASH_BY[diff] || CONFIG.START_CASH;
  const G = {
    v: CONFIG.SAVE_VERSION,
    savedAt: Date.now(),
    cash: startCash,
    tokens: 0,
    day: 1,
    sec: 0,
    desks: CONFIG.START_DESKS,
    brand: 0,              // brand level: clients pay more
    devs: [],
    ghosts: [],            // dead devs: { id, name }, capped at MAX_GHOSTS
    nextId: 1,
    log: [],
    stats: { tasks: 0, hired: 0, died: 0, earned: 0, failed: 0, quit: 0 },
    valueScale: 1,         // marks the market-value scale (see deserialize)
    stock: CONFIG.STOCK_START,
    stockHist: [CONFIG.STOCK_START],
    luxury: 0,             // luxury items bought so far (index into CONFIG.LUXURY)
    health: 'stable',      // stock health state (see stockHealth)
    peakStock: CONFIG.STOCK_START, // highest stock price of this run (for the records)
    peakDay: 1,
    cashPrev: startCash,   // cash at the previous payday, for the growth trend
    speed: 1,
    difficulty: diff,      // fixed for the whole run
    tokenPrice: CONFIG.TOKEN_PRICE_START,
    dayTokenCost: 0,       // token spending since the last payday
    // random-event state
    priceSpike: { mult: 1, days: 0 },
    market: { mult: 1, days: 0 },
    outage: 0,             // seconds of provider outage left
    unpaidTasks: 0,        // upcoming finished tasks that won't be paid
    deskMult: 1,
    deskState: 0,          // -1 low, 0 normal, 1 high (for log messages)
    fx: [],                // transient visual effects queue
  };
  const first = addDev(G, true); // the first employee (the founder) is free
  log(G, first.name + ' founded the company (salary $' + first.salary + '/day, ' + first.trait + ').');
  return G;
}

// The chance of a fast / slow hire depends on the stock health (a strong company attracts better devs).
function rollSkill(G, founder) {
  const H = hm(G);
  const p = { fast: H.fast, steady: 1 - H.fast - H.slow, slow: H.slow };
  if (founder && CONFIG.FOUNDER_NO_SLOW) { p.steady += p.slow; p.slow = 0; }
  let r = Math.random();
  for (const s of CONFIG.SKILLS) { const w = p[s.name]; if (r < w) return s; r -= w; }
  return CONFIG.SKILLS[1];
}

function addDev(G, founder) {
  const skill = rollSkill(G, founder);
  const dev = {
    id: G.nextId++, name: pickName(G),
    salary: randInt(CONFIG.SALARY_MIN, founder ? CONFIG.FOUNDER_SALARY_MAX : CONFIG.SALARY_MAX),
    trait: skill.name, skill: skill.mult,
    joined: G.day,         // game day the dev joined (for the longest-serving dev in the HUD)
    mood: 100, task: null, working: false, sick: false, workTicks: 0,
    monthEarned: 0, monthDays: 0, // performance tracking for the monthly review
  };
  G.devs.push(dev);
  G.stats.hired++;
  return dev;
}

// Owner actions. Return the amount actually moved.
// The longest-serving dev still in the company (null when nobody is left).
function oldestDev(G) {
  let best = null;
  for (const d of G.devs) if (!best || d.joined < best.joined) best = d;
  return best;
}
function inject(G) { G.cash += CONFIG.CLICK_VALUE; return CONFIG.CLICK_VALUE; }
// The owner spends company cash on the next luxury item. The company must still be able to pay
// its next days of payroll afterwards (same reserve as for investing), otherwise nothing happens.
function nextLuxury(G) { return CONFIG.LUXURY[G.luxury] || CONFIG.PARTY; } // after the list: parties
function luxuryNeeded(G) { return nextLuxury(G).price + payroll(G) * CONFIG.RESERVE_DAYS; }
function buyLuxury(G) {
  const it = nextLuxury(G);
  const need = luxuryNeeded(G);
  if (G.cash < need) return { ok: false, reason: 'cash', need: need };
  G.cash = round2(G.cash - it.price);
  const money = '$' + it.price.toLocaleString('en-US');
  if (it === CONFIG.PARTY) { // pure fun: lights and confetti in the office
    log(G, 'The owner threw an office party for ' + money + '! Everybody celebrates.');
    banner(G, 'OFFICE PARTY!', '#ff7ad9', false, true);
    fx(G, { t: 'party' });
  } else {
    G.luxury++;
    log(G, 'The owner bought a ' + it.name.toLowerCase() + ' for ' + money + '.');
    banner(G, 'OWNER BOUGHT A ' + it.name.toUpperCase() + '!', '#ffd84a', false, G.luxury >= 6);
  }
  return { ok: true, item: it };
}
// Stock change over roughly one game day (compares with the oldest recent sample).
function stockChangePct(G) {
  const h = G.stockHist;
  const ref = h[Math.max(0, h.length - 1 - Math.round(CONFIG.DAY_SECONDS / CONFIG.STOCK_SAMPLE_S))];
  return ref > 0 ? (G.stock / ref - 1) * 100 : 0;
}

function hireCost(G) { return Math.round(CONFIG.HIRE_BASE_COST * Math.pow(CONFIG.HIRE_GROWTH, G.devs.length) * hm(G).hire); }
function deskCost(G) { return Math.round(CONFIG.DESK_BASE_COST * Math.pow(CONFIG.DESK_GROWTH, G.desks - CONFIG.START_DESKS) * G.deskMult); }
function brandCost(G) { return Math.round(CONFIG.BRAND_BASE_COST * Math.pow(CONFIG.BRAND_GROWTH, G.brand)); }
function payMult(G)  { return CONFIG.PAY_MULT * (1 + CONFIG.BRAND_BONUS * G.brand); }

// Token price drifts randomly, clamped to [MIN, MAX]; a price spike event multiplies it.
function stepTokenPrice(G) {
  const C = CONFIG;
  const p = G.tokenPrice + (Math.random() * 2 - 1) * C.TOKEN_PRICE_STEP;
  G.tokenPrice = round2(clamp(p, C.TOKEN_PRICE_MIN, C.TOKEN_PRICE_MAX));
}
function tokenPriceNow(G) {
  return round2(G.tokenPrice * (G.priceSpike.days > 0 ? G.priceSpike.mult : 1));
}

function buyTokens(G) {
  const C = CONFIG;
  const alive = G.devs.length;
  if (alive === 0 || G.tokens >= alive * C.TOKENS_LOW_PER_DEV) return;
  // Tokens come before salary only while the payroll stays covered.
  const price = tokenPriceNow(G);
  const affordable = Math.floor((G.cash - payroll(G)) / price);
  const n = Math.min(Math.max(C.TOKEN_BATCH, alive * C.TOKENS_LOW_PER_DEV), affordable);
  if (n >= C.TOKEN_MIN_BUY) {
    const cost = round2(n * price);
    G.cash = round2(G.cash - cost);
    G.dayTokenCost += cost;
    G.tokens += n;
  }
}

// ---- tasks ----
function startTask(G, d, slot) {
  const C = CONFIG;
  let size = randInt(C.TASK_MIN, C.TASK_MAX);
  const big = Math.random() < dc(G).bigTask;
  if (big) {
    size *= C.BIG_SIZE_MULT;
    log(G, d.name + ' took on a big contract (' + size + ' tokens).');
    fxDev(G, d, slot, 'BIG JOB', '#ffd84a');
  }
  d.task = { size: size, done: 0, big: big, rework: false };
}

function finishTask(G, d, slot) {
  const C = CONFIG;
  const t = d.task;
  d.task = null;
  G.stats.tasks += 1;
  if (Math.random() < dc(G).fail) {
    G.stats.failed += 1;
    bump(G, C.STOCK_FAIL);
    log(G, d.name + "'s task failed: " + Math.round(t.size) + ' tokens wasted, no pay.');
    fxDev(G, d, slot, 'FAIL', '#ff5a5a');
    return;
  }
  if (G.unpaidTasks > 0) {
    G.unpaidTasks -= 1;
    log(G, "A client didn't pay for " + d.name + "'s task.");
    fxDev(G, d, slot, 'NO PAY', '#ffb347');
    return;
  }
  const variance = 1 + (Math.random() * 2 - 1) * C.PAY_VAR;
  const market = G.market.days > 0 ? G.market.mult : 1;
  const pay = Math.round(t.size * payMult(G) * variance * market * (t.big ? C.BIG_PAY_MULT : 1));
  G.cash += pay;
  G.stats.earned += pay;
  d.monthEarned += pay;
  bump(G, C.STOCK_TASK);
  if (t.big) {
    bump(G, C.STOCK_BIG);
    log(G, 'Big contract done by ' + d.name + ': +$' + pay + '.');
    fxDev(G, d, slot, 'BIG +' + pay, '#ffd84a');
  }
}

function work(G) {
  const C = CONFIG;
  if (G.outage > 0) { // provider is down: nobody can work
    for (const d of G.devs) d.working = false;
    return;
  }
  for (let i = 0; i < G.devs.length; i++) {
    const d = G.devs[i];
    if (d.sick) { d.working = false; continue; }
    if (!d.task) startTask(G, d, i);
    if (G.tokens >= 1) {
      G.tokens -= 1;
      d.working = true;
      d.workTicks += 1;
      const t = d.task;
      t.done += d.skill;
      if (!t.rework && t.done >= t.size / 2) { // halfway: maybe a nasty bug shows up
        t.rework = true;
        if (Math.random() < dc(G).rework) {
          const extra = Math.ceil(t.size * C.REWORK_EXTRA);
          t.size += extra;
          log(G, d.name + ' hit a nasty bug: +' + extra + ' tokens of rework.');
          fxDev(G, d, i, 'BUG', '#ff9a5a');
        }
      }
      if (t.done >= t.size) finishTask(G, d, i);
    } else {
      d.working = false;
    }
  }
}

// ---- deaths ----
// Shared by natural death (payday) and the owner's fire button.
// The caller is responsible for removing the dev from G.devs.
function makeGhost(G, dev, message, stockPct) {
  G.stats.died++;
  bump(G, typeof stockPct === 'number' ? stockPct : CONFIG.STOCK_DEATH);
  G.ghosts.push({ id: dev.id, name: dev.name });
  if (G.ghosts.length > CONFIG.MAX_GHOSTS) G.ghosts.shift();
  log(G, message);
}

// Owner action: fire a random developer on the spot (they become a ghost). Returns the dev or null.
function fireRandom(G) {
  if (G.devs.length === 0) return null;
  const dev = G.devs.splice(Math.floor(Math.random() * G.devs.length), 1)[0];
  makeGhost(G, dev, dev.name + ' was fired and is now a ghost.');
  return dev;
}

// ---- global random events: every event is rolled independently once per day ----
// kind: 'good' | 'bad'. big: rare, very impactful events, announced with the large banner.
const EVENTS = [
  // regular bad
  { key: 'spike', kind: 'bad', ok: function (G) { return G.priceSpike.days === 0; }, run: function (G) {
    const C = CONFIG;
    G.priceSpike.mult = round2(randRange(C.SPIKE_MULT_MIN, C.SPIKE_MULT_MAX));
    G.priceSpike.days = randInt(C.SPIKE_DAYS_MIN, C.SPIKE_DAYS_MAX);
    log(G, 'Token price spike: the provider charges x' + G.priceSpike.mult + ' for ' + G.priceSpike.days + ' days.');
    banner(G, 'TOKEN PRICE SPIKE', '#e8913a');
  } },
  { key: 'outage', kind: 'bad', ok: function (G) { return G.outage === 0; }, run: function (G) {
    const C = CONFIG;
    G.outage = Math.round(randInt(C.OUTAGE_MIN_S, C.OUTAGE_MAX_S) * hm(G).bad);
    bump(G, C.STOCK_OUTAGE);
    log(G, 'Provider outage: devs are offline for ' + G.outage + 's.');
    banner(G, 'PROVIDER OUTAGE', '#e04545');
  } },
  { key: 'audit', kind: 'bad', ok: function (G) { return G.cash >= CONFIG.AUDIT_NEEDS_CASH; }, run: function (G) {
    const C = CONFIG;
    const fine = Math.round(Math.max(C.AUDIT_MIN, G.cash * randRange(C.AUDIT_PCT_MIN, C.AUDIT_PCT_MAX)) * hm(G).bad);
    G.cash -= fine;
    bump(G, C.STOCK_AUDIT);
    log(G, 'Tax audit: the company pays a $' + fine + ' fine.');
    banner(G, 'TAX AUDIT', '#e04545', '#e04545');
  } },
  { key: 'nopay', kind: 'bad', ok: function (G) { return G.unpaidTasks === 0; }, run: function (G) {
    G.unpaidTasks = randInt(CONFIG.NOPAY_MIN, CONFIG.NOPAY_MAX);
    log(G, 'A client went bankrupt: the next ' + G.unpaidTasks + ' finished task(s) will not pay.');
    banner(G, 'CLIENT DEFAULT', '#e8913a');
  } },
  { key: 'bear', kind: 'bad', ok: function (G) { return G.market.days === 0; }, run: function (G) {
    const C = CONFIG;
    G.market.mult = C.MARKET_BEAR;
    G.market.days = randInt(C.MARKET_DAYS_MIN, C.MARKET_DAYS_MAX);
    log(G, 'Bear market: task pay x' + G.market.mult + ' for ' + G.market.days + ' days.');
    banner(G, 'BEAR MARKET', '#e04545');
  } },
  // regular good
  { key: 'lucky', kind: 'good', ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    const bonus = Math.round((C.LUCKY_BASE + C.LUCKY_PER_DEV * G.devs.length) * randRange(0.6, 1.4) * hm(G).good);
    G.cash += bonus;
    bump(G, C.STOCK_LUCKY);
    log(G, 'Lucky break: a surprise contract bonus of $' + bonus + '.');
    banner(G, 'LUCKY BREAK', '#5ac54f', '#5ac54f');
  } },
  { key: 'bull', kind: 'good', ok: function (G) { return G.market.days === 0; }, run: function (G) {
    const C = CONFIG;
    G.market.mult = C.MARKET_BULL;
    G.market.days = randInt(C.MARKET_DAYS_MIN, C.MARKET_DAYS_MAX);
    log(G, 'Bull market: task pay x' + G.market.mult + ' for ' + G.market.days + ' days.');
    banner(G, 'BULL MARKET', '#5ac54f');
  } },
  { key: 'discount', kind: 'good', ok: function (G) { return G.priceSpike.days === 0; }, run: function (G) {
    const C = CONFIG;
    G.priceSpike.mult = round2(randRange(C.SALE_MULT_MIN, C.SALE_MULT_MAX));
    G.priceSpike.days = randInt(C.SPIKE_DAYS_MIN, C.SPIKE_DAYS_MAX);
    log(G, 'Token sale: the provider charges x' + G.priceSpike.mult + ' for ' + G.priceSpike.days + ' days.');
    banner(G, 'TOKEN SALE', '#5ac54f');
  } },
  { key: 'refund', kind: 'good', ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    const amt = Math.round(Math.max(C.REFUND_MIN, Math.max(0, G.cash) * randRange(C.REFUND_PCT_MIN, C.REFUND_PCT_MAX)) * hm(G).good);
    G.cash += amt;
    log(G, 'Tax refund: the company receives $' + amt + '.');
    banner(G, 'TAX REFUND', '#5ac54f');
  } },

  // rare BIG bad events
  { key: 'hack', kind: 'bad', big: true, ok: function (G) { return G.outage < CONFIG.HACK_DAYS * CONFIG.DAY_SECONDS; }, run: function (G) {
    const days = Math.max(1, Math.round(CONFIG.HACK_DAYS * hm(G).bad));
    G.outage = days * CONFIG.DAY_SECONDS;
    bump(G, -0.05);
    log(G, 'COMPANY HACKED: all systems are down, nobody can work for ' + days + ' days.');
    banner(G, 'COMPANY HACKED', '#e04545', '#e04545', true);
  } },
  { key: 'crash', kind: 'bad', big: true, ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    const drop = Math.min(0.8, randRange(C.CRASH_MIN, C.CRASH_MAX) * hm(G).bad);
    G.stock = Math.max(0.01, G.stock * (1 - drop));
    G.market.mult = C.MARKET_BEAR;
    G.market.days = C.CRASH_BEAR_DAYS;
    log(G, 'MARKET CRASH: the market value lost ' + Math.round(drop * 100) + '% and the market turns bearish for ' + C.CRASH_BEAR_DAYS + ' days.');
    banner(G, 'MARKET CRASH', '#e04545', '#e04545', true);
  } },
  { key: 'holiday', kind: 'bad', big: true, ok: function (G) { return G.cash >= CONFIG.HOLIDAY_NEEDS_CASH; }, run: function (G) {
    const C = CONFIG;
    const lost = Math.round(G.cash * Math.min(0.9, randRange(C.HOLIDAY_PCT_MIN, C.HOLIDAY_PCT_MAX) * hm(G).bad));
    G.cash -= lost;
    bump(G, -0.03);
    log(G, 'OWNER FAMILY HOLIDAYS: the owner spent $' + lost + ' of the company cash.');
    banner(G, 'OWNER ON HOLIDAY', '#e04545', '#e04545', true);
  } },
  { key: 'pandemic', kind: 'bad', big: true, ok: function (G) { return G.devs.length > 0; }, run: function (G) {
    const C = CONFIG;
    const dmg = Math.round(randInt(C.PANDEMIC_MOOD_MIN, C.PANDEMIC_MOOD_MAX) * hm(G).bad);
    for (const d of G.devs) d.mood = Math.max(1, d.mood - dmg);
    bump(G, -0.03);
    log(G, 'PANDEMIC: fear and lockdowns hit everyone (mood -' + dmg + ' for all devs).');
    banner(G, 'PANDEMIC', '#e04545', '#e04545', true);
  } },
  { key: 'flop', kind: 'bad', big: true, ok: function (G) { return G.devs.length >= 3; }, run: function (G) {
    const C = CONFIG;
    const n = clamp(Math.ceil(G.devs.length * randRange(C.FLOP_MIN, C.FLOP_MAX) * hm(G).bad), 1, G.devs.length - 1);
    log(G, 'PRODUCT FAILED: the flagship product flopped and ' + n + ' developers are laid off.');
    banner(G, 'PRODUCT FAILED', '#e04545', '#e04545', true);
    for (let k = 0; k < n; k++) {
      const slot = Math.floor(Math.random() * G.devs.length);
      const d = G.devs.splice(slot, 1)[0];
      makeGhost(G, d, d.name + ' was laid off and is now a ghost.', C.STOCK_REVIEW_FIRE);
      fx(G, { t: 'pop', id: d.id, slot: slot, text: 'FIRED', color: '#ff5a5a' });
    }
  } },

  // rare BIG good events
  { key: 'boss', kind: 'good', big: true, ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    const amt = Math.round((C.BOSS_BASE + C.BOSS_PER_DEV * G.devs.length) * randRange(0.8, 1.2) * hm(G).good);
    G.cash += amt;
    bump(G, C.STOCK_LUCKY);
    log(G, 'THE BOSS IS HAPPY: the owner injects $' + amt + ' into the company.');
    banner(G, 'BOSS IS HAPPY', '#5ac54f', '#5ac54f', true);
  } },
  { key: 'surge', kind: 'good', big: true, ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    const up = randRange(C.SURGE_MIN, C.SURGE_MAX) * hm(G).good;
    G.stock = G.stock * (1 + up);
    log(G, 'VALUE SURGE: the market value jumped ' + Math.round(up * 100) + '%.');
    banner(G, 'STOCK SURGE', '#5ac54f', '#5ac54f', true);
  } },
  { key: 'megadeal', kind: 'good', big: true, ok: function () { return true; }, run: function (G) {
    const C = CONFIG;
    G.market.mult = C.MEGADEAL_MULT;
    G.market.days = C.MEGADEAL_DAYS;
    bump(G, C.STOCK_LUCKY);
    log(G, 'VERY BIG CONTRACT: a huge client signed, task pay x' + C.MEGADEAL_MULT + ' for ' + C.MEGADEAL_DAYS + ' days.');
    banner(G, 'MEGA CONTRACT', '#5ac54f', '#5ac54f', true);
  } },
  { key: 'party', kind: 'good', big: true, ok: function (G) { return G.devs.length > 0; }, run: function (G) {
    const C = CONFIG;
    const up = Math.round(randInt(C.PARTY_MOOD_MIN, C.PARTY_MOOD_MAX) * hm(G).good);
    for (const d of G.devs) d.mood = Math.min(100, d.mood + up);
    log(G, 'OFFICE PARTY: everyone had a great time (mood +' + up + ' for all devs).');
    banner(G, 'OFFICE PARTY', '#5ac54f', '#5ac54f', true);
  } },
];

function runDailyEvents(G) {
  const D = dc(G);
  for (const e of EVENTS) {
    if (G.day < (e.big ? CONFIG.BIG_FROM_DAY : CONFIG.EVENTS_FROM_DAY)) continue;
    if (Math.random() < D.ev[e.key] && e.ok(G)) e.run(G);
  }
}
// ---- end-of-day rolls: dev events, ghosts, price drift, global event ----
function dailyRolls(G) {
  const C = CONFIG;
  const D = dc(G);

  // countdowns for timed global effects
  if (G.priceSpike.days > 0 && --G.priceSpike.days === 0) log(G, 'Token prices are back to normal.');
  if (G.market.days > 0) {
    bump(G, G.market.mult > 1 ? C.STOCK_MARKET : -C.STOCK_MARKET);
    if (--G.market.days === 0) log(G, 'The market mood has settled.');
  }

  const worked = {}; // share of the day each dev spent working
  for (const d of G.devs) { worked[d.id] = d.workTicks / C.DAY_SECONDS; d.workTicks = 0; d.sick = false; }

  if (G.day < C.EVENTS_FROM_DAY) return;

  // desk prices drift; log only when they become notably high or low
  G.deskMult = round2(clamp(G.deskMult + (Math.random() * 2 - 1) * C.DESK_MULT_STEP, C.DESK_MULT_MIN, C.DESK_MULT_MAX));
  const st = G.deskMult >= 1.25 ? 1 : (G.deskMult <= 0.9 ? -1 : 0);
  if (st !== G.deskState) {
    G.deskState = st;
    if (st === 1) log(G, 'Desk prices are high (x' + G.deskMult + ').');
    else if (st === -1) log(G, 'Desk prices are low (x' + G.deskMult + ').');
  }

  // per-developer rolls
  const keep = [];
  for (let i = 0; i < G.devs.length; i++) {
    const d = G.devs[i];

    const quitChance = (D.quit + (d.mood < 45 ? D.quitUnhappy : 0)) * hm(G).quit;
    if (Math.random() < quitChance) {
      G.stats.quit++;
      bump(G, C.STOCK_QUIT);
      log(G, d.name + (d.mood < 45 ? ' quit, fed up with the company.' : ' quit for a better offer.'));
      fxDev(G, d, i, 'BYE', '#ff9a5a');
      continue;
    }

    if (Math.random() < C.RAISE_CHANCE) {
      const newSalary = Math.ceil(d.salary * (1 + randRange(C.RAISE_MIN, C.RAISE_MAX)));
      if (G.cash >= newSalary * 5) {
        log(G, d.name + ' demanded a raise and got it: $' + d.salary + ' -> $' + newSalary + '/day.');
        fxDev(G, d, i, 'RAISE', '#ffd84a');
        d.salary = newSalary;
      } else {
        G.stats.quit++;
        bump(G, C.STOCK_QUIT);
        log(G, d.name + ' demanded a raise to $' + newSalary + '/day, was refused and quit.');
        fxDev(G, d, i, 'BYE', '#ff9a5a');
        continue;
      }
    }

    if (Math.random() < D.sick) {
      d.sick = true;
      log(G, d.name + ' is sick today.');
      fxDev(G, d, i, 'SICK', '#9ad1a8');
    } else if (worked[d.id] > C.BURNOUT_WORK && Math.random() < D.burnout) {
      d.mood = Math.max(1, d.mood - C.BURNOUT_MOOD);
      log(G, d.name + ' is burned out from nonstop work (mood -' + C.BURNOUT_MOOD + ').');
      fxDev(G, d, i, 'BURNOUT', '#ff9a5a');
    }
    keep.push(d);
  }
  G.devs = keep;

  // ghosts haunt the living (mood never drops below 1 from this)
  for (const g of G.ghosts) {
    if (G.devs.length === 0) break;
    if (Math.random() < D.haunt) {
      const slot = Math.floor(Math.random() * G.devs.length);
      const v = G.devs[slot];
      const dmg = randInt(C.HAUNT_MIN, C.HAUNT_MAX);
      v.mood = Math.max(1, v.mood - dmg);
      log(G, "The ghost of " + g.name + ' haunted ' + v.name + ' (mood -' + dmg + ').');
      fxDev(G, v, slot, 'BOO', '#c9b8ff');
    }
  }

  runDailyEvents(G);
}

// ---- monthly performance review ----
function monthlyReview(G) {
  const C = CONFIG;
  const R = dc(G).review; // stricter on harder difficulties
  const month = Math.round(G.day / C.MONTH_DAYS);
  log(G, 'Monthly performance review (month ' + month + ').');
  banner(G, 'MONTHLY REVIEW', '#6aa8ff', '#6aa8ff', true);
  const keep = [];
  for (let i = 0; i < G.devs.length; i++) {
    const d = G.devs[i];
    if (d.monthDays < C.REVIEW_MIN_DAYS) { keep.push(d); continue; } // too new: carried over
    const cost = d.salary * d.monthDays;
    const score = d.monthEarned / cost;
    const info = '$' + Math.round(d.monthEarned) + ' earned vs $' + cost + ' salary, x' + score.toFixed(1);
    d.monthEarned = 0;
    d.monthDays = 0;

    if (score < R.low) {
      makeGhost(G, d, 'Review: ' + d.name + ' is fired for low performance (' + info + ') and is now a ghost.', C.STOCK_REVIEW_FIRE);
      fxDev(G, d, i, 'FIRED', '#ff5a5a');
      continue;
    }
    if (score >= R.high) {
      const O = R.outcomes;
      const r = Math.random() * (O.given + O.quit + O.fired);
      if (r < O.given) {
        const newSalary = Math.ceil(d.salary * (1 + randRange(R.raiseMin, R.raiseMax)));
        log(G, 'Review: ' + d.name + ' performed great (' + info + ') and asked for a raise: granted, $' + d.salary + ' -> $' + newSalary + '/day.');
        fxDev(G, d, i, 'RAISE', '#ffd84a');
        d.salary = newSalary;
        keep.push(d);
      } else if (r < O.given + O.quit) {
        G.stats.quit++;
        bump(G, C.STOCK_QUIT);
        log(G, 'Review: ' + d.name + ' performed great (' + info + ') and asked for a raise: refused, so ' + d.name + ' quit.');
        fxDev(G, d, i, 'BYE', '#ff9a5a');
      } else {
        makeGhost(G, d, 'Review: ' + d.name + ' performed great (' + info + ') and asked for a raise: fired instead, now a ghost.', C.STOCK_REVIEW_FIRE);
        fxDev(G, d, i, 'FIRED', '#ff5a5a');
      }
      continue;
    }
    log(G, 'Review: ' + d.name + ' is doing fine (' + info + ').');
    fxDev(G, d, i, 'OK', '#9ad1a8');
    keep.push(d);
  }
  G.devs = keep;
}

function payday(G) {
  const C = CONFIG;
  let unpaid = 0;
  let paid = 0;
  let onCredit = false;
  const H = hm(G);
  const credit = H.creditDays * payroll(G); // a healthy stock lets payroll run into debt instead of missing payday
  const survivors = [];
  for (const d of G.devs) {
    if (G.cash + credit >= d.salary) {
      G.cash -= d.salary;
      if (G.cash < 0) onCredit = true;
      paid += d.salary;
      d.mood = Math.min(100, d.mood + C.MOOD_PAID);
      survivors.push(d);
    } else {
      unpaid++;
      bump(G, C.STOCK_UNPAID);
      d.mood -= C.MOOD_UNPAID;
      if (d.mood <= 0) {
        makeGhost(G, d, d.name + ' died of anger and is now a ghost.');
      } else {
        survivors.push(d);
      }
    }
  }
  G.devs = survivors;
  // Stock health moves everyone's morale (never kills: it stops at 1).
  if (H.mood !== 0) {
    for (const d of G.devs) d.mood = H.mood > 0 ? Math.min(100, d.mood + H.mood) : Math.max(1, d.mood + H.mood);
  }
  if (onCredit) log(G, 'The company paid salaries on credit (cash is negative).');
  if (unpaid > 0) log(G, 'Payday missed: ' + unpaid + ' unpaid.');
  log(G, 'End of day: employees $' + paid + ', tokens $' + G.dayTokenCost.toFixed(2) + '.');
  G.dayTokenCost = 0;
  // Cash trend since the last payday moves the stock (clamped, relative growth).
  const growth = (G.cash - G.cashPrev) / Math.max(100, G.cashPrev);
  bump(G, clamp(growth, -C.STOCK_CASH_CLAMP, C.STOCK_CASH_CLAMP) * C.STOCK_CASH_WEIGHT);
  bump(G, C.BRAND_DRIFT * G.brand);
  G.cashPrev = G.cash;
  for (const d of G.devs) d.monthDays += 1;
  if (G.day % C.MONTH_DAYS === 0) monthlyReview(G);
  dailyRolls(G);
}

function invest(G) {
  const C = CONFIG;
  const alive = G.devs.length;
  const reserve = payroll(G) * C.RESERVE_DAYS + C.BUFFER;

  if (alive < G.desks) {
    const cost = hireCost(G);
    // With nobody left, restart as soon as a hire is affordable.
    if (G.cash >= (alive === 0 ? cost : cost + reserve)) {
      G.cash -= cost;
      const dev = addDev(G);
      bump(G, C.STOCK_HIRE);
      log(G, 'Hired ' + dev.name + ' (salary $' + dev.salary + '/day, ' + dev.trait + ').');
    }
  } else if (G.desks < C.MAX_DESKS) {
    const cost = deskCost(G);
    if (G.cash >= cost + reserve) {
      G.cash -= cost;
      G.desks++;
      bump(G, C.STOCK_DESK);
      log(G, 'Bought a new desk.');
    }
  }

  if (G.brand < C.BRAND_MAX) {
    const cost = brandCost(G);
    if (G.cash >= cost + reserve) {
      G.cash -= cost;
      G.brand++;
      bump(G, C.STOCK_BRAND);
      log(G, 'Reputation level ' + G.brand + ': clients now pay more.');
    }
  }
}

// One simulated second.
function tick(G) {
  if (G.sec % CONFIG.TOKEN_PRICE_EVERY_S === 0) stepTokenPrice(G);
  if (G.outage > 0) {
    G.outage--;
    if (G.outage === 0) {
      log(G, 'Provider service restored.');
      banner(G, 'BACK ONLINE', '#5ac54f');
    }
  } else {
    buyTokens(G);
  }
  work(G);
  G.sec++;
  if (G.sec >= CONFIG.DAY_SECONDS) {
    G.sec = 0;
    payday(G);
    G.day++;
  }
  invest(G);
  if (G.stock > G.peakStock) { G.peakStock = G.stock; G.peakDay = G.day; }
  if (G.sec % CONFIG.STOCK_SAMPLE_S === 0) {
    G.stockHist.push(G.stock);
    if (G.stockHist.length > CONFIG.STOCK_HIST_MAX) G.stockHist.shift();
    updateHealth(G);
  }
}

// Fast-forward `seconds` ticks and report what changed.
function simulate(G, seconds) {
  const before = { cash: G.cash, tasks: G.stats.tasks, hired: G.stats.hired, died: G.stats.died, day: G.day };
  for (let i = 0; i < seconds; i++) tick(G);
  return {
    seconds,
    cash: G.cash - before.cash,
    tasks: G.stats.tasks - before.tasks,
    hired: G.stats.hired - before.hired,
    died: G.stats.died - before.died,
    days: G.day - before.day,
  };
}

function serialize(G) {
  G.savedAt = Date.now();
  return JSON.stringify(G);
}

function deserialize(str) {
  try {
    const g = JSON.parse(str);
    if (!g || g.v !== CONFIG.SAVE_VERSION || !Array.isArray(g.devs)) return null;
    // Fill fields added after earlier releases so older saves keep working.
    if (typeof g.ghosts === 'number') { // oldest saves stored only a ghost count
      const n = g.ghosts;
      g.ghosts = [];
      for (let i = 0; i < n; i++) g.ghosts.push({ id: -(i + 1), name: pickName(g) });
    } else if (!Array.isArray(g.ghosts)) {
      g.ghosts = [];
    }
    for (const d of g.devs) {
      if (!d.name) d.name = pickName(g);
      if (typeof d.salary !== 'number') d.salary = CONFIG.SALARY_DEFAULT;
      if (typeof d.skill !== 'number') { d.skill = 1; d.trait = 'steady'; }
      if (typeof d.workTicks !== 'number') d.workTicks = 0;
      if (typeof d.monthEarned !== 'number') d.monthEarned = 0;
      if (typeof d.monthDays !== 'number') d.monthDays = 0;
      d.sick = !!d.sick;
    }
    if (typeof g.tokenPrice !== 'number') g.tokenPrice = CONFIG.TOKEN_PRICE_START;
    if (typeof g.dayTokenCost !== 'number') g.dayTokenCost = 0;
    if (typeof g.stock !== 'number') g.stock = CONFIG.STOCK_START;
    if (!g.valueScale) { // saves from before the market-value rename: values were x10,000 smaller
      g.stock *= 10000; g.valueScale = 1;
      if (Array.isArray(g.stockHist)) g.stockHist = g.stockHist.map(function (v) { return v * 10000; });
      if (typeof g.peakStock === 'number') g.peakStock *= 10000;
    }
    if (!Array.isArray(g.stockHist) || !g.stockHist.length) g.stockHist = [g.stock];
    if (typeof g.cashPrev !== 'number') g.cashPrev = g.cash;
    if (CONFIG.SPEEDS.indexOf(g.speed) < 0) g.speed = 1;
    if (!g.priceSpike) g.priceSpike = { mult: 1, days: 0 };
    if (!g.market) g.market = { mult: 1, days: 0 };
    if (typeof g.outage !== 'number') g.outage = 0;
    if (typeof g.unpaidTasks !== 'number') g.unpaidTasks = 0;
    if (typeof g.deskMult !== 'number') g.deskMult = 1;
    if (typeof g.deskState !== 'number') g.deskState = 0;
    if (typeof g.luxury !== 'number') g.luxury = 0;
    for (const d of g.devs) if (typeof d.joined !== 'number') d.joined = g.day; // unknown for old saves
    if (typeof g.stats.failed !== 'number') g.stats.failed = 0;
    if (typeof g.stats.quit !== 'number') g.stats.quit = 0;
    if (!g.difficulty || !CONFIG.DIFF[g.difficulty]) g.difficulty = 'normal';
    if (typeof g.brand !== 'number') g.brand = typeof g.eff === 'number' ? g.eff : 0; // "prompts level" was renamed
    delete g.eff;
    if (!CONFIG.HEALTH[g.health]) g.health = 'stable';
    if (typeof g.peakStock !== 'number') g.peakStock = Math.max(g.stock, Math.max.apply(null, g.stockHist));
    if (typeof g.peakDay !== 'number') g.peakDay = g.day;
    g.fx = []; // visual effects are never restored
    return g;
  } catch (e) {
    return null;
  }
}

const Game = {
  CONFIG, newGame, tick, simulate, serialize, deserialize,
  hireCost, deskCost, brandCost, payMult, tokenPriceNow, stockHealth, makeRecord, addRecord,
  inject, oldestDev, buyLuxury, nextLuxury, luxuryNeeded, fireRandom, payroll, stockChangePct, EVENTS, DIFF_INFO,
};
if (typeof module !== 'undefined') module.exports = Game;
