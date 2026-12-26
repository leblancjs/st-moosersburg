import { describe, expect, it } from 'vitest';
import { OG_CARDS, PEEKED, SEASONS, botMove, canPeek, card, hideFrom, income, moves, newGame, noblePoints, play, price, seasonName, sleeveSize, targets, viewFor, whyNot, type Kind, type State } from '../src/index.ts';

/* Checked against the published rules of the first edition, examples included. */
const og = (n = 2) => newGame(n, 'og', 1);
const give = (g: State, seat: number, x: Partial<State['players'][number]>) => Object.assign(g.players[seat]!, x);
const market = (g: State, ...ids: (string | [string, number])[]) => { g.market = ids.map((x, i) => ({ key: `t${i}`, id: typeof x === 'string' ? x : x[0], off: typeof x === 'string' ? 0 : x[1] })); };
const pass = (g: State) => play(g, { do: 'end' });
/** Everyone passes until the phase changes. */
const skip = (g: State) => { const at = `${g.season}.${g.phase}`; let h = pass(g); while (`${g.season}.${g.phase}` === at && !g.over) h = g.bar ? play(g, { do: 'points', n: 0 }) : pass(g); return h; };

describe('the deck', () => {
  it('has the right number of cards', () => {
    const size = (k: Kind, on?: Kind) => OG_CARDS.filter((c) => c.kind === k && (!on || c.on === on)).reduce((n, c) => n + c.copies!, 0);
    expect([size('help'), size('estate'), size('court'), size('promo')]).toEqual([31, 28, 27, 30]);
    expect([size('promo', 'help'), size('promo', 'estate'), size('promo', 'court')]).toEqual([10, 10, 10]);
    expect(new Set(OG_CARDS.map((c) => c.id)).size).toBe(49);
  });
  it('opens with 25 rubles each and two help cards per player', () => {
    for (const n of [2, 3, 4]) { const g = og(n); expect(g.players.every((p) => p.rubles === 25)).toBe(true); expect(g.market.map((s) => card(s.id).kind)).toEqual(Array(n * 2).fill('help')); }
  });
});

describe('phases', () => {
  it('starts each phase with the right seat, and moves the markers left each round', () => {
    for (const [n, want] of [[2, ['0101', '1010']], [3, ['0120', '1201']], [4, ['0123', '1230']]] as const) {
      const g = og(n), got = ['', '']; for (let i = 0; i < 8; i++) { got[g.season - 1] += g.now; skip(g); } expect(got).toEqual(want);
    }
  });
  it('lets you back in after passing, and ends when everyone passes in a row', () => {
    const g = og(3); pass(g); pass(g); expect(g.now).toBe(2);
    play(g, { do: 'keep', key: g.market[0]!.key }); pass(g); expect(g.now).toBe(1);
    play(g, { do: 'keep', key: g.market[0]!.key }); expect(g.phase).toBe(0);
    pass(g); pass(g); expect(g.phase).toBe(0); expect(pass(g).payday?.phase).toBe('help'); expect(g.phase).toBe(1);
  });
  it('pays only its own kind, and nothing for promotions', () => {
    const g = og(); give(g, 0, { cards: ['og-intern', 'og-barn', 'og-chonk', 'og-butler'], rubles: 0 }); const rows = [0, 1, 2, 3].map(() => skip(g).payday?.rows[0]);
    expect(rows).toEqual([{ rubles: 9, fame: 1 }, { rubles: 0, fame: 2 }, { rubles: 6, fame: 3 }, undefined]);
  });
  it('fills the table to eight, then ages and discards what nobody took', () => {
    const g = og(); expect(g.market.length).toBe(4); skip(g); expect(g.market.length).toBe(8); skip(g); skip(g); expect(g.market.every((s) => !s.off)).toBe(true);
    const old = g.market.map((s) => s.key); skip(g);
    expect(g.season).toBe(2); expect(g.market.every((s) => s.off === 1)).toBe(true); expect(g.market.map((s) => s.key).sort()).toEqual(old.sort());
    for (let i = 0; i < 4; i++) skip(g); expect(g.market.length).toBe(8); expect(g.market.every((s) => !s.off && card(s.id).kind === 'help')).toBe(true);
  });
});

describe('prices', () => {
  const p = (...cards: string[]) => ({ ...og().players[0]!, cards });
  it('adds up every reduction: 20 − old − copy − cousin = 17', () => expect(price(p('og-cathedral', 'og-cousin'), 'og-cathedral', 1)).toBe(17));
  it('applies them to promotions too: 15 − 5 − old − cousin = 8', () => expect(price(p('og-outhouse', 'og-cousin'), 'og-chapel', 1, 'og-outhouse')).toBe(8));
  it('gives 1 off nobles with a bribed doorman, and counts every copy', () => { expect(price(p('og-doorman', 'og-mid', 'og-mid'), 'og-mid')).toBe(4); expect(price(p('og-doorman'), 'og-tsarina')).toBe(23); });
  it('never goes under 1', () => { expect(price(p('og-baron'), 'og-saint', 0, 'og-baron')).toBe(1); expect(price(p('og-tavern'), 'og-tavern', 1)).toBe(1); });
  it('counts a cardboard palace as 6', () => { expect(price(p(), 'og-cardboard')).toBe(2); expect(price(p('og-cardboard'), 'og-gift', 0, 'og-cardboard')).toBe(7); });
  it('ignores all this outside og', () => expect(price(p('mid', 'mid'), 'mid')).toBe(7));
});

describe('promotions', () => {
  const t = (id: string, ...cards: string[]) => targets({ ...og().players[0]!, cards }, id);
  it('match help by symbol, with one wildcard', () => { expect(t('og-cousin', 'og-intern', 'og-watch', 'og-powder')).toEqual(['og-powder', 'og-intern']); expect(t('og-butler', 'og-intern')).toEqual([]); });
  it('replace any estate or noble, but never another promotion', () => { expect(t('og-wing', 'og-barn', 'og-gift', 'og-tavern')).toEqual(['og-barn', 'og-tavern']); expect(t('og-tsarina', 'og-heir', 'og-decaf')).toEqual(['og-heir']); });
  it('says what is missing', () => { const g = og(); market(g, 'og-cousin'); expect(whyNot(g, { do: 'buy', key: 't0' })).toBe('It replaces an Unpaid Intern. You have none.'); });
});

describe('special cards', () => {
  it('box seats pay per noble, the tax moose per help, promotions included', () => {
    const p = { ...og().players[0]!, cards: ['og-box', 'og-tax', 'og-heir', 'og-intern', 'og-butler'] };
    expect(income(p, 'estate')).toEqual({ rubles: 2, fame: 0 }); expect(income(p, 'court')).toEqual({ rubles: 1 + 2, fame: 0 });
  });
  it('a second sleeve holds a fourth card', () => {
    const g = og(); market(g, 'og-mid'); give(g, 0, { hand: ['og-mid', 'og-mid', 'og-mid'] }); expect(whyNot(g, { do: 'keep', key: 't0' })).toMatch(/full/);
    give(g, 0, { cards: ['og-closet'] }); expect(sleeveSize(g.players[0]!)).toBe(4); expect(whyNot(g, { do: 'keep', key: 't0' })).toBe('');
  });
  it('the tavern sells up to 5 prestige each, after estates pay, starting with that phase’s first seat', () => {
    const g = og(); skip(g); give(g, 0, { cards: ['og-tavern', 'og-tavern'], rubles: 23 }); give(g, 1, { cards: ['og-tavern', 'og-outhouse'], rubles: 9 });
    expect(whyNot(g, { do: 'points', n: 1 })).toBe('The tavern is closed.'); pass(g); expect(pass(g).payday?.phase).toBe('estate');
    expect(g).toMatchObject({ phase: 1, now: 1, bar: [1, 0] }); expect(moves(g).length).toBe(5); expect(whyNot(g, { do: 'end' })).toMatch(/tavern/); expect(whyNot(g, { do: 'points', n: 5 })).toMatch(/can’t/); expect(whyNot(g, { do: 'points', n: 0.5 })).toMatch(/can’t/);
    play(g, { do: 'points', n: 4 }); expect(g.players[1]).toMatchObject({ rubles: 1, fame: 5 });
    play(g, { do: 'points', n: 10 }); expect(g.players[0]).toMatchObject({ rubles: 3, fame: 10 }); expect(g.phase).toBe(2); expect(g.bar).toBeUndefined();
  });
  it('a tower draws once a round, in the estates phase, and then pays nothing', () => {
    const g = og(); give(g, 0, { cards: ['og-tower', 'og-tower'], rubles: 50 }); give(g, 1, { cards: ['og-tower'] }); expect(canPeek(g)).toBe(false); skip(g);
    expect(g.now).toBe(1); const top = g.piles.court.at(-1)!, h = play(g, { do: 'peek', pile: 'court' }); expect(h.id).toBe(top); expect(g.peek).toBe(top); expect(g.now).toBe(1);
    expect(viewFor(g, 0).peek).toBe(top); /* Everyone sees what the tower drew. */
    for (const m of [{ do: 'end' }, { do: 'peek', pile: 'help' }, { do: 'keep', key: g.market[0]!.key }] as const) expect(whyNot(g, m)).toMatch(/drew/);
    const k = play(g, { do: 'keep', key: PEEKED }); expect(g.players[1]!.hand).toEqual([top]); expect(hideFrom(k, 0).id).toBeUndefined(); expect(g.now).toBe(0);
    play(g, { do: 'peek', pile: 'help' }); play(g, { do: 'toss' }); expect(g.now).toBe(1); expect(canPeek(g)).toBe(false); pass(g);
    g.piles.estate = ['og-barn']; expect(whyNot(g, { do: 'peek', pile: 'estate' })).toMatch(/last card/); expect(canPeek(g)).toBe(true);
    expect(pass(g).payday?.rows).toEqual([{ rubles: 0, fame: 1 }, { rubles: 0, fame: 0 }]);
    skip(g); skip(g); expect(g.season).toBe(2); expect(g.players.every((p) => !p.peeks)).toBe(true);
  });
  it('buys straight from the tower at full price', () => { const g = og(); skip(g); give(g, 1, { cards: ['og-tower'], rubles: 9 }); g.piles.court.push('og-mid'); play(g, { do: 'peek', pile: 'court' }); play(g, { do: 'buy', key: PEEKED }); expect(g.players[1]).toMatchObject({ rubles: 2, cards: ['og-tower', 'og-mid'] }); });
});

describe('the end', () => {
  it('plays out the round once a pile runs out', () => {
    const g = og(); market(g); g.piles.estate = ['og-barn']; skip(g); expect(g).toMatchObject({ last: true, over: false, phase: 1 }); expect(g.market.length).toBe(1);
    skip(g); skip(g); expect(g.over).toBe(false); expect(skip(g).gameOver).toBe(true);
  });
  it('stops at once when the last help lands, because that closes the round', () => { const g = og(); market(g); for (const _ of [0, 1, 2]) skip(g); market(g); g.piles.help = ['og-intern']; expect(skip(g).gameOver).toBe(true); });
  it('scores different nobles 1, 3, 6... up to 55, money by tens, and 5 off per card in hand', () => {
    expect([0, 1, 2, 3, 9, 10, 14].map((n) => noblePoints('og', n))).toEqual([0, 1, 3, 6, 45, 55, 55]);
    const g = og(); g.last = true; g.phase = 3; g.first = g.now = 1; market(g); give(g, 0, { fame: 10, rubles: 29, cards: ['og-heir', 'og-heir', 'og-mid', 'og-saint'], hand: ['og-barn', 'og-barn'] });
    skip(g); expect(g.players[0]!.end).toEqual({ payday: 10, nobles: 6, purse: 2, sleeve: -10 }); expect(g.players[0]!.total).toBe(8);
  });
});

it('never runs out of season names', () => { expect(seasonName(7)).toBe(SEASONS[0]); });
it('leaks nothing but pile sizes', () => { const g = og(3); while (!g.over) { const v = viewFor(g, 0); expect(v).not.toHaveProperty('piles'); expect(v).not.toHaveProperty('seed'); expect(v.stock.court).toBe(g.piles.court.length); expect(v.players[1]!.hand).toEqual([]); play(g, botMove(g, 'random')); } });
