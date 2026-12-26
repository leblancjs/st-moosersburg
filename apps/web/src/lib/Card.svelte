<script lang="ts">
  import { KINDS, card, type Kind } from '@moose/game';
  import { drawCard } from '@moose/moose';
  import { count } from './app.svelte.ts';
  import Icon from './Icon.svelte';
  import Purse from './Purse.svelte';

  let { id, size = 's', off = 0, still = false, dear = false, fresh = false, cost: asked, domId, onclick }: { id: string; size?: 's' | 'm' | 'l'; off?: number; still?: boolean; dear?: boolean; fresh?: boolean; /** What it costs you, if not the printed price. */ cost?: number; domId?: string; onclick?: () => void } = $props();
  const BAND: Record<Kind, string> = { help: '', estate: 'stripe', court: 'black', promo: 'dots' };
  const MARKS = { '◆': 'diamond', '●': 'circle', '▲': 'triangle', '■': 'square', '✚': 'cross', '★': 'any' };
  const c = $derived(card(id)), cost = $derived(asked ?? Math.max(1, c.cost - off)), cut = $derived(c.cost - cost), svg = $derived(drawCard(id, { still }));
  const label = $derived([c.name, c.on ? `Promotion for ${KINDS[c.on].many.toLowerCase()}` : KINDS[c.kind].name, c.mark && `symbol ${MARKS[c.mark]}`, `costs ${cost}`, c.pays && `${count(c.pays, 'ruble')} each payday`, c.fame && `${c.fame} prestige each payday`, c.perk?.text].filter(Boolean).join(', '));
</script>
<svelte:element this={onclick ? 'button' : 'div'} role={onclick ? undefined : 'img'} class={['card', size, BAND[c.kind], { dear, deal: fresh }]} id={domId} aria-label={label} {onclick}>
  <span class="cost"><span class="coin">{cost}</span>{#if cut > 0}<s style="text-decoration:none">−{cut}</s>{/if}</span>
  <span class={['kind', { up: c.on }]}><Icon name={`k-${c.on ?? c.kind}`} /></span>
  <div class="pic">
    {#if size !== 's'}<p class="meme">{c.cap[0]}</p>{/if}
    {@html svg}
    {#if size !== 's'}<p class="meme">{c.cap[1]}</p>{/if}
  </div>
  {#if size !== 's'}<h3>{c.name}</h3>{/if}
  <div class="gain">{#if c.mark}<span class="mark">{c.mark}</span>{/if}{#if c.perk && c.perk.is !== 'wild'}<span class="tag">{c.perk.tag}</span>{/if}<Purse rubles={c.pays} fame={c.fame} hideZero /></div>
</svelte:element>
