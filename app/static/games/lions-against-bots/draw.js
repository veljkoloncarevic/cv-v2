/* Lions Against Bots: the picture. Everything is drawn at 640 x 360 and scaled up with hard pixels. */
'use strict';
const Draw = (() => {
  const W = 640, H = 360, WALL = 200, FLOOR = 222, V = 1;
  const img = {}, white = {}; let atlas = null, floors = [];
  const load = (k, src) => new Promise(done => { const i = new Image(); i.onload = () => { img[k] = i; done(); }; i.onerror = () => done(); i.src = src; });
  let STRIPS = [], level = null;
  const base = n => /^...\dm$/.test(n) ? n.slice(0, -1) : n;         // 'gym2m' is gym2 seen in a mirror
  async function ready() {
    atlas = await (await fetch(`art/atlas.json?v=${V}`)).json();
    await load('atlas', `art/atlas.png?v=${V}`);
    const c = document.createElement('canvas'); c.width = img.atlas.width; c.height = img.atlas.height; const x = c.getContext('2d'); x.drawImage(img.atlas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); white.atlas = c;
  }
  async function use(l) {                                         // fetch one level's scenery, and paint its floor
    await Promise.all([...new Set(l.strips.map(base))].filter(s => !img[s]).map(s => load(s, `art/${s}.webp?v=${V}`)));
    level = l; STRIPS = l.strips; floors = STRIPS.map((_, i) => floor(i, l.floors[i]));
  }
  function rng(s) { return () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; }; }
  function floor(i, code = 't') {                                            // the ground under each strip: planks, stone, tarmac, concrete, bridge deck
    const c = document.createElement('canvas'), x = c.getContext('2d'), r = rng(i * 77 + 5), area = 'wstcd'.indexOf(code); c.width = W; c.height = H - WALL;
    const box = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, Math.ceil(w), Math.ceil(h)); }, h = c.height;
    const NEW = { i: ['#8f9bab', '#7f8b9b', '#5d6878', 34], b: ['#2c2f38', '#33363f', '#1d1f26', 52], r: ['#7a1f2c', '#842534', '#521420', 999], y: ['#9fc6de', '#b2d6ea', '#7ba6c2', 74], k: ['#4c4a5c', '#565468', '#2c2a38', 46], p: ['#7a5231', '#875d3a', '#4e331d', 30], m: ['#343a52', '#3e4562', '#20243a', 64], a: ['#4b5568', '#525d72', '#3b4455', 999] }, SOFT = { g: ['#2f4a38', '#3c5c44', '#22362a'], e: ['#5d4a38', '#6d5843', '#40321f'], n: ['#b9c8dc', '#d6e2f0', '#8fa2bc'] };
    if (NEW[code]) {
      const [c1, c2, line, size] = NEW[code]; box(c1, 0, 0, W, h); let y = 0, k = 0;
      while (y < h) { const t = 10 + k * 3; if (size < 999) { for (let a = -(k % 2) * size / 2; a < W; a += size) { if (r() < 0.45) box(c2, a, y, size, t); box(line, a, y, 1, t); } box(line, 0, y, W, 1); } y += t; k++; }
      for (let n = 0; n < 1100; n++) box(r() < 0.5 ? '#ffffff12' : '#0000001c', r() * W, r() * h, 1 + r() * 3, 1);
      if (code === 'r') { box('#d8a93a', 0, 6, W, 3); box('#d8a93a', 0, h - 12, W, 3); } if (code === 'y') for (let n = 0; n < 26; n++) { const a = r() * W, b = r() * h; for (let q = 0; q < 12; q++) box('#ffffff70', a + q * 2, b - q, 2, 1); }
      if (code === 'i' || code === 'm') for (let n = 0; n < 5; n++) { x.fillStyle = '#ffffff10'; const a = r() * W; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 46, 0); x.lineTo(a + 10, h); x.lineTo(a - 50, h); x.fill(); }
    } else if (SOFT[code]) {
      const C = SOFT[code]; box(C[0], 0, 0, W, h); for (let n = 0; n < 1500; n++) box(C[1 + (r() * 2 | 0)] + '90', r() * W, r() * h, 2 + r() * 7, 1 + r()); box(C[2], 0, 0, W, 5);
      for (let n = 0; n < 60; n++) { const a = r() * W, b = 8 + r() * (h - 14); if (code === 'n') box('#ffffffb0', a, b, 5 + r() * 12, 2); else { box(C[1], a, b - 4, 1, 5); box(C[1], a + 2, b - 6, 1, 7); box(C[1], a + 4, b - 3, 1, 4); } }
      for (let n = 0; n < 9; n++) { const a = r() * W, b = 14 + r() * (h - 24); box('#00000050', a - 1, b + 3, 12, 3); box('#7c8190', a, b, 10, 4); box('#a3a8b6', a + 1, b, 6, 1); }
    } else if (area === 0) { let y = 0, k = 0; while (y < h) { const t = 9 + k * 2.2; for (let a = -r() * 90; a < W;) { const w = 70 + r() * 90; box(['#5a3820', '#63402a', '#523219', '#6b4630'][r() * 4 | 0], a, y, w, t); box('#3a2212', a, y, 1, t); for (let n = 0; n < 3; n++) box('#00000018', a + r() * w * 0.6, y + 2 + r() * (t - 4), w * 0.3, 1); a += w; } box('#3a2212', 0, y, W, 1); box('#ffffff10', 0, y + 1, W, 1); y += t; k++; } }
    else if (area === 1) { let y = 0, k = 0; while (y < h) { const t = 12 + k * 3; for (let a = -r() * 40; a < W;) { const w = t * (1.3 + r() * 1.3); box(['#5f6270', '#686b7a', '#565967', '#70727f'][r() * 4 | 0], a, y, w, t); box('#3b3d49', a, y, 2, t); box('#ffffff16', a + 2, y + 2, w - 4, 1); a += w; } box('#3b3d49', 0, y, W, 2); y += t; k++; } }
    else {
      const base = ['#3a3d4c', '#4b4e5b', '#3f4250'][area - 2]; box(base, 0, 0, W, h);
      for (let n = 0; n < 2600; n++) box(r() < 0.5 ? '#ffffff0c' : '#00000018', r() * W, r() * h, 1 + r() * 2, 1);
      box('#767988', 0, 0, W, 9); box('#5a5d6b', 0, 9, W, 4); box('#23252f', 0, 13, W, 2); for (let a = 0; a < W; a += 40) box('#5a5d6b', a, 0, 1, 9);
      if (area === 2) for (let a = 20; a < W; a += 128) box('#c9c6b4', a, 92, 66, 5);
      if (area === 3) { for (let a = 0; a < W; a += 90) { box('#383b47', a, 15, 1, h); } for (let n = 0; n < 5; n++) { x.fillStyle = '#20222c90'; x.beginPath(); x.ellipse(r() * W, 30 + r() * 110, 14 + r() * 26, 4 + r() * 5, 0, 0, 7); x.fill(); } box('#d8b53a', 0, 150, W, 4); }
      if (area === 4) for (let a = 0; a < W; a += 106) { box('#22242d', a, 15, 5, h); box('#6c7080', a + 5, 15, 2, h); for (let b = 24; b < h; b += 22) box('#8a8d9b', a + 12, b, 3, 3); }
      for (let n = 0; n < 4; n++) { let a = r() * W, b = 20 + r() * 110; for (let k = 0; k < 14; k++) { box('#1c1e28', a, b, 4, 1); a += 3; b += r() * 3 - 1.5; } }
    }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0000'); g.addColorStop(1, '#00000060'); x.fillStyle = g; x.fillRect(0, 0, W, h);
    return c;
  }

  let flares = [], parts = [], rings = [], words = [], beams = [], ghosts = [];
  const reset = () => { flares = []; parts = []; rings = []; words = []; beams = []; ghosts = []; };
  const spark = (x, y, n, cols, sp = 3, life = 22, grav = 0.16, size = 3) => { for (let i = 0; i < n && parts.length < 500; i++) { const a = Math.random() * 6.3, v = sp * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.4, t: 0, life: life * (0.6 + Math.random() * 0.7), c: cols[Math.random() * cols.length | 0], g: grav, s: 1 + Math.random() * size }); } };
  const sy = (z, y = 0) => FLOOR + z - y;
  function event(e, g) {
    const y = sy(e.z || 0, e.y || 0);
    if (e.t === 'hit') { rings.push({ x: e.x, y, t: 0, star: e.big ? 26 : 16 }); spark(e.x, y, e.big ? 12 : 6, ['#fff', '#ffe14a', '#7df0ff'], e.big ? 4.5 : 3); }
    if (e.t === 'break') { spark(e.x, sy(e.z, e.y + 50), 'konobar gymbot vend vamp dean manager antenna krem mech cole'.includes(e.kind) ? 90 : e.kind === 'brute' ? 40 : 24, ['#9aa3b5', '#59627a', '#dfe6f2', '#38e8ff', '#ff9d2e'], 5, 40, 0.24, 5); rings.push({ x: e.x, y: sy(e.z, e.y + 46), t: 0, blast: 44 }); }
    if (e.t === 'ouch') spark(e.x, sy(e.z, e.y), 7, ['#ff4d4d', '#fff'], 3);
    if (e.t === 'smash') spark(e.x, sy(e.z, 20), 22, e.kind === 'gas' ? ['#e23b30', '#ffb02e'] : ['#9a6536', '#6e4322', '#c98d55'], 4, 34, 0.25, 5);
    if (e.t === 'boom') { rings.push({ x: e.x, y: sy(e.z, 20), t: 0, blast: e.radius }); spark(e.x, sy(e.z, 30), e.gas ? 40 : 110, ['#fff3b0', '#ffb02e', '#ff6a1f', '#e0301e', '#5b2a2a'], e.gas ? 6 : 8.5, 50, 0.1, 7); }
    if (e.t === 'blink') { ghosts.push({ x: e.x, z: e.z, t: 0 }); for (const a of [e.x, e.x2]) spark(a, sy(e.z, 60), 26, ['#b98cff', '#6d4cff', '#fff'], 3.5, 30, -0.05); }
    if (e.t === 'land') spark(e.x, sy(e.z), 7, ['#a7a9b5', '#7b7e8c'], 2, 18, 0.05);
    if (e.t === 'pick') words.push({ x: e.x, y: sy(e.z, 50), t: 0, s: e.kind === 'cash' ? '+15' : 'YUM!' });
    if (e.t === 'beam') beams.push({ slot: e.slot, t: 0 });
    if (e.t === 'zapped') { const n = e.big ? 34 : 18, yy = sy(e.z, e.y); flares.push({ x: e.x, y: yy, t: 0, r: e.big ? 74 : 46 }); for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * 2.6, v = (2 + Math.random() * 5) * (e.big ? 1.3 : 1); parts.push({ x: e.x, y: yy, vx: -e.dir * Math.cos(a) * v * (Math.random() < 0.3 ? -0.8 : 1), vy: Math.sin(a) * v, t: 0, life: 14 + Math.random() * 20, c: ['#fff', '#ffd0c8', '#ff5a48', '#ff1f2e', '#ffb02e'][Math.random() * 5 | 0], g: 0.12, s: 1 + Math.random() * 2.4 }); } }
    if (e.t === 'clang') spark(e.x, y, 9, ['#fff', '#cfe2ff', '#ffe14a'], 4, 16); if (e.t === 'open') words.push({ x: e.x, y: sy(e.z, 150), t: 0, s: 'NOW!' });
    if (e.t === 'legs') { rings.push({ x: e.x, y: sy(e.z, 24), t: 0, star: 30 }); if (Math.random() < 0.4) words.push({ x: e.x, y: sy(e.z, 60), t: 0, s: 'WEAK LEGS!' }); } if (e.t === 'drain') words.push({ x: e.x, y: sy(e.z, 150), t: 0, s: 'SLURP!' });
    if (e.t === 'slam') { rings.push({ x: e.x, y: sy(e.z), t: 0, blast: e.radius }); spark(e.x, sy(e.z), 40, ['#a7a9b5', '#ffe14a', '#7b7e8c'], 6, 30, 0.2, 5); }
    if (e.t === 'vanish') for (const a of [e.x, e.x2]) spark(a, sy(e.z, 60), 24, ['#3a1030', '#b02040', '#6d4c8f'], 3.5, 30, -0.03); if (e.t === 'drop') spark(e.x, sy(e.z), 12, ['#fff', '#a7a9b5', '#cfe2ff'], 3.5, 22);
    if (e.t === 'slip') words.push({ x: e.x, y: sy(e.z, 120), t: 0, s: 'OOPS!' });
  }
  const WHO = ['h', 'v', 'l'], KIND = { grunt: 'g', brute: 't', drone: 'd', konobar: 'b' };
  const pre = k => KIND[k] || k, tall = k => atlas.frames[pre(k) + '_base']?.h || 120, wide = k => atlas.frames[pre(k) + '_base']?.w || 60;
  const has = n => !!atlas.frames[n];
  function sprite(x, name, px, py, face = 1, { scale = 1, rot = 0, flash = 0, alpha = 1, stretch = 1 } = {}) {
    const f = atlas.frames[name]; if (!f) return; x.save(); x.translate(Math.round(px), Math.round(py)); x.scale(face * scale, scale * stretch); if (rot) { x.translate(0, -50); x.rotate(rot); x.translate(0, 50); } x.globalAlpha = alpha;
    x.drawImage(flash ? white.atlas : img.atlas, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h); x.restore();
  }
  const shadow = (x, px, py, w, a = 0.4) => { x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.ellipse(Math.round(px), Math.round(py), w, w * 0.24, 0, 0, 7); x.fill(); };
  function text(x, s, px, py, col = '#fff', size = 12, align = 'center') { x.font = `900 ${size}px "Arial Black", Arial, sans-serif`; x.textAlign = align; x.lineJoin = 'round'; x.lineWidth = Math.max(3, size / 4); x.strokeStyle = '#000'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); }
  const WALK = ['walk1', 'pass', 'walk2', 'pass'];
  const COLS = ['#ff5b5b', '#5db8ff', '#8fe04f'];

  function hero(x, g, p, t) {
    if (p.state === 'out' || p.state === 'dead') return; const c = WHO[p.slot], px = p.x - g.cam, py = sy(p.z); let f = 'base', o = {}, y = p.y;
    const h = p.hero;
    if (p.state === 'idle') { f = p.moving && g.mode === 'play' ? WALK[Math.floor(p.walk / 8) % 4] : 'base'; if (!p.moving) o.stretch = 1 + Math.sin(t / 15 + p.slot) * 0.008; if (g.cheer > 0 && p.slot === 2) f = 'ult'; }
    else if (p.state === 'atk') f = p.t < h.wind - 1 ? 'wind' : p.t < h.wind + 10 ? 'hit' : 'base';
    else if (p.state === 'hurt') f = 'hurt'; else if (p.state === 'fall') f = 'walk2'; else if (p.state === 'down') f = 'down'; else if (p.state === 'fly') { f = 'hurt'; o.rot = -0.5 - p.t * 0.02; }
    else if (p.state === 'spec') { f = 'spec'; if (p.slot === 0) { if (p.t > 5 && p.t < 12) return; o.alpha = p.t < 6 ? 1 - p.t / 8 : Math.min(1, (p.t - 10) / 6); } if (p.slot === 2) y += Math.sin(Math.min(1, p.t / 9) * 3.14) * 16; }
    else if (p.state === 'ult') { f = p.slot === 2 && p.t > 24 ? 'hit' : 'ult'; if (p.slot === 0) x.translate((Math.random() * 2 - 1) | 0, 0); }
    if (p.inv > 0 && p.state !== 'ult' && p.state !== 'spec' && Math.floor(t / 4) % 2) o.alpha = 0.45;
    o.scale = p.big > 0 ? 1.24 : 1; shadow(x, px, py, p.state === 'down' ? 46 : 30);
    if (p.meter >= 100 && p.state !== 'ult') { x.strokeStyle = Math.floor(t / 8) % 2 ? '#fff' : '#ffe14a'; x.lineWidth = 2; x.beginPath(); x.ellipse(px, py, 36, 9, 0, 0, 7); x.stroke(); }
    sprite(x, `${c}_${f}`, px, py - y, p.face, o);
    if (p.slot === 1 && p.state === 'ult' && p.t > 12 && p.t < 92) { x.strokeStyle = '#ffffffb0'; x.lineWidth = 4; const a = p.t * 0.5; x.beginPath(); x.ellipse(px, py - 62, 112, 26, 0, a, a + 2.2); x.stroke(); x.strokeStyle = '#7fd0ff90'; x.beginPath(); x.ellipse(px, py - 62, 120, 30, 0, a + 3.1, a + 5.2); x.stroke(); }
    if (p.slot === 0 && p.state === 'ult' && p.t < 26) { const r = p.t * 0.9; glow(x, px + p.face * 66, py - 74, r + 14, '90,170,255'); x.fillStyle = '#dff4ff'; x.beginPath(); x.arc(px + p.face * 66, py - 74, r * 0.4, 0, 7); x.fill(); }
    if (g.alive().length > 1 && p.y < 30) { const k = py - y - (o.scale > 1 ? 170 : p.slot === 1 ? 152 : 140); x.fillStyle = '#000'; x.beginPath(); x.moveTo(px - 9, k - 2); x.lineTo(px + 9, k - 2); x.lineTo(px, k + 10); x.fill(); x.fillStyle = COLS[p.slot]; x.beginPath(); x.moveTo(px - 6, k); x.lineTo(px + 6, k); x.lineTo(px, k + 7); x.fill(); text(x, String(p.slot + 1), px, k - 5, '#fff', 12); }
  }
  function bot(x, g, e, t) {
    const c = pre(e.kind), px = e.x - g.cam, py = sy(e.z), b = e.def, high = tall(e.kind), H = n => has(`${c}_${n}`); let f = 'base', o = { flash: b.boss ? e.flash > 4 && t % 18 < 3 : e.flash > 3 }, lift = 0;
    if (e.state === 'dead' && b.boss) { f = H('tired') ? 'tired' : 'base'; o.flash = 0; if (!H('tired')) o.rot = -1.2; glow(x, px, py - 60, 60, '255,120,50', 0.35); }
    else if (e.state === 'dead') { if (Math.floor(e.t / 3) % 2) return; f = H('down') ? 'down' : H('hurt') ? 'hurt' : 'base'; if (!H('down') && !b.fly) o.rot = -Math.min(1.45, e.t * 0.12); o.alpha = 1 - e.t / 44; }
    else if (e.state === 'walk') { const list = H('walk2') ? ['walk1', H('pass') ? 'pass' : 'base', 'walk2', H('pass') ? 'pass' : 'base'] : H('walk1') ? ['walk1', 'base'] : ['base']; f = e.moving || b.fly ? list[Math.floor((b.fly ? t / 1.1 : e.walk) / (b.fly ? 7 : 11)) % list.length] : 'base'; if (e.moving && !H('walk2') && !b.fly) { lift = Math.abs(Math.sin(e.walk / 7)) * 3; o.rot = Math.sin(e.walk / 7) * 0.03; } }
    else if (e.state === 'wind') f = e.move === 'rush' && H('rush') ? 'rush' : 'wind'; else if (e.state === 'hit') f = H('hit') ? 'hit' : 'base';
    else if (e.state === 'hurt' || e.state === 'fly') { f = 'hurt'; if (e.state === 'fly') o.rot = -0.7; else if (!H('hurt')) o.rot = -0.18; }
    else if (e.state === 'down') { f = 'down'; if (!H('down')) { o.rot = -1.45; lift = -34; } } else if (e.state === 'rush') f = H('rush') ? 'rush' : H('walk1') && Math.floor(e.t / 5) % 2 ? 'walk1' : 'hit'; else if (['call', 'tired'].includes(e.state)) { f = e.state; if (!H(f)) { if (f === 'tired') o.rot = -0.1 + Math.sin(t / 12) * 0.05; f = f === 'call' && H('wind') ? 'wind' : 'base'; } }
    if (!H(f)) f = 'base'; if (e.state === 'wind' && !H('wind')) o.rot = -0.14;
    const shake = e.state === 'wind' ? (e.t % 4 < 2 ? 1 : -1) : 0;
    shadow(x, px, py, b.fly ? 16 : Math.min(70, Math.max(26, wide(e.kind) * 0.42)), b.fly ? 0.28 : 0.4);
    if (e.state === 'rise') { const up = Math.min(1, e.t / 44); x.save(); x.beginPath(); x.rect(px - 90, 0, 180, py + 3); x.clip(); sprite(x, `${c}_base`, px + shake, py + high * (1 - up), e.face, o); x.restore(); x.fillStyle = '#3a2c1e'; for (let i = -4; i <= 4; i++) x.fillRect(px + i * 7 - 4, py - 3 + Math.abs(i), 9, 6); if (e.t % 4 === 0) spark(e.x, py, 3, ['#6b5238', '#3a2c1e', '#8a6c4a'], 3, 22, 0.2); return; }
    if (e.guarded) { glow(x, px, py - 70, 84, '200,90,255', 0.5); x.strokeStyle = `rgba(230,190,255,${0.6 + Math.sin(t / 5) * 0.3})`; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py - 68, 54, 84, 0, 0, 7); x.stroke(); }
    sprite(x, `${c}_${f}`, px + shake, py - e.y - lift, e.face, o);
    if (e.state === 'wind') text(x, '!', px, Math.max(66, py - e.y - high - 8), e.t % 8 < 4 ? '#ffe14a' : '#fff', 26);
    if (e.state === 'wind' && e.move === 'slam') { x.strokeStyle = e.t % 8 < 4 ? '#ffe14a' : '#ff6a1f'; x.lineWidth = 3; x.beginPath(); x.ellipse(px + e.face * 40, py, 130, 74, 0, 0, 7); x.stroke(); }
    if (e.state === 'tired') for (let i = 0; i < 3; i++) { const a = t / 9 + i * 2.1; text(x, '*', px + Math.cos(a) * 26, Math.max(60, py - high + 16) + Math.sin(a) * 7, '#ffe14a', 18); }
    if (!b.boss && e.hp < e.max && e.state !== 'dead') { const w = b.heavy ? 50 : 32, k = py - e.y - high - 4; x.fillStyle = '#000'; x.fillRect(px - w / 2 - 1 | 0, k - 1 | 0, w + 2, 6); x.fillStyle = '#fff'; x.fillRect(px - w / 2 | 0, k | 0, Math.max(1, w * e.hp / e.max), 4); }
  }
  function glow(x, px, py, r, rgb, a = 0.55) { const q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); }
  function thing(x, g, o) {
    const px = Math.round(o.x - g.cam + (o.shake ? (o.shake % 4 < 2 ? 2 : -2) : 0)), py = Math.round(sy(o.z)), b = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(px + a, py + d, w, h); };
    shadow(x, px, py, 26);
    if (o.kind === 'crate') { b('#14100c', -23, -45, 46, 46); b('#b0783f', -21, -43, 42, 42); b('#8a5a2b', -21, -30, 42, 3); b('#8a5a2b', -21, -16, 42, 3); b('#d09a5c', -21, -43, 42, 4); b('#6e4420', -21, -5, 42, 4); b('#d09a5c', -21, -43, 5, 42); b('#6e4420', 16, -43, 5, 42); for (let i = 0; i < 10; i++) b('#d09a5c', -15 + i * 3, -38 + i * 3, 4, 4); }
    else if (o.kind === 'table') { b('#14100c', -32, -36, 64, 7); b('#2b180c', -25, -30, 6, 30); b('#2b180c', 19, -30, 6, 30); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) b((i + j) % 2 ? '#e9e4dc' : '#c9303a', -30 + i * 5, -38 + j * 5, 5, 5); b('#3c7a3a', -12, -54, 6, 16); b('#3c7a3a', -11, -60, 4, 7); b('#e9e4dc', 6, -43, 12, 5); b('#c98d55', 8, -46, 8, 4); }
    else if (o.kind === 'plates') { ['#c9303a', '#2f6fd0', '#e0b02e'].forEach((c, i) => { b('#101218', -22 + i * 3, -13 - i * 12, 44 - i * 6, 13); b(c, -20 + i * 3, -11 - i * 12, 40 - i * 6, 9); b('#ffffff50', -20 + i * 3, -11 - i * 12, 40 - i * 6, 2); }); b('#d9dde8', -3, -46, 6, 12); }
    else if (o.kind === 'bin') { b('#101218', -17, -44, 34, 45); b('#3f7d57', -15, -38, 30, 37); b('#5fa578', -12, -38, 5, 37); b('#2c5a3e', 8, -38, 7, 37); b('#56606f', -17, -44, 34, 7); b('#8a94a6', -17, -44, 34, 2); }
    else if (o.kind === 'tomb') { b('#15161f', -20, -50, 40, 51); b('#15161f', -14, -56, 28, 8); b('#8a90a2', -18, -48, 36, 47); b('#8a90a2', -12, -54, 24, 7); b('#b2b8c8', -18, -48, 5, 47); b('#5f6577', 12, -48, 6, 47); b('#4a4f60', -3, -44, 6, 24); b('#4a4f60', -9, -38, 18, 6); b('#4c7a50', -18, -6, 36, 5); }
    else if (o.kind === 'desk') { b('#101218', -32, -34, 64, 34); b('#8d95a8', -30, -32, 60, 7); b('#5d6577', -30, -25, 22, 24); b('#5d6577', 12, -25, 18, 24); b('#101218', -14, -58, 28, 24); b('#3fd07a', -11, -55, 22, 17); b('#1d6b3d', -8, -50, 14, 2); b('#1d6b3d', -8, -45, 10, 2); b('#d23a2e', 18, -39, 10, 6); }
    else if (o.kind === 'log') { b('#1a100a', -30, -25, 60, 26); b('#7a5030', -28, -23, 50, 22); b('#9a6b42', -28, -23, 50, 5); b('#4f321c', -28, -7, 50, 4); b('#d9b382', 16, -23, 12, 22); b('#a87a4a', 19, -18, 6, 12); b('#eef4fb', -26, -25, 40, 4); }
    else if (o.kind === 'rock') { b('#14161e', -24, -26, 48, 27); b('#14161e', -14, -36, 28, 12); b('#7b8292', -22, -24, 44, 23); b('#7b8292', -12, -34, 24, 12); b('#a5acbb', -12, -34, 18, 4); b('#565c6b', 8, -24, 14, 23); b('#eef4fb', -10, -36, 18, 4); }
    else if (o.kind === 'camera') { b('#0b0c12', -3, -34, 6, 34); b('#0b0c12', -18, -6, 36, 7); b('#4a5068', -16, -4, 32, 3); b('#0b0c12', -22, -58, 42, 26); b('#3d435a', -20, -56, 38, 22); b('#6b7390', -20, -56, 38, 4); b('#0b0c12', 18, -52, 12, 14); b('#8fd6ff', 22, -49, 6, 8); b('#ff4d4d', -16, -49, 5, 5); }
    else { const gas = o.kind === 'gas', A = gas ? ['#d23a2e', '#8f1f19', '#f2766b'] : ['#8a5a2b', '#5c3a1a', '#b98046']; b('#14100c', -17, -47, 34, 48); b(A[0], -15, -45, 30, 44); b(A[2], -11, -45, 6, 44); b(A[1], 8, -45, 7, 44); b('#2a2a30', -16, -34, 32, 3); b('#2a2a30', -16, -14, 32, 3); if (gas) { b('#ffe14a', -6, -29, 12, 12); b('#14100c', -1, -27, 3, 5); b('#14100c', -1, -21, 3, 2); } }
  }
  function item(x, g, d, t) {
    const px = Math.round(d.x - g.cam), py = Math.round(sy(d.z) - d.y - 4 + Math.sin(t / 9 + d.x) * 2), b = (c, a, e, w, h) => { x.fillStyle = c; x.fillRect(px + a, py + e, w, h); }; shadow(x, px, sy(d.z), 13); glow(x, px, py - 8, 26, '255,240,170', 0.4);
    if (d.kind === 'cash') { b('#000', -13, -14, 26, 15); b('#4f9e58', -12, -13, 24, 13); b('#c9f0c0', -4, -11, 8, 9); b('#2c6b35', -12, -13, 24, 2); }
    else if (d.kind === 'burek') { b('#000', -15, -12, 30, 12); b('#e0a345', -14, -11, 28, 10); b('#f6cd7d', -12, -11, 24, 3); b('#a86a22', -14, -4, 28, 3); b('#f6cd7d', -3, -7, 6, 3); }
    else { b('#000', -17, -6, 34, 7); b('#eef', -16, -5, 32, 5); for (let i = 0; i < 4; i++) { b('#000', -13 + i * 7, -13, 7, 9); b('#8a4a26', -12 + i * 7, -12, 5, 7); b('#c07a48', -12 + i * 7, -12, 5, 2); } }
  }
  function scene(x, g, t) {
    x.save(); x.imageSmoothingEnabled = false; const cam = Math.round(g.cam); g = Object.assign(Object.create(g), { cam });
    if (g.shake > 0) x.translate(Math.round((Math.random() - 0.5) * Math.min(10, g.shake * 0.6)), Math.round((Math.random() - 0.5) * Math.min(8, g.shake * 0.5)));
    x.fillStyle = '#05060c'; x.fillRect(-9, -9, W + 18, H + 18);
    for (let i = Math.floor(cam / W); i <= Math.floor((cam + W) / W) && i < STRIPS.length; i++) { const px = i * W - cam, s = img[base(STRIPS[i])]; if (s) { if (STRIPS[i] !== base(STRIPS[i])) { x.save(); x.translate(px + W, 0); x.scale(-1, 1); x.drawImage(s, 0, 0, W, WALL + 2); x.restore(); } else x.drawImage(s, px, 0, W, WALL + 2); } if (floors[i]) x.drawImage(floors[i], px, WALL); }
    for (let i = 1; i < STRIPS.length; i++) { const px = i * W - cam; if (px < -40 || px > W + 40) continue; post(x, px, i); }
    place(x, g, cam, t);
    for (const q of g.pools) { const px = q.x - cam, py = sy(q.z), w = 26 * Math.min(1, q.t / 6); x.fillStyle = q.fire ? '#3a1c10' : '#d9962a'; x.globalAlpha = Math.min(1, (420 - q.t) / 60); x.beginPath(); x.ellipse(px, py, w, 7, 0, 0, 7); x.fill(); x.fillStyle = q.fire ? '#7a3010' : '#ffe2a0'; x.beginPath(); x.ellipse(px - 5, py - 2, w * 0.5, 2, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    const list = [...g.things.filter(o => !o.gone).map(o => [o.z, () => thing(x, g, o), o.x]), ...g.drops.map(o => [o.z, () => item(x, g, o, t), o.x]), ...g.bots.map(e => [e.z, () => bot(x, g, e, t), e.x]), ...g.players.filter(Boolean).map(p => [p.z + 0.5, () => { x.save(); hero(x, g, p, t); x.restore(); }, p.x]), ...g.pools.filter(q => q.fire).map(q => [q.z + 1, () => fire(x, q.x - cam, sy(q.z), t + q.x), q.x]), ...g.shots.map(s => [s.z + 1, () => shot(x, g, s, t), s.x]), ...g.falls.map(f => [f.z + 2, () => falling(x, g, f), f.x]), ...g.runners.map(u => [u.z + 1, () => runner(x, g, u, t), cam + 300])];
    list.filter(l => l[2] > cam - 140 && l[2] < cam + W + 140).sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
    for (const o of ghosts) { o.t++; sprite(x, 'h_spec', o.x - cam, sy(o.z), 1, { flash: 1, alpha: Math.max(0, 0.6 - o.t / 30) }); } ghosts = ghosts.filter(o => o.t < 18);
    for (const b of beams) beam(x, g, b); beams = beams.filter(b => b.t < 60);
    for (const r of rings) { r.t++; const px = r.x - cam; if (r.star) { const s = r.star * (1 - r.t / 11); x.fillStyle = r.t < 4 ? '#fff' : '#ffe14a'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + r.x, l = s * (i % 2 ? 0.6 : 1.2); x.beginPath(); x.moveTo(px + Math.cos(a) * l, r.y + Math.sin(a) * l); x.lineTo(px + Math.cos(a + 1.57) * 4, r.y + Math.sin(a + 1.57) * 4); x.lineTo(px - Math.cos(a + 1.57) * 4, r.y - Math.sin(a + 1.57) * 4); x.fill(); } } else { const k = r.t / 22; glow(x, px, r.y, r.blast * 1.2, '255,150,60', Math.max(0, (r.blast > 90 ? 0.75 : 0.4) - k * 0.9)); x.strokeStyle = `rgba(255,240,180,${1 - k})`; x.lineWidth = Math.max(1, 12 * (1 - k)); x.beginPath(); x.ellipse(px, r.y, r.blast * (0.3 + k), r.blast * (0.3 + k) * 0.5, 0, 0, 7); x.stroke(); } }
    rings = rings.filter(r => r.t < (r.star ? 10 : 21));
    for (const f of flares) { f.t++; const k = 1 - f.t / 12, px = f.x - cam; glow(x, px, f.y, f.r, '255,60,50', 0.85 * k); glow(x, px, f.y, f.r * 0.45, '255,255,255', k); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(255,190,180,${k * 0.8})`; x.fillRect(px - f.r * 1.3 * k, f.y - 1, f.r * 2.6 * k, 3); x.fillRect(px - 1, f.y - f.r * 0.7 * k, 3, f.r * 1.4 * k); x.restore(); } flares = flares.filter(f => f.t < 12);
    for (const p of parts) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.97; x.fillStyle = p.c; const s = Math.ceil(p.s * (1 - p.t / p.life * 0.6)); x.fillRect(Math.round(p.x - cam), Math.round(p.y), s, s); } parts = parts.filter(p => p.t < p.life);
    for (const w of words) { w.t++; text(x, w.s, w.x - cam, w.y - w.t * 0.7, '#ffe14a', 15); } words = words.filter(w => w.t < 45);
    air(x, g, cam, t); x.restore();
    if (g.go > 0 && !g.locked && Math.floor(t / 14) % 2 === 0) { text(x, 'GO', W - 78, 92, '#ffe14a', 30); x.fillStyle = '#000'; arrow(x, W - 30, 82, 21); x.fillStyle = '#ffe14a'; arrow(x, W - 30, 82, 16); }
  }
  const arrow = (x, a, b, s) => { x.beginPath(); x.moveTo(a - s, b - s * 0.45); x.lineTo(a, b - s * 0.45); x.lineTo(a, b - s); x.lineTo(a + s, b); x.lineTo(a, b + s); x.lineTo(a, b + s * 0.45); x.lineTo(a - s, b + s * 0.45); x.fill(); };
  function post(x, px, i) {                                      // hides the joint between two pieces of scenery
    const b = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(px + a, d, w, h); };
    const code = level.posts[i - 1];
    if (code === 's' || code === 'o') { const C = code === 's' ? ['#15161f', '#6d7285', '#9298aa', '#474b5b'] : ['#0e0c14', '#4a3f52', '#75667e', '#2e2735']; b(C[0], -17, 0, 34, WALL + 8); b(C[1], -15, 0, 30, WALL + 6); b(C[2], -15, 0, 6, WALL + 6); b(C[3], 8, 0, 7, WALL + 6); for (let y = 20; y < WALL; y += 26) b(C[3], -15, y, 30, 2); b(C[0], -21, WALL - 14, 42, 22); b(C[1], -19, WALL - 12, 38, 18); b(C[2], -19, WALL - 12, 38, 3); }
    else if (code === 'r') { for (let k = -4; k < 4; k++) { b(k % 2 ? '#8f1f2c' : '#b32b3b', k * 6, 0, 6, WALL + 6); } b('#4a0f18', -26, 0, 2, WALL + 6); b('#4a0f18', 24, 0, 2, WALL + 6); b('#d8a93a', -26, WALL - 4, 52, 4); }
    else if (code === 'f') { b('#1a120c', -12, 0, 24, WALL + 9); b('#5b4634', -10, 0, 20, WALL + 7); b('#7c634b', -10, 0, 5, WALL + 7); b('#3c2d20', 5, 0, 5, WALL + 7); for (let y = 12; y < WALL; y += 23) b('#3c2d20', -5, y, 7, 3); b('#eef4fb', -10, 0, 4, WALL); b('#1a120c', -17, WALL - 2, 34, 11); b('#eef4fb', -15, WALL, 30, 6); }
    else if (code === 'w') { b('#1c0f07', -13, 0, 26, WALL + 6); b('#4a2c17', -11, 0, 22, WALL + 4); b('#6b4427', -11, 0, 5, WALL + 4); b('#301b0d', 6, 0, 5, WALL + 4); b('#8a5a33', -15, WALL - 10, 30, 14); b('#1c0f07', -15, WALL + 4, 30, 2); }
    else if (code === 'l') { b('#0c0d14', -6, 34, 12, WALL - 28); b('#3d4254', -4, 34, 8, WALL - 30); b('#6a7188', -4, 34, 3, WALL - 30); b('#0c0d14', -9, WALL - 6, 18, 12); b('#3d4254', -7, WALL - 4, 14, 8); b('#0c0d14', -24, 20, 48, 16); b('#565d73', -22, 22, 44, 7); b('#ffdf9a', -18, 29, 36, 6); glow(x, px, 34, 74, '255,176,84', 0.5); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,170,80,.13)'; x.beginPath(); x.ellipse(px, FLOOR + 30, 120, 34, 0, 0, 7); x.fill(); x.restore(); }
    else { b('#0c0d14', -15, 0, 30, WALL + 8); b('#59606f', -13, 0, 26, WALL + 6); b('#7d8596', -13, 0, 5, WALL + 6); b('#3a3f4d', 8, 0, 5, WALL + 6); for (let y = 8; y < WALL; y += 18) { b('#262a35', -6, y, 4, 4); b('#262a35', 3, y, 4, 4); } }
  }
  function fire(x, px, py, t) { glow(x, px, py - 10, 34, '255,130,40', 0.5); for (let i = -2; i <= 2; i++) { const h = 16 + Math.sin(t / 3 + i * 2.1) * 7 - Math.abs(i) * 4; x.fillStyle = '#ff6a1f'; x.fillRect(px + i * 9 - 4, py - h, 9, h); x.fillStyle = '#ffd23e'; x.fillRect(px + i * 9 - 2, py - h * 0.6, 5, h * 0.6); } }
  /* Harry's spell: a crackling scarlet bolt that leaps from the wand, with a white heart and little forks. */
  function spell(x, g, s) {
    const d = Math.sign(s.vx), hx = s.x - g.cam, hy = sy(s.z, 78), far = Math.min(s.t * Math.abs(s.vx), s.third ? 190 : 140), n = Math.max(3, Math.round(far / 13)), big = s.third ? 1.5 : 1, pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n, sway = Math.sin(k * Math.PI); pts.push([hx - d * far * k, hy + (i && i < n ? (Math.random() - 0.5) * 15 * big * (0.35 + sway) : 0) + Math.sin(k * 7 + s.t * 0.7) * 3 * sway]); }
    const line = (w, c, list = pts) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); list.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
    x.save(); x.fillStyle = 'rgba(255,40,40,.16)'; x.beginPath(); x.ellipse(hx - d * far * 0.4, sy(s.z), far * 0.5, 8, 0, 0, 7); x.fill();
    x.globalCompositeOperation = 'lighter'; x.lineJoin = 'bevel'; line(20 * big, 'rgba(190,10,20,.22)'); line(11 * big, 'rgba(255,25,35,.5)'); line(5 * big, 'rgba(255,90,70,.95)'); line(2 * big, '#fff');
    for (let f = 0; f < (s.third ? 5 : 3); f++) { const p = pts[1 + Math.random() * (n - 1) | 0], up = Math.random() < 0.5 ? -1 : 1, a = [p]; for (let i = 1; i < 4; i++) a.push([p[0] + d * i * 7, p[1] + up * i * (4 + Math.random() * 6) * big]); line(3, 'rgba(255,40,40,.55)', a); line(1, 'rgba(255,215,205,.95)', a); }
    x.restore(); glow(x, hx, hy, 52 * big, '255,45,45', 0.9); glow(x, hx, hy, 20 * big, '255,255,255', 1);
    if (far >= 130 || s.t < 8) { const w = pts[n]; if (s.t < 8) { const k = 1 - s.t / 8; glow(x, w[0], w[1], 62 * k * big + 8, '255,80,60', 0.95); glow(x, w[0], w[1], 24 * k + 4, '255,255,255', 1); } }
    if (s.t % 2) spark(s.x - d * Math.random() * far, hy + (Math.random() - 0.5) * 8, s.third ? 3 : 2, ['#ff5a48', '#ffd0c8', '#ff1f2e'], 1.5, 18, 0.05, 2);
  }
  function shot(x, g, s, t) {
    if (s.kind === 'spell') return spell(x, g, s);
    const px = s.x - g.cam, py = sy(s.z, s.y), d = Math.sign(s.vx); shadow(x, px, sy(s.z), 12, 0.3);
    if (s.kind === 'tray') { const w = 20 * Math.abs(Math.cos(s.t * 0.3)) + 4; x.fillStyle = '#000'; x.beginPath(); x.ellipse(px, py, w + 2, 9, 0, 0, 7); x.fill(); x.fillStyle = '#dfe6f2'; x.beginPath(); x.ellipse(px, py, w, 7, 0, 0, 7); x.fill(); x.fillStyle = '#8f99ad'; x.beginPath(); x.ellipse(px, py + 1, w * 0.6, 3, 0, 0, 7); x.fill(); return; }
    const b = (c, a, e, w, h) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(e), w, h); }, LOOK = { can: ['#d23a2e', '#e8ecf5', 12, 18], phone: ['#d9a72e', '#ffe9a0', 24, 9], paper: ['#f4f4ec', '#d23a2e', 18, 14], wrench: ['#aab4c8', '#e8eefb', 28, 8], rivet: ['#ffb02e', '#fff3b0', 12, 12], mic: ['#22242d', '#dfe6f2', 26, 9], plate: ['#2f6fd0', '#cfe2ff', 24, 24], batlet: ['#8a4fd0', '#ff5b5b', 22, 10], snow: ['#eef6ff', '#a9c4e0', 15, 15] }[s.kind];
    if (LOOK) { const [c1, c2, w, h] = LOOK; glow(x, px, py, 26, '255,235,170', 0.35); x.save(); x.translate(Math.round(px), Math.round(py)); if (s.kind !== 'batlet') x.rotate(s.t * 0.22 * d); b('#000', -w / 2 - 2, -h / 2 - 2, w + 4, h + 4); b(c1, -w / 2, -h / 2, w, h); b(c2, -w / 2 + 2, -h / 2 + 2, w / 2.4, Math.max(2, h / 3)); if (s.kind === 'phone' || s.kind === 'wrench') { b('#000', -w / 2 - 2, -h / 2 - 5, 9, h + 10); b(c1, -w / 2, -h / 2 - 3, 6, h + 6); b('#000', w / 2 - 7, -h / 2 - 5, 9, h + 10); b(c1, w / 2 - 6, -h / 2 - 3, 6, h + 6); } if (s.kind === 'mic') { b('#000', w / 2 - 6, -9, 14, 18); b('#c6cde0', w / 2 - 4, -7, 10, 14); } if (s.kind === 'plate') b('#000', -3, -3, 6, 6); if (s.kind === 'batlet') { const k = Math.sin(s.t / 2) * 6; b('#000', -18, -k - 4, 10, 9); b('#000', 8, -k - 4, 10, 9); b(c1, -17, -k - 3, 9, 7); b(c1, 8, -k - 3, 9, 7); } x.restore(); return; }
    const red = s.kind === 'spell', c = red ? '255,50,50' : '255,160,40', r = red ? (s.third ? 11 : 8) : 6; glow(x, px, py, r * 4, c, 0.8); for (let i = 5; i > 0; i--) { x.fillStyle = `rgba(${c},${0.9 - i * 0.15})`; const k = r * (1 - i / 7); x.fillRect(Math.round(px - d * i * 9 - k), Math.round(py - k + Math.sin(s.t + i) * 2), k * 2, k * 2); } x.fillStyle = '#fff'; x.fillRect(Math.round(px - r / 2), Math.round(py - r / 2), r, r);
  }
  /* ---- what the place itself does ---- */
  function place(x, g, cam, t) {
    for (const h of level?.hazards || []) {
      if (h.x1 < cam || h.x0 > cam + W) continue; const a = Math.max(h.x0, cam) - cam, e = Math.min(h.x1, cam + W) - cam;
      if (h.kind === 'belt') { const y = FLOOR + h.z0, k = h.z1 - h.z0; x.fillStyle = '#0c0d14'; x.fillRect(a, y - 3, e - a, k + 6); x.fillStyle = '#3a3f52'; x.fillRect(a, y, e - a, k); x.save(); x.beginPath(); x.rect(a, y, e - a, k); x.clip(); const s = Math.sign(h.v), off = ((t * h.v) % 44 + 44) % 44; x.fillStyle = '#ffd23e'; for (let q = h.x0 - cam - 44 + off; q < e + 44; q += 44) { if (q < a - 44) continue; x.beginPath(); x.moveTo(q, y + 6); x.lineTo(q + 9 * s, y + k / 2); x.lineTo(q, y + k - 6); x.lineTo(q + 8 * s, y + k - 6); x.lineTo(q + 17 * s, y + k / 2); x.lineTo(q + 8 * s, y + 6); x.fill(); } x.restore(); x.fillStyle = '#9aa3b8'; x.fillRect(a, y - 3, e - a, 2); x.fillRect(a, y + k + 1, e - a, 2); }
      if (h.kind === 'ice') { x.fillStyle = 'rgba(190,235,255,.3)'; x.fillRect(a, FLOOR - 4, e - a, 140); x.fillStyle = 'rgba(255,255,255,.55)'; for (let q = Math.floor(cam / 90) * 90; q < cam + W; q += 90) if (q > h.x0 && q < h.x1 - 40) { const y = FLOOR + 14 + q * 7 % 96; x.fillRect(q - cam, y, 36, 2); x.fillRect(q - cam + 8, y + 4, 18, 1); } }
    }
  }
  function falling(x, g, f) {
    const px = Math.round(f.x - g.cam), py = Math.round(sy(f.z)), k = Math.min(1, f.t / 52), b = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(px + a, Math.round(y) + d, w, h); }; let y = f.t < 52 ? py - 260 * (1 - k * k) : py;
    shadow(x, px, py, 8 + 22 * k, 0.5); if (f.t < 52 && f.who !== 'bots') { x.strokeStyle = f.t % 8 < 4 ? '#ffe14a' : '#ff5b5b'; x.lineWidth = 2; x.beginPath(); x.ellipse(px, py, 31, 11, 0, 0, 7); x.stroke(); }
    x.save(); if (f.t > 52) x.globalAlpha = 1 - (f.t - 52) / 22;
    if (f.what === 'book') { const c = ['#c9303a', '#2f6fd0', '#3c9a55', '#d9a72e'][Math.floor(f.x) % 4]; b('#000', -14, -19, 28, 20); b(c, -12, -17, 24, 16); b('#f4f0e0', -12, -4, 24, 3); b('#ffffff60', -8, -13, 14, 3); }
    else if (f.what === 'icicle') { b('#1a3550', -8, -46, 16, 30); b('#1a3550', -5, -18, 10, 18); b('#bfe8ff', -6, -44, 12, 28); b('#bfe8ff', -3, -18, 6, 15); b('#fff', -4, -42, 3, 26); }
    else if (f.what === 'plate') { x.fillStyle = '#000'; x.beginPath(); x.arc(px, y - 20, 21, 0, 7); x.fill(); x.fillStyle = '#c9303a'; x.beginPath(); x.arc(px, y - 20, 18, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(px, y - 20, 5, 0, 7); x.fill(); }
    else if (f.what === 'press') { b('#0c0d14', -9, -200, 18, 170); b('#8a94a8', -6, -200, 12, 170); b('#0c0d14', -32, -36, 64, 36); b('#d8b53a', -30, -34, 60, 32); for (let i = -2; i < 3; i++) b('#22242d', i * 12 - 3, -34, 6, 32); }
    else { b('#0b0c12', -2, -90, 4, 54); b('#0b0c12', -17, -40, 34, 32); b('#4a5068', -15, -38, 30, 26); b('#ffe9a0', -12, -14, 24, 8); glow(x, px, y - 8, 46, '255,230,150', 0.6); }
    x.restore();
  }
  function runner(x, g, u, t) {
    const edge = u.v > 0 ? 26 : W - 26, py = Math.round(sy(u.z)); if (u.t < 50) { if (u.t % 12 < 8) { x.fillStyle = '#000'; arrow2(x, edge, py - 28, 22 * Math.sign(u.v)); x.fillStyle = '#ffe14a'; arrow2(x, edge, py - 28, 17 * Math.sign(u.v)); text(x, '!', edge, py - 52, '#fff', 24); } x.fillStyle = 'rgba(255,225,74,.16)'; x.fillRect(0, py - 10, W, 20); return; }
    const px = Math.round(u.x - g.cam), s = Math.sign(u.v), b = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(px + (s > 0 ? a : -a - w), py + d, w, h); }; shadow(x, px, py, 50);
    if (u.what === 'forklift') { b('#0c0d14', -42, -66, 64, 60); b('#e0a72e', -40, -40, 60, 30); b('#ffd060', -40, -40, 60, 5); b('#2a2d3a', -34, -64, 42, 24); b('#8fd6ff', -30, -60, 34, 18); b('#0c0d14', 22, -78, 7, 74); b('#9aa3b8', 24, -76, 3, 70); b('#0c0d14', 24, -8, 36, 6); b('#ff4d4d', -42, -30, 4, 8); for (const a of [-34, 4]) { b('#0c0d14', a, -16, 20, 17); b('#6b7390', a + 6, -11, 8, 7); } glow(x, px + s * 40, py - 30, 40, '255,240,170', 0.5); }
    else { const R = 29, snow = u.what === 'snowball', a = t * 0.16 * s; x.fillStyle = '#0c0d14'; x.beginPath(); x.arc(px, py - R, R + 2, 0, 7); x.fill(); x.fillStyle = snow ? '#e3eefb' : '#7b8292'; x.beginPath(); x.arc(px, py - R, R, 0, 7); x.fill(); x.fillStyle = snow ? '#a9c4e0' : '#4d5363'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(px + Math.cos(a + i * 1.7) * 16, py - R + Math.sin(a + i * 1.7) * 16, 5, 0, 7); x.fill(); } }
  }
  const arrow2 = (x, a, b, s) => { const k = Math.abs(s); x.beginPath(); x.moveTo(a - s, b - k); x.lineTo(a + s, b); x.lineTo(a - s, b + k); x.fill(); };
  function air(x, g, cam, t) {                                    // fog in the cemetery, snow and wind on the mountain
    if (level?.fog && cam < 3700) for (let i = 0; i < 7; i++) { const a = ((i * 190 - t * (0.25 + i * 0.05) - cam * 0.4) % 900 + 900) % 900 - 130; x.save(); x.globalAlpha = 0.16; x.fillStyle = level.fog; x.beginPath(); x.ellipse(a, 196 + i * 19 % 130, 150, 17, 0, 0, 7); x.fill(); x.restore(); }
    if (level?.snow) { const w = g.gust ? 9 : 1; x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const a = ((i * 71.3 - t * (0.5 + i % 5 * 0.2) * w - cam) % W + W) % W, b = (i * 47.7 + t * (0.7 + i % 4 * 0.3)) % H; x.fillRect(a | 0, b | 0, g.gust ? 12 : 2, 2); } }
  }
  function beam(x, g, b) {
    b.t++; const p = g.players[b.slot]; if (!p || p.state !== 'ult') return; const px = p.x - g.cam + p.face * 62, py = sy(p.z, 74), end = p.face > 0 ? W + 10 : -10, k = Math.min(1, b.t / 5) * Math.min(1, (60 - b.t) / 8), a = Math.min(px, end), w = Math.abs(end - px);
    x.save(); x.globalCompositeOperation = 'lighter'; [[46, 'rgba(20,70,255,.35)'], [32, 'rgba(40,130,255,.6)'], [19, 'rgba(120,205,255,.9)'], [9, '#fff']].forEach(([h, c]) => { x.fillStyle = c; for (let i = 0; i < w; i += 8) { const v = (h + Math.sin(i * 0.09 - b.t * 0.9) * h * 0.16) * k; x.fillRect(a + i, py - v, 8, v * 2); } }); x.restore(); glow(x, px, py, 90 * k, '120,200,255', 0.9); if (b.t % 2) spark(p.x + p.face * (60 + Math.random() * 500), sy(p.z, 74), 3, ['#9fdcff', '#fff'], 3, 20);
  }
  return { W, H, ready, use, pre, base, scene, event, reset, sprite, img, text, COLS, get atlas() { return atlas; } };
})();
