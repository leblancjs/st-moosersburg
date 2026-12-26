<script lang="ts">
  import type { GameSummary } from '@moose/shared';
  import { count, timeLeft } from './app.svelte.ts';
  import Avatar from './Avatar.svelte';
  let { game: g }: { game: GameSummary } = $props();
  const mine = $derived(g.status === 'active' && g.now === g.you), others = $derived(g.seats.filter((_, i) => i !== g.you));
  const left = $derived(g.deadline ? `, ${timeLeft(g.deadline)} left` : '');
  const line = $derived(
    g.status === 'lobby' ? `Lobby, ${count(g.seats.length, 'moose', 'moose')} so far`
    : g.status === 'done' ? `${g.winner === g.you ? 'You' : g.seats[g.winner!]?.name} won by ${g.margin}`
    : mine ? `${g.of ? `Season ${g.season} of ${g.of}` : `Round ${g.season}`}${left}` : `Waiting for ${g.seats[g.now!]?.name}${left}`);
</script>
<a class={["game", { mine }]} href="/g/{g.id}"><span class="heads">{#each (others.length ? others : g.seats).slice(0, 3) as s, i (i)}<Avatar portrait={s.portrait} still />{/each}</span><span><b>{g.name}</b><br /><span class={{ mute: !mine }}>{line}</span></span></a>
