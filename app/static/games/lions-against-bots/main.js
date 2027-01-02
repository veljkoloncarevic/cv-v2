/* Lions Against Bots: menus, who plays with what, and the main loop. */
'use strict';
const $ = id => document.getElementById(id), el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const SAVE = 'lions-save', save = Object.assign({ wins: 0, best: 0, done: {}, cont: null, all: false }, (() => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } })()), keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* private window */ } };
const touch = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', touch);
const ABOUT = ['Red spells, teleport, a giant blue beam', 'Dumbbells, shoulder charge, spinning barbell', 'Beer bottle, belly slide, Molotov'];
const MOVES = [['spell', 'teleport', 'blue beam'], ['dumbbell', 'charge', 'barbell spin'], ['bottle', 'beer slide', 'Molotov']];
if (save.wins && !Object.keys(save.done).length) { save.done.paradisos = save.best || 1; keep(); }   // from before there were nine levels
const LV = Sim.LEVELS, firstNew = () => { const i = LV.findIndex(l => !save.done[l.id]); return i < 0 ? 0 : i; }, isOpen = i => save.all || i === 0 || !!save.done[LV[i].id] || !!save.done[LV[i - 1].id], clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let pickLevel = firstNew(), talk = null, loading = false;
let g = null, devices = [null, null, null], screen = null, t = 0, keysUntil = 0, carried = 0;

/* ---------- who plays with what: 'kb', 'pad0', 'pad1' ... ---------- */
const LAYOUTS = {
  solo: { name: 'Arrows', l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', a: ['KeyA', 'KeyM', 'Numpad1'], s: ['KeyS', 'Comma', 'Numpad2'], x: ['Space', 'Period', 'Numpad3'], keys: ['A', 'S', 'Space'] },
  right: { name: 'Arrows', l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', a: ['KeyM', 'Numpad1'], s: ['Comma', 'Numpad2'], x: ['Period', 'Numpad3'], keys: ['M', ',', '.'] },
  left: { name: 'W A S D', l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', a: ['KeyF'], s: ['KeyG'], x: ['KeyH'], keys: ['F', 'G', 'H'] },
  middle: { name: 'I J K L', l: 'KeyJ', r: 'KeyL', u: 'KeyI', d: 'KeyK', a: ['Digit8'], s: ['Digit9'], x: ['Digit0'], keys: ['8', '9', '0'] },
};
let order = [];                                                   // keyboard players, in the order they joined
const layout = slot => { const i = order.indexOf(slot); return order.length === 1 ? LAYOUTS.solo : [LAYOUTS.right, LAYOUTS.left, LAYOUTS.middle][i]; };
const down = new Set(), tapped = new Set(), stick = { x: 0, y: 0, a: false, s: false, u: false, ta: false, ts: false, tu: false }, padWas = {};
function inputs() {
  return devices.map((d, slot) => {
    if (!d) return null; const c = { x: 0, y: 0 };
    if (d === 'kb') {
      const k = layout(slot), hit = list => list.some(q => tapped.has(q)), held = list => list.some(q => down.has(q));
      c.x = (down.has(k.r) ? 1 : 0) - (down.has(k.l) ? 1 : 0); c.y = (down.has(k.d) ? 1 : 0) - (down.has(k.u) ? 1 : 0); c.a = hit(k.a) || (held(k.a) && t % 9 === 0); c.s = hit(k.s); c.u = hit(k.x);
      if (touch && slot === order[0]) { if (stick.x || stick.y) { c.x = stick.x; c.y = stick.y; } c.a = c.a || stick.ta || (stick.a && t % 9 === 0); c.s = c.s || stick.ts; c.u = c.u || stick.tu; }
    } else {
      const p = pads()[+d.slice(3)]; if (!p) return c; const was = padWas[d] || {}, b = i => !!p.buttons[i]?.pressed, dead = v => Math.abs(v) < 0.3 ? 0 : v;
      c.x = dead(p.axes[0] || 0) || (b(15) ? 1 : 0) - (b(14) ? 1 : 0); c.y = dead(p.axes[1] || 0) || (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      const A = b(0) || b(2), S = b(1) || b(5), U = b(3) || b(7); c.a = A && (!was.A || t % 9 === 0); c.s = S && !was.S; c.u = U && !was.U; was.A = A; was.S = S; was.U = U; padWas[d] = was;
    } return c;
  });
}
const pads = () => { try { return [...(navigator.getGamepads?.() || [])]; } catch { return []; } };
function keysCard() {
  const box = $('keys'); box.replaceChildren();
  devices.forEach((d, slot) => { if (!d) return; const p = el('p'); p.style.setProperty('--c', Draw.COLS[slot]); const k = d === 'kb' ? layout(slot) : { name: 'Stick', keys: ['A', 'B', 'Y'] }; p.innerHTML = `<b>${Sim.HEROES[slot].name}</b>: <kbd>${k.name}</kbd> move &nbsp;${k.keys.map((q, i) => `<kbd>${q}</kbd> ${MOVES[slot][i]}`).join(' &nbsp;')}`; box.append(p); });
  keysUntil = t + 60 * 8; box.style.opacity = 1;
}
function take(slot, device) {
  if (devices[slot]) return false; devices[slot] = device; if (device === 'kb') order.push(slot);
  Sound.wake(); Sound.play('coin'); if (g.human) { g.join(slot); note(`${Sim.HEROES[slot].name} joins the fight!`); } hud(); keysCard(); return true;
}
function drop(slot) { if (!devices[slot]) return; devices[slot] = null; order = order.filter(s => s !== slot); if (g.human) g.leave(slot); hud(); keysCard(); }

/* ---------- the strip along the top ---------- */
function face(slot, c = el('canvas')) { c.width = c.height = 52; const f = Draw.atlas?.frames[['h', 'v', 'l'][slot] + '_base'], x = c.getContext('2d'); if (f) { const top = f.face; x.imageSmoothingEnabled = false; x.drawImage(Draw.img.atlas, f.x + top[0], f.y + top[1], 52, 52, 0, 0, 52, 52); } return c; }
let bars = [];
function hud() {
  const box = $('hud'); box.replaceChildren(); bars = [];
  if (!g?.human) return;
  Sim.HEROES.forEach((h, i) => {
    const p = g.players[i], d = el('div', p ? 'slot' : 'slot slot--empty'); d.style.setProperty('--c', Draw.COLS[i]);
    if (!p) { d.innerHTML = `Press <kbd>${i + 1}</kbd> ${h.name.split(' ')[0]}`; box.append(d); return; }
    const b = el('b'), n = el('span', '', h.name.split(' ')[0]), l = el('button', 'lives'), hp = el('div', 'bar'), ul = el('div', 'bar ult'); l.type = 'button'; b.append(n, l); hp.append(el('i')); ul.append(el('i')); d.append(face(i), b, hp, ul); box.append(d);
    l.onclick = () => { const now = performance.now(); l.taps = (l.taps || []).filter(q => now - q < 1600).concat(now); if (l.taps.length >= 3) { l.taps = []; g.cheat(); } };
    bars[i] = { l, hp, ul };
  });
}
function paintHud() {
  bars.forEach((b, i) => { const p = g.players[i]; if (!b || !p) return; const lives = p.state === 'out' ? 'OUT' : `♥ ${p.lives}`; if (b.l.textContent !== lives) { b.l.textContent = lives; b.l.setAttribute('aria-label', `${p.lives} lives`); } b.hp.firstChild.style.width = `${p.hp / p.max * 100}%`; b.hp.classList.toggle('low', p.hp < p.max * 0.3); b.ul.firstChild.style.width = `${p.meter}%`; b.ul.classList.toggle('full', p.meter >= 100); });
  const cash = g.human ? `${g.money} din` : ''; if ($('cash').textContent !== cash) $('cash').textContent = cash; $('cash').hidden = !cash;
  const b = g.bots.find(e => e.def.boss && e.state !== 'dead'); $('boss').hidden = !b || !$('say').hidden || !g.human; if (b) { const name = b.def.title + (b.guarded ? '  (shield on: beat his guards)' : ''); if ($('boss').dataset.n !== name) { $('boss').dataset.n = name; $('boss').innerHTML = '<span></span><div class="bar"><i></i></div>'; $('boss').firstChild.textContent = name; } $('boss').querySelector('i').style.width = `${b.hp / b.max * 100}%`; }
  if (touch) $('pad').querySelector('.u').classList.toggle('full', order.length > 0 && g.players[order[0]]?.meter >= 100);
  if (keysUntil && t > keysUntil) { $('keys').style.opacity = 0; keysUntil = 0; }
}
let noteTimer = 0; function note(s, gold) { const n = $('note'); n.textContent = s; n.className = gold ? 'on gold' : 'on'; clearTimeout(noteTimer); noteTimer = setTimeout(() => n.classList.remove('on'), 2200); }
const COLE = 'Ćole Ćaci', HERO = i => Sim.HEROES[i].name;
// who speaks, what, and whose face. A third player-only part can be a function.
const LINES = {
  cole1: [[COLE, 'I am generally neutral... but those students go on my nerves. And so do you.', 'cole'], [COLE, 'Oh, and I have a new guest in my studio. Say hello to the camera!', 'cole'], ['Anđela', 'Help me, Milika!', 'andj'], ['Milika Prilika', 'Anđela?! Hold on, I am coming! Nobody touch my beer.', 'l']],
  cole2: [[COLE, 'Cross the bridge if you like. My 6G robots never sleep, never complain, and never ask for a pay rise.', 'cole']],
  konobar: [['Konobar 6G', 'Good evening. Here is your BILL. Forty-seven beers, one broken chair, and service.', 'konobar']],
  konobar1: [['Konobar 6G', 'You did not leave a tip. Colleagues! Table three!', 'konobar']], konobar2: [['Konobar 6G', 'I will be speaking to Mira about this!', 'konobar']],
  gym: [['Gym robot', 'Membership cards, please. No card? Then you are today\'s warm-up.', 'lift'], ['Devla Rolex', 'You left the weights on the floor. That, I do not forgive.', 'v']],
  gymbot: [['Leg Day 3000', 'LOOK AT THIS CHEST! LOOK AT THESE ARMS! Do NOT look at the legs.', 'gymbot'], ['Devla Rolex', 'Brother... when did you last train legs?', 'v']],
  gymbot1: [['Leg Day 3000', 'I skip ONE day and everybody has an opinion! Spotters!', 'gymbot']], gymbot2: [['Leg Day 3000', 'My knees... I mean, my KNEES ARE FINE!', 'gymbot']],
  cold: [['Trovač', 'The robots took my warehouse. All the stock! Bring it back and I give you a discount. Maybe.', 'shop']],
  vend: [['Automat 6G', 'INSERT COIN. INSERT COIN. EXACT CHANGE ONLY.', 'vend'], ['Trovač', 'That one ate my two hundred dinars in 2019. Destroy it.', 'shop']],
  vend1: [['Automat 6G', 'YOUR SELECTION IS: PAIN. DISPENSING.', 'vend']], vend2: [['Automat 6G', 'OUT OF ORDER... OUT OF ORDER...', 'vend']],
  night: [['Milika Prilika', 'Why is it always a cemetery? Why never a nice bakery?', 'l'], ['Harry', 'Shhh. The ground is moving.', 'h']],
  vamp: [['The Night Shift', 'Somebody switched the lights off and on again. That was me. I have worked this shift for four hundred years.', 'vamp']],
  vamp1: [['The Night Shift', 'No overtime pay. No holidays. Only BLOOD. Colleagues, get up!', 'vamp']], vamp2: [['The Night Shift', 'Is that the sun? No? Good. We continue!', 'vamp']],
  blockade: [['Student', 'They sent robot police to clear the faculty. We are staying. Will you help?', 'stud'], ['Harry', 'Keep the door shut. We will handle the street.', 'h']],
  students: [['Student', 'Everyone to the windows! Heavy textbooks first! Aim for the helmets!', 'stud']],
  cole3: [[COLE, 'Who gave those students books? Books are how it all starts!', 'cole'], ['Anđela', 'Help me, Milika! And students, throw the BIG ones!', 'andj']],
  dean: [['Dekan 6G', 'The exam period is cancelled. Your degrees are cancelled. YOU are cancelled. Sit down and take out a pen.', 'dean']],
  call: [['Call center', 'Good evening, this call is recorded. Are you satisfied with EVERYTHING? Say yes. Say YES.', 'call']],
  call2: [['Call center', 'We called your grandmother nine times today. She is very satisfied.', 'call'], ['Milika Prilika', 'Now you have really done it.', 'l'], ['Anđela', 'Hello? They put me through to YOU? Help me, Milika!', 'andj'], ['Milika Prilika', 'Anđela! Where are you?', 'l'], ['Anđela', 'On hold! For FORTY MINUTES! With this music!', 'andj']],
  manager: [['The Supervisor', 'Nobody leaves before the quota! Not even the dead ones. Especially not the dead ones.', 'manager']],
  manager1: [['The Supervisor', 'All our operators are busy... BUSY EATING YOU!', 'manager']], manager2: [['The Supervisor', 'Please stay on the line! Your defeat is important to us!', 'manager']],
  kablar: [['Milika Prilika', 'I climbed this today already. Twice in one day, that is not sport, that is punishment.', 'l'], ['Harry', 'The antenna is on the top. Mind the wind, it pushes you back.', 'h']],
  cole4: [[COLE, 'What a view! And five bars of signal. Soon every phone in the country will be GENERALLY NEUTRAL.', 'cole'], ['Anđela', 'Help me, Milika! I can see you from the window! Why are you walking so slowly?', 'andj'], ['Milika Prilika', 'It is UPHILL, Anđela!', 'l']],
  antenna: [['Signal 6G', 'SEARCHING FOR NETWORK... FOUND: YOU.', 'antenna']], antenna1: [['Signal 6G', 'LOW SIGNAL. CALLING REPEATERS.', 'antenna']], antenna2: [['Signal 6G', 'NO SER-- NO SERVICE--', 'antenna']],
  factory: [['Kremanac', 'Welcome to my factory! Everything here is made with love. And twelve thousand volts.', 'krem']],
  krem: [['Kremanac', 'I designed every one of them. Do you know how long a knee takes? A KNEE?', 'krem']],
  krem1: [['Kremanac', 'You broke that one too! That was the prototype!', 'krem']], krem2: [['Kremanac', 'Fine! Engineers also know how to fight!', 'krem']],
  mech: [['Kremanac', 'You beat the engineer. Now meet the ENGINEERING.', 'mech']], mech1: [['Kremanac', 'This is covered by the warranty! More welders!', 'mech']], mech2: [['Kremanac', 'Why is the red light on? I never connected a red light!', 'mech']],
  live: [['Harry', 'This is it. The studio. Nobody look into the camera.', 'h'], ['Milika Prilika', 'Too late. Hi, mum.', 'l']],
  cole5: [[COLE, 'Viewers, do not worry! The noise you hear is just construction work.', 'cole']],
  cole6: [[COLE, 'Security! Cut the sound! Play the one with the folk dancing!', 'cole'], ['Anđela', 'Help me, Milika! He sings in the breaks. He SINGS!', 'andj']],
  cole: [[COLE, 'Dear viewers, we interrupt the programme. Here they are: the hooligans, LIVE! And I, as you know, am generally neutral.', 'cole'], ['Student', 'His shield only works while his guards are standing!', 'stud']],
  cole7: [[COLE, 'The ratings are fantastic! Send in more guards!', 'cole']], cole8: [[COLE, 'I am... generally... LOSING MY NEUTRALITY!', 'cole']],
  andj2: [['Anđela', 'Help me, Milika! They are making me watch the news! ALL of it!', 'andj'], ['Devla Rolex', 'Be strong, Anđela! We finish this set and we come.', 'v']],
  andj3: [['Anđela', 'Help me, Milika!', 'andj'], ['Milika Prilika', 'Anđela! Did they hurt you?', 'l'], ['Anđela', 'Worse. They gave me warm beer.', 'andj']],
  andj4: [['Anđela', 'Help me, Milika! What is taking you so long?', 'andj'], ['Milika Prilika', 'We are in a cemetery, Anđela. There are zombies.', 'l'], ['Anđela', 'Excuses, excuses.', 'andj']],
  andj8: [['Anđela', 'Help me, Milika! The chair is not even comfortable!', 'andj'], ['Milika Prilika', 'Two more levels, Anđela! I mean... two more stops!', 'l']],
  end: [[COLE, 'IT WAS ALL A SETUP! THE STUDENTS SET IT ALL UP!', 'cole'], ['Student', 'Sir, you are still live.', 'stud'], [COLE, '...Generally speaking.', 'cole'], ['Milika Prilika', 'Anđela! We are here! You are saved!', 'l'], ['Anđela', 'Saved? I untied myself an hour ago. I stayed for the snacks.', 'andj_happy'], ['Milika Prilika', '...Then why \'Help me, Milika\'?', 'l'], ['Anđela', 'Somebody has to carry my bags. Come on, Mira is waiting, and the first round is yours.', 'andj_happy']],
};
const lines = id => id === 'krem' && g.players[2] ? [...LINES.krem, ['Kremanac', 'Wait. That hat. That belly... Son?', 'krem'], ['Milika Prilika', '...Dad?', 'l'], ['Kremanac', 'You never call! And now you come and break my robots?', 'krem'], ['Milika Prilika', 'You missed my birthday for a ROUTER, dad.', 'l']] : LINES[id];
function portrait(pic) {
  if (['cole', 'stud', 'shop', 'andj', 'andj_happy'].includes(pic)) { const i = el('img'); i.src = `art/${pic}.webp?v=1`; i.alt = ''; if (pic === 'shop') i.className = 'keeper'; return i; }
  const c = el('canvas'), f = Draw.atlas.frames[Draw.pre(pic) + '_base'] || Draw.atlas.frames[pic + '_base']; c.width = c.height = 52; if (f) { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(Draw.img.atlas, f.x + f.face[0], f.y + f.face[1], 52, 52, 0, 0, 52, 52); } return c;
}
/* While somebody talks the fight stands still. Any attack button, Enter, a tap, or a few seconds carries on. */
function speak(id, after) { const l = lines(id); if (!l) return after?.(); if (talk) { talk.more.push([id, after]); return; } talk = { l, i: -1, t: 0, after, more: [] }; nextLine(); }
function nextLine() {
  const k = talk, box = $('say'); k.i++; k.t = 0; tapped.clear();
  document.body.classList.toggle('talking', k.i < k.l.length); if (k.i >= k.l.length) { talk = null; box.hidden = true; down.clear(); k.after?.(); const [m, ...rest] = k.more; if (m) { speak(...m); if (talk) talk.more.push(...rest); } return; }
  const [who, line, pic] = k.l[k.i], d = el('div'); d.append(el('b', '', who), line); box.replaceChildren(portrait(pic), d, el('span', 'next', touch ? 'Tap ▶' : 'Hit ▶')); box.hidden = false; k.long = 60 * (4 + line.length / 11); Sound.play('talk');
}
const fresh = () => tapped.has('Enter') || devices.some((d, i) => d === 'kb' && [layout(i).a, layout(i).s, layout(i).x].some(q => q.some(c => tapped.has(c)))) || stick.ta || stick.ts || stick.tu;
const tune = () => { const s = g.level.stops[g.stop]; Sound.music(s?.boss && g.said === g.stop ? `x_${s.groups[0].split(' ')[0]}` : g.level.song); };

/* ---------- screens ---------- */
function open(id, build, onBack) { close(); const s = el('div', 'screen'), d = el('div'); s.id = id; s.append(d); document.body.append(s); screen = { s, id, onBack }; build(d); (s.querySelector('[data-first]') || s.querySelector('button'))?.focus({ preventScroll: true }); down.clear(); }
function close() { screen?.s.remove(); screen = null; down.clear(); tapped.clear(); }
function big(place, label, act, main) { const b = el('button', main ? 'big main' : 'big', label); b.type = 'button'; if (main) b.dataset.first = 1; b.onclick = () => { Sound.wake(); Sound.play('menu'); act(); }; place.append(b); return b; }
function soundRow(d) { const r = el('div', 'row'), put = (k, n) => { const b = big(r, '', () => { Sound.toggle(k); label(); tools(); }), label = () => { b.textContent = `${n}: ${Sound.on[k] ? 'on' : 'off'}`; }; label(); }; put('fx', 'Sound'); put('music', 'Music'); d.append(r); return r; }
function start(human, o = {}) { g = Sim.make({ seed: (Math.random() * 1e9) | 0, ...o }); g.human = human; g.cheer = 0; talk = null; document.body.classList.remove('talking'); Draw.reset(); $('say').hidden = true; $('boss').replaceChildren(); delete $('boss').dataset.n; }
function checkpoint() { const ps = {}; g.players.forEach((p, i) => { if (p) ps[i] = { lives: Math.max(1, p.lives), hp: p.hp > 0 ? Math.max(30, Math.round(p.hp)) : p.max, meter: Math.round(p.meter), beers: p.beers }; }); save.cont = { n: g.n, stop: g.stop, money: g.money, t: g.t, ps }; keep(); }
function title() {
  devices = [null, null, null]; order = []; start(false); hud(); $('keys').replaceChildren(); Sound.music('street');
  const scenes = () => Draw.use(LV[0]); scenes();
  open('title', d => {
    screen.s.style.backgroundImage = 'linear-gradient(#0b0d1830, #0b0d18c0), url("art/title.webp?v=1")';
    const h = el('h1'); h.innerHTML = 'Lions <small>against</small> Bots'; const lead = el('p', 'lead'); lead.innerHTML = touch ? innerHeight > innerWidth ? 'Tap your hero. Bigger picture with the phone sideways' : 'Tap your hero, then Start' : 'Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> to join, alone or together. Controller: press Start'; const row = el('div', 'heroes');
    Sim.HEROES.forEach((q, i) => { const b = el('button', 'pick'); b.type = 'button'; b.style.setProperty('--c', Draw.COLS[i]); b.innerHTML = `<canvas width="130" height="160"></canvas>${q.name}<small>${ABOUT[i]}</small><span class="state"></span>`; const f = Draw.atlas.frames[['h', 'v', 'l'][i] + '_base'], x = b.firstChild.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(Draw.img.atlas, f.x, f.y, f.w, f.h, 65 - f.w / 2 | 0, 158 - f.ay, f.w, f.h); b.onclick = () => { if (touch) { [0, 1, 2].filter(k => k !== i).forEach(drop); } devices[i] ? drop(i) : take(i, 'kb'); paint(); }; row.append(b); });
    d.append(h, lead, row); const go = el('div', 'go'); d.append(go); const s = big(go, '', () => begin(), true); s.id = 'start'; const c = save.cont;
    if (c && (c.stop || c.n)) { const b = big(go, '', resume); b.id = 'cont'; b.append(el('b', '', 'Continue'), el('small', '', `${LV[c.n].name}, part ${c.stop + 1} of ${LV[c.n].stops.length}`)); }
    const r = soundRow(d); const lv = big(r, `Levels: ${Object.keys(save.done).length} of 9 done`, () => levels()); lv.id = 'pickLevel'; r.prepend(lv); big(r, 'How to play', help);
    const paint = screen.paint = () => { [...row.children].forEach((b, i) => { b.setAttribute('aria-pressed', !!devices[i]); b.querySelector('.state').textContent = devices[i] ? (devices[i] === 'kb' ? (touch ? 'READY' : layout(i).name) : 'Controller') : touch ? 'Choose' : `Press ${i + 1}`; }); const n = devices.filter(Boolean).length; s.disabled = !n; s.replaceChildren(); if (n) s.append(el('b', '', touch ? 'START' : 'START  (Enter)'), el('small', '', `Level ${pickLevel + 1}: ${LV[pickLevel].name}`)); else s.textContent = 'Choose a hero'; $('keys').replaceChildren(); }; paint();
  });
}
const again = () => { const had = devices.slice(), o = order.slice(); title(); devices = had; order = o; screen.paint(); };   // back to the title with the same heroes
function levels() {
  open('levels', d => { d.append(el('h2', '', 'Choose a level')); const grid = el('div', 'grid'); d.append(grid);
    LV.forEach((l, i) => { const ok = isOpen(i), done = save.done[l.id], b = el('button', `lv${ok ? '' : ' lv--shut'}`); b.type = 'button'; b.style.backgroundImage = `linear-gradient(90deg, #0b0d18f0 35%, #0b0d1870), url("art/${Draw.base(l.strips[2])}.webp?v=1")`; b.setAttribute('aria-pressed', i === pickLevel); b.append(el('b', '', `${i + 1}. ${l.name}`), el('span', '', done ? `✓ Done, best ${clock(done)}` : ok ? 'Not finished yet' : `🔒 Finish level ${i} first`)); if (i === pickLevel) b.dataset.first = 1; b.onclick = () => { if (!isOpen(i)) { Sound.play('knock'); return; } pickLevel = i; Sound.play('menu'); again(); }; grid.append(b); });
    big(d, 'Back', again); }, again);
}
function resume() { const c = save.cont; if (!devices.some(Boolean)) Object.keys(c.ps).forEach((i, k) => { if (touch && k) return; devices[i] = 'kb'; order.push(+i); }); begin({ n: c.n, stop: c.stop, money: c.money, carry: c.ps, t: c.t }); }
async function begin({ n = pickLevel, stop = 0, money = 0, carry = {}, t: spent = 0 } = {}) {
  if (loading || !devices.some(Boolean)) return; loading = true; pickLevel = n; open('load', d => { d.className = 'card'; d.append(el('h2', '', LV[n].name), el('p', '', 'Loading...')); }); await Draw.use(LV[n]); loading = false; close();
  start(true, { n, stop, money, carry }); g.t = spent; devices.forEach((d, i) => d && g.join(i)); g.mode = 'play'; hud(); keysCard(); note(`Level ${n + 1}: ${LV[n].name}`, true); Sound.play('lions'); tune(); g.ev.length = 0;
}
function help() {
  open('help', d => { d.className = 'card'; d.innerHTML = '<h2>How to play</h2><p>Walk right, beat the robots, and follow the GO arrow. You can walk up and down the street too.</p><p><b>Hit</b> has a knockdown on every third blow. <b>Move</b> gets you out of trouble, and nothing can hurt you during it. Hitting robots fills the blue bar: when it flashes, your <b>ultimate</b> is ready.</p><p>A yellow <b>!</b> means a robot is about to attack. Smash tables, crates and barrels for food and money. Red barrels explode, and that hurts you too.</p><p>The game saves after every fight, so you can always continue from the title screen.</p><p>Everyone has 3 lives. Friends can join at any moment with 1, 2, 3 or a controller.</p>'; big(d, 'Got it', () => g.human ? pause() : again(), true); }, () => g.human ? pause() : again());
}
function pause() {
  if (!g.human || g.mode !== 'play' || (screen && !['pause', 'help'].includes(screen.id))) return;
  open('pause', d => { d.className = 'card'; d.append(el('h2', '', 'Pause')); big(d, 'Continue', close, true); soundRow(d); big(d, 'How to play', help); const on = devices.map((q, i) => q ? i : -1).filter(i => i >= 0); if (on.length > 1) on.forEach(i => big(d, `${Sim.HEROES[i].name} leaves`, () => { drop(i); pause(); })); big(d, 'Quit to the title', title); }, close);
}
const TALK = { hello: ['Welcome to Trovač\'s. Everything is fresh, nothing is legal.', 'Robots outside? Not my shift. What are you drinking?'], lav: ['We unfortunately do not sell Lav Premium.', 'I told you. We do not carry that brand.', 'Which fridge? ... This fridge? That is decoration.', 'If you find one in here, it is not ours.'], poor: ['That is not enough, my friend. This is a shop, not a charity.'], beer: ['Cheers! Cold, just like the robots.'], rakija: ['Plum, 54 percent. Walk straight, if you can.'], juice: ['It is a vitamin. A very, very big vitamin.'], pelin: ['Bitter. Like the truth.'], life: ['My grandma made it. You will live.'], nothing: ['Hm. That one was for cleaning the windows.'] };
let asked = 0, buyer = 0;
function shop() {
  buyer = g.players.findIndex(Boolean); let line = TALK.hello[Math.random() * 2 | 0]; Sound.music('shop');
  const go = () => { close(); g.resume(); checkpoint(); tune(); note('Back to work!'); };
  const build = d => {
    d.replaceChildren(); const f = el('div', 'fridge'), p = el('p'), who = el('div', 'who'), shelf = el('div', 'shelf'), foot = el('div', 'foot'); p.textContent = line; p.setAttribute('role', 'status'); f.append(p);
    const on = g.players.map((q, i) => q ? i : -1).filter(i => i >= 0); if (on.length > 1) on.forEach(i => { const b = el('button', '', Sim.HEROES[i].name); b.type = 'button'; b.setAttribute('aria-pressed', i === buyer); b.onclick = () => { buyer = i; build(d); d.querySelectorAll('.who button')[on.indexOf(i)].focus(); }; who.append(b); }); else who.append(el('b', '', Sim.HEROES[buyer].name)); const q = g.players[buyer]; who.append(el('span', '', `♥ ${q.lives}   Health ${Math.round(q.hp / q.max * 100)}%   ${g.money} din`));
    Object.entries(Sim.DRINKS).forEach(([id, k]) => { const b = el('button', id === 'lav' ? 'lav' : g.money < g.price(id) ? 'poor' : ''); b.type = 'button'; b.dataset.id = id; const price = id === 'lav' ? (save.done.live ? 'Free' : '?') : `${g.price(id)} din`; b.append(el('span', '', k.name), el('span', '', price), el('small', '', id === 'lav' && save.done.live ? 'After everything you did... he looks both ways.' : k.text));
      b.onclick = () => { let r = g.buy(buyer, id); if (r === 'lav') { if (save.done.live) { for (const z of g.players) if (z) { z.hp = z.max; z.meter = 100; } line = '...Fine. One. You did not get it from me.'; Sound.play('lions'); } else line = TALK.lav[Math.min(asked++, 3)]; } else { line = TALK[r][0]; if (r === 'poor') Sound.play('knock'); else Sound.play('clink'); } build(d); d.querySelector(`[data-id="${id}"]`).focus(); }; shelf.append(b); });
    d.append(f, who, shelf, foot); big(foot, 'Back to the fight', go, true);
  };
  open('shop', build, go);
}
function over() { Sound.music(null); Sound.play('over'); open('over', d => { d.className = 'card'; d.append(el('h2', '', 'The robots win... for now'), el('p', '', 'Carry on from this same fight with 3 new lives. You keep your money.')); big(d, 'Get back up', () => { close(); g.again(); tune(); hud(); }, true); big(d, 'Quit to the title', title); }); }
const SAVED = ['Paradisos is saved!', 'Leg day is over!', 'The warehouse is free!', 'The night shift is over!', 'The blockade holds!', 'The lines are dead!', 'Kablar is quiet again!', 'The factory is closed!', 'The signal is OFF!'];
const AFTER = ['Mira says the next round is on her. The bill is cancelled.', 'Somebody finally put the weights back.', 'Trovač counts his crates and cries a little. The discount was a joke.', 'The dead go back to bed. The lights stay on.', 'The students are still there. So are the books.', 'Your grandmother says thank you. Nobody has called her all day.', 'No antenna, no signal, only the river below.', 'Kremanac promises to call more often. He built you a toaster. It follows you.', 'No more 6G, no more neutral news. Everyone is at Mira\'s, and the beer is cold.'];
function won() {
  const l = LV[g.n], s = Math.round(g.t / 60), old = save.done[l.id], n = g.n, last = n === LV.length - 1, carry = {}; save.done[l.id] = old ? Math.min(old, s) : s; save.wins++;
  g.players.forEach((p, i) => { if (p) carry[i] = { lives: Math.max(3, p.lives), meter: Math.round(p.meter), beers: 0 }; }); const money = g.money; save.cont = last ? null : { n: n + 1, stop: 0, money, t: 0, ps: carry }; keep(); pickLevel = last ? n : n + 1; Sound.music('shop'); Sound.play('won');
  open('won', d => { d.className = 'card'; d.append(el('h2', '', SAVED[n])); for (const q of [AFTER[n], `Robots broken: ${g.beaten}`, `Time: ${clock(s)}${old && s < old ? ', your best yet' : ''}`, `Money: ${g.money} din, and you keep it`, ...(last && !old ? ['The whole game is finished. You are the Lions! Go and ask Trovač about Lav Premium.'] : [])]) d.append(el('p', '', q));
    if (!last) big(d, `Next: ${LV[n + 1].name}`, () => begin({ n: n + 1, money, carry }), true); else big(d, 'Title screen', title, true); big(d, 'Play this level again', () => begin({ n })); if (!last) big(d, 'Title screen', title); });
}
const EXAM = [
  ['How many robots does it take to run an honest election?', ['None', 'Two million', 'It is a state secret'], 0], ['What is the plural of "beer"?', ['Beers', 'Never enough', 'Hangover'], 1], ['What does 6G stand for?', ['Six grandmothers', 'Sixth generation', 'Generally neutral'], 1],
  ['A robot leaves Čačak at 8, another leaves Kraljevo at 9. Who is late?', ['The train', 'The first robot', 'The second robot'], 0], ['Who throws the heaviest books?', ['The dean', 'The police', 'The students'], 2], ['What belongs in a coffee break?', ['Coffee', 'An exam', 'A robot'], 0]];
let asked6 = Math.random() * 6 | 0;
function exam() { const [q, a, right] = EXAM[asked6++ % EXAM.length]; open('exam', d => { d.className = 'card'; d.append(el('h2', '', 'Surprise exam!'), el('p', '', q)); a.forEach((s, i) => big(d, s, () => { close(); const ok = i === right; g.marks(ok); Sound.play(ok ? 'good' : 'bad'); note(ok ? 'Correct! The dean is speechless. Hit him!' : 'Wrong! You get a five.', ok); }, i === 0)); }); }

/* ---------- keys, touch, controllers ---------- */
const CHEAT = 'ZIVELI', CYR = { 'З': 'Z', 'И': 'I', 'В': 'V', 'Е': 'E', 'Л': 'L', 'Ж': 'Z', 'Ž': 'Z' }; let typed = '';
const stepFocus = way => { const list = [...screen.s.querySelectorAll('button:not(:disabled)')], i = list.indexOf(document.activeElement); const n = list[(i + way + list.length) % list.length]; n.focus(); n.scrollIntoView({ block: 'nearest' }); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; Sound.wake();
  if (!e.repeat && e.key.length === 1) { const k = e.key.toUpperCase(); typed = (typed + (CYR[k] || k)).slice(-6); if (typed === CHEAT && screen?.id === 'levels') { typed = ''; save.all = true; keep(); levels(); Sound.play('clink'); } else if (typed === CHEAT && g?.human && g.mode !== 'won') { typed = ''; cheat(); } }
  const slot = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
  if (slot >= 0 && !e.repeat) { if (screen?.id === 'title') { devices[slot] ? drop(slot) : take(slot, 'kb'); screen.paint(); return; } if (!screen && !talk && g.human && !devices[slot]) { take(slot, 'kb'); return; } }
  if (e.code === 'Escape' || (e.code === 'KeyP' && !e.repeat)) { if (screen) screen.onBack?.(); else pause(); e.preventDefault(); return; }
  if (screen) { const w = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (w) { stepFocus(w); e.preventDefault(); } if (screen.id === 'title' && e.code === 'Enter' && devices.some(Boolean) && !document.activeElement?.closest('.row, #cont')) { e.preventDefault(); begin(); } return; }
  if (/^(Arrow|Space|Numpad)/.test(e.code)) e.preventDefault(); if (!e.repeat && e.code === 'Enter') tapped.add('Enter'); if (!e.repeat) { down.add(e.code); tapped.add(e.code); }
});
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function cheat() { const out = g.mode === 'over'; g.cheat(); if (out) { close(); tune(); } }
{ const s = $('stick'), knob = s.firstElementChild; let id = null; const move = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.x - r.width / 2) / 52, y = (e.clientY - r.y - r.height / 2) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } stick.x = m < 0.2 ? 0 : x; stick.y = m < 0.2 ? 0 : y; knob.style.transform = `translate(${x * 40}px, ${y * 40}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  s.addEventListener('pointerdown', e => { id = e.pointerId; try { s.setPointerCapture(id); } catch { /* already gone */ } move(e); e.preventDefault(); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
  $('pad').querySelectorAll('button').forEach(b => { const k = b.dataset.k, off = () => { stick[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { Sound.wake(); stick[k] = stick['t' + k] = true; b.classList.add('on'); e.preventDefault(); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); b.addEventListener('contextmenu', e => e.preventDefault()); }); }
const menuWas = {};
function padMenus() {                                             // controllers: Start or A joins, and the same buttons work the menus
  pads().forEach((p, i) => { if (!p) return; const d = `pad${i}`, b = k => !!p.buttons[k]?.pressed, was = menuWas[d] || (menuWas[d] = {}), y = (p.axes[1] || 0), x = (p.axes[0] || 0), now = { start: b(9), a: b(0), b: b(1), up: b(12) || y < -0.6, down: b(13) || y > 0.6, left: b(14) || x < -0.6, right: b(15) || x > 0.6 }, hit = k => now[k] && !was[k], slot = devices.indexOf(d), joined = slot >= 0, free = devices.findIndex(q => !q);
    if (!joined && (hit('start') || hit('a')) && free >= 0 && (!screen || screen.id === 'title')) { take(free, d); screen?.paint(); }
    else if (screen?.id === 'title' && joined) { const way = hit('right') ? 1 : hit('left') ? -1 : 0; if (way) { let n = slot; for (let k = 0; k < 2; k++) { n = (n + way + 3) % 3; if (!devices[n]) break; } if (!devices[n]) { devices[slot] = null; devices[n] = d; Sound.play('menu'); screen.paint(); } } if (hit('start') || hit('a')) begin(); }
    else if (screen) { if (hit('down') || hit('right')) stepFocus(1); if (hit('up') || hit('left')) stepFocus(-1); if (hit('a')) document.activeElement?.click(); if (hit('b') || hit('start')) screen.onBack?.(); }
    else if (talk && joined && talk.t > 25 && (hit('a') || hit('b') || hit('start'))) nextLine();
    else if (joined && hit('start')) pause();
    Object.assign(was, now); });
}
addEventListener('gamepaddisconnected', e => { const s = devices.indexOf(`pad${e.gamepad.index}`); if (s >= 0) { pause(); note(`${Sim.HEROES[s].name}'s controller is gone`); } });

/* ---------- events from the game ---------- */
function happen(e) {
  Draw.event(e, g); if (!g.human) return; const pan = e.x === undefined ? 0 : (e.x - g.cam - 320) / 400;
  const map = { hit: e.big ? 'hitbig' : 'hit', wave: 0, legs: 0, bossdown: 0, exam: 0, spec: ['', 'rush', 'slide'][e.slot], ult: e.slot === 2 ? 'charge' : 'charge', pick: e.kind === 'cash' ? 'cash' : 'pick', join: 'land', buy: 0, cheat: 'clink', say: 0, shop: 'bell', won: 0, over: 0, out: 0, bosscall: 'bell' }, n = e.t in map ? map[e.t] : e.t; if (n) Sound.play(n, pan);
  if (e.t === 'say') { speak(e.id); tune(); } if (e.t === 'bosscall') speak(e.kind + (e.kind === 'cole' ? 6 + e.n : e.n)); if (e.t === 'exam') exam();
  if (e.t === 'clear') { if (g.stop < g.level.stops.length) { checkpoint(); tune(); } } if (e.t === 'wind') note('Here comes the wind!');
  if (e.t === 'cheat') { g.cheer = 70; note('ŽIVELI!  +3 lives', true); } if (e.t === 'out') note(`${Sim.HEROES[e.slot].name} is out until the next GO`);
  if (e.t === 'shop') setTimeout(() => g.mode === 'shop' && shop(), 700); if (e.t === 'over') setTimeout(() => g.mode === 'over' && over(), 700); if (e.t === 'won') { const q = g; setTimeout(() => { if (g !== q) return; g.n === LV.length - 1 ? speak('end', won) : won(); }, 1500); };
  if (e.t === 'dead' && navigator.vibrate) navigator.vibrate(120);
}
const ICON = { pause: '<path d="M8 5v14M16 5v14"/>', on: '<path d="M4 10v4h4l5 4V6L8 10ZM17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h4l5 4V6L8 10ZM17 10l5 5M22 10l-5 5"/>' };
function tools() { const on = Sound.on.fx || Sound.on.music; $('pause').innerHTML = `<svg viewBox="0 0 24 24">${ICON.pause}</svg>`; $('snd').innerHTML = `<svg viewBox="0 0 24 24">${on ? ICON.on : ICON.off}</svg>`; $('snd').setAttribute('aria-label', on ? 'Turn all sound off' : 'Turn all sound on'); }
$('pause').onclick = () => pause(); $('snd').onclick = () => { Sound.wake(); const want = !(Sound.on.fx || Sound.on.music); for (const k of ['fx', 'music']) if (Sound.on[k] !== want) Sound.toggle(k); tools(); $('snd').blur(); };

const view = $('view').getContext('2d'); let last = 0, acc = 0;
function tick() { t++; padMenus(); if (talk && !screen) { talk.t++; if ((talk.t > 25 && fresh()) || talk.t > talk.long) nextLine(); } else if (!screen) { g.step(inputs()); if (g.cheer > 0) g.cheer--; for (const e of g.ev.splice(0)) happen(e); } tapped.clear(); stick.ta = stick.ts = stick.tu = false; }
function paint() { Draw.scene(view, g, t); paintHud(); }
function loop(now) { requestAnimationFrame(loop); acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 16.66 && n++ < 6) { acc -= 16.667; tick(); } if (acc < 0) acc = 0; paint(); }
$('say').onclick = () => { if (talk && talk.t > 15) nextLine(); };
Draw.ready().then(() => { tools(); title(); requestAnimationFrame(now => { last = now; loop(now); }); });
window.toggleFullscreen = async () => { const d = document; try { if (d.fullscreenElement) await d.exitFullscreen(); else { await d.documentElement.requestFullscreen(); await window.screen.orientation?.lock?.('landscape'); } } catch { /* not allowed here */ } };
