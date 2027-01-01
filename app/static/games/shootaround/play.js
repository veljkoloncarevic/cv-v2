// The rules: ball physics, the player's moves and the pose he is in. No drawing and no page here, so it can be tested on its own.
// Metres and seconds. The baseline is z = 0, half court is z = 14, and x = 0 runs through the hoop. Facing f looks along (sin f, cos f).
const Play = (() => {
  const G = 9.81, R = 0.121;                                   // gravity, ball radius
  const RIM = { x: 0, y: 3.05, z: 1.575, r: 0.2286 }, BOARD = { z: 1.2, w: 0.9, low: 2.9, high: 3.95 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;     // random, usually close to 0
  const rimDistance = (x, z) => Math.hypot(x - RIM.x, z - RIM.z);
  const isThree = (x, z) => z < 2.99 ? Math.abs(x) > 6.6 : rimDistance(x, z) > 6.75;

  // ---------- Ball ----------
  // hit(what, how hard) tells the game what it touched, so it can make a sound.
  function bounce(b, nx, ny, nz, depth, back, grip) {
    b.x += nx * depth; b.y += ny * depth; b.z += nz * depth;
    const into = b.vx * nx + b.vy * ny + b.vz * nz;
    if (into >= 0) return 0;
    const k = -(1 + back) * into;
    b.vx = (b.vx + nx * k) * grip; b.vy = (b.vy + ny * k) * (ny > 0.9 ? 1 : grip); b.vz = (b.vz + nz * k) * grip;
    return -into;
  }
  function box(b, x, y, z, hx, hy, hz, back) {
    const px = clamp(b.x, x - hx, x + hx), py = clamp(b.y, y - hy, y + hy), pz = clamp(b.z, z - hz, z + hz);
    const dx = b.x - px, dy = b.y - py, dz = b.z - pz, d = Math.hypot(dx, dy, dz);
    return d < R && d > 1e-6 ? bounce(b, dx / d, dy / d, dz / d, R - d, back, 0.98) : 0;
  }
  function stepBall(b, dt, hit) {
    const n = Math.max(1, Math.ceil(dt * 300)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const above = b.y;
      b.vy -= G * h;
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      if (b.y < R) {
        b.y = R;
        if (b.vy < -0.5) { hit('floor', -b.vy); b.vy *= -0.77; b.vx *= 0.93; b.vz *= 0.93; }
        else { b.vy = 0; const k = Math.exp(-0.55 * h); b.vx *= k; b.vz *= k; }
      }
      if (Math.abs(b.x) > 9.7 && b.x * b.vx > 0) { hit('wall', Math.abs(b.vx)); b.vx *= -0.6; }
      if (b.z < -1.8 && b.vz < 0) { hit('wall', -b.vz); b.vz *= -0.6; }
      if (b.z > 21 && b.vz > 0) b.vz *= -0.6;
      if (b.pass) continue;                                    // a ball on its way back to the player ignores the hoop
      const board = box(b, 0, (BOARD.low + BOARD.high) / 2, BOARD.z - 0.02, BOARD.w, (BOARD.high - BOARD.low) / 2, 0.02, 0.7);
      if (board) hit('board', board);
      const neck = box(b, 0, RIM.y - 0.03, (BOARD.z + RIM.z - RIM.r) / 2, 0.05, 0.02, (RIM.z - RIM.r - BOARD.z) / 2, 0.5);
      if (neck) hit('rim', neck);
      const qx = b.x - RIM.x, qz = b.z - RIM.z, out = Math.hypot(qx, qz);
      if (out > 1e-6) {
        const dx = qx - qx / out * RIM.r, dz = qz - qz / out * RIM.r, dy = b.y - RIM.y, d = Math.hypot(dx, dy, dz);
        if (d < R + 0.01 && d > 1e-6) { const s = bounce(b, dx / d, dy / d, dz / d, R + 0.01 - d, 0.55, 0.99); if (s) hit('rim', s); }
      }
      if (above >= RIM.y && b.y < RIM.y && out < RIM.r - 0.03) hit('net', -b.vy);
      if (b.y < RIM.y && b.y > RIM.y - 0.45 && out < RIM.r + 0.02) {     // the net slows it down
        const k = Math.exp(-9 * h);
        b.vx *= k; b.vz *= k;
        if (b.vy < -2.5) b.vy *= Math.exp(-5 * h);
      }
    }
  }
  // The speed that drops a ball from p into the middle of the rim. longer and wider are small mistakes: a part of the speed, and an angle.
  function aim(p, longer = 0, wider = 0) {
    const dx = RIM.x - p.x, dz = RIM.z - p.z, d = Math.max(0.12, Math.hypot(dx, dz)), up = RIM.y + 0.02 - p.y;
    const a = Math.min(1.4, Math.PI / 4 + Math.atan2(up, d) / 2 + 0.1 + Math.min(0.3, 0.16 / d));
    const v = Math.sqrt(G * d * d / (2 * Math.cos(a) ** 2 * Math.max(0.05, d * Math.tan(a) - up))) * (1 + longer);
    const way = Math.atan2(dx, dz) + wider;
    return { vx: Math.sin(way) * Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.cos(way) * Math.cos(a) * v };
  }

  // ---------- Player ----------
  const GATHER = 0.2, LIFT = 3.13, PERFECT = GATHER + LIFT / G, LAND = GATHER + 2 * LIFT / G;
  const DUNK_HEIGHT = 1.1, DUNKS = ['Two-handed dunk', 'One-handed dunk', 'Tomahawk', 'Windmill', '360 dunk'];
  const greenZone = d => clamp(0.058 - d * 0.0035, 0.026, 0.05);           // seconds around the top of the jump

  function create(emit) {
    const p = { x: 0, z: 8, y: 0, vx: 0, vz: 0, face: Math.PI, side: 1, step: 0, beat: 0, has: true, act: null, cross: null, pose: null, off: null, moved: 0 };
    const b = { x: 0.3, y: 1, z: 7.7, vx: 0, vy: 0, vz: 0, free: 0, pass: false, spin: 0 };
    let shot = null, last = null;                              // shot: a try that hasn't been decided yet
    const sides = () => ({ fx: Math.sin(p.face), fz: Math.cos(p.face) });
    const world = l => { const { fx, fz } = sides(); return { x: p.x - fz * l.x + fx * l.z, y: p.y + l.y, z: p.z + fx * l.x + fz * l.z }; };
    const local = w => { const { fx, fz } = sides(), dx = w.x - p.x, dz = w.z - p.z; return { x: -dx * fz + dz * fx, y: w.y - p.y, z: dx * fx + dz * fz }; };
    const toRim = () => Math.atan2(RIM.x - p.x, RIM.z - p.z);
    const keepBall = () => { const l = local(b); p.off = { ...l, fresh: true }; };     // the next pose starts from where the ball is now

    function letGo(v) {
      Object.assign(b, v, { free: 0.001, pass: false });
      b.spin = -7;
      p.has = false;
    }
    function decide(made, how) {
      if (!shot) return;
      const s = shot;
      shot = null;
      emit(made ? 'made' : 'miss', { ...s, how });
    }
    const hit = (what, hard) => {
      if (what === 'rim' || what === 'board') { if (shot) shot.clean = false; }
      if (what === 'net') { emit('net', { hard, clean: shot?.clean }); decide(true); return; }
      if (what === 'floor') decide(false);
      emit(what, { hard });
    };

    function press(input) {                                    // the shoot button: a dunk, a layup, a jump shot, or a jump for the rebound
      if (p.act) return;
      const d = rimDistance(p.x, p.z), speed = Math.hypot(p.vx, p.vz), toward = speed > 0.3 ? ((RIM.x - p.x) * p.vx + (RIM.z - p.z) * p.vz) / speed / Math.max(d, 0.1) : 0;
      if (!p.has) { p.act = { kind: 'jump', t: 0 }; return; }
      p.cross = null;
      keepBall();
      const from = { x: p.x, z: p.z }, points = isThree(p.x, p.z) ? 3 : 2;
      if (d < 4.3 && (d < 1.5 && input.turbo || input.turbo && toward > 0.5 && speed > 3.2)) {
        let dx = (p.x - RIM.x) / Math.max(d, 0.01), dz = Math.max(0, (p.z - RIM.z) / Math.max(d, 0.01)), l = Math.hypot(dx, dz);
        if (l < 0.2) { dx = 0; dz = 1; l = 1; }
        dx /= l; dz /= l;
        const pick = d < 1.6 ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * DUNKS.length);
        p.act = { kind: 'dunk', t: 0, time: clamp(d / 6.3, 0.44, 0.7), from, dx, dz, to: { x: RIM.x + dx * 0.44, z: RIM.z + dz * 0.44 }, style: pick, start: p.face, points, distance: d };
      } else if (d < 3.2 && speed > 2 && toward > 0.4) {
        const dx = (p.x - RIM.x) / d, dz = Math.max(0.1, (p.z - RIM.z) / d);
        p.act = { kind: 'layup', t: 0, time: 0.4, from, to: { x: RIM.x + dx * 0.62, z: RIM.z + dz * 0.62 }, start: p.face, points, distance: d };
      } else p.act = { kind: 'shot', t: 0, points, distance: d, drift: speed, held: true, release: null };
      emit('jump', { kind: p.act.kind });
    }
    function release() {                                       // the shoot button goes up
      const a = p.act;
      if (a?.kind === 'dunk') a.letGo = true;
      if (a?.kind !== 'shot' || a.release !== null || a.gone) return;
      a.held = false;
      a.release = a.t < 0.16 ? PERFECT + bell() * 0.08 : Math.max(a.t, 0.3);      // a quick tap shoots with average timing
    }
    function shoot(a) {
      const late = (a.release ?? a.t) - PERFECT, green = greenZone(a.distance), miss = Math.max(0, Math.abs(late) - green), perfect = miss === 0;
      const wild = perfect ? 0 : 1, moving = Math.min(1, a.drift / 6);
      a.gone = true;
      a.quality = perfect ? 'perfect' : `${miss < 0.05 ? 'slightly ' : ''}${late < 0 ? 'early' : 'late'}`;
      // early falls short; late goes long, and very late also goes wide
      const wide = late > 0 ? (Math.random() < 0.5 ? -1 : 1) * Math.max(0, miss - 0.03) * 0.9 : 0;
      letGo(aim(b, Math.sign(late) * Math.min(late > 0 ? 0.05 : 0.13, miss * 0.34) + wild * bell() * 0.005, wide + wild * bell() * (0.006 + moving * 0.014)));
      shot = { points: a.points, distance: a.distance, clean: true, kind: 'shot', quality: a.quality };
      emit('release', { quality: a.quality, perfect, late });
    }
    function takeBall(quiet) {
      if (shot) decide(false);
      p.has = true;
      b.free = 0;
      b.pass = false;
      keepBall();
      p.beat = 0;
      if (!quiet) emit('catch', {});
    }
    function callBall() {                                      // sends the ball back to the player
      if (p.has || shot || b.pass) return;
      const t = clamp(Math.hypot(b.x - p.x, b.z - p.z) / 9, 0.5, 1.1);
      Object.assign(b, { vx: (p.x + p.vx * t - b.x) / t, vz: (p.z + p.vz * t - b.z) / t, vy: (1.2 - b.y) / t + G * t / 2, pass: true, free: 0.5 });
      emit('pass', {});
    }
    function crossover(input) {
      if (!p.has || p.act || p.cross) return;
      const speed = Math.hypot(p.vx, p.vz), kind = input.turbo && speed > 3 ? 'behind' : speed < 0.8 ? 'legs' : 'front';
      keepBall();
      p.cross = { t: 0, time: 0.36, from: p.side, kind };
      if (speed > 1) { const { fx, fz } = sides(); p.vx += fz * p.side * 1.9; p.vz -= fx * p.side * 1.9; }
      emit('cross', { kind });
    }

    // ---------- One step of time ----------
    function step(dt, input) {
      if (input.shoot && !p.held) press(input);
      if (!input.shoot && p.held) release();
      p.held = input.shoot;
      if (input.cross) crossover(input);
      const a = p.act, free = !a || (a.kind === 'land');
      let want = Math.hypot(input.x, input.y), top = (input.turbo ? 6.7 : 4.1) * (p.has ? 0.95 : 1);
      const scale = want > 1 ? 1 / want : 1, tx = free ? input.x * scale * top : 0, tz = free ? input.y * scale * top : 0;
      const speed = Math.hypot(p.vx, p.vz);
      if (free) {
        if (speed > 3 && want > 0.3 && (p.vx * tx + p.vz * tz) < 0 && performance.now() - p.moved > 250) { p.moved = performance.now(); emit('squeak', {}); }
        const k = 1 - Math.exp(-dt * (want > 0.05 ? 9 : 11));
        p.vx += (tx - p.vx) * k;
        p.vz += (tz - p.vz) * k;
      } else if (a.kind === 'shot') {                          // a jump shot keeps a little of the movement
        const k = Math.exp(-dt * (a.t < GATHER ? 7 : 1));
        p.vx *= k; p.vz *= k;
      }
      if (!a || a.kind === 'land' || a.kind === 'shot' || a.kind === 'jump' || a.kind === 'fall') {
        p.x = clamp(p.x + p.vx * dt, -7.3, 7.3);
        p.z = clamp(p.z + p.vz * dt, 0.35, 13.7);
      }
      // where he looks
      let look = speed > 0.7 && free ? Math.atan2(p.vx, p.vz) : p.has || shot ? toRim() : Math.atan2(b.x - p.x, b.z - p.z);
      if (a && a.kind !== 'land' && a.kind !== 'jump') look = toRim();
      const turn = Math.atan2(Math.sin(look - p.face), Math.cos(look - p.face));
      if (!(a?.kind === 'dunk')) p.face += turn * (1 - Math.exp(-dt * 13));

      if (a) act(a, dt, input);
      // the ball
      if (p.has) hold(dt);
      else {
        b.free += dt;
        const was = b.free;
        stepBall(b, dt, hit);
        b.spin *= Math.exp(-dt * 0.3);
        const near = Math.hypot(b.x - p.x, b.z - p.z), hands = p.act?.kind === 'jump' ? p.y + 2.3 : 1.2;
        if (was > 0.45 && (!p.act || p.act.kind === 'jump' || p.act.kind === 'land') && near < (b.pass ? 0.75 : 0.62) && Math.abs(b.y - hands) < (p.act?.kind === 'jump' ? 0.5 : 1.15) && !(shot && b.y > 2.6 && b.vy > 0)) takeBall();
        else if (b.pass && b.free > 2.2) b.pass = false;
      }
      pose(dt, input);
      if (p.has) carry();
    }
    function act(a, dt, input) {
      a.t += dt;
      const t = a.t;
      if (a.kind === 'shot') {
        p.y = t > GATHER ? Math.max(0, LIFT * (t - GATHER) - G * (t - GATHER) ** 2 / 2) : 0;
        if (!a.gone && (a.release !== null ? t >= a.release : t > LAND - 0.07)) { carry(); shoot(a); }
        if (t >= LAND) { p.y = 0; p.act = { kind: 'land', t: 0 }; emit('land', { hard: 1 }); }
      } else if (a.kind === 'jump') {
        p.y = t > 0.1 ? Math.max(0, 3.4 * (t - 0.1) - G * (t - 0.1) ** 2 / 2) : 0;
        if (t > 0.1 + 6.8 / G) { p.y = 0; p.act = { kind: 'land', t: 0 }; emit('land', { hard: 1 }); }
      } else if (a.kind === 'layup') {
        const k = Math.min(1, t / a.time);
        p.x = mix(a.from.x, a.to.x, k); p.z = mix(a.from.z, a.to.z, k);
        p.y = 0.72 * (1 - (1 - k) ** 2);
        if (t >= a.time) {
          carry();
          letGo(aim(b, bell() * 0.02, bell() * 0.07));
          shot = { points: 2, distance: a.distance, clean: true, kind: 'layup' };
          p.vx = (a.to.x - a.from.x) / a.time * 0.3; p.vz = (a.to.z - a.from.z) / a.time * 0.3;
          p.act = { kind: 'fall', t: 0, v: 0, arm: true };
        }
      } else if (a.kind === 'dunk') {
        const k = Math.min(1, t / a.time);
        if (!a.slam) {
          p.x = mix(a.from.x, a.to.x, k); p.z = mix(a.from.z, a.to.z, k);
          p.y = DUNK_HEIGHT * (1 - (1 - k) ** 2);
          const end = Math.atan2(-a.dx, -a.dz), turn = Math.atan2(Math.sin(end - a.start), Math.cos(end - a.start));
          p.face = a.start + turn * ease(k * 2) + (a.style === 4 ? Math.PI * 2 * ease(k / 0.92) : 0);
          if (k >= 1) {
            a.slam = t;
            p.face = end;
            Object.assign(b, { x: RIM.x, y: RIM.y + 0.1, z: RIM.z });
            letGo({ vx: 0, vy: -5.5, vz: 0 });
            shot = { points: 2, distance: a.distance, clean: true, kind: 'dunk', style: DUNKS[a.style] };
            emit('dunk', { style: DUNKS[a.style] });
          }
        } else {                                               // hangs on the rim for as long as the button is held
          const since = t - a.slam;
          p.y = DUNK_HEIGHT - 0.1 * ease(since / 0.2);
          if (since > (a.letGo ? 0.28 : 1.6)) { p.act = { kind: 'fall', t: 0, v: 0 }; p.vx = a.dx * 0.8; p.vz = a.dz * 0.8; }
        }
      } else if (a.kind === 'fall') {
        a.v -= G * dt;
        p.y += a.v * dt;
        if (p.y <= 0) { p.y = 0; p.act = { kind: 'land', t: 0 }; emit('land', { hard: 2 }); }
      } else if (a.kind === 'land' && t > 0.16) p.act = null;
    }

    // Where the ball should be, in the player's own space: x right, y up, z ahead.
    function hold(dt) {
      const speed = Math.hypot(p.vx, p.vz), a = p.act;
      let l;
      if (a && a.kind !== 'land') {
        const t = a.t;
        if (a.kind === 'shot') {
          const up = ease((t - 0.1) / 0.24), out = ease((t - PERFECT + 0.12) / 0.12);
          l = { x: 0.1 * up, y: mix(1.0, 1.98, up) + out * 0.26, z: mix(0.34, 0.2, up) + out * 0.12 };
        } else if (a.kind === 'layup') { const k = ease(t / a.time); l = { x: 0.24 * p.side * k, y: mix(1.1, 2.42, k), z: 0.34 }; }
        else if (a.kind === 'dunk') l = dunkBall(a, Math.min(1, t / a.time));
        else l = { x: 0, y: 1.5, z: 0.34 };                    // a rebound comes down to the chest
      } else if (p.cross) {
        const c = p.cross;
        c.t += dt;
        const q = Math.min(1, c.t / c.time), arc = Math.sin(Math.PI * q), u = Math.abs(2 * q - 1);
        l = { x: 0.36 * c.from * (1 - 2 * q), y: R + 0.55 * (1 - (1 - u) ** 2), z: 0.26 + arc * { front: 0.22, legs: -0.26, behind: -0.62 }[c.kind] };
        if (q >= 0.5 && !c.hit) { c.hit = true; emit('floor', { hard: 4, mine: true }); }
        if (q >= 1) { p.side = -c.from; p.cross = null; p.beat = 0; keepBall(); }
      } else {
        const before = p.beat;
        p.beat += dt / mix(0.62, 0.44, clamp(speed / 6, 0, 1));
        if (before < 0.5 && p.beat >= 0.5) emit('floor', { hard: 4.5, mine: true });
        p.beat %= 1;
        const u = Math.abs(2 * p.beat - 1);
        l = { x: 0.34 * p.side, y: R + (mix(0.8, 0.92, clamp(speed / 6, 0, 1)) - R + 0.08) * (1 - (1 - u) ** 2), z: 0.27 + speed * 0.05 };
      }
      p.want = l;
      const o = p.off;                                         // smooth change from one way of holding to the next
      if (o) {
        if (o.fresh) { o.x -= l.x; o.y -= l.y; o.z -= l.z; o.fresh = false; }
        const k = Math.exp(-dt * 15);
        o.x *= k; o.y *= k; o.z *= k;
        if (Math.hypot(o.x, o.y, o.z) < 0.004) p.off = null;
      }
      b.spin = -speed * 0.8 - 2;
    }
    function carry() {
      const l = p.want, o = p.off;
      if (!l || o?.fresh) return;
      const w = world(o ? { x: l.x + o.x, y: l.y + o.y, z: l.z + o.z } : l);
      b.x = w.x; b.y = Math.max(R, w.y); b.z = w.z;
      b.vx = p.vx; b.vz = p.vz; b.vy = 0;
    }
    function dunkBall(a, k) {
      const end = { x: 0, y: RIM.y + 0.2 - DUNK_HEIGHT, z: 0.44 }, in_ = ease((k - 0.72) / 0.28);
      const s = [
        () => ({ x: 0, y: mix(1.1, 2.15, ease(k / 0.6)), z: mix(0.3, 0.05, ease(k / 0.6)) }),
        () => ({ x: 0.26 * p.side, y: mix(1.0, 2.3, ease(k / 0.65)), z: 0.3 }),
        () => ({ x: 0.2 * p.side, y: mix(1.1, 2.0, ease(k / 0.55)), z: mix(0.3, -0.34, ease(k / 0.65)) }),
        () => { const r = -Math.PI * (0.35 + 1.25 * ease(k / 0.8)); return { x: 0.3 * p.side, y: 1.58 + 0.66 * Math.sin(r), z: 0.66 * Math.cos(r) }; },
        () => ({ x: 0.1 * p.side, y: mix(1.0, 2.1, ease((k - 0.25) / 0.5)), z: 0.32 }),
      ][a.style]();
      return { x: mix(s.x, end.x, in_), y: mix(s.y, end.y, in_), z: mix(s.z, end.z, in_) };
    }

    // ---------- Pose: where the hips, hands and feet are, in the player's own space ----------
    function pose(dt) {
      const a = p.act, speed = Math.hypot(p.vx, p.vz), run = clamp(speed / 6.5, 0, 1), { fx, fz } = sides();
      const ahead = p.vx * fx + p.vz * fz, across = -p.vx * fz + p.vz * fx, air = p.y > 0.02;
      const stride = mix(0.55, 1.05, run);
      const before = p.step;
      p.step += speed * dt / (stride * 2);
      if (!air && speed > 1 && Math.floor(before * 2) !== Math.floor(p.step * 2)) emit('step', { run });
      const q = { hip: 0.98, lean: 0.06, twist: 0, sway: 0, handL: null, handR: null, footL: null, footR: null, toeL: 0, toeR: 0, head: 0 };
      const moving = clamp(speed / 1.2, 0, 1);
      const foot = (side, offset) => {                         // half of each step the foot stands still on the floor, then it swings ahead
        const f = ((p.step + offset) % 1 + 1) % 1, stand = f < 0.5, u = stand ? f * 2 : f * 2 - 1;
        const along = (stand ? 0.5 - u : ease(u) - 0.5) * stride * moving, n = Math.max(speed, 0.01);
        return [{ x: side * 0.13 + along * across / n, y: 0.085 + (stand ? 0 : Math.sin(Math.PI * u) * mix(0.1, 0.34, run) * moving), z: along * ahead / n - 0.02 },
          stand ? (u > 0.7 ? (u - 0.7) * 1.6 * moving : 0) : mix(0.9, -0.2, u) * moving * run];
      };
      [q.footL, q.toeL] = foot(-1, 0);
      [q.footR, q.toeR] = foot(1, 0.5);
      const swing = Math.sin(p.step * Math.PI * 2) * mix(0.1, 0.32, run) * moving;
      q.hip -= 0.05 * run + Math.abs(Math.sin(p.step * Math.PI * 2)) * 0.03 * moving;
      q.lean += 0.2 * run * Math.sign(ahead || 1);
      q.sway = clamp(across * 0.02, -0.12, 0.12);
      q.twist = swing * 0.5;
      q.handL = { x: -0.32, y: 1.0 + run * 0.14, z: 0.1 - swing + run * 0.08 };
      q.handR = { x: 0.32, y: 1.0 + run * 0.14, z: 0.1 + swing + run * 0.08 };
      let quick = 17;
      if (p.has && (!a || a.kind === 'land')) {                // dribbling: knees bent, one hand follows the ball
        const l = p.want || { x: 0.34, y: 0.9, z: 0.3 }, c = p.cross, q1 = c ? c.t / c.time : 0;
        q.hip -= c ? 0.16 : 0.07;
        q.lean += c ? 0.2 : 0.1;
        if (speed < 0.8) { q.footL = { x: -0.24, y: 0.085, z: c?.kind === 'legs' ? 0.3 * c.from : 0.08 }; q.footR = { x: 0.24, y: 0.085, z: c?.kind === 'legs' ? -0.3 * c.from : -0.1 }; q.toeL = q.toeR = 0; }
        const hand = c ? (q1 < 0.5 ? c.from : -c.from) : p.side, at = { x: l.x + (c ? 0 : 0.02 * hand), y: Math.max(l.y + 0.13, 0.84), z: l.z };
        if (hand > 0) q.handR = at; else q.handL = at;
        const other = hand > 0 ? q.handL : q.handR;
        other.y += 0.08; other.z += 0.12;
        quick = 24;
      }
      if (a) {
        const t = a.t, l = p.want || { x: 0, y: 1.2, z: 0.3 };
        const both = () => { q.handR = { x: l.x + 0.09, y: l.y - 0.05, z: l.z - 0.09 }; q.handL = { x: l.x - 0.13, y: l.y - 0.01, z: l.z }; };
        const hang = (k = 1) => { q.footL = { x: -0.13, y: 0.14 + 0.08 * k, z: -0.1 * k }; q.footR = { x: 0.13, y: 0.1, z: 0.05 }; q.toeL = q.toeR = 0.7; };
        if (a.kind === 'shot') {
          const down = Math.sin(Math.PI * clamp(t / 0.24, 0, 1));
          q.hip = 1.0 - down * 0.2; q.lean = 0.05 + down * 0.16; q.twist = -0.12;
          if (air) hang(0.6); else { q.footL = { x: -0.15, y: 0.085, z: -0.04 }; q.footR = { x: 0.15, y: 0.085, z: 0.08 }; q.toeL = q.toeR = 0; }
          if (!a.gone) both(); else { q.handR = { x: 0.1, y: 2.28, z: 0.34 }; q.handL = { x: -0.24, y: 1.86, z: 0.26 }; q.follow = true; }
          q.head = -0.25;
          quick = 26;
        } else if (a.kind === 'jump') {
          hang(0.8);
          q.hip = t < 0.12 ? 0.82 : 1.0;
          q.handL = { x: -0.15, y: 2.28, z: 0.18 }; q.handR = { x: 0.15, y: 2.28, z: 0.18 };
          if (p.has) both();
          q.head = -0.4;
        } else if (a.kind === 'layup' || a.kind === 'fall') {
          const s = p.side;
          q.hip = 1.0; q.lean = 0;
          q.footL = { x: -0.13, y: s > 0 ? 0.5 : 0.1, z: s > 0 ? 0.3 : -0.12 }; q.footR = { x: 0.13, y: s > 0 ? 0.1 : 0.5, z: s > 0 ? -0.12 : 0.3 };
          q.toeL = s > 0 ? 0.2 : 0.8; q.toeR = s > 0 ? 0.8 : 0.2;
          if (a.kind === 'fall') {
            const k = ease(a.t / 0.3);
            q.footL = { x: -0.17, y: 0.14, z: 0.02 }; q.footR = { x: 0.17, y: 0.14, z: 0.08 }; q.toeL = q.toeR = 0.5;
            q.handL = { x: -0.4, y: mix(1.9, 1.15, k), z: 0.25 }; q.handR = { x: 0.4, y: mix(2.2, 1.15, k), z: 0.25 };
          } else {
            const on = { x: l.x, y: l.y - 0.14, z: l.z - 0.03 };
            if (s > 0) q.handR = on; else q.handL = on;
            if (t < 0.18) both();
          }
          q.head = -0.3;
          quick = 20;
        } else if (a.kind === 'dunk') {
          const k = Math.min(1, t / a.time), up = ease(k * 2.5);
          q.hip = 1.0; q.lean = a.slam ? 0.02 : mix(0.2, -0.1, ease(k * 1.6)) + 0.28 * ease((k - 0.7) / 0.3);
          q.footL = { x: -0.15, y: mix(0.1, 0.42, up), z: mix(0.2, -0.3, up) }; q.footR = { x: 0.15, y: mix(0.1, 0.52, up), z: mix(-0.2, 0.2, up) };
          q.toeL = 0.9 * up; q.toeR = 0.5 * up;
          const s = p.side;
          if (!a.slam) {
            const on = { x: l.x + 0.03 * s, y: l.y + (k > 0.75 ? 0.1 : 0.02), z: l.z - 0.1 };
            if (a.style === 0 || k < 0.2) { q.handR = { x: l.x + 0.12, y: l.y, z: l.z - 0.06 }; q.handL = { x: l.x - 0.12, y: l.y, z: l.z - 0.06 }; }
            else if (s > 0) { q.handR = on; q.handL = { x: -0.5, y: 1.55, z: 0.2 }; }
            else { q.handL = on; q.handR = { x: 0.5, y: 1.55, z: 0.2 }; }
          } else {
            const since = t - a.slam, legs = Math.sin(since * 6) * 0.34 * Math.exp(-since * 0.9), grab = local({ x: RIM.x + a.dx * RIM.r, y: RIM.y + 0.03, z: RIM.z + a.dz * RIM.r });
            q.footL.z = -0.1 + legs; q.footR.z = 0.02 + legs; q.footL.y = 0.16; q.footR.y = 0.2;
            const one = { x: 0.07 * s, y: grab.y, z: grab.z };
            if (a.style === 0) { q.handR = { ...one, x: 0.12 }; q.handL = { ...one, x: -0.12 }; }
            else if (s > 0) { q.handR = one; q.handL = { x: -0.42, y: 1.3, z: 0.2 }; } else { q.handL = one; q.handR = { x: 0.42, y: 1.3, z: 0.2 }; }
          }
          q.head = -0.25;
          quick = 32;
        } else { q.hip -= 0.17 * Math.sin(Math.PI * clamp(t / 0.16, 0, 1)); q.lean += 0.08; }
      }
      const o = p.pose, k = 1 - Math.exp(-dt * quick);
      if (!o) { p.pose = q; return; }
      for (const n of ['hip', 'lean', 'twist', 'sway', 'toeL', 'toeR', 'head']) o[n] += (q[n] - o[n]) * k;
      for (const n of ['handL', 'handR', 'footL', 'footR']) for (const c of ['x', 'y', 'z']) o[n][c] += (q[n][c] - o[n][c]) * k;
      o.follow = q.follow;
    }
    const meter = () => {                                      // the shot timing: 0.5 is perfect
      const a = p.act;
      if (a?.kind !== 'shot') return null;
      return { value: clamp((a.gone ? a.stop ??= a.t : a.t) / (PERFECT * 2), 0, 1), green: greenZone(a.distance) / (PERFECT * 2), gone: a.gone, quality: a.quality };
    };
    function reset() {
      Object.assign(p, { x: 0, z: 8, y: 0, vx: 0, vz: 0, face: Math.PI, act: null, cross: null, off: null, has: true, beat: 0 });
      Object.assign(b, { free: 0, pass: false });
      shot = null;
    }
    return { p, b, step, callBall, meter, reset, takeBall, get shot() { return shot; } };
  }
  return { create, stepBall, aim, RIM, BOARD, R, G, PERFECT, GATHER, LAND, DUNKS, isThree, rimDistance, clamp, mix, ease };
})();
