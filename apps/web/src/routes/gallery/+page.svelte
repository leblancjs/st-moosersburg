<script lang="ts">
  import { CARDS, KINDS, OG_CARDS, card, type Kind } from '@moose/game';
  import { app } from '#lib/app.svelte.ts';
  import BigCard from '#lib/BigCard.svelte';
  import Card from '#lib/Card.svelte';
  import Head from '#lib/Head.svelte';
  import Sheet from '#lib/Sheet.svelte';
  import Tabs from '#lib/Tabs.svelte';
  let kind = $state<Kind | 'all'>('all'), og = $state(false), seen = $state('');
  const cards = $derived((og ? OG_CARDS : CARDS).filter((c) => kind === 'all' || c.kind === kind));
</script>
<main class="screen tabbed">
  <Head title="Bad art gallery" back={app.me ? undefined : '/'} />
  <div class="seg"><button aria-pressed={!og} onclick={() => (og = false)}>House deck</button><button aria-pressed={og} onclick={() => (og = true)}>OG deck</button></div>
  <div class="seg"><button aria-pressed={kind === 'all'} onclick={() => (kind = 'all')}>All</button>{#each Object.entries(KINDS) as [k, v] (k)}<button aria-pressed={kind === k} onclick={() => (kind = k as Kind)}>{v.many}</button>{/each}</div>
  {#if kind !== 'all'}<p>{KINDS[kind].blurb}</p>{/if}
  <div class="grid2">{#each cards as c (c.id)}<Card id={c.id} size="m" onclick={() => (seen = c.id)} />{/each}</div>
</main>
{#if app.me}<Tabs />{/if}
{#if seen}<Sheet label={card(seen).name} onclose={() => (seen = '')}><BigCard id={seen} /><button class="btn wide" onclick={() => (seen = '')}>Back to the gallery</button></Sheet>{/if}
