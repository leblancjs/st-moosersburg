<script lang="ts">
  import { goto } from '$app/navigation';
  import { drawCard } from '@moose/moose';
  import { app } from '#lib/app.svelte.ts';
  import SoloSheet from '#lib/SoloSheet.svelte';
  let solo = $state(false), code = $state(false), typed = $state('');
  $effect(() => { if (app.me && !solo) void goto('/home', { replaceState: true }); });
</script>
<main class="screen">
  <div class="hero">{#each ['sideye', 'reply', 'baron'] as id (id)}{@html drawCard(id, { frame: false })}{/each}</div>
  <div class="stack center"><h1 class="big-meme" style="font-size:54px">ST. MOOSERSBURG</h1><p>A card game about rich moose. Drawn by nobody qualified.</p></div>
  <div class="stack push-down">
    <a class="btn main wide" href="/signin">ok let me in</a>
    <button class="btn wide" onclick={() => (solo = true)}>Play the computer first</button>
    {#if code}<form class="row" onsubmit={(e) => { e.preventDefault(); if (typed.trim()) void goto(`/j/${encodeURIComponent(typed.trim().toUpperCase())}`); }}><label class="f" style="flex:1"><span class="sr">Invitation code</span><input bind:value={typed} placeholder="MUD-7Q4K" autocapitalize="characters" autocomplete="off" /></label><button class="btn small">Go</button></form>
    {:else}<p class="center"><button class="link" onclick={() => (code = true)}>I have an invitation code</button></p>{/if}
  </div>
</main>
{#if solo}<SoloSheet onclose={() => (solo = false)} />{/if}
