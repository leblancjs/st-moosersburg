<script lang="ts">
  import { app } from '#lib/app.svelte.ts';
  import type { Mode } from '@moose/game';
  import Card from '#lib/Card.svelte';
  import Head from '#lib/Head.svelte';
  let mode = $state<Mode>('paced');
  const STEPS: Record<Mode, [string, string, string][]> = {
    paced: [['samovar', 'Do two things', 'On your turn, take two actions. Buy a card, slip one up your sleeve for later, or play one from your sleeve.'], ['decaf', 'Payday', 'After everyone has had two turns, the season ends. Every card you own pays rubles, prestige or both.']],
    bitty: [['samovar', 'Do one thing', 'Buy a card, slip one up your sleeve, or play one from it. Then it’s the next moose’s turn. Pass, and you’re out until the next phase.'], ['decaf', 'Four phases', 'Help, estates, nobles, promotions. A phase ends when everyone is out, and only that kind of card pays.']],
  };
  const REST: [string, string, string][] = [['butler', 'Promote', 'A dotted card replaces one you own. You pay only the difference.'], ['barn', 'Leftovers get cheaper', 'Cards nobody bought cost 1 less next season.'], ['tsarina', 'The final count', 'Add 3 for each different noble and 1 per 10 rubles. Lose 4 for each card still up your sleeve.']];
</script>
<main class="screen">
  <Head title="How to be rich" back={app.me ? '/home' : '/'} />
  <div class="seg"><button aria-pressed={mode === 'paced'} onclick={() => (mode = 'paced')}>Big turns</button><button aria-pressed={mode === 'bitty'} onclick={() => (mode = 'bitty')}>Small turns</button></div>
  <p>{mode === 'paced' ? 'Six seasons, two turns in each.' : 'Four seasons, four phases in each.'} Most prestige at the end wins.</p>
  <ol class="steps">{#each [...STEPS[mode], ...REST] as [id, title, text] (title)}<li><Card {id} /><div><h2>{title}</h2><p>{text}</p></div></li>{/each}</ol>
  <a class="btn main wide" href={app.me ? '/home' : '/'}>Sure, ok</a>
</main>
