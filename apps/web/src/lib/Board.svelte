<script lang="ts">
  import { KINDS, OG, PEEKED, PHASES, RULES, barLimit, canPeek, card, income, price, seasonName, seasonsIn, sleeveSize, targets, whyNot, type Happening, type Move, type Payday, type Slot, type View } from '@moose/game';
  import { untrack } from 'svelte';
  import type { GameDetail } from '@moose/shared';
  import { app, count, timeLeft } from './app.svelte.ts';
  import Avatar from './Avatar.svelte';
  import BigCard from './BigCard.svelte';
  import Card from './Card.svelte';
  import Icon from './Icon.svelte';
  import { noise } from './noise.ts';
  import Purse from './Purse.svelte';
  import Sheet from './Sheet.svelte';

  let { game, view: g, busy, move, act }: { game: GameDetail; view: View; busy: boolean; move: (m: Move) => Promise<void>; act: (what: string) => Promise<boolean> } = $props();
  type Open = { is: 'market'; key: string; id: string; off: number } | { is: 'sleeve' | 'mine'; id: string } | { is: 'seat'; seat: number } | { is: 'log' | 'end' | 'bar' } | { is: 'pay'; pay: Payday; next: () => void };
  let open = $state.raw<Open | null>(null), over = $state<string>(), sips = $state(0), said = $state<Record<number, string>>({});
  const me = $derived(g.players[g.you]!), inc = $derived(income(me)), go = $derived(!busy && !g.over && g.now === g.you), others = $derived(g.players.map((_, i) => i).filter((i) => i !== g.you));
  const seat = (i: number) => game.seats[i]!, nameOf = (i: number) => (i === g.you ? 'You' : seat(i).name);
  const og = $derived(g.mode === 'og'), tower = $derived(go && canPeek(g));
  const honk = $derived(game.honk && Date.now() - game.honk.at < 9000 ? game.honk : null);

  function look(o: Open) {
    if (o.is === 'market' || o.is === 'sleeve') { const t = targets(me, o.id); over = t?.find((x) => price(me, o.id, o.is === 'market' ? o.off : 0, x) <= me.rubles) ?? t?.[0]; }
    open = o;
  }
  /* The tower and the tavern want an answer before anything else. */
  const decide = () => { if (g.peek) look({ is: 'market', key: PEEKED, id: g.peek, off: 0 }); else if (g.bar) { sips = 0; open = { is: 'bar' }; } };
  $effect(() => { if (go && (g.peek || g.bar)) untrack(decide); });
  $effect(() => { if (g.last && !g.over) untrack(() => app.say('A pile ran out. This is the last round!')); });
  const close = () => { const o = open; open = null; if (o?.is === 'pay') o.next(); };
  const send = (m: Move) => { open = null; void move(m); };
  const end = () => { if (app.me?.prefs.confirm && open?.is !== 'end') open = { is: 'end' }; else send({ do: 'end' }); };
  const asMove = (o: Open): Move => { const more = over ? { over } : {}; return o.is === 'market' ? { do: 'buy', key: o.key, ...more } : { do: 'play', id: (o as { id: string }).id, ...more }; };

  /** Sends a copy of the card from the market to whoever took it. */
  export function fly(h: Happening) {
    const from = h.key && document.getElementById(`m-${h.key}`), to = document.getElementById(h.seat === g.you ? 'court' : `seat-${h.seat}`);
    if (!from || !to || app.still) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), c = from.cloneNode(true) as HTMLElement;
    c.removeAttribute('id'); c.classList.add('fly'); c.classList.remove('deal'); c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px` }); document.body.append(c);
    c.animate([{ transform: 'none' }, { transform: `translate(${(b.left - a.left) * 0.4}px,${(b.top - a.top) * 0.4 - 60}px) rotate(-14deg) scale(1.1)`, offset: 0.4 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) rotate(6deg) scale(${Math.min(0.8, b.width / a.width)})`, opacity: 0.4 }], { duration: 520, easing: 'ease-in-out' }).onfinish = () => c.remove();
  }
  /** What the others mumble, and payday. Resolves once you have seen it. */
  export function react(h: Happening): Promise<void> | undefined {
    if (h.seat !== g.you) said = { [h.seat]: h.do === 'pass' ? 'Pass' : h.do === 'end' ? 'done' : h.do === 'keep' ? 'sneaky' : h.do === 'peek' ? 'ooh' : h.do === 'toss' ? 'ew' : h.do === 'points' ? (h.n ? 'cheers' : 'just water') : (h.paid ?? 0) > 14 ? 'BEHOLD' : ['mine', 'lol', 'yoink'][g.turns % 3]! };
    if (!h.payday) return;
    noise('coin');
    const pay = h.payday, r = pay.rows[g.you]!;
    if (pay.phase) { app.say(`${KINDS[pay.phase].many} pay you ${[r.rubles && count(r.rubles, 'ruble'), r.fame && `${r.fame} prestige`].filter(Boolean).join(' and ') || 'nothing'}.`); return; }
    return new Promise((next) => { open = { is: 'pay', pay, next }; });
  }
</script>

{#snippet row(slots: Slot[])}<div class="market">{#each slots as m (m.key)}<Card id={m.id} off={m.off} cost={price(me, m.id, m.off)} domId="m-{m.key}" fresh dear={go && !g.bar && card(m.id).kind !== 'promo' ? me.rubles < price(me, m.id, m.off) : go && !g.bar && !(targets(me, m.id) ?? []).some((o) => price(me, m.id, m.off, o) <= me.rubles)} onclick={() => look({ is: 'market', ...m })} />{:else}<p class="mute" style="grid-column:1/-1">Nothing here. You bought it all.</p>{/each}</div>{/snippet}
{#snippet purse(p: { rubles: number; fame: number })}<Purse rubles={p.rubles} fame={p.fame} />{/snippet}

<main class="screen table">
  <header class="head"><a class="icon" href="/home" aria-label="Back to games"><Icon name="back" /></a><div style="flex:1"><h1 style="font-size:21px">{seasonName(g.season)}</h1><span class="mute">{og ? (g.last ? 'Last round!' : `Round ${g.season}`) : `Season ${g.season}/${seasonsIn(g.mode)}`}{g.mode === 'paced' ? `, round ${g.lap}/2` : ''}{game.deadline ? `, ${timeLeft(game.deadline)} left` : ''}</span></div><button class="icon" aria-label="What happened" onclick={() => (open = { is: 'log' })}><Icon name="log" /></button><a class="icon" href="/rules?mode={g.mode}&back=/g/{game.id}" aria-label="How to play"><Icon name="help" /></a></header>
  {#if g.mode !== 'paced'}<div class="phase" aria-label="Phase">{#each PHASES as k, i (k)}<span class={{ cur: i === g.phase }} aria-current={i === g.phase ? 'step' : undefined}>{KINDS[k].many}{#if og}<small>{g.stock[k]} left</small>{/if}</span>{/each}</div>{/if}
  <div class="seats">{#each others as i (i)}{const p = $derived(g.players[i]!)}<button class={["seat", { now: g.now === i && !g.over, out: g.mode === 'bitty' && g.out[i] }]} id="seat-{i}" onclick={() => (open = { is: 'seat', seat: i })} aria-label={`${seat(i).name}, ${p.rubles} rubles, ${p.fame} prestige. See the court.`}>{#if honk?.seat === i}<span class="bubble">{honk.text}</span>{:else if said[i]}<span class="bubble">{said[i]}</span>{/if}<Avatar portrait={seat(i).portrait} /><b>{seat(i).name}</b><span class="nums">{@render purse(p)}</span></button>{/each}</div>
  <section class="felt" aria-label="Market">{#if og}{@render row(g.market.filter((m) => !m.off))}{#if g.market.some((m) => m.off)}<p class="mute old">Last round’s leftovers, 1 off. Gone after this round.</p>{@render row(g.market.filter((m) => m.off))}{/if}{:else}{@render row(g.market)}{/if}</section>
  {#if tower}<button class="btn small" onclick={() => (open = { is: 'mine', id: 'og-tower' })}>Your Nosy Tower can peek</button>{/if}
  <section>
    <div class="lineup"><h2 style="font-size:19px">Your court</h2><span class="mute">Next payday <span class="nums" style="display:inline-flex;gap:8px;vertical-align:-2px;color:var(--ink)">{@render purse(inc)}</span></span></div>
    <div class="court" id="court">{#each me.hand as id, i (i)}<Card {id} still onclick={() => look({ is: 'sleeve', id })} />{/each}{#each { length: Math.max(0, sleeveSize(me) - me.hand.length) } as _, i (i)}<span class="slot">Sleeve</span>{/each}{#each me.cards.toReversed() as id, i (i)}<Card {id} still onclick={() => (open = { is: 'mine', id })} />{/each}</div>
  </section>
  <div class={["bar", { go }]}>
    {#if go}<p><b>YOUR TURN</b><span class="nums">{@render purse(me)}{#if g.mode === 'paced'}<span class="acts" role="img" aria-label={`${count(g.left, 'action')} left`}>{#each { length: RULES.actions } as _, i (i)}<i class={{ used: i >= g.left }}></i>{/each}</span>{/if}</span></p>{#if g.peek || g.bar}<button class="btn" onclick={decide}>{g.peek ? 'See the card' : 'To the tavern'}</button>{:else}<button class="btn" onclick={end}>{g.mode !== 'paced' || g.left === RULES.actions ? 'Pass' : 'End turn'}</button>{/if}
    {:else}<p><b>{g.over ? 'That’s it' : g.now === g.you ? 'Hang on' : `${seat(g.now).name} is “thinking”`}</b><span class="nums">{@render purse(me)}</span></p>{#if !busy && !g.over && !seat(g.now).bot}<button class="btn" onclick={() => { noise('honk'); void act('honk'); }}>Honk</button>{/if}{/if}
  </div>
</main>

{#if open}{const o = $derived(open)}
  <Sheet label={'id' in o ? card(o.id).name : o.is === 'seat' ? seat(o.seat).name : 'Details'} onclose={close} pay={o.is === 'pay'}>
    {#if o.is === 'market' || o.is === 'sleeve'}
      {const off = $derived(o.is === 'market' ? o.off : 0)}{const t = $derived(targets(me, o.id))}{const no = $derived(go ? whyNot(g, asMove(o)) : 'Wait for your turn.')}
      {#if o.is === 'market' && o.key === PEEKED}<h2 class="center">The tower drew this</h2>{/if}<BigCard id={o.id} {off} cost={price(me, o.id, off)} />
      {#if t?.length}<fieldset><legend><b>Which one gets promoted?</b></legend><div class="chips" style="margin-top:6px">{#each t as x (x)}<button aria-pressed={over === x} onclick={() => (over = x)}>{card(x).name}, pay {price(me, o.id, off, x)}</button>{/each}</div></fieldset>{/if}
      <p class="center">{no || `You have ${count(me.rubles, 'ruble')}.`}</p>
      <div class="row"><button class="btn main" disabled={!!no} onclick={() => send(asMove(o))}>{o.is === 'market' ? 'Buy' : 'Play'} for {price(me, o.id, off, over)}</button>{#if o.is === 'market'}<button class="btn" disabled={!go || !!whyNot(g, { do: 'keep', key: o.key })} onclick={() => { send({ do: 'keep', key: o.key }); app.say('Up your sleeve. Playing it later costs full price.'); }}>Up my sleeve</button>{/if}</div>
      {#if o.is === 'market' && o.key === PEEKED}<button class="btn wide" disabled={!go} onclick={() => send({ do: 'toss' })}>Toss it</button>{:else}<button class="link" onclick={close}>Back to the table</button>{/if}
    {:else if o.is === 'mine'}
      <BigCard id={o.id} />{#if o.id === 'og-tower' && tower}<fieldset><legend><b>Draw the top card from</b></legend><div class="chips" style="margin-top:6px">{#each PHASES as k (k)}<button disabled={!!whyNot(g, { do: 'peek', pile: k })} onclick={() => send({ do: 'peek', pile: k })}>{KINDS[k].many}</button>{/each}</div></fieldset><p class="center">You then buy it, sleeve it or toss it. That’s your turn.</p>{:else}<p class="center">In your court.</p>{/if}<button class="btn wide" onclick={close}>Back to the table</button>
    {:else if o.is === 'seat'}
      {const p = $derived(g.players[o.seat]!)}{const i = $derived(income(p))}
      <div class="row" style="flex-wrap:nowrap"><Avatar portrait={seat(o.seat).portrait} xl /><div><h2>{seat(o.seat).name}</h2><p class="mute">{seat(o.seat).title}</p><p>Next payday: {count(i.rubles, 'ruble')}, {i.fame} prestige. {count(p.sleeve, 'card')} up the sleeve.</p></div></div>
      <div class="market">{#each p.cards as id, n (n)}<Card {id} still />{:else}<p style="grid-column:1/-1">Owns nothing. Sad.</p>{/each}</div>
      <button class="btn wide" onclick={close}>Back to the table</button>
    {:else if o.is === 'bar'}
      <h2 class="center">The Gossip Tavern</h2><p class="center">Prestige, {OG.barPrice} rubles each. You have {count(me.rubles, 'ruble')}.</p>
      <div class="sips"><button class="btn" aria-label="Less" disabled={!sips} onclick={() => sips--}>−</button><output aria-live="polite">{sips}<small>prestige</small></output><button class="btn" aria-label="More" disabled={sips >= barLimit(me)} onclick={() => sips++}>+</button></div>
      <button class="btn main wide" disabled={!go} onclick={() => send({ do: 'points', n: sips })}>{sips ? `Pay ${sips * OG.barPrice}` : 'Nothing for me'}</button>
    {:else if o.is === 'log'}
      <h2>What happened</h2>
      <ul class="panel" style="max-height:50dvh;overflow:auto">{#each g.log.toReversed().slice(0, 60) as l, i (i)}<li class="person"><div>{#if l.do === 'payday'}<b>{l.phase ? `${KINDS[l.phase].many} paid out` : `${seasonName(l.season)} ended. Payday.`}</b>{:else}{nameOf(l.seat)} {l.do === 'buy' ? `bought ${card(l.id!).name} for ${l.paid}` : l.do === 'play' ? `played ${card(l.id!).name} for ${l.paid}` : l.do === 'keep' ? `slipped ${l.id ? card(l.id).name : 'a card'} up the sleeve` : l.do === 'peek' ? `drew ${card(l.id!).name} with the tower` : l.do === 'toss' ? `tossed ${card(l.id!).name}` : l.do === 'points' ? `bought ${l.n} prestige at the tavern` : 'passed'}{l.over ? `, replacing ${card(l.over).name}` : ''}{/if}</div></li>{:else}<li>Nothing yet. Make it scandalous.</li>{/each}</ul>
      <button class="btn wide" onclick={close}>Back to the table</button>
    {:else if o.is === 'end'}
      <h2>End your turn?</h2>{#if g.mode === 'paced'}<p>You have {count(g.left, 'action')} left.</p>{:else}<p>{og ? 'You can jump back in if anyone else does something.' : 'You’re out until the next phase.'}</p>{/if}<div class="row"><button class="btn main" onclick={end}>End turn</button><button class="btn" onclick={close}>Keep playing</button></div>
    {:else if o.is === 'pay'}
      <div class="center"><h1>PAYDAY</h1><p>{seasonName(o.pay.season)} is over.</p></div>
      <div class="panel">{#each o.pay.rows as r, i (i)}<div class="person"><Avatar portrait={seat(i).portrait} /><div><b>{nameOf(i)}</b><span class="nums mute" style="display:flex;gap:6px">Now {@render purse(g.players[i]!)}</span></div><span class="gain"><Purse rubles={r.rubles} fame={r.fame} plus /></span></div>{/each}</div>
      <button class="btn main wide" onclick={close}>{g.over ? 'See who won' : `On to ${seasonName(g.season).replace(/^The /, 'the ')}`}</button>
    {/if}
  </Sheet>
{/if}
