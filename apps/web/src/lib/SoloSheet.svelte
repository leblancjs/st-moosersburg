<script lang="ts">
  import { goto } from '$app/navigation';
  import { LEVELS, type Level, type Mode } from '@moose/game';
  import { untrack } from 'svelte';
  import { api, messageOf } from './api.ts';
  import { app } from './app.svelte.ts';
  import ModePicker from './ModePicker.svelte';
  import Sheet from './Sheet.svelte';
  let { onclose, start = 'paced' }: { onclose: () => void; start?: Mode } = $props();
  let bots = $state(2), level = $state<Level>('basic'), mode = $state<Mode>(untrack(() => start)), busy = $state(false);
  async function go(e: SubmitEvent) {
    e.preventDefault(); busy = true;
    try { await app.anyone(); const { id } = await api<{ id: string }>('/games/solo', { bots, level, mode }); await goto(`/g/${id}`); } catch (x) { app.say(messageOf(x)); busy = false; }
  }
</script>
<Sheet label="Play the computer" {onclose}>
  <h2>Play the computer</h2>
  <p>It has no friends either.</p>
  <form class="stack" onsubmit={go}>
    <fieldset><legend><b>How many</b></legend><div class="seg" style="margin-top:6px">{#each [1, 2, 3] as n (n)}<button type="button" aria-pressed={bots === n} onclick={() => (bots = n)}>{n}</button>{/each}</div></fieldset>
    <fieldset class="choice"><legend>How clever</legend>{#each Object.entries(LEVELS) as [k, l] (k)}<label><input type="radio" name="level" value={k} bind:group={level} /><span><b>{l.name}</b><span class="mute">{l.blurb}</span></span></label>{/each}</fieldset>
    <ModePicker bind:mode />
    <button class="btn main wide" disabled={busy}>Deal the cards</button>
  </form>
  <button class="link" onclick={onclose}>Never mind</button>
</Sheet>
