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
    // Street beats, for the basketball game. New tunes always go last: what people own is stored by its place in this list.
    // bass and hook: [step, note, how many steps long]. Bass notes count from the bar's root. hats: x closed, o open, r a quick roll.
    // ball and shoe are bounces and squeaks that play along.
    { name: 'Open run', style: 'street', price: 0, bpm: 94, swing: 0.11,
      chords: [[40, 64, 67, 71, 74], [36, 64, 67, 71, 76], [33, 64, 67, 69, 72], [35, 63, 66, 69, 71]], stab: ['brass', 'x..x..x.........'],
      kick: 'x..x......xx....', snare: '....x.......x...', hats: 'x.xxx.x.x.xxx.o.', bass: [[0, 0, 3], [3, 0, 1], [6, 0, 2], [10, 7, 1], [11, 10, 1], [14, 12, 2]],
      hook: ['brass', [[0, 76, 2], [3, 79, 1], [6, 76, 2], [10, 74, 1], [11, 76, 3], [16, 71, 2], [19, 74, 1], [22, 71, 2], [26, 69, 1], [28, 71, 3]]], scratch: '............x.x.' },
    { name: 'Handles', style: 'street', price: 40, bpm: 102, swing: 0.06,
      chords: [[41, 63, 65, 68, 72], [41, 63, 65, 68, 72], [34, 62, 65, 68, 72], [36, 64, 67, 70, 75]], stab: ['organ', '..x..x....x..x..'],
      kick: 'x.........x.....', snare: '....x.......x...', clap: true, hats: '..x...x...x...x.', ball: 'x.x...xx..x...x.', shoe: '...x.......x.x..',
      bass: [[0, 0, 2], [3, 0, 1], [6, 10, 1], [7, 12, 1], [10, 0, 1], [13, 3, 1], [14, 5, 1]], scratch: '........x..x....',
      hook: ['organ', [[0, 77, 1], [2, 80, 1], [3, 77, 1], [6, 75, 2], [10, 72, 1], [12, 75, 1], [14, 77, 4], [22, 75, 1], [24, 72, 1], [26, 70, 1], [28, 72, 3]]] },
    { name: 'Blacktop', style: 'street', price: 60, bpm: 88, swing: 0.14,
      chords: [[36, 60, 63, 67, 72], [32, 60, 63, 68, 72], [41, 60, 65, 68, 72], [31, 59, 62, 67, 71]], arp: ['piano', 'x.xx..x.x.x...x.'],
      kick: 'x.x.......x..x..', snare: '....x.......x...', hats: 'x.x.x.x.x.x.x.xo', bass: [[0, 0, 2], [2, 0, 2], [7, 12, 1], [10, 0, 2], [13, 7, 2]],
      hook: ['strings', [[0, 79, 6], [6, 77, 2], [8, 75, 6], [14, 74, 2], [16, 75, 6], [22, 72, 2], [24, 72, 7], [32, 77, 6], [38, 75, 2], [40, 72, 6], [46, 75, 2], [48, 74, 8], [56, 71, 7]]], scratch: '..........x...x.' },
    { name: 'Crunch time', style: 'street', price: 80, bpm: 142, swing: 0,
      chords: [[38, 62, 65, 69], [38, 62, 65, 69], [34, 62, 65, 70], [33, 61, 64, 69]], pad: 'strings',
      kick: 'x.....x...x.....', snare: '........x.......', clap: true, hats: 'x.x.x.x.x.xrx.xr', deep: true, bass: [[0, 0, 6], [6, 0, 4], [10, 0, 5]],
      hook: ['bell', [[0, 74, 2], [2, 77, 2], [4, 81, 4], [8, 79, 2], [10, 77, 4], [14, 76, 2], [16, 74, 6], [22, 77, 2], [24, 76, 4], [28, 69, 4], [32, 74, 2], [34, 77, 2], [36, 82, 4], [40, 81, 2], [42, 77, 4], [46, 74, 2], [48, 76, 6], [54, 73, 2], [56, 69, 7]]] },
    { name: 'Above the rim', style: 'street', price: 80, bpm: 96, swing: 0.05,
      chords: [[31, 58, 62, 65, 70], [31, 58, 62, 65, 70], [36, 58, 63, 67, 70], [38, 57, 60, 66, 72]], stab: ['organ', 'x.....x...x.....'],
      kick: 'x......x.xx.....', snare: '....x.......x...', clap: true, hats: 'x.x.x.x.x.x.x.o.', bass: [[0, 0, 2], [2, 12, 1], [3, 0, 2], [6, 0, 1], [8, 0, 1], [10, 10, 1], [11, 12, 1], [14, 7, 2]],
      hook: ['whistle', [[0, 86, 3], [3, 84, 1], [4, 82, 3], [8, 79, 5], [14, 82, 2], [16, 84, 6], [24, 82, 2], [26, 79, 6], [32, 86, 3], [35, 87, 1], [36, 84, 3], [40, 82, 5], [46, 79, 2], [48, 81, 6], [56, 78, 7]]] },
    { name: 'Game seven', style: 'street', price: 120, bpm: 84, swing: 0.04,
      chords: [[38, 62, 65, 69, 74], [34, 62, 65, 70, 74], [31, 62, 67, 70, 74], [33, 61, 64, 69, 73]], pad: 'strings', arp: ['strings', 'x.x.x.x.x.x.x.x.'],
      kick: 'x..x...x..x.....', snare: '....x.......x..x', hats: 'x.x.x.xrx.x.x.x.', deep: true, bass: [[0, 0, 3], [3, 0, 4], [10, 0, 5]],
      hook: ['brass', [[0, 69, 3], [3, 74, 5], [10, 76, 2], [12, 77, 4], [16, 77, 3], [19, 74, 5], [26, 76, 2], [28, 77, 4], [32, 79, 3], [35, 77, 5], [42, 76, 2], [44, 74, 4], [48, 76, 6], [56, 73, 7]]] },
    // Football tunes, for Pocket Cup. claps, surdo (s loud, m soft), tamb, agogo (h high, l low), shaker, pea (a whistle) and roll (soft snares) are extra drums.
    { name: 'Terrace', style: 'football', price: 0, bpm: 112, swing: 0,
      chords: [[36, 60, 64, 67, 72], [36, 60, 64, 67, 72], [41, 60, 65, 69, 72], [43, 59, 62, 67, 71]], stab: ['organ', 'x.....x...x.....'],
      kick: 'x...x...x...x...', snare: '................', hats: '................', claps: 'x...x...x.x.x...', surdo: 's.......s.......', bass: [[0, 0, 4], [6, 0, 2], [8, 0, 4], [12, 7, 3]],
      hook: ['crowd', [[0, 67, 4], [4, 72, 4], [8, 71, 2], [10, 72, 2], [12, 76, 4], [16, 74, 4], [20, 72, 4], [24, 67, 7], [32, 69, 4], [36, 72, 4], [40, 71, 2], [42, 69, 2], [44, 72, 4], [48, 71, 4], [52, 74, 4], [56, 74, 2], [58, 72, 2], [60, 71, 4]]] },
    { name: 'Carnival', style: 'football', price: 40, bpm: 102, swing: 0.03,
      chords: [[43, 59, 62, 67, 71], [40, 59, 64, 67, 71], [33, 60, 64, 69, 72], [38, 60, 62, 66, 69]], stab: ['pluck', 'x.x..x.xx.x..x.x'],
      kick: 'x..x....x..x....', snare: '................', hats: '................', shaker: true, surdo: 'm...s...m...s..m', tamb: 'x.xx.x.x.xx.x.x.', agogo: 'h.h.l.l.h..l.l..', pea: 'x.xxx...........', bass: [[0, 0, 3], [3, 7, 4], [8, 0, 3], [11, 7, 4]],
      hook: ['brass', [[0, 74, 2], [3, 71, 1], [4, 74, 2], [7, 76, 1], [8, 74, 2], [11, 71, 3], [16, 71, 2], [19, 67, 1], [20, 71, 2], [23, 74, 1], [24, 71, 5], [32, 72, 2], [35, 69, 1], [36, 72, 2], [39, 76, 1], [40, 72, 2], [43, 69, 3], [48, 69, 2], [51, 66, 1], [52, 69, 2], [55, 72, 1], [56, 69, 3], [60, 74, 3]]] },
    { name: 'Kick-off', style: 'football', price: 60, bpm: 116, swing: 0,
      chords: [[34, 58, 62, 65, 70], [39, 58, 63, 67, 70], [41, 57, 60, 65, 69], [34, 58, 62, 65, 70]], pad: 'strings',
      kick: 'x...x...x...x...', snare: '................', hats: '................', roll: 'x..xx.x.x..xx.xx', claps: '....x.......x...', bass: [[0, 0, 3], [4, 7, 3], [8, 0, 3], [12, 7, 3]],
      hook: ['brass', [[0, 70, 3], [3, 70, 1], [4, 74, 4], [8, 77, 4], [12, 74, 4], [16, 75, 3], [19, 79, 1], [20, 79, 4], [24, 75, 7], [32, 72, 3], [35, 72, 1], [36, 77, 4], [40, 81, 4], [44, 77, 4], [48, 82, 6], [54, 77, 2], [56, 74, 4], [60, 70, 3]]] },
    { name: 'Extra time', style: 'football', price: 80, bpm: 138, swing: 0,
      chords: [[45, 60, 64, 69, 72], [41, 60, 65, 69, 72], [36, 60, 64, 67, 72], [43, 59, 62, 67, 71]], arp: ['chip', 'x.x.x.x.x.x.x.x.'],
      kick: 'x...x...x...x.x.', snare: '....x.......x...', hats: 'x.x.x.x.x.x.x.x.', bass: [[0, 0, 2], [2, 12, 1], [4, 0, 2], [6, 12, 1], [8, 0, 2], [10, 12, 1], [12, 0, 2], [14, 12, 1]],
      hook: ['chip', [[0, 76, 3], [3, 76, 1], [4, 81, 4], [8, 79, 2], [10, 76, 2], [12, 72, 4], [16, 77, 3], [19, 77, 1], [20, 81, 4], [24, 84, 4], [28, 81, 4], [32, 79, 3], [35, 79, 1], [36, 84, 4], [40, 83, 2], [42, 79, 2], [44, 76, 4], [48, 74, 6], [54, 79, 2], [56, 83, 4], [60, 79, 3]]] },
  ];
  const SHELF = { lofi: 'Lofi tunes', street: 'Street beats', football: 'Football tunes' }, styleOf = tune => tune.style || 'lofi';
  let style = 'lofi';                                          // the style of this game; music('street') changes it
  const TUNE_BARS = 32, PREVIEW = 25;                          // a preview in the shop lasts 25 seconds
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
    // ---------- Street beats: brighter, drier and harder than the lofi ----------
    const block = ac.createGain(), squeeze = ac.createDynamicsCompressor(), crunch = ac.createWaveShaper();
    squeeze.threshold.value = -16;
    squeeze.ratio.value = 4;
    squeeze.attack.value = 0.006;
    squeeze.release.value = 0.14;
    block.gain.value = 0.55;
    crunch.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));
    block.connect(squeeze).connect(bus);
    const deepOut = ac.createGain();
    deepOut.gain.value = 0.24;
    crunch.connect(deepOut).connect(block);
    function level(t, length, volume, attack, hold) {          // hold: how much of the length stays loud
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + attack);
      if (hold) g.gain.setValueAtTime(volume, t + Math.max(attack, length * hold));
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      return g;
    }
    function synth(freq, t, length, volume, { type = 'sawtooth', cut = 1500, cutFrom = cut, q = 0.7, attack = 0.008, hold = 0, detune = 0, slide = 0, slideTime = 0.06, vibrato = 0, out = block } = {}) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = level(t, length, volume, attack, hold);
      o.type = type;
      o.detune.value = detune;
      o.frequency.setValueAtTime(slide || freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq, t + slideTime);
      if (vibrato) {
        const v = ac.createOscillator(), depth = ac.createGain();
        v.frequency.value = 5.6;
        depth.gain.setValueAtTime(0, t);
        depth.gain.linearRampToValueAtTime(vibrato, t + 0.3);
        v.connect(depth).connect(o.detune);
        v.start(t);
        v.stop(t + length);
      }
      f.type = 'lowpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(cutFrom, t);
      f.frequency.exponentialRampToValueAtTime(cut, t + Math.min(0.09, length / 2));
      o.connect(f).connect(g).connect(out);
      o.start(t);
      o.stop(t + length + 0.02);
    }
    function burst(t, length, volume, type, freq, q = 0.8, to = 0) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter();
      s.buffer = noise;
      f.type = type;
      f.Q.value = q;
      f.frequency.setValueAtTime(freq, t);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t + length);
      s.connect(f).connect(level(t, length, volume, 0.002)).connect(block);
      s.start(t, Math.random() * 3);
      s.stop(t + length + 0.02);
    }
    const BAND = {                                             // (note, start, length in seconds, volume)
      brass(n, t, l, v) { for (const d of [-9, 8]) synth(pitch(n), t, l + 0.06, v * 0.5, { cutFrom: 500, cut: 2600, attack: 0.018, hold: 0.55, detune: d }); synth(pitch(n - 12), t, l, v * 0.3, { cutFrom: 400, cut: 1500, attack: 0.02, hold: 0.5 }); },
      organ(n, t, l, v) { [[1, 0.6], [2, 0.34], [3, 0.2]].forEach(([k, q]) => synth(pitch(n) * k, t, l + 0.03, v * q, { type: 'sine', cut: 6000, attack: 0.006, hold: 0.7 })); },
      piano(n, t, l, v) { synth(pitch(n), t, Math.max(0.7, l), v, { type: 'triangle', cutFrom: 5000, cut: 2200, attack: 0.003 }); synth(pitch(n), t, 0.35, v * 0.3, { type: 'square', cutFrom: 3800, cut: 900, attack: 0.002 }); },
      strings(n, t, l, v) { for (const d of [-11, 10]) synth(pitch(n), t, l + 0.16, v * 0.42, { cut: 2300, attack: Math.min(0.07, l * 0.3), hold: 0.7, detune: d }); },
      bell(n, t, l, v) { synth(pitch(n), t, 1.1, v * 0.8, { type: 'sine', cut: 9000, attack: 0.002 }); synth(pitch(n) * 2.76, t, 0.35, v * 0.22, { type: 'sine', cut: 9000, attack: 0.002 }); synth(pitch(n + 12), t, 0.6, v * 0.25, { type: 'triangle', cut: 9000, attack: 0.002 }); },
      whistle(n, t, l, v, before) { synth(pitch(n), t, l + 0.04, v * 0.75, { type: 'triangle', cut: 5000, attack: 0.02, hold: 0.8, slide: before ? pitch(before) : 0, slideTime: 0.07, vibrato: 22 }); synth(pitch(n), t, l + 0.04, v * 0.2, { cut: 2600, attack: 0.02, hold: 0.8, slide: before ? pitch(before) : 0, slideTime: 0.07, vibrato: 22 }); },
    };
    BAND.pluck = (n, t, l, v) => synth(pitch(n + 12), t, 0.13, v, { cutFrom: 6500, cut: 1300, attack: 0.002 });
    BAND.chip = (n, t, l, v) => synth(pitch(n), t, l + 0.01, v, { type: 'square', cut: 9000, attack: 0.002, hold: 0.85 });
    BAND.crowd = (n, t, l, v) => { [-17, -6, 5, 16].forEach((d, i) => synth(pitch(n), t + i * 0.012, l + 0.08, v * 0.34, { cut: 1050, q: 3.5, attack: 0.06, hold: 0.75, detune: d, vibrato: 14 })); synth(pitch(n - 12), t, l + 0.08, v * 0.4, { cut: 700, q: 2, attack: 0.07, hold: 0.75 }); };
    function percussion(tune, s, t, bar) {
      if (tune.claps?.[s] === 'x') for (const d of [0, 0.009, 0.019, 0.032]) burst(t + d, 0.09, 0.34, 'bandpass', 1250 + d * 9000, 1);
      const deep = tune.surdo?.[s];
      if (deep === 's' || deep === 'm') synth(deep === 's' ? 62 : 84, t, deep === 's' ? 0.4 : 0.14, deep === 's' ? 0.7 : 0.4, { type: 'sine', cut: 4000, attack: 0.003, slide: deep === 's' ? 96 : 120, slideTime: 0.06 });
      if (tune.tamb?.[s] === 'x') { synth(980, t, 0.045, 0.13, { type: 'triangle', cut: 7000, attack: 0.001 }); burst(t, 0.03, 0.12, 'highpass', 3000); }
      const bell = tune.agogo?.[s];
      if (bell === 'h' || bell === 'l') for (const k of [1, 2.7]) synth((bell === 'h' ? 1060 : 795) * k, t, 0.16 / k, 0.13 / k, { type: 'triangle', cut: 9000, attack: 0.001 });
      if (tune.shaker) tick(t, s % 4 === 0 ? 0.5 : s % 2 ? 0.28 : 0.38);
      if (tune.roll?.[s] === 'x') snap(t, s % 8 === 0 ? 0.5 : 0.28, false);
      if (tune.pea?.[s] === 'x' && bar % 4 === 3) synth(2350, t, 0.11, 0.05, { type: 'square', cut: 5000, attack: 0.004, hold: 0.7, vibrato: 60 });
    }
    const boom = (t, v = 1) => { synth(47, t, 0.3, 0.7 * v, { type: 'sine', cut: 9000, attack: 0.002, slide: 165, slideTime: 0.055 }); burst(t, 0.012, 0.3 * v, 'lowpass', 3500); };
    const snap = (t, v, clap) => {
      if (clap) { for (const [d, k] of [[0, 0.6], [0.011, 0.6], [0.023, 1]]) burst(t + d, d > 0.02 ? 0.17 : 0.02, 0.62 * k * v, 'bandpass', 1500, 1.1); return; }
      synth(188, t, 0.12, 0.42 * v, { type: 'triangle', cut: 4000, attack: 0.002, slide: 290, slideTime: 0.03 });
      burst(t, 0.17, 0.5 * v, 'highpass', 1700);
    };
    const tick = (t, v, open) => burst(t, open ? 0.24 : 0.045, (open ? 0.26 : 0.32) * v, 'highpass', 7600);
    const dribble = t => { synth(62, t, 0.15, 0.62, { type: 'sine', cut: 5000, attack: 0.002, slide: 170, slideTime: 0.07 }); synth(300, t, 0.05, 0.25, { type: 'triangle', cut: 4000, attack: 0.002, slide: 520, slideTime: 0.03 }); };
    const shoe = t => { const f = 1700 + Math.random() * 500; synth(f * 1.3, t, 0.085, 0.07, { cut: 5200, attack: 0.008, slide: f, slideTime: 0.07 }); };
    const scratch = (t, l) => { burst(t, l * 0.5, 0.3, 'bandpass', 700, 4, 2900); burst(t + l * 0.55, l * 0.4, 0.26, 'bandpass', 2600, 4, 600); };
    function streetStep(tune, step, t, beat) {
      const s = step % 16, bar = Math.floor(step / 16), one = beat / 4, [root, ...notes] = tune.chords[bar % tune.chords.length];
      const drums = bar >= 2, bare = bar >= 16 && bar < 20, last = bar % 8 === 7 && s >= 12, sing = bar < 2 || (bar % 8 >= 4 && !bare);   // bare: only drums and bass for four bars
      if (s % 2) t += beat * tune.swing;
      const late = t + 0.008;                                  // the band sits a touch behind the drums
      if (drums) {
        if (tune.kick[s] === 'x' && !last) boom(t);
        if (tune.snare[s] === 'x') snap(t, 1, tune.clap);
        if (last && s > 12) snap(t, 0.35 + (s - 12) * 0.15, false);        // a little roll into the next part
        const h = tune.hats[s], v = (s % 4 === 0 ? 1 : 0.65) * (0.85 + Math.random() * 0.3);
        if (h === 'r') for (let k = 0; k < 3; k++) tick(t + k * one / 3, v * (0.6 + k * 0.2)); else if (h !== '.') tick(t, v, h === 'o');
      }
      if (drums) percussion(tune, s, t, bar);
      if (tune.ball?.[s] === 'x') dribble(t);
      if (tune.shoe?.[s] === 'x' && (bar % 2 || bare)) shoe(t);
      if (tune.scratch?.[s] === 'x' && drums && (bar % 4 === 3 || bare && bar % 2)) scratch(t, one * 1.6);
      if (drums || tune.ball) for (const [at, n, l] of tune.bass) if (at === s) {
        const f = pitch(root + n);
        if (tune.deep) synth(f, late, l * one * 1.15, 0.5, { type: 'sine', cut: 3000, attack: 0.004, hold: 0.45, slide: at ? 0 : f * 1.9, slideTime: 0.045, out: crunch });
        else { synth(f, late, l * one + 0.05, 0.2, { cutFrom: 1100, cut: 420, q: 2, hold: 0.6 }); synth(f, late, l * one + 0.05, 0.2, { type: 'sine', cut: 900, hold: 0.6 }); }
      }
      if (!bare) {
        if (tune.stab?.[1][s] === 'x') notes.forEach(n => BAND[tune.stab[0]](n, late, one * 1.2, 0.13));
        if (tune.pad && s === 0) notes.forEach(n => BAND[tune.pad](n, late, one * 15, 0.085));
        if (tune.arp?.[1][s] === 'x') { const k = [...tune.arp[1].slice(0, s)].filter(c => c === 'x').length; BAND[tune.arp[0]](notes[[0, 2, 1, 3][k % 4]] + (tune.arp[0] === 'strings' ? 12 : 0), late, one * 1.1, { strings: 0.11, chip: 0.07 }[tune.arp[0]] || 0.26); }
      }
      if (sing) {
        const [who, line] = tune.hook, length = Math.ceil((line.at(-1)[0] + 1) / 16) * 16, at = step % length, i = line.findIndex(n => n[0] === at);
        if (i >= 0) BAND[who](line[i][1], late, line[i][2] * one, { brass: 0.36, organ: 0.25, strings: 0.3, bell: 0.34, whistle: 0.27, crowd: 0.4, chip: 0.16 }[who], line[i - 1]?.[1]);
      }
    }
    function choose(tune) {                                    // lofi gets the soft filter and the vinyl, street beats stay bright
      warmth.frequency.setTargetAtTime(tune.style ? 15000 : 3400, ac.currentTime, 0.05);
      crackleGain.gain.setTargetAtTime(tune.style ? 0.008 : 0.05, ac.currentTime, 0.05);
    }
    let walk = 2;
    function playStep(tune, step, t, beat) {
      if (tune.style) return streetStep(tune, step, t, beat);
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
    const mine = ownedTunes(style), first = mine[Math.floor(Math.random() * mine.length)];
    choose(TUNES[first]);
    return { ac, bus, playStep, choose, step: 0, next: 0, tune: first };
  }
  function schedule() {
    if (preview && audio.currentTime > preview.end) stopPreview();
    if (!musicOn && !preview || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (player.next < now) player.next = now + 0.08;
    while (player.next < now + 0.35) {
      const tune = TUNES[player.tune], beat = 60 / tune.bpm;
      player.playStep(tune, player.step++, player.next, beat);
      player.next += beat / 4;
      if (player.step >= TUNE_BARS * 16) skipTune();
    }
  }
  const ownedTunes = kind => [...TUNES.keys()].filter(i => owns('music', i) && styleOf(TUNES[i]) === kind);
  function music(kind) {                                       // a game calls this right away when it wants something else than lofi
    style = kind;
  }
  // Anyone can listen to a tune before buying it. Afterwards the music goes on where it was.
  let preview = null;
  const setVolume = () => player.bus.gain.setTargetAtTime(musicOn || preview ? MUSIC_VOLUME : 0, audio.currentTime, 0.05);
  function startPreview(i) {
    wakeAudio();
    if (!player) return;
    const back = preview ? preview.back : { tune: player.tune, step: player.step };
    playTune(i);
    player.step = 4 * 16;                                      // straight to the full beat with its melody
    preview = { tune: i, end: audio.currentTime + PREVIEW, back };
    setVolume();
  }
  function stopPreview(stay) {                                 // stay: keep playing it, because it was just bought
    if (!preview) return;
    const { back } = preview;
    preview = null;
    if (!stay) { playTune(back.tune); player.step = back.step; }
    setVolume();
    changed();
  }
  function playTune(i) {
    player.tune = i;
    player.step = 0;
    player.choose(TUNES[i]);
  }
  function skipTune() {
    const mine = ownedTunes(styleOf(TUNES[player.tune]));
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
      next.hidden = !musicOn || ownedTunes(player ? styleOf(TUNES[player.tune]) : style).length < 2;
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
    return (key === 'music' && !TUNES[id].price) || owned().includes(`${key}:${id}`);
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
      b.onclick = () => { refocus(b, act); };
      row.append(b);
    }
    function refocus(b, act) {
      const at = [...list.querySelectorAll('button')].indexOf(b);
      act();
      changed();
      show();
      list.querySelectorAll('button')[at]?.focus({ preventScroll: true });
    }
    function tuneCard(row, t, i) {                             // a locked tune has two buttons: listen, and buy
      const on = preview?.tune === i, card = document.createElement('div'), listen = document.createElement('button'), buy = document.createElement('button');
      card.className = 'item item--tune';
      card.innerHTML = `<span class="item__look" aria-hidden="true">${icon('music')}</span><span>${t.name}</span>`;
      for (const b of [listen, buy]) b.type = 'button';
      listen.className = 'item__listen';
      listen.textContent = on ? 'Stop' : 'Listen';
      listen.setAttribute('aria-label', `${on ? 'Stop' : 'Listen to'} ${t.name}`);
      listen.setAttribute('aria-pressed', on);
      listen.onclick = () => refocus(listen, () => { if (on) stopPreview(); else startPreview(i); });
      buy.className = 'item__buy';
      buy.innerHTML = `Buy <i class="coin"></i>${t.price}<span class="sr"> coins, ${t.name}</span>`;
      buy.onclick = () => refocus(buy, () => buyTune(t, i));
      card.append(listen, buy);
      row.append(card);
    }
    function buyTune(t, i) {
      if (!pay(t.price)) return;
      store('puzzle-owned', [...owned(), `music:${i}`]);
      musicOn = true;
      store('puzzle-music', true);
      if (!player) return;
      if (preview?.tune === i) stopPreview(true); else { stopPreview(); playTune(i); }
      setVolume();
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
      if (style === 'lofi') item(shelf('Hints'), { name: `${HINT_PACK} hints`, look: icon('hint'), price: HINT_PRICE, act() {
        if (pay(HINT_PRICE)) { store('puzzle-hints', hints() + HINT_PACK); toast(`You have ${hints()} hints`); }
      } });
      for (const kind of style === 'lofi' ? ['lofi'] : [style, 'lofi']) {
        const row = shelf(SHELF[kind]);
        TUNES.forEach((t, i) => {
          if (styleOf(t) !== kind) return;
          if (!owns('music', i)) return tuneCard(row, t, i);
          const on = musicOn && !preview && player?.tune === i;
          item(row, { name: t.name, look: icon('music'), on, state: on ? 'Playing' : 'Play', act() {
            wakeAudio();
            if (!player) return;
            musicOn = true;
            store('puzzle-music', true);
            stopPreview(true);
            playTune(i);
            setVolume();
          } });
        });
      }
    }
    show();
    const freshen = () => { if (d.dataset.playing !== String(preview?.tune)) { d.dataset.playing = String(preview?.tune); show(); } };   // a preview that ends by itself
    d.dataset.playing = String(preview?.tune);
    addEventListener('puzzle-shop', freshen);
    d.addEventListener('close', () => { removeEventListener('puzzle-shop', freshen); stopPreview(); d.remove(); changed(); });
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
           coins, hints, spendHint, earn, shop, applyLooks, day, goal, streak, endStreak, reward, bestFor, share, buildPlayer, MUSIC_VOLUME, TUNES, music,
           get player() { return player; }, get audio() { return audio; } };
})();
