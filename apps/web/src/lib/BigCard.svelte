<script lang="ts">
  import { OG_CARDS, card, partner } from '@moose/game';
  import Card from './Card.svelte';
  import { noise } from './noise.ts';
  let { id, off = 0, cost }: { id: string; off?: number; cost?: number } = $props();
  const HONKS = ['HONK', 'mrrrgh', 'bruh', 'no', 'AAAA', 'how dare'];
  const c = $derived(card(id));
  const line = $derived(
    c.mark && c.on ? `${c.mark} Replaces the ${partner(id)} or the Wig Powderer.`
    : c.on ? `Replaces any ${c.on === 'court' ? 'noble' : c.on} that isn’t a promotion.`
    : c.mark && !c.perk ? `${c.mark} Can become the ${OG_CARDS.find((o) => o.on === 'help' && o.mark === c.mark)?.name}.` : '');
  let box: HTMLElement, word = $state(''), timer: ReturnType<typeof setTimeout>;
  export function honk() {
    const art = box.querySelector('.art');
    art?.classList.remove('honking'); void art?.getBoundingClientRect(); art?.classList.add('honking');
    word = HONKS[Math.floor(Math.random() * HONKS.length)]!; clearTimeout(timer); timer = setTimeout(() => (word = ''), 1100); noise('honk');
  }
</script>
<div class="bigcard" bind:this={box}>
  <button class="bigface" onclick={honk} aria-label="Honk"><Card {id} {off} {cost} size="l" /></button>
  {#if word}<span class="honk">{word}</span>{/if}
</div>
{#if c.perk}<p class="center"><b>{c.perk.text}</b></p>{/if}
{#if line}<p class="center">{line}</p>{/if}
