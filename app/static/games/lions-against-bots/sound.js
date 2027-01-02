/* Lions Against Bots: all sound is made here, no audio files. */
'use strict';
const Sound = (() => {
  let ac = null, out, fx, mus, noise, timer = 0, song = null, step = 0, next = 0;
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === 'true'; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
  const on = { fx: get('lions-sound', true), music: get('lions-music', true) };
  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination);
    fx = ac.createGain(); fx.gain.value = on.fx ? 0.55 : 0; fx.connect(out); mus = ac.createGain(); mus.gain.value = on.music ? 0.3 : 0; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + 0.1; timer = setInterval(tick, 40);
  }
  function tone(t, f, len, vol, { type = 'square', to = 0, bus = fx, attack = 0.004, pan = 0, cut = 0, vib = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6.5; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(t + 0.08); l.stop(t + len + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    let n = o; if (cut) { const c = ac.createBiquadFilter(); c.type = 'lowpass'; c.frequency.value = cut; n.connect(c); n = c; } n.connect(g); n = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(bus); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(t, len, vol, freq, { type = 'bandpass', q = 0.8, to = 0, bus = fx, pan = 0 } = {}) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); let n = g; s.connect(f).connect(g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; } n.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }
  const S = {
    swing: (t, p) => hiss(t, 0.1, 0.25, 900, { to: 2400, pan: p }), spell: (t, p) => { hiss(t, 0.05, 0.5, 5200, { pan: p }); tone(t, 1500, 0.2, 0.16, { to: 190, type: 'sawtooth', pan: p }); hiss(t + 0.02, 0.24, 0.3, 3200, { to: 500, pan: p }); tone(t, 150, 0.16, 0.3, { to: 55, type: 'triangle', pan: p }); }, zapped: (t, p) => { for (let i = 0; i < 4; i++) hiss(t + i * 0.03, 0.04, 0.3, 2500 + Math.random() * 3500, { q: 3, pan: p }); tone(t, 520, 0.14, 0.14, { to: 90, type: 'sawtooth', pan: p }); },
    hit: (t, p) => { hiss(t, 0.07, 0.6, 1400, { pan: p }); tone(t, 210, 0.1, 0.45, { to: 70, pan: p }); }, hitbig: (t, p) => { hiss(t, 0.16, 0.8, 900, { to: 200, pan: p }); tone(t, 170, 0.24, 0.6, { to: 40, pan: p }); },
    break: (t, p) => { for (let i = 0; i < 4; i++) tone(t + i * 0.035, 1500 - i * 300 + Math.random() * 300, 0.07, 0.14, { pan: p }); hiss(t, 0.3, 0.5, 2500, { to: 400, pan: p }); tone(t, 120, 0.3, 0.4, { to: 35, type: 'triangle', pan: p }); },
    ouch: (t, p) => { tone(t, 300, 0.14, 0.35, { to: 130, type: 'sawtooth', cut: 1400, pan: p }); hiss(t, 0.06, 0.4, 700, { pan: p }); }, dead: t => [392, 330, 262, 165].forEach((f, i) => tone(t + i * 0.13, f, 0.2, 0.25)),
    punch: (t, p) => hiss(t, 0.09, 0.3, 500, { to: 1500, pan: p }), warn: (t, p) => { tone(t, 1250, 0.05, 0.16, { pan: p }); tone(t + 0.07, 1250, 0.06, 0.16, { pan: p }); }, zap: (t, p) => tone(t, 1800, 0.14, 0.16, { to: 500, pan: p }),
    land: (t, p) => { tone(t, 90, 0.14, 0.5, { to: 35, type: 'sine', pan: p }); hiss(t, 0.08, 0.2, 300, { pan: p }); }, knock: (t, p) => { tone(t, 240, 0.06, 0.3, { type: 'triangle', to: 120, pan: p }); hiss(t, 0.04, 0.25, 800, { pan: p }); },
    smash: (t, p) => { hiss(t, 0.25, 0.6, 1100, { to: 300, pan: p }); for (let i = 0; i < 3; i++) tone(t + i * 0.05, 300 - i * 60, 0.07, 0.2, { type: 'triangle', pan: p }); },
    boom: (t, p) => { hiss(t, 0.9, 1, 1200, { type: 'lowpass', to: 60 }); tone(t, 130, 0.8, 0.9, { to: 24, type: 'sine' }); for (let i = 0; i < 5; i++) hiss(t + 0.05 + i * 0.07, 0.08, 0.2, 4000 + i * 500); },
    blink: (t, p) => { tone(t, 300, 0.18, 0.2, { to: 1500, type: 'triangle' }); hiss(t, 0.2, 0.3, 2000, { to: 6000 }); }, rush: (t, p) => hiss(t, 0.5, 0.5, 300, { to: 1400, pan: p }), slide: (t, p) => { hiss(t, 0.6, 0.35, 2600, { to: 700, pan: p }); tone(t, 420, 0.1, 0.12, { to: 800, type: 'triangle' }); },
    beam: t => { tone(t, 70, 1.1, 0.5, { to: 190, type: 'sawtooth', cut: 1600 }); tone(t, 420, 1.1, 0.16, { to: 880, type: 'sawtooth' }); hiss(t, 1.1, 0.5, 1200, { to: 5000 }); }, charge: t => { tone(t, 180, 0.4, 0.2, { to: 900 }); hiss(t, 0.4, 0.2, 800, { to: 5000 }); },
    whirl: t => hiss(t, 0.18, 0.5, 400, { to: 1100 }), throw: (t, p) => hiss(t, 0.18, 0.3, 700, { to: 1900, pan: p }), slip: (t, p) => tone(t, 500, 0.25, 0.2, { to: 1100, type: 'triangle', pan: p }),
    pick: t => [660, 990].forEach((f, i) => tone(t + i * 0.06, f, 0.1, 0.2)), cash: t => [988, 1319].forEach((f, i) => tone(t + i * 0.07, f, 0.16, 0.18)), coin: t => [988, 1319, 1568].forEach((f, i) => tone(t + i * 0.07, f, i === 2 ? 0.35 : 0.1, 0.2)),
    clear: t => [523, 659, 784].forEach((f, i) => tone(t + i * 0.08, f, 0.14, 0.18)), menu: t => tone(t, 620, 0.05, 0.14), lions: t => { tone(t, 130, 1, 0.5, { to: 62, type: 'sawtooth', cut: 900, attack: 0.15 }); hiss(t, 1, 0.35, 420, { to: 180 }); },
    bell: t => [2093, 2637, 2093].forEach((f, i) => tone(t + i * 0.14, f, 0.4, 0.16, { type: 'triangle' })), clink: t => { [1900, 2850, 3800].forEach(f => tone(t, f, 0.5, 0.14, { type: 'sine' })); [523, 659, 784, 1047].forEach((f, i) => tone(t + 0.14 + i * 0.07, f, 0.18, 0.18)); },
    clang: (t, p) => { [820, 1230, 2110].forEach(f => tone(t, f, 0.16, 0.13, { type: 'triangle', pan: p })); hiss(t, 0.05, 0.3, 4200, { pan: p }); }, slam: (t, p) => { tone(t, 110, 0.5, 0.9, { to: 26, type: 'sine', pan: p }); hiss(t, 0.35, 0.7, 500, { to: 90, pan: p }); }, vanish: (t, p) => { tone(t, 900, 0.3, 0.16, { to: 120, type: 'triangle', pan: p }); hiss(t, 0.3, 0.25, 3000, { to: 500 }); },
    drain: t => [300, 420, 560].forEach((f, i) => tone(t + i * 0.06, f, 0.12, 0.16, { type: 'sawtooth', cut: 1500 })), open: t => [523, 784, 1047].forEach((f, i) => tone(t + i * 0.06, f, 0.2, 0.2)), drop: (t, p) => { hiss(t, 0.18, 0.55, 800, { to: 200, pan: p }); tone(t, 160, 0.16, 0.45, { to: 50, type: 'triangle', pan: p }); },
    horn: (t, p) => [0, 0.16].forEach(d => { tone(t + d, 330, 0.12, 0.22, { type: 'sawtooth', cut: 1600, pan: p }); tone(t + d, 415, 0.12, 0.18, { type: 'sawtooth', cut: 1600, pan: p }); }), wind: t => hiss(t, 1.6, 0.4, 400, { to: 1100, q: 2 }), talk: t => tone(t, 440, 0.05, 0.1, { type: 'triangle' }), good: t => [659, 784, 1047].forEach((f, i) => tone(t + i * 0.08, f, 0.16, 0.2)), bad: t => [220, 185].forEach((f, i) => tone(t + i * 0.16, f, 0.24, 0.3, { type: 'sawtooth', cut: 1200 })),
    won: t => [392, 392, 523, 659, 784, 1047].forEach((f, i) => tone(t + [0, 0.12, 0.24, 0.4, 0.56, 0.76][i], f, i === 5 ? 0.8 : 0.16, 0.24)), over: t => [330, 311, 294, 220].forEach((f, i) => tone(t + i * 0.26, f, 0.4, 0.22)),
  };
  const last = {};
  function play(name, pan = 0) { if (!ac || !on.fx || !S[name]) return; const t = ac.currentTime; if (t - (last[name] || -1) < 0.035) return; last[name] = t; S[name](t + 0.005, Math.max(-0.8, Math.min(0.8, pan))); }

  // A small chip band. One character is a sixteenth: letters climb the song's scale, '-' holds, '.' rests.
  const SCALES = { hijaz: [0, 1, 4, 5, 7, 8, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10] };
  const deg = ch => 'abcdefghijklmnopqrstu'.indexOf(ch), pitch = (i, root, sc) => root * 2 ** ((sc[i % 7] + 12 * Math.floor(i / 7)) / 12);
  const ROCK = { k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, HOUSE = { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.' }, KOLO = { k: 'x.....x.x.....x.', s: '...x.......xx...', h: 'xxxxxxxxxxxxxxxx' }, FAST = { k: 'x..x..x.x..x..x.', s: '....x..x....x.xx', h: 'x.x.x.x.x.x.x.x.' };
  const SONGS = {
    street: { bpm: 148, root: 146.8, sc: 'hijaz', ...KOLO, st: '.x.x.x.x.x.x.x.x', lead: ['h.hihkjih-g-h---', 'h.hihkjil-kjk---', 'l.lkjkjih.ihg.h-', 'gfghg.fed---....', 'h.hihkjih-g-h---', 'n.nlklkji.jkj---', 'l.lkjkjih.ihg.h-', 'gfghg.fea-------'],
      bass: ['a..a..a.a..a..e.', 'a..a..a.a..a..e.', 'd..d..d.d..d..a.', 'e..e..e.a..a..a.', 'a..a..a.a..a..e.', 'd..d..d.d..d..a.', 'd..d..d.b..b..b.', 'e..e..e.a..a..a.'] },
    gym: { bpm: 142, root: 110, sc: 'minor', ...HOUSE, h: 'x.xxx.xxx.xxx.xx', clap: true, voice: 'sawtooth', bv: 'sawtooth', st: '..x..x..x..x..x.', lead: ['h.h.j.h.l.h.j.h.', 'h.h.j.h.m-l-j-g-', 'f.f.h.f.j.f.h.f.', 'g.g.i.g.k-j-i-g-', 'hhjhlhjhhhjhmlje', 'hhjhlhjhomlkjhgh', 'ffhfjfhfffhfmljh', 'ggigkigigiknlkig'],
      bass: ['..a...a...a...aa', '..a...a...a...aa', '..f...f...f...ff', '..g...g...g...gg', '..a...a...a...aa', '..a...a...a...ac', '..f...f...f...ff', '..g...g...g.g.gg'] },
    cold: { bpm: 116, root: 123.5, sc: 'dorian', k: 'x......x..x.....', s: '....x.......x..x', h: 'x.xxx.x.x.xxx.x.', voice: 'triangle', st: '......x.......x.', lead: ['h---l---k---j-h-', 'i-----g---------', 'j---n---m---l-j-', 'k-----h---------', 'o-n-l-j-h-j-l---', 'm-l-k-i-g---i---', 'j-l-n-l-j-h-g-f-', 'e---g---h-------'],
      bass: ['a--a--a-a-----e-', 'g--g--g-g-----d-', 'f--f--f-f-----c-', 'd--d--d-e-----e-', 'a--a--a-a-----e-', 'g--g--g-g-----d-', 'f--f--f-f-----c-', 'e--e--e-a-----a-'] },
    night: { bpm: 100, root: 110, sc: 'harm', k: 'x.......x..x....', s: '........x.......', h: '..x...x...x...x.', voice: 'triangle', wob: 0.02, st: 'x...x...x...x...', lead: ['h-----i-j---h---', 'l-----k-j---i---', 'm-----l-k---j---', 'g-------i-------', 'h-j-l-j-o---n---', 'm-l-k-m-l---j---', 'k-j-i-k-j---h---', 'i---g---h-------'],
      bass: ['a-------e-------', 'a-------c-------', 'd-------f-------', 'e-------g-------', 'a-------e-------', 'f-------c-------', 'd-------a-------', 'e-------a-------'] },
    blockade: { bpm: 134, root: 123.5, sc: 'minor', k: 'x...x..xx...x..x', s: 'x.xxx.x.x.xxx.xx', h: '....x.......x...', voice: 'square', bv: 'sawtooth', st: 'x.....x.x.....x.', lead: ['h---h-i-j---j---', 'l---k-j-i---i---', 'j---j-k-l---l---', 'm-l-k-j-i---g---', 'o---n-m-l---j---', 'm---l-k-j---h---', 'k---k-j-i-j-k---', 'l-------h.h.h...'],
      bass: ['a.a.a.a.a.a.a.a.', 'g.g.g.g.g.g.g.g.', 'f.f.f.f.c.c.c.c.', 'd.d.d.d.e.e.e.e.', 'a.a.a.a.a.a.a.a.', 'f.f.f.f.f.f.f.f.', 'd.d.d.d.g.g.g.g.', 'e.e.e.e.a.a.a.a.'] },
    call: { bpm: 122, root: 130.8, sc: 'major', k: 'x..x....x..x....', s: '...x..x...x..x..', h: 'x.x.x.x.x.x.x.x.', voice: 'triangle', wob: 0.03, st: '..x..x....x..x..', lead: ['l-j-h---j-l---m-', 'l---j-------....', 'm-k-i---k-m---n-', 'm---k-------....', 'l-l-l-m-n-n-n-o-', 'n-m-l-j-h-------', 'k-j-i-h-g-h-i-k-', 'j-i-h-------....'],
      bass: ['a--a--e-a--a--e-', 'a--a--e-a--a--e-', 'b--b--f-b--b--f-', 'e--e--b-e--e--b-', 'a--a--e-a--a--e-', 'f--f--c-f--f--c-', 'd--d--a-e--e--b-', 'a--a--e-a--a--a-'] },
    kablar: { bpm: 138, root: 146.8, sc: 'mixo', ...KOLO, voice: 'sawtooth', st: '..x...x...x...x.', lead: ['hijhlkjihijkj---', 'hijhlkjinmlkj---', 'mlmkjkjiijkjh---', 'gghigfedeeghh---', 'o-nmn-mlm-lkl---', 'mlmnmlkjkjiji---', 'hijhlkjinmlkj---', 'klkjijigh---h---'],
      bass: ['a...e...a...e...', 'a...e...a...e...', 'd...a...g...d...', 'g...d...a...a...', 'a...e...g...d...', 'd...a...g...g...', 'a...e...a...e...', 'd...g...a...a...'] },
    factory: { bpm: 128, root: 98, sc: 'phryg', k: 'x...x...x...x.x.', s: '....x..x....x...', h: 'x.xx..x.x.xx..x.', metal: true, voice: 'square', bv: 'sawtooth', st: '...x.....x......', lead: ['h...h.i.h...g...', 'h...h.i.k.i.h...', 'j...j.k.j...i...', 'i.h.g.h.i.......', 'hhoohhnnhhmmhhll', 'iippiioohhnnggmm', 'ffmmhhookkjjiihh', 'i-h-g-b-a-------'],
      bass: ['aa.aa.aaaa.aa.ab', 'aa.aa.aaaa.aa.ab', 'cc.cc.cccc.cc.cb', 'bb.bb.bbbb.bb.ba', 'aa.aa.aaaa.aa.ab', 'bb.bb.bbaa.aa.ag', 'ff.ff.ffdd.dd.dc', 'bb.bb.bbaa.aa.aa'] },
    live: { bpm: 152, root: 110, sc: 'minor', ...ROCK, clap: true, voice: 'sawtooth', bv: 'sawtooth', st: 'x..x..x.x..x..x.', lead: ['l---h-i-j---h---', 'm---l-k-l-------', 'n---m-l-m---k---', 'l---j-g-i-------', 'o-nol-j-h-jlo---', 'n-mnk-i-g-ikn---', 'm-lmj-h-f-hjm---', 'l-klmlkjigi-h---'],
      bass: ['aaaaaaaaaaaaaaaa', 'ffffffffffffffff', 'dddddddddddddddd', 'eeeeeeeegggggggg', 'aaaaaaaaaaaaaaaa', 'gggggggggggggggg', 'ffffffffffffffff', 'eeeeeeeeaaaaaaaa'] },
    shop: { bpm: 104, root: 130.8, sc: 'hijaz', k: 'x.......x.......', s: '....o.......o...', h: '................', voice: 'triangle', lead: ['h---j---l---....', 'k-j-i---....h-i-', 'j---h---e---....', 'f-g-h-----------'], bass: ['a...e...a...e...', 'd...a...d...a...', 'd...a...e...b...', 'a...e...a...e...'] },
    x_konobar: { bpm: 168, root: 110, sc: 'hijaz', ...KOLO, st: '.x.x.x.x.x.x.x.x', lead: ['hhihhihhkkjkjihi', 'hhihhihhllklkjkj', 'nnmnmlklkkjkjihi', 'ihihgfgfeeefgggg'], bass: ['aa.aa.aaaa.aa.bb', 'aa.aa.aadd.dd.dd', 'dd.dd.ddbb.bb.bb', 'ee.ee.eeee.ee.bb'] },
    x_gymbot: { bpm: 156, root: 92.5, sc: 'minor', ...HOUSE, clap: true, h: 'xxxxxxxxxxxxxxxx', voice: 'sawtooth', bv: 'square', st: '..x...x...x...x.', lead: ['h-h-h.jjl-l-l.jj', 'm-m-m.lll-j-h.gg', 'f-f-f.hhj-j-j.hh', 'g-i-k-n-m-k-i-g-'], bass: ['aaa.aaa.aaa.aac.', 'aaa.aaa.aaa.aae.', 'fff.fff.fff.ffa.', 'ggg.ggg.ggg.ggb.'] },
    x_vend: { bpm: 138, root: 123.5, sc: 'dorian', k: 'x..x..x...x.x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', voice: 'square', bv: 'square', st: '......x..x......', lead: ['h.l.o.l.h.l.o.q.', 'p.n.k.i.g---....', 'f.j.m.j.f.j.m.o.', 'n.l.k.l.k.i.g.i.'], bass: ['a.aa..a.a.aa..e.', 'g.gg..g.g.gg..d.', 'f.ff..f.f.ff..c.', 'e.ee..e.g.gg..g.'] },
    x_vamp: { bpm: 146, root: 110, sc: 'harm', ...ROCK, voice: 'sawtooth', wob: 0.015, st: 'x.x.x.x.x.x.x.x.', lead: ['ohlhohlhnhlhnhlh', 'mhkhmhkhlhjhlhjh', 'kfifkfifjehejehe', 'ggiigkknl-n-o---'], bass: ['a---a---g---g---', 'f---f---e---e---', 'd---d---c---c---', 'e---e---e---e---'] },
    x_dean: { bpm: 150, root: 130.8, sc: 'harm', k: 'x...x...x...x...', s: 'x.x.x.xxx.x.x.xx', h: '................', voice: 'square', st: 'x...x...x...x...', lead: ['h---l---k-j-i-h-', 'i---m---l-k-j-i-', 'j-k-l-m-n---l---', 'm-l-k-i-h---g---'], bass: ['a...e...a...e...', 'b...f...b...f...', 'c...g...c...g...', 'e...b...e...g...'] },
    x_manager: { bpm: 162, root: 116.5, sc: 'phryg', ...FAST, voice: 'square', bv: 'sawtooth', wob: 0.03, st: 'x.......x.......', lead: ['oo.oo.oo.hh.hh..', 'pp.pp.oo.nn.ll..', 'mm.mm.mm.kk.ii..', 'ihihihihonononon'], bass: ['a.aaa.aaa.aaa.ab', 'b.bbb.bbb.bbb.ba', 'd.ddd.ddd.ddd.dc', 'b.bbb.bba.aaa.aa'] },
    x_antenna: { bpm: 140, root: 87.3, sc: 'phryg', ...ROCK, metal: true, voice: 'sawtooth', bv: 'sawtooth', st: 'x.....x.........', lead: ['o-------p---o---', 'n-------l-------', 'm-o-m-o-l-o-l-o-', 'i-i-i-i-hhhhhhhh'], bass: ['aaa.aaa.aaa.aaa.', 'ccc.ccc.ccc.ccc.', 'fff.fff.eee.eee.', 'bbb.bbb.aaa.aaa.'] },
    x_krem: { bpm: 150, root: 110, sc: 'dorian', ...FAST, metal: true, voice: 'square', st: '.x.x.x.x.x.x.x.x', lead: ['h.jkl.kjh.jkl---', 'm.lkl.kji.jkj---', 'n.mlm.lkl.kjk---', 'l.kji.gih---....'], bass: ['a.a.e.a.a.a.e.a.', 'd.d.a.d.g.g.d.g.', 'b.b.f.b.d.d.a.d.', 'e.e.b.e.a.a.a.a.'] },
    x_mech: { bpm: 126, root: 73.4, sc: 'phryg', k: 'x..x..x.x..x..x.', s: '....x.......x.xx', h: 'x...x...x...x...', metal: true, voice: 'sawtooth', bv: 'sawtooth', st: 'x..x..x.........', lead: ['v'.replace('v', 'o') + '--o--p-o-------', 'r--q--p-o---n---', 'm--m--n-m---l---', 'i-j-k-l-p-------'], bass: ['aaaaa.aaaaaaa.aa', 'aaaaa.aabbbbb.bb', 'fffff.ffeeeee.ee', 'bbbbb.bbbbbbb.bb'] },
    x_cole: { bpm: 172, root: 103.8, sc: 'harm', ...FAST, clap: true, voice: 'sawtooth', bv: 'sawtooth', st: 'x..x..x...x..x..', lead: ['hjlohjlohjlonlji', 'hkmohkmohkmomkji', 'gikngiknlnpnlnki', 'hhhhjjjjllllnnnn', 'o---n-o-p-o-n-l-', 'm---l-m-o-m-l-j-', 'k---j-k-m-k-j-h-', 'i-k-n-p-o-------'],
      bass: ['aaaaaaaaaaaaaaaa', 'ddddddddffffffff', 'eeeeeeeegggggggg', 'aaaaaaaaeeeeeeee', 'aaaaaaaaaaaaaaaa', 'ffffffffffffffff', 'dddddddddddddddd', 'eeeeeeeeaaaaaaaa'] },
  };
  function tick() {
    if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.14) { if (song && on.music) beat(next); step++; next += song ? 15 / song.bpm : 0.1; }
  }
  function beat(t) {                                              // each time round the tune is dressed differently, so five minutes do not feel like one loop
    const s = song, sc = SCALES[s.sc], len = 15 / s.bpm, bar = Math.floor(step / 16), i = step % 16, n = s.lead.length, L = s.lead[bar % n], B = s.bass[bar % s.bass.length], round = Math.floor(bar / n) % 4, hit = (p, k) => p && p[k] !== '.';
    const held = (line, k) => { let c = 1; while (line[k + c] === '-') c++; return c; }, chord = deg(B.match(/[a-z]/)[0]), rest = round === 3 && bar % n < n / 2 && !!s.st;
    if (!'.-'.includes(L[i]) && !rest) {
      const d = held(L, i) * len * 0.95, f = pitch(deg(L[i]), s.root, sc), v = s.voice || 'square', vol = v === 'triangle' ? 0.24 : v === 'sawtooth' ? 0.13 : 0.17;
      tone(t, round === 2 ? f / 2 : f, d + 0.06, vol, { type: v, bus: mus, attack: 0.01, cut: 3200, vib: s.wob || (d > 0.2 ? 0.012 : 0) });
      if (round === 1) tone(t, pitch(deg(L[i]) + 2, s.root, sc), d, vol * 0.45, { type: v, bus: mus, attack: 0.01, cut: 2400 }); else if (v !== 'triangle') tone(t, f * 1.005, d, vol * 0.5, { type: 'sawtooth', bus: mus, cut: 2000 });
    }
    if (!'.-'.includes(B[i])) { const v = s.bv || 'triangle'; tone(t, pitch(deg(B[i]), s.root / 2, sc), len * Math.max(1.5, held(B, i)), v === 'triangle' ? 0.42 : 0.2, { type: v, bus: mus, cut: v === 'triangle' ? 0 : 700 }); }
    if (hit(s.st, i)) [0, 2, 4].forEach(k => tone(t, pitch(chord + k, s.root * (chord > 3 ? 1 : 2), sc), 0.09, rest ? 0.075 : 0.045, { bus: mus, cut: 2600 }));
    if (hit(s.k, i)) tone(t, 130, 0.16, 0.8, { to: 42, type: 'sine', bus: mus });
    if (hit(s.s, i)) { const soft = s.s[i] === 'o'; hiss(t, 0.11, soft ? 0.12 : 0.32, 1900, { bus: mus }); if (s.clap) hiss(t + 0.012, 0.09, 0.22, 1200, { bus: mus }); if (s.metal) tone(t, 740, 0.12, 0.09, { type: 'square', to: 690, bus: mus }); }
    if (hit(s.h, i)) hiss(t, 0.03, i % 4 ? 0.07 : 0.12, 8000, { type: 'highpass', bus: mus });
  }
  function music(name) { const s = SONGS[name] || null; if (s === song) return; song = s; step = 0; }
  function toggle(k) { on[k] = !on[k]; put(k === 'fx' ? 'lions-sound' : 'lions-music', on[k]); if (ac) (k === 'fx' ? fx : mus).gain.setTargetAtTime(on[k] ? (k === 'fx' ? 0.55 : 0.3) : 0, ac.currentTime, 0.03); return on[k]; }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { wake, play, music, toggle, on, get song() { return Object.keys(SONGS).find(k => SONGS[k] === song); }, get ac() { return ac; }, SONGS, S };
})();
