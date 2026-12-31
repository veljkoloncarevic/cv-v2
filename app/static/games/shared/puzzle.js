// Shared by the puzzle games: lofi music, sound effects, toolbar, clock, dialogs, confetti,
// coins, the shop, medals, streaks and the daily challenge.
// After changing this file or puzzle.css, raise the ?v= number where the games load them.
const Puzzle = (() => {
  // ---------- Saving ----------
  function load(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch { return fallback; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  // ---------- Lofi music ----------
  // Chords: one per bar, bass note first, as MIDI note numbers. Steps: 16 per bar.
  const MUSIC_VOLUME = 0.85;
  const TUNES = [
    { name: 'Rainy window', price: 0, bpm: 74, scale: [69, 72, 74, 76, 79, 81],
      chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [36, 55, 59, 62, 64]],
      kick: 'x.....x...x.....', snare: '....x.......x...', keys: 'x.....x.........', bass: { 0: 0, 6: 0, 10: 7 } },
    { name: 'Night tram', price: 40, bpm: 80, scale: [67, 70, 72, 74, 77, 79],
      chords: [[43, 58, 62, 65, 69], [36, 58, 62, 64, 67], [41, 57, 60, 64, 67], [46, 57, 60, 62, 65]],
      kick: 'x..x......x.....', snare: '....x.......x..x', keys: 'x..x............', bass: { 0: 0, 3: 0, 8: 7, 14: 12 } },
    { name: 'Tea break', price: 60, bpm: 70, scale: [71, 74, 76, 78, 81, 83],
      chords: [[43, 59, 62, 66, 69], [42, 57, 61, 64, 69], [40, 55, 59, 62, 66], [38, 54, 57, 61, 64]],
      kick: 'x.......x.x.....', snare: '....x.......x...', keys: 'x.......x.......', bass: { 0: 0, 8: 0, 11: 7 } },
    { name: 'Slow Sunday', price: 80, bpm: 77, scale: [68, 70, 72, 75, 77, 80],
      chords: [[37, 56, 60, 63, 65], [36, 55, 58, 63, 67], [46, 56, 61, 65, 68], [39, 55, 58, 61, 65]],
      kick: 'x.....x..x......', snare: '....x.......x...', keys: 'x.....x...x.....', bass: { 0: 0, 6: 7, 9: 0, 14: -2 } },
    { name: 'Page turner', price: 50, bpm: 72, scale: [67, 70, 72, 75, 77, 79],
      chords: [[36, 58, 62, 63, 67], [41, 56, 60, 63, 67], [46, 56, 60, 62, 67], [39, 58, 62, 65, 67]],
      kick: 'x......x..x.....', snare: '....x.......x...', keys: 'x......x........', bass: { 0: 0, 7: 0, 10: 7 } },
    { name: 'Late library', price: 100, bpm: 68, scale: [69, 71, 74, 76, 78, 81],
      chords: [[38, 54, 57, 61, 64], [35, 54, 57, 61, 62], [43, 54, 59, 62, 66], [45, 55, 59, 62, 66]],
      kick: 'x.....x.x.......', snare: '....x.......x.x.', keys: 'x.....x.........', bass: { 0: 0, 6: 7, 12: 12 } },
  ];
  const TUNE_BARS = 32;
  const pitch = note => 440 * 2 ** ((note - 69) / 12);
  let audio = null, player = null;
  let musicOn = load('puzzle-music', true), soundOn = load('puzzle-sound', true);

  function buildPlayer(ac) {
    const bus = ac.createGain(), warmth = ac.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 3400;
    bus.gain.value = MUSIC_VOLUME;
    bus.connect(warmth).connect(ac.destination);
    const wobble = ac.createOscillator(), wobbleDepth = ac.createGain();  // a slightly worn tape
    wobble.frequency.value = 0.45;
    wobbleDepth.gain.value = 7;
    wobble.connect(wobbleDepth);
    wobble.start();
    const noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const vinyl = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), v = vinyl.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = (Math.random() * 2 - 1) * 0.05;
    for (let k = 0; k < 46; k++) {
      const at = Math.floor(Math.random() * (v.length - 90)), loud = 0.2 + Math.random() * 0.6;
      for (let i = 0; i < 80; i++) v[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / 14);
    }
    const crackle = ac.createBufferSource(), crackleGain = ac.createGain();
    crackle.buffer = vinyl;
    crackle.loop = true;
    crackleGain.gain.value = 0.05;
    crackle.connect(crackleGain).connect(bus);
    crackle.start();

    function shape(t, length, volume, attack) {
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      g.connect(bus);
      return g;
    }
    function note(freq, t, length, volume, type, { slide, attack = 0.012, tape = true } = {}) {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + length * 0.5);
      if (tape) wobbleDepth.connect(o.detune);
      o.connect(shape(t, length, volume, attack));
      o.start(t);
      o.stop(t + length);
    }
    function hiss(t, length, volume, type, freq) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter();
      s.buffer = noise;
      f.type = type;
      f.frequency.value = freq;
      s.connect(f).connect(shape(t, length, volume, 0.003));
      s.start(t, Math.random() * 3);
      s.stop(t + length);
    }
    let walk = 2;
    function playStep(tune, step, t, beat) {
      const s = step % 16, bar = Math.floor(step / 16), [root, ...notes] = tune.chords[bar % tune.chords.length];
      if (s % 2) t += beat * 0.07;                         // swing
      if (tune.keys[s] === 'x') {
        notes.forEach((n, i) => {
          const at = t + i * 0.014 + Math.random() * 0.008, length = beat * (s ? 1.6 : 2.6);
          note(pitch(n), at, length, 0.1, 'triangle');
          note(pitch(n + 12), at, length * 0.5, 0.022, 'sine');
        });
      }
      if (s in tune.bass) note(pitch(root + tune.bass[s]), t, beat * 1.3, 0.34, 'triangle', { attack: 0.02 });
      if (bar >= 2) {                                      // the drums join after two bars
        if (tune.kick[s] === 'x') note(105, t, 0.3, 0.42, 'sine', { slide: 44, attack: 0.004, tape: false });
        if (tune.snare[s] === 'x') hiss(t, 0.17, 0.2, 'bandpass', 1900);
        if (s % 2 === 0) hiss(t, 0.05, s % 4 ? 0.075 : 0.045, 'highpass', 7000);
      }
      if (bar % 8 >= 4 && s % 2 === 0 && Math.random() < 0.34) {  // an improvised melody, four bars on, four off
        walk = Math.max(0, Math.min(tune.scale.length - 1, walk + Math.floor(Math.random() * 5) - 2));
        note(pitch(tune.scale[walk]), t, beat * 1.4, 0.12, 'sine', { attack: 0.02 });
      }
    }
    return { ac, bus, playStep, step: 0, next: 0, tune: ownedTunes()[Math.floor(Math.random() * ownedTunes().length)] };
  }
  function schedule() {
    if (!musicOn || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (player.next < now) player.next = now + 0.08;
    while (player.next < now + 0.35) {
      const tune = TUNES[player.tune], beat = 60 / tune.bpm;
      player.playStep(tune, player.step++, player.next, beat);
      player.next += beat / 4;
      if (player.step >= TUNE_BARS * 16) skipTune();
    }
  }
  const ownedTunes = () => [...TUNES.keys()].filter(i => owns('music', i));
  function playTune(i) {
    player.tune = i;
    player.step = 0;
  }
  function skipTune() {
    const mine = ownedTunes();
    playTune(mine[(mine.indexOf(player.tune) + 1) % mine.length]);
  }
  function wakeAudio() {     // browsers only allow sound after a tap or key press
    try {
      if (!audio) {
        audio = new AudioContext();
        player = buildPlayer(audio);
        player.bus.gain.value = musicOn ? MUSIC_VOLUME : 0;
        setInterval(schedule, 60);
      }
      if (audio.state !== 'running' && !document.hidden) audio.resume();
    } catch {}
  }
  addEventListener('pointerdown', wakeAudio, true);
  addEventListener('keydown', wakeAudio, true);
  document.addEventListener('visibilitychange', () => {
    if (audio) document.hidden ? audio.suspend() : audio.resume();
  });

  // ---------- Sound effects ----------
  const SOUNDS = {           // [frequency, start, length, volume]
    tap: [[520, 0, 0.07, 0.07]],
    place: [[440, 0, 0.1, 0.12], [660, 0.03, 0.12, 0.08]],
    erase: [[330, 0, 0.1, 0.08]],
    wrong: [[196, 0, 0.16, 0.13], [185, 0.05, 0.18, 0.1]],
    match: [[587, 0, 0.16, 0.13], [880, 0.07, 0.24, 0.11]],
    coins: [[988, 0, 0.08, 0.1], [1319, 0.07, 0.25, 0.1]],
    line: [[523, 0, 0.18, 0.11], [659, 0.07, 0.18, 0.11], [784, 0.14, 0.3, 0.11]],
    win: [[523, 0, 0.25, 0.14], [659, 0.12, 0.25, 0.14], [784, 0.24, 0.25, 0.14], [1047, 0.36, 0.7, 0.14]],
  };
  function sound(name) {
    if (!soundOn || !audio) return;
    for (const [freq, start, length, volume] of SOUNDS[name]) {
      const t = audio.currentTime + start, o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + length);
    }
  }
  function buzz(pattern) {
    try { if (matchMedia('(pointer: coarse)').matches) navigator.vibrate(pattern); } catch {}
  }

  // ---------- Toolbar ----------
  const ICONS = {
    help: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1"/><circle cx="12" cy="12" r="10"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.500 10.500Z"/>',
    sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500ZM16 9a4.500 4.500 0 0 1 0 6M18.500 6a9 9 0 0 1 0 12"/>',
    mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
    musicOff: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/><path d="M3 3l18 18"/>',
    next: '<path d="M5 5l9 7-9 7ZM18.500 5v14"/>',
    undo: '<path d="M8 5 3.500 9.500 8 14M4 9.500h10a6 6 0 0 1 0 12h-3"/>',
    hint: '<path d="M9 18h6M10 21.500h4M8.500 15a6.500 6.500 0 1 1 7 0c-.5.5-.7 1.500-.7 3H9.200c0-1.500-.2-2.500-.7-3Z"/>',
    notes: '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19ZM14 6.500l3.500 3.500"/>',
    erase: '<path d="M9 5h12v14H9l-6-7ZM12 9.500l5 5M17 9.500l-5 5"/>',
    shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18.500 4.500 21 7l-2.500 2.500M18.500 14.500 21 17l-2.500 2.500"/>',
    fresh: '<path d="M12 5v14M5 12h14"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 4.500 19 12 7 19.500Z"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  function toolbar(place, { help }) {
    const add = (label, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tool';
      b.onclick = () => { onClick(); show(); };
      b.label = label;
      place.append(b);
      return b;
    };
    const dark = () => document.documentElement.dataset.theme === 'dark';
    const helpButton = add('How to play', help);
    const theme = add('', () => {
      document.documentElement.dataset.theme = dark() ? 'light' : 'dark';
      store('puzzle-theme', document.documentElement.dataset.theme);
    });
    const effects = add('', () => { soundOn = !soundOn; store('puzzle-sound', soundOn); sound('tap'); });
    const music = add('', () => {
      musicOn = !musicOn;
      store('puzzle-music', musicOn);
      if (player) player.bus.gain.setTargetAtTime(musicOn ? MUSIC_VOLUME : 0, audio.currentTime, 0.05);
      if (musicOn && player) toast(`Playing: ${TUNES[player.tune].name}`);
    });
    const next = add('Next tune', () => {
      if (!player) return;
      skipTune();
      toast(`Playing: ${TUNES[player.tune].name}`);
    });
    function show() {
      const set = (b, image, label) => { b.innerHTML = icon(image); b.title = label; b.setAttribute('aria-label', label); };
      set(helpButton, 'help', 'How to play');
      set(theme, dark() ? 'sun' : 'moon', dark() ? 'Switch to light mode' : 'Switch to dark mode');
      set(effects, soundOn ? 'sound' : 'mute', soundOn ? 'Turn sound effects off' : 'Turn sound effects on');
      set(music, musicOn ? 'music' : 'musicOff', musicOn ? 'Turn music off' : 'Turn music on');
      set(next, 'next', 'Next tune');
      next.hidden = !musicOn || ownedTunes().length < 2;
    }
    show();
    addEventListener('puzzle-shop', show);
  }
  document.documentElement.dataset.theme = load('puzzle-theme', 'light');

  // ---------- Clock: counts only while you are actually playing, not in the shop or help ----------
  function clock(onChange) {
    let last = 0;
    const c = {
      ms: 0, running: false, paused: false,
      start() { if (!c.running) { c.running = true; last = performance.now(); onChange(); } },
      stop() { c.count(); c.running = false; onChange(); },
      reset(ms = 0) { c.ms = ms; c.running = c.paused = false; onChange(); },
      add(ms) { c.ms += ms; onChange(); },
      pause(on) { c.count(); c.paused = on; onChange(); },
      count() {
        const now = performance.now();
        // A long gap means the tab or phone was asleep, so it isn't counted.
        if (c.running && !c.paused && !document.hidden && !document.querySelector('dialog[open]') && now - last < 10000) c.ms += now - last;
        last = now;
      },
    };
    setInterval(() => { if (c.running && !c.paused) { c.count(); onChange(); } }, 250);
    return c;
  }
  function time(ms) {
    if (ms === null || ms === undefined) return '--:--';
    const s = Math.floor(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  // ---------- Messages ----------
  function ask({ title, text = [], buttons }) {   // resolves to the chosen button's value, or null
    return new Promise(resolve => {
      const d = document.createElement('dialog'), h = document.createElement('h2'), row = document.createElement('div');
      d.className = 'dialog';
      h.textContent = title;
      h.id = 'dialog-title';
      d.setAttribute('aria-labelledby', h.id);
      row.className = 'dialog__buttons';
      d.append(h);
      for (const line of text) {
        const p = document.createElement('p');
        p.textContent = line;
        d.append(p);
      }
      let choice = null;
      buttons.forEach(([label, value], i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = i ? 'button button--quiet' : 'button';
        b.textContent = label;
        b.onclick = () => { choice = value; d.close(); };
        row.append(b);
      });
      d.append(row);
      d.addEventListener('close', () => { d.remove(); resolve(choice); });
      document.body.append(d);
      d.showModal();
    });
  }
  let toastTimer = 0;
  function toast(message) {
    let t = document.querySelector('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
    }
    const place = document.querySelector('dialog[open]') || document.body;   // an open dialog covers everything else
    if (t.parentNode !== place) place.append(t);
    t.textContent = message;
    t.classList.add('toast--on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('toast--on'), 2200);
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#e5484d', '#f5a524', '#46a758', '#3b82f6', '#a855f7', '#ffd60a'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 6]};--drift:${(Math.random() - 0.5) * 160}px;` +
        `animation-duration:${1.8 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.5}s`;
      p.addEventListener('animationend', () => p.remove());
      document.body.append(p);
    }
  }

  // Called by "Play full screen" on the website's game page.
  window.toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {}
  };
  addEventListener('contextmenu', e => { if (matchMedia('(pointer: coarse)').matches) e.preventDefault(); });

  // ---------- Coins and shop ----------
  // The puzzle games share one wallet and the music. Always read from storage, so two open tabs agree.
  const HINT_PACK = 3, HINT_PRICE = 15, FREE_HINTS = 3;
  const coins = () => load('puzzle-coins', 0);
  const hints = () => load('puzzle-hints', FREE_HINTS);
  const owned = () => load('puzzle-owned', []);
  const using = key => load('puzzle-using', {})[key];
  const changed = () => dispatchEvent(new Event('puzzle-shop'));
  function owns(key, id) {
    return (key === 'music' && id === 0) || owned().includes(`${key}:${id}`);
  }
  function earn(amount) { store('puzzle-coins', coins() + amount); changed(); }
  function spendHint() {     // false when there are none left
    if (hints() < 1) return false;
    store('puzzle-hints', hints() - 1);
    changed();
    return true;
  }
  function pay(price) {
    if (coins() < price) {
      sound('wrong');
      toast(`You need ${price - coins()} more coins`);
      return false;
    }
    store('puzzle-coins', coins() - price);
    sound('coins');
    return true;
  }
  // shelves: [{ key, title, items: [{ id, name, price, look }] }]. The first item of each is free.
  // The chosen item becomes data-<key> on <html>, which the game's CSS uses.
  function applyLooks(shelves) {
    for (const { key, items } of shelves) {
      const item = items.find(i => i.id === using(key) && (!i.price || owns(key, i.id))) || items[0];
      document.documentElement.dataset[key] = item.id;
    }
  }
  function shop(shelves) {
    if (document.querySelector('dialog[open]')) return;
    const d = document.createElement('dialog');
    d.className = 'dialog shop';
    d.setAttribute('aria-label', 'Shop');
    d.innerHTML = '<div class="shop__top"><h2>Shop</h2><b class="coins"></b><button class="button" type="button">Done</button></div><div class="shop__list"></div>';
    d.querySelector('button').onclick = () => d.close();
    const list = d.querySelector('.shop__list');
    function item(row, { name, look = '', price, state, on, act }) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'item';
      b.innerHTML = `<span class="item__look" aria-hidden="true">${look}</span><span>${name}</span><small>${state || `<i class="coin"></i>${price}<span class="sr"> coins</span>`}</small>`;
      b.setAttribute('aria-pressed', !!on);
      b.onclick = () => { const at = [...list.querySelectorAll('.item')].indexOf(b); act(); changed(); show(); list.querySelectorAll('.item')[at].focus({ preventScroll: true }); };
      row.append(b);
    }
    function shelf(title) {
      const h = document.createElement('h3'), row = document.createElement('div');
      h.textContent = title;
      row.className = 'shop__row';
      list.append(h, row);
      return row;
    }
    function show() {
      d.querySelector('.coins').innerHTML = `<i class="coin"></i>${coins()}`;
      list.textContent = '';
      for (const { key, title, items } of shelves) {
        const row = shelf(title);
        for (const it of items) {
          const mine = !it.price || owns(key, it.id), on = document.documentElement.dataset[key] === it.id;
          item(row, { ...it, on, state: on ? 'Using' : mine ? 'Use' : '', act() {
            if (!mine) {
              if (!pay(it.price)) return;
              store('puzzle-owned', [...owned(), `${key}:${it.id}`]);
            } else sound('tap');
            store('puzzle-using', { ...load('puzzle-using', {}), [key]: it.id });
            applyLooks(shelves);
          } });
        }
      }
      const extras = shelf('Hints');
      item(extras, { name: `${HINT_PACK} hints`, look: icon('hint'), price: HINT_PRICE, act() {
        if (pay(HINT_PRICE)) { store('puzzle-hints', hints() + HINT_PACK); toast(`You have ${hints()} hints`); }
      } });
      const music = shelf('Lofi tunes');
      TUNES.forEach((t, i) => {
        const mine = owns('music', i), on = musicOn && player && player.tune === i;
        item(music, { name: t.name, look: icon('music'), price: t.price, on, state: on ? 'Playing' : mine ? 'Play' : '', act() {
          if (!mine) {
            if (!pay(t.price)) return;
            store('puzzle-owned', [...owned(), `music:${i}`]);
          }
          if (!player) return;
          musicOn = true;
          store('puzzle-music', true);
          player.bus.gain.setTargetAtTime(MUSIC_VOLUME, audio.currentTime, 0.05);
          playTune(i);
        } });
      });
    }
    show();
    d.addEventListener('close', () => { d.remove(); changed(); });
    document.body.append(d);
    d.showModal();
  }

  // ---------- Medals, streaks and the daily challenge ----------
  const MEDALS = ['Gold', 'Silver', 'Bronze'], MEDAL_COINS = [6, 4, 2];
  const DAY = 86400000;
  function day(offset = 0, from = Date.now()) {
    const d = new Date(from + offset * DAY);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const medal = (ms, targets) => targets.findIndex(s => ms < (s + 1) * 1000);   // 0 gold, 1 silver, 2 bronze, -1 none
  // What to beat next: the time for the next medal up.
  function goal(best, targets) {
    const have = best ? medal(best, targets) : -1;
    if (have === 0) return ['Medal', 'Gold'];
    const next = have < 0 ? 2 : have - 1;
    return [MEDALS[next], time(targets[next] * 1000)];
  }
  const streak = name => load(`${name}-streak`, 0);
  const endStreak = name => store(`${name}-streak`, 0);
  // Records a win and pays for it. Returns what to tell the player. date is the day a daily belongs to.
  function reward(name, mode, ms, targets, base, date = day()) {
    const bests = load(`${name}-best`, {}), key = mode === 'Daily' ? `Daily ${date}` : mode;
    const old = bests[key], record = !old || ms < old, got = medal(ms, targets);
    if (mode === 'Daily') for (const k of Object.keys(bests)) if (k.startsWith('Daily')) delete bests[k];
    if (record) bests[key] = ms;
    store(`${name}-best`, bests);
    const run = streak(name) + 1;
    store(`${name}-streak`, run);
    let days = 0;
    if (mode === 'Daily') {
      const last = load(`${name}-days`, { count: 0 });
      days = last.day === day(-1, new Date(`${date}T12:00`).getTime()) ? last.count + 1 : 1;
      store(`${name}-days`, { day: date, count: days });
    }
    const parts = [[base, 'for winning'], [got < 0 ? 0 : MEDAL_COINS[got], got < 0 ? '' : `for ${MEDALS[got].toLowerCase()}`],
      [Math.min(run - 1, 5), 'for your streak'], [old && record ? 3 : 0, 'for a new best']].filter(p => p[0]);
    const total = parts.reduce((sum, p) => sum + p[0], 0);
    earn(total);
    return { old, record, medal: got < 0 ? '' : MEDALS[got], total, run, days,
      line: `+${total} coins: ${parts.map(p => p.join(' ')).join(', ')}.` };
  }
  const bestFor = (name, mode, date = day()) => load(`${name}-best`, {})[mode === 'Daily' ? `Daily ${date}` : mode];
  async function share(text) {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      toast('Copied. Paste it to a friend');
    } catch (e) {
      if (e.name !== 'AbortError') ask({ title: 'Your result', text: [text], buttons: [['Close', true]] });
    }
  }

  // ---------- Chance ----------
  // seeded('text', make) gives everyone the same result for the same text: used for the daily challenge.
  let random = Math.random;
  function seeded(text, make) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    random = () => {         // mulberry32
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try { return make(); } finally { random = Math.random; }
  }
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  return { load, store, sound, buzz, icon, toolbar, clock, time, ask, toast, confetti, shuffle, seeded, TUNES,
           coins, hints, spendHint, earn, shop, applyLooks, day, goal, streak, endStreak, reward, bestFor, share, buildPlayer, MUSIC_VOLUME,
           get player() { return player; }, get audio() { return audio; } };
})();
