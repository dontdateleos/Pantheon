/* Pantheon demo adapter (port of demo.py): a human plays seat 0, the bot plays seat 1.
   Every call returns a JSON string for the page, exactly as the Python adapter did. */
(function (root) {
'use strict';
const P = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.PANTHEON;
const { Game, K, BK, SB, BOSSES, LANES, SPELL, BLESS } = P;
const S = P.smart;
const HUMAN = 0, BOT = 1, LN = ['Left', 'Centre', 'Right'];
let G = null; const CTX = {}; const UNDO = [];

// ---------------------------------------------------------------- logging hooks
function wrap(table, kind) {
  for (const name of Object.keys(table)) {
    const f = table[name];
    table[name] = function (g, p, ...a) {
      const ok = f(g, p, ...a);
      if (ok !== false && g._ev !== null && g._ev !== undefined && !g._quiet)
        g._ev.push({ t: kind, p, name, lane: (a.length && typeof a[0] === 'number') ? a[0] : null });
      return ok;
    };
  }
}
let wrapped = false;
function setup() { if (wrapped) return; wrapped = true; wrap(BLESS, 'bless'); wrap(SPELL, 'spell'); Game.hooks.lane_clash = laneClash; }

function unitsMap(g) { const m = new Map();
  for (const p of [0, 1]) for (const l of LANES) for (const s of [0, 1]) { const u = g.board[p][l][s]; if (u) m.set(u.uid, [u, p, l, s]); } return m; }
function snap(g) {
  const units = new Map(); for (const [k, [u, p, l, s]] of unitsMap(g)) units.set(k, [u.hp, p, l, s, u.name]);
  return { units, shrine: g.shrine.map(x => x.slice()), god: g.godhp.slice(), dev: g.dev.slice(), faith: g.faith.slice(),
    boss: (g.neutral[1] && g.neutral[1].boss) ? g.neutral[1].hp : null,
    fd: [0, 1].map(p => g.fd[p].map(f => f ? f.card.name : null)) };
}
function diff(a, b) {
  const d = { hits: [], died: [], born: [], shrine: [], god: [], boss: null };
  for (const [k, [hp, p, l, s, n]] of a.units) {
    if (!b.units.has(k)) d.died.push({ p, l, s, name: n });
    else { const x = b.units.get(k); if (x[0] !== hp) d.hits.push({ p, l: x[2], s: x[3], name: n, d: x[0] - hp }); }
  }
  for (const [k, [hp, p, l, s, n]] of b.units) if (!a.units.has(k)) d.born.push({ p, l, s, name: n });
  for (const p of [0, 1]) { for (const l of LANES) if (a.shrine[p][l] !== b.shrine[p][l]) d.shrine.push({ p, l, d: b.shrine[p][l] - a.shrine[p][l] });
    if (a.god[p] !== b.god[p]) d.god.push({ p, d: b.god[p] - a.god[p] }); }
  if (a.boss !== b.boss) d.boss = { before: a.boss, after: b.boss };
  return d;
}
function laneClash(g, l, order) {
  if (g._ev === null || g._ev === undefined || g._quiet) return g._lane_clash(l, order);
  const a = snap(g), n0 = g._ev.length;
  g._lane_clash(l, order);
  const b = snap(g);
  const flips = g._ev.slice(n0).filter(e => e.t === 'spell' && (e.lane === null || e.lane === l));
  const named = new Set(flips.map(e => e.p + '|' + e.name));
  for (const p of [0, 1]) { const n = a.fd[p][l]; if (n && b.fd[p][l] !== n && !named.has(p + '|' + n)) flips.push({ t: 'spell', p, name: n, lane: l }); }
  g._ev.splice(n0);
  g._ev.push(Object.assign({ t: 'lane', lane: l, flips, view: view(g) }, diff(a, b)));
}
function quietCopy(g) { const c = g.copy(); c._quiet = true; c._ev = []; return c; }

function view(g) {
  const nb = g.neutral[1] && g.neutral[1].boss ? g.neutral[1] : null;
  return { board: [0, 1].map(p => LANES.map(l => g.board[p][l].map(u => u ? unitOut(u) : null))),
    shrine: g.shrine.map(x => x.slice()), god: g.godhp.slice(), boss: nb ? nb.hp : null,
    fd: [0, 1].map(p => g.fd[p].map(f => !!f)), dev: g.dev.slice() };
}

// ---------------------------------------------------------------- game flow
function new_game(o) {
  setup(); o = o || {};
  const seed = o.seed !== undefined && o.seed !== null ? o.seed : Math.floor(Math.random() * (1 << 30));
  BK.FORCE = o.boss || null;
  SB.SMART = { [HUMAN]: false, [BOT]: o.smart === undefined ? true : !!o.smart };
  K.BANK = false;
  G = new Game(o.you || 'Hecate', o.foe || 'Týr', seed, { first: o.first || 0, alts: o.alts || null, swap: o.swap || null, noalt: o.noalt || null });
  G._ev = []; G._quiet = false;
  Object.assign(CTX, { played: false, phase: 'human', smart: SB.SMART[BOT], msg: [], seed });
  G.persona = { [BOT]: o.persona === undefined ? true : !!o.persona };
  UNDO.length = 0;
  begin_round();
  return out();
}
const order = () => G.order();
function begin_round() {
  G.round += 1;
  const had_boss = !!G.neutral[1];
  G.start_round();
  if (!had_boss && G.neutral[1] && G.neutral[1].boss) G._ev.push({ t: 'boss_arrives', kind: G.boss_kind });
  if (G.neutral[1] && G.neutral[1].boss && (G.neutral[1].kind === 'mayor' || G.neutral[1].kind === 'teller'))
    G._ev.push({ t: 'boss_act', kind: G.neutral[1].kind, mayor: G.faith.slice(), tax: G.bless_tax.slice() });
  G._order = order(); G._acted = [];
  CTX.played = false;
  if (G._order[0] === BOT) { bot_turn(); if (G.winner !== null) { CTX.phase = 'over'; return; } }
  human_turn_start();
}
function human_turn_start() { CTX.phase = 'human'; if (K.ASCENSION && !G.asc[HUMAN] && G.dev[HUMAN] >= K.ASC_AT) CTX.phase = 'ascend'; }
function bot_turn() {
  const a = snap(G), n0 = G._ev.length;
  G.bot_turn(BOT); G._acted.push(BOT);
  const b = snap(G); let acts = [];
  for (const e of G._ev.slice(n0)) { if (e.t === 'bless') acts.push('cast ' + e.name); if (e.t === 'spell') acts.push('played ' + e.name); }
  G._ev.splice(n0);
  const d = diff(a, b);
  for (const x of d.born) { const u = G.board[BOT][x.l][x.s]; const nm = (u && u.veiled) ? 'a Veiled Follower' : x.name;
    acts.push(`deployed ${nm} (${LN[x.l]} ${x.s === 0 ? 'front' : 'back'})`); }
  for (const l of LANES) if (a.fd[BOT][l] === null && b.fd[BOT][l] !== null) acts.push(`set a face-down card in the ${LN[l]} lane`);
  const gam = d.god.some(x => x.p === BOT && x.d === -K.GAMBIT_COST) && b.dev[BOT] > a.dev[BOT] && !d.born.length;
  if (gam) acts = [`went all in with the Gambit (+${b.dev[BOT] - a.dev[BOT]} Devotion, took ${K.GAMBIT_COST} damage)`];
  if (!acts.length) acts.push('passed');
  G._ev.push(Object.assign({ t: 'bot', acts, view: view(G) }, d));
}
function finish_round() {
  const n0 = G._ev.length;
  G.clash(G._order);
  const evs = G._ev.slice(n0); const lanes = evs.filter(e => e.t === 'lane'), rest = evs.filter(e => e.t !== 'lane');
  G._ev.splice(n0);
  G._ev.push({ t: 'clash', lanes, extra: rest });
  if (G.winner === null) {
    const b = snap(G); G.end_round(); const c = snap(G), d = diff(b, c);
    if (d.hits.length || d.died.length || d.god.length) G._ev.push(Object.assign({ t: 'boss_end', kind: G.boss_kind, view: view(G) }, d));
  }
  if (G.winner !== null) { CTX.phase = 'over'; return; }
  begin_round();
}

// ---------------------------------------------------------------- human actions
const cost = c => G.cost(HUMAN, c);
const combine_ok = (c, u) => u !== null && u !== undefined && u.p === HUMAN && u.survived && !u.combined && (u.clone || u.cost < c.faith);
function save() { UNDO.push([quietCopy(G), Object.assign({}, CTX)]); }
function undo() {
  if (CTX.phase !== 'human' || !UNDO.length) return out('Nothing to undo.');
  const [g, ctx] = UNDO.pop(); g._quiet = false; g._ev = []; G = g; Object.assign(CTX, ctx); return out();
}
function play(i, lane = null, slot = null) {
  if (CTX.phase !== 'human') return out('Not your turn.');
  save(); const r = _play(i, lane, slot); if (JSON.parse(r).err) UNDO.pop(); return r;
}
function _play(i, lane, slot) {
  const c = G.hand[HUMAN][i]; let cst = cost(c);
  if (c.type === 'Follower') {
    const u = G.board[HUMAN][lane][slot];
    if (u !== null) {
      if (!combine_ok(c, u)) return out('That square is taken.');
      cst -= 1; if (cst > G.faith[HUMAN]) return out('Not enough Faith.');
      G.faith[HUMAN] -= cst; G.hand[HUMAN].splice(G.hand[HUMAN].indexOf(c), 1);
      G.remove(u); u.alive = false;
      const n = G.make(c, HUMAN); n.atk += 1; n.hp += 1; n.maxhp += 1; n.combined = true;
      for (const k of [...u.kw].slice(0, 2)) n.kw.add(k);
      if (n.kw.has('Shield') && !n.shield) n.shield = true;
      G.summon(HUMAN, lane, slot, n); G.stats.combines[HUMAN] += 1; G.on_deploy(HUMAN, n, c);
      G._ev.push({ t: 'you', msg: 'Combined into ' + c.name });
    } else {
      if (cst > G.faith[HUMAN]) return out('Not enough Faith.');
      G.faith[HUMAN] -= cst; G.hand[HUMAN].splice(G.hand[HUMAN].indexOf(c), 1);
      const n = G.make(c, HUMAN); G.summon(HUMAN, lane, slot, n); G.on_deploy(HUMAN, n, c);
    }
  } else {
    if (cst > G.faith[HUMAN]) return out('Not enough Faith.');
    if (c.untargeted) { G.hand[HUMAN].splice(G.hand[HUMAN].indexOf(c), 1); G.faith[HUMAN] -= cst; const n0 = G._ev.length; G.cast(HUMAN, null, c); G._ev.splice(n0); }
    else {
      if (lane === null || G.fd[HUMAN][lane] !== null) return out('One face-down card per lane.');
      G.hand[HUMAN].splice(G.hand[HUMAN].indexOf(c), 1); G.faith[HUMAN] -= cst; G.fd[HUMAN][lane] = { card: c, age: 0 };
    }
  }
  CTX.played = true; G.check(); if (G.winner !== null) CTX.phase = 'over';
  return out();
}
function bcost(i) { const b = G.bl[HUMAN][i]; const c = b.divine ? S.divine_cost(G, HUMAN) : b.cost; return c + G.bless_tax[HUMAN]; }
function bless(i) {
  if (CTX.phase !== 'human') return out('Not your turn.');
  const b = G.bl[HUMAN][i], c = bcost(i);
  if (G.dev[HUMAN] < c) return out('Not enough Devotion.');
  save();
  if (b.divine && G.round < 5) return out('Divine Blessings unlock in Round 5.');
  const n0 = G._ev.length, a = snap(G);
  const ok = BLESS[b.name](G, HUMAN);
  G._ev.splice(n0);
  if (ok === false) return out('No target for that Blessing right now.');
  G.dev[HUMAN] -= c; G.stats.blessings[HUMAN] += 1;
  if (b.divine) G.stats.divine[HUMAN] += 1; else if (K.DIV_CHARGE) G.charges[HUMAN] += 1;
  G._ev.push(Object.assign({ t: 'you_bless', name: b.name, divine: b.divine, view: view(G) }, diff(a, snap(G))));
  G.check(); if (G.winner !== null) CTX.phase = 'over';
  return out();
}
function ascend(choice) {
  if (CTX.phase !== 'ascend') return out('No Ascension pending.');
  const a = snap(G), n0 = G._ev.length; UNDO.length = 0;
  S.do_ascend(G, HUMAN, choice);
  G._ev.splice(n0);
  G._ev.push(Object.assign({ t: 'you_bless', name: G.bl[HUMAN][1].name, divine: false, ascend: true, view: view(G) }, diff(a, snap(G))));
  CTX.phase = 'human'; G.check(); if (G.winner !== null) CTX.phase = 'over';
  return out();
}
function gambit() {
  if (CTX.phase !== 'human') return out('Not your turn.');
  if (CTX.played) return out('The Gambit needs a turn with no cards played.');
  const gain = Math.floor(G.faith[HUMAN] / K.GAMBIT_RATE);
  G.gain_dev(HUMAN, gain); G.faith[HUMAN] = 0; G.god_damage(HUMAN, K.GAMBIT_COST);
  G._ev.push({ t: 'you', msg: `The Gambit: +${gain} Devotion, ${G.gods[HUMAN]} takes ${K.GAMBIT_COST}` });
  G.check(); if (G.winner !== null) { CTX.phase = 'over'; return out(); }
  return end_turn(false);
}
function end_turn(offer = true) {
  if (CTX.phase !== 'human') return out('Not your turn.');
  UNDO.length = 0;
  if (offer && K.OFFER_AUTO) { const g = Math.min(K.OFFER_CAP, Math.floor(G.faith[HUMAN] / 2));
    if (g) { G.gain_dev(HUMAN, g); G._ev.push({ t: 'you', msg: `Offering: 2 spare Faith became +${g} Devotion` }); } }
  G.faith[HUMAN] = 0; G._acted.push(HUMAN);
  if (!G._acted.includes(BOT)) bot_turn();
  if (G.winner === null) finish_round(); else CTX.phase = 'over';
  return out();
}
function forecast() {
  if (CTX.phase !== 'human') return null;
  const c = quietCopy(G); for (const l of LANES) c.fd[BOT][l] = null;
  const ord = order(), res = [];
  for (const l of LANES) {
    const a = snap(c);
    try { c._lane_clash(l, ord); } catch (e) { res.push(null); continue; }
    const b = snap(c), d = diff(a, b);
    const S0 = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
    const dealt = -S0(d.hits.filter(h => h.p === BOT && h.d < 0), h => h.d) - S0(d.shrine.filter(x => x.p === BOT), x => x.d) - S0(d.god.filter(x => x.p === BOT), x => x.d);
    const taken = -S0(d.hits.filter(h => h.p === HUMAN && h.d < 0), h => h.d) - S0(d.shrine.filter(x => x.p === HUMAN), x => x.d) - S0(d.god.filter(x => x.p === HUMAN), x => x.d);
    res.push({ dealt, taken, kills: d.died.filter(x => x.p === BOT).map(x => x.name), losses: d.died.filter(x => x.p === HUMAN).map(x => x.name),
      statue: -S0(d.shrine.filter(x => x.p === BOT), x => x.d), mystatue: -S0(d.shrine.filter(x => x.p === HUMAN), x => x.d),
      god: -S0(d.god.filter(x => x.p === BOT), x => x.d), mygod: -S0(d.god.filter(x => x.p === HUMAN), x => x.d),
      boss: d.boss ? (d.boss.before - (d.boss.after || 0)) : 0 });
  }
  return { lanes: res, bot_to_act: !G._acted.includes(BOT) };
}
let CARDS = null;
function cards() { if (!CARDS) { CARDS = {}; for (const g of Object.values(P.GODS)) for (const c of [...g.cards, ...(g.bsides || []), ...((g.path && g.path.cards) || [])]) CARDS[c.name] = Object.assign({}, c, { god: g.god }); } return JSON.stringify(CARDS); }

// ---------------------------------------------------------------- state for the page
function unitOut(u) {
  if (u.veiled && u.p === BOT) return { name: 'Veiled', a: '?', hp: u.hp, max: u.maxhp, kw: ['Veiled'], shield: false, stun: false, hidden: true };
  return { name: u.name, a: u.a, hp: u.hp, max: u.maxhp, kw: [...new Set([...u.kw, ...u.tkw])].sort(), shield: !!u.shield, stun: !!u.stun, veiled: !!u.veiled };
}
function targets(c) {
  if (cost(c) > G.faith[HUMAN] && !(c.type === 'Follower' && G.units(HUMAN).some(u => combine_ok(c, u) && cost(c) - 1 <= G.faith[HUMAN]))) return null;
  if (c.type === 'Follower') {
    const t = []; for (const l of LANES) for (const s of [0, 1]) if (G.board[HUMAN][l][s] === null && cost(c) <= G.faith[HUMAN]) t.push([l, s]);
    for (const u of G.units(HUMAN)) if (combine_ok(c, u) && cost(c) - 1 <= G.faith[HUMAN]) t.push([u.l, u.s]);
    return t;
  }
  if (c.untargeted) return 'now';
  return LANES.filter(l => G.fd[HUMAN][l] === null);
}
function out(err = null) {
  const ev = G._ev; G._ev = [];
  const nb = G.neutral[1] && G.neutral[1].boss ? G.neutral[1] : null;
  const kind = G.boss_kind; const GD = P.GODS;
  const s = {
    round: G.round, phase: CTX.phase, err, events: ev, winner: G.winner, first: order()[0],
    boss: { kind, info: BOSSES[kind] || null, up: !!nb, hp: nb ? nb.hp : null, atk: nb ? nb.atk : null, ready: G.boss_ready },
    you: { god: G.gods[HUMAN], hp: G.godhp[HUMAN], dev: G.dev[HUMAN], faith: G.faith[HUMAN], maxfaith: G.maxfaith[HUMAN],
      deck: G.deck[HUMAN].length, decklist: G.deck[HUMAN].map(c => c.name).sort(), asc: G.asc[HUMAN], shrine: G.shrine[HUMAN], played: CTX.played,
      hand: G.hand[HUMAN].map(c => Object.assign({}, c, { cost: cost(c), targets: targets(c) })),
      fd: G.fd[HUMAN].map(f => f ? f.card.name : null),
      bl: G.bl[HUMAN].map((b, i) => ({ name: b.name, effect: b.effect || '', cost: bcost(i), divine: b.divine, ok: G.dev[HUMAN] >= bcost(i) && (!b.divine || G.round >= 5) })),
      tax: G.bless_tax[HUMAN], passive: GD[G.gods[HUMAN]].passive,
      asc_options: [GD[G.gods[HUMAN]].blessings[1], GD[G.gods[HUMAN]].ascension || null] },
    bot: { god: G.gods[BOT], hp: G.godhp[BOT], dev: G.dev[BOT], deck: G.deck[BOT].length, handn: G.hand[BOT].length, shrine: G.shrine[BOT],
      fd: G.fd[BOT].map(f => !!f), bl: G.bl[BOT].map(b => ({ name: b.name, effect: b.effect || '', cost: b.divine ? S.divine_cost(G, BOT) : b.cost, divine: b.divine })),
      passive: GD[G.gods[BOT]].passive },
    board: [0, 1].map(p => LANES.map(l => G.board[p][l].map(u => u ? unitOut(u) : null))),
    stats: Object.assign({}, G.stats, { round: G.round }), undo: UNDO.length, forecast: forecast(),
  };
  return JSON.stringify(s);
}

const api = { new_game, play, undo, bless, ascend, gambit, end_turn, cards, get G() { return G; } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.demo = api;
})(typeof window !== 'undefined' ? window : globalThis);
