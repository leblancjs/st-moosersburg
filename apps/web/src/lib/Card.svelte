<script lang="ts">
  import { KINDS, card, type Kind } from '@moose/game';
  import { drawCard } from '@moose/moose';
  import { count } from './app.svelte.ts';
  import Icon from './Icon.svelte';
  import Purse from './Purse.svelte';

  let { id, size = 's', off = 0, still = false, dear = false, fresh = false, domId, onclick }: { id: string; size?: 's' | 'm' | 'l'; off?: number; still?: boolean; dear?: boolean; fresh?: boolean; domId?: string; onclick?: () => void } = $props();
  const BAND: Record<Kind, string> = { help: '', estate: 'stripe', court: 'black', promo: 'dots' };
  const c = $derived(card(id)), cost = $derived(Math.max(1, c.cost - off)), svg = $derived(drawCard(id, { still }));
  const label = $derived([c.name, KINDS[c.kind].name, `costs ${cost}`, c.pays && `${count(c.pays, 'ruble')} each payday`, c.fame && `${c.fame} prestige each payday`].filter(Boolean).join(', '));
</script>
<svelte:element this={onclick ? 'button' : 'div'} role={onclick ? undefined : 'img'} class={['card', size, BAND[c.kind], { dear, deal: fresh }]} id={domId} aria-label={label} {onclick}>
  <span class="cost"><span class="coin">{cost}</span>{#if off}<s style="text-decoration:none">−{off}</s>{/if}</span>
  <span class="kind"><Icon name={`k-${c.kind}`} /></span>
  <div class="pic">
    {#if size !== 's'}<p class="meme">{c.cap[0]}</p>{/if}
    {@html svg}
    {#if size !== 's'}<p class="meme">{c.cap[1]}</p>{/if}
  </div>
  {#if size !== 's'}<h3>{c.name}</h3>{/if}
  <div class="gain"><Purse rubles={c.pays} fame={c.fame} hideZero /></div>
</svelte:element>
