/* Lions Against Bots: the rules. No drawing and no sound here, so it can be tested on its own. */
'use strict';
const Sim = (() => {
  const LEVELS = typeof Levels !== 'undefined' ? Levels : require('./levels.js');
  const W = 640, STRIP = 640, DEPTH = 128;                      // screen width, one scenery strip, how deep the floor is
  const HEROES = [
    { id: 'harry', name: 'Harry', hp: 112, speed: 2.15, reach: 0, dmg: 10, wind: 7, rest: 13 },
    { id: 'devla', name: 'Devla Rolex', hp: 135, speed: 1.8, reach: 84, dmg: 13, wind: 9, rest: 13 },
    { id: 'milika', name: 'Milika Prilika', hp: 115, speed: 1.95, reach: 74, dmg: 11, wind: 7, rest: 12 },
  ];
  const BOTS = {
    grunt: { hp: 32, speed: 1.15, reach: 62, dmg: 7, wind: 30, rest: 46, pay: 6 },
    drone: { hp: 16, speed: 1.5, reach: 230, dmg: 5, wind: 34, rest: 90, pay: 5, fly: 62 },
    brute: { hp: 95, speed: 0.72, reach: 82, dmg: 15, wind: 44, rest: 70, pay: 15, heavy: true },
    lift: { hp: 42, speed: 1.0, reach: 66, dmg: 9, wind: 32, rest: 46, pay: 7 },
    cold: { hp: 30, speed: 1.1, reach: 270, dmg: 7, wind: 34, rest: 92, pay: 7, shot: 'can' },
    zomb: { hp: 36, speed: 0.72, reach: 60, dmg: 8, wind: 34, rest: 40, pay: 5 },
    bat: { hp: 10, speed: 2.1, reach: 46, dmg: 5, wind: 20, rest: 70, pay: 4, fly: 58, bite: true },
    cop: { hp: 36, speed: 1.35, reach: 66, dmg: 8, wind: 27, rest: 46, pay: 7 },
    turt: { hp: 52, speed: 0.85, reach: 62, dmg: 9, wind: 34, rest: 54, pay: 11, shield: true },
    call: { hp: 34, speed: 0.95, reach: 250, dmg: 6, wind: 36, rest: 96, pay: 7, shot: 'phone' },
    snow: { hp: 32, speed: 1.05, reach: 280, dmg: 7, wind: 34, rest: 92, pay: 7, shot: 'snow' },
    weld: { hp: 46, speed: 0.95, reach: 98, dmg: 11, wind: 36, rest: 56, pay: 10 },
    guard: { hp: 48, speed: 1.55, reach: 66, dmg: 9, wind: 24, rest: 42, pay: 11 },
    konobar: { boss: true, heavy: true, pay: 110, title: 'Konobar 6G', hp: 430, speed: 1.3, reach: 88, dmg: 13, wind: 34, rest: 44, moves: ['throw', 'rush'], shot: 'tray', calls: ['grunt', 'grunt', 'drone'] },
    gymbot: { boss: true, heavy: true, pay: 110, title: 'Leg Day 3000', hp: 440, speed: 0.95, reach: 104, dmg: 15, wind: 38, rest: 50, moves: ['slam', 'rush', 'spread'], shot: 'plate', calls: ['lift', 'grunt'], legs: true },
    vend: { boss: true, heavy: true, pay: 110, title: 'Automat 6G', hp: 460, speed: 0.85, reach: 92, dmg: 13, wind: 36, rest: 46, moves: ['spread', 'slam', 'spread'], shot: 'can', calls: ['cold', 'grunt'] },
    vamp: { boss: true, heavy: true, pay: 110, title: 'The Night Shift', hp: 400, speed: 1.5, reach: 84, dmg: 12, wind: 30, rest: 40, moves: ['blink', 'spread', 'blink'], shot: 'batlet', calls: ['zomb', 'bat', 'zomb'], drain: 7 },
    dean: { boss: true, heavy: true, pay: 110, title: 'Dekan 6G', hp: 440, speed: 1.1, reach: 96, dmg: 13, wind: 34, rest: 44, moves: ['spread', 'rush', 'spread'], shot: 'paper', calls: ['cop', 'turt'], exam: true },
    manager: { boss: true, heavy: true, pay: 110, title: 'The Supervisor', hp: 450, speed: 1.1, reach: 92, dmg: 14, wind: 34, rest: 42, moves: ['throw', 'rush', 'spread'], shot: 'phone', calls: ['call', 'call', 'zomb'] },
    antenna: { boss: true, heavy: true, pay: 110, title: 'Signal 6G', hp: 470, speed: 0.8, reach: 104, dmg: 14, wind: 38, rest: 46, moves: ['slam', 'spread', 'slam'], shot: 'zap', calls: ['drone', 'snow'] },
    krem: { boss: true, heavy: true, pay: 110, title: 'Kremanac', hp: 320, speed: 1.35, reach: 84, dmg: 12, wind: 30, rest: 40, moves: ['throw', 'rush'], shot: 'wrench', calls: ['weld', 'grunt'] },
    mech: { boss: true, heavy: true, pay: 110, title: 'Kremanac\'s masterpiece', hp: 430, speed: 0.8, reach: 112, dmg: 16, wind: 40, rest: 48, moves: ['slam', 'rush', 'spread'], shot: 'rivet', calls: ['weld', 'drone'] },
    cole: { boss: true, heavy: true, pay: 110, title: 'Ćole Ćaci', hp: 360, speed: 1.45, reach: 84, dmg: 12, wind: 30, rest: 38, moves: ['blink', 'throw', 'spread'], shot: 'mic', calls: ['guard', 'grunt', 'drone'], hides: true },
  };
  const DRINKS = {
    beer: { name: 'Beer', price: 90, text: '+70 health. From the third one you wobble for 40 seconds.' },
    rakija: { name: 'Rakija', price: 150, text: 'Hit 50% harder for 60 seconds, wobble for 25.' },
    juice: { name: '"Totally Legal" gym juice', price: 230, text: '45 seconds: bigger, hits 35% harder, half damage, no falling over.' },
    pelin: { name: 'Pelinkovac', price: 190, text: 'Fills your ultimate completely.' },
    mystery: { name: 'Bottle without a label', price: 80, text: 'One of the other drinks, a life, or nothing at all.' },
    life: { name: 'Grandma\'s soup', price: 320, text: 'One more life.' },
    lav: { name: 'Lav Premium', price: 0, text: 'There is a whole fridge of it behind him.' },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function make({ seed = 1, n = 0, stop: from = 0, money = 0, carry = {} } = {}) {
    const level = LEVELS[n]; let r = seed >>> 0 || 1;
    const rnd = () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; };
    const g = { t: 0, cam: 0, players: [null, null, null], bots: [], shots: [], things: [], drops: [], falls: [], runners: [], gust: 0, n, pools: [], booms: [], ev: [],
      stop: 0, group: -1, locked: false, mode: 'play', money: 0, beaten: 0, shake: 0, wait: 0, go: 0, level };
    if (from > 0) { g.stop = from; g.cam = level.stops[from - 1].x; } g.money = money;
    for (const [kind, x, z] of level.things) if (x > g.cam + 200) g.things.push({ kind, x, z, hp: kind === 'gas' ? 8 : 16, shake: 0 });
    const say = (t, o = {}) => g.ev.push({ t, ...o });
    const alive = () => g.players.filter(p => p && p.state !== 'out');
    const active = () => alive().filter(p => p.state !== 'dead');

    function join(slot) {
      const p = g.players[slot], h = HEROES[slot];
      if (p) return false;
      const near = active()[0];
      g.players[slot] = { slot, hero: h, hp: h.hp, max: h.hp, lives: 3, meter: 0, state: 'fall', t: 0, face: 1, combo: 0, comboT: 0, inv: 150, cool: 0, kills: 0, beers: 0, tipsy: 0, strong: 0, big: 0,
        x: near ? clamp(near.x - 50, g.cam + 30, g.cam + W - 30) : g.cam + 120 + slot * 40, z: 40 + slot * 26, y: 240, vx: 0, vy: 0, walk: 0, buf: 0, ...(carry[slot] || {}) };
      say('join', { slot }); return true;
    }
    function leave(slot) { g.players[slot] = null; }
    function cheat() {
      for (const p of g.players) if (p) { p.lives += 3; if (p.state === 'out') revive(p); }
      if (g.mode === 'over') g.mode = 'play';
      say('cheat');
    }
    function revive(p) { Object.assign(p, { state: 'fall', t: 0, hp: p.max, y: 240, vy: 0, vx: 0, inv: 170, meter: Math.max(p.meter, 30), x: clamp(p.x, g.cam + 50, g.cam + W - 50) }); say('join', { slot: p.slot }); }
    function again() {                                          // after everybody is out: the same fight from its start
      g.bots = []; g.shots = []; g.pools = []; g.booms = []; g.falls = []; g.runners = []; g.group = -1; g.locked = false; g.mode = 'play';
      for (const p of g.players) if (p) { p.lives = 3; p.meter = 50; revive(p); }
    }

    const crowd = () => 1 + 0.55 * (Math.max(1, alive().length) - 1);
    function spawn(kind, from) {
      const b = BOTS[kind], n = g.bots.length, hp = Math.round(b.hp * (b.boss ? 1 + 0.75 * (alive().length - 1) : 1));
      const e = { kind, def: b, hp, max: hp, state: 'walk', t: 0, face: -1, z: 14 + rnd() * (DEPTH - 28), y: b.fly || 0, vx: 0, vy: 0, walk: rnd() * 40, cool: 30 + rnd() * 50, flash: 0, side: n % 2 ? 1 : -1, off: rnd(), hits: 0, phase: 0 };
      e.x = from === 'L' ? g.cam - 50 - rnd() * 60 : from === 'R' ? g.cam + W + 50 + rnd() * 60 : g.cam + 110 + rnd() * (W - 220);
      if (from === 'T') { e.y = 300 + rnd() * 80; e.state = 'drop'; }
      if (from === 'G') { e.state = 'rise'; e.in = true; }
      if (b.boss) { e.x = g.cam + W + 60; e.z = DEPTH / 2; e.name = b.title; e.guarded = !!b.hides; }
      g.bots.push(e); return e;
    }
    function nextGroup() {
      const stop = level.stops[g.stop]; g.group++;
      if (g.group >= stop.groups.length) {
        g.locked = false; g.stop++; g.group = -1; g.go = 200;
        for (const p of g.players) if (p && p.state === 'out') { p.lives = 1; revive(p); }
        say('clear', { stop: g.stop }); if (stop.shop) { g.mode = 'shop'; say('shop'); }
        if (g.stop >= level.stops.length) { g.mode = 'won'; g.go = 0; say('won'); }
        return;
      }
      const list = stop.groups[g.group].split(', ');
      list.forEach(s => { const [k, from] = s.split(' '); spawn(k, from); });
      if (!stop.boss) for (let i = Math.round(list.length * (crowd() - 1) * 0.8); i > 0; i--) spawn(list[Math.floor(rnd() * list.length)].split(' ')[0], rnd() < 0.5 ? 'L' : 'R');
      say('wave', { n: g.group });
    }

    const power = p => (p.strong > 0 ? 1.5 : 1) * (p.big > 0 ? 1.35 : 1);
    function drop(x, z, kind) { g.drops.push({ kind, x: clamp(x, 20, level.length - 20), z: clamp(z, 4, DEPTH - 4), y: 24, vy: 3, t: 0 }); }
    function killBot(e, p) {
      e.state = 'dead'; e.t = 0; g.beaten++; if (p) p.kills++;
      say('break', { x: e.x, z: e.z, y: e.y, kind: e.kind });
      g.money += e.def.pay; if (rnd() < 0.2) drop(e.x, e.z, 'burek');
      if (e.def.boss) { g.shake = 30; say('bossdown', { kind: e.kind }); for (const o of g.bots) if (o !== e && o.state !== 'dead') killBot(o, p); }
    }
    function hurtBot(e, dmg, { dir = 1, down = false, kill = false, p = null, push = 2.5 } = {}) {
      if (e.state === 'dead') return false;
      if (e.state === 'rise') return false;
      if (kill && !e.def.boss) dmg = 9999;
      if (e.guarded) { e.flash = 3; say('clang', { x: e.x, z: e.z, y: 60 }); return true; }
      if (e.def.shield && !kill && !down && dir === -e.face && e.state !== 'hurt') { e.block = (e.block || 0) + 1; if (e.block % 4) { dmg *= 0.2; say('clang', { x: e.x + e.face * 26, z: e.z, y: 60 }); e.hp -= dmg; e.x += dir * 1.5; if (p) p.meter = Math.min(100, p.meter + 1.5); if (e.hp > 0) return true; } else { dmg *= 1.5; e.state = 'hurt'; e.t = 0; } }
      if (e.def.legs && e.state === 'tired') { dmg *= 1.8; say('legs', { x: e.x, z: e.z, y: 40 }); }
      e.hp -= dmg; e.flash = 7;
      if (p) { p.meter = Math.min(100, p.meter + (p.state === 'ult' ? 0 : 3.2)); p.combo++; p.comboT = 100; }
      say('hit', { x: e.x, z: e.z, y: e.y + 60, dmg: Math.min(dmg, 99), big: down || kill });
      if (e.hp <= 0) { e.vx = dir * 4; killBot(e, p); return true; }
      e.hits++;
      if (e.def.heavy) { if (!e.def.boss && (down || e.hits % 5 === 0)) { e.state = 'hurt'; e.t = 0; e.vx = dir * 2; } return true; }   // big ones keep coming
      if (down || e.hits % 4 === 0) { e.state = 'fly'; e.t = 0; e.vx = dir * 5; e.vy = 4.2; }
      else { e.state = 'hurt'; e.t = 0; e.vx = dir * push; }
      return true;
    }
    function hurtPlayer(p, dmg, dir, down) {
      if (p.inv > 0 || ['dead', 'out', 'down', 'fly', 'ult', 'fall'].includes(p.state)) return false;
      if (p.state === 'spec') return false;
      const big = p.big > 0; p.hp -= dmg * (big ? 0.5 : 1); p.meter = Math.min(100, p.meter + 4); p.combo = 0;
      say('ouch', { x: p.x, z: p.z, y: 70, slot: p.slot, dmg });
      if (p.hp <= 0) { p.hp = 0; p.lives--; p.state = 'fly'; p.t = 0; p.vx = dir * 4; p.vy = 5; p.dying = true; say('dead', { slot: p.slot }); return true; }
      if (big) { p.inv = 20; return true; }
      if (down) { p.state = 'fly'; p.t = 0; p.vx = dir * 4; p.vy = 4; } else { p.state = 'hurt'; p.t = 0; p.vx = dir * 2; }
      return true;
    }
    function hitThing(o, dmg, p) {
      o.hp -= dmg; o.shake = 8; say('knock', { x: o.x, z: o.z });
      if (o.hp > 0 || o.gone) return;
      o.gone = true; say('smash', { x: o.x, z: o.z, kind: o.kind });
      if (o.kind === 'gas') boom(o.x, o.z, 105, 40, p, true);
      else { const k = rnd(); drop(o.x, o.z, k < 0.34 ? 'burek' : k < 0.44 ? 'cevapi' : 'cash'); }
    }
    function boom(x, z, radius, dmg, p, gas) {
      say('boom', { x, z, radius, gas }); g.shake = Math.max(g.shake, gas ? 12 : 26); g.booms.push({ x, z, radius, t: 0 });
      for (const e of g.bots) if (Math.hypot(e.x - x, (e.z - z) * 1.6) < radius) hurtBot(e, dmg, { dir: Math.sign(e.x - x) || 1, down: true, kill: !gas, p });
      for (const o of g.things) if (!o.gone && Math.hypot(o.x - x, (o.z - z) * 1.6) < radius) hitThing(o, 99, p);
      if (gas) for (const q of active()) if (Math.hypot(q.x - x, (q.z - z) * 1.6) < radius * 0.7) hurtPlayer(q, 12, Math.sign(q.x - x) || 1, true);
      for (const q of g.pools) if (!q.fire && Math.abs(q.x - x) < radius + 40) q.fire = 1;
    }
    const inFront = (p, e, reach, depth = 24) => { const d = (e.x - p.x) * p.face; return d > -18 && d < reach && Math.abs(e.z - p.z) < depth; };
    function strike(p, reach, dmg, o = {}) {
      let n = 0;
      for (const e of g.bots) if (e.state !== 'dead' && inFront(p, e, reach + (e.def.heavy ? 14 : 0), o.depth) && hurtBot(e, dmg * power(p), { dir: p.face, p, ...o })) n++;
      for (const q of g.things) if (!q.gone && inFront(p, q, reach, 26)) hitThing(q, 9, p);
      return n;
    }

    /* ---- players ---- */
    function control(p, c) {
      const h = p.hero; let dx = c.x || 0, dz = c.y || 0;
      if (p.tipsy > 0) { dz += Math.sin(g.t / 17 + p.slot) * 0.35 * (dx || dz ? 1 : 0); dx += Math.cos(g.t / 23) * 0.15 * (dx ? 1 : 0); }
      const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
      if (c.a) p.buf = 9; else if (p.buf) p.buf--;
      if (p.state === 'idle') {
        if (icy(p)) { p.ix = (p.ix || 0) + (dx * h.speed * 1.12 - (p.ix || 0)) * 0.055; p.iz = (p.iz || 0) + (dz * h.speed * 0.8 - (p.iz || 0)) * 0.055; p.x += p.ix; p.z += p.iz; if (len > 0.1) { p.walk += len; p.moving = true; if (Math.abs(dx) > 0.15) p.face = Math.sign(dx); } else p.moving = false; }
        else if (len > 0.1) { p.x += dx * h.speed; p.z += dz * h.speed * 0.72; p.walk += len; p.moving = true; if (Math.abs(dx) > 0.15) p.face = Math.sign(dx); } else p.moving = false;
        if (c.u && p.meter >= 100) { p.meter = 0; to(p, 'ult'); p.hitSet = new Map(); say('ult', { slot: p.slot, x: p.x, z: p.z }); return; }
        if (c.s && p.cool <= 0) { to(p, 'spec'); p.hitSet = new Set(); p.cool = 62; if (Math.abs(dx) > 0.15) p.face = Math.sign(dx); p.from = p.x; say('spec', { slot: p.slot, x: p.x, z: p.z }); return; }
        if (p.buf > 0) {                                        // turn towards someone close behind, if nobody is in front
          const close = g.bots.filter(e => e.state !== 'dead' && Math.abs(e.z - p.z) < 26 && Math.abs(e.x - p.x) < 80);
          if (close.length && !close.some(e => (e.x - p.x) * p.face > -10) && !dx) p.face *= -1;
          p.buf = 0; to(p, 'atk'); p.swing = (p.swing || 0) + 1; say('swing', { slot: p.slot });
        }
      }
    }
    const to = (o, s) => { o.state = s; o.t = 0; };
    function stepPlayer(p, c) {
      p.t++; if (p.inv > 0) p.inv--; if (p.cool > 0) p.cool--; for (const k of ['tipsy', 'strong', 'big']) if (p[k] > 0) p[k]--;
      if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
      const h = p.hero;
      if (p.state === 'out') return;
      if (p.state === 'dead') { if (p.t > 50) { if (p.lives > 0) revive(p); else { p.state = 'out'; say('out', { slot: p.slot }); } } return; }
      if (p.state === 'fall') { p.vy -= 0.5; p.y += p.vy; if (p.y <= 0) { p.y = 0; p.vy = 0; to(p, 'idle'); say('land', { x: p.x, z: p.z }); } }
      else if (p.state === 'fly') { p.x += p.vx; p.y += p.vy; p.vy -= 0.35; if (p.y <= 0) { p.y = 0; p.vy = 0; to(p, 'down'); say('land', { x: p.x, z: p.z }); } }
      else if (p.state === 'down') { if (p.dying) { if (p.t > 30) { p.dying = false; to(p, 'dead'); } } else if (p.t > 26) { to(p, 'idle'); p.inv = 50; } }
      else if (p.state === 'hurt') { p.x += p.vx; p.vx *= 0.8; if (p.t > 15) { to(p, 'idle'); p.inv = Math.max(p.inv, 14); } }
      else if (p.state === 'atk') {
        if (c.a) p.buf = 9; else if (p.buf) p.buf--;
        if (p.t === h.wind) {
          const third = p.swing % 3 === 0;
          if (h.id === 'harry') { g.shots.push({ kind: 'spell', x: p.x + p.face * 46, z: p.z, y: 78, vx: p.face * 8.5, t: 0, p, dmg: h.dmg * power(p) * (third ? 1.5 : 1), third }); say('spell', { slot: p.slot }); }
          else if (strike(p, h.reach, h.dmg * (third ? 1.5 : 1), { down: third })) g.shake = Math.max(g.shake, third ? 6 : 2);
        }
        if (p.t >= h.wind + h.rest) { to(p, 'idle'); control(p, c); }
      }
      else if (p.state === 'spec') special(p);
      else if (p.state === 'ult') ultimate(p);
      else control(p, c);
      p.x = clamp(p.x, g.cam + 22, g.cam + W - 22); p.z = clamp(p.z, 2, DEPTH);
      if (['idle', 'atk'].includes(p.state)) for (const o of g.things) if (!o.gone && Math.abs(o.x - p.x) < 30 && Math.abs(o.z - p.z) < 11) { if (Math.abs(o.x - p.x) / 30 > Math.abs(o.z - p.z) / 11) p.x = o.x + Math.sign(p.x - o.x || 1) * 30; else p.z = clamp(o.z + Math.sign(p.z - o.z || 1) * 11, 2, DEPTH); }
      for (const d of g.drops) if (!d.gone && d.t > 14 && p.state !== 'dead' && Math.abs(d.x - p.x) < 28 && Math.abs(d.z - p.z) < 18) {
        d.gone = true; if (d.kind === 'cash') g.money += 15; else p.hp = Math.min(p.max, p.hp + (d.kind === 'cevapi' ? 60 : 30));
        say('pick', { kind: d.kind, x: d.x, z: d.z });
      }
    }
    function bump(p, reach, dmg) {
      for (const e of g.bots) if (e.state !== 'dead' && !p.hitSet.has(e) && Math.abs(e.x - p.x) < reach && Math.abs(e.z - p.z) < 26) { p.hitSet.add(e); hurtBot(e, dmg * power(p), { dir: p.face, down: true, p }); g.shake = Math.max(g.shake, 5); }
      for (const o of g.things) if (!o.gone && Math.abs(o.x - p.x) < 34 && Math.abs(o.z - p.z) < 22) hitThing(o, 99, p);
    }
    function special(p) {
      const id = p.hero.id;
      if (id === 'harry') {
        if (p.t === 9) { p.x = clamp(p.x + p.face * 165, g.cam + 22, g.cam + W - 22); say('blink', { x: p.from, x2: p.x, z: p.z }); bump(p, 52, 11); }
        if (p.t >= 20) { to(p, 'idle'); p.inv = Math.max(p.inv, 10); }
      } else if (id === 'devla') {
        if (p.t > 5) { p.x += p.face * 6.6; bump(p, 46, 15); }
        if (p.t >= 32) to(p, 'idle');
      } else {
        const v = 7.2 * Math.max(0.25, 1 - p.t / 52); p.x += p.face * v; bump(p, 46, 12);
        if (p.t % 7 === 3) { g.pools.push({ x: p.x - p.face * 30, z: p.z, t: 0, fire: 0 }); }
        if (p.t >= 40) to(p, 'idle');
      }
    }
    function ultimate(p) {
      const id = p.hero.id, tick = (e, every) => { const n = p.hitSet.get(e) || 0; if (p.t - n < every && p.hitSet.has(e)) return false; p.hitSet.set(e, p.t); return true; };
      if (id === 'harry') {
        if (p.t === 24) { say('beam', { slot: p.slot }); g.shake = 40; }
        if (p.t > 24 && p.t < 84) {
          for (const e of g.bots) if (e.state !== 'dead' && (e.x - p.x) * p.face > 0 && Math.abs(e.z - p.z) < 46 && tick(e, 10)) hurtBot(e, 15, { dir: p.face, kill: true, p });
          for (const o of g.things) if (!o.gone && (o.x - p.x) * p.face > 0 && Math.abs(o.x - p.x) < W && Math.abs(o.z - p.z) < 36) hitThing(o, 99, p);
        }
        if (p.t >= 92) to(p, 'idle');
      } else if (id === 'devla') {
        if (p.t > 12 && p.t < 92) {
          if (p.t % 12 === 0) say('whirl'); g.shake = Math.max(g.shake, 4); p.face = Math.floor(p.t / 6) % 2 ? 1 : -1;
          const c = p.input || {}; p.x += (c.x || 0) * 2.6; p.z += (c.y || 0) * 1.8;
          for (const e of g.bots) if (e.state !== 'dead' && Math.abs(e.x - p.x) < 122 && Math.abs(e.z - p.z) < 44 && tick(e, 15)) hurtBot(e, 17, { dir: Math.sign(e.x - p.x) || 1, kill: true, p });
          for (const o of g.things) if (!o.gone && Math.abs(o.x - p.x) < 110 && Math.abs(o.z - p.z) < 36) hitThing(o, 99, p);
        }
        if (p.t >= 98) to(p, 'idle');
      } else {
        if (p.t === 26) { say('throw'); boom(p.x + p.face * 70, p.z, 215, 85, p, false); }
        if (p.t >= 52) to(p, 'idle');
      }
      p.inv = Math.max(p.inv, 12);
    }

    /* ---- robots ---- */
    function target(e) { let best = null, d = 1e9; for (const p of active()) { const q = Math.hypot(p.x - e.x, (p.z - e.z) * 1.5) + (p.state === 'down' ? 200 : 0); if (q < d) { d = q; best = p; } } return best; }
    function stepBot(e) {
      e.t++; if (e.flash) e.flash--; if (e.cool > 0) e.cool--;
      const b = e.def, p = target(e), inside = e.x > g.cam + 16 && e.x < g.cam + W - 16;
      if (e.state === 'dead') { e.x += e.vx; e.vx *= 0.92; if (e.y > 0) e.y = Math.max(0, e.y - 3); return; }
      if (e.state === 'drop') { e.vy -= 0.45; e.y += e.vy; if (e.y <= (b.fly || 0)) { e.y = b.fly || 0; e.vy = 0; to(e, 'walk'); if (!b.fly) say('land', { x: e.x, z: e.z }); } return; }
      if (e.state === 'fly') { e.x += e.vx; e.y += e.vy; e.vy -= 0.35; if (e.y <= 0 && e.vy < 0) { e.y = 0; e.vy = 0; to(e, 'down'); say('land', { x: e.x, z: e.z }); } keep(e); return; }
      if (e.state === 'rise') { if (e.t > 46) { to(e, 'walk'); e.cool = 20; } return; }
      if (e.state === 'down') { if (e.t > 34) { to(e, 'walk'); e.cool = 20; } return; }
      if (b.fly) e.y += (b.fly + Math.sin((g.t + e.off * 99) / 14) * 5 - e.y) * 0.12;
      if (e.state === 'hurt') { e.x += e.vx; e.vx *= 0.8; if (e.t > (b.heavy ? 26 : 17)) { to(e, 'walk'); e.cool = Math.max(e.cool, 12); } keep(e); return; }
      for (const q of g.pools) if (!q.fire && !b.fly && !b.heavy && e.state === 'walk' && Math.abs(q.x - e.x) < 20 && Math.abs(q.z - e.z) < 12 && !(e.slip > g.t)) { e.slip = g.t + 240; e.state = 'fly'; e.t = 0; e.vx = (e.walkX || 1) * 2; e.vy = 3; say('slip', { x: e.x, z: e.z }); return; }
      if (!p) { if (e.state !== 'walk') to(e, 'walk'); return; }
      const dx = p.x - e.x, dz = p.z - e.z;
      if (b.boss) return stepBoss(e, p, dx, dz, inside);
      if (e.state === 'wind') {
        if (e.t === b.wind) {
          if (e.kind === 'drone') { const a = Math.atan2(dz, Math.abs(dx)); g.shots.push({ kind: 'zap', x: e.x + e.face * 16, z: e.z, y: 52, vx: e.face * 3.6 * Math.cos(a), vz: 3.6 * Math.sin(a) * 0.8, t: 0, dmg: b.dmg }); say('zap'); }
          else if (b.shot) { g.shots.push({ kind: b.shot, x: e.x + e.face * 30, z: e.z, y: 78, vx: e.face * 4.2, vz: clamp(dz / 70, -1.1, 1.1), t: 0, dmg: b.dmg }); say('throw', { x: e.x }); }
          else { say('punch', { x: e.x }); for (const q of active()) if (inFront({ x: e.x, z: e.z, face: e.face }, q, b.reach + 10, 22)) hurtPlayer(q, b.dmg, e.face, e.kind === 'brute'); if (e.kind === 'brute') { g.shake = Math.max(g.shake, 7); say('land', { x: e.x + e.face * 50, z: e.z }); } }
          to(e, 'hit');
        } return;
      }
      if (e.state === 'hit') { if (e.t > 16) { to(e, 'walk'); e.cool = b.rest + rnd() * 50; } return; }
      e.face = Math.sign(dx) || 1;
      const busy = g.bots.filter(o => o !== e && (o.state === 'wind' || o.state === 'hit')).length, turn = busy < 1 + active().length;
      const wants = e.cool <= 0 && turn;
      const away = b.bite ? (wants ? 34 : 150) : b.fly ? 170 : b.shot ? 190 + e.off * 50 : wants ? b.reach * 0.72 : 115 + e.off * 60;
      const side = e.cool <= 0 || Math.abs(dx) < 40 ? -Math.sign(dx || 1) : e.side;
      const tx = clamp(p.x + side * away, g.cam + 24, g.cam + W - 24), tz = clamp(p.z + (wants || (b.fly && !b.bite) ? 0 : (e.off - 0.5) * 110), 2, DEPTH);
      const mx = tx - e.x, mz = tz - e.z, m = Math.hypot(mx, mz);
      if (m > 4) { e.x += mx / m * b.speed; e.z += mz / m * b.speed * 0.8; e.walk += b.speed; e.walkX = Math.sign(mx); e.moving = true; } else e.moving = false;
      for (const o of g.bots) if (o !== e && o.state !== 'dead' && Math.abs(o.x - e.x) < 26 && Math.abs(o.z - e.z) < 12) { e.z += (e.z >= o.z ? 1 : -1) * 0.5; e.x += (e.x >= o.x ? 1 : -1) * 0.4; }
      if (inside) e.in = true; if (e.in) keep(e);
      e.z = clamp(e.z, 2, DEPTH);
      if (wants && inside && Math.abs(dx) < b.reach * 0.95 && Math.abs(dz) < (b.bite ? 16 : b.fly ? 60 : b.shot ? 26 : 15) && !['down', 'fall'].includes(p.state)) { to(e, 'wind'); say('warn', { x: e.x }); }
    }
    function keep(e) { const m = e.def.boss ? 46 : 14; e.x = clamp(e.x, g.cam + m, g.cam + W - m); }
    function stepBoss(e, p, dx, dz, inside) {                   // every boss picks from its own list of moves, calls for help twice, and gets tired after the big ones
      const b = e.def, want = e.hp < e.max * 0.34 ? 2 : e.hp < e.max * 0.67 ? 1 : 0, left = g.cam + 50, right = g.cam + W - 50;
      if (b.hides) { const before = e.guarded; e.guarded = g.bots.some(o => o !== e && o.state !== 'dead'); if (before && !e.guarded) { say('open', { x: e.x, z: e.z }); to(e, 'tired'); e.long = 200; } }
      if (!e.hello && inside) { e.hello = true; if (b.hides) { to(e, 'call'); return; } }
      if (e.phase < want && e.state === 'walk') { e.phase++; to(e, 'call'); say('bosscall', { kind: e.kind, n: e.phase }); if (b.exam) { g.examiner = e; say('exam', { n: e.phase }); } return; }
      if (e.state === 'call') { if (e.t === 40) { const n = 2 + alive().length; for (let i = 0; i < n; i++) spawn(b.calls[i % b.calls.length], BOTS[b.calls[i % b.calls.length]] === BOTS.zomb ? 'G' : i % 2 ? 'L' : 'R'); } if (e.t > 70) { to(e, 'walk'); e.cool = 40; } return; }
      if (e.state === 'wind') {
        if (e.t < b.wind) return; const fire = (vx, vz, o = {}) => g.shots.push({ kind: b.shot, x: e.x + e.face * 40, z: e.z, y: 66, vx, vz, t: 0, dmg: 8, ...o });
        if (e.move === 'throw') { fire(e.face * 6.5, clamp(dz / 50, -1.6, 1.6), { back: e, dmg: 11 }); say('throw', { x: e.x }); to(e, 'hit'); }
        else if (e.move === 'spread') { for (const a of e.phase > 1 ? [-1.9, -0.9, 0, 0.9, 1.9] : [-1.3, 0, 1.3]) fire(e.face * 4.3, a); say('throw', { x: e.x }); to(e, 'hit'); }
        else if (e.move === 'slam') { g.shake = 14; say('slam', { x: e.x + e.face * 40, z: e.z, radius: 130 }); for (const q of active()) if (Math.hypot(q.x - e.x - e.face * 40, (q.z - e.z) * 1.7) < 130) hurtPlayer(q, b.dmg, Math.sign(q.x - e.x) || 1, true); to(e, 'hit'); e.after = 'tired'; }
        else if (e.move === 'blink') { const way = rnd() < 0.5 ? -1 : 1, from = e.x; e.x = clamp(p.x + way * 64, left, right); e.z = clamp(p.z, 2, DEPTH); e.face = Math.sign(p.x - e.x) || 1; say('vanish', { x: from, x2: e.x, z: e.z }); e.move = 'swipe'; e.t = b.wind - 28; }
        else if (e.move === 'swipe') { say('punch', { x: e.x }); for (const q of active()) if (inFront(e, q, b.reach + 12, 26) && hurtPlayer(q, b.dmg, e.face, true) && b.drain) { e.hp = Math.min(e.max, e.hp + b.drain); say('drain', { x: e.x, z: e.z, y: 90 }); } to(e, 'hit'); }
        else { to(e, 'rush'); e.got = new Set(); say('rush', { x: e.x }); }
        return;
      }
      if (e.state === 'rush') {
        e.x += e.face * 6.2; e.walk += 5; for (const q of active()) if (!e.got.has(q) && Math.abs(q.x - e.x) < 46 && Math.abs(q.z - e.z) < 24) { e.got.add(q); hurtPlayer(q, b.dmg + 3, e.face, true); }
        if (e.t > 75 || (e.face > 0 ? e.x > right : e.x < left)) { to(e, 'tired'); g.shake = 8; say('land', { x: e.x, z: e.z }); } keep(e); return;
      }
      if (e.state === 'tired') { if (e.t > (e.long || 66)) { e.long = 0; to(e, 'walk'); e.cool = 30; } return; }
      if (e.state === 'hit') { if (e.t > 20) { if (e.after) { to(e, e.after); e.after = null; } else { to(e, 'walk'); e.cool = b.rest - e.phase * 10 + rnd() * 30; } } return; }
      e.face = Math.sign(dx) || 1;
      const shy = b.hides && e.guarded, near = Math.abs(dx) < b.reach * 0.85, tx = clamp(shy ? (p.x < g.cam + W / 2 ? right : left) : p.x - Math.sign(dx || 1) * 66, left, right), mx = tx - e.x, my = shy ? DEPTH / 2 - e.z : dz, m = Math.hypot(mx, my);
      if (m > 4) { const v = b.speed + e.phase * 0.2; e.x += mx / m * v; e.z += my / m * v * 0.8; e.walk += v; e.moving = true; } else e.moving = false;
      if (inside) e.in = true; if (e.in) keep(e); e.z = clamp(e.z, 2, DEPTH);
      if (e.cool <= 0 && inside) {
        e.move = shy ? 'spread' : near && Math.abs(dz) < 18 && rnd() < 0.7 ? 'swipe' : b.moves[Math.floor(rnd() * b.moves.length)];
        const ok = { swipe: true, spread: true, blink: true, slam: Math.abs(dx) < 150 && Math.abs(dz) < 60, throw: Math.abs(dz) < 30, rush: Math.abs(dz) < 26 }[e.move];
        if (ok) { to(e, 'wind'); say('warn', { x: e.x, move: e.move }); }
      }
    }
    function marks(ok) {                                        // the exam: a right answer stuns the dean, a wrong one hurts
      const e = g.examiner; if (!e || e.state === 'dead') return; g.examiner = null;
      if (ok) { hurtBot(e, 50, { dir: -e.face }); if (e.state !== 'dead') { to(e, 'tired'); e.long = 190; } } else for (const q of active()) { q.inv = 0; if (q.state !== 'ult' && q.state !== 'spec') { q.state = 'idle'; hurtPlayer(q, 12, -1, true); } }
    }

    /* ---- what the place itself does ---- */
    function hazards() {
      const mid = g.cam + W / 2, slide = (o, v) => { if (o.y > 4 && !(o.def && !o.def.fly)) return; if (o.def && (o.def.fly || o.def.heavy || !o.in) || ['dead', 'out'].includes(o.state)) return; o.x += o.def ? v * 0.5 : v; if (o.def) keep(o); };
      for (const h of level.hazards || []) {
        if (mid < h.x0 - 200 || mid > h.x1 + 200) continue;
        if (h.kind === 'belt') { for (const o of [...g.players, ...g.bots]) if (o && o.x > h.x0 && o.x < h.x1 && o.z > h.z0 && o.z < h.z1) slide(o, h.v); continue; }
        if (h.kind === 'ice') continue; if (mid < h.x0 || mid > h.x1) continue;
        if (h.kind === 'wind') { const k = g.t % h.every; if (k === h.every - 90) say('wind'); if (k > h.every - 70) { g.gust = h.v; for (const p of g.players) if (p && p.state !== 'ult') slide(p, h.v); for (const e of g.bots) if (!e.def.heavy) slide(e, h.v); } else if (k === 0) g.gust = 0; continue; }
        if (!g.locked || !g.bots.some(e => e.state !== 'dead') || g.t % h.every) continue;
        if (h.kind === 'fall') { const list = h.who === 'bots' ? g.bots.filter(e => !['dead', 'rise'].includes(e.state) && e.in) : active(), q = list[Math.floor(rnd() * list.length)]; if (q) g.falls.push({ what: h.what, who: h.who, dmg: h.dmg, x: clamp(q.x + (rnd() - 0.5) * 70, g.cam + 20, g.cam + W - 20), z: clamp(q.z + (rnd() - 0.5) * 20, 4, DEPTH - 2), t: 0 }); }
        if (h.kind === 'runner') { const q = active()[0]; if (q) { g.runners.push({ what: h.what, dmg: h.dmg, v: h.v, x: h.v > 0 ? g.cam - 80 : g.cam + W + 80, z: q.z, t: 0, got: new Set() }); say('horn', { x: h.v > 0 ? g.cam : g.cam + W, what: h.what }); } }
      }
      for (const f of g.falls) if (++f.t === 52) { say('drop', { x: f.x, z: f.z, what: f.what }); for (const e of g.bots) if (e.state !== 'dead' && Math.abs(e.x - f.x) < 34 && Math.abs(e.z - f.z) < 20) hurtBot(e, f.dmg, { dir: rnd() < 0.5 ? -1 : 1, down: f.who !== 'bots' }); if (f.who !== 'bots') for (const p of active()) if (Math.abs(p.x - f.x) < 28 && Math.abs(p.z - f.z) < 17) hurtPlayer(p, f.dmg, 1, true); }
      g.falls = g.falls.filter(f => f.t < 74);
      for (const u of g.runners) { if (++u.t < 50) continue; u.x += u.v; for (const o of [...active(), ...g.bots]) if (!u.got.has(o) && o.state !== 'dead' && Math.abs(o.x - u.x) < 44 && Math.abs(o.z - u.z) < 19 && o.y < 40) { u.got.add(o); if (o.def) hurtBot(o, 26, { dir: Math.sign(u.v), down: true }); else hurtPlayer(o, u.dmg, Math.sign(u.v), true); } }
      g.runners = g.runners.filter(u => u.t < 50 || (u.x > g.cam - 140 && u.x < g.cam + W + 140));
    }
    const icy = p => (level.hazards || []).some(h => h.kind === 'ice' && p.x > h.x0 && p.x < h.x1);

    function stepShots() {
      for (const s of g.shots) {
        s.t++; s.x += s.vx; s.z += s.vz || 0;
        if (s.kind === 'spell') {
          for (const e of g.bots) if (!s.gone && e.state !== 'dead' && e.state !== 'down' && Math.abs(e.x - s.x) < 24 && Math.abs(e.z - s.z) < 30) { s.gone = true; say('zapped', { x: s.x + Math.sign(s.vx) * 14, z: s.z, y: 78, big: s.third, dir: Math.sign(s.vx) }); hurtBot(e, s.dmg, { dir: Math.sign(s.vx), p: s.p, down: s.third, push: 4 }); }
          for (const o of g.things) if (!s.gone && !o.gone && Math.abs(o.x - s.x) < 20 && Math.abs(o.z - s.z) < 16) { s.gone = true; say('zapped', { x: s.x, z: s.z, y: 40, dir: Math.sign(s.vx) }); hitThing(o, 9, s.p); }
          if (s.t > 52) s.gone = true;
        } else {
          if (s.back && s.t > 42) { const e = s.back, a = Math.atan2(e.z - s.z, e.x - s.x); s.vx += (Math.cos(a) * 7 - s.vx) * 0.08; s.vz = (s.vz || 0) + (Math.sin(a) * 5 - (s.vz || 0)) * 0.08; if (Math.abs(e.x - s.x) < 24 && s.t > 60) s.gone = true; }
          for (const p of active()) if (!s.gone && Math.abs(p.x - s.x) < 20 && Math.abs(p.z - s.z) < 15 && hurtPlayer(p, s.dmg, Math.sign(s.vx) || 1, !!s.back) && !s.back) s.gone = true;
          if (s.t > 200) s.gone = true;
        }
        if (!s.back && s.kind !== 'spell' && (s.z < -12 || s.z > DEPTH + 14)) s.gone = true;
        if (s.x < g.cam - 60 || s.x > g.cam + W + 60) { if (s.back) s.vx *= -1; else s.gone = true; }
      }
      g.shots = g.shots.filter(s => !s.gone);
    }
    function camera() {
      const ps = active(); if (!ps.length) return;
      const stop = level.stops[g.stop], limit = Math.min(level.length - W, stop ? stop.x : level.length - W);
      const mid = ps.reduce((a, p) => a + p.x + p.face * 20, 0) / ps.length, back = Math.min(...ps.map(p => p.x)) - 26;
      let to_ = clamp(mid - W * 0.42, g.cam, limit); to_ = Math.min(to_, Math.max(g.cam, back));
      if (!g.locked) { g.cam += clamp((to_ - g.cam) * 0.09, 0, 5); if (limit - g.cam < 1) g.cam = Math.max(g.cam, limit); }
      if (stop && !g.locked && g.cam >= stop.x - 0.5) { g.locked = true; g.wait = stop.say ? 30 : 12; if (stop.say && g.said !== g.stop) { g.said = g.stop; say('say', { id: stop.say }); } }
    }
    function step(inputs = []) {
      if (g.mode !== 'play') return;
      g.t++; if (g.shake > 0) g.shake--; if (g.go > 0) g.go--;
      g.players.forEach((p, i) => { if (p) { p.input = inputs[i] || {}; stepPlayer(p, p.input); } });
      for (const e of g.bots) stepBot(e);
      g.bots = g.bots.filter(e => !(e.state === 'dead' && e.t > 40));
      stepShots(); hazards();
      for (const d of g.drops) { d.t++; if (d.y > 0 || d.vy > 0) { d.y += d.vy; d.vy -= 0.35; if (d.y < 0) { d.y = 0; d.vy = 0; } } } g.drops = g.drops.filter(d => !d.gone);
      for (const q of g.pools) { q.t++; if (q.fire) { q.fire++; if (q.fire % 20 === 0) for (const e of g.bots) if (!e.def.fly && e.state !== 'dead' && Math.abs(e.x - q.x) < 24 && Math.abs(e.z - q.z) < 15) hurtBot(e, 8, { dir: 0 }); } } g.pools = g.pools.filter(q => q.t < 420 && q.fire < 170);
      for (const o of g.things) if (o.shake) o.shake--; for (const b of g.booms) b.t++; g.booms = g.booms.filter(b => b.t < 34);
      camera();
      if (g.locked && g.mode === 'play') { if (g.wait > 0) g.wait--; else if (!g.bots.some(e => e.state !== 'dead')) { if (g.group >= 0 && !g.rest) g.rest = 26; else if (!g.rest || --g.rest === 1) { g.rest = 0; nextGroup(); } } }
      const all = g.players.filter(Boolean); if (all.length && all.every(p => p.state === 'out')) { g.mode = 'over'; say('over'); }
    }
    const price = id => Math.round(DRINKS[id].price * (1 + 0.15 * n) / 10) * 10;   // Trovač puts his prices up with every level
    function buy(slot, id) {
      const p = g.players[slot], d = DRINKS[id];
      if (id === 'lav') return 'lav';
      if (!p || g.money < price(id)) return 'poor';
      g.money -= price(id); let got = id;
      if (id === 'mystery') got = ['beer', 'rakija', 'juice', 'pelin', 'life', 'nothing'][Math.floor(rnd() * 6)];
      if (got === 'beer') { p.hp = Math.min(p.max, p.hp + 70); if (++p.beers >= 3) p.tipsy = 2400; }
      if (got === 'rakija') { p.strong = 3600; p.tipsy = Math.max(p.tipsy, 1500); }
      if (got === 'juice') p.big = 2700;
      if (got === 'pelin') p.meter = 100;
      if (got === 'life') p.lives++;
      say('buy', { id, got, slot }); return got;
    }
    return Object.assign(g, { price, join, leave, cheat, again, step, buy, spawn, active, alive, marks, resume: () => { g.mode = 'play'; } });
  }
  return { W, STRIP, DEPTH, HEROES, BOTS, DRINKS, LEVELS, make };
})();
if (typeof module !== 'undefined') module.exports = Sim;
