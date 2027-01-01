// The 3D picture: a gym, a hoop with a net, and a player whose body is built anew for every frame. WebGL 2, no libraries.
const Draw = (() => {
  const { RIM, BOARD, R, clamp, mix } = Play;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const size = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (size(a) || 1)), between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const WHITE = [0.998, 0.998];                                // a white spot of the picture sheets, for parts with a plain colour

  // ---------- Shapes: lists of corners with place, normal, colour and picture position. A normal of 0 means "don't shade". ----------
  function mesh() {
    const data = [];
    const put = (p, n, c, u) => data.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u[0], u[1]);
    const quad = (a, b, c, d, color, uv = [WHITE, WHITE, WHITE, WHITE], flat = false) => {
      const n = flat ? [0, 0, 0] : unit(cross(sub(b, a), sub(d, a)));
      for (const [p, u] of [[a, uv[0]], [b, uv[1]], [c, uv[2]], [a, uv[0]], [c, uv[2]], [d, uv[3]]]) put(p, n, color, u);
    };
    const box = (x0, y0, z0, x1, y1, z1, color, flat) => {
      const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
      for (const f of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
        [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]])
        quad(...f.map(k => v(...k)), color, undefined, flat);
    };
    // Rings joined into a smooth skin. Every ring has a middle c and two arms, x and z.
    const skin = (rings, color, sides = 10, uv = null) => {
      const points = rings.map((r, i) => {
        const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], along = sub(b.c, a.c), length = size(along) || 1e-4;
        const lx = size(r.x) || 1e-5, lz = size(r.z) || 1e-5, slope = ((size(b.x) + size(b.z)) - (size(a.x) + size(a.z))) / 2 / length, dir = mul(along, 1 / length);
        return Array.from({ length: sides + 1 }, (_, k) => {
          const t = k / sides * Math.PI * 2, s = Math.sin(t), co = Math.cos(t);
          const out = unit(add(mul(r.x, co / lx / lx), mul(r.z, s / lz / lz)));
          return { p: add(r.c, add(mul(r.x, co), mul(r.z, s))), n: unit(sub(out, mul(dir, clamp(slope, -4, 4)))), u: uv ? [mix(uv[0], uv[2], k / sides), mix(uv[1], uv[3], r.v)] : WHITE };
        });
      });
      for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < sides; k++) {
        const a = points[i][k], b = points[i][k + 1], c = points[i + 1][k + 1], d = points[i + 1][k];
        for (const q of [a, b, c, a, c, d]) put(q.p, q.n, color, q.u);
      }
    };
    // An arm or leg from a to b. shape is a list of [how far along, thickness].
    const limb = (a, b, shape, color, sides = 9, front = [0, 0, 1]) => {
      const way = unit(sub(b, a)), side = unit(cross(Math.abs(dot(way, front)) > 0.95 ? [1, 0, 0] : front, way)), ahead = cross(way, side);
      skin(shape.map(([t, r, r2 = r]) => ({ c: between(a, b, t), x: mul(side, r), z: mul(ahead, r2) })), color, sides);
    };
    const ball = (c, r, color, sides = 10) => skin(Array.from({ length: 7 }, (_, i) => { const t = i / 6 * Math.PI, s = Math.sin(t) * r + 1e-4; return { c: [c[0], c[1] - Math.cos(t) * r, c[2]], x: [s, 0, 0], z: [0, 0, s] }; }), color, sides);
    return { data, put, quad, box, skin, limb, ball };
  }

  // ---------- Pictures ----------
  const paper = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; };
  const noise = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const FLOOR = { x0: -10, x1: 10, z0: -2, z1: 24 };
  const COURTS = { maple: ['#d9a566', '#8d2b24', '#ffffff'], street: ['#c99a62', '#1d4e89', '#ffffff'], night: ['#5b4636', '#14161c', '#ffc94d'], mint: ['#dcb27c', '#1f7a5c', '#ffffff'], royal: ['#b98550', '#4b2a86', '#ffd54a'] };
  function floorPicture(name) {
    const [wood, paint, line] = COURTS[name] || COURTS.maple;
    return paper(1536, 2048, (c, w, h) => {
      const rnd = noise(7), base = rgb(wood).map(v => v * 255), plank = w / 150;
      for (let i = 0; i < 150; i++) for (let y = -rnd() * 300; y < h;) {
        const l = 130 + rnd() * 240, k = 0.9 + rnd() * 0.17;
        c.fillStyle = `rgb(${base.map(v => v * k).join()})`;
        c.fillRect(i * plank, y, plank + 1, l);
        c.fillStyle = '#0000001c';
        c.fillRect(i * plank, y, plank, 1.5);
        y += l;
      }
      c.fillStyle = '#00000014';
      for (let i = 0; i < 150; i++) c.fillRect(i * plank, 0, 1, h);
      c.save();
      c.scale(w / (FLOOR.x1 - FLOOR.x0), h / (FLOOR.z1 - FLOOR.z0));
      c.translate(-FLOOR.x0, -FLOOR.z0);
      c.fillStyle = paint;
      c.globalAlpha = 0.9;
      c.fillRect(-2.45, 0, 4.9, 5.8);
      c.beginPath(); c.arc(0, 14, 1.8, 0, 7); c.fill();
      c.fillRect(-10, -2, 2.45, 26); c.fillRect(7.55, -2, 2.45, 26); c.fillRect(-10, -2, 20, 1.95);
      c.globalAlpha = 1;
      c.strokeStyle = line;
      c.lineWidth = 0.06;
      c.strokeRect(-7.5, 0, 15, 28);
      c.strokeRect(-2.45, 0, 4.9, 5.8);
      for (const x of [-1, 1]) for (const z of [1.75, 2.6, 3.45, 4.3]) c.fillRect(x * 2.45 + (x > 0 ? 0 : -0.14), z, 0.14, 0.06), c.fillStyle = line;
      c.beginPath(); c.arc(0, 5.8, 1.8, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(-7.5, 14); c.lineTo(7.5, 14); c.stroke();
      c.beginPath(); c.arc(0, 14, 1.8, 0, 7); c.stroke();
      const a = Math.acos(6.6 / 6.75);
      c.beginPath(); c.moveTo(6.6, 0); c.lineTo(6.6, 2.99); c.arc(0, RIM.z, 6.75, a, Math.PI - a); c.lineTo(-6.6, 0); c.stroke();
      c.beginPath(); c.arc(0, RIM.z, 1.25, 0, Math.PI); c.stroke();
      c.restore();
      c.save();
      c.translate(w / 2, (14 - FLOOR.z0) / 26 * h);
      c.fillStyle = line;
      c.font = '900 92px "Trebuchet MS", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('GYM', 0, 4);
      c.restore();
    });
  }
  const wallPicture = () => paper(1024, 512, (c, w, h) => {     // painted blocks with a stripe; the lower right corner stays white
    const rnd = noise(11);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 17; x++) {
      const k = 0.94 + rnd() * 0.06, low = y > 9, [r, g, b] = low ? [62, 86, 122] : [222, 214, 196];
      c.fillStyle = `rgb(${r * k},${g * k},${b * k})`;
      c.fillRect((x + (y % 2) / 2) * 64, y * 32, 64, 32);
      c.strokeStyle = low ? '#2f4563' : '#bdb49f';
      c.lineWidth = 2;
      c.strokeRect((x + (y % 2) / 2) * 64, y * 32, 64, 32);
    }
    c.fillStyle = '#e2a63a';
    c.fillRect(0, 304, w, 16);
    c.fillStyle = '#fff';
    c.fillRect(w - 6, h - 6, 6, 6);
  });
  const signPicture = () => paper(1024, 512, (c, w, h) => {     // banners, scoreboard and wall pads
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const banner = (x, color, top, big) => {
      c.fillStyle = color; c.fillRect(x, 0, 160, 300);
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(x + 10, 10, 140, 280);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 26px "Trebuchet MS", sans-serif'; c.fillText(top, x + 80, 60);
      c.font = '900 84px "Trebuchet MS", sans-serif'; c.fillText(big, x + 80, 165, 122);
    };
    banner(0, '#8d2b24', 'PRACTICE', 'TIME'); banner(170, '#1d4e89', 'EVERY', 'DAY'); banner(340, '#1f6b4a', 'SINCE', '03');
    c.fillStyle = '#11141a'; c.fillRect(520, 0, 480, 230);
    c.strokeStyle = '#39414f'; c.lineWidth = 10; c.strokeRect(525, 5, 470, 220);
    c.font = '700 30px "Trebuchet MS", sans-serif'; c.fillStyle = '#dfe6f2'; c.fillText('OPEN GYM', 760, 42);
    c.fillStyle = '#8d2b24'; c.fillRect(0, 320, 500, 190);
    c.fillStyle = '#00000030'; for (let x = 0; x < 500; x += 100) c.fillRect(x, 320, 5, 190);
    c.fillStyle = '#fff'; c.fillRect(w - 6, h - 6, 6, 6);
  });
  function scoreboard(c, made, tries) {                        // the board on the wall shows your real numbers
    c.fillStyle = '#11141a'; c.fillRect(535, 62, 450, 155);
    c.font = '900 96px Consolas, "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffb02e'; c.fillText(String(made).padStart(2, '0'), 650, 125);
    c.fillStyle = '#ff5a4a'; c.fillText(String(tries).padStart(2, '0'), 870, 125);
    c.font = '700 26px "Trebuchet MS", sans-serif'; c.fillStyle = '#dfe6f2'; c.fillText('MADE', 650, 195); c.fillText('SHOTS', 870, 195);
  }
  const JERSEYS = { red: ['#c8102e', '#ffffff', '#f5c542'], blue: ['#1d52b8', '#ffffff', '#ffc72c'], black: ['#1a1c22', '#ffffff', '#e0342b'], white: ['#f4f4f2', '#1d2f5c', '#c8102e'], green: ['#0f7a43', '#ffffff', '#e9d9a6'], purple: ['#5a2d91', '#ffd24a', '#ffffff'], gold: ['#f2b51d', '#3b1f6b', '#ffffff'] };
  function playerPicture(look) {                               // jersey on the left half, face on the right; x goes once around the body
    return paper(1024, 512, (c, w, h) => {
      const [main, letters, trim] = JERSEYS[look.jersey] || JERSEYS.red;
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.fillStyle = main; c.fillRect(0, 0, 512, 512);
      c.fillStyle = trim; c.fillRect(0, 486, 512, 26);
      for (const x of [0, 256, 512]) { c.fillRect(x - 15, 0, 30, 512); }
      c.fillStyle = letters;
      for (const x of [0, 256, 512]) { c.fillRect(x - 5, 0, 10, 512); }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const text = (t, x, y, px, wide) => { c.save(); c.translate(x, y); c.font = `900 ${px}px "Trebuchet MS", "Arial Black", sans-serif`; c.scale(Math.min(1, wide / c.measureText(t).width), 1); c.lineWidth = px * 0.1; c.strokeStyle = trim; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore(); };
      text(look.number, 128, 250, 130, 130);
      text(look.number, 384, 300, 210, 190);
      if (look.name) text(look.name.toUpperCase(), 384, 150, 54, 205);
      const skin = look.skin;
      c.fillStyle = skin; c.fillRect(512, 0, 500, 500);
      const cx = 512 + 125, dark = '#00000055';                 // the face sits a quarter of the way around
      c.fillStyle = dark; c.beginPath(); c.ellipse(cx, 385, 42, 9, 0, 0, 7); c.fill();
      c.fillStyle = '#7a3b35'; c.beginPath(); c.ellipse(cx, 383, 34, 7, 0, 0, 7); c.fill();
      c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(cx, 322, 22, 11, 0, 0, 7); c.fill();
      for (const s of [-1, 1]) {
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx + s * 43, 248, 19, 10, 0, 0, 7); c.fill();
        c.fillStyle = '#20140e'; c.beginPath(); c.arc(cx + s * 43, 248, 9, 0, 7); c.fill();
        c.fillStyle = look.hair; c.save(); c.translate(cx + s * 44, 220); c.rotate(s * 0.1); c.fillRect(-25, -5, 50, 10); c.restore();
      }
      c.fillStyle = '#fff'; c.fillRect(w - 8, h - 8, 8, 8);
    });
  }
  const BALLS = { orange: ['#d9692b', '#2a1710'], street: ['#a8452a', '#f2e6d0'], tricolor: ['#e9e9ee', '#1d2f5c'], black: ['#25272e', '#ffb52e'], gold: ['#f0bf3a', '#5d3d04'] };
  const ballPicture = name => paper(512, 256, (c, w, h) => {
    const [main, seam] = BALLS[name] || BALLS.orange, rnd = noise(3);
    c.fillStyle = main; c.fillRect(0, 0, w, h);
    if (name === 'tricolor') for (let i = 0; i < 8; i++) { c.fillStyle = ['#c8102e', '#f4f4f2', '#1d52b8', '#f4f4f2'][i % 4]; c.fillRect(i * 64, 0, 64, h); }
    c.fillStyle = '#00000016'; for (let i = 0; i < 2600; i++) c.fillRect(rnd() * w, rnd() * h, 2, 2);
    c.strokeStyle = seam; c.lineWidth = 7;
    for (const x of [0, 128, 256, 384, 512]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  });

  // ---------- The gym ----------
  function gym() {
    const walls = mesh(), signs = mesh(), things = mesh(), lit = mesh();
    const H = 8.6, W = 10, Z0 = -2, Z1 = 24;
    const wall = (a, b, length, shade) => {                    // from corner a to b, one picture is 8 m wide and covers the full height
      for (let i = 0; i < length / 4; i++) {
        const p = between(a, b, i / (length / 4)), q = between(a, b, (i + 1) / (length / 4)), u = (i % 2) / 2;
        walls.quad([p[0], 0, p[2]], [q[0], 0, q[2]], [q[0], H, q[2]], [p[0], H, p[2]], [shade, shade, shade], [[u, 0.98], [u + 0.5, 0.98], [u + 0.5, 0], [u, 0]], true);
      }
    };
    wall([-W, 0, Z0], [W, 0, Z0], 20, 0.93);
    wall([-W, 0, Z1], [-W, 0, Z0], 24, 0.8);
    wall([W, 0, Z0], [W, 0, Z1], 24, 0.8);
    wall([W, 0, Z1], [-W, 0, Z1], 20, 0.8);
    lit.quad([-W, H, Z0], [W, H, Z0], [W, H, Z1], [-W, H, Z1], rgb('#3a3f49'), undefined, true);
    for (let z = 0; z < Z1; z += 4) {                          // roof beams and lamps
      things.box(-W, H - 0.55, z - 0.12, W, H - 0.3, z + 0.12, rgb('#59616f'));
      for (const x of [-6, 0, 6]) { things.box(x - 0.62, H - 0.72, z - 0.32, x + 0.62, H - 0.56, z + 0.32, rgb('#2b2f37')); lit.quad([x - 0.55, H - 0.73, z - 0.26], [x + 0.55, H - 0.73, z - 0.26], [x + 0.55, H - 0.73, z + 0.26], [x - 0.55, H - 0.73, z + 0.26], [1, 0.98, 0.9], undefined, true); }
    }
    for (const s of [-1, 1]) for (let z = 1; z < Z1 - 3; z += 4.2) {     // high windows on both sides
      const x = s * (W - 0.02);
      lit.quad([x, 5.3, z], [x, 5.3, z + 3], [x, 7.5, z + 3], [x, 7.5, z], rgb('#cfe8fb'), undefined, true);
      for (const k of [0, 1, 2, 3]) things.box(x - 0.05, 5.25, z + k - 0.04, x + 0.05, 7.55, z + k + 0.04, rgb('#48505c'));
      for (const y of [5.25, 6.4, 7.5]) things.box(x - 0.05, y - 0.04, z, x + 0.05, y + 0.04, z + 3, rgb('#48505c'));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {     // wooden stands, out of the way
      const x0 = s * (8.35 + i * 0.55), x1 = s * 10, y = 0.42 * (i + 1);
      things.box(Math.min(x0, x1), y - 0.42, 3, Math.max(x0, x1), y - 0.05, 20, rgb('#3c424d'));
      things.box(Math.min(x0 - s * 0.03, x1), y - 0.06, 2.95, Math.max(x0 - s * 0.03, x1), y, 20.05, rgb('#b9854c'));
    }
    const sign = (x, y, w, h, u0, v0, u1, v1, z = Z0 + 0.02) => signs.quad([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [1, 1, 1], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], true);
    const px = v => v / 1024, py = v => v / 512;
    sign(-7.6, 5, 1.45, 2.7, px(0), 0, px(160), py(300)); sign(-5.8, 5, 1.45, 2.7, px(170), 0, px(330), py(300)); sign(-4, 5, 1.45, 2.7, px(340), 0, px(500), py(300));
    sign(3, 5.1, 5.2, 2.5, px(520), 0, px(1000), py(230));
    signs.box(-3, 0.1, Z0, 3, 2.1, Z0 + 0.07, [1, 1, 1]);
    sign(-3, 0.1, 6, 2, px(0), py(322), px(500), py(508), Z0 + 0.08);
    // the arms that carry the hoop
    for (const x of [-0.55, 0.55]) { things.limb([x, 3.1, Z0], [x, 3.1, 1.14], [[0, 0.045], [1, 0.045]], rgb('#5d6674'), 8); things.limb([x, 4.9, Z0], [x, 3.75, 1.14], [[0, 0.04], [1, 0.04]], rgb('#5d6674'), 8); }
    things.box(-0.62, 3.02, 1.08, 0.62, 3.14, 1.15, rgb('#5d6674')); things.box(-0.62, 3.7, 1.08, 0.62, 3.8, 1.15, rgb('#5d6674'));
    // a rack of balls by the wall
    for (const y of [0.35, 0.85]) { things.box(6.1, y - 0.05, -1.75, 8.1, y, -1.35, rgb('#5d6674')); for (let i = 0; i < 7; i++) things.ball([6.26 + i * 0.28, y + 0.13, -1.55], 0.12, rgb(i % 3 ? '#c9602a' : '#9c4526'), 8); }
    for (const x of [6.1, 8.1]) things.box(x - 0.03, 0, -1.75, x + 0.03, 1, -1.35, rgb('#39414f'));
    return { walls, signs, things, lit };
  }
  function hoop() {
    const m = mesh(), orange = rgb('#ff5a1f'), ring = 28;
    for (let i = 0; i < ring; i++) {
      const p = k => { const a = k / ring * Math.PI * 2; return [RIM.x + Math.cos(a) * RIM.r, RIM.y, RIM.z + Math.sin(a) * RIM.r]; };
      m.limb(p(i), p(i + 1.05), [[0, 0.0125], [1, 0.0125]], orange, 6, [0, 1, 0]);
    }
    m.box(-0.06, RIM.y - 0.07, BOARD.z, 0.06, RIM.y + 0.012, RIM.z - RIM.r, orange);
    const edge = (x0, y0, x1, y1, t, c) => { m.box(x0, y0, BOARD.z - 0.03, x1, y0 + t, BOARD.z + 0.004, c); m.box(x0, y1 - t, BOARD.z - 0.03, x1, y1, BOARD.z + 0.004, c); m.box(x0, y0, BOARD.z - 0.03, x0 + t, y1, BOARD.z + 0.004, c); m.box(x1 - t, y0, BOARD.z - 0.03, x1, y1, BOARD.z + 0.004, c); };
    edge(-BOARD.w, BOARD.low, BOARD.w, BOARD.high, 0.05, [0.97, 0.97, 0.97]);
    edge(-0.295, RIM.y + 0.1, 0.295, RIM.y + 0.55, 0.05, [0.97, 0.97, 0.97]);
    m.box(-BOARD.w - 0.01, BOARD.low - 0.06, BOARD.z - 0.05, BOARD.w + 0.01, BOARD.low, BOARD.z + 0.02, rgb('#c8102e'));
    const glass = mesh();
    glass.quad([-BOARD.w, BOARD.low, BOARD.z], [BOARD.w, BOARD.low, BOARD.z], [BOARD.w, BOARD.high, BOARD.z], [-BOARD.w, BOARD.high, BOARD.z], [0.9, 0.96, 1], undefined, true);
    return { m, glass };
  }

  // ---------- Net: knots on threads that swing when a ball goes through ----------
  const NET = { around: 12, down: 6 };
  function makeNet() {
    const knots = [];
    for (let j = 0; j < NET.down; j++) for (let i = 0; i < NET.around; i++) {
      const a = (i + j / 2) / NET.around * Math.PI * 2, r = RIM.r * (1 - 0.42 * (j / (NET.down - 1)) ** 0.8), x = RIM.x + Math.cos(a) * r, y = RIM.y - j * 0.085, z = RIM.z + Math.sin(a) * r;
      knots.push({ x, y, z, px: x, py: y, pz: z, rest: [x, y, z], fixed: j === 0 });
    }
    const at = (i, j) => knots[j * NET.around + (i + NET.around) % NET.around], ropes = [];
    for (let j = 0; j < NET.down - 1; j++) for (let i = 0; i < NET.around; i++) for (const k of [0, -1]) {
      const a = at(i, j), b = at(i + k, j + 1);
      ropes.push([a, b, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)]);
    }
    function step(dt, ball) {
      for (const k of knots) {
        if (k.fixed) continue;
        const vx = (k.x - k.px) * 0.965, vy = (k.y - k.py) * 0.965, vz = (k.z - k.pz) * 0.965;
        k.px = k.x; k.py = k.y; k.pz = k.z;
        k.x += vx + (k.rest[0] - k.x) * 0.045; k.y += vy + (k.rest[1] - k.y) * 0.045; k.z += vz + (k.rest[2] - k.z) * 0.045;
        const dx = k.x - ball.x, dy = k.y - ball.y, dz = k.z - ball.z, d = Math.hypot(dx, dy, dz);
        if (d < R + 0.012 && d > 1e-5) { const q = (R + 0.012) / d; k.x = ball.x + dx * q; k.y = ball.y + dy * q - 0.004; k.z = ball.z + dz * q; }
      }
      for (let n = 0; n < 3; n++) for (const [a, b, l] of ropes) {
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-5, q = (d - l) / d * 0.5;
        if (q < 0) continue;
        if (a.fixed) { b.x -= dx * q * 2; b.y -= dy * q * 2; b.z -= dz * q * 2; } else { a.x += dx * q; a.y += dy * q; a.z += dz * q; b.x -= dx * q; b.y -= dy * q; b.z -= dz * q; }
      }
    }
    return { step, draw: m => { for (const [a, b] of ropes) m.limb([a.x, a.y, a.z], [b.x, b.y, b.z], [[0, 0.0055], [1, 0.0055]], [0.97, 0.97, 0.97], 3); } };
  }

  // ---------- Player ----------
  // Bends an arm or leg of two parts so that it reaches the goal; the middle joint points towards bend.
  function reach(from, goal, a, b, bend) {
    const way = sub(goal, from), far = clamp(size(way), Math.abs(a - b) + 0.02, (a + b) * 0.998), dir = unit(way), end = add(from, mul(dir, far));
    const along = (a * a - b * b + far * far) / (2 * far), out = Math.sqrt(Math.max(0, a * a - along * along));
    const side = unit(sub(bend, mul(dir, dot(bend, dir))));
    return [add(from, add(mul(dir, along), mul(side, out))), end];
  }
  function figure(m, p, look) {
    const q = p.pose, skin = look.skinRgb, [jersey, , trim] = (JERSEYS[look.jersey] || JERSEYS.red).map(rgb), hair = rgb(look.hair), shoe = look.shoe;
    const fx = Math.sin(p.face), fz = Math.cos(p.face), W = (x, y, z) => [p.x - fz * x + fx * z, p.y + y, p.z + fx * x + fz * z], dir = (x, y, z) => [-fz * x + fx * z, y, fx * x + fz * z];
    const sl = Math.sin(q.lean), cl = Math.cos(q.lean), st = Math.sin(q.twist), ct = Math.cos(q.twist);
    const T = (x, up, z, turn = 1) => {                        // a point of the upper body, which leans and twists
      const s = st * turn, c = turn ? ct : 1, x1 = x * c - z * s, z1 = x * s + z * c;
      return W(x1 + q.sway * up, q.hip + up * cl - z1 * sl, z1 * cl + up * sl);
    };
    const X = (r, turn = 1) => { const a = T(r, 0.3, 0, turn), b = T(0, 0.3, 0, turn); return sub(a, b); }, Z = (r, turn = 1) => sub(T(0, 0.3, r, turn), T(0, 0.3, 0, turn));
    // body: shorts on the hips, then the jersey, with the number going around it
    m.skin([[-0.13, 0.11, 0.09], [-0.09, 0.158, 0.12], [-0.03, 0.172, 0.13], [0.04, 0.15, 0.11], [0.08, 0.12, 0.09]].map(([y, x, z]) => ({ c: T(0, y, 0, 0.3), x: X(x, 0.3), z: Z(z, 0.3) })), jersey, 12);
    const rings = [[-0.005, 0.15, 0.11, 1], [-0.01, 0.18, 0.138, 1], [0.05, 0.174, 0.132, 0.94], [0.15, 0.164, 0.124, 0.82], [0.28, 0.182, 0.13, 0.6], [0.4, 0.2, 0.138, 0.38], [0.49, 0.196, 0.126, 0.2], [0.535, 0.175, 0.108, 0.12], [0.57, 0.132, 0.09, 0.06], [0.6, 0.088, 0.072, 0.02], [0.625, 0.062, 0.06, 0]];
    m.skin(rings.map(([y, x, z, v]) => ({ c: T(0, y, 0), x: X(x), z: Z(z), v })), [1, 1, 1], 16, [0, 0, 0.5, 1]);
    // neck and head
    const nod = q.head, neck = T(0, 0.58, 0.005), up = unit(add(dir(0, 1, 0), mul(dir(0, sl * 0.3, 1), sl * 0.35 + nod * 0.55))), ahead = unit(sub(dir(0, 0, 1), mul(up, dot(dir(0, 0, 1), up)))), right = dir(1, 0, 0);
    const skull = add(neck, add(mul(up, 0.215), mul(ahead, 0.022)));
    m.limb(T(0, 0.54, -0.005), add(neck, mul(up, 0.12)), [[0, 0.064], [0.5, 0.056], [1, 0.054]], skin, 10);
    const H = (y, x, z, off, v, tilt = 0) => ({ c: add(skull, add(mul(up, y), mul(ahead, off))), x: mul(right, x), z: add(mul(ahead, z), mul(up, tilt * z)), v });
    m.skin([H(-0.128, 0.012, 0.014, 0.05, 1), H(-0.12, 0.04, 0.04, 0.045, 0.95), H(-0.095, 0.058, 0.066, 0.028, 0.86), H(-0.05, 0.072, 0.088, 0.01, 0.7), H(0, 0.079, 0.1, 0, 0.5), H(0.05, 0.078, 0.101, -0.004, 0.32), H(0.09, 0.064, 0.083, -0.006, 0.18), H(0.118, 0.036, 0.046, -0.006, 0.08), H(0.126, 0.003, 0.003, -0.006, 0)], [1, 1, 1], 16, [0.5, 0, 0.988, 0.97]);
    for (const s of [-1, 1]) m.ball(add(skull, add(mul(right, s * 0.081), mul(ahead, -0.008))), 0.02, skin, 6);
    m.skin([[-0.03, 0.007], [-0.012, 0.014], [0.012, 0.008]].map(([y, r]) => ({ c: add(skull, add(mul(up, y - 0.012), mul(ahead, 0.1))), x: mul(right, r), z: mul(ahead, r * 1.3) })), skin, 6);
    const big = { short: 1.06, fade: 1.03, afro: 1.5, bald: 0, band: 1.06 }[look.cut] ?? 1.06;
    if (big) m.skin([H(0.028, 0.079 * big, 0.101 * big, -0.012, 0, 0.42), H(0.055, 0.08 * big, 0.1 * big, -0.01, 0, 0.3), H(0.055 + 0.04 * big, 0.066 * big, 0.085 * big, -0.008, 0, 0.12), H(0.05 + 0.075 * big, 0.038 * big, 0.05 * big, -0.006, 0), H(0.05 + 0.083 * big, 0.003, 0.003, -0.006, 0)], hair, 14);
    if (look.cut === 'band') m.skin([H(0.032, 0.083, 0.106, -0.006, 0, 0.2), H(0.062, 0.083, 0.106, -0.006, 0, 0.2)], trim, 14);
    // arms
    for (const s of [-1, 1]) {
      const goal = s < 0 ? q.handL : q.handR, sh = T(s * 0.205, 0.515, 0), lifted = clamp((goal.y - 1.45) / 0.6, 0, 1), shoulder = add(sh, dir(-s * 0.02 * lifted, 0.07 * lifted, 0));
      const [elbow, wrist] = reach(shoulder, W(goal.x, goal.y, goal.z), 0.31, 0.29, dir(s * mix(0.45, 0.75, lifted), mix(-0.6, -0.2, lifted), mix(-0.8, 0.5, lifted)));
      m.limb(shoulder, elbow, [[-0.2, 0.004], [-0.18, 0.027], [-0.12, 0.048], [-0.03, 0.061], [0.08, 0.064], [0.25, 0.059], [0.55, 0.052], [0.9, 0.04], [1.06, 0.034]], skin, 9);
      m.limb(elbow, wrist, [[-0.05, 0.034], [0.05, 0.041], [0.28, 0.045], [0.65, 0.034], [1, 0.026]], skin, 9);
      if (look.sleeve && s > 0) m.limb(elbow, wrist, [[-0.12, 0.05], [0.05, 0.048], [0.28, 0.05], [0.65, 0.039], [0.9, 0.032]], trim, 9);
      const lay = unit(sub(wrist, elbow)), down = q.follow && s > 0 ? unit(add(lay, dir(0, -1.1, 0.9))) : p.y > 0.3 ? unit(add(lay, dir(0, 0, 0.5))) : unit(add(mul(lay, 0.8), dir(0, goal.y < 1.2 ? -0.1 : 0.2, 0.5)));
      const tip = add(wrist, mul(down, 0.17)), flat = unit(cross(down, dir(s * 0.2, 0.3, 1)));
      const palm = [[0, 0.026, 0.021], [0.25, 0.04, 0.02], [0.5, 0.043, 0.018], [0.8, 0.034, 0.013], [1, 0.012, 0.007]], thick = unit(cross(down, flat));
      m.skin(palm.map(([t, a, b]) => ({ c: between(wrist, tip, t), x: mul(flat, a), z: mul(thick, b) })), skin, 8);
      m.limb(add(wrist, mul(down, 0.03)), add(add(wrist, mul(down, 0.09)), mul(flat, -s * 0.062)), [[0, 0.016], [0.6, 0.013], [1, 0.006]], skin, 6);
    }
    // legs, shorts and shoes
    for (const s of [-1, 1]) {
      const f = s < 0 ? q.footL : q.footR, toe = s < 0 ? q.toeL : q.toeR, top = T(s * 0.095, -0.05, 0, 0.3);
      const [knee, ankle] = reach(top, W(f.x, f.y, f.z), 0.455, 0.45, dir(s * 0.16, 0.1, 1));
      m.limb(top, knee, [[0.45, 0.078], [0.6, 0.068], [0.9, 0.054], [1.05, 0.045]], skin, 10);
      m.limb(top, knee, [[-0.2, 0.01], [-0.12, 0.085], [0, 0.108], [0.35, 0.118], [0.7, 0.113], [0.82, 0.112]], jersey, 12);
      m.limb(top, knee, [[0.77, 0.1155], [0.83, 0.1145]], trim, 12);
      m.limb(knee, ankle, [[-0.06, 0.046], [0.04, 0.054], [0.28, 0.06], [0.6, 0.043], [0.95, 0.033]], skin, 10, dir(0, 0, 1));
      m.limb(between(knee, ankle, 0.72), ankle, [[0, 0.044], [0.3, 0.043], [1, 0.042]], [0.96, 0.96, 0.96], 9);
      const ft = Math.sin(toe), fc = Math.cos(toe), yaw = s * 0.12, F = dir(yaw * fc, -ft, fc), U = dir(0, fc, ft), S = dir(1, 0, -yaw), P = (z, y) => add(ankle, add(mul(F, z), mul(U, y)));
      m.skin([[-0.085, -0.03, 0.014, 0.02], [-0.07, -0.022, 0.038, 0.055], [0, -0.022, 0.044, 0.058], [0.07, -0.038, 0.05, 0.043], [0.14, -0.048, 0.054, 0.034], [0.19, -0.056, 0.042, 0.024], [0.212, -0.06, 0.012, 0.012]].map(([z, y, w, h]) => ({ c: P(z, y), x: mul(S, w), z: mul(U, h) })), shoe[0], 10);
      m.skin([[-0.09, 0.016], [-0.07, 0.042], [0.02, 0.046], [0.13, 0.057], [0.19, 0.045], [0.216, 0.014]].map(([z, w]) => ({ c: P(z, -0.074), x: mul(S, w), z: mul(U, 0.013) })), shoe[1], 8);
    }
  }

  // ---------- Putting it on the screen ----------
  const VERTEX = `#version 300 es
    layout(location=0) in vec3 at; layout(location=1) in vec3 normal; layout(location=2) in vec3 color; layout(location=3) in vec2 uv;
    uniform mat4 camera, model; uniform float flip; uniform vec3 shadow;
    out vec3 n, tint, place; out vec2 pic;
    void main() {
      vec4 w = model * vec4(at, 1.0);
      if (shadow.y > 0.0) { w.xz -= shadow.xz / shadow.y * max(w.y, 0.0); w.y = 0.006; }
      w.y *= flip;
      n = mat3(model) * normal; n.y *= flip; tint = color; pic = uv; place = w.xyz;
      gl_Position = camera * w;
    }`;
  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec3 n, tint, place; in vec2 pic;
    uniform sampler2D sheet; uniform vec4 ink; uniform vec3 eye; uniform float flip;
    out vec4 result;
    void main() {
      if (ink.a < 0.0) { result = vec4(0.0, 0.0, 0.0, -ink.a); return; }
      vec3 c = texture(sheet, pic).rgb * tint;
      if (dot(n, n) > 0.01) {
        vec3 N = normalize(n), V = normalize(eye - place);
        N.y *= flip; V.y *= flip;
        float lamp = max(dot(N, normalize(vec3(0.35, 0.8, 0.5))), 0.0), fill = max(dot(N, normalize(vec3(-0.7, 0.3, 0.4))), 0.0);
        float edge = pow(1.0 - max(dot(N, V), 0.0), 3.0), shine = pow(max(dot(N, normalize(V + vec3(0.35, 0.8, 0.5))), 0.0), 28.0);
        c *= mix(vec3(0.42, 0.37, 0.34), vec3(0.6, 0.63, 0.68), N.y * 0.5 + 0.5) + lamp * vec3(0.52, 0.5, 0.45) + fill * 0.16;
        c += edge * 0.10 + shine * 0.10;
      }
      result = vec4(c, ink.a);
    }`;
  const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const times = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return r; };
  function cameraMatrix(eye, target, view, aspect) {
    const z = unit(sub(eye, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(view / 2), near = 0.15, far = 60;
    return times([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  function start(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, alpha: false });
    if (!gl) return null;
    let set = null, look = null, made = 0, tries = 0, signSheet = null;
    const net = makeNet();
    function build() {
      const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const program = gl.createProgram();
      gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(program); gl.useProgram(program);
      const at = Object.fromEntries(['camera', 'model', 'flip', 'shadow', 'sheet', 'ink', 'eye'].map(n => [n, gl.getUniformLocation(program, n)]));
      const load = (m, moving) => {
        const array = gl.createVertexArray(), buffer = gl.createBuffer();
        gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        [[3, 0], [3, 3], [3, 6], [2, 9]].forEach(([n, from], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, from * 4); });
        const shape = { array, buffer, count: 0, fill(next) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(next.data), moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this.count = next.data.length / 11; } };
        if (m) shape.fill(m);
        return shape;
      };
      const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
      const picture = source => {
        const t = gl.createTexture();
        const fill = s => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); };
        fill(source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        return { t, fill };
      };
      const room = gym(), ring = hoop(), floor = mesh(), round = mesh();
      floor.quad([FLOOR.x0, 0, FLOOR.z1], [FLOOR.x1, 0, FLOOR.z1], [FLOOR.x1, 0, FLOOR.z0], [FLOOR.x0, 0, FLOOR.z0], [1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]], true);
      round.skin(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI, s = Math.sin(a) * R + 1e-5; return { c: [0, Math.cos(a) * R, 0], x: [s, 0, 0], z: [0, 0, -s], v: i / 14 }; }), [1, 1, 1], 24, [0, 0, 1, 1]);
      signSheet = signPicture();
      scoreboard(signSheet.getContext('2d'), made, tries);
      set = { at, walls: load(room.walls), signs: load(room.signs), things: load(room.things), lit: load(room.lit), ring: load(ring.m), glass: load(ring.glass), floor: load(floor), ball: load(round), body: load(null, true), net: load(null, true),
        sheets: { white: picture(paper(4, 4, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); })), walls: picture(wallPicture()), signs: picture(signSheet), floor: null, player: null, ball: null }, picture };
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      if (look) dress(look);
    }
    function dress(next) {                                     // look: jersey, number, name, skin, hair, cut, shoe, ball, court
      look = next;
      look.skinRgb = rgb(look.skin);
      const s = set.sheets, change = (name, source) => { if (s[name]) s[name].fill(source); else s[name] = set.picture(source); };
      change('floor', floorPicture(look.court)); change('player', playerPicture(look)); change('ball', ballPicture(look.ball));
    }
    function score(m, t) { made = m; tries = t; if (!set) return; scoreboard(signSheet.getContext('2d'), m, t); set.sheets.signs.fill(signSheet); }
    let roll = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    function rollBall(b, dt) {                                 // turns the ball around the axis across its path
      const speed = Math.hypot(b.vx, b.vz), ax = speed > 0.1 ? [b.vz / speed, 0, -b.vx / speed] : [1, 0, 0], angle = b.free && b.y < R * 1.05 ? speed / R * dt : b.spin * dt;
      const s = Math.sin(angle), c = Math.cos(angle), [x, , z] = ax;
      const m = [c + x * x * (1 - c), z * s, x * z * (1 - c), -z * s, c, x * s, x * z * (1 - c), -x * s, c + z * z * (1 - c)];
      const out = new Array(9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out[j * 3 + i] = m[i] * roll[j * 3] + m[3 + i] * roll[j * 3 + 1] + m[6 + i] * roll[j * 3 + 2];
      for (let j = 0; j < 3; j++) { const l = Math.hypot(out[j * 3], out[j * 3 + 1], out[j * 3 + 2]); for (let i = 0; i < 3; i++) out[j * 3 + i] /= l; }
      roll = out;
    }
    // view: eye, target, angle; bend: how far the rim is pulled down
    function render(p, b, view, bend = 0) {
      if (!set || !look || gl.isContextLost()) return;
      const w = canvas.width, h = canvas.height, a = set.at;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.1, 0.11, 0.13, 1);
      gl.stencilMask(255);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const body = mesh(), strings = mesh();
      figure(body, p, look);
      net.draw(strings);
      set.body.fill(body); set.net.fill(strings);
      gl.uniformMatrix4fv(a.camera, false, cameraMatrix(view.eye, view.target, view.angle, w / h));
      gl.uniform3fv(a.eye, view.eye);
      const s = Math.sin(bend), c = Math.cos(bend), y0 = RIM.y, z0 = BOARD.z;      // the rim tips around the board
      const tipped = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y0 - y0 * c + z0 * s, z0 - y0 * s - z0 * c, 1];
      const turned = [roll[0], roll[1], roll[2], 0, roll[3], roll[4], roll[5], 0, roll[6], roll[7], roll[8], 0, b.x, b.y, b.z, 1];
      const show = (shape, sheet, model = IDENTITY) => { gl.bindTexture(gl.TEXTURE_2D, set.sheets[sheet].t); gl.uniformMatrix4fv(a.model, false, model); gl.bindVertexArray(shape.array); gl.drawArrays(gl.TRIANGLES, 0, shape.count); };
      const everything = () => {
        gl.uniform4f(a.ink, 1, 1, 1, 1);
        show(set.walls, 'walls'); show(set.signs, 'signs'); show(set.things, 'white'); show(set.lit, 'white');
        show(set.ring, 'white', tipped); show(set.net, 'white', tipped); show(set.body, 'player'); show(set.ball, 'ball', turned);
      };
      gl.uniform3f(a.shadow, 0, 0, 0);
      gl.disable(gl.BLEND);
      gl.uniform1f(a.flip, -1);                                // first the gym upside down: that is the reflection in the floor
      everything();
      gl.uniform1f(a.flip, 1);
      gl.enable(gl.BLEND);
      gl.uniform4f(a.ink, 1, 1, 1, 0.84);
      show(set.floor, 'floor');
      gl.enable(gl.STENCIL_TEST);                              // two lamps, two shadows; every spot gets dark only once per lamp
      gl.depthMask(false);
      [[[0.12, 1, 0.1], 0.34], [[-0.42, 1, -0.3], 0.13], [[0.5, 1, -0.2], 0.1]].forEach(([from, dark], i) => {
        gl.stencilMask(1 << i); gl.stencilFunc(gl.EQUAL, 0, 1 << i); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
        gl.uniform3fv(a.shadow, from); gl.uniform4f(a.ink, 0, 0, 0, -dark);
        show(set.body, 'white'); show(set.ball, 'white', turned); show(set.ring, 'white', tipped);
      });
      gl.disable(gl.STENCIL_TEST);
      gl.depthMask(true);
      gl.uniform3f(a.shadow, 0, 0, 0);
      gl.disable(gl.BLEND);
      everything();
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.uniform4f(a.ink, 1, 1, 1, 0.16);
      show(set.glass, 'white');
      gl.depthMask(true);
    }
    build();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); set = null; });
    canvas.addEventListener('webglcontextrestored', build);
    return { render, dress, score, rollBall, net, gl, test: { mesh, figure } };
  }
  return { start, JERSEYS, COURTS, BALLS, cameraMatrix };
})();
