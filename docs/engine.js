/* Pantheon rules engine (JavaScript port of sim.py v1.1 + bosses.py + smartbot.py + demo adapter).
   Port rule: behaviour must match the Python engine move for move. Random numbers come from a
   Mersenne Twister that reproduces Python's random module, so the same seed plays the same game. */
(function (root) {
'use strict';

// ================================================================ Python-compatible random
class PyRandom {
  constructor(seed) { this.mt = new Uint32Array(624); this.mti = 625; this.seed(seed); }
  _init(s) { const mt = this.mt; mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) { const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = (((((p & 0xffff0000) >>> 16) * 1812433253) << 16) + (p & 0x0000ffff) * 1812433253 + i) >>> 0; }
    this.mti = 624; }
  seed(n) {
    let x = BigInt(Math.abs(Math.trunc(n))); const key = [];
    if (x === 0n) key.push(0);
    while (x > 0n) { key.push(Number(x & 0xffffffffn)); x >>= 32n; }
    this._init(19650218); const mt = this.mt; let i = 1, j = 0;
    for (let k = Math.max(624, key.length); k > 0; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ (((((p & 0xffff0000) >>> 16) * 1664525) << 16) + ((p & 0x0000ffff) * 1664525))) + key[j] + j) >>> 0;
      i++; j++; if (i >= 624) { mt[0] = mt[623]; i = 1; } if (j >= key.length) j = 0; }
    for (let k = 623; k > 0; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ (((((p & 0xffff0000) >>> 16) * 1566083941) << 16) + (p & 0x0000ffff) * 1566083941)) - i) >>> 0;
      i++; if (i >= 624) { mt[0] = mt[623]; i = 1; } }
    mt[0] = 0x80000000;
  }
  _gen() { const mt = this.mt; let y;
    if (this.mti >= 624) { let kk = 0;
      for (; kk < 227; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk + 397] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); }
      for (; kk < 623; kk++) { y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff); mt[kk] = mt[kk - 227] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); }
      y = (mt[623] & 0x80000000) | (mt[0] & 0x7fffffff); mt[623] = mt[396] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); this.mti = 0; }
    y = mt[this.mti++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18; return y >>> 0; }
  random() { const a = this._gen() >>> 5, b = this._gen() >>> 6; return (a * 67108864 + b) / 9007199254740992; }
  getrandbits(k) { return this._gen() >>> (32 - k); }   // k <= 32
  _randbelow(n) { if (n <= 0) return 0; const k = 32 - Math.clz32(n); let r = this.getrandbits(k); while (r >= n) r = this.getrandbits(k); return r; }
  choice(a) { if (!a.length) throw new Error('choice from empty'); return a[this._randbelow(a.length)]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this._randbelow(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } }
  randrange(n) { return this._randbelow(n); }
  clone() { const r = Object.create(PyRandom.prototype); r.mt = new Uint32Array(this.mt); r.mti = this.mti; return r; }
}

// ================================================================ Python-style helpers
const cmp = (a, b) => { if (Array.isArray(a)) { for (let i = 0; i < a.length; i++) { const c = cmp(a[i], b[i]); if (c) return c; } return 0; }
  a = +a; b = +b; return a < b ? -1 : a > b ? 1 : 0; };
let PICK = null;   // {units:[Unit], lanes:[lane], used:0} while a player aims a Blessing
const isLanes = arr => arr.length > 0 && arr.every(x => x === 0 || x === 1 || x === 2);
function pickOf(arr) {
  if (!PICK) return undefined;
  if (PICK.units) for (const u of PICK.units) if (arr.includes(u)) { PICK.used += 1; return u; }
  if (PICK.lanes && isLanes(arr)) { const l = PICK.lanes[Math.min(PICK.li || 0, PICK.lanes.length - 1)]; if (arr.includes(l)) { PICK.li = (PICK.li || 0) + 1; PICK.used += 1; return l; } }
  return undefined;
}
const maxBy = (arr, k) => { const pk = pickOf(arr); if (pk !== undefined) return pk; return maxBy0(arr, k); };
const maxBy0 = (arr, k) => { let best, bk, f = false; for (const x of arr) { const v = k(x); if (!f || cmp(v, bk) > 0) { best = x; bk = v; f = true; } } if (!f) throw new Error('max of empty'); return best; };
const minBy = (arr, k) => { const pk = pickOf(arr); if (pk !== undefined) return pk; return minBy0(arr, k); };
const minBy0 = (arr, k) => { let best, bk, f = false; for (const x of arr) { const v = k(x); if (!f || cmp(v, bk) < 0) { best = x; bk = v; f = true; } } if (!f) throw new Error('min of empty'); return best; };
const sortBy = (arr, k) => { const s = sortBy0(arr, k); if (!PICK) return s;
  const front = [];
  if (PICK.units) for (const u of PICK.units) if (s.includes(u)) front.push(u);
  if (PICK.lanes && isLanes(s)) for (const l of PICK.lanes) if (s.includes(l) && !front.includes(l)) front.push(l);
  if (!front.length) return s; PICK.used += front.length; PICK.li = (PICK.li || 0) + front.length; return front.concat(s.filter(x => !front.includes(x))); };
const sortBy0 = (arr, k) => arr.map((x, i) => [k(x), i, x]).sort((a, b) => cmp(a[0], b[0]) || a[1] - b[1]).map(x => x[2]);
const sum = (arr, f) => { let s = 0; for (const x of arr) s += f ? f(x) : x; return s; };
const remove1 = (arr, x) => { const i = arr.indexOf(x); if (i < 0) throw new Error('remove: not in list'); arr.splice(i, 1); };
const countPrefix = (set, pre) => { let n = 0; for (const f of set) if (f.startsWith(pre)) n++; return n; };
const LANES = [0, 1, 2];
const E = p => 1 - p;
const truthy = x => !(x === false || x === null || x === undefined || x === 0 || x === '' || (Array.isArray(x) && !x.length));

// ================================================================ knobs (sim.py v1.1)
const K = {
  COMBINE: false, CLONE_FADE: false, CLONE_A: 2, CLONE_H: 2, SHRINE_HP: 5, GOD_HP: 10, ONCE_PER_ROUND: true, SMART_AIM: true, INSTANT_BOONS: true, CATCHUP: true, CATCHUP_AT: 1, FAITH_START_BONUS: 1, OFFER_AUTO: true, OFFERING: false, BANK: false, CREEPS: false, WIN_SHRINES: null,
  OFFER_CAP: 1, GAMBIT_RATE: 2, GAMBIT_COST: 2, BANK_SIDES: [0, 1], QUETZ_HP: 1, QUETZ_DEV_FROM: 1,
  HERMES_ATK: 0, HOU_RANGED_HP: 0, HECATE_SMITE_DMG: 0, TYR_ATK: 0, HECATE_GATE: false, HOU_SHRINE: 2, DIGGER_DEV: false,
  START_DEV: [0, 0], ASCENSION: true, ASC_FREE_CAST: true, ASC_POLICY: 'auto', ASC_AT: 3,
  THREE_BLESS: true, DIV_CHARGE: true, DIV_MIN: 5, DIV_RESET: false, SAVE_GAP: 2, FEAT_CAP: 1,
  BOSS_FROM: 6, BOSS_ATK: 3, BOSS_HP: 8, BOSS_RESPAWN: 4, RANGED_BACK_PENALTY: 0,
};
const LINGER = ['Sticky Snare', "Osebo's Fall", 'Web of All Stories'];
const OW_BLOCKERS = new Set(['Víðarr, the Silent']);
let GODS = {}, DATA = null;

// ================================================================ units
let UID = 0;
class Unit {
  constructor(name, cost, atk, hp, kw, p) {
    this.uid = ++UID; this.name = name; this.cost = cost; this.atk = atk; this.hp = hp; this.maxhp = hp;
    this.kw = new Set(kw); this.tatk = 0; this.thp = 0; this.tkw = new Set(); this.trm = new Set();
    this.shield = this.kw.has('Shield'); this.stun = 0; this.survived = false; this.combined = false;
    this.veiled = this.kw.has('Veiled'); this.p = p; this.l = null; this.s = null; this.alive = true;
    this.deploy_round = 0; this.predmg = false; this.nosmite = false; this.tags = new Set(); this.clone = false; this.card = null;
  }
  has(k) { return (this.kw.has(k) || this.tkw.has(k)) && !this.trm.has(k); }
  get a() { return Math.max(0, this.atk + this.tatk); }
  get damaged() { return this.hp < this.maxhp; }
  _copy() { const u = Object.create(Unit.prototype); Object.assign(u, this);
    u.kw = new Set(this.kw); u.tkw = new Set(this.tkw); u.trm = new Set(this.trm); u.tags = new Set(this.tags); return u; }
}

// ================================================================ bosses (bosses.py)
const BOSSES = {
  mayor: { name: 'The Night Mayor', atk: 3, hp: 8, act: 'Curfew: Start of each round: the player with more Followers on the board loses 1 Faith.', reward: '+2 Devotion and +2 Faith next round.' },
  ferry: { name: 'The Ferryman', atk: 2, hp: 9, act: 'Toll: End of each round: the weakest Follower in the Centre lane takes 1 damage.', reward: '+1 Devotion and a 2/2 Shade chip in your empty Centre square.' },
  teller: { name: 'Madame Moira', atk: 2, hp: 8, act: 'Ill Omen: Start of each round: the player with more Devotion is cursed. Their Blessings cost 1 more this round.', reward: '+2 Devotion and draw 2.' },
  debt: { name: 'The Debt Collector', atk: 4, hp: 7, act: 'Collections: End of each round: the player with fewer Followers in the Centre lane takes 1 damage to their God (no one on a tie).', reward: '+3 Devotion.' },
  singer: { name: 'The Torch Singer', atk: 3, hp: 7, act: 'Lullaby: Start of each clash: the highest-Attack Follower in the Left or Right lane gets -2 Attack for that clash.', reward: '+2 Devotion and draw 1.' },
};
const KINDS = Object.keys(BOSSES);
const BK = { FORCE: null, ARRIVE: null, CENTRE_ONLY: true, SINGER_MODE: 'flank', DEBT_MODE: 'fewer', FERRY_DMG: 1, SINGER_REWARD: 'draw', SINGER_HIT: 2 };

// ================================================================ game
const DEPLOY = {}, START_CLASH = {}, SPELL = {}, BLESS = {};
const SB = { SMART: { 0: false, 1: false } };   // smart bot seats

class Game {
  constructor(g0, g1, seed, opts) {
    this.r = new PyRandom(seed);
    this.gods = [g0, g1]; this.round = 0; this.first = (opts && opts.first) || 0;
    this.board = [0, 1].map(() => LANES.map(() => [null, null]));
    this.shrine = [[K.SHRINE_HP, K.SHRINE_HP, K.SHRINE_HP], [K.SHRINE_HP, K.SHRINE_HP, K.SHRINE_HP]]; this.godhp = [K.GOD_HP, K.GOD_HP];
    this.faith = [0, 0]; this.maxfaith = [0, 0]; this.faith_next = [0, 0];
    this.dev = K.START_DEV.slice(); this.asc = [false, false];
    this.bl = [0, 1].map(q => GODS[this.gods[q]].blessings.slice());
    if (K.THREE_BLESS) this.bl = this.bl.map(x => x.length === 4 ? x.filter((b, i) => i !== 2) : x);
    this.charges = [0, 0]; this.deck = []; this.hand = [[], []]; this.pathn = [0, 0]; this.noalt = (opts && opts.noalt) || [false, false];
    for (const p of [0, 1]) {
      const sw = opts && opts.alts && opts.alts[p] ? opts.alts[p] : null;   // the B sides this player chose to bring
      const sp = opts && opts.swap && opts.swap[p] ? opts.swap[p] : null;   // {base name: card to bring instead} (B side or Path card)
      const cards = []; let pathn = 0;
      for (const c of GODS[this.gods[p]].cards) { let cc = sw && sw.includes(c.name) && ALT[c.name] ? ALT[c.name] : c;
        if (sp && sp[c.name] && CARD[sp[c.name]] && (CARD[sp[c.name]].alt_of === c.name || CARD[sp[c.name]].swap_for === c.name)) cc = CARD[sp[c.name]];
        const n = c.copies === undefined ? 2 : c.copies; if (cc.path) pathn += 1; for (let i = 0; i < n; i++) cards.push(cc); }
      this.pathn[p] = pathn;
      this.r.shuffle(cards); this.deck.push(cards);
      for (let i = 0; i < 5; i++) this.hand[p].push(this.deck[p].pop());
    }
    this.fd = [[null, null, null], [null, null, null]]; this.fallen = [[], []]; this.neutral = [null, null, null];
    this.boss_ready = K.BOSS_FROM; this.lane_flags = [0, 1].map(() => LANES.map(() => new Set()));
    this.brand = [[0, 0, 0], [0, 0, 0]]; this.fenrir = [[0, 0, 0], [0, 0, 0]]; this.flags = [new Set(), new Set()];
    this.killdev = [0, 0]; this.smite_discount = [0, 0]; this.smite_bonus = [0, 0];
    this.winner = null; this.stats = { divine: [0, 0], blessings: [0, 0], combines: [0, 0] }; this.lastdance = [];
    this._gate = false; this.fatigue = [0, 0]; this.gambits = [0, 0];
    this._order = null; this._acted = []; this._skipbless = false; this._focus = null; this._nospells = null; this._smart_off = false;
    this._ev = null; this._quiet = false;
    // bosses.py
    this.boss_kind = BK.FORCE || this.r.choice(KINDS); this.bless_tax = [0, 0]; this.boss_stats = { kills: [0, 0], acts: 0 };
    if (BK.ARRIVE) this.boss_ready = BK.ARRIVE;
  }
  order() { return this.round % 2 === 1 ? [this.first, 1 - this.first] : [1 - this.first, this.first]; }

  // deep copy (copy.deepcopy): units keep their identity inside the copy; card dicts are shared (never mutated)
  copy() {
    const m = new Map(); const U = u => { if (!u) return u; let c = m.get(u); if (!c) { c = u._copy(); m.set(u, c); } return c; };
    const g = Object.create(Game.prototype); Object.assign(g, this);
    g.r = this.r.clone();
    g.board = this.board.map(side => side.map(lane => lane.map(U)));
    g.shrine = this.shrine.map(x => x.slice()); g.godhp = this.godhp.slice(); g.faith = this.faith.slice(); g.maxfaith = this.maxfaith.slice();
    g.faith_next = this.faith_next.slice(); g.dev = this.dev.slice(); g.asc = this.asc.slice(); g.bl = this.bl.map(x => x.slice());
    g.charges = this.charges.slice(); g.blr = this.blr ? this.blr.map(o => Object.assign({}, o)) : [{}, {}]; g.deck = this.deck.map(x => x.slice()); g.hand = this.hand.map(x => x.slice());
    g.fd = this.fd.map(x => x.map(f => f ? { card: f.card, age: f.age } : null)); g.fallen = this.fallen.map(x => x.map(U));
    g.neutral = this.neutral.map(n => n ? Object.assign({}, n) : null); g.lane_flags = this.lane_flags.map(x => x.map(s => new Set(s)));
    g.brand = this.brand.map(x => x.slice()); g.fenrir = this.fenrir.map(x => x.slice()); g.flags = this.flags.map(s => new Set(s));
    g.killdev = this.killdev.slice(); g.smite_discount = this.smite_discount.slice(); g.smite_bonus = this.smite_bonus.slice();
    g.stats = { divine: this.stats.divine.slice(), blessings: this.stats.blessings.slice(), combines: this.stats.combines.slice() };
    g.lastdance = this.lastdance.map(([u, p, l]) => [U(u), p, l]); g.fatigue = this.fatigue.slice(); g.gambits = this.gambits.slice();
    g._order = this._order ? this._order.slice() : null; g._acted = this._acted.slice(); g._focus = this._focus ? this._focus.slice() : null;
    g.bless_tax = this.bless_tax.slice(); g.boss_stats = { kills: this.boss_stats.kills.slice(), acts: this.boss_stats.acts };
    g._ev = this._ev ? this._ev.slice() : this._ev;
    if (this.smart_log) g.smart_log = this.smart_log.map(x => x.slice());
    return g;
  }

  // ---------- helpers
  god(p) { return this.gods[p]; }
  units(p, l) { const out = []; const ls = l === undefined || l === null ? LANES : [l];
    for (const x of ls) for (const u of this.board[p][x]) if (u) out.push(u); return out; }
  front(p, l) { return this.board[p][l][0]; }
  back(p, l) { return this.board[p][l][1]; }
  put(u, p, l, s) { this.board[p][l][s] = u; u.p = p; u.l = l; u.s = s; }
  remove(u) { if (this.board[u.p][u.l][u.s] === u) this.board[u.p][u.l][u.s] = null; }
  open_slots(p, lanes = LANES) { const out = []; for (const l of lanes) for (const s of [0, 1]) if (this.board[p][l][s] === null) out.push([l, s]); return out; }
  gain_dev(p, n) { this.dev[p] = Math.min(7, this.dev[p] + n); }
  draw(p, n = 1) { for (let i = 0; i < n; i++) { if (this.hand[p].length >= 5) continue; if (this.deck[p].length) this.hand[p].push(this.deck[p].pop()); } }
  once(p, key) {
    if (key === 'pour') { const n = countPrefix(this.flags[p], 'pour'); if (n >= 2) return false; this.flags[p].add('pour' + n); return true; }
    if (this.flags[p].has(key)) return false; this.flags[p].add(key); return true;
  }

  // ---------- damage, death, shrines
  damage(u, n, src, by, killer = null) {
    if (u === null || u === undefined || !u.alive || n <= 0) return 0;
    if (K.HECATE_GATE && src !== 'combat' && by !== null && by !== undefined && by !== u.p && this.god(by) === 'Hecate') this._gate = true;
    if (src === 'smite') {
      if (u.nosmite) return 0;
      if (u.s === 1 && this.units(u.p, u.l).some(x => x.name === 'Lawspeaker of the Thing')) n -= 1;
      n += by !== u.p ? this.smite_bonus[by] : 0;
      if (by !== u.p && this.god(by) === 'Hecate') n += K.HECATE_SMITE_DMG;
    }
    if (n <= 0) return 0;
    if (u.shield) { n -= Math.min(3, n); u.shield = false; if (n <= 0) return 0; }
    u.hp -= n;
    if (src === 'smite' && by !== null && by !== undefined && by !== u.p && this.god(by) === 'Shango' && this.once(by, 'bata')) this.gain_dev(by, 1);
    if (u.hp <= 0) this.kill(u, by, killer);
    this._gate = false;
    return n;
  }
  kill(u, by, killer = null) {
    if (!u.alive) return;
    u.alive = false; const was_front = u.s === 0, p = u.p, l = u.l;
    this.remove(u);
    const gated = !!this._gate; this._gate = false;
    if (!u.clone && !gated) this.fallen[p].push(u);
    if (!gated) fire(this, u, 'death', p, l);
    for (const a of this.units(p, l)) fire(this, a, 'ally_death', p, l);
    const byE = by !== null && by !== undefined && by !== p;
    if (killer && killer.alive && byE) fire(this, killer, 'kill', killer.p, killer.l);
    if (byE) {
      if (this.killdev[by] < 3) {
        this.gain_dev(by, 1); this.killdev[by] += 1;
        if (killer && killer.has('Devout') && this.killdev[by] < 3) { this.gain_dev(by, 1); this.killdev[by] += 1; }
      }
      if (this.god(by) === 'Sekhmet' && u.predmg && this.once(by, 'bloodlust')) this.gain_dev(by, 1);
      if (killer && killer.tags.has('hermes_moved') && this.once(by, 'haste')) this.gain_dev(by, 1);
      if (killer && killer.name === 'Peltast Skirmisher' && killer.alive) {
        const m = this.best_move(killer, this.adj(killer.l), [0, 1]); if (m) this.move(killer, m[1], m[2]);
      }
    }
    if (this.god(p) === 'Týr' && was_front) {
      if (this.once(p, 'boundhand')) this.gain_dev(p, 1);
      const b = this.back(p, l); if (b) { b.hp += 1; b.maxhp += 1; b.atk += K.TYR_ATK; }
    }
    if (u.name === 'Oath-Sworn Thrall' && was_front) { const b = this.back(p, l); if (b) { b.atk += 1; b.hp += 1; b.maxhp += 1; } }
    if (u.name === 'Graveyard Digger' && !gated && K.DIGGER_DEV) this.gain_dev(p, 1);
    for (const x of this.units(p, l)) if (x.name === 'Víðarr, the Silent') x.atk += 2;
    if (u.name === 'Koschei the Deathless' && u.card && !u.card._returned && this.hand[p].length < 5) { const c = Object.assign({}, u.card, { _returned: true }); this.hand[p].push(c); }
    if (killer && killer.name === 'Lioness of the Burning Sands' && u.predmg) { killer.atk += 1; killer.hp += 1; killer.maxhp += 1; }
    if (u.tags.has('vevé')) this.damage(this.front(1 - p, l), 2, 'effect', p);
    if (was_front && this.lane_flags[p][l].has('lastdance')) { this.lane_flags[p][l].delete('lastdance'); this.lastdance.push([u, p, l]); }
  }
  hit_shrine(t, l, n, by, src_unit = null) {
    if (n <= 0) return;
    if (src_unit && src_unit.has('Ranged')) {
      if (this.god(by) === 'Hou Yi') {
        n += K.HOU_SHRINE;
        if (!this.flags[by].has('houyi2')) { if (this.flags[by].has('houyi1')) this.flags[by].add('houyi2'); else this.flags[by].add('houyi1'); this.gain_dev(by, 1); }
      }
      if (src_unit.name === 'Jade Siege Crossbow') n *= 2;
      if (src_unit.name === 'Feng Meng, the Apprentice') this.draw(by);
      if (src_unit.name === 'Sentinel of the Moon Palace') for (const x of this.units(t, l).slice()) this.damage(x, 1, 'effect', by);
    }
    if (src_unit && src_unit.tags.has('stolenfire')) this.faith_next[t] -= 1;
    if (this.shrine[t][l] > 0) {
      const before = this.shrine[t][l]; this.shrine[t][l] = Math.max(0, before - n);
      if (before > 0 && this.shrine[t][l] === 0 && this.flags[by].has('ninthsun')) this.faith_next[by] += 2;
    } else this.godhp[t] -= n;
  }
  god_damage(t, n) { this.godhp[t] -= n; }

  // ---------- summon / revive
  make(card, p) { const u = new Unit(card.name, card.faith, card.atk, card.hp, card.keywords, p); u.card = card;
    if (K.HOU_RANGED_HP && card.keywords.includes('Ranged') && this.god(p) === 'Hou Yi') { u.hp += K.HOU_RANGED_HP; u.maxhp += K.HOU_RANGED_HP; } return u; }
  summon(p, l, s, u) { u.deploy_round = this.round; this.put(u, p, l, s);
    if (this.god(p) === 'Sun Wukong' && u.clone && this.once(p, '72')) this.gain_dev(p, 1); return u; }
  cloneUnit(p, lanes = LANES, big = false) {
    const sl = this.open_slots(p, lanes); if (!sl.length) return null;
    const [l, s] = sl[0]; const u = new Unit('Hair Clone', 0, K.CLONE_A + (big ? 1 : 0), K.CLONE_H + (big ? 1 : 0), ['Quick'], p); u.clone = true;
    return this.summon(p, l, s, u);
  }
  revive(p, unit, l = null, atk = 1, hp = 1, keep_kw = true) {
    const sl = this.open_slots(p, l !== null ? [l] : LANES); if (!sl.length) return null;
    const [tl, ts] = sl[0]; const kw = keep_kw ? [...unit.kw].filter(k => k !== 'Veiled') : [];
    const u = new Unit(unit.name, unit.cost, atk, hp, kw, p); this.summon(p, tl, ts, u);
    if (this.god(p) === 'Baron Samedi' && this.once(p, 'toll')) this.gain_dev(p, 1);
    return u;
  }
  moved_into(p, l) {
    for (const u of this.units(p, l)) if (u.name === 'Taniwha Vanguard') { u.atk += 1; u.hp += 1; u.maxhp += 1; }
    if (this.god(p) === 'Māui') { const n = countPrefix(this.flags[p], 'feat'); if (n < K.FEAT_CAP) { this.flags[p].add('feat' + n); this.gain_dev(p, 1); } }
  }
  move(u, l, s) { this.remove(u); this.put(u, u.p, l, s); this.moved_into(u.p, l); }

  // ---------- positioning
  lane_value(u, l) {
    const e = 1 - u.p, ef = this.front(e, l), eb = this.back(e, l);
    if (this.neutral[l] && this.neutral[l].hp > 0) return 1;
    if (!ef && !eb) return 6 + u.a * 2 + (6 - this.shrine[e][l]);
    const t = ef || eb;
    return this.eff_hp(t) <= u.a ? 3 + u.a : u.a - t.a * 0.5;
  }
  best_move(u, lanes, slot_pref = [0, 1]) {
    let best = null;
    for (const l of lanes) { if (l === u.l) continue;
      for (const s of slot_pref) if (this.board[u.p][l][s] === null && (s === 0 || u.has('Ranged'))) {
        const v = this.lane_value(u, l); if (best === null || v > best[0]) best = [v, l, s]; break; } }
    const cur = (u.s === 0 || u.has('Ranged')) ? this.lane_value(u, u.l) : -1;
    return best && best[0] > cur + 1 ? best : null;
  }
  adj(l) { return [l - 1, l + 1].filter(x => x >= 0 && x <= 2); }

  // ---------- targeting
  eff_hp(u) { return u.hp + (u.shield ? 3 : 0); }
  pick_enemy(p, n, lanes = LANES, front_only = false, prefer_damaged = false) {
    const cand = this.units(1 - p).filter(u => lanes.includes(u.l) && (!front_only || u.s === 0));
    if (!cand.length) return null;
    const kill = cand.filter(u => this.eff_hp(u) <= n);
    if (kill.length) return maxBy(kill, u => [u.a, u.cost]);
    if (prefer_damaged) { const dm = cand.filter(u => u.damaged); if (dm.length) return maxBy(dm, u => u.a); }
    return maxBy(cand, u => [u.a, -u.hp]);
  }
  pick_ally(p, lanes = LANES, ranged = false) {
    const cand = this.units(p).filter(u => lanes.includes(u.l) && (!ranged || u.has('Ranged')));
    if (!cand.length) return null;
    const fr = cand.filter(u => u.s === 0 || u.has('Ranged'));
    return maxBy(fr.length ? fr : cand, u => [u.a + u.hp, u.cost]);
  }
  busiest_lane(p, enemy = false) { const side = enemy ? 1 - p : p;
    return maxBy(LANES, l => [sum(this.units(side, l), u => u.a + u.hp), -this.shrine[1 - p][l]]); }
  most_damaged(p, lanes = LANES) { const c = this.units(p).filter(u => lanes.includes(u.l) && u.damaged); return c.length ? maxBy(c, u => u.maxhp - u.hp) : null; }

  // ================================================================ round
  play(max_rounds = 25) {
    while (this.winner === null && this.round < max_rounds) {
      this.round += 1; this.start_round();
      const order = this.order(); this._order = order; this._acted = [];
      for (const p of order) { this.bot_turn(p); this._acted.push(p); }
      if (K.LW_SIM && this.winner === null) for (const p of order) { const m = K.LW_SIM[p]; if (m === 'smart') last_word(this, p); else if (m === 'crude') crude_last_word(this, p); }
      this.clash(order); this.end_round();
    }
    return this.winner;
  }
  start_round() {
    this._start_round_base();
    // bosses.py
    let nb = this.neutral[1];
    if (nb && nb.boss && !('kind' in nb)) { const s = Object.assign({}, BOSSES[this.boss_kind]); nb.kind = this.boss_kind; nb.atk = s.atk; nb.hp = s.hp; }
    this.bless_tax = [0, 0];
    nb = boss_up(this); if (!nb) return;
    const k = nb.kind;
    if (k === 'mayor') { const n = [0, 1].map(p => this.units(p).length);
      if (n[0] !== n[1]) { const p = n[0] > n[1] ? 0 : 1; this.faith[p] = Math.max(0, this.faith[p] - 1); this.boss_stats.acts += 1; } }
    else if (k === 'teller') { if (this.dev[0] !== this.dev[1]) { const p = this.dev[0] > this.dev[1] ? 0 : 1; this.bless_tax[p] = 1; this.boss_stats.acts += 1; } }
  }
  _start_round_base() {
    for (const p of [0, 1]) {
      this.flags[p] = new Set(); this.killdev[p] = 0; this.smite_discount[p] = 0; this.smite_bonus[p] = 0;
      this.lane_flags[p] = LANES.map(() => new Set());
      this.maxfaith[p] = Math.min(8, this.round + K.FAITH_START_BONUS);
      this.faith[p] = Math.max(0, this.maxfaith[p] + this.faith_next[p]); this.faith_next[p] = 0;
      if (K.CATCHUP && this.hand[p].length <= K.CATCHUP_AT && this.deck[p].length > 1) this.hand[p].push(this.deck[p].pop());   // 2 or fewer cards: draw an extra one
      if (this.hand[p].length < 5) {
        if (this.deck[p].length) this.hand[p].push(this.deck[p].pop());
        else { this.fatigue[p] += 1; this.god_damage(p, this.fatigue[p]); }
      }
      for (const u of this.units(p)) {
        if (u.name === 'Ame-no-Uzume, Dawn Dancer') for (const x of this.units(p)) this.heal(p, x, 1, false);
        if (u.name === 'Sun Priestess') { const o = this.units(p, u.l).filter(x => x !== u && x.damaged); if (o.length) this.heal(p, o[0], 1, false); }
      }
    }
    for (const l of LANES) if (this.neutral[l] === null) {
      if (l === 1 && this.round >= this.boss_ready) this.neutral[l] = { atk: K.BOSS_ATK, hp: K.BOSS_HP, boss: true, bounty: 'boss' };
      else if (K.CREEPS && this.round >= 3 && this.r.random() < 0.3) this.neutral[l] = { atk: 1, hp: 3, boss: false, bounty: this.r.choice(['dev2', 'draw', 'plus', 'faith']) };
    }
    this.check();
  }
  heal(p, u, n, boon = true) { if (!u || n <= 0) return 0; const h = Math.min(n, u.maxhp - u.hp); u.hp += h; if (boon && h > 0) this.boon_heal_trigger(p); return h; }
  boon_heal_trigger(p) { const g = this.god(p);
    if (g === 'Amaterasu') { const n = countPrefix(this.flags[p], 'ama'); if (n < 2) { this.flags[p].add('ama' + n); this.gain_dev(p, 1); } }
    if (g === 'Dionysus' && this.once(p, 'pour')) this.gain_dev(p, 1); }
  shieldUnit(p, u, boon = true) { if (!u) return; u.shield = true; if (boon) this.boon_heal_trigger(p); }
  end_round() {
    const nb = boss_up(this);
    if (nb && this.winner === null) {
      const k = nb.kind;
      if (k === 'ferry') {
        const us = []; for (const p of [0, 1]) for (const u of (BK.CENTRE_ONLY ? this.units(p, 1) : this.units(p))) us.push(u);
        if (us.length) { const lo = Math.min(...us.map(u => u.hp)); const u = this.r.choice(us.filter(x => x.hp === lo)); this.damage(u, BK.FERRY_DMG, 'effect', null); this.boss_stats.acts += 1; }
      } else if (k === 'debt') {
        if (BK.DEBT_MODE === 'fewer') { const n = [0, 1].map(p => this.units(p, 1).length);
          if (n[0] !== n[1]) { const p = n[0] < n[1] ? 0 : 1; this.god_damage(p, 1); this.boss_stats.acts += 1; } }
        else for (const p of [0, 1]) if (!this.units(p, 1).length) { this.god_damage(p, 1); this.boss_stats.acts += 1; }
      }
    }
    for (const p of [0, 1]) {
      for (const u of this.units(p)) { u.tatk = 0; u.thp = 0; u.tkw = new Set(); u.trm = new Set(); u.nosmite = false;
        u.tags.delete('eagle'); u.tags.delete('stolenfire'); u.tags.delete('hermes_moved'); if (u.stun > 0) u.stun -= 1; }
      for (const l of LANES) { if (this.fenrir[p][l] > 0) this.fenrir[p][l] -= 1;
        const f = this.fd[p][l]; if (f !== null) { f.age += 1; if (f.age > 3) this.fd[p][l] = null; } }
    }
    this.check();
  }
  check() {
    if (this.winner !== null) return;
    const dead = [0, 1].filter(p => this.godhp[p] <= 0 || (K.WIN_SHRINES && this.shrine[p].filter(h => h <= 0).length >= K.WIN_SHRINES));
    if (dead.length === 2) this.winner = this.godhp[0] > this.godhp[1] ? 0 : this.godhp[1] > this.godhp[0] ? 1 : this.r.choice([0, 1]);
    else if (dead.length) this.winner = 1 - dead[0];
  }

  // ================================================================ bot
  cost(p, c) { let f = c.faith; if (c.type === 'Smite') f = Math.max(0, f - this.smite_discount[p]); return f; }
  bot_turn(p) {
    if (SB.SMART[p] && !this._smart_off) return smart_turn(this, p);
    this.ascend(p);
    if (K.OFFER_AUTO) {
      if (K.BANK && K.BANK_SIDES.includes(p) && this.round >= 4 && this.dev[p] < 7 && this.dev[p] + Math.floor(this.faith[p] / K.GAMBIT_RATE) >= 7) {
        this.bot_blessing(p); this.gain_dev(p, Math.floor(this.faith[p] / K.GAMBIT_RATE)); this.faith[p] = 0;
        if (K.GAMBIT_COST) this.god_damage(p, K.GAMBIT_COST); this.gambits[p] += 1; return;
      }
      this._bot_turn(p);
      this.gain_dev(p, Math.min(K.OFFER_CAP, Math.floor(this.faith[p] / 2))); this.faith[p] = 0; return;
    }
    this._bot_turn(p);
    if (K.OFFERING && this.faith[p] >= 2 && this.once(p, 'offer')) { this.faith[p] -= 2; this.gain_dev(p, 1); }
  }
  _bot_turn(p) {
    this.bot_blessing(p);
    let progress = true;
    while (progress) {
      progress = false;
      const hand = sortBy(this.hand[p], c => [c.type !== 'Follower' ? 1 : 0, -c.faith]);
      for (const c of hand) {
        if (this.cost(p, c) > this.faith[p]) {
          if (!(c.type === 'Follower' && this.cost(p, c) - 1 <= this.faith[p] && this.combine_target(p, c))) continue;
        }
        if (c.type === 'Follower') { if (this.deploy(p, c)) { progress = true; break; } }
        else if (c.untargeted) { remove1(this.hand[p], c); this.faith[p] -= this.cost(p, c); this.cast(p, null, c); progress = true; break; }
        else { const l = this.spell_lane(p, c);
          if (l !== null) { remove1(this.hand[p], c); this.faith[p] -= this.cost(p, c); if (c.type === 'Boon' && K.INSTANT_BOONS) this.cast(p, l, c); else this.fd[p][l] = { card: c, age: 0 }; progress = true; break; } }
      }
    }
  }
  combine_target(p, c) {
    if (!K.COMBINE) return null;
    const t = this.units(p).filter(u => u.survived && !u.combined && !u.clone && u.cost < c.faith)
      .concat(this.units(p).filter(u => u.clone && u.survived && !u.combined));
    return t.length ? minBy(t, u => u.a + u.hp) : null;
  }
  lane_score(p, l) {
    const v = sum(this.units(1 - p, l), u => u.a) * 2 + (6 - this.shrine[p][l]) + (3 - this.shrine[1 - p][l] / 2) + (this.neutral[l] ? 2 : 0);
    const f = this._focus; return f && f[0] === p && f[1] === l ? v + 6 : v;
  }
  deploy(p, c) {
    const ranged = c.keywords.includes('Ranged');
    const lanes = sortBy(LANES, l => -this.lane_score(p, l));
    let choice = null;
    for (const l of lanes) {
      if (ranged && this.board[p][l][0] && !this.board[p][l][1]) { choice = [l, 1]; break; }
      if (!this.board[p][l][0]) { choice = [l, 0]; break; }
    }
    if (choice === null) for (const l of lanes) if (!this.board[p][l][1]) { choice = [l, 1]; break; }
    const tgt = this.combine_target(p, c); const full_cost = this.cost(p, c);
    const use_combine = tgt !== null && (choice === null || full_cost > this.faith[p] || tgt.clone || this.god(p) === 'Sun Wukong');
    if (use_combine) {
      const cost = full_cost - 1; if (cost > this.faith[p]) return false;
      this.faith[p] -= cost; remove1(this.hand[p], c);
      const l = tgt.l, s = tgt.s; this.remove(tgt); tgt.alive = false;
      const u = this.make(c, p); u.atk += 1; u.hp += 1; u.maxhp += 1; u.combined = true;
      for (const k of [...tgt.kw].slice(0, 2)) u.kw.add(k);
      if (u.kw.has('Shield') && !u.shield) u.shield = true;
      this.summon(p, l, s, u); this.stats.combines[p] += 1;
      if (this.god(p) === 'Sun Wukong' && this.once(p, '72')) this.gain_dev(p, 1);
      this.on_deploy(p, u, c); return true;
    }
    if (choice === null || full_cost > this.faith[p]) return false;
    this.faith[p] -= full_cost; remove1(this.hand[p], c);
    const u = this.make(c, p); this.summon(p, choice[0], choice[1], u); this.on_deploy(p, u, c);
    return true;
  }
  spell_lane(p, c) {
    if (this._nospells === p) return null;
    const f = this._focus;
    if (f && f[0] === p && (c.type === 'Boon' || c.type === 'Smite')) {
      const l = f[1];
      if (((c.type === 'Smite' && !this.fd[p][l] && this.units(E(p), l).length) || (c.type === 'Boon' && (K.INSTANT_BOONS || !this.fd[p][l]) && this.units(p, l).length))) return l;
    }
    const free = LANES.filter(l => this.fd[p][l] === null);
    if (!free.length) return null;
    if (c.type === 'Boon') { const ok = free.filter(l => this.units(p, l).length); return ok.length ? maxBy(ok, l => sum(this.units(p, l), u => u.a + u.hp)) : null; }
    const name = c.name;
    if (name === 'Sticky Snare') { let ok = free.filter(l => !this.units(1 - p, l).length); if (!ok.length) ok = free; return maxBy(ok, l => this.lane_score(p, l)); }
    if (['Snared Current', 'Kāhu Reversal', "Tezcatlipoca's Mirror", 'Fiery Golden Eyes'].includes(name)) {
      const ok = free.filter(l => this.units(p, l).length); return ok.length ? maxBy(ok, l => this.lane_score(p, l)) : null; }
    const ok = free.filter(l => this.units(1 - p, l).length);
    return ok.length ? maxBy(ok, l => sum(this.units(1 - p, l), u => u.a)) : null;
  }
  ascend(p) {
    if (!K.ASCENSION || this.asc[p] || this.dev[p] < K.ASC_AT) return;
    this.asc[p] = true;
    const g = GODS[this.god(p)], alt = g.ascension;
    if (alt) { let pol = Array.isArray(K.ASC_POLICY) ? K.ASC_POLICY[p] : K.ASC_POLICY;
      if (pol === 'auto') pol = this.pathn[p] >= 3 ? 'alt' : 'core';
      if (this.noalt[p]) pol = 'core';
      if (pol === 'alt') this.bl[p][1] = alt; }
    if (K.ASC_FREE_CAST) { const b = this.bl[p][1]; if (truthy(BLESS[b.name](this, p))) this.stats.blessings[p] += 1; }
  }
  bot_blessing(p) {
    if (this._skipbless) return;
    if (K.THREE_BLESS) return this.bot_blessing3(p);
    const B = this.bl[p], d = this.dev[p]; let order = [];
    if (this.round >= 5 && d >= 7) order = [B[3]];
    else if (d >= 6 && this.round < 5) order = [B[2], B[1], B[0]];
    else if (this.round >= 12 && d >= 4) order = [B[2], B[1]];
    else if (d >= 2 && this.round <= 2) order = [B[0]];
    for (const b of order) if (b.cost <= this.dev[p] && truthy(BLESS[b.name](this, p))) {
      this.dev[p] -= b.cost; this.stats.blessings[p] += 1; if (b.divine) this.stats.divine[p] += 1; return; }
  }
  bot_blessing3(p) {   // bosses.py wrapper (Madame Moira's tax) around sim.bot_blessing3
    const t = this.bless_tax[p];
    if (!t) return this._bot_blessing3(p);
    if (this.dev[p] < t) return;
    const before = this.dev[p]; this.dev[p] -= t;
    this._bot_blessing3(p);
    if (this.dev[p] === before - t) this.dev[p] += t;
  }
  _bot_blessing3(p) {
    const B = this.bl[p], small = B.filter(b => !b.divine), div = B.find(b => b.divine);
    const dc = Math.max(K.DIV_MIN, div.cost - this.charges[p]);
    if (this.round >= 5 && this.dev[p] >= dc) {
      if (truthy(BLESS[div.name](this, p))) { this.dev[p] -= dc; this.stats.blessings[p] += 1; this.stats.divine[p] += 1; this.charges[p] = K.DIV_RESET ? 0 : this.charges[p]; return; }
    }
    if (K.SAVE_GAP && this.round >= 4 && dc - this.dev[p] <= K.SAVE_GAP) return;
    for (const b of sortBy(small, b => -b.cost)) if (b.cost <= this.dev[p] && truthy(BLESS[b.name](this, p))) {
      this.dev[p] -= b.cost; this.stats.blessings[p] += 1; if (K.DIV_CHARGE) this.charges[p] += 1; return; }
  }
  on_deploy(p, u, c) {
    const f = DEPLOY[u.name];
    if (f && !u.veiled) f(this, p, u);
    if (!u.veiled) fire(this, u, 'deploy', p, u.l);
    if (u.name === 'Flower-Fruit Scout' && this.units(p).some(x => x.l !== u.l)) u.kw.add('Quick');
  }
  cast(p, l, c) {
    let f = SPELL[c.name];
    if (!f && c.fx) f = spell_fx(c);
    if (c.type === 'Boon' || c.type === 'Smite') {
      const ev = c.type === 'Boon' ? 'cast_boon' : 'cast_smite';
      for (const u of (l !== null ? this.units(p, l) : this.units(p)).slice()) fire(this, u, ev, p, u.l);
    }
    if (c.type === 'Boon') {
      if (this.god(p) === 'Dionysus' && this.once(p, 'pour')) this.gain_dev(p, 1);
      if (this.god(p) === 'Quetzalcoatl' && l !== null && this.once(p, 'wind')) {
        for (const u of this.units(p, l)) { u.tatk += 1; u.hp += K.QUETZ_HP; u.maxhp += K.QUETZ_HP; }
        if (this.round >= K.QUETZ_DEV_FROM) this.gain_dev(p, 1);
      }
      if (l !== null) for (const u of this.units(p, l)) {
        if (u.name === 'Eagle Initiate') this.heal(p, u, 2, false);
        if (u.name === 'Serpent of the Fifth Sun') { u.atk += 1; u.hp += 1; u.maxhp += 1; }
        if (u.name === 'Xolotl, the Evening Star') this.damage(this.front(1 - p, l), 2, 'effect', p);
      }
    }
    return f ? f(this, p, l) : false;
  }

  // ================================================================ clash
  clash(order) {
    // bosses.py: the Torch Singer
    const nb = boss_up(this);
    if (nb && nb.kind === 'singer' && BK.SINGER_MODE === 'leader') {
      if (this.godhp[0] !== this.godhp[1]) { const p = this.godhp[0] > this.godhp[1] ? 0 : 1; for (const u of this.units(p)) u.tatk -= 1; this.boss_stats.acts += 1; }
    } else if (nb && nb.kind === 'singer') {
      const pool = BK.SINGER_MODE === 'centre' ? (p => this.units(p, 1)) : (p => this.units(p).filter(x => x.l !== 1));
      const us = []; for (const p of [0, 1]) for (const u of pool(p)) if (u.a > 0 && !u.stun) us.push(u);
      if (us.length) { const top = Math.max(...us.map(u => u.a)); const u = this.r.choice(us.filter(x => x.a === top)); this.boss_stats.acts += 1;
        if (BK.SINGER_HIT === 'stun') u.stun = Math.max(u.stun, 1); else u.tatk -= BK.SINGER_HIT; }
    }
    this._clash(order);
  }
  _clash(order) {
    for (const p of [0, 1]) if (this.god(p) === 'Hermes') {
      const opts = []; for (const u of this.units(p)) { const m = this.best_move(u, this.adj(u.l), [0]); if (m) opts.push([m, u]); }
      if (opts.length) { const [m, u] = maxBy(opts, x => x[0][0]); this.move(u, m[1], m[2]); u.tatk += K.HERMES_ATK; u.tkw.add('Quick'); u.tags.add('hermes_moved'); }
    }
    for (const l of LANES) { this.lane_clash(l, order); this.check(); if (this.winner !== null) return; }
    for (const [u, p, l] of this.lastdance) if (this.board[p][l][0] === null) {
      const n = new Unit(u.name, u.cost, u.atk, 2, u.kw, p); this.summon(p, l, 0, n);
      if (this.god(p) === 'Baron Samedi' && this.once(p, 'toll')) this.gain_dev(p, 1);
    }
    this.lastdance = [];
    for (const p of [0, 1]) for (const u of this.units(p)) {
      fire(this, u, 'survive', p, u.l);
      if (!u.survived && u.deploy_round < this.round + 1) { u.survived = true; if (u.name === 'Stone-Born Avatar') this.cloneUnit(p, LANES.filter(x => x !== u.l)); }
      else if (u.name === 'Stone-Born Avatar') this.cloneUnit(p, LANES.filter(x => x !== u.l));
    }
    // Hair Clones are only hairs: the wind takes them once a clash is over, so they never clog your squares
    if (K.CLONE_FADE) for (const p of [0, 1]) for (const u of this.units(p).filter(x => x.clone)) { this.remove(u); u.alive = false; }
  }
  lane_clash(l, order) { return Game.hooks.lane_clash ? Game.hooks.lane_clash(this, l, order) : this._lane_clash(l, order); }
  _lane_clash(l, order) {
    for (const p of [0, 1]) for (const u of this.units(p, l)) u.predmg = u.damaged;
    for (const p of [0, 1]) if (this.brand[p][l] > 0) {
      this.brand[p][l] -= 1; for (const u of this.units(1 - p, l)) this.damage(u, 1, 'effect', p); this.hit_shrine(1 - p, l, 1, p); }
    for (const p of order) for (const u of this.units(p, l).slice()) { const f = START_CLASH[u.name]; if (f) f(this, p, u); fire(this, u, 'clash_start', p, l); }
    for (const p of order) for (const u of this.units(p, l).slice()) if (u.veiled) {
      u.veiled = false; this.facedown_flipped(p);
      const f = DEPLOY[u.name]; if (f) f(this, p, u);
      fire(this, u, 'deploy', p, l);
      if (u.name === '72-Forms Trickster') { const all = []; for (const q of [0, 1]) for (const x of this.units(q, l)) all.push(x.a);
        const m = all.length ? Math.max(...all) : u.atk; u.atk = Math.max(u.atk, m); }
    }
    const cards = { 0: this.fd[0][l], 1: this.fd[1][l] }, cancelled = { 0: false, 1: false };
    for (const p of order) {
      const f = cards[p]; if (!f || cancelled[p]) continue;
      const n = f.card.name, e = 1 - p, ef = cards[e];
      if (n === 'Snared Current' && ef && ef.card.type === 'Boon' && !cancelled[e]) { cancelled[e] = true; this.resolved(p, l, f); this.maui_cancel(p); }
      else if ((n === "Tezcatlipoca's Mirror" || n === 'Kāhu Reversal') && ef && ef.card.type === 'Smite' && !cancelled[e]) {
        cancelled[e] = true; this.damage(this.front(e, l), 2, 'smite', p); this.resolved(p, l, f); this.maui_cancel(p); }
      else if (n === 'Fiery Golden Eyes' && ef && !cancelled[e]) { cancelled[e] = true; this.damage(this.front(e, l), 2, 'smite', p); this.resolved(p, l, f); }
    }
    for (const p of [0, 1]) if (cards[p] && cancelled[p]) { this.facedown_flipped(p); this.fd[p][l] = null; cards[p] = null; }
    for (const p of [0, 1]) { const e = 1 - p;
      if (cards[e] && cards[e].card.type === 'Smite' && this.flags[p].has('nosmites')) { this.fd[e][l] = null; cards[e] = null; }
      if (cards[e] && cards[e].card.type === 'Boon' && this.flags[p].has('noboons')) { this.fd[e][l] = null; cards[e] = null; } }
    for (const typ of ['Boon', 'Smite']) for (const p of order) {
      const f = cards[p]; if (!f || f.card.type !== typ || this.fd[p][l] !== f) continue;
      const c = f.card;
      if (typ === 'Smite' && this.lane_flags[1 - p][l].has('flame')) { this.lane_flags[1 - p][l].delete('flame'); this.fd[p][l] = null; this.facedown_flipped(p); continue; }
      if (typ === 'Smite') {
        for (const u of this.units(p, l)) if (u.name === 'Lampad Invoker') this.damage(this.front(1 - p, l), 1, 'effect', p);
        for (const u of this.units(p)) if (u.name === 'Empusa, Night-Hunter') this.damage(this.front(1 - p, u.l), 2, 'effect', p);
      }
      const fired = this.cast(p, l, c);
      if (fired === false && typ === 'Smite' && (this.god(p) === 'Anansi' || LINGER.includes(c.name))) continue;
      this.facedown_flipped(p); this.resolved(p, l, f);
      if (typ === 'Smite' && LINGER.includes(c.name) && this.god(p) === 'Anansi') this.gain_dev(p, 1);
      else if (typ === 'Smite' && this.god(p) === 'Anansi' && f.age > 0) this.gain_dev(p, 1);
      if (typ === 'Smite' && this.god(p) === 'Hecate' && this.once(p, 'hecate')) {
        this.gain_dev(p, 1);
        for (const al of [l - 1, l + 1]) if (al >= 0 && al <= 2 && this.front(1 - p, al)) { this.damage(this.front(1 - p, al), 1, 'smite', p); break; }
      }
    }
    for (const quick of [true, false]) { this.strike(l, quick, order); this.check(); if (this.winner !== null) return; }
    for (const p of [0, 1]) for (const u of this.units(p, l).slice()) if (u.tags.has('bargain')) { u.tags.delete('bargain'); this.damage(u, 1, 'effect', null); }
  }
  resolved(p, l, f) { if (this.fd[p][l] === f) this.fd[p][l] = null; }
  maui_cancel(p) { if (this.god(p) === 'Māui') { const n = countPrefix(this.flags[p], 'feat'); if (n < K.FEAT_CAP) { this.flags[p].add('feat' + n); this.gain_dev(p, 1); } } }
  facedown_flipped(p) { for (const q of [0, 1]) if (this.god(q) === 'Baba Yaga' && this.once(q, 'bargain')) this.gain_dev(q, 1); }
  strike(l, quick, order) {
    const hits = []; const nb = this.neutral[l];
    for (const p of order) {
      if (this.fenrir[1 - p][l] > 0) continue;
      this.board[p][l].forEach((u, s) => {
        if (u === null || u.stun || u.a <= 0) return;
        if (u.has('Quick') !== quick) return;
        if (s === 1 && !u.has('Ranged')) return;
        if (nb && s === 0 && nb.hp > 0) { hits.push([p, u, 'neutral']); return; }
        const e = 1 - p; let tgt = this.front(e, l) || this.back(e, l);
        if (s === 1 && u.tags.has('eagle') && this.back(e, l)) tgt = this.back(e, l);
        hits.push([p, u, tgt ? tgt : 'shrine']);
      });
    }
    if (nb && !quick && nb.hp > 0) for (const p of [0, 1]) { const f = this.front(p, l); if (f) hits.push([null, nb, f]); }
    for (const [p, u, t] of hits) {
      if (p === null) { this.damage(t, u.atk, 'combat', null); continue; }
      let atk = u.a;
      if (K.RANGED_BACK_PENALTY && u.s === 1) atk = Math.max(0, atk - K.RANGED_BACK_PENALTY);
      if (t === 'neutral') { if (nb.hp <= 0) continue; nb.hp -= atk; if (nb.hp <= 0) this.bounty(p, u, nb, l); }
      else if (t === 'shrine') this.hit_shrine(1 - p, l, atk, p, u);
      else {
        if (!t.alive) continue;
        if (u.name === 'Khepri Marksman' && t.damaged) atk += 1;
        const pre = t.hp + (t.shield ? Math.min(3, atk) : 0);
        this.damage(t, atk, 'combat', p, u);
        if (u.has('Overwhelm') && atk > pre && !this.lane_flags[1 - p][l].has('holdline') && !this.units(1 - p, l).some(x => OW_BLOCKERS.has(x.name)))
          this.hit_shrine(1 - p, l, atk - pre, p, u);
      }
    }
  }
  bounty(p, u, nb, l) {
    if (nb.bounty !== 'boss') {   // sim.bounty for minor creeps
      this.neutral[l] = null; const b = nb.bounty;
      if (b === 'dev2') this.gain_dev(p, 2); else if (b === 'draw') this.draw(p);
      else if (b === 'plus') { u.atk += 1; u.hp += 1; u.maxhp += 1; } else if (b === 'faith') this.faith_next[p] += 1;
      return;
    }
    this.neutral[l] = null; this.boss_ready = this.round + K.BOSS_RESPAWN; this.boss_stats.kills[p] += 1;
    const k = nb.kind || 'mayor';
    if (k === 'mayor') { this.gain_dev(p, 2); this.faith_next[p] += 2; }
    else if (k === 'ferry') { this.gain_dev(p, 1); for (const s of [0, 1]) if (this.board[p][l][s] === null) { this.summon(p, l, s, new Unit('Shade', 0, 2, 2, [], p)); break; } }
    else if (k === 'teller') { this.gain_dev(p, 2); this.draw(p); this.draw(p); }
    else if (k === 'debt') this.gain_dev(p, 3);
    else if (k === 'singer') { this.gain_dev(p, 2); if (BK.SINGER_REWARD === 'draw') this.draw(p); else for (const x of this.units(p, l)) x.atk += 1; }
  }
}
Game.hooks = {};
function boss_up(g) { const nb = g.neutral[1]; return nb && nb.boss && nb.hp > 0 ? nb : null; }

// ================================================================ generic card effects ("fx")
function do_fx(g, p, l, f, u = null) {
  const d = f.do, n = f.n === undefined ? 1 : f.n, e = E(p);
  const L = l !== null ? l : (u ? u.l : 1);
  const A = f.a || 0, H = f.h || 0;
  if (d === 'dmg_front') g.damage(g.front(e, L) || g.back(e, L), n, u === null ? 'smite' : 'effect', p);
  else if (d === 'dmg_back') g.damage(g.back(e, L) || g.front(e, L), n, u === null ? 'smite' : 'effect', p);
  else if (d === 'dmg_lane') { for (const x of g.units(e, L).slice()) g.damage(x, n, u === null ? 'smite' : 'effect', p); }
  else if (d === 'dmg_all') { for (const x of g.units(e).slice()) g.damage(x, n, 'effect', p); }
  else if (d === 'shrine') g.hit_shrine(e, L, n, p);
  else if (d === 'heal_lane') { for (const x of g.units(p, L)) g.heal(p, x, n, u === null); }
  else if (d === 'heal_front') g.heal(p, g.front(p, L), n, false);
  else if (d === 'buff_self') { if (u !== null && u.alive) { u.atk += A; u.hp += H; u.maxhp += H; } }
  else if (d === 'tbuff_front') { const x = g.front(p, L); if (x) x.tatk += n; }
  else if (d === 'buff_ally') { const o = g.units(p, L).filter(x => x !== u); if (o.length) { const x = o[0]; x.atk += A; x.hp += H; x.maxhp += H; } }
  else if (d === 'buff_lane') { for (const x of g.units(p, L)) { x.atk += A; x.hp += H; x.maxhp += H; } }
  else if (d === 'shield_ally') { const o = g.units(p, L).filter(x => x !== u); if (o.length) g.shieldUnit(p, o[0]); }
  else if (d === 'shield_back') { const x = g.back(p, L); if (x && x !== u) g.shieldUnit(p, x); }
  else if (d === 'debuff_front') { const x = g.front(e, L) || g.back(e, L); if (x) x.atk = Math.max(0, x.atk - n); }
  else if (d === 'debuff_lane') { for (const x of g.units(e, L)) x.atk = Math.max(0, x.atk - n); }
  else if (d === 'draw') g.draw(p, n);
  else if (d === 'dev') g.gain_dev(p, n);
  else if (d === 'clone') { for (let i = 0; i < n; i++) g.cloneUnit(p, u === null ? [L] : LANES); }
  else if (d === 'selfgod') g.god_damage(p, n);
}
function fire(g, u, ev, p, l) { const c = u.card; if (!c || !c.fx) return; for (const f of c.fx) if (f.on === ev) do_fx(g, p, l, f, u); }
function spell_fx(c) {
  return (g, p, l) => {
    if (c.type === 'Smite' && !g.units(E(p), l).length && c.fx.every(f => f.do.startsWith('dmg') || f.do.startsWith('debuff'))) return false;
    for (const f of c.fx) do_fx(g, p, l, f); return true;
  };
}

// --- Follower triggers
DEPLOY['Royal Thunderbearer'] = (g, p, u) => g.damage(g.front(E(p), u.l), 1, 'effect', p);
DEPLOY['Bokor Hex-Doctor'] = (g, p, u) => g.damage(g.front(E(p), u.l), 2, 'effect', p);
DEPLOY['Ghede Nibo, First of the Dead'] = (g, p, u) => { if (g.fallen[p].length) g.revive(p, g.r.choice(g.fallen[p]), u.l, 1, 1, false); };
DEPLOY['Kwaku the Trickster'] = (g, p, u) => g.damage(g.front(E(p), u.l), 2, 'effect', p);
DEPLOY['Golden Stool Guard'] = (g, p, u) => g.damage(g.back(E(p), u.l), 1, 'effect', p);
DEPLOY['Cattle Thief'] = (g, p, u) => {
  let best = null;
  for (const l of g.adj(u.l)) for (const x of g.units(p, l)) {
    const gain = g.lane_value(x, u.l) + g.lane_value(u, l) - g.lane_value(x, l) - g.lane_value(u, u.l);
    if (gain > 1 && (best === null || gain > best[0])) best = [gain, x];
  }
  if (best) { const x = best[1]; const ul = u.l, us = u.s, xl = x.l, xs = x.s;
    g.remove(u); g.remove(x); g.put(u, p, xl, xs); g.put(x, p, ul, us); g.moved_into(p, xl); g.moved_into(p, ul); }
};
DEPLOY['Olympian Messenger'] = (g, p, u) => { const o = g.units(p).filter(x => x !== u); if (o.length) o[0].tkw.add('Quick'); };
DEPLOY['Avatar of the Desert Sun'] = (g, p, u) => g.hit_shrine(E(p), u.l, 1, p);
DEPLOY['Cellar Sommelier'] = (g, p, u) => g.heal(p, g.most_damaged(p, [u.l]), 2, true);
DEPLOY['Wayfinder Scout'] = (g, p, u) => {
  const opts = []; for (const x of g.units(p)) if (x !== u) { const m = g.best_move(x, g.adj(x.l)); if (m) opts.push([m, x]); }
  if (opts.length) { const [m, x] = maxBy(opts, o => o[0][0]); g.move(x, m[1], m[2]); }
};
DEPLOY['Hookline Warrior'] = (g, p, u) => { const e = E(p), f = g.front(e, u.l), b = g.back(e, u.l); if (b) { g.board[e][u.l] = [b, f]; b.s = 0; if (f) f.s = 1; } };
DEPLOY['Pawnshop Broker'] = (g, p, u) => { g.draw(p); g.hit_shrine(p, u.l, 1, E(p)); };
START_CLASH['Batá Drummer'] = (g, p, u) => { const f = g.front(p, u.l); if (f) f.tatk += 1; };
START_CLASH['Candle-Keeper Mambo'] = (g, p, u) => g.heal(p, g.front(p, u.l), 1, false);
START_CLASH['Master of the Vintage'] = (g, p, u) => { for (const x of g.units(p, u.l)) { g.heal(p, x, 1, false); x.tatk += 1; } };

// --- spells (return false when they find nothing to do)
const front_or = (g, p, l) => g.front(p, l) || g.back(p, l);
const need = x => x !== null && x !== undefined && x !== false;
const sp = (name, f) => { SPELL[name] = f; };
sp('Sacred Flame', (g, p, l) => { for (const u of g.units(p, l)) { u.tatk += 1; u.hp += 2; u.maxhp += 2; u.tags.add('flamehp'); } return true; });
sp('Royalty of Oyo', (g, p, l) => { g.draw(p); g.faith_next[p] += 1; return true; });
sp('Bolt from the Blue', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; g.damage(maxBy(c, u => u.a), 3, 'smite', p); return true; });
sp('Scorched Earth', (g, p, l) => { const c = g.units(E(p), l); for (const u of c.slice()) g.damage(u, 2, 'smite', p); if (g.shrine[E(p)][l] === 0) g.god_damage(E(p), 2); return c.length > 0 || g.shrine[E(p)][l] === 0; });
sp('Rune of Warding', (g, p, l) => { const u = front_or(g, p, l); if (!u) return false; g.shieldUnit(p, u); u.tatk += 1; return true; });
sp('Mead of Valour', (g, p, l) => { for (const u of g.units(p, l)) { g.heal(p, u, 3); u.tatk += 1; } return true; });
sp("Týr's Judgement", (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); u.trm.add('Overwhelm'); return true; });
sp('Gleipnir Snare', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; u.stun = Math.max(u.stun, 1); return true; });
sp('Last Dance at the Crossroads', (g, p, l) => { g.lane_flags[p][l].add('lastdance'); return true; });
sp('Spiced Offering', (g, p, l) => { g.draw(p); g.gain_dev(p, 1); return true; });
sp('Jinx of the Baron', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; u.tatk -= 2; g.damage(u, 1, 'smite', p); return true; });
sp('Six Feet Under', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; const d = c.filter(u => u.damaged);
  if (d.length) g.kill(maxBy(d, u => u.a), p); else g.damage(front_or(g, E(p), l), 3, 'smite', p); return true; });
sp('Moonlit Ward', (g, p, l) => { let us = g.units(p, l); if (!us.length) us = g.units(p); if (!us.length) return false; const u = minBy(us, x => x.hp); g.shieldUnit(p, u); u.hp += 2; u.maxhp += 2; return true; });
sp("Witch's Insight", (g, p, l) => { g.draw(p); g.smite_discount[p] += 1; return true; });
sp('Hex Bolt', (g, p, l) => { const u = g.pick_enemy(p, 3, [l]); if (!u) return false; g.damage(u, 3, 'smite', p); return true; });
sp('Echoing Curse', (g, p, l) => { const ls = [l].concat([l - 1, l + 1].filter(x => x >= 0 && x <= 2).slice(0, 1));
  const c = []; for (const x of ls) for (const u of g.units(E(p), x)) c.push(u); if (!c.length) return false;
  for (const u of c) { u.tatk -= 1; u.maxhp -= 1; if (u.hp > u.maxhp) g.damage(u, 1, 'smite', p); } return true; });
sp('Gates of Hades', (g, p, l) => { const f = g.front(E(p), l); if (!f) return false; g.kill(f, p); g.damage(g.back(E(p), l), 2, 'smite', p); return true; });
sp('Silk Ambush', (g, p, l) => { for (const u of g.units(p, l)) { u.atk += 1; u.hp += 1; u.maxhp += 1; } return true; });
sp('Spun Disguise', (g, p, l) => { const u = front_or(g, p, l); if (!u) return false; u.tatk += 1; u.hp += 2; u.maxhp += 2; u.nosmite = true; return true; });
sp('Sticky Snare', (g, p, l) => { const c = g.units(E(p), l).filter(u => u.deploy_round === g.round); if (!c.length) return false; c[0].stun = Math.max(c[0].stun, 1); return true; });
sp("Osebo's Fall", (g, p, l) => { const u = g.front(E(p), l); if (!u || u.a <= 0 || u.stun) return false; g.damage(u, 3, 'smite', p); return true; });
sp("Onini's Coil", (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; const u = maxBy(c, u => u.a); if (u.hp > 4) return false; g.kill(u, p); return true; });
sp('Winged Strike', (g, p, l) => { for (const u of g.units(p, l)) { u.tatk += 2; u.tkw.add('Quick'); } return true; });
sp('Gift of Speed', (g, p, l) => { const u = front_or(g, p, l); if (!u) return false; u.tatk += 2; u.hp += 1; u.maxhp += 1; u.tkw.add('Quick'); return true; });
sp("Trickster's Detour", (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p);
  if (u.alive) { const e = E(p); const dest = []; for (const x of g.adj(l)) for (const s of [0, 1]) if (g.board[e][x][s] === null) dest.push([x, s]);
    if (dest.length) { const [x, s] = maxBy(dest, d => sum(g.units(p, d[0]), a => a.a)); g.remove(u); g.put(u, e, x, s); }
    else if (g.back(e, l) === null) { g.board[e][l] = [null, u]; u.s = 1; } }
  return true; });
sp('Argus Slain', (g, p, l) => { const u = g.pick_enemy(p, 3, [l]); if (!u) return false; g.damage(u, 3, 'smite', p); if (!u.alive) g.draw(p); return true; });
sp('Elixir Fragment', (g, p, l) => { const u = g.pick_ally(p, [l]); if (!u) return false; g.heal(p, u, 3); u.tatk += u.has('Ranged') ? 2 : 1; return true; });
sp('Bowstring of Heaven', (g, p, l) => { const c = g.units(p, l).filter(u => u.has('Ranged')); for (const u of c) { u.atk += 1; u.hp += 1; u.maxhp += 1; } return c.length > 0; });
sp('Sunfall Volley', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 3, 'smite', p); if (!u.alive) g.hit_shrine(E(p), l, 1, p); return true; });
sp("Fengxi's Bane", (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 4, 'smite', p); return true; });
sp('Mirage Veil', (g, p, l) => { const u = g.back(p, l) || g.front(p, l); if (!u) return false; g.shieldUnit(p, u); u.tatk += 1; return true; });
sp('Blood of the Sun', (g, p, l) => { g.draw(p); g.smite_bonus[p] += 1; return true; });
sp('Sunstroke', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); u.tatk -= 1; return true; });
sp('Pillar of Noon', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; const u = maxBy(c, u => u.hp); const pre = u.hp;
  g.damage(u, 4, 'smite', p); if (4 > pre) g.hit_shrine(E(p), l, 4 - pre, p); return true; });
sp('Sacred Sake', (g, p, l) => { const u = g.most_damaged(p, [l]) || front_or(g, p, l); if (!u) return false; g.heal(p, u, 3); return true; });
sp('Eight-Span Mirror', (g, p, l) => { const u = front_or(g, p, l); if (!u) return false; g.shieldUnit(p, u); u.hp += 2; u.maxhp += 2; return true; });
sp('Blessing of the Sun', (g, p, l) => { for (const u of g.units(p, l)) { u.atk += 1; u.hp += 1; u.maxhp += 1; g.heal(p, u, 2); } return true; });
sp('Blinding Dawn', (g, p, l) => { const c = g.units(E(p), l); for (const u of c) u.tatk -= 2; return c.length > 0; });
sp('Top-Shelf Ambrosia', (g, p, l) => { for (const u of g.units(p, l)) g.heal(p, u, 2); const f = g.front(p, l); if (f) { f.tatk += 1; f.hp += 2; f.maxhp += 2; } return true; });
sp('Open Tab', (g, p, l) => { g.draw(p); g.godhp[p] = Math.min(K.GOD_HP, g.godhp[p] + 1); return true; });
sp('Liquid Courage', (g, p, l) => { for (const u of g.units(p, l)) { u.tatk += 2; u.hp += 1; u.maxhp += 1; u.tkw.add('Overwhelm'); } return true; });
sp('Hangover Curse', (g, p, l) => { const c = g.units(E(p), l); for (const u of c.slice()) { u.tatk -= 2; g.damage(u, 1, 'smite', p); } return c.length > 0; });
sp('Tidechart', (g, p, l) => { g.draw(p); regroup(g, p, 2); return true; });
sp('Fishhook Relic', (g, p, l) => { const u = front_or(g, p, l); if (!u) return false; u.tatk += 2; u.hp += 2; u.maxhp += 2;
  const e = E(p); if (g.front(e, l) === null) { const c = []; for (const a of g.adj(l)) for (const x of g.units(e, a)) c.push(x);
    if (c.length) { const t = minBy(c, x => x.hp); g.remove(t); g.put(t, e, l, 0); } }
  g.moved_into(p, l); return true; });
const _counter_fallback = (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); return true; };
SPELL['Snared Current'] = _counter_fallback; SPELL['Kāhu Reversal'] = _counter_fallback;
sp('Cacao Offering', (g, p, l) => { const u = g.most_damaged(p, [l]) || front_or(g, p, l); if (!u) return false; g.heal(p, u, 3); u.tatk += 1; return true; });
sp('Wind of Renewal', (g, p, l) => { for (const u of g.units(p, l)) { u.atk += 1; u.hp += 1; u.maxhp += 1; g.heal(p, u, 2); } return true; });
sp('Obsidian Gale', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); return true; });
sp("Tezcatlipoca's Mirror", (g, p, l) => false);
sp("Witch's Bargain", (g, p, l) => { const u = g.front(p, l); if (!u) return false; u.tatk += 2; u.hp += 1; u.maxhp += 1; u.tags.add('bargain'); return true; });
sp('Stolen Blessing', (g, p, l) => { const u = g.front(p, l), e = g.front(E(p), l); if (!u || !e) return false; u.tatk += Math.max(0, e.a - u.a); return true; });
sp('Cursed Heirloom', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); if (u.alive) u.atk = Math.max(0, u.atk - 1); return true; });
sp('Swamp Mire', (g, p, l) => { const c = g.units(E(p), l); for (const u of c.slice()) { u.trm.add('Quick'); u.trm.add('Ranged'); g.damage(u, 1, 'smite', p); } return c.length > 0; });
sp('Bone-Fence Hex', (g, p, l) => { const f = g.front(E(p), l), b = g.back(E(p), l); if (!f && !b) return false; g.damage(f, 3, 'smite', p); g.damage(b, 2, 'smite', p); return true; });
sp('Peaches of Immortality', (g, p, l) => { for (const u of g.units(p, l)) g.heal(p, u, 2); const f = g.front(p, l); if (f) { f.tatk += 1; f.hp += 1; f.maxhp += 1; } return true; });
sp('Cloud Leap', (g, p, l) => { g.draw(p); regroup(g, p, 2); return true; });
sp('Fiery Golden Eyes', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.damage(u, 2, 'smite', p); return true; });
sp('Heaven-Splitting Swing', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; for (const u of c.slice()) g.damage(u, 2, 'smite', p);
  if (!g.units(E(p), l).length) g.hit_shrine(E(p), l, 2, p); return true; });

// --- Blessings
const bl = (name, f) => { BLESS[name] = (g, p) => {
  if (!g.blr) g.blr = [{}, {}];
  if (K.ONCE_PER_ROUND && g.blr[p][name] === g.round) return false;
  const r = f(g, p); if (truthy(r)) g.blr[p][name] = g.round; return r; }; };
const dmg_best = (g, p, n, lanes = LANES) => { const u = g.pick_enemy(p, n, lanes); if (!u) return false; g.damage(u, n, 'effect', p); return u; };
function regroup(g, p, max_moves = 3, lanes_for = null) {
  let n = 0;
  for (const u of sortBy(g.units(p), u => -u.a)) {
    const m = g.best_move(u, lanes_for ? lanes_for(u) : LANES, [0, 1]);
    if (m) { g.move(u, m[1], m[2]); n += 1; }
    if (n >= max_moves) break;
  }
  return n;
}
bl('Spark of the Oshe', (g, p) => need(dmg_best(g, p, 1)));
bl('Batá Warbeat', (g, p) => { const l = g.busiest_lane(p); if (!g.units(p, l).length) return false; for (const u of g.units(p, l)) { u.tatk += 1; u.tkw.add('Overwhelm'); } return true; });
bl('Thunderhead', (g, p) => { const l = g.busiest_lane(p, true); g.brand[p][l] = 2; return true; });
bl('Wrath of the Double Axe', (g, p) => { const ls = sortBy(LANES, l => -sum(g.units(E(p), l), u => u.hp) - (6 - g.shrine[E(p)][l])).slice(0, 2);
  for (const l of ls) { for (const u of g.units(E(p), l).slice()) g.damage(u, 3, 'effect', p); g.hit_shrine(E(p), l, 1, p); } return true; });
bl('Oathbinder', (g, p) => { const f = g.units(p).filter(u => u.s === 0); if (!f.length) return false; const u = maxBy(f, u => u.cost); g.shieldUnit(p, u, false); u.hp += 2; u.maxhp += 2; return true; });
bl('Hold the Line', (g, p) => { const l = g.busiest_lane(p, true); if (!g.units(p, l).length) return false;
  for (const u of g.units(p, l)) { u.tatk += 1; u.hp += 1; u.maxhp += 1; } g.lane_flags[p][l].add('holdline'); return true; });
bl('Hand for the Wolf', (g, p) => { const mine = g.units(p).filter(u => u.hp >= 3); if (!mine.length) return false;
  const m = minBy(mine, u => u.a), n = m.hp; const t = g.pick_enemy(p, n); if (!t) return false;
  const l = m.l; g.kill(m, null); g.damage(t, n, 'effect', p); g.shrine[p][l] = g.shrine[p][l] > 0 ? Math.min(K.SHRINE_HP, g.shrine[p][l] + 3) : 0; return true; });
bl("Fenrir's Binding", (g, p) => { const l = g.busiest_lane(p, true); g.fenrir[p][l] = 2; for (const u of g.units(p)) g.shieldUnit(p, u, false); return true; });
bl('Chalk Vèvè', (g, p) => { const u = g.pick_ally(p); if (!u) return false; u.hp += 1; u.maxhp += 1; u.tags.add('vevé'); return true; });
bl('Sip of Kleren', (g, p) => { if (!g.fallen[p].length) return false; return need(g.revive(p, g.fallen[p][g.fallen[p].length - 1], null, 1, 1, true)); });
bl('Cemetery Toll', (g, p) => { const u = dmg_best(g, p, 2); if (!u) return false; if (!u.alive) g.gain_dev(p, 2); return true; });
bl('Night of the Ghede', (g, p) => { if (!g.fallen[p].length) return false;
  for (const x of sortBy(g.fallen[p], u => -u.cost).slice(0, 2)) { const u = g.revive(p, x, null, x.atk, x.maxhp, true); if (u) u.tkw.add('Quick'); } return true; });
bl('Torchlight', (g, p) => { g.smite_discount[p] += 2; g.draw(p); g.draw(p); const fs = LANES.map(l => g.front(E(p), l)).filter(Boolean); if (fs.length) g.damage(maxBy(fs, u => u.atk), 1, 'smite', p); return true; });
bl('Triple Moon', (g, p) => { const f = LANES.filter(l => g.front(E(p), l)).map(l => g.front(E(p), l)); for (const u of f) g.damage(u, 1, 'effect', p); return f.length > 0; });
bl('Crossroads Hex', (g, p) => { const e = E(p); const ls = LANES.filter(l => g.fd[e][l]); if (!ls.length) return false;
  const a = ls[0]; let b = LANES.find(l => l !== a && !g.units(p, l).length); if (b === undefined) b = (a + 1) % 3;
  const t = g.fd[e][a]; g.fd[e][a] = g.fd[e][b]; g.fd[e][b] = t; return true; });
bl('Night of the Three Ways', (g, p) => { for (const u of g.units(E(p)).slice()) g.damage(u, 1, 'effect', p);
  for (const l of LANES) { const f = g.fd[p][l]; if (f && f.card.type === 'Smite') { g.cast(p, l, f.card); g.cast(p, l, f.card); g.fd[p][l] = null; } }
  g.flags[p].add('noboons'); return true; });
bl('Silken Thread', (g, p) => { const c = g.units(p).filter(u => (u.name === 'Kwaku the Trickster' || u.name === 'Golden Stool Guard') && !u.veiled); if (!c.length) return false; c[0].veiled = true; return true; });
bl('Web Snare', (g, p) => { const ls = LANES.filter(l => g.fd[p][l] === null); if (!ls.length) return false;
  g.fd[p][ls[0]] = { card: { name: 'Sticky Snare', type: 'Smite', faith: 0, effect: '' }, age: 0 }; return true; });
bl('Tall Tale', (g, p) => { const e = E(p); for (const l of LANES) if (g.fd[e][l] && g.fd[p][l] === null) { g.fd[p][l] = g.fd[e][l]; g.fd[e][l] = null; return true; } return false; });
bl('Keeper of All Stories', (g, p) => { for (const u of g.units(p)) { u.veiled = true; u.atk += 2; u.hp += 2; u.maxhp += 2; }
  const e = E(p); for (const l of LANES) { const f = g.fd[e][l]; if (f) { if (g.hand[e].length < 5 && (f.card.faith || 0) > 0) g.hand[e].push(f.card); g.fd[e][l] = null; } } return true; });
bl('Winged Sandals', (g, p) => { const u = g.pick_ally(p); if (!u) return false; u.tkw.add('Quick'); u.tatk += 1; return true; });
bl('Swift Exchange', (g, p) => { for (const u of sortBy(g.units(p), u => -u.a).slice(0, 2)) u.tkw.add('Quick'); g.draw(p); g.draw(p); g.gain_dev(p, 2); return true; });
bl('Caduceus Rite', (g, p) => { const l = g.busiest_lane(p); for (const u of g.units(p, l)) u.tkw.add('Quick'); g.draw(p); return true; });
bl("Psychopomp's Road", (g, p) => { regroup(g, p, 6); for (const u of g.units(p)) { u.tkw.add('Quick'); u.atk += 1; u.hp += 1; u.maxhp += 1; u.tatk += 1; } return g.units(p).length > 0; });
bl('Sunpiercer Shot', (g, p) => { const l = minBy(LANES, l => g.shrine[E(p)][l] || 99); g.hit_shrine(E(p), l, 1, p); g.damage(g.back(E(p), l) || g.front(E(p), l), 2, 'effect', p); return true; });
bl('Eagle Eye', (g, p) => { const u = g.pick_ally(p, LANES, true); if (!u) return false; u.tatk += 2; u.tags.add('eagle'); return true; });
bl('Nine Suns Volley', (g, p) => { for (const u of g.units(E(p)).slice()) g.damage(u, 1, 'effect', p); for (const l of LANES) g.hit_shrine(E(p), l, 1, p); return true; });
bl('The Ninth Sun Falls', (g, p) => { g.flags[p].add('ninthsun'); let left = 6;
  while (left > 0) { const u = g.pick_enemy(p, left);
    if (u && g.eff_hp(u) <= left) { const n = g.eff_hp(u); g.damage(u, n, 'effect', p); left -= n; continue; }
    const l = minBy(LANES, l => g.shrine[E(p)][l] > 0 ? g.shrine[E(p)][l] : 99); g.hit_shrine(E(p), l, left, p); left = 0; }
  return true; });
bl('Solar Lance', (g, p) => { const c = g.units(E(p)); if (!c.length) return false; const u = g.pick_enemy(p, 3, LANES, false, true); g.damage(u, u.damaged ? 2 : 1, 'effect', p); return true; });
bl('Scorching Sirocco', (g, p) => { const u = g.pick_ally(p, LANES, true); if (!u) return false; u.tatk += 2; return true; });
bl('Plague of Red Beer', (g, p) => { const c = g.units(E(p)).filter(u => u.damaged); if (!c.length) return false; for (const u of c) g.damage(u, u.hp * 2 <= u.maxhp ? 2 : 1, 'effect', p); return true; });
bl('Wrath of the Lioness', (g, p) => { const l = maxBy(LANES, l => g.units(E(p), l).length * 3 + (6 - g.shrine[E(p)][l]));
  for (const u of g.units(E(p), l).slice()) g.damage(u, 3, 'effect', p); g.hit_shrine(E(p), l, 3, p);
  for (const u of g.units(p)) if (u.has('Ranged')) u.tatk += 2; return true; });
bl('Mirror Ward', (g, p) => { const u = g.pick_ally(p); if (!u) return false; g.shieldUnit(p, u, false); return true; });
bl('Rising Dawn', (g, p) => { for (const u of g.units(p)) g.heal(p, u, 2, false); return g.units(p).length > 0; });
bl('Sacred Regalia', (g, p) => { const l = g.busiest_lane(p); if (!g.units(p, l).length) return false; for (const u of g.units(p, l)) { u.tatk += 1; u.hp += 2; u.maxhp += 2; g.shieldUnit(p, u, false); } return true; });
bl('Return from the Cave', (g, p) => { for (const u of g.units(p)) { u.hp = u.maxhp; g.shieldUnit(p, u, false); u.tatk += 1; u.hp += 1; u.maxhp += 1; }
  for (const l of LANES) if (g.shrine[p][l] > 0) g.shrine[p][l] = Math.min(K.SHRINE_HP, g.shrine[p][l] + 3); g.flags[p].add('nosmites'); return true; });
bl('Chalice of Ambrosia', (g, p) => { const u = g.most_damaged(p) || g.pick_ally(p); if (!u) return false; g.heal(p, u, 2); return true; });
bl('Velvet Intoxication', (g, p) => { const c = g.units(E(p)); if (!c.length) return false; maxBy(c, u => u.a).tatk -= 2; return true; });
bl('Last Call', (g, p) => { const l = g.busiest_lane(p); if (!g.units(p, l).length) return false; for (const u of g.units(p, l)) { g.heal(p, u, 2); u.tatk += 1; u.hp += 1; u.maxhp += 1; } return true; });
bl('The Grand Bacchanal', (g, p) => { for (const u of g.units(p)) { g.heal(p, u, 99); u.tatk += 2; u.hp += 1; u.maxhp += 1; }
  for (const u of g.units(E(p))) u.tatk -= 1; for (const l of LANES) g.hit_shrine(E(p), l, 2, p); return true; });
function pull_blocker(g, p) {
  const e = E(p); let best = null;
  for (const l of LANES) { const mine = sum(g.units(p, l), u => u.a); const t = g.front(e, l); if (!t || !mine) continue;
    for (const x of g.adj(l)) for (const s of [0, 1]) if (g.board[e][x][s] === null) {
      const v = mine - sum(g.units(p, x), u => u.a); if (best === null || v > best[0]) best = [v, t, x, s]; break; } }
  if (!best) return null;
  const [, t, x, s] = best; g.remove(t); g.put(t, e, x, s); return t;
}
bl('Hook & Drag', (g, p) => { const t = pull_blocker(g, p); if (!t) { const u = dmg_best(g, p, 2); return need(u); }
  g.damage(t, 2, 'effect', p); g.moved_into(p, t.alive ? t.l : 1); return true; });
bl('Lasso the Sun', (g, p) => { const l = g.busiest_lane(p); for (const u of g.units(p, l)) u.tkw.add('Quick'); return g.units(p, l).length > 0; });
bl('Stolen Fire', (g, p) => { const u = g.pick_ally(p); if (!u) return false; u.tatk += 2; u.tags.add('stolenfire'); return true; });
bl('Te Ika-a-Māui', (g, p) => { for (const l of LANES) if (g.board[p][l][0] === null) g.summon(p, l, 0, new Unit('Reef Guardian', 3, 3, 3, [], p));
  for (const u of g.units(p)) { u.tatk += 2; u.hp += 2; u.maxhp += 2; } for (const l of LANES) g.hit_shrine(E(p), l, 2, p); return true; });
bl("Ehecatl's Gust", (g, p) => { const e = E(p); for (const l of LANES) { const f = g.front(e, l), b = g.back(e, l);
  if (f && b && b.hp < f.hp) { g.board[e][l] = [b, f]; b.s = 0; f.s = 1; return true; } } return false; });
bl('Jade Plume', (g, p) => { const u = g.most_damaged(p) || g.pick_ally(p); if (!u) return false; g.heal(p, u, 3, false); u.atk += 2; u.hp += 2; u.maxhp += 2; return true; });
bl('Morning Star', (g, p) => { for (const u of g.units(p)) { u.tatk += 1; u.hp += 1; u.maxhp += 1; } return g.units(p).length > 0; });
bl('Return of the Plumed Serpent', (g, p) => { for (const u of g.units(E(p)).slice()) g.damage(u, 2, 'effect', p); for (const u of g.units(p)) { g.heal(p, u, 3, false); u.tatk += 1; } return true; });
bl('Skull-Lantern Glare', (g, p) => { const e = E(p); for (const l of LANES) { const f = g.fd[e][l];
  if (f && f.card.type === 'Smite') { g.fd[e][l] = null; g.facedown_flipped(e); g.damage(g.front(e, l), 1, 'effect', p); return true; } } return false; });
bl('Faustian Trade', (g, p) => { const c = g.units(p); if (!c.length) return false; const u = maxBy(c, u => u.atk + u.hp); u.atk += 3; u.hp += 1; u.maxhp += 1; g.god_damage(p, 1); return true; });
bl('Chicken-Legged Pivot', (g, p) => { const a = maxBy(LANES, l => sum(g.units(p, l), u => u.a)); const b = minBy(LANES, l => g.shrine[E(p)][l] > 0 ? g.shrine[E(p)][l] : 99);
  if (a === b) return false; const t = g.board[p][a]; g.board[p][a] = g.board[p][b]; g.board[p][b] = t;
  for (const l of [a, b]) g.board[p][l].forEach((u, s) => { if (u) { u.l = l; u.s = s; } }); return true; });
bl('The Hut Awakens', (g, p) => { let sa = 0, sh = 0;
  for (const u of g.units(E(p))) { if (u.atk > 0) { u.atk -= 1; sa += 1; } if (u.hp > 1) { u.hp -= 1; u.maxhp -= 1; sh += 1; } }
  const mine = g.units(p);
  for (let i = 0; i < sa; i++) if (mine.length) mine[i % mine.length].atk += 1;
  for (let i = 0; i < sh; i++) if (mine.length) { const m = mine[i % mine.length]; m.hp += 1; m.maxhp += 1; }
  for (const l of LANES) g.hit_shrine(E(p), l, 1, p); return true; });
bl('Pluck a Hair', (g, p) => need(g.cloneUnit(p)));
bl('Somersault Cloud', (g, p) => { const opts = []; for (const u of g.units(p)) { const m = g.best_move(u, LANES, [0]); if (m) opts.push([m, u]); }
  if (!opts.length) return false; const [m, u] = maxBy(opts, o => o[0][0]); g.move(u, m[1], m[2]); u.tatk += 1; return true; });
bl('Ruyi Staff Smash', (g, p) => { const f = LANES.filter(l => g.front(E(p), l)).map(l => g.front(E(p), l)); if (!f.length) return false;
  const u = maxBy(f, u => u.a), l = u.l; g.damage(u, 3, 'effect', p); g.damage(g.back(E(p), l), 1, 'effect', p); return true; });
bl('Army of the Great Sage', (g, p) => { for (let i = 0; i < 3; i++) g.cloneUnit(p, LANES, true); for (const u of g.units(p)) u.tatk += 1; return true; });
// v0.8 Ascension Blessings
bl('Call of the Storm Court', (g, p) => { g.smite_discount[p] += 1; g.draw(p); return true; });
bl("Einherjar's Return", (g, p) => { if (!g.fallen[p].length) return false; return !!g.revive(p, g.fallen[p][g.fallen[p].length - 1], null, 1, 1, true); });
bl("Ghede's Banquet", (g, p) => { g.draw(p, 2); g.gain_dev(p, 1); return true; });
bl("Witch's Cauldron", (g, p) => { const fs = LANES.filter(l => g.front(E(p), l)).map(l => g.front(E(p), l)); if (fs.length) g.damage(maxBy(fs, u => u.atk), 2, 'smite', p);
  for (const u of g.units(p)) fire(g, u, 'cast_smite', p, u.l); return true; });
bl("Weaver's Ledger", (g, p) => { const us = g.units(p).filter(u => u.kw.has('Veiled')); for (const u of us) { u.atk += 1; u.hp += 1; u.maxhp += 1; } return us.length > 0; });
bl('Toll of Charon', (g, p) => { const ts = g.units(E(p)).filter(u => u.hp <= 2); if (!ts.length) return false;
  const t = maxBy(ts, u => u.atk); g.damage(t, 2, 'effect', p); return true; });
bl('Jade Rampart', (g, p) => { const l = maxBy(LANES, l => g.units(p, l).length); if (!g.units(p, l).length) return false;
  for (const u of g.units(p, l)) { u.hp += 1; u.maxhp += 1; } if (g.front(p, l)) g.shieldUnit(p, g.front(p, l)); return true; });
bl('Breath of Plague', (g, p) => { const fs = LANES.filter(l => g.front(E(p), l)).map(l => g.front(E(p), l)); for (const u of fs) g.damage(u, 1, 'effect', p); return fs.length > 0; });
bl('Patience of Heaven', (g, p) => { const us = g.units(p).filter(u => u.survived); for (const u of us) u.atk += 1; return us.length > 0; });
bl('Endless Revel', (g, p) => { for (const u of g.units(p)) u.atk += 1; return g.units(p).length > 0; });
bl('Thief of Fire', (g, p) => { for (const l of LANES) g.hit_shrine(E(p), l, 1, p); return true; });
bl('Rain of Feathers', (g, p) => { for (const u of g.units(p)) { g.heal(p, u, 2, false); u.atk += 1; u.hp += 1; u.maxhp += 1; } return g.units(p).length > 0; });
bl('Rot of the Hut', (g, p) => { const fs = LANES.map(l => g.front(E(p), l)).filter(Boolean); if (!fs.length) return false; const u = maxBy(fs, u => u.atk); u.atk = Math.max(0, u.atk - 1); return true; });
bl('Hair Storm', (g, p) => { for (let i = 0; i < 2; i++) g.cloneUnit(p); return true; });
// v0.4 Legendaries
DEPLOY['Aganju, the Volcano'] = (g, p, u) => { for (const x of g.units(E(p), u.l).slice()) g.damage(x, 1, 'effect', p); };
DEPLOY['Maman Brigitte'] = (g, p, u) => { for (const x of sortBy(g.fallen[p], z => -z.cost).slice(0, 1)) g.revive(p, x, null, 2, 2, true); };
DEPLOY['Ntikuma, Son of Anansi'] = (g, p, u) => { for (const x of g.units(E(p), u.l)) x.stun = Math.max(x.stun, 1); };
DEPLOY['Autolycus, Prince of Thieves'] = (g, p, u) => { for (const x of g.units(p)) if (x !== u) x.tkw.add('Quick'); g.draw(p); };
DEPLOY['Hina of the Moon'] = (g, p, u) => { let n = 0;
  for (const x of sortBy(g.units(p).filter(x => x !== u), z => -z.a)) { const m = g.best_move(x, LANES, [0, 1]); if (m) { g.move(x, m[1], m[2]); n += 1; } if (n >= 2) break; } };
DEPLOY['Zhu Bajie, the Pig General'] = (g, p, u) => { g.cloneUnit(p); g.cloneUnit(p); };
START_CLASH['Silenus, the Old Satyr'] = (g, p, u) => { for (const x of g.units(E(p), u.l)) x.tatk -= 2; };
sp('Thunderstone of Shango', (g, p, l) => { const c = g.units(E(p), l); for (const u of c.slice()) g.damage(u, 4, 'smite', p); g.hit_shrine(E(p), l, 2, p); return true; });
sp('Oath of Týr', (g, p, l) => { const c = g.units(p, l); for (const u of c) { u.atk += 2; u.hp += 3; u.maxhp += 3; g.shieldUnit(p, u, false); } return c.length > 0; });
sp('Danse Macabre', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; for (const u of c.slice()) { if (u.damaged) g.kill(u, p); else g.damage(u, 2, 'smite', p); } return true; });
sp('Gate of the Underworld', (g, p, l) => { const f = g.front(E(p), l), b = g.back(E(p), l); if (!f && !b) return false; if (f) g.kill(f, p); if (b && b.alive) g.kill(b, p); return true; });
sp('Web of All Stories', (g, p, l) => { const u = g.front(E(p), l); if (!u || u.a <= 0 || u.stun) return false; g.kill(u, p); return true; });
sp('Golden Caduceus', (g, p, l) => { for (const u of g.units(p)) { u.atk += 1; u.hp += 1; u.maxhp += 1; u.tatk += 1; u.tkw.add('Quick'); } return true; });
sp('The Last Sun', (g, p, l) => { const u = g.front(E(p), l); if (!u) { g.hit_shrine(E(p), l, 5, p); return true; }
  const pre = g.eff_hp(u); g.damage(u, 5, 'smite', p); if (5 > pre) g.hit_shrine(E(p), l, 5 - pre, p); return true; });
sp('Eye of Ra', (g, p, l) => { const c = g.units(E(p), l); if (!c.length) return false; for (const u of c.slice()) g.damage(u, u.damaged ? 5 : 3, 'smite', p); return true; });
sp('Light Returns to the World', (g, p, l) => { for (const u of g.units(p)) { u.atk += 1; u.hp += 1; u.maxhp += 1; g.shieldUnit(p, u); } return true; });
sp('Bottomless Krater', (g, p, l) => { for (const u of g.units(p)) { g.heal(p, u, 99); u.tatk += 2; } g.draw(p); return true; });
sp('Manaiakalani, the Great Hook', (g, p, l) => { if (!g.front(E(p), l) && !g.adj(l).some(x => g.front(E(p), x))) return false;
  g.damage(g.front(E(p), l), 4, 'smite', p); for (const x of g.adj(l)) g.damage(g.front(E(p), x), 2, 'smite', p); return true; });
sp('Fifth Sun Rising', (g, p, l) => { const c = g.units(p, l); for (const u of c) { u.atk += 2; u.hp += 2; u.maxhp += 2; } return c.length > 0; });
sp('The Iron Oven', (g, p, l) => { const u = g.front(E(p), l); if (!u) return false; g.kill(u, p); g.gain_dev(p, 2); return true; });
sp('Peach Banquet of Heaven', (g, p, l) => { for (const u of g.units(p)) { u.atk += 1; u.hp += 1; u.maxhp += 1; u.hp = u.maxhp; } return true; });

// ================================================================ smart bot (smartbot.py)
const W = { god: 3.0, shrine: 2.4, broken: 5.0, board: 0.45, dev: 0.7, hand: 0.9, divready: 2.0, faith: 0.0 };
const SAMPLES = 2, HORIZON = 2, MODES = ['play', 'gambit', 'followers', ['focus', 0], ['focus', 1], ['focus', 2]];
const board_val = (g, p) => sum(g.units(p), u => u.atk + u.hp + (u.shield ? 2 : 0));
function divine_cost(g, p) { const div = g.bl[p].find(b => b.divine); return Math.max(K.DIV_MIN, div.cost - g.charges[p]); }
function score(g, p, w) {
  w = w || W; const e = E(p);
  if (g.winner !== null) return g.winner === p ? 1000 : -1000;
  let s = w.god * (g.godhp[p] - g.godhp[e]);
  s += w.shrine * (sum(g.shrine[p], x => Math.max(0, x)) - sum(g.shrine[e], x => Math.max(0, x)));
  s += w.broken * (g.shrine[e].filter(x => x <= 0).length - g.shrine[p].filter(x => x <= 0).length);
  s += w.board * (board_val(g, p) - board_val(g, e));
  s += w.dev * (g.dev[p] - g.dev[e]);
  s += w.hand * (g.hand[p].length - g.hand[e].length);
  s += w.divready * ((g.dev[p] >= divine_cost(g, p) ? 1 : 0) - (g.dev[e] >= divine_cost(g, e) ? 1 : 0));
  if (w.tilt) {   // a personality: lean towards hurting them (tilt > 0) or protecting yourself (tilt < 0)
    const t = w.tilt;
    if (t > 0) s += t * (w.god * (10 - g.godhp[e]) + w.shrine * sum(g.shrine[e], x => x <= 0 ? 3 : 0) - w.god * (10 - g.godhp[p]) * 0.5);
    else s += -t * (w.god * g.godhp[p] + w.shrine * sum(g.shrine[p], x => Math.max(0, x)));
  }
  return s;
}
// ---------------------------------------------------------------- how each god's bot likes to play (the demo turns these on)
const STYLE = {
  wall:    { label: 'plays it safe', w: { shrine: 3.6, broken: 6.5, board: 0.6, tilt: -0.35 }, bias: { gambit: -4 } },
  brawler: { label: 'comes straight at you', w: { board: 0.6, dev: 0.5, tilt: 0.45 }, bias: { gambit: -1 } },
  schemer: { label: 'hoards cards and waits for a big turn', w: { hand: 1.8, dev: 1.0, divready: 3.4 }, bias: { followers: -0.6 } },
  sniper:  { label: 'goes after your statues', w: { broken: 8.0, shrine: 3.0, tilt: 0.15 }, bias: {} },
  gambler: { label: 'takes wild risks', w: { dev: 1.0, tilt: 0.3 }, bias: { gambit: 3 } } };
const PERSONA = { 'Týr': 'wall', 'Amaterasu': 'wall', 'Quetzalcoatl': 'wall', 'Shango': 'brawler', 'Sekhmet': 'brawler', 'Sun Wukong': 'brawler',
  'Dionysus': 'gambler', 'Māui': 'gambler', 'Anansi': 'schemer', 'Hecate': 'schemer', 'Baba Yaga': 'schemer', 'Baron Samedi': 'schemer',
  'Hou Yi': 'sniper', 'Hermes': 'sniper' };
function _cast_blessing(g, p, i) {
  const b = g.bl[p][i]; const cost = b.divine ? divine_cost(g, p) : b.cost;
  if (g.dev[p] < cost || (b.divine && g.round < 5)) return false;
  if (!truthy(BLESS[b.name](g, p))) return false;
  g.dev[p] -= cost; g.stats.blessings[p] += 1;
  if (b.divine) g.stats.divine[p] += 1; else if (K.DIV_CHARGE) g.charges[p] += 1;
  return true;
}
function cast_blessing(g, p, i) {   // bosses.py wrapper: Madame Moira's tax
  const t = g.bless_tax[p]; if (!t) return _cast_blessing(g, p, i);
  if (g.dev[p] < t) return false; g.dev[p] -= t; const ok = _cast_blessing(g, p, i); if (!ok) g.dev[p] += t; return ok;
}
function do_ascend(g, p, choice) {
  if (!K.ASCENSION || g.asc[p] || g.dev[p] < K.ASC_AT) return;
  g.asc[p] = true; const alt = GODS[g.god(p)].ascension;
  if (alt && choice === 'alt' && !g.noalt[p]) g.bl[p][1] = alt;
  if (K.ASC_FREE_CAST && truthy(BLESS[g.bl[p][1].name](g, p))) g.stats.blessings[p] += 1;
}
function play_cards(g, p, focus = null, no_spells = false) {
  g._skipbless = true; g._focus = focus !== null ? [p, focus] : null; g._nospells = no_spells ? p : null;
  try { g._bot_turn(p); } finally { g._skipbless = false; g._focus = null; g._nospells = null; }
}
function exec_plan(g, p, plan) {
  const [asc, b, mode, pick] = plan;
  if (asc) do_ascend(g, p, asc);
  if (b !== null) { if (pick) with_pick(g, pick, () => cast_blessing(g, p, b)); else cast_blessing(g, p, b); }
  if (mode === 'gambit') { g.gain_dev(p, Math.floor(g.faith[p] / K.GAMBIT_RATE)); g.faith[p] = 0; if (K.GAMBIT_COST) g.god_damage(p, K.GAMBIT_COST); g.gambits[p] += 1; }
  else { const focus = Array.isArray(mode) && mode[0] === 'focus' ? mode[1] : null;
    play_cards(g, p, focus, mode === 'followers'); g.gain_dev(p, Math.min(K.OFFER_CAP, Math.floor(g.faith[p] / 2))); g.faith[p] = 0; }
}
// ---------------------------------------------------------------- aiming: the bot chooses targets like a player does
function resolvePick(g, pick) {
  if (!pick) return null;
  if (pick.u) { const u = g.board[pick.u[0]][pick.u[1]][pick.u[2]]; return u ? { units: [u], used: 0 } : null; }
  if (pick.l) return { lanes: pick.l.slice(), used: 0, li: 0 };
  return null;
}
function with_pick(g, pick, f) { const prev = PICK; PICK = resolvePick(g, pick); try { return f(); } finally { PICK = prev; } }
function pick_options(g, p, i) {   // every target the Blessing would really use
  const b = g.bl[p][i]; if (!b) return [];
  const cands = [];
  for (const q of [0, 1]) for (const l of LANES) for (const s of [0, 1]) if (g.board[q][l][s]) cands.push({ u: [q, l, s] });
  for (const l of LANES) cands.push({ l: [l] });
  for (const [a, c] of [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]]) cands.push({ l: [a, c], two: 1 });
  const out = [];
  for (const cd of cands) {
    const c = g.copy(); c._quiet = true; c._ev = []; c._smart_off = true;
    const pk = resolvePick(c, cd); const prev = PICK; PICK = pk; let ok = false;
    try { ok = truthy(BLESS[b.name](c, p)); } catch (err) { ok = false; } finally { PICK = prev; }
    if (ok && pk && pk.used >= (cd.two ? 2 : 1)) out.push(cd);
  }
  if (out.some(o => o.two)) return out.filter(o => o.two);
  return out;
}
function settle(c, order) { if (c.winner === null) { c.clash(order); if (c.winner === null) c.end_round(); } }
function aim(g, p, i, w, rng) {   // try each target on a copy, play out this round's clash, keep the best
  const opts = pick_options(g, p, i); if (opts.length <= 1) return opts[0] || null;
  let best = null, bv = -1e9;
  for (const o of opts) {
    const c = g.copy(); c._smart_off = true; c._quiet = true; c._ev = [];
    determinize(c, p, rng);
    if (!with_pick(c, o, () => cast_blessing(c, p, i))) continue;
    let v;
    if (K.AIM_DEEP && g._order) { v = 0; for (let k = 0; k < K.AIM_DEEP; k++) v += rollout(g, p, [null, i, 'play', o], g._order, (g._acted || []).slice(), rng, w); v /= K.AIM_DEEP; }
    else { settle(c, g._order || c.order()); v = score(c, p, w); }
    if (v > bv) { bv = v; best = o; }
  }
  return best;
}
function crude_last_word(g, p) { const small = g.bl[p].filter(b => !b.divine).sort((x, y) => y.cost - x.cost);
  for (const b of small) if (g.dev[p] - b.cost >= 2 && !(g.blr && g.blr[p][b.name] === g.round)) { if (truthy(BLESS[b.name](g, p))) { g.dev[p] -= b.cost; return b.name; } } return null; }
function last_word(g, p, w) {   // after the face-downs are shown: spend one Blessing if it beats holding the Devotion
  w = w || W; const rng = new PyRandom(seedMix([g.round, p, 77, g.dev[p]]));
  const order = g._order || g.order();
  const base = (() => { const c = g.copy(); c._smart_off = true; c._quiet = true; c._ev = []; determinize(c, p, rng); settle(c, order); return score(c, p, w); })();
  let best = null, bv = base + 0.6;
  for (let i = 0; i < 3; i++) {
    const b = g.bl[p][i]; if (!b) continue;
    if (g.blr && g.blr[p][b.name] === g.round) continue;
    const cost = b.divine ? divine_cost(g, p) : b.cost; if (g.dev[p] < cost + (g.bless_tax[p] || 0) || (b.divine && g.round < 5)) continue;
    const pk = aim(g, p, i, w, rng);
    const c = g.copy(); c._smart_off = true; c._quiet = true; c._ev = []; determinize(c, p, rng);
    if (!with_pick(c, pk, () => cast_blessing(c, p, i))) continue;
    settle(c, order); const v = score(c, p, w);
    if (v > bv) { bv = v; best = [i, pk]; }
  }
  if (!best) return null;
  const [i, pk] = best; const name = g.bl[p][i].name;
  return with_pick(g, pk, () => cast_blessing(g, p, i)) ? name : null;
}
function plans(g, p) {
  let ascs = [null];
  if (K.ASCENSION && !g.asc[p] && g.dev[p] >= K.ASC_AT && GODS[g.god(p)].ascension) ascs = ['core', 'alt'];
  const out = [];
  for (const a of ascs) for (const b of [null, 0, 1, 2]) for (const mode of MODES) {
    if (mode === 'gambit' && (g.round < 3 || g.faith[p] < 4)) continue; out.push([a, b, mode]); }
  return out;
}
function determinize(g, p, rng) {
  const e = E(p);
  const hidden = g.hand[e].slice().concat(LANES.filter(l => g.fd[e][l]).map(l => g.fd[e][l].card));
  if (!hidden.length) return;
  const pool = g.deck[e].slice().concat(hidden); rng.shuffle(pool);
  const fd_lanes = LANES.filter(l => g.fd[e][l]);
  const spells = pool.filter(c => (c.type === 'Boon' || c.type === 'Smite') && !c.untargeted);
  for (const l of fd_lanes) { const c = spells.length ? spells.pop() : null; if (c === null) continue; remove1(pool, c); g.fd[e][l].card = c; }
  const n = g.hand[e].length; g.hand[e] = pool.slice(0, n); g.deck[e] = pool.slice(n); rng.shuffle(g.deck[e]);
}
// seeds: the Python bot seeds from hash(); here a fixed integer mix stands in (same in the parity reference)
function seedMix(arr) { let h = 0x345678; for (const x of arr) { h = (Math.imul(h ^ (x & 0xffffffff), 1000003) + 0x9e3779b9) >>> 0; h ^= h >>> 15; } return h >>> 0; }
function rollout(g, p, plan, order, acted, rng, w) {
  const c = g.copy(); c._smart_off = true; c._quiet = true; c._ev = [];
  determinize(c, p, rng);
  c.r = new PyRandom(Math.floor(rng.random() * 4294967296));
  exec_plan(c, p, plan);
  for (const q of order) if (q !== p && !acted.includes(q) && c.winner === null) c.bot_turn(q);
  if (c.winner === null) { c.clash(order); c.end_round(); }
  for (let i = 0; i < HORIZON - 1; i++) {
    if (c.winner !== null) break;
    c.round += 1; c.start_round(); const o2 = c.order();
    for (const q of o2) if (c.winner === null) c.bot_turn(q);
    if (c.winner === null) { c.clash(o2); c.end_round(); }
  }
  return score(c, p, w);
}
function smart_turn(g, p) {
  const rng = new PyRandom(seedMix([g.round, p, g.godhp[0], g.godhp[1], g.deck[0].length, g.deck[1].length]));
  const order = g._order, acted = g._acted.slice();
  const st = g.persona && g.persona[p] ? STYLE[PERSONA[g.god(p)]] : null;
  const w = st ? Object.assign({}, W, st.w) : W;
  let best = null, bv = -1e9;
  const aims = (K.SMART_AIM === true || (K.SMART_AIM && K.SMART_AIM[p])) ? [0, 1, 2].map(i => { const b = g.bl[p][i]; if (!b) return null; const cost = b.divine ? divine_cost(g, p) : b.cost;
    return g.dev[p] >= cost && !(b.divine && g.round < 5) ? aim(g, p, i, w, rng) : null; }) : [null, null, null];
  for (const pl0 of plans(g, p)) { const pl = pl0[1] !== null && !pl0[0] ? [pl0[0], pl0[1], pl0[2], aims[pl0[1]]] : pl0;
    let v = 0; for (let i = 0; i < SAMPLES; i++) v += rollout(g, p, pl, order, acted, rng, w); v /= SAMPLES;
    if (st) { const m = pl[2]; v += (m === 'gambit' ? st.bias.gambit || 0 : 0) + (m === 'followers' ? st.bias.followers || 0 : 0); }
    if (v > bv) { best = pl; bv = v; }
  }
  exec_plan(g, p, best);
  if (!g.smart_log) g.smart_log = [[], []]; g.smart_log[p].push(best);
}

// ================================================================ init
let ALT = {}, CARD = {};
function init(data) {
  DATA = data; GODS = {}; ALT = {}; for (const g of data.gods) { GODS[g.god] = g; for (const a of g.bsides || []) { ALT[a.alt_of] = a; CARD[a.name] = a; } for (const c of (g.path && g.path.cards) || []) CARD[c.name] = c; }
  for (const g of data.gods) { for (const c of g.cards) if (c.type !== 'Follower' && !SPELL[c.name] && !c.fx) throw new Error('no handler: ' + c.name);
    for (const b of g.blessings) if (!BLESS[b.name]) throw new Error('no blessing: ' + b.name); }
}

const api = { PyRandom, Game, Unit, K, BK, SB, BOSSES, KINDS, LANES, E, DEPLOY, START_CLASH, SPELL, BLESS, init, get GODS() { return GODS; }, get ALT() { return ALT; }, setPick(x) { PICK = x; }, get CARD() { return CARD; },
  STYLE, PERSONA, smart: { score, aim, last_word, pick_options, divine_cost, cast_blessing, do_ascend, exec_plan, plans, determinize, rollout, smart_turn, W }, util: { maxBy, minBy, sortBy, sum, truthy, cmp } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PANTHEON = api;
})(typeof window !== 'undefined' ? window : globalThis);
