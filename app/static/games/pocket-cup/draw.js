// Draws the match: everything is made of small squares here, without any picture files.
const Draw = (() => {
  const { W, H, GOAL, BOX_X, BOX_Y, SPOT, MID, clamp } = Match;
  const PX = 7, SIDE = 64, TOP = 62, LOW = 60, WIDE = W * PX + SIDE * 2, HIGH = H * PX + TOP + LOW;           // small squares per metre, and the stands around the pitch
  const sx = x => SIDE + x * PX, sy = y => TOP + y * PX;
  const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // ---------- Players ----------
  // h hair, s skin, c shirt, n number, w shorts, k socks, b boots
  const HEAD = {
    front: ['....hhhh....', '...hhhhhh...', '...hssssh...', '...sesses...', '....ssss....'],
    back: ['....hhhh....', '...hhhhhh...', '...hhhhhh...', '...hhhhhh...', '....ssss....'],
    side: ['....hhhh....', '...hhhhhh...', '...hhssss...', '...hhssse...', '....ssss....'],
  };
  const BODY = {
    front: ['..cccccccc..', '.cccccccccc.', '.ccccnncccc.', '.s.cccccc.s.', '.s.cccccc.s.', '...wwwwww...', '...wwwwww...'],
    back: ['..cccccccc..', '.cccccccccc.', '.cccnnnnccc.', '.s.cnnnnc.s.', '.s.cccccc.s.', '...wwwwww...', '...wwwwww...'],
    side: ['...cccccc...', '...cccccc...', '...ccsscc...', '...ccsscc...', '...cccsss...', '...wwwwww...', '...wwwwww...'],
  };
  const LEGS = {
    front: [['...ss..ss...', '...kk..kk...', '...kk..kk...', '...bb..bb...'], ['...ss..ss...', '...kk..kk...', '...bb..kk...', '.......bb...'], ['...ss..ss...', '...kk..kk...', '...kk..bb...', '...bb.......']],
    side: [['....ssss....', '....kkkk....', '....kkkk....', '....bbbbb...'], ['...sss.sss..', '..kk....kk..', '.bkk.....kk.', '.b.......bb.'], ['....ssss....', '...kkkk.....', '..bbkkk.....', '.....bbb....']],
  };
  LEGS.back = LEGS.front;
  const LOWS = {
    slide: ['................', '..........hhh...', '.........hhhhh..', '.........ssssh..', 'bb.......ccss...', 'bkkksswwwcccc...', '.bkkkssswwcccc..', '........wwcc.s..'],
    down: ['................', '................', '.............hh.', '............hhhh', 'bkkssswwccccssh.', 'bkkkssswwcccssh.', '.......wwcccc...', '..........ss....'],
    dive: ['...............ss', '..............sc.', '..........hh.cc..', 'bkk......hhhscc..', 'bkkkss.cccchss.ss', '..kkkswwccccccs..', '.....wwwcccc.....', '.................'],
  };
  const SKINS = ['#f0c6a0', '#d79f72', '#a8703f', '#6f4526', '#e7b68a'], HAIRS = ['#1b1310', '#4a2c18', '#c99a4a', '#15110f', '#7a3c1a'];
  const MONO = { page: '#a9b88f', ink: '#10160d' };
  const pattern = (kind, x, y) => kind === 'stripes' ? x % 4 < 2 : kind === 'checks' ? (x + y) % 4 < 2 && (x >> 1) + (y >> 1) & 1 : kind === 'hoops' ? y % 3 === 1 : kind === 'band' ? y === 1 : kind === 'zigzag' ? (x + (y % 2 ? 1 : 0)) % 3 === 0 : kind === 'halves' ? x < 5 : false;
  function sprite(rows, kit, who, flip, mono) {
    const h = rows.length, w = rows[0].length, c = paper(w + 2, h + 2), g = c.getContext('2d'), at = (x, y) => rows[y]?.[flip ? w - 1 - x : x] ?? '.';
    const dark = kit.dark, line = mono ? MONO.page : dark ? '#f2f2e8' : '#0c1210', shirtTop = HEAD.front.length;
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const v = at(x, y);
      let color = null;
      if (v === '.' || v === undefined) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (at(x + a, y + b) || '.') !== '.')) color = line; }
      else if (mono) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (at(x + a, y + b) || '.') === '.');      // the light team is only an outline
        color = v === 'h' || v === 'b' || v === 'e' ? MONO.ink : v === 's' ? (edge ? MONO.ink : MONO.page) : dark ? (v === 'n' ? MONO.page : MONO.ink) : edge ? MONO.ink : MONO.page;
      } else color = { h: who.hair, s: who.skin, e: '#1a1210', n: kit.second, w: kit.shorts, k: kit.socks, b: kit.boots || '#151515', c: pattern(kit.pattern, x, y - shirtTop) ? kit.second : kit.shirt }[v];
      if (color) { g.fillStyle = color; g.fillRect(x + 1, y + 1, 1, 1); }
    }
    return c;
  }
  const kitOf = (list, dark) => ({ shirt: list[0], second: list[1], pattern: list[2], shorts: list[3], socks: list[4], dark });
  function players(kit, seed, mono, look = {}) {                                // all the pictures of one team
    const keeper = kitOf(kit.dark ? ['#3c1f63', '#ffffff', 'plain', '#2b164a', '#3c1f63'] : ['#b9f03a', '#111111', 'plain', '#d7f78e', '#b9f03a'], kit.dark);
    return [0, 1, 2, 3, 4, 5].map(i => {
      const who = { skin: look.skins?.[i] || SKINS[(i * 2 + seed) % SKINS.length], hair: look.hairs?.[i] || HAIRS[(i * 3 + seed) % HAIRS.length] }, k = i ? kit : keeper, out = {};
      for (const view of ['front', 'back', 'side']) for (const [n, legs] of LEGS[view].entries()) for (const flip of view === 'side' ? [0, 1] : [0]) out[view + n + flip] = sprite([...HEAD[view], ...BODY[view], ...legs], k, who, flip, mono);
      for (const low in LOWS) for (const flip of [0, 1]) out[low + flip] = sprite(LOWS[low], k, who, flip, mono);
      return out;
    });
  }

  // ---------- The ground and the stands, painted once ----------
  // two stripes, lines, the strip around the pitch, and two colours for small marks on the ground
  const GROUNDS = {
    grass: ['#2c7d3d', '#25703a', '#e9f6e4', '#1b4d2b', '#ffffff12', '#00000018'], night: ['#17562f', '#114728', '#ffffff', '#0a2315', '#ffffff10', '#00000026'],
    snow: ['#e9eff4', '#d9e3eb', '#1c4aa6', '#a9bac7', '#ffffff', '#b4c6d4'], mud: ['#7d5c37', '#70512f', '#fff3dc', '#463319', '#3f6b2f', '#4f3819'], street: ['#686e77', '#5f656e', '#ffffff', '#33373e', '#868d97', '#474c54'],
  };
  const BALLS = { classic: ['#ffffff', '#1b1b1b'], leather: ['#b5713a', '#5a3115'], orange: ['#ff7a1a', '#1b1b1b'], star: ['#ffffff', '#1c56d8'], gold: ['#ffd23a', '#9a6200'] };
  const BOOTS = { black: '#151515', white: '#ffffff', red: '#e0202c', volt: '#d7f205', gold: '#ffc21f' };
  const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  function ground(kits, { mono, calm, kind = 'grass' }) {
    const c = paper(WIDE, HIGH), g = c.getContext('2d'), box = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const [a, b, line, rim, mark1, mark2] = mono ? [MONO.page, MONO.page, MONO.ink, MONO.page] : GROUNDS[kind] || GROUNDS.grass, ink = mono ? MONO.ink : '#10151c';
    box(0, 0, WIDE, HIGH, mono ? MONO.page : '#171c26');
    if (!mono) {                                                                // the crowd, wearing the colours of both teams
      for (let y = 0; y < HIGH; y += 6) for (let x = (y / 6 % 2) * 3; x < WIDE; x += 6) {
        if (x > SIDE - 22 && x < WIDE - SIDE + 16 && y > TOP - 26 && y < HIGH - LOW + 18) continue;
        const n = noise(x, y), fan = x < WIDE / 2 ? kits[0] : kits[1], shirt = n < 0.5 ? fan.shirt : n < 0.62 ? fan.second : ['#39414f', '#4b5566', '#5f4b40', '#2f3a50'][Math.floor(n * 97) % 4];
        g.globalAlpha = kind === 'night' ? 0.36 : 0.62; box(x, y + 3, 5, 3, shirt); box(x + 1, y, 3, 3, SKINS[Math.floor(n * 61) % 5]); g.globalAlpha = 1;
      }
    } else for (let y = 1; y < HIGH; y += 6) for (let x = (y / 6 % 2 | 0) * 3; x < WIDE; x += 6) if (!(x > SIDE - 24 && x < WIDE - SIDE + 20 && y > TOP - 26 && y < HIGH - LOW + 20)) { box(x + 1, y, 2, 2, ink); box(x, y + 3, 4, 1, ink); }
    box(SIDE - 22, TOP - 22, W * PX + 44, H * PX + 40, rim);
    const words = ['POCKET CUP', 'LAST MINUTE', 'POCKET CUP', 'FAIR PLAY', 'POCKET CUP', 'GOLDEN BOOT'];                              // boards along the far side
    box(SIDE - 22, TOP - 22, W * PX + 44, 11, mono ? ink : '#0e1a3a');
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = 'bold 9px "Trebuchet MS", sans-serif';
    words.forEach((t, i) => { const w = (W * PX + 44) / words.length, x = SIDE - 22 + w * i; if (!mono) box(x, TOP - 22, w, 11, ['#0e1a3a', '#f2c230', '#8d1120'][i % 3]); g.fillStyle = mono ? MONO.page : i % 3 === 1 ? '#111' : '#fff'; g.fillText(t, x + w / 2, TOP - 16); });
    const strip = W * PX / 12;
    for (let i = 0; i < 12; i++) box(SIDE + i * strip, TOP - 8, strip + 1, H * PX + 16, calm || i % 2 ? a : b);
    box(SIDE - 10, TOP - 8, 10, H * PX + 16, calm ? a : b); box(SIDE + W * PX, TOP - 8, 10, H * PX + 16, a);
    if (!mono && !calm) for (let i = 0; i < 900; i++) box(SIDE + noise(i, 1) * W * PX, TOP + noise(i, 2) * H * PX, 1, 2, i % 2 ? mark1 : mark2);
    if (!mono && !calm && kind === 'mud') for (let i = 0; i < 70; i++) { const x = SIDE + noise(i, 5) * W * PX, y = TOP + noise(i, 6) * H * PX, l = 5 + noise(i, 7) * 14; if (Math.abs(x - WIDE / 2) > 90) { box(x, y, l, 3, '#4b6b30'); box(x + 2, y - 2, l - 4, 7, '#4b6b30'); } else { box(x, y, l, 2, '#5c4126'); } }
    if (!mono && !calm && kind === 'street') for (let i = 0; i < 26; i++) { let x = SIDE + noise(i, 8) * W * PX, y = TOP + noise(i, 9) * H * PX; for (let k = 0; k < 16; k++) { box(x, y, 2, 1, '#4b5059'); x += 1 + noise(i, k) * 2; y += noise(k, i) * 3 - 1.4; } }
    g.fillStyle = line;
    const dot = (x, y) => g.fillRect(Math.round(x), Math.round(y), mono ? 1 : 2, mono ? 1 : 2), hline = (x, y, w) => box(x, y, w, mono ? 1 : 2, line), vline = (x, y, h) => box(x, y, mono ? 1 : 2, h, line);
    const frame = (x, y, w, h) => { hline(sx(x), sy(y), w * PX); hline(sx(x), sy(y + h) - 1, w * PX); vline(sx(x), sy(y), h * PX); vline(sx(x + w) - 1, sy(y), h * PX); };
    const arc = (x, y, r, from, to) => { g.fillStyle = line; for (let t = from; t < to; t += 0.012) dot(sx(x) + Math.cos(t) * r * PX, sy(y) + Math.sin(t) * r * PX); };
    frame(0, 0, W, H); vline(sx(W / 2) - 1, sy(0), H * PX); arc(W / 2, MID, 6, 0, 6.29); dot(sx(W / 2) - 1, sy(MID) - 1); box(sx(W / 2) - 2, sy(MID) - 2, 4, 4, line);
    for (const s of [0, 1]) {
      frame(s ? W - BOX_X : 0, MID - BOX_Y, BOX_X, BOX_Y * 2); frame(s ? W - 4 : 0, MID - 6, 4, 12);
      box(sx(s ? W - SPOT : SPOT) - 1, sy(MID) - 1, 3, 3, line);
      const a0 = Math.acos((BOX_X - SPOT) / 4.6);
      arc(s ? W - SPOT : SPOT, MID, 4.6, (s ? Math.PI : 0) - a0, (s ? Math.PI : 0) + a0);
      for (const y of [0, H]) arc(s ? W : 0, y, 1, s ? (y ? Math.PI : Math.PI / 2) : (y ? -Math.PI / 2 : 0), s ? (y ? Math.PI * 1.5 : Math.PI) : (y ? 0 : Math.PI / 2));
    }
    return c;
  }
  function goalPicture(right, mono) {                                           // the net, drawn over the ball and the players inside it
    const w = 16, h = GOAL * PX + 18, c = paper(w + 4, h + 4), g = c.getContext('2d'), X = x => right ? x : w + 1 - x;
    const box = (x, y, k, ww = 1, hh = 1) => { g.fillStyle = k; g.fillRect(right ? x : w + 2 - x - ww, y, ww, hh); }, net = mono ? MONO.ink : '#ffffffa8', post = mono ? MONO.ink : '#ffffff';
    for (let y = 17; y < h; y++) for (let x = 2; x < w; x++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) box(x, y - Math.round((w - x) * 0), net);
    for (let y = 2; y < 18; y++) for (let x = 2; x < w - (16 - y) * 0.5; x++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) box(x, y, net);
    box(0, 0, mono ? MONO.ink : '#0008', 1, h + 2);
    box(0, 0, post, 2, h); box(0, 0, post, 2, 18); box(0, h - 17, post, 3, 17); box(0, 0, post, 3, 17);
    return c;
  }

  // ---------- One picture ----------
  function start(canvas) {
    const g = canvas.getContext('2d', { alpha: false });
    let land = null, teams = null, nets = null, look = {}, cam = null, sparks = [], mark = '#ffe14a';
    function dress(kits, options) {
      look = options;
      land = ground(kits, { ...options, kind: options.ground });
      const walls = options.ground || 'grass';
      mark = options.mono ? MONO.ink : walls === 'snow' ? '#c4005a' : '#ffe14a';
      teams = kits.map((k, i) => players(k, options.seeds?.[i] ?? i * 2 + 1, options.mono, options.people?.[i]));
      nets = [goalPicture(false, options.mono), goalPicture(true, options.mono)];
    }
    const throwSparks = (x, y, n = 60) => { for (let i = 0; i < n; i++) sparks.push({ x, y, z: 1, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 12, vz: 4 + Math.random() * 9, k: ['#ffe14a', '#ffffff', '#ff5a5a', '#62c0ff'][i % 4], life: 2 }); };
    function render(m, dt, { zoom, lift = 0, top = 0 }) {
      const w = canvas.width, h = canvas.height, s = zoom, vw = w / s, vh = h / s, b = m.ball, focus = m.phase === 'goal' && m.scorer ? m.scorer : b;
      // the camera follows the ball and looks a little ahead of it
      const ahead = m.phase === 'play' ? clamp((m.owner ? Math.cos(m.owner.a) * 3.5 : b.vx * 0.25), -5, 5) : 0;
      let cx = sx(focus.x + ahead), cy = sy(focus.y) + lift / s;
      cx = vw >= WIDE ? WIDE / 2 : clamp(cx, vw / 2 + 20, WIDE - vw / 2 - 20);
      cy = clamp(cy, vh / 2 + 24 - top / s, Math.max(vh / 2 + 24 - top / s, HIGH - vh / 2 - 22 + lift / s * 2));
      if (!cam) cam = { x: cx, y: cy };
      const k = 1 - Math.exp(-dt * 4.2);
      cam.x += (cx - cam.x) * k; cam.y += (cy - cam.y) * k;
      const ox = Math.round(w / 2 - cam.x * s), oy = Math.round(h / 2 - cam.y * s), ink = look.mono ? MONO.ink : '#0b0f0d';
      const box = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.ceil(ww * s), Math.ceil(hh * s)); };
      g.imageSmoothingEnabled = false;
      g.fillStyle = look.mono ? MONO.page : '#171c26'; g.fillRect(0, 0, w, h);
      g.drawImage(land, ox, oy, WIDE * s, HIGH * s);
      const put = (pic, x, y) => g.drawImage(pic, Math.round(ox + x * s), Math.round(oy + y * s), pic.width * s, pic.height * s);
      const shade = look.mono ? null : '#0a1f1266';
      const things = m.players.map(p => ({ y: p.y, draw: () => man(p) }));
      things.push({ y: b.y + (m.owner && Math.sin(m.owner.a) < -0.4 ? -0.3 : 0.15), draw: ball });
      // marks on the ground go under everybody
      const sel = m.sel, blink = m.clock % 0.5 < 0.25;
      if (sel && m.phase !== 'end') ring(sel, mark, 1);
      if (m.target && m.target !== sel && m.target.t === 0) ring(m.target, look.mono ? MONO.ink : look.ground === 'snow' ? '#1c4aa6' : '#ffffff', blink);
      function ring(p, c, on) { if (!on) return; const x = sx(p.x), y = sy(p.y); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; box(Math.round(x + Math.cos(a) * 9) - 1, Math.round(y + Math.sin(a) * 5) - 1, 2, 2, c); } }
      for (const p of m.players) if (shade) { box(sx(p.x) - 5, sy(p.y) - 1, 10, 3, shade); box(sx(p.x) - 4, sy(p.y) - 2, 8, 5, shade); }
      if (shade) { const r = b.z > 1 ? 2 : 3; box(sx(b.x) - r, sy(b.y) - 1, r * 2, 2, '#06130bb0'); } else if (b.z > 0.5) box(sx(b.x) - 2, sy(b.y), 4, 1, ink);
      things.sort((p, q) => p.y - q.y).forEach(t => t.draw());
      function man(p) {
        const pics = teams[p.t][p.i], c = Math.cos(p.a), n = Math.sin(p.a), flip = c < 0 ? 1 : 0, v = Math.hypot(p.vx, p.vy), act = p.act?.kind;
        const x = sx(p.x), y = sy(p.y);
        if (act === 'slide' || act === 'down' || act === 'dive') {
          const up = act === 'dive' ? Math.sin(Math.min(1, p.act.t / 0.5) * Math.PI) * 5 : 0, side = act === 'dive' ? (p.act.side < 0 ? 1 : 0) : 1 - flip;
          if (act === 'dive') { g.save(); g.translate(Math.round(ox + x * s), Math.round(oy + (y - 6 - up) * s)); g.rotate(p.act.side * Math.PI / 2 * 0.92); const q = pics['dive0']; g.drawImage(q, -q.width * s / 2, -q.height * s / 2, q.width * s, q.height * s); g.restore(); return; }
          return put(pics[act + side], x - 9, y - 8);
        }
        const star = m.phase === 'goal' && p === m.scorer && p.t === 0 ? look.party : '', beat = 3.2 - m.wait;      // the celebration you picked
        const spin = (pic, angle, up) => { g.save(); g.translate(Math.round(ox + x * s), Math.round(oy + (y - 9 - up) * s)); g.rotate(angle); g.drawImage(pic, -pic.width * s / 2, -pic.height * s / 2, pic.width * s, pic.height * s); g.restore(); };
        if (star === 'flip' && beat > 0.5) { const t = (beat % 0.9) / 0.6; return t < 1 ? spin(pics['side1' + flip], (flip ? -1 : 1) * t * 6.283, Math.sin(t * Math.PI) * 15) : put(pics['front0' + '0'], x - 7, y - 17); }
        if (star === 'knees' && beat > 0.7) return put(pics['slide' + (1 - flip)], x - 9, y - 8);
        if (star === 'plane' && beat > 0.3) return spin(pics['side' + (1 + Math.floor(m.clock * 8) % 2) + flip], Math.sin(m.clock * 5) * 0.5, 2);
        if (star === 'dance' && beat > 0.6) { const k = Math.floor(m.clock * 5) % 4; return put(pics[['side00', 'front10', 'side01', 'front20'][k]], x - 7 + [2, 0, -2, 0][k], y - 17 - (k % 2) * 3); }
        const view = Math.abs(c) > 0.62 ? 'side' : n > 0 ? 'front' : 'back', frame = act === 'kick' ? 1 : v < 0.7 ? 0 : 1 + Math.floor(p.step * 2) % 2;
        const joy = m.phase === 'goal' && m.scorer && p.t === m.scorer.t && !p.gk ? Math.abs(Math.sin(m.clock * 9 + p.i)) * 5 : act === 'head' ? 5 : 0;
        put(pics[view + frame + (view === 'side' ? flip : 0)], x - 7, y - 17 - joy);
      }
      function ball() {
        const x = Math.round(sx(b.x)) - 3, y = Math.round(sy(b.y) - b.z * PX) - 5, skin = BALLS[look.ground === 'snow' && (look.ball || 'classic') === 'classic' ? 'orange' : look.ball] || BALLS.classic, roll = Math.floor(b.spin * 1.6) % 3;
        if (look.mono) { box(x - 1, y, 8, 6, MONO.page); box(x, y - 1, 6, 8, MONO.page); box(x, y + 1, 6, 4, ink); box(x + 1, y, 4, 6, ink); box(x + 2, y + 1, 1, 1, MONO.page); return; }
        box(x - 1, y, 8, 6, ink); box(x, y - 1, 6, 8, ink); box(x, y + 1, 6, 4, skin[0]); box(x + 1, y, 4, 6, skin[0]);
        box(x + 1 + roll, y + 2, 2, 2, skin[1]); box(x + (roll ? 0 : 4), y + (roll === 1 ? 4 : 1), 1, 1, skin[1]);
      }
      put(nets[0], sx(0) - 18, sy(MID - GOAL / 2) - 17); put(nets[1], sx(W) - 1, sy(MID - GOAL / 2) - 17);
      if (sel && m.phase !== 'end' && m.phase !== 'goal') {                      // a big arrow over your player
        const x = Math.round(sx(sel.x)) - 5, y = Math.round(sy(sel.y)) - 30 - (Math.floor(m.clock * 3) % 2), c = look.mono ? MONO.ink : '#ffe14a';
        for (let i = 0; i < 5; i++) box(x + i - 1, y + i - (i ? 0 : 1), 12 - i * 2, 3, look.mono ? MONO.page : ink); for (let i = 0; i < 5; i++) box(x + i, y + i, 10 - i * 2, 1, c);
        const sp = m.set?.taker === sel && m.set.moved || m.owner === sel;       // where a pass would go
        if (sp) for (let i = 3; i < 6; i++) { const px = sx(sel.x) + Math.cos(sel.a) * i * 5, py = sy(sel.y) + Math.sin(sel.a) * i * 5; box(px - 1, py - 1, 3, 3, ink); if (!look.mono) box(px - 1, py - 1, 2, 2, '#ffe14a'); }
        if (m.charging) { const bx = Math.round(sx(sel.x)) - 13, by = Math.round(sy(sel.y)) + 7; box(bx - 1, by - 1, 28, 7, ink); box(bx, by, 26, 5, look.mono ? MONO.page : '#39424a'); box(bx, by, 26 * m.charge, 5, look.mono ? MONO.ink : m.charge > 0.85 ? '#ff5a4a' : '#ffe14a'); }
      }
      if (sel && look.names?.[sel.i] && ['play', 'set'].includes(m.phase)) {     // the name you gave this player
        g.font = `bold ${Math.max(6.4 * s, 15 * (look.dpr || 1))}px "Trebuchet MS", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round';
        const x = ox + sx(sel.x) * s, y = oy + (sy(sel.y) + (m.charging ? 16 : 8)) * s;
        g.lineWidth = Math.max(4, s * 1.4); g.strokeStyle = look.mono ? MONO.page : '#0b0f0d'; g.strokeText(look.names[sel.i], x, y); g.fillStyle = look.mono ? MONO.ink : '#fff'; g.fillText(look.names[sel.i], x, y);
      }
      sparks = sparks.filter(p => (p.life -= dt) > 0);
      for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 12 * dt; p.vx *= 0.98; box(sx(p.x), sy(p.y) - p.z * PX, 3, 3, look.mono ? MONO.ink : p.k); }
      return { x: v => (ox + sx(v) * s), y: v => (oy + sy(v) * s) };
    }
    return { dress, render, throwSparks, cut: () => { cam = null; }, portrait: (kit, seed, mono) => players(kit, seed, mono)[3].front00, MONO };
  }
  return { start, kitOf, GROUNDS, BALLS, BOOTS, SKINS, HAIRS, sprite: (kit, skin, hair) => sprite([...HEAD.front, ...BODY.front, ...LEGS.front[0]], kit, { skin, hair }, 0, false), PX, HIGH, WIDE, players, MONO };
})();
