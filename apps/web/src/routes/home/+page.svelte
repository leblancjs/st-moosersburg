<script lang="ts">
  import { goto } from '$app/navigation';
  import type { Home } from '@moose/shared';
  import { api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import GameRow from '#lib/GameRow.svelte';
  import Head from '#lib/Head.svelte';
  import Icon from '#lib/Icon.svelte';
  import SoloSheet from '#lib/SoloSheet.svelte';
  import Tabs from '#lib/Tabs.svelte';
  let home = $state.raw<Home>(), err = $state(''), solo = $state(false), code = $state(false), typed = $state('');
  const load = () => api<Home>('/games').then((h) => { home = h; err = ''; }, (e) => (err = messageOf(e)));
  $effect(() => { void load(); const t = setInterval(() => { if (!document.hidden) void load(); }, 10_000); return () => clearInterval(t); });
  const games = $derived(home?.games ?? []), mine = $derived(games.filter((g) => g.status === 'active' && g.now === g.you).sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity)));
  const others = $derived(games.filter((g) => g.status === 'lobby' || (g.status === 'active' && g.now !== g.you))), done = $derived(games.filter((g) => g.status === 'done'));
</script>
<svelte:document onvisibilitychange={() => { if (!document.hidden) void load(); }} />
<main class="screen tabbed">
  <Head title={`sup, ${app.me?.name ?? ''}`}><a class="icon" href="/rules" aria-label="How to play"><Icon name="help" /></a></Head>
  {#if err}<p class="err" role="alert">{err}</p>{/if}
  {#each home?.invites ?? [] as i (i.id)}<a class="game" href="/j/{i.code}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>{i.from} saved you a seat</b><br /><span class="mute">{i.name}</span></span><span class="btn small">Look</span></a>{/each}
  {#if mine.length}<section class="stack"><h2>THEY’RE WAITING</h2>{#each mine as g (g.id)}<GameRow game={g} />{/each}</section>{/if}
  {#if others.length}<section class="stack"><h2>Not your problem yet</h2>{#each others as g (g.id)}<GameRow game={g} />{/each}</section>{/if}
  {#if home && !mine.length && !others.length}<div class="panel center stack"><h2>No games. Suspicious.</h2><p>Start one with friends, or bully the computer.</p></div>{/if}
  <div class="row"><a class="btn main" href="/new"><Icon name="plus" />New game</a><button class="btn" onclick={() => (solo = true)}><Icon name="bot" />Play the computer</button></div>
  {#if code}<form class="row" onsubmit={(e) => { e.preventDefault(); if (typed.trim()) void goto(`/j/${encodeURIComponent(typed.trim().toUpperCase())}`); }}><label class="f" style="flex:1"><span class="sr">Invitation code</span><input bind:value={typed} placeholder="MUD-7Q4K" autocapitalize="characters" autocomplete="off" /></label><button class="btn small">Go</button></form>
  {:else}<button class="link" onclick={() => (code = true)}>I have an invitation code</button>{/if}
  {#if done.length}<section class="stack"><h2>Finished</h2>{#each done as g (g.id)}<GameRow game={g} />{/each}</section>{/if}
</main>
<Tabs />
{#if solo}<SoloSheet onclose={() => (solo = false)} />{/if}
