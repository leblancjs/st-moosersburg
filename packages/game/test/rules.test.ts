import { describe, expect, it } from 'vitest';
import { CARDS, HEAD_START, RULES, apply, botMove, card, hideFrom, moves, newGame, play, price, ranking, sleeveSize, targets, viewFor, whyNot, type Level, type Mode, type State } from '../src/index.ts';

const MODES: Mode[] = ['og', 'paced', 'bitty'];
const give = (g: State, seat: number, x: Partial<State['players'][number]>) => Object.assign(g.players[seat]!, x);
const market = (g: State, ...ids: string[]) => { g.market = ids.map((id, i) => ({ key: `t${i}`, id, off: 0 })); };
const total = (g: State) => g.market.length + Object.values(g.piles).flat().length + g.players.reduce((n, p) => n + p.cards.length + p.hand.length, 0);

describe('setup', () => {
  it('is the same game for the same seed', () => { expect(newGame(3, 'paced', 5)).toEqual(newGame(3, 'paced', 5)); expect(newGame(3, 'paced', 5).market).not.toEqual(newGame(3, 'paced', 6).market); });
  it('gives each seat its head start', () => { expect(newGame(4, 'bitty', 1).players.map((p) => p.rubles - RULES.start)).toEqual(HEAD_START.bitty[4]); });
  it('refuses odd tables', () => { expect(() => newGame(1, 'paced', 1)).toThrow(); expect(() => newGame(5, 'paced', 1)).toThrow(); });
});

describe('a turn', () => {
  it('buys a card and pays for it', () => {
    const g = newGame(2, 'paced', 1); market(g, 'intern'); const had = g.players[0]!.rubles;
    const { state, happening } = apply(g, { do: 'buy', key: 't0' });
    expect(state.players[0]).toMatchObject({ rubles: had - 4, cards: ['intern'] });
    expect(happening).toMatchObject({ seat: 0, id: 'intern', paid: 4 });
    expect(g.players[0]!.cards).toEqual([]);
  });
  it('refuses what you cannot afford, and cards that are gone', () => {
    const g = newGame(2, 'paced', 1); market(g, 'tsarina'); give(g, 0, { rubles: 20 });
    expect(whyNot(g, { do: 'buy', key: 't0' })).toBe('You are 2 short.');
    expect(() => play(g, { do: 'buy', key: 't0' })).toThrow('You are 2 short.');
    expect(whyNot(g, { do: 'buy', key: 'nope' })).toBe('That card is gone.');
  });
  it('holds three cards up a sleeve, and plays them later at full price', () => {
    const g = newGame(2, 'paced', 1); market(g, 'barn'); give(g, 0, { hand: ['mid', 'mid'], rubles: 8 }); g.market[0]!.off = 2;
    play(g, { do: 'keep', key: 't0' });
    expect(whyNot(g, { do: 'keep', key: g.market[0]?.key ?? '' })).toMatch(/gone|full/);
    play(g, { do: 'play', id: 'barn' });
    expect(g.players[0]).toMatchObject({ rubles: 0, cards: ['barn'], hand: ['mid', 'mid'] });
  });
  it('promotes a card of the right kind for the difference', () => {
    const g = newGame(2, 'paced', 1); market(g, 'butler'); give(g, 0, { cards: ['barn'], rubles: 30 });
    expect(whyNot(g, { do: 'buy', key: 't0' })).toBe('You have no help to promote.');
    give(g, 0, { cards: ['barn', 'intern', 'samovar'] });
    expect(targets(g.players[0]!, 'butler')).toEqual(['samovar', 'intern']);
    expect(whyNot(g, { do: 'buy', key: 't0' })).toBe('Choose which card gets promoted.');
    play(g, { do: 'buy', key: 't0', over: 'samovar' });
    expect(g.players[0]).toMatchObject({ rubles: 26, cards: ['barn', 'intern', 'butler'] });
  });
  it('never charges less than 1', () => { expect(price(newGame(2, 'paced', 1).players[0]!, 'butler', 3, 'samovar')).toBe(1); });
});

describe('paced', () => {
  it('gives two actions, then passes the turn', () => {
    const g = newGame(3, 'paced', 1); market(g, 'watch', 'watch'); play(g, { do: 'buy', key: 't0' }); expect(g.now).toBe(0);
    play(g, { do: 'buy', key: 't1' }); expect(g.now).toBe(1);
  });
  it('pays after two rounds, discounts leftovers and moves the start', () => {
    const g = newGame(2, 'paced', 1); give(g, 0, { cards: ['decaf', 'barn'], rubles: 0 });
    for (let i = 0; i < 3; i++) expect(play(g, { do: 'end' }).payday).toBeUndefined();
    expect(play(g, { do: 'end' }).payday?.rows[0]).toEqual({ rubles: 4, fame: 2 });
    expect(g).toMatchObject({ season: 2, now: 1 }); expect(g.market.every((s) => s.off === 1)).toBe(true);
  });
});

describe('bitty', () => {
  it('passes the turn after each action, and a pass puts you out of the phase', () => {
    const g = newGame(2, 'bitty', 1); market(g, 'watch', 'watch', 'watch');
    play(g, { do: 'buy', key: 't0' }); expect(g.now).toBe(1);
    play(g, { do: 'end' }); expect(g.now).toBe(0);
    play(g, { do: 'buy', key: 't1' }); expect(g.now).toBe(0);
    expect(play(g, { do: 'end' }).payday).toMatchObject({ phase: 'help', rows: [{ rubles: 4, fame: 0 }, { rubles: 0, fame: 0 }] });
    expect(g.phase).toBe(1);
  });
  it('pays promoted cards with the kind they replaced', () => {
    const g = newGame(2, 'bitty', 1); give(g, 0, { cards: ['butler', 'opera'] });
    play(g, { do: 'end' }); expect(play(g, { do: 'end' }).payday?.rows[0]).toEqual({ rubles: 6, fame: 0 });
  });
  it('skips anyone who could only pass', () => {
    const g = newGame(2, 'bitty', 1); market(g, 'tsarina'); give(g, 1, { rubles: 0, hand: ['tsarina', 'tsarina', 'tsarina'] }); give(g, 0, { rubles: 0 });
    play(g, { do: 'keep', key: 't0' }); expect(g.phase + g.now).toBeGreaterThan(-1); expect(g.out[1] || g.phase === 1).toBe(true);
  });
});

describe('secrets', () => {
  it('never shows the deck, the seed or another sleeve', () => {
    const g = newGame(2, 'paced', 1); market(g, 'tsarina', 'wing'); const h = play(g, { do: 'keep', key: 't0' });
    const v = viewFor(g, 1); expect(v).not.toHaveProperty('piles'); expect(v).not.toHaveProperty('seed');
    expect(v.players[0]).toMatchObject({ hand: [], sleeve: 1 }); expect(JSON.stringify(v)).not.toContain('tsarina');
    expect(hideFrom(h, 1).id).toBeUndefined(); expect(viewFor(g, 0).players[0]!.hand).toEqual(['tsarina']);
  });
});

describe('the end', () => {
  it('counts nobles, spare rubles and what is stuck up a sleeve', () => {
    const g = newGame(2, 'paced', 1); g.season = 6; g.lap = 2; g.step = 1; g.now = 1;
    give(g, 0, { fame: 10, rubles: 25, cards: ['mid', 'mid', 'title', 'barn'], hand: ['intern'] });
    expect(play(g, { do: 'end' }).gameOver).toBe(true);
    /* 10 + (2 fame barn + 3 fame title), two different nobles, 25 + 2 + 2 + 3 rubles, one card stuck */
    expect(g.players[0]!.end).toEqual({ payday: 15, nobles: 6, purse: 3, sleeve: -4 }); expect(g.players[0]!.total).toBe(20);
    expect(ranking(g)).toEqual([0, 1]); expect(whyNot(g, { do: 'end' })).toBe('The game is over.');
  });
});

describe.each(MODES)('a thousand %s games', (mode) => {
  it('always finish, never lose a card or go broke, and only offer legal moves', () => {
    const levels: Level[] = ['random', 'basic', 'sharp'];
    for (let i = 0; i < 1000; i++) {
      const n = 2 + (i % 3), g = newGame(n, mode, i + 1), deck = total(g); let steps = 0;
      while (!g.over) {
        if (++steps > 600) throw new Error(`Game ${i} will not end`);
        const m = botMove(g, levels[(i + g.now) % 3]!); expect(whyNot(g, m)).toBe(''); const paidOver = 'over' in m && m.over ? 1 : 0;
        play(g, m); if (g.players.some((p) => p.rubles < 0 || p.hand.length > sleeveSize(p) + 1)) throw new Error('Broke a rule');
        if (mode === 'paced' && !paidOver && total(g) > deck) throw new Error('Cards appeared from nowhere');
      }
      if (mode === 'paced') expect(g.turns).toBe(12 * n);
    }
  }, 60_000);
  /* og has no head start, like the original. Seats are shuffled instead, so there is nothing to tune. */
  it.skipIf(mode === 'og')('gives every seat a fair chance', () => {
    for (const n of [2, 3, 4]) {
      const wins = Array<number>(n).fill(0), games = 900;
      for (let i = 0; i < games; i++) { const g = newGame(n, mode, i * 7919 + 13); while (!g.over) play(g, botMove(g, 'basic')); wins[ranking(g)[0]!]! += 1 / games; }
      for (const w of wins) expect(Math.abs(w - 1 / n)).toBeLessThan(0.1);
    }
  }, 60_000);
});

it('has a deck that makes sense', () => {
  expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
  for (const c of CARDS) { expect(c.pays + c.fame).toBeGreaterThan(0); expect(c.kind === 'promo').toBe(!!c.on); expect(card(c.id)).toBe(c); }
  expect(moves(newGame(2, 'paced', 1)).at(-1)).toEqual({ do: 'end' });
});
