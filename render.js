'use strict';
// Canvas rendering. All art is drawn from code: no external assets.
// Logical resolution is small (320x180) and scaled up by CSS with pixelated rendering.

const Render = (function () {
  const W = 320, H = 180;
  const FLOOR_Y = 44;
  const COLS = 4, DESK_W = 32;

  let ctx = null;
  let lastT = 0;
  let frame = 0;
  const ghostObjs = [];
  const pops = [];          // fixed pool, reused
  for (let i = 0; i < 24; i++) pops.push({ on: false, text: '', x: 0, y: 0, life: 0, color: '#ffd84a' });

  // ---- sprites (strings of palette keys, '.' = transparent) ----
  const DEV = [
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '.SESSES.',
    '.SSSSSS.',
    '..SSSS..',
    '.TTTTTT.',
    'TTTTTTTT',
    'TTTTTTTT',
    'TTTTTTTT',
  ];
  // Ghost = the dev's own shape with a wavy tail; colors are the dev's, washed out.
  const GHOST = [
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '.SESSES.',
    '.SSSSSS.',
    '..SSSS..',
    '.TTTTTT.',
    'TTTTTTTT',
    'TTTTTTTT',
    'TTTTTTTT',
    'TT.TT.TT',
    'T..T..T.',
  ];
  const COIN = [
    '....YYYYYY....',
    '..YYOOOOOOYY..',
    '.YOOYYYYYYOOY.',
    '.YOYYYOOYYYOY.',
    'YOYYYOYYOYYYOY',
    'YOYYYOYYYYYYOY',
    'YOYYYOYYYYYYOY',
    'YOYYYOYYOYYYOY',
    'YOYYYYOOYYYYOY',
    '.YOYYYYYYYYOY.',
    '.YOOYYYYYYOOY.',
    '..YYOOOOOOYY..',
    '....YYYYYY....',
  ];
  const FACES = {
    happy:   ['.....', '.#.#.', '.....', '#...#', '.###.'],
    ok:      ['.....', '.#.#.', '.....', '.###.', '.....'],
    annoyed: ['.....', '.#.#.', '.....', '.###.', '#...#'],
    angry:   ['#...#', '.#.#.', '.....', '.###.', '#...#'],
    sick:    ['.....', '.#.#.', '.....', '#.#.#', '.#.#.'],
  };
  const FONT = {
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
    '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '###', '..#', '###'],
    '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
    '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'],
    '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'],
    '+': ['...', '.#.', '###', '.#.', '...'], '$': ['.##', '##.', '.#.', '.##', '##.'],
    '-': ['...', '...', '###', '...', '...'],
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'],
    C: ['.##', '#..', '#..', '#..', '.##'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
    E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
    I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '.#.'],
    K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
    O: ['.#.', '#.#', '#.#', '#.#', '.#.'], P: ['##.', '#.#', '##.', '#..', '#..'],
    Q: ['.#.', '#.#', '#.#', '###', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
    W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
    '!': ['.#.', '.#.', '.#.', '...', '.#.'], '.': ['...', '...', '...', '...', '.#.'],
    ':': ['...', '.#.', '...', '.#.', '...'], '%': ['#.#', '..#', '.#.', '#..', '#.#'],
    '?': ['##.', '..#', '.#.', '...', '.#.'],
  };

  const upperCache = {};
  function upper(s) { return upperCache[s] || (upperCache[s] = s.toUpperCase()); }

  function mix(hex, other, t) { // blend two #rrggbb colors; t = share of `other`
    const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    const ch = function (sh) { return Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t); };
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }

  const SHIRTS = ['#3e8ed0', '#c2503f', '#4fa36a', '#a863c8', '#d0a23e', '#3ec2c0'];
  const HAIRS = ['#2b1d12', '#6b3e1e', '#d8b24a', '#1c1c24'];
  const SKINS = ['#f1c9a0', '#d9a273', '#a8724a', '#f6d7b8'];

  const C = {
    wall: '#3b4a6b', wallDark: '#2f3b57', floorA: '#4a4458', floorB: '#443f52',
    desk: '#8a5a33', deskTop: '#a8703f', deskDark: '#6a4325',
    bezel: '#22232b', screenOff: '#1a2a2a', screenOn: '#5bd98a', screenOn2: '#3aa66a',
    keys: '#cfd2dc', win: '#8fd3ff', winFrame: '#d9dce6',
  };

  function drawSprite(rows, x, y, pal) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const k = row[c];
        if (k === '.') continue;
        ctx.fillStyle = pal[k];
        ctx.fillRect(x + c, y + r, 1, 1);
      }
    }
  }

  function moodKey(m) {
    return m >= 70 ? 'happy' : m >= 45 ? 'ok' : m >= 20 ? 'annoyed' : 'angry';
  }
  const MOOD_COLOR = { happy: '#5ac54f', ok: '#e8d44a', annoyed: '#f08a3a', angry: '#e04545', sick: '#8fb8a0' };
  // Name color hints at the hidden work trait: fast = green, slow = orange.
  const TRAIT_COLOR = { fast: '#9dff9d', steady: '#ffffff', slow: '#ffb27a' };

  function deskPos(i) {
    const col = i % COLS, row = Math.floor(i / COLS);
    return { x: 24 + col * 72, y: 66 + row * 42 };
  }

  function drawBackground() {
    ctx.fillStyle = C.wall;
    ctx.fillRect(0, 0, W, FLOOR_Y);
    ctx.fillStyle = C.wallDark;
    ctx.fillRect(0, FLOOR_Y - 3, W, 3);
    for (let y = FLOOR_Y; y < H; y += 12) {
      for (let x = 0; x < W; x += 12) {
        ctx.fillStyle = ((x + y) / 12) % 2 === 0 ? C.floorA : C.floorB;
        ctx.fillRect(x, y, 12, 12);
      }
    }
  }

  // Glass showcase on the wall; the item emojis and prices are HTML laid over it (see main.js).
  function drawShelf() {
    ctx.fillStyle = C.winFrame; ctx.fillRect(8, 3, 246, 36);
    ctx.fillStyle = '#1d2540';  ctx.fillRect(10, 5, 242, 32);
    ctx.fillStyle = '#26315a';  ctx.fillRect(10, 5, 242, 2);
    ctx.fillStyle = 'rgba(143,211,255,0.10)'; ctx.fillRect(10, 5, 60, 32); // glass shine
    ctx.fillStyle = C.deskDark; ctx.fillRect(10, 35, 242, 2);
  }
  // Wall plaque between the first two windows: one gold pip per brand level.
  function drawBrand(level) {
    if (level <= 0) return;
    const x = 262, y = 10;
    ctx.fillStyle = '#c98a1a'; ctx.fillRect(x, y, 54, 17);
    ctx.fillStyle = '#1b1c26'; ctx.fillRect(x + 1, y + 1, 52, 15);
    drawText('REPUTATION', x + 7, y + 3, '#ffd84a');
    ctx.fillStyle = '#ffd84a';
    for (let i = 0; i < level; i++) ctx.fillRect(x + 3 + i * 3, y + 11, 2, 3);
  }

  function drawDesk(i, dev) {
    const p = deskPos(i);
    const x = p.x, y = p.y;
    // legs + top
    ctx.fillStyle = C.deskDark;
    ctx.fillRect(x + 1, y + 14, 2, 5); ctx.fillRect(x + DESK_W - 3, y + 14, 2, 5);
    if (dev) { // dev behind the desk
      const look = dev.id;
      const pal = {
        H: HAIRS[look % HAIRS.length], S: SKINS[(look >> 1) % SKINS.length],
        T: SHIRTS[look % SHIRTS.length], E: '#1b1b22',
      };
      drawSprite(DEV, x + 14, y - 4, pal);
    }
    ctx.fillStyle = C.deskTop; ctx.fillRect(x, y + 6, DESK_W, 3);
    ctx.fillStyle = C.desk;    ctx.fillRect(x, y + 9, DESK_W, 5);
    // monitor
    ctx.fillStyle = C.bezel; ctx.fillRect(x + 3, y - 2, 11, 9);
    ctx.fillStyle = dev && dev.working ? ((frame >> 1) & 1 ? C.screenOn : C.screenOn2) : C.screenOff;
    ctx.fillRect(x + 4, y - 1, 9, 6);
    ctx.fillStyle = C.keys; ctx.fillRect(x + 17, y + 7, 8, 1);
    if (dev) { // mood bubble
      const key = dev.sick ? 'sick' : moodKey(dev.mood);
      const bx = x + 11, by = y - 16;
      ctx.fillStyle = MOOD_COLOR[key]; ctx.fillRect(bx, by, 9, 9);
      ctx.fillStyle = '#ffffff';       ctx.fillRect(bx + 3, by + 9, 3, 2);
      drawSprite(FACES_K[key], bx + 2, by + 2, KEY_K);
      drawLabel(dev.name, x + DESK_W / 2, y - 22, TRAIT_COLOR[dev.trait] || '#ffffff');
    }
  }

  // Faces recolored once (not per frame).
  const FACES_K = {};
  const KEY_K = { K: '#1b1b22' };
  for (const k in FACES) FACES_K[k] = FACES[k].map(function (r) { return r.replace(/#/g, 'K'); });

  // Name centered on cx, with a 1px dark shadow so it reads on any background.
  function drawLabel(name, cx, y, color) {
    const t = upper(name);
    const w = t.length * 4 - 1;
    const x = Math.round(Math.max(1, Math.min(W - w - 1, cx - w / 2)));
    drawText(t, x + 1, y + 1, '#000000');
    drawText(t, x, y, color);
  }

  // Keep one render object per dead dev (matched by id); drop the ones that vanished.
  function syncGhosts(list) {
    for (let i = ghostObjs.length - 1; i >= 0; i--) {
      if (!list.some(function (g) { return g.id === ghostObjs[i].id; })) ghostObjs.splice(i, 1);
    }
    for (const g of list) {
      if (ghostObjs.some(function (o) { return o.id === g.id; })) continue;
      const look = Math.abs(g.id);
      ghostObjs.push({
        id: g.id, name: g.name,
        x: 20 + Math.random() * (W - 40), y: FLOOR_Y + 14 + Math.random() * (H - FLOOR_Y - 40),
        vx: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 6),
        vy: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4),
        ph: Math.random() * 6.28,
        pal: {
          H: mix(HAIRS[look % HAIRS.length], '#ffffff', 0.45), S: '#eef1ff',
          T: mix(SHIRTS[look % SHIRTS.length], '#ffffff', 0.55), E: '#2a2a3a',
        },
      });
    }
  }

  function drawGhosts(dt) {
    for (const g of ghostObjs) {
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (g.x < 4 || g.x > W - 12) g.vx = -g.vx;
      if (g.y < FLOOR_Y + 12 || g.y > H - 14) g.vy = -g.vy;
      const bob = Math.round(Math.sin(frame * 0.3 + g.ph));
      ctx.globalAlpha = 0.65;
      drawSprite(GHOST, Math.round(g.x), Math.round(g.y) + bob, g.pal);
      ctx.globalAlpha = 0.9;
      drawLabel(g.name, g.x + 4, Math.round(g.y) + bob - 7, '#cdd6ff');
    }
    ctx.globalAlpha = 1;
  }

  function drawText(text, x, y, color, scale) {
    const s = scale || 1;
    ctx.fillStyle = color;
    for (let i = 0; i < text.length; i++) {
      const g = FONT[text[i]];
      if (!g) continue;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        if (g[r][c] === '#') ctx.fillRect(x + (i * 4 + c) * s, y + r * s, s, s);
      }
    }
  }

  function drawPops(dt) {
    for (const p of pops) {
      if (!p.on) continue;
      p.life -= dt; p.y -= 14 * dt;
      if (p.life <= 0) { p.on = false; continue; }
      drawText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1, '#000000');
      drawText(p.text, Math.round(p.x), Math.round(p.y), p.color);
    }
  }

  // ---- event visuals: banner, screen flash, status badges, outage tint ----
  const banners = [];                        // queued top banners (max 4)
  const flash = { color: '#ffffff', life: 0 };

  function addPop(text, x, y, color, life) {
    for (const p of pops) {
      if (!p.on) { p.on = true; p.text = text; p.x = x; p.y = y; p.life = life || 1.0; p.color = color || '#ffd84a'; return; }
    }
  }

  // Turn the game's queued effects (G.fx) into pops, banners and flashes, then clear the queue.
  function consumeFx(G) {
    const q = G.fx;
    for (let i = 0; i < q.length; i++) {
      const e = q[i];
      if (e.t === 'pop') {
        let idx = -1;
        for (let j = 0; j < G.devs.length; j++) if (G.devs[j].id === e.id) { idx = j; break; }
        if (idx < 0) idx = e.slot;
        if (idx < 0 || idx >= G.desks) continue;
        const p = deskPos(idx);
        addPop(e.text, p.x + DESK_W / 2 - (e.text.length * 4 - 1) / 2, p.y - 30, e.color, 1.8);
      } else if (e.t === 'banner') {
        if (banners.length < 4) banners.push({ text: e.text, color: e.color, big: !!e.big, life: e.big ? 6 : 4 });
      } else if (e.t === 'party') {
        party.life = PARTY_SECONDS;
        for (const c of confetti) { c.x = Math.random() * W; c.y = -Math.random() * H; }
      } else if (e.t === 'flash') {
        flash.color = e.color; flash.life = 0.6;
      }
    }
    q.length = 0;
  }

  function drawBanner(dt) {
    if (!banners.length) return;
    const b = banners[0];
    b.life -= dt;
    if (b.life <= 0) { banners.shift(); return; }
    ctx.globalAlpha = Math.min(1, b.life / 0.6);
    if (b.big) { // large centered banner (monthly review): 3x text on a framed panel
      const s = 3;
      const w = b.text.length * 4 * s - s;
      const x = Math.round(W / 2 - w / 2 - 8), pw = w + 16, y = 4, ph = 5 * s + 14;
      ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(x, y, pw, ph);
      ctx.fillStyle = b.color;
      ctx.fillRect(x, y, pw, 2); ctx.fillRect(x, y + ph - 2, pw, 2);
      ctx.fillRect(x, y, 2, ph); ctx.fillRect(x + pw - 2, y, 2, ph);
      drawText(b.text, x + 8 + s, y + 7 + s, '#000000', s);
      drawText(b.text, x + 8, y + 7, '#ffffff', s);
    } else {
      const w = b.text.length * 4 - 1;
      const x = Math.round(W / 2 - w / 2 - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x, 0, w + 8, 10);
      ctx.fillStyle = b.color;           ctx.fillRect(x, 10, w + 8, 1);
      drawText(b.text, x + 4, 3, b.color);
    }
    ctx.globalAlpha = 1;
  }

  // Office party: sweeping colored light beams, a disco tint that changes color and falling confetti.
  let shelfHidden = false;
  const PARTY_SECONDS = 12;
  const party = { life: 0 };
  const PARTY_COLORS = ['#ff4fa3', '#4fd1ff', '#ffd84a', '#7dff6a', '#b47aff'];
  const confetti = [];
  for (let i = 0; i < 45; i++) confetti.push({ x: 0, y: 0, v: 20 + Math.random() * 30, c: PARTY_COLORS[i % 5] });
  function drawParty(dt) {
    if (party.life <= 0) return;
    party.life -= dt;
    const fade = Math.min(1, party.life / 1.5);
    const t = PARTY_SECONDS - party.life;
    ctx.globalAlpha = 0.12 * fade; // floor tint changes color 4 times a second
    ctx.fillStyle = PARTY_COLORS[Math.floor(t * 4) % 5]; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.16 * fade; // 3 beams from the ceiling, swinging left and right
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.2 + 0.3 * i) + Math.sin(t * 2 + i * 2) * 50;
      ctx.fillStyle = PARTY_COLORS[(i * 2 + Math.floor(t * 2)) % 5];
      ctx.beginPath(); ctx.moveTo(cx - 3, 0); ctx.lineTo(cx + 3, 0);
      ctx.lineTo(cx + 40 + Math.sin(t * 3 + i) * 20, H); ctx.lineTo(cx - 40 + Math.sin(t * 3 + i) * 20, H); ctx.fill();
    }
    ctx.globalAlpha = fade;
    for (const c of confetti) {
      c.y += c.v * dt;
      if (c.y > H) { c.y = -2; c.x = Math.random() * W; }
      ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x + Math.sin(c.y / 9) * 3), Math.round(c.y), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawFlash(dt) {
    if (flash.life <= 0) return;
    flash.life -= dt;
    ctx.globalAlpha = Math.max(0, Math.min(0.28, flash.life * 0.5));
    ctx.fillStyle = flash.color; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  // Small badges in the top-right corner for effects that last a while.
  let badgeX = 0;
  function badge(glyph, bg, num) {
    const t = String(num);
    const w = 5 + 1 + t.length * 4;
    badgeX -= w;
    ctx.fillStyle = bg; ctx.fillRect(badgeX, 1, 5, 7);
    drawText(glyph, badgeX + 1, 2, '#ffffff');
    drawText(t, badgeX + 6, 2, '#ffffff');
    badgeX -= 3;
  }
  function drawStatus(G) {
    badgeX = W - 3;
    if (G.outage > 0) badge('!', '#c0392b', G.outage);
    if (G.priceSpike.days > 0) badge('$', G.priceSpike.mult < 1 ? '#2e9e45' : '#d68910', G.priceSpike.days); // green = token sale
    if (G.market.days > 0) badge(G.market.mult > 1 ? '+' : '-', G.market.mult > 1 ? '#2e9e45' : '#c0392b', G.market.days);
  }

  return {
    init: function (canvas) {
      canvas.width = W; canvas.height = H;
      ctx = canvas.getContext('2d');
    },
    draw: function (G, nowMs) {
      if (!ctx) return;
      const dt = lastT ? Math.min(0.5, (nowMs - lastT) / 1000) : 0.1;
      lastT = nowMs; frame++;
      consumeFx(G);
      drawBackground();
      drawBrand(G.brand);
      drawShelf();
      for (let i = 0; i < G.desks; i++) drawDesk(i, G.devs[i]);
      if (G.outage > 0) { ctx.fillStyle = 'rgba(8,8,40,0.32)'; ctx.fillRect(0, 0, W, H); }
      syncGhosts(G.ghosts);
      drawGhosts(dt);
      drawPops(dt);
      drawStatus(G);
      drawParty(dt);
      drawBanner(dt);
      // the HTML showcase sits above the canvas: hide it while a big centered banner is shown
      const hide = banners.length > 0 && banners[0].big;
      if (hide !== shelfHidden) { shelfHidden = hide; document.getElementById('shelf').style.visibility = hide ? 'hidden' : 'visible'; }
      drawFlash(dt);
    },
    addPop: addPop,
    drawCoin: function (canvas) {
      canvas.width = 14; canvas.height = 13;
      const c = canvas.getContext('2d');
      const pal = { Y: '#ffd84a', O: '#c98a1a' };
      for (let r = 0; r < COIN.length; r++) for (let q = 0; q < COIN[r].length; q++) {
        const k = COIN[r][q];
        if (k === '.') continue;
        c.fillStyle = pal[k]; c.fillRect(q, r, 1, 1);
      }
    },
  };
})();
