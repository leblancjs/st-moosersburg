<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { LEVELS, MODES } from '@moose/game';
  import { PACES, type NewGame } from '@moose/shared';
  import { api, messageOf } from '#lib/api.ts';
  import Head from '#lib/Head.svelte';
  import ModePicker from '#lib/ModePicker.svelte';
  import Switch from '#lib/Switch.svelte';
  const NAMES = ['The Swamp Senate', 'Lunch Break Feud', 'The Cheese Accord', 'Mud & Monarchy', 'Family Dinner, Continued'];
  const friend = page.url.searchParams.get('with');
  let o = $state<NewGame>({ name: NAMES[Math.floor(Math.random() * NAMES.length)]!, seats: friend ? 2 : 4, mode: 'paced', pace: 'day', again: true, fillBots: true, level: 'basic' }), err = $state(''), busy = $state(false);
  async function make(e: SubmitEvent) {
    e.preventDefault(); busy = true;
    try { const { id } = await api<{ id: string }>('/games', { ...$state.snapshot(o), name: o.name.trim() || NAMES[0] }); if (friend) await api(`/games/${id}/invite`, { userId: friend }); await goto(`/g/${id}`, { replaceState: true }); }
    catch (x) { err = messageOf(x); busy = false; }
  }
</script>
<main class="screen">
  <Head title="Start a game" back="/home" />
  <form class="stack" onsubmit={make}>
    <div class="panel stack"><label class="f"><span>Name of the table</span><input maxlength="28" bind:value={o.name} /></label><fieldset><legend><b>Seats</b></legend><div class="seg" style="margin-top:6px">{#each [2, 3, 4] as n (n)}<button type="button" aria-pressed={o.seats === n} onclick={() => (o.seats = n)}>{n}</button>{/each}</div></fieldset></div>
    <div class="panel"><ModePicker bind:mode={o.mode} /></div>
    <fieldset class="panel choice"><legend>Pace</legend>{#each Object.entries(PACES) as [k, p] (k)}<label><input type="radio" name="pace" value={k} bind:group={o.pace} /><span><b>{p.name}</b><span class="mute">{p.blurb}</span></span></label>{/each}</fieldset>
    {#if o.mode !== 'paced' && (o.pace === 'day' || o.pace === 'hours')}<p class="demo">{MODES[o.mode].name} at this pace can take {o.mode === 'og' ? 'months. Literally' : 'weeks'}. Big turns suit it better.</p>{/if}
    <div class="panel">
      <Switch title="Keep the table going" note="Deals a new game when this one ends." first checked={o.again} onchange={(v) => (o.again = v)} />
      <Switch title="Computers fill empty seats" note="A butler plays for anyone who runs out of time, either way." checked={o.fillBots} onchange={(v) => (o.fillBots = v)} />
      {#if o.fillBots}<label class="toggle"><span><b>How clever</b></span><select bind:value={o.level}>{#each Object.entries(LEVELS) as [k, l] (k)}<option value={k}>{l.name}</option>{/each}</select></label>{/if}
    </div>
    <p class="err" role="alert">{err}</p>
    <button class="btn main wide" disabled={busy}>Make the lobby</button>
  </form>
</main>
