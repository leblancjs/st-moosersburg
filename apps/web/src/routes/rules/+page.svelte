<script lang="ts">
  import { page } from '$app/state';
  import { MODES, OG_CARDS, type Mode } from '@moose/game';
  import { app } from '#lib/app.svelte.ts';
  import Card from '#lib/Card.svelte';
  import Head from '#lib/Head.svelte';
  import Lesson from '#lib/Lesson.svelte';
  import { LESSONS, WRITTEN } from '#lib/lesson.ts';
  import SoloSheet from '#lib/SoloSheet.svelte';
  const asked = page.url.searchParams.get('mode') ?? '', from = page.url.searchParams.get('back') ?? '';
  /** Back to the table they came from, and nowhere else. */
  const back = /^\/g\/[\w-]+$/.test(from) ? from : app.me ? '/home' : '/';
  let mode = $state<Mode>(asked in MODES ? (asked as Mode) : 'paced'), solo = $state(false);
</script>
<main class="screen">
  <Head title="How to be rich" {back} />
  <div class="seg">{#each Object.entries(MODES) as [k, m] (k)}<button aria-pressed={mode === k} onclick={() => (mode = k as Mode)}>{m.name}</button>{/each}</div>
  <p>{MODES[mode].blurb}</p>
  {#key mode}<Lesson scenes={LESSONS[mode]} />{/key}
  {#if back.startsWith('/g/')}<a class="btn main wide" href={back}>Back to the table</a>{:else}<button class="btn main wide" onclick={() => (solo = true)}>Try it on a computer</button>{/if}
  <section class="panel stack"><h2>In writing</h2><dl class="written">{#each WRITTEN[mode] as [t, d] (t)}<dt>{t}</dt><dd>{d}</dd>{/each}</dl></section>
  {#if mode === 'og'}<section class="stack"><h2>Cards that do things</h2>{#each OG_CARDS.filter((c) => c.perk) as c (c.id)}<div class="does"><Card id={c.id} still /><div><b>{c.name}</b><p>{c.perk!.text}</p></div></div>{/each}</section>{/if}
</main>
{#if solo}<SoloSheet start={mode} onclose={() => (solo = false)} />{/if}
