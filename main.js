'use strict';
// DOM glue: HUD, input, timers, save/load, offline progress.

(function () {
  const KEY = 'devTycoonIdle.save';
  const CAP = Game.CONFIG.OFFLINE_CAP_S;
  const $ = function (id) { return document.getElementById(id); };

  let G = null;
  let last = Date.now();
  let picking = false; // true while the difficulty selector is open: the run hasn't started yet

  // Best stock peaks of all runs, kept apart from the run save so "reset" does not erase them.
  const RKEY = 'devTycoonIdle.records';
  function loadRecords() {
    try { return JSON.parse(localStorage.getItem(RKEY)) || {}; } catch (e) { return {}; }
  }
  function saveRecords(r) {
    try { localStorage.setItem(RKEY, JSON.stringify(r)); } catch (e) { /* ignore */ }
  }
  // records from before the market-value rename were x10,000 smaller
  function loadScaledRecords() {
    const r = loadRecords();
    for (const d in r) (r[d] || []).forEach(function (x) { if (!x.v) { x.peak *= 10000; x.v = 2; } });
    return r;
  }
  let records = loadScaledRecords();

  function fmt(n) {
    const sign = n <= -1 ? '-' : '';
    return sign + fmtAbs(Math.abs(n));
  }
  function fmtAbs(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    if (n < 1e6) return (n / 1e3).toFixed(1) + 'k';
    if (n < 1e9) return (n / 1e6).toFixed(2) + 'M';
    return (n / 1e9).toFixed(2) + 'B';
  }

  function save() {
    if (picking) return; // never save a run whose difficulty hasn't been chosen
    try { localStorage.setItem(KEY, Game.serialize(G)); } catch (e) { /* storage full or blocked */ }
  }

  // Take button = buy the next luxury item: its icon and price, dimmed while it can't be afforded.
  function luxuryUi() {
    const L = Game.CONFIG.LUXURY, it = Game.nextLuxury(G), btn = $('take');
    $('lux').textContent = G.luxury + '/' + L.length;
    if (G.luxury !== lastLux) { lastLux = G.luxury;
      $('take-icon').textContent = it.icon;
      const slots = $('shelf').children;
      for (let i = 0; i < slots.length; i++) slots[i].className = i < G.luxury ? '' : 'off'; }
    $('take-price').textContent = '$' + fmtShort(it.price);
    btn.title = (G.luxury >= L.length ? 'Throw an office party' : 'Buy ' + it.name) + ' ($' + it.price.toLocaleString('en-US') + ', company keeps ' + Game.CONFIG.RESERVE_DAYS + ' days of payroll)';
    btn.className = 'act' + (G.cash < Game.luxuryNeeded(G) ? ' poor' : '');
  }
  let lastLux = -1;
  Game.CONFIG.LUXURY.forEach(function (it, i) { // shelf emojis laid over the canvas
    const s = document.createElement('div');
    s.innerHTML = '<i>' + it.icon + '</i><small>$' + fmtShort(it.price) + '</small>';
    s.title = it.name + ' $' + it.price.toLocaleString('en-US'); s.style.left = ((20 + i * 24) / 320 * 100) + '%';
    $('shelf').appendChild(s);
  });
  function fmtShort(n) { return n >= 1e6 ? n / 1e6 + 'M' : n >= 1000 ? n / 1000 + 'K' : String(n); }

  function hud() {
    $('cash').textContent = (G.cash <= -1 ? '-$' : '$') + fmtAbs(Math.abs(G.cash));
    $('cash').className = G.cash < 0 ? 'down' : '';
    $('tokens').textContent = fmt(G.tokens);
    $('tprice').textContent = '$' + Game.tokenPriceNow(G).toFixed(2);
    // red during a price spike, green during a token sale
    $('tprice').className = G.priceSpike.days > 0 ? (G.priceSpike.mult > 1 ? 'down' : 'up') : '';
    const info = Game.DIFF_INFO[G.difficulty] || Game.DIFF_INFO.normal;
    $('mode').textContent = info.label;
    $('mode').className = 'mode-' + G.difficulty;
    $('day').textContent = G.day;
    $('devs').textContent = G.devs.length + '/' + G.desks;
    const vet = Game.oldestDev(G);
    $('vet').textContent = vet ? vet.name + ' ' + (G.day - vet.joined) + 'd' : '-';
    $('brand').textContent = G.brand;
    luxuryUi();
    const hk = Game.stockHealth(G);
    $('health').textContent = Game.CONFIG.HEALTH[hk].label.toUpperCase();
    $('health').className = 'health-' + hk;
    const top = (records[G.difficulty] || [])[0];
    $('peak').textContent = '$' + fmtAbs(G.peakStock);
    $('best').textContent = '(best ' + (top && top.peak > G.peakStock ? '$' + fmtAbs(top.peak) : 'this run') + ')';
    $('stock-val').textContent = '$' + fmtAbs(G.stock);
    const chg = Game.stockChangePct(G);
    const chgEl = $('stock-chg');
    chgEl.textContent = (chg >= 0 ? '▲' : '▼') + Math.abs(chg).toFixed(1) + '%';
    chgEl.className = chg >= 0 ? 'up' : 'down';
    drawSpark();
    const btns = document.querySelectorAll('#speed button');
    for (let i = 0; i < btns.length; i++) btns[i].className = Number(btns[i].dataset.speed) === G.speed ? 'on' : '';
    renderLog();
  }

  // Oldest line on top, newest at the bottom. The view follows new lines only while
  // the user is at the bottom, so scrolling up to read older logs isn't interrupted.
  let logSig = '';
  function renderLog() {
    const L = G.log, n = L.length;
    const sig = n + '|' + (n ? L[0].msg + L[n - 1].day + L[n - 1].msg : '');
    if (sig === logSig) return;
    logSig = sig;
    const el = $('log');
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    const keep = el.scrollTop;
    el.textContent = L.map(function (l) { return 'Day ' + l.day + ': ' + l.msg; }).join('\n');
    el.scrollTop = atBottom ? el.scrollHeight : keep;
  }

  function drawSpark() {
    const cv = $('spark'), c = cv.getContext('2d');
    const h = G.stockHist.concat([G.stock]);
    c.clearRect(0, 0, cv.width, cv.height);
    if (h.length < 2) return;
    let lo = Math.min.apply(null, h), hi = Math.max.apply(null, h);
    if (hi - lo < 1e-9) { hi = lo + 1; }
    c.strokeStyle = h[h.length - 1] >= h[0] ? '#5ac54f' : '#e04545';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < h.length; i++) {
      const x = (i / (h.length - 1)) * (cv.width - 2) + 1;
      const y = cv.height - 2 - ((h[i] - lo) / (hi - lo)) * (cv.height - 4);
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }

  function logicTick() {
    if (picking) return;
    const now = Date.now();
    let steps = Math.floor((now - last) / 1000);
    if (steps <= 0) return;
    if (steps > CAP) { steps = CAP; last = now; } else { last += steps * 1000; }
    const ticks = steps * G.speed; // x2 / x10 run more simulation ticks per real second
    for (let i = 0; i < ticks; i++) Game.tick(G);
    hud();
  }

  function showAway(s) {
    const h = (s.seconds / 3600).toFixed(1);
    $('away-text').textContent =
      'You were away ' + h + 'h (' + s.days + ' days).\n' +
      'Cash change: ' + (s.cash >= 0 ? '+' : '-') + '$' + fmt(Math.abs(s.cash)) + '\n' +
      'Tasks completed: ' + s.tasks + '\n' +
      'Hired: ' + s.hired + '   Died: ' + s.died;
    $('away').hidden = false;
  }

  // Show the difficulty selector. A placeholder game is drawn behind it but never simulated or saved.
  function showPicker() {
    picking = true;
    G = Game.newGame('normal');
    last = Date.now();
    $('diff').hidden = false;
    hud();
  }

  function start() {
    const saved = localStorage.getItem(KEY);
    G = saved ? Game.deserialize(saved) : null;
    if (G) {
      const elapsed = Math.min(CAP, Math.floor((Date.now() - G.savedAt) / 1000));
      if (elapsed > 0) {
        const summary = Game.simulate(G, elapsed);
        if (elapsed >= 60) showAway(summary);
      }
    } else {
      showPicker();
    }
    G.fx = []; // don't replay effects from the offline catch-up
    last = Date.now();
    save();
    hud();
  }

  Render.init($('scene'));
  Render.drawCoin($('coin-icon'));
  start();

  $('coin').addEventListener('click', function () {
    const amt = Game.inject(G);
    Render.addPop('+' + amt, 140 + Math.random() * 40, 48);
    hud();
  });
  $('take').addEventListener('click', function () {
    const res = Game.buyLuxury(G);
    if (!res.ok && res.reason === 'cash') Render.addPop('NEED $' + fmtShort(Math.ceil(res.need)), 140 + Math.random() * 40, 48, '#ff6a6a');
    hud();
  });
  $('fire').addEventListener('click', function () {
    Game.fireRandom(G);
    hud();
  });
  $('speed').addEventListener('click', function (e) {
    const s = Number(e.target.dataset && e.target.dataset.speed);
    if (s && Game.CONFIG.SPEEDS.indexOf(s) >= 0) { G.speed = s; save(); hud(); }
  });
  $('away').addEventListener('click', function () { $('away').hidden = true; });

  // Records panel: top peaks per difficulty, plus the current run.
  $('peakbox').addEventListener('click', function () {
    const lines = [];
    ['easy', 'normal', 'hard'].forEach(function (d) {
      lines.push(Game.DIFF_INFO[d].label.toUpperCase() + (G.difficulty === d && !picking ? '   <- current mode' : ''));
      const list = records[d] || [];
      if (!list.length) lines.push('  no finished runs yet');
      list.forEach(function (r, i) {
        lines.push('  ' + (i + 1) + '. $' + fmtAbs(r.peak) + '   ' + r.days + ' days   ' + new Date(r.date).toISOString().slice(0, 10));
      });
      if (G.difficulty === d && !picking) lines.push('  now: $' + fmtAbs(G.peakStock) + '   day ' + G.day + '   (this run)');
      lines.push('');
    });
    $('records-text').textContent = lines.join('\n');
    $('records').hidden = false;
  });
  $('records').addEventListener('click', function () { $('records').hidden = true; });
  $('reset').addEventListener('click', function () {
    if (confirm('Delete the save and start a new run? You will choose the difficulty again.\nThe market value record of this run is kept.')) {
      if (!picking && G.day >= 2) { // commit this run's peak stock to the records
        Game.addRecord(records, Game.makeRecord(G));
        saveRecords(records);
      }
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      showPicker();
    }
  });
  // Difficulty is fixed for the whole run: it can only be chosen here, on a new run.
  $('diff').addEventListener('click', function (e) {
    const btn = e.target.closest ? e.target.closest('[data-diff]') : null;
    if (!btn) return;
    G = Game.newGame(btn.dataset.diff);
    picking = false;
    last = Date.now();
    $('diff').hidden = true;
    save();
    hud();
  });

  setInterval(logicTick, 1000);                                              // simulation
  setInterval(function () { if (!document.hidden) Render.draw(G, performance.now()); }, 100); // ~10 fps
  setInterval(save, 30000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save(); else { logicTick(); G.fx.length = 0; } // skip stale effects
  });
  window.addEventListener('beforeunload', save);

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* optional */ });
  }
})();
