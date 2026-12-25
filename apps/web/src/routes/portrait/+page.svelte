<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { PARTS, drawPortrait, randomPortrait, type Part, type Portrait } from '@moose/moose';
  import { messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Icon from '#lib/Icon.svelte';
  import { noise } from '#lib/noise.ts';

  const TITLES = ['Just Moose', 'Viscount of Naps', 'Duchess of Laval', 'Baron of Parking', 'Marquise of Mud', 'Count of Leftovers', 'Highness, Allegedly'];
  const me = app.me!;
  let p = $state<Portrait>({ ...me.portrait } as Portrait), name = $state(me.name === 'Some Moose' ? '' : me.name), title = $state(me.title), err = $state(''), busy = $state(false);
  const then = $derived(page.url.searchParams.get('then')), next = $derived(then?.startsWith('/') && !then.startsWith('//') ? then : '/you');
  async function done(e: SubmitEvent) {
    e.preventDefault();
    if (!name.trim()) { err = 'You need a name. Even a bad one.'; document.getElementById('name')?.focus(); return; }
    busy = true;
    try { await app.save({ name, title, portrait: $state.snapshot(p) }); await goto(next); } catch (x) { err = messageOf(x); }
    busy = false;
  }
</script>
<main class="screen">
  <div class="maker">{@html drawPortrait(p)}{#if me.drawn}<a class="icon back" href="/you" aria-label="Back"><Icon name="back" /></a>{/if}<button type="button" class="btn small" onclick={() => { p = randomPortrait(); noise('honk'); }}><Icon name="dice" />Make it worse</button></div>
  <h1 style="font-size:27px">Draw yourself. Sorry.</h1>
  <form class="stack" novalidate onsubmit={done}>
    <label class="f"><span>Name</span><input id="name" maxlength="16" autocomplete="nickname" bind:value={name} /></label>
    <label class="f"><span>Title</span><select bind:value={title}>{#each TITLES as t (t)}<option>{t}</option>{/each}</select></label>
    <p class="err" role="alert">{err}</p>
    <div class="opts">{#each Object.entries(PARTS) as [k, part] (k)}<fieldset><legend>{part.label}</legend><div class="chips">{#each Object.entries(part.options) as [v, label] (v)}<button type="button" aria-pressed={p[k as Part] === v} onclick={() => (p = { ...p, [k]: v })}>{label}</button>{/each}</div></fieldset>{/each}</div>
    <button class="btn main wide" disabled={busy}>It’s perfect</button>
  </form>
</main>
