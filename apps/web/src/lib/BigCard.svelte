<script lang="ts">
  import Card from './Card.svelte';
  import { noise } from './noise.ts';
  let { id, off = 0 }: { id: string; off?: number } = $props();
  const HONKS = ['HONK', 'mrrrgh', 'bruh', 'no', 'AAAA', 'how dare'];
  let box: HTMLElement, word = $state(''), timer: ReturnType<typeof setTimeout>;
  export function honk() {
    const art = box.querySelector('.art');
    art?.classList.remove('honking'); void art?.getBoundingClientRect(); art?.classList.add('honking');
    word = HONKS[Math.floor(Math.random() * HONKS.length)]!; clearTimeout(timer); timer = setTimeout(() => (word = ''), 1100); noise('honk');
  }
</script>
<div class="bigcard" bind:this={box}>
  <button class="bigface" onclick={honk} aria-label="Honk"><Card {id} {off} size="l" /></button>
  {#if word}<span class="honk">{word}</span>{/if}
</div>
