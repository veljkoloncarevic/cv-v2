// The rules of a match, without any pictures or sound, so it can also be simulated.
// Everything is in metres and seconds. Team 0 always attacks to the right.
const Match = (() => {
  const W = 60, H = 38, GOAL = 7, BAR = 2.4, BOX_X = 11, BOX_Y = 11, SPOT = 9.5, MID = H / 2;
  const RUN = 6.7, CARRY = 6, DRAG = 0.8, GRAVITY = 9.8, CHARGE = 0.75;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  // Where everybody stands: how far up the pitch and across it, from 0 to 1. Two defenders, two wide players, one forward.
  const SHAPE = [[0.03, 0.5], [0.2, 0.3], [0.2, 0.7], [0.36, 0.15], [0.36, 0.85], [0.46, 0.5]];
  const AHEAD = [0, -12, -12, 3, 3, 11];
  // pace, seconds to react, how often they try a tackle, how good it is, how much shots and passes spread, keeper's reaction and reach
  const LEVELS = [
    { name: 'Easy', pace: 0.77, think: 0.85, press: 0.65, win: 0.38, spread: 2.4, react: 0.28, reach: 0.86, help: 0 },
    { name: 'Medium', pace: 0.91, think: 0.45, press: 1.5, win: 0.5, spread: 1.25, react: 0.21, reach: 0.97, help: 11 },
    { name: 'Hard', pace: 0.96, think: 0.32, press: 2.1, win: 0.56, spread: 0.95, react: 0.16, reach: 1.06, help: 24 },
  ];
  const MATES = { name: 'Mates', pace: 0.93, think: 0.4, press: 1, win: 0.45, spread: 1.2, react: 0.2, reach: 1, help: 8 };

  function between(x) {                                                         // a level between two levels, such as 0.7
    const a = LEVELS[Math.floor(x)], b = LEVELS[Math.min(2, Math.floor(x) + 1)], k = x - Math.floor(x), out = {};
    for (const key in a) out[key] = typeof a[key] === 'number' ? a[key] + (b[key] - a[key]) * k : a[key];
    return out;
  }
  // knockout: a draw is settled with penalties
  function create(emit = () => {}, { level = 1, seconds = 120, human = true, knockout = false, skills, rnd = Math.random } = {}) {
    const skill = skills || [MATES, between(level)];
    const m = { players: [], ball: { x: W / 2, y: MID, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 }, owner: null, sel: null, score: [0, 0], half: 1, time: 0, seconds,
      phase: 'kickoff', wait: 0, set: null, charge: 0, charging: false, last: 0, lastMan: null, target: null, shot: null, human,
      stats: [0, 1].map(() => ({ shots: 0, on: 0, saves: 0, passes: 0, tackles: 0, fouls: 0, have: 0 })) };
    const b = m.ball;
    for (let t = 0; t < 2; t++) for (let i = 0; i < 6; i++) m.players.push({ t, i, gk: i === 0, x: 0, y: 0, vx: 0, vy: 0, a: t ? Math.PI : 0, act: null, cool: 0, think: rnd() * 0.5, step: rnd(), plan: 0, tryTackle: 0 });
    const team = t => m.players.slice(t * 6, t * 6 + 6), field = t => m.players.slice(t * 6 + 1, t * 6 + 6), dir = t => t ? -1 : 1;
    const goalX = t => t ? 0 : W, homeX = t => t ? W : 0;                      // the goal team t attacks, and its own
    const mine = p => human && p === m.sel, near = (x, y, list) => list.reduce((a, p) => Math.hypot(p.x - x, p.y - y) < Math.hypot(a.x - x, a.y - y) ? p : a);
    const inBox = (x, y, t) => Math.abs(x - homeX(t)) < BOX_X && Math.abs(y - MID) < BOX_Y;      // the box that team t defends
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.15;
    const nearestFoe = p => Math.min(...team(1 - p.t).map(o => dist(o, p)));

    // ---------- Kicking ----------
    function free() { m.owner = null; m.charge = 0; m.charging = false; }
    function strike(p, a, speed, vz) {
      free();
      Object.assign(b, { x: p.x + Math.cos(a) * 0.7, y: p.y + Math.sin(a) * 0.7, z: Math.max(0.05, b.z), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, vz });
      p.cool = 0.35; p.a = a; p.act = { kind: 'kick', t: 0, time: 0.22 };
      m.last = p.t; m.lastMan = p; m.shot = null; m.target = null;
      if (m.phase === 'set') { m.phase = 'play'; m.set = null; }
    }
    function passTo(p, q, loft = false) {
      const d = dist(p, q), s = skill[p.t].spread, soon = Math.min(0.9, d / 17), tx = clamp(q.x + q.vx * soon, 1, W - 1), ty = clamp(q.y + q.vy * soon, 1, H - 1), l = Math.hypot(tx - p.x, ty - p.y);
      const a = Math.atan2(ty - p.y, tx - p.x) + (mine(p) ? 0 : gauss() * 0.045 * s);
      if (loft) { const time = 0.55 + l / 32; strike(p, a, l / time, GRAVITY * time / 2 + 1.1 / time); } else strike(p, a, Math.min(23, 5.5 + l * DRAG), 0.6);
      m.target = q; m.stats[p.t].passes++;
      if (human && p.t === 0) m.sel = q.gk ? m.sel : q;
      emit('pass', { p, q });
    }
    // The teammate somebody is facing, if there is one.
    function facing(p, a, wide = 0.72) {
      let best = null, top = -9;
      for (const q of team(p.t)) {
        const d = dist(p, q), off = Math.abs(turn(a, Math.atan2(q.y - p.y, q.x - p.x)));
        if (q === p || d < 2.5 || d > 32 || off > wide || q.gk && off > 0.35) continue;
        const score = -off * 2.2 - Math.abs(d - 11) * 0.03;
        if (score > top) { top = score; best = q; }
      }
      return best;
    }
    function passAhead(p, a) {                                                  // nobody there: the ball simply rolls forward, for anyone to chase
      strike(p, a, 15, 0.5);
      m.stats[p.t].passes++;
      emit('pass', { p, q: null });
      if (human && p.t === 0) m.sel = chaser(0);
    }
    function shoot(p, power, aim) {
      const gx = goalX(p.t), d = Math.max(1, Math.abs(gx - p.x)), s = mine(p) ? 0.8 : skill[p.t].spread, pressed = nearestFoe(p) < 1.5 ? 1.5 : 1;
      const ty = MID + aim * (GOAL / 2 - 0.45), full = Math.hypot(d, ty - p.y), speed = 15 + 13 * power, time = full / speed;
      const a = Math.atan2(ty - p.y, gx - p.x) + gauss() * (0.03 + full * 0.0016) * s * pressed;
      const height = Math.max(0.1, 0.1 + Math.max(0, power - 0.25) * 2.25 + gauss() * (0.15 + full * 0.018) * s * (0.5 + power));
      const penalty = m.set?.kind === 'penalty';
      strike(p, a, speed, height / time + GRAVITY * time / 2);
      m.shot = { t: p.t, age: 0, guess: penalty ? rnd() : 1, counted: false };
      if (penalty) Object.assign(m.shot, { react: human && p.t === 1 ? 0.33 : 0.34 - 0.04 * (skill[1 - p.t].reach - 0.86) / 0.1, reach: 0.97 });      // penalties are about guessing, not about the level
      if (penalty && human && p.t === 1 && Math.abs(m.hold2) > 0.3) { m.shot.side = Math.sign(m.hold2); m.shot.guess = 1; }      // you chose where your keeper dives
      m.stats[p.t].shots++;
      emit('shot', { p, power });
    }

    // ---------- Who goes for a loose ball ----------
    function meet(p) {                                                          // the first moment this player can reach the ball
      const pace = RUN * (mine(p) ? 1 : skill[p.t].pace);
      let x = b.x, y = b.y, vx = b.vx, vy = b.vy, z = b.z, vz = b.vz, t = 0;
      for (; t < 3; t += 0.1) {
        if (z < 1.3 && Math.hypot(p.x - x, p.y - y) - 0.6 < pace * t) break;
        const k = z > 0.05 ? 0.99 : 1 - DRAG * 0.1;
        x += vx * 0.1; y += vy * 0.1; vx *= k; vy *= k; z += vz * 0.1; vz -= GRAVITY * 0.1;
        if (z < 0) { z = 0; vz = vz < -2 ? -vz * 0.5 : 0; }
      }
      return { x: clamp(x, 0, W), y: clamp(y, 0, H), t };
    }
    function chaser(t) { let best = null, top = 99; for (const p of field(t)) { const r = p.act?.kind === 'down' ? 9 : meet(p).t + Math.hypot(p.x - b.x, p.y - b.y) * 0.002; if (r < top) { top = r; best = p; } } return best; }
    function choose() {                                                         // you get a better placed player when the ball changes feet
      if (!human || m.owner?.t === 0) return;
      const ahead = m.owner || b, want = field(0).reduce((a, p) => cost(p, ahead) < cost(a, ahead) ? p : a);
      if (cost(m.sel, ahead) > cost(want, ahead) + 3.5) m.sel = want;
    }
    const cost = (p, q) => dist(p, q) + Math.max(0, (p.x - q.x) * dir(p.t)) * 0.7;    // being on the wrong side of the ball is worse
    function gain(p, how) {
      const before = m.last;
      free();
      Object.assign(b, { vx: 0, vy: 0, vz: 0, z: p.gk ? 0.9 : 0 });
      m.owner = p; m.last = p.t; m.lastMan = p; m.target = null; m.shot = null; m.hold = 0;
      p.think = 0.1 + rnd() * skill[p.t].think * 0.6;
      if (human && p.t === 0) m.sel = p; else if (before !== p.t || how === 'keeper') choose();
      emit('gain', { p, how });
    }

    // ---------- Moving ----------
    function go(p, vx, vy, dt) {
      const k = 1 - Math.exp(-dt * 9);
      p.vx += (vx - p.vx) * k; p.vy += (vy - p.vy) * k;
      const v = Math.hypot(vx, vy);
      if (v > 0.6) p.a += turn(p.a, Math.atan2(vy, vx)) * (1 - Math.exp(-dt * 13));
    }
    function runTo(p, x, y, dt, pace = 1) {
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = Math.min(RUN * skill[p.t].pace * pace, d * 4);
      go(p, d > 0.15 ? dx / d * v : 0, d > 0.15 ? dy / d * v : 0, dt);
    }
    function fall(p, time) { p.act = { kind: 'down', t: 0, time }; p.cool = time; }

    // ---------- Tackles ----------
    function poke(p, win) {
      const o = m.owner;
      p.act = { kind: 'poke', t: 0, time: 0.24 };
      if (!o || o.t === p.t || o.gk || dist(p, b) > 1.75) return;
      const behind = dist(p, b) > dist(p, o) + 0.25;                            // the other player's body is in the way
      if (rnd() < win * (behind ? 0.45 : 1)) {
        o.cool = 0.6; o.act = { kind: 'trip', t: 0, time: 0.35 };
        m.stats[p.t].tackles++;
        emit('tackle', { p });
        gain(p, 'tackle');
      } else { p.act.time = 0.5; emit('miss', { p }); }
    }
    function slide(p) { p.act = { kind: 'slide', t: 0, time: 0.95, hit: false }; p.vx = Math.cos(p.a) * 9.6; p.vy = Math.sin(p.a) * 9.6; emit('slide', { p }); }
    function sliding(p, dt) {
      const k = Math.exp(-dt * (p.act.t > 0.5 ? 9 : 1.6));
      p.vx *= k; p.vy *= k;
      if (p.act.t > 0.5 || p.act.hit) return;
      const o = m.owner, foot = { x: p.x + Math.cos(p.a) * 0.6, y: p.y + Math.sin(p.a) * 0.6 };
      if (b.z < 0.7 && (!o || o.t !== p.t && !o.gk) && dist(foot, b) < 0.8 && p.cool <= 0) {
        p.act.hit = true;
        if (o) { fall(o, 0.75); m.stats[p.t].tackles++; }
        free();
        m.last = p.t; m.lastMan = p; m.shot = null; m.target = null;
        Object.assign(b, { vx: p.vx * 0.9 + gauss() * 2, vy: p.vy * 0.9 + gauss() * 2, vz: 1.2 });
        emit('tackle', { p, slide: true });
      } else if (o && o.t !== p.t && !o.gk && dist(p, o) < 0.85) { p.act.hit = true; foul(p, o); }
    }
    function foul(p, o) {
      fall(o, 1);
      m.stats[p.t].fouls++;
      const pen = inBox(o.x, o.y, p.t);
      emit('foul', { p, pen });
      if (pen) restart('penalty', o.t, goalX(o.t) - dir(o.t) * SPOT, MID); else restart('free', o.t, clamp(o.x, 1, W - 1), clamp(o.y, 1, H - 1));
    }

    // ---------- Restarts ----------
    function restart(kind, t, x, y, who) {
      free();
      Object.assign(b, { x, y, z: 0, vx: 0, vy: 0, vz: 0 });
      m.shot = null; m.target = null;
      const list = field(t).filter(p => p.act?.kind !== 'down' || kind === 'free'), taker = who ? who : kind === 'penalty' ? team(t)[5] : near(x, y, list);
      m.phase = 'set';
      m.set = { kind, t, taker, x, y, age: 0, moved: false };
      m.last = t;
      if (human && t === 0) m.sel = taker; else choose();
      emit('set', { kind, t });
    }
    function lineUp(t) {                                                        // kick-off, team t has the ball
      for (const p of m.players) {
        const [fx, fy] = SHAPE[p.i];
        Object.assign(p, { x: p.t ? W - fx * W : fx * W, y: fy * H, vx: 0, vy: 0, a: p.t ? Math.PI : 0, act: null, cool: 0 });
      }
      const q = team(t)[5];
      q.x = W / 2 - dir(t) * 0.8; q.y = MID;
      team(t)[3].x = W / 2 - dir(t) * 3; team(t)[3].y = MID - 8;
      team(1 - t)[5].x = W / 2 + dir(t) * 6.5;
      restart('kickoff', t, W / 2, MID);
      if (human && t) m.sel = team(0)[5];
    }
    function setStep(dt, input, pressed, released) {
      const s = m.set, p = s.taker, back = s.kind === 'throw' ? 0.1 : 0.8;
      s.age += dt;
      if (!s.moved && s.age > 0.45) {                                           // the taker is simply there, nobody waits for a walk
        s.moved = true;
        p.act = null; p.vx = p.vy = 0;
        const [gx, gy] = s.kind === 'kickoff' ? [W / 2 - dir(s.t) * 10, MID - 9] : s.kind === 'throw' ? [s.x + dir(s.t) * 5, MID] : [goalX(s.t), MID];
        p.a = Math.atan2(gy - s.y, gx - s.x);
        if (s.kind === 'penalty') for (const q of m.players) if (!q.gk && q !== p) { if (m.pens) { q.x = W / 2 + (q.t ? 1 : -1) * (1.5 + q.i); q.y = 8 + q.i * 3.6; } else { q.x = goalX(s.t) - dir(s.t) * (BOX_X + 2 + q.i * 0.8); q.y = 8 + q.i * 3.4 + q.t * 1.5; } q.vx = q.vy = 0; }
      }
      for (const q of m.players) if (q !== p) { if (s.kind === 'kickoff' || s.kind === 'penalty') { if (q.gk) keeper(q, dt); else go(q, 0, 0, dt); } else brain(q, dt); }
      if (!s.moved) return;
      const aim = Math.hypot(input.x, input.y) > 0.3;
      if (s.kind === 'penalty') p.a = (s.t ? Math.PI : 0) + (mine(p) ? clamp(input.y, -1, 1) * 0.45 : 0);      // leans towards the corner
      else if (mine(p) && aim) p.a += turn(p.a, Math.atan2(input.y, input.x)) * (1 - Math.exp(-dt * 14));
      p.x = s.x - Math.cos(p.a) * back; p.y = s.y - Math.sin(p.a) * back; p.vx = p.vy = 0;
      if (s.kind === 'throw') { p.y = s.y; b.z = 1.9; }
      if (s.age < 0.75) { m.charging = false; return; }
      if (mine(p) && s.age < 9) {
        if (pressed.a && s.kind !== 'penalty') return setPass(p);
        if (pressed.b) m.charging = true;
        if (m.charging) m.charge = Math.min(1, m.charge + dt / CHARGE);
        if (released.b && m.charging) {
          if (s.kind === 'penalty' || s.kind === 'free' && Math.abs(goalX(0) - s.x) < 30 && Math.cos(p.a) > 0) return shoot(p, m.charge, aim ? clamp(input.y * 1.15, -1, 1) : 0);
          if (s.kind === 'corner') return cross(p);
          const a = p.a, far = 9 + 16 * m.charge, time = 0.7 + far / 34;
          strike(p, a, far / time, GRAVITY * time / 2); emit('pass', { p, q: null }); m.sel = chaser(0);
        }
        return;
      }
      if (s.age > (mine(p) ? 9 : human && s.kind === 'penalty' ? 2.4 : 1.35)) { if (s.kind === 'penalty') shoot(p, 0.35 + rnd() * 0.4, rnd() < 0.5 ? -0.85 : 0.85); else if (s.kind === 'corner') cross(p); else if (s.kind === 'free' && Math.abs(goalX(s.t) - s.x) < 17 && Math.abs(s.y - MID) < 11) shoot(p, 0.5 + rnd() * 0.25, rnd() < 0.5 ? -0.8 : 0.8); else { const q = bestPass(p, true); if (q) passTo(p, q); else setPass(p); } }
    }
    function setPass(p) { const q = facing(p, p.a, m.set.kind === 'kickoff' ? 1.5 : 0.8); if (q) passTo(p, q); else passAhead(p, p.a); }
    function cross(p) {
      const inside = field(p.t).filter(q => q !== p && inBox(q.x, q.y, 1 - p.t)), q = inside[Math.floor(rnd() * inside.length)] || bestPass(p, true);
      if (q) passTo(p, q, true); else passAhead(p, Math.atan2(MID - p.y, goalX(p.t) - dir(p.t) * 7 - p.x));
    }

    // ---------- Penalties after a draw ----------
    function kick() {
      const s = m.pens, t = s.turn, n = s.kicks[t].length;
      for (const p of m.players) { p.act = null; p.cool = 0; p.vx = p.vy = 0; if (p.gk) Object.assign(p, { x: homeX(p.t) + dir(p.t) * 0.3, y: MID, a: p.t ? Math.PI : 0 }); }
      s.time = 0;
      restart('penalty', t, goalX(t) - dir(t) * SPOT, MID, team(t)[5 - n % 5]);
      emit('kick', { t });
    }
    function kicked(scored) {
      const s = m.pens;
      s.kicks[s.turn].push(scored);
      emit('kicked', { t: s.turn, scored });
      m.shot = null; free();
      const [a, b] = s.kicks, sum = k => k.filter(Boolean).length, left = k => Math.max(0, 5 - k.length);
      s.score = [sum(a), sum(b)];
      s.turn = 1 - s.turn;
      const over = a.length <= 5 && b.length <= 5 ? s.score[0] > s.score[1] + left(b) || s.score[1] > s.score[0] + left(a) || !left(a) && !left(b) && s.score[0] !== s.score[1] : a.length === b.length && s.score[0] !== s.score[1];
      m.phase = 'kicked'; m.wait = 1.7; s.over = over;
    }
    function shootout(dt) {                                                     // only the ball and the keeper move
      const s = m.pens, k = team(1 - s.turn)[0];
      s.time += dt;
      if (m.shot) m.shot.age += dt;
      keeper(k, dt);
      k.x = clamp(k.x + k.vx * dt, -0.2, W + 0.2); k.y += k.vy * dt; k.step += Math.hypot(k.vx, k.vy) * dt * 0.42;
      roll(dt);
      if (m.phase !== 'play') return;
      if (!m.owner) touch(dt);
      if (m.owner || !m.shot || s.time > 2.4 || b.x < 0 || b.x > W) kicked(false);
    }

    // ---------- The computer's players ----------
    function lane(p, q, foes) {                                                 // how close a defender is to the line between two players
      const dx = q.x - p.x, dy = q.y - p.y, l = dx * dx + dy * dy;
      let room = 9;
      for (const o of foes) { const u = clamp(((o.x - p.x) * dx + (o.y - p.y) * dy) / l, 0, 1); if (u > 0.12) room = Math.min(room, Math.hypot(o.x - p.x - dx * u, o.y - p.y - dy * u) - u * 0.5); }
      return room;
    }
    function bestPass(p, any) {
      const foes = team(1 - p.t);
      let best = null, top = any ? -99 : 1.6;
      for (const q of field(p.t)) {
        const d = dist(p, q);
        if (q === p || d < 4 || d > 30) continue;
        const room = lane(p, q, foes), score = Math.min(room, 3.2) * 1.5 + (q.x - p.x) * dir(p.t) * 0.13 + Math.min(nearestFoe(q), 5) * 0.35 - (room < 1 ? 5 : 0) + rnd() * 0.8 - (d > 20 ? 1 : 0);
        if (score > top) { top = score; best = q; }
      }
      return best;
    }
    function withBall(p, dt) {
      const s = skill[p.t], foes = team(1 - p.t), gx = goalX(p.t), far = Math.hypot(gx - p.x, MID - p.y), close = nearestFoe(p);
      p.think -= dt;
      if (p.think <= 0) {
        p.think = s.think * (0.7 + rnd() * 0.6);
        const corner = rnd() < 0.5 ? -0.85 : 0.85, open = lane(p, { x: gx, y: MID + corner * 3 }, foes.filter(o => !o.gk)), steep = Math.abs(gx - p.x) / Math.max(1, Math.abs(MID - p.y));
        if (far < 21 && steep > 0.45 && open > 0.7 && rnd() < (far < 10 ? 0.9 : far < 15 ? 0.5 : 0.16)) return shoot(p, clamp(0.15 + far / 34 + rnd() * 0.25, 0, 0.9), corner);
        if (close < 2.5 && rnd() < 0.65 || rnd() < 0.1) { const q = bestPass(p, close < 1.7); if (q) return passTo(p, q); }
        let top = -99;
        const goal = Math.atan2(MID - p.y, gx - p.x);
        for (let k = -5; k <= 5; k++) {
          const a = goal + k * 0.34, x = p.x + Math.cos(a) * 3.2, y = p.y + Math.sin(a) * 3.2, room = Math.min(...foes.map(o => Math.hypot(o.x + o.vx * 0.3 - x, o.y + o.vy * 0.3 - y)));
          const score = Math.cos(k * 0.34) * 1.5 + Math.min(room, 4) * 0.75 - (x < 1 || x > W - 1 || y < 1.5 || y > H - 1.5 ? 4 : 0) + rnd() * 0.4;
          if (score > top) { top = score; p.plan = a; }
        }
      }
      const v = CARRY * s.pace;
      go(p, Math.cos(p.plan) * v, Math.sin(p.plan) * v, dt);
    }
    function keeper(p, dt) {
      const s = skill[p.t], hx = homeX(p.t), out = dir(p.t), shot = m.shot && m.shot.t !== p.t ? m.shot : null;
      if (m.owner === p) {                                                      // thinks for a moment, then throws it out
        m.hold += dt;
        go(p, 0, 0, dt);
        p.x += (clamp(p.x, Math.min(hx, hx + out * 9), Math.max(hx, hx + out * 9)) - p.x) * dt * 3;
        if (m.hold > (mine(p) ? 5 : 1.3)) { const q = bestPass(p, true); passTo(p, q); }
        return;
      }
      if (shot) {
        const vx = b.vx * -out;                                                 // speed towards this goal
        if (vx > 3 && shot.age > (shot.side || shot.guess < 0.5 && shot.react ? 0.06 : shot.react ?? s.react)) {
          const far = shot.reach ?? s.reach;
          const gap = (b.x - p.x) * out, t = Math.max(0, gap / vx), y = b.y + b.vy * t;
          if (shot.guess < 0.5) shot.side ??= rnd() < 0.5 ? -1 : 1;             // at a penalty the keeper often has to guess
          const want = shot.side ? MID + shot.side * 2.6 : clamp(y, MID - GOAL / 2 - 0.4, MID + GOAL / 2 + 0.4), dy = want - p.y;
          if (Math.abs(dy) > 0.9 && t < 0.55 && !p.act) p.act = { kind: 'dive', t: 0, time: 0.8, side: Math.sign(dy) };
          const v = p.act?.kind === 'dive' ? 7.4 * far : 4.6 * far;
          p.vx *= 1 - Math.min(1, dt * 8); p.vy += (clamp(dy * 9, -v, v) - p.vy) * (1 - Math.exp(-dt * 14));
          p.a = Math.atan2(b.y - p.y, b.x - p.x);
          return;
        }
        return go(p, 0, 0, dt);
      }
      if (m.phase === 'play' && !m.owner && inBox(b.x, b.y, p.t)) {             // a loose ball in the box
        const r = meet(p), rival = Math.min(...field(1 - p.t).map(q => meet(q).t));
        if (r.t < rival + 0.25 && inBox(r.x, r.y, p.t)) return runTo(p, r.x, r.y, dt, 1.05);
      }
      const o = m.owner, alone = o && o.t !== p.t && Math.abs(o.x - hx) < 15 && Math.abs(o.y - MID) < 11 && !field(p.t).some(q => (q.x - hx) * out < (o.x - hx) * out - 0.5 && dist(q, o) < 5);
      const d = Math.max(1, Math.hypot(b.x - hx, b.y - MID)), step = m.set?.kind === 'penalty' ? 0.3 : alone ? clamp(d * 0.42, 1, 5) : clamp(d * 0.13, 1, 3.2);
      runTo(p, hx + (b.x - hx) / d * step, clamp(MID + (b.y - MID) / d * step * 1.1, MID - 3.2, MID + 3.2), dt, 0.85);
      if (Math.hypot(p.vx, p.vy) < 1.5) p.a = Math.atan2(b.y - p.y, b.x - p.x);
    }
    function brain(p, dt) {
      if (p.gk) return keeper(p, dt);
      const s = skill[p.t], d = dir(p.t), o = m.owner, own = homeX(p.t), set = m.phase === 'set', safe = o?.gk || set;
      if (o === p) return withBall(p, dt);
      if (!o && !set) {
        if (m.target === p || m.chase[p.t] === p) { const r = meet(p); return runTo(p, r.x, r.y, dt, 1.04); }
      }
      const ours = set ? m.set.t === p.t : (o ? o.t : m.last) === p.t, [, fy] = SHAPE[p.i], bx = b.x * d + (d < 0 ? W : 0);   // bx: how far up the pitch, seen by this team
      let x, y;
      if (ours) {
        x = clamp(bx + AHEAD[p.i], p.i < 3 ? 6 : 12, p.i === 5 ? W - 5 : W - 8);
        y = fy * H + Math.sin(m.clock * 0.6 + p.i * 2.3 + p.t) * 3.4;
        if (bx > W - 18 && p.i > 2) { x = clamp(x, W - 15, W - 5); y = MID + (y - MID) * 0.62; }          // into the box
        if (set && m.set.kind === 'corner' && p.i > 1) { x = W - 4 - p.i * 1.3; y = MID + (p.i - 3.5) * 3.2; }
        x = own + d * x;
        const marker = near(x, y, field(1 - p.t)), gap = Math.hypot(marker.x - x, marker.y - y);           // looks for a little space
        if (gap < 3) { x += (x - marker.x) / (gap || 1) * 1.8; y += (y - marker.y) / (gap || 1) * 1.8; }
        return runTo(p, clamp(x, 1.5, W - 1.5), clamp(y, 1.5, H - 1.5), dt, 0.92);
      }
      if (!safe && (m.press[p.t] === p || m.help[p.t] === p) && o) {                                   // closes down the player with the ball
        const gx = own - o.x, gy = MID - o.y, l = Math.hypot(gx, gy) || 1, gapTo = dist(p, b);
        p.tryTackle -= dt;
        const stand = human && p.t === 0 ? 1.5 : m.help[p.t] === p ? 1.9 : 0.7;
        runTo(p, b.x + gx / l * stand + o.vx * 0.15, b.y + gy / l * stand + o.vy * 0.15, dt, 1.03);
        if (gapTo < 1.45 && p.tryTackle <= 0) { p.tryTackle = (0.5 + rnd()) / s.press; poke(p, s.win); }
        else if (gapTo > 1.7 && gapTo < 2.6 && rnd() < dt * 0.12 * s.press && Math.abs(turn(p.a, Math.atan2(b.y - p.y, b.x - p.x))) < 0.3 && !inBox(p.x, p.y, p.t)) slide(p);
        return;
      }
      const foe = team(1 - p.t)[[0, 5, 5, 4, 3, 2][p.i]], drop = clamp(bx * 0.62 + [0, -7, -7, 1, 1, 9][p.i], 4, W - 12);      // everybody looks after one opponent, inside the team's shape
      x = own + d * drop; y = MID + (fy * H - MID) * 0.72 + (b.y - MID) * 0.3;
      const close = p.i < 3 ? 0.35 : 0.5, fx = foe.x - d * 1.8;
      if ((foe.x - own) * d < (x - own) * d + 9) { x += (fx - x) * close; y += (foe.y + (MID - foe.y) * 0.12 - y) * close; }
      if (safe) { const sx = set ? m.set.x : o.x, sy = set ? m.set.y : o.y, l = Math.hypot(x - sx, y - sy) || 1; if (l < 6) { x = sx + (x - sx) / l * 6; y = sy + (y - sy) / l * 6; } }
      runTo(p, clamp(x, 1, W - 1), clamp(y, 1, H - 1), dt, 0.95);
    }

    // ---------- You ----------
    function you(p, dt, input, pressed, released) {
      const has = m.owner === p, moving = Math.hypot(input.x, input.y) > 0.2, l = Math.max(1, Math.hypot(input.x, input.y));
      const coming = !m.owner && m.target === p;
      if (p.gk) {                                                               // only when your keeper holds the ball
        keeper(p, dt);
        if (moving) p.a += turn(p.a, Math.atan2(input.y, input.x)) * (1 - Math.exp(-dt * 14));
        if (m.owner === p && m.hold > 0.35) {
          if (pressed.a) { const q = facing(p, p.a, 0.9); if (q) passTo(p, q); else passAhead(p, p.a); }
          else if (pressed.b) { strike(p, clamp(turn(0, p.a), -0.7, 0.7), 19, 8.5); emit('pass', { p, q: null }); m.sel = chaser(0); }
        }
        return;
      }
      const v = has ? CARRY * (m.charging ? 0.82 : 1) : RUN;
      if (moving) go(p, input.x / l * v, input.y / l * v, dt);
      else if (coming || !m.owner && m.chase[0] === p) { const r = meet(p); runTo(p, r.x, r.y, dt, 1.07); }      // hands off: runs to the ball by itself
      else go(p, 0, 0, dt);
      if (has || coming) {
        if (pressed.b) m.charging = true;
        if (m.charging) m.charge = Math.min(1, m.charge + dt / CHARGE);
        if (has && m.charging && !input.b) {                                    // also when the button was let go before the ball arrived
          const gx = W - p.x, toGoal = Math.atan2(MID - p.y, gx), ahead = Math.abs(turn(p.a, toGoal)) < 1.5;
          if (ahead && gx < 34) { const along = p.y + Math.tan(clamp(turn(0, p.a), -1.2, 1.2)) * gx - MID; return shoot(p, m.charge, moving && Math.abs(input.y) > 0.3 ? clamp(input.y * 1.2, -1, 1) : clamp(along / (GOAL / 2), -0.75, 0.75)); }
          const power = m.charge; strike(p, p.a, 14 + 9 * power, 2 + 5 * power); emit('pass', { p, q: null }); m.sel = chaser(0); return;      // not at the goal: a long clearance
        }
        if (has && pressed.a) { const a = moving ? Math.atan2(input.y, input.x) : p.a, q = facing(p, a); if (q) passTo(p, q); else passAhead(p, a); }
        return;
      }
      m.charging = false; m.charge = 0;
      if (pressed.a) {
        const list = field(0).filter(q => q !== p).sort((c, d) => cost(c, m.owner || b) - cost(d, m.owner || b));
        m.sel = list[0]; emit('switch', { p: m.sel });
        return;
      }
      if (pressed.b) { if (dist(p, b) > 1.75 && Math.hypot(p.vx, p.vy) > 4) slide(p); else poke(p, 0.78); }
    }

    // ---------- The ball ----------
    function roll(dt) {
      const o = m.owner;
      if (o) {
        const run = Math.hypot(o.vx, o.vy), ahead = o.gk ? 0.45 : 0.72 + Math.max(0, Math.sin(o.step * Math.PI * 2)) * run * 0.035, k = 1 - Math.exp(-dt * 22);
        b.x += (o.x + Math.cos(o.a) * ahead - b.x) * k; b.y += (o.y + Math.sin(o.a) * ahead - b.y) * k; b.z = o.gk ? 0.9 : 0;
        b.vx = o.vx; b.vy = o.vy; b.spin += run * dt;
        return;
      }
      const ox = b.x, k = Math.exp(-dt * (b.z > 0.06 ? 0.08 : DRAG));
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= GRAVITY * dt; b.vx *= k; b.vy *= k; b.spin += Math.hypot(b.vx, b.vy) * dt;
      if (b.z <= 0) { if (b.vz < -2.2) { emit('bounce', { hard: -b.vz }); b.vx *= 0.86; b.vy *= 0.86; } b.z = 0; b.vz = b.vz < -2.2 ? -b.vz * 0.5 : 0; }
      for (const gx of [0, W]) if ((ox - gx) * (b.x - gx) < 0) {                // over the goal line
        const off = Math.abs(b.y - MID), t = gx ? 0 : 1;
        if (Math.abs(off - GOAL / 2) < 0.16 && b.z < BAR + 0.1 || off < GOAL / 2 && Math.abs(b.z - BAR) < 0.13) {
          b.x = ox; b.vx *= -0.55; b.vy += gauss() * 3; if (b.z > 2) b.vz = -1; m.shot = null; emit('post', {});
        } else if (off < GOAL / 2 && b.z < BAR) return goal(t);
      }
    }
    function dive(dt) {                                                         // the keeper takes the ball off somebody's feet
      const o = m.owner, k = team(1 - o.t)[0];
      if (!o.gk && k.cool <= 0 && inBox(b.x, b.y, k.t) && dist(k, b) < 1.15 * skill[k.t].reach && rnd() < dt * 5 * skill[k.t].win * 1.6) { o.cool = 0.6; m.stats[k.t].saves++; emit('save', { p: k, held: true }); gain(k, 'keeper'); }
    }
    function touch(dt) {
      const speed = Math.hypot(b.vx, b.vy);
      let best = null, top = 99;
      for (const p of m.players) {
        if (p.cool > 0 || ['down', 'slide', 'trip'].includes(p.act?.kind)) continue;
        const d = dist(p, b);
        if (p.gk) {
          const shot = m.shot && m.shot.t !== p.t, reach = p.act?.kind === 'dive' ? 1.25 * (m.shot?.reach ?? skill[p.t].reach) : 0.95;
          if (d < reach && b.z < 2.5 && inBox(b.x, b.y, p.t)) {
            if (shot && !m.shot.counted) { m.shot.counted = true; m.stats[1 - p.t].on++; }
            if (shot && speed > 13 && rnd() < clamp((speed - 16) * 0.05 + (d > 0.8 ? 0.1 : 0), 0, 0.7)) {       // too hard to hold
              const wide = Math.sign(b.y - p.y) || 1, a = Math.atan2(wide * (0.8 + rnd()), dir(p.t) * (rnd() * 1.3 - 0.75));
              Object.assign(b, { vx: Math.cos(a) * speed * 0.42, vy: Math.sin(a) * speed * 0.42, vz: 2.5 * rnd() });
              p.cool = 0.45; m.last = p.t; m.shot = null; m.target = null; m.stats[p.t].saves++; emit('save', { p });
            } else { if (shot) { m.stats[p.t].saves++; emit('save', { p, held: true }); } p.act = null; gain(p, 'keeper'); }
            return;
          }
          if (inBox(p.x, p.y, p.t)) continue;
        }
        const foot = m.target === p || mine(p) ? 1.1 : 0.85;
        if (d < foot && b.z < 1.15 && d < top) { top = d; best = p; }
        else if (d < 0.95 && b.z >= 1.15 && b.z < 2.35 && b.vz < 2 && !p.gk) return header(p);
      }
      if (!best) return;
      if (speed > 17 && best !== m.target && best.t !== m.last) {               // gets in the way of a hard shot
        if (top > 0.6) return;
        best.cool = 0.4; b.vx *= -0.25; b.vy = b.vy * 0.3 + gauss() * 4; b.vz = rnd() * 3; m.last = best.t; m.shot = null; m.target = null; emit('block', { p: best });
      } else gain(best);
    }
    function header(p) {
      const gx = goalX(p.t), d = Math.hypot(gx - p.x, MID - p.y), attack = d < 13;
      if (attack) {
        const ty = MID + (rnd() < 0.5 ? -1 : 1) * 2.4, a = Math.atan2(ty - p.y, gx - p.x) + gauss() * 0.16 * (mine(p) ? 1 : skill[p.t].spread);
        strike(p, a, 14, 0.8 + rnd() * 1.6);
        m.shot = { t: p.t, age: 0, guess: 1, counted: false }; m.stats[p.t].shots++;
      } else { strike(p, Math.atan2(gauss() * 2, dir(p.t)), 11, 3); if (p.t === 0) choose(); }
      p.act = { kind: 'head', t: 0, time: 0.35 };
      emit('header', { p, attack });
    }
    function goal(t) {
      if (m.pens) return kicked(true);
      if (m.shot && !m.shot.counted && m.shot.t === t) m.stats[t].on++;
      m.score[t]++;
      const by = m.lastMan;
      m.phase = 'goal'; m.wait = 3.2; m.scorer = by && by.t === t ? by : null; m.next = 1 - t; m.shot = null; free();
      emit('goal', { t, p: by, own: by?.t !== t });
    }
    function lines() {
      const { x, y } = b;
      if (x >= 0 && x <= W && y >= 0 && y <= H) return;
      if (m.owner && !m.owner.gk && Math.abs(y - MID) < GOAL / 2 - 0.1 && (x < 0 || x > W) && (x > W) === (m.owner.t === 0)) return goal(m.owner.t);      // walked it in
      if (m.owner) { b.x = clamp(x, 0, W); b.y = clamp(y, 0, H); return; }
      const t = 1 - m.last;                                                     // the side that did not touch it last
      if (y < 0 || y > H) { emit('out', {}); return restart('throw', t, clamp(x, 1, W - 1), y < 0 ? 0 : H); }
      const side = x < 0 ? 0 : 1;                                               // whose goal line: 0 is yours
      emit('out', { wide: m.shot && m.shot.t !== side });
      if (t === side) { const gk = team(side)[0]; Object.assign(gk, { x: homeX(side) + dir(side) * 4, y: MID, vx: 0, vy: 0, a: side ? Math.PI : 0, act: null, cool: 0 }); gain(gk, 'keeper'); emit('set', { kind: 'goalkick', t }); }
      else restart('corner', t, side ? W - 0.3 : 0.3, y < MID ? 0.3 : H - 0.3);
    }
    function apart(dt) {                                                        // nobody runs through anybody
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
        const p = m.players[i], q = m.players[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01;
        if (d >= 0.95 || [p, q].some(r => ['slide', 'down'].includes(r.act?.kind))) continue;
        const f = (0.95 - d) * 0.5 * Math.min(1, dt * 14);
        p.x -= dx / d * f; p.y -= dy / d * f; q.x += dx / d * f; q.y += dy / d * f;
      }
    }

    // ---------- One small step in time ----------
    let wasA = false, wasB = false;
    m.clock = 0; m.hold2 = 0; m.pens = null; m.chase = [null, null]; m.press = [null, null]; m.help = [null, null];
    m.step = (dt, input = { x: 0, y: 0, a: false, b: false }) => {
      const pressed = { a: input.a && !wasA, b: input.b && !wasB }, released = { a: !input.a && wasA, b: !input.b && wasB };
      wasA = input.a; wasB = input.b; m.hold2 = input.y;
      m.clock += dt;
      if (m.phase === 'end') return;
      for (const p of m.players) {
        p.cool = Math.max(0, p.cool - dt);
        if (p.act && (p.act.t += dt) >= p.act.time) p.act = null;
      }
      if (m.phase === 'kickoff') lineUp(m.half === 1 ? 0 : 1);
      if (m.phase === 'kicked') {
        b.x = clamp(b.x + b.vx * dt, -1.7, W + 1.7); b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.vz -= GRAVITY * dt; b.vx *= 0.93; b.vy *= 0.93;
        for (const p of m.players) { go(p, 0, 0, dt); p.x += p.vx * dt; p.y += p.vy * dt; }
        if ((m.wait -= dt) <= 0) { if (m.pens.over) { m.phase = 'end'; emit('end', {}); } else kick(); }
        return;
      }
      if (m.pens && m.phase === 'play') return shootout(dt);
      if (m.phase === 'goal' || m.phase === 'half') {
        m.wait -= dt;
        for (const p of m.players) {
          if (m.phase === 'goal' && m.scorer && p.t === m.scorer.t && !p.gk) { const s = m.scorer, a = p.i * 1.25 + 0.4; if (p === s) runTo(p, clamp(s.x - dir(s.t) * 4, 6, W - 6), 5, dt, 0.8); else runTo(p, s.x + Math.cos(a) * 1.6, s.y + Math.sin(a) * 1.3, dt); }
          else go(p, 0, 0, dt);
          p.x += p.vx * dt; p.y += p.vy * dt; p.step += Math.hypot(p.vx, p.vy) * dt * 0.42;
        }
        if (m.phase === 'goal') {                                               // the net stops the ball
          b.x = clamp(b.x + b.vx * dt, -1.7, W + 1.7); b.y = clamp(b.y + b.vy * dt, MID - GOAL / 2 + 0.3, MID + GOAL / 2 - 0.3); b.z = Math.max(0, b.z + b.vz * dt); b.vz -= GRAVITY * dt; b.vx *= 0.9; b.vy *= 0.9;
        }
        if (m.wait <= 0) { if (m.phase === 'goal') lineUp(m.next); else { m.half = 2; m.time = 0; lineUp(1); } }
        return;
      }
      const o = m.owner;
      if (m.phase === 'play') {
        if (!m.pens) m.time += dt;
        if (o) m.stats[o.t].have += dt;
        if (m.time >= seconds && !m.shot) {                                     // a shot in the air still counts
          free();
          if (m.half === 1) { m.phase = 'half'; m.wait = 3.5; emit('half', {}); } else if (knockout && m.score[0] === m.score[1]) { m.pens = { kicks: [[], []], score: [0, 0], turn: 0, time: 0 }; m.phase = 'kicked'; m.wait = 3.2; emit('pens', {}); } else { m.phase = 'end'; emit('end', {}); }
          return;
        }
      }
      if (m.shot && (m.shot.age += dt) > 2.2) m.shot = null;
      if (!o && m.phase === 'play') m.chase = [chaser(0), chaser(1)]; else m.chase = [null, null];
      if (o) m.press[1 - o.t] = near(b.x - dir(1 - o.t) * 1.5, b.y, field(1 - o.t).filter(p => !mine(p) && p.act?.kind !== 'down'));
      m.help = [null, null];
      if (o && Math.hypot(b.x - homeX(1 - o.t), b.y - MID) < skill[1 - o.t].help) {          // near the goal a second defender comes to help
        const list = field(1 - o.t).filter(p => !mine(p) && p !== m.press[1 - o.t] && p.act?.kind !== 'down');
        m.help[1 - o.t] = near(b.x - dir(1 - o.t) * 2.5, b.y, list);
      }
      if (m.phase === 'set') setStep(dt, input, pressed, released);
      else for (const p of m.players) {
        const k = p.act?.kind;
        if (k === 'slide') sliding(p, dt);
        else if (k === 'down' || k === 'trip' || k === 'poke') { p.vx *= Math.exp(-dt * 6); p.vy *= Math.exp(-dt * 6); }
        else if (k === 'dive' && p.act.t > 0.5) { p.vx *= Math.exp(-dt * 8); p.vy *= Math.exp(-dt * 8); }
        else if (mine(p)) you(p, dt, input, pressed, released);
        else brain(p, dt);
        if (m.phase !== 'play') return;
      }
      for (const p of m.players) {
        if (m.set?.taker === p && m.set.moved) continue;
        p.x = clamp(p.x + p.vx * dt, -1, W + 1); p.y = clamp(p.y + p.vy * dt, -0.8, H + 0.8); p.step += Math.hypot(p.vx, p.vy) * dt * 0.42;
      }
      apart(dt);
      if (m.phase !== 'play') return;
      roll(dt);
      if (m.phase !== 'play') return;
      if (m.owner) dive(dt); else touch(dt);
      if (m.phase === 'play') lines();
    };
    lineUp(0);
    return m;
  }
  return { create, between, W, H, GOAL, BAR, BOX_X, BOX_Y, SPOT, MID, LEVELS, MATES, clamp, dist, turn };
})();
if (typeof module !== 'undefined') module.exports = Match;
