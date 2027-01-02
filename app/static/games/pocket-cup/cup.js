// The championship: sixteen countries, four groups, then quarter-finals, semi-finals and the final.
// All of it is one plain object, so it can be saved after every match.
const Cup = (() => {
  const STRENGTH = { SRB: 3, ARG: 5, BRA: 5, CRO: 4, ENG: 4, FRA: 5, GER: 4, ITA: 4, JPN: 3, MEX: 3, MAR: 3, NED: 4, NGA: 2, POR: 4, ESP: 5, USA: 2 };
  const PAIRS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  const ROUNDS = ['Group match 1', 'Group match 2', 'Group match 3', 'Quarter-final', 'Semi-final', 'Final'];
  const RISE = [[0, 0, 0.1, 0.3, 0.5, 0.7], [0.7, 0.8, 0.9, 1.05, 1.2, 1.4], [1.5, 1.6, 1.7, 1.8, 1.9, 2]];       // the matches get harder towards the final
  const shuffle = (list, rnd) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  function create(you, level, minutes, rnd = Math.random) {
    const order = shuffle(Object.keys(STRENGTH), rnd).sort((a, b) => STRENGTH[b] - STRENGTH[a]), groups = [[], [], [], []];
    for (let pot = 0; pot < 4; pot++) shuffle(order.slice(pot * 4, pot * 4 + 4), rnd).forEach((t, g) => groups[g].push(t));      // one strong team in every group
    groups.forEach(g => shuffle(g, rnd));
    return { you, level, minutes, groups, round: 0, games: groups.flatMap((g, k) => PAIRS.flatMap((day, r) => day.map(([a, b]) => ({ r, g: k, a: g[a], b: g[b] })))), out: false, champion: null };
  }
  const done = g => g.sa !== undefined, winner = g => g.sa > g.sb || g.sa === g.sb && g.pa > g.pb ? g.a : g.b;
  function table(c, k) {
    const rows = c.groups[k].map(t => ({ t, played: 0, won: 0, drawn: 0, lost: 0, made: 0, let: 0, points: 0 }));
    for (const g of c.games) if (g.r < 3 && g.g === k && done(g)) for (const [t, x, y] of [[g.a, g.sa, g.sb], [g.b, g.sb, g.sa]]) {
      const row = rows.find(r => r.t === t);
      row.played++; row.made += x; row.let += y; row.points += x > y ? 3 : x === y ? 1 : 0; row[x > y ? 'won' : x === y ? 'drawn' : 'lost']++;
    }
    const met = (p, q) => { const g = c.games.find(h => h.r < 3 && done(h) && (h.a === p.t && h.b === q.t || h.a === q.t && h.b === p.t)); return !g || g.sa === g.sb ? 0 : winner(g) === p.t ? -1 : 1; };
    return rows.sort((p, q) => q.points - p.points || q.made - q.let - (p.made - p.let) || q.made - p.made || met(p, q) || c.groups[k].indexOf(p.t) - c.groups[k].indexOf(q.t));
  }
  const next = c => c.out || c.champion ? null : c.games.find(g => g.r === c.round && !done(g) && (g.a === c.you || g.b === c.you)) || null;
  const level = c => RISE[c.level][c.round];
  function guess(g, rnd) {                                                      // the result of a match between two other countries
    const gap = (STRENGTH[g.a] - STRENGTH[g.b]) * 0.28, goals = mean => { let n = 0, p = Math.exp(-mean), x = rnd(); let sum = p; while (x > sum && n < 7) { n++; p *= mean / n; sum += p; } return n; };
    g.sa = goals(Math.max(0.35, 1.25 + gap)); g.sb = goals(Math.max(0.35, 1.25 - gap));
    if (g.r > 2 && g.sa === g.sb) { const first = rnd() < 0.5; g.pa = first ? 4 : 2 + Math.floor(rnd() * 2); g.pb = first ? 2 + Math.floor(rnd() * 2) : 4; }
  }
  function advance(c, rnd) {                                                    // plays the other matches of this round and sets up the next one
    for (const g of c.games) if (g.r === c.round && !done(g)) guess(g, rnd);
    const now = c.games.filter(g => g.r === c.round);
    if (c.round === 2) {
      const [A, B, C, D] = [0, 1, 2, 3].map(k => table(c, k).map(r => r.t));
      for (const [a, b] of [[A[0], B[1]], [C[0], D[1]], [B[0], A[1]], [D[0], C[1]]]) c.games.push({ r: 3, a, b });
    } else if (c.round === 3 || c.round === 4) for (let i = 0; i < now.length; i += 2) c.games.push({ r: c.round + 1, a: winner(now[i]), b: winner(now[i + 1]) });
    else if (c.round === 5) { c.champion = winner(now[0]); return; }
    c.round++;
    if (!c.games.some(g => g.r === c.round && (g.a === c.you || g.b === c.you))) c.out = true;
  }
  // Your result: your goals, their goals, and penalties when there were any.
  function record(c, mine, theirs, pens, rnd = Math.random) {
    const g = next(c);
    if (!g) return;
    const home = g.a === c.you;
    g.sa = home ? mine : theirs; g.sb = home ? theirs : mine;
    if (pens) { g.pa = pens[home ? 0 : 1]; g.pb = pens[home ? 1 : 0]; }
    c.reached = c.round;
    advance(c, rnd);
    while (c.out && !c.champion) advance(c, rnd);                               // you are out: the others finish the cup
  }
  const valid = c => !!c && Array.isArray(c.games) && Array.isArray(c.groups) && c.groups.length === 4 && c.groups.flat().every(t => t in STRENGTH) && c.you in STRENGTH && [0, 1, 2].includes(c.level) && (c.champion || c.out || !!next(c));
  return { create, table, next, level, record, winner, done, valid, ROUNDS, STRENGTH };
})();
if (typeof module !== 'undefined') module.exports = Cup;
