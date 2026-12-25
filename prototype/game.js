/* Rules engine. Pure functions over plain data: the same shape the real server package would use. */
const SEASONS = ['The Thaw', 'Black Fly Season', 'Ball Season', 'Rutting Season', 'First Frost', 'The Long Dark'];
const RULES = { start: 18, headStart: [2, 1, 0, 0], seasons: 6, laps: 2, actions: 2, hand: 3, quota: { help: 2, estate: 2, court: 3, promo: 1 }, noble: 3, handFine: 4 };
const rnd = g => { g.seed = (g.seed * 1664525 + 1013904223) >>> 0; return g.seed / 4294967296; };
const shuffled = (g, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COPIES = { help: 4, estate: 3, court: 2, promo: 2 };

function newGame(players, seed = 7) {
  const g = { seed, season: 1, lap: 1, first: 0, step: 0, left: RULES.actions, turns: 0, over: false, log: [], piles: {}, market: [], players: players.map((p, i) => ({ ...p, rubles: RULES.start + RULES.headStart[i], fame: 0, cards: [], hand: [] })) };
  for (const k in COPIES) g.piles[k] = shuffled(g, CARDS.filter(c => c.kind === k).flatMap(c => Array(COPIES[k]).fill(c.id)));
  fill(g); return g;
}
function fill(g) {
  for (const k of Object.keys(RULES.quota)) while (g.market.filter(m => card(m.id).kind === k).length < RULES.quota[k] && g.piles[k].length) g.market.push({ id: g.piles[k].pop(), off: 0, key: 'k' + g.turns + '-' + g.market.length + k });
  const o = Object.keys(KIND); g.market.sort((a, b) => o.indexOf(card(a.id).kind) - o.indexOf(card(b.id).kind));
}
const now = g => (g.first + g.step) % g.players.length;
const price = (id, off = 0, over) => Math.max(1, card(id).cost - off - (over ? card(over).cost : 0));
const targets = (p, id) => card(id).kind === 'promo' ? [...new Set(p.cards.filter(c => card(c).kind === card(id).on))].sort((a, b) => card(b).cost - card(a).cost) : [null];
const income = p => p.cards.reduce((s, c) => ({ rubles: s.rubles + (card(c).pays || 0), fame: s.fame + (card(c).fame || 0) }), { rubles: 0, fame: 0 });
const nobles = p => new Set(p.cards.filter(c => card(c).kind === 'court' || card(c).on === 'court')).size;

/* a = {do:'buy'|'keep'|'play'|'end', i, over} */
function why(g, a) {
  const p = g.players[now(g)];
  if (g.over) return 'The game is over.';
  if (a.do === 'end') return '';
  if (a.do === 'keep') return p.hand.length >= RULES.hand ? `Your sleeve is full (${RULES.hand} cards).` : '';
  const slot = a.do === 'buy' ? g.market[a.i] : { id: p.hand[a.i], off: 0 };
  const t = targets(p, slot.id);
  if (!t.length) return `You need a ${KIND[card(slot.id).on].name.toLowerCase()} card to promote.`;
  const cheapest = Math.min(...t.map(o => price(slot.id, slot.off, o)));
  const cost = a.over !== undefined ? price(slot.id, slot.off, a.over) : cheapest;
  return cost > p.rubles ? `You are ${cost - p.rubles} short.` : '';
}
function act(g, a) {
  if (why(g, a)) return null;
  const who = now(g), p = g.players[who], ev = { who, do: a.do };
  if (a.do === 'end') return endTurn(g, ev);
  if (a.do === 'keep') { const [m] = g.market.splice(a.i, 1); p.hand.push(m.id); ev.id = m.id; }
  else {
    const slot = a.do === 'buy' ? g.market.splice(a.i, 1)[0] : { id: p.hand.splice(a.i, 1)[0], off: 0 };
    const over = targets(p, slot.id)[0] === null ? null : a.over ?? targets(p, slot.id).find(o => price(slot.id, slot.off, o) <= p.rubles);
    ev.id = slot.id; ev.over = over; ev.paid = price(slot.id, slot.off, over);
    p.rubles -= ev.paid; if (over) p.cards.splice(p.cards.indexOf(over), 1); p.cards.push(slot.id);
  }
  g.log.unshift({ ...ev, season: g.season }); g.left--;
  return g.left ? ev : endTurn(g, ev);
}
function endTurn(g, ev) {
  if (ev.do === 'end' && g.left === RULES.actions) g.log.unshift({ who: ev.who, do: 'pass', season: g.season });
  g.turns++; g.step++; g.left = RULES.actions; fill(g); ev.ended = true;
  if (g.step === g.players.length) {
    g.step = 0; g.lap++;
    if (g.lap > RULES.laps) {
      g.lap = 1;
      ev.payday = { season: g.season, rows: g.players.map((p, i) => { const inc = income(p); p.rubles += inc.rubles; p.fame += inc.fame; return { i, ...inc }; }) };
      g.market.forEach(m => { m.off = Math.min(3, m.off + 1); });
      g.log.unshift({ do: 'payday', season: g.season });
      g.first = (g.first + 1) % g.players.length;
      if (g.season === RULES.seasons) { g.over = true; g.players.forEach(p => { p.end = { payday: p.fame, nobles: nobles(p) * RULES.noble, purse: Math.floor(p.rubles / 10), sleeve: -p.hand.length * RULES.handFine }; p.total = Object.values(p.end).reduce((a, b) => a + b); }); }
      else g.season++;
    }
  }
  return ev;
}
/* The Butler: plays for bots and for anyone who runs out of time. */
function butler(g) {
  const p = g.players[now(g)], togo = RULES.seasons - g.season + 1, opts = [];
  const worth = (id, over) => { const c = card(id), o = over ? card(over) : {}; return ((c.pays || 0) - (o.pays || 0)) * togo * (togo > 3 ? 1 : togo > 1 ? .5 : .1) + ((c.fame || 0) - (o.fame || 0)) * togo * 1.5 + (c.kind === 'court' && !p.cards.includes(id) ? RULES.noble : 0); };
  g.market.forEach((m, i) => targets(p, m.id).forEach(over => opts.push({ do: 'buy', i, over: over ?? undefined, v: worth(m.id, over) - price(m.id, m.off, over) * (togo > 1 ? .75 : .1) })));
  p.hand.forEach((id, i) => targets(p, id).forEach(over => opts.push({ do: 'play', i, over: over ?? undefined, v: 2 + worth(id, over) - price(id, 0, over) * .7 })));
  return opts.filter(o => o.v > 0 && !why(g, o)).sort((a, b) => b.v - a.v)[0] || { do: 'end' };
}
