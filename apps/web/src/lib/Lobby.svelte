<script lang="ts">
  import { goto } from '$app/navigation';
  import { LEVELS } from '@moose/game';
  import { PACES, type Friend, type GameDetail } from '@moose/shared';
  import { api, messageOf } from './api.ts';
  import { ago, app, count, share } from './app.svelte.ts';
  import Avatar from './Avatar.svelte';
  import Head from './Head.svelte';
  import Icon from './Icon.svelte';
  import { noise } from './noise.ts';
  let { game: g, act }: { game: GameDetail; act: (what: string, body?: unknown) => Promise<boolean> } = $props();
  let friends = $state.raw<Friend[]>([]), asked = $state<string[]>([]), busy = $state(false), before = 0;
  $effect(() => { api<Friend[]>('/friends').then((f) => (friends = f), () => {}); });
  $effect(() => { const n = g.seats.length; if (before && n > before) { app.say(`${g.seats.at(-1)!.name} trots in.`); noise('honk'); } before = n; });
  const ok = $derived(g.fillBots || g.seats.length > 1);
  async function leave() { try { await api(`/games/${g.id}/leave`, {}); await goto('/home'); } catch (e) { app.say(messageOf(e)); } }
</script>
<main class="screen">
  <Head title={g.name} back="/home" />
  <div class="panel stack center"><p class="mute">Invitation code</p><p class="invite">{g.code}</p><button class="btn small" onclick={() => share(`${location.origin}/j/${g.code}`, `Sit at my table: ${g.name}`)}><Icon name="link" />Send the link</button></div>
  <div class="seatrow" style="grid-template-columns:repeat({g.size},minmax(0,1fr))">{#each { length: g.size } as _, i (i)}{const s = $derived(g.seats[i])}<div>{#if s}<Avatar portrait={s.portrait} /><b>{s.name}</b><small>{i ? 'Ready' : 'Host'}</small>{:else}<span class="av empty">?</span><b>Empty</b><small>{g.fillBots ? 'Computer' : 'Waiting'}</small>{/if}</div>{/each}</div>
  <p class="mute center">{g.mode === 'paced' ? 'Big turns' : 'Small turns'}. {PACES[g.pace].name}.{g.fillBots ? ` Computers: ${LEVELS[g.level].name.toLowerCase()}.` : ''}</p>
  {#if friends.length}<div class="panel"><h2>Invite a friend</h2>{#each friends as f (f.id)}<div class="person"><Avatar portrait={f.portrait} still /><div><b>{f.name}</b><span class="mute">{ago(f.seenAt)}</span></div>{#if g.seats.some((s) => s.userId === f.id)}<span class="mute">Seated</span>{:else}<button class="btn small" disabled={asked.includes(f.id) || g.seats.length >= g.size} onclick={async () => { if (await act('invite', { userId: f.id })) asked = [...asked, f.id]; }}>{asked.includes(f.id) ? 'Asked' : 'Invite'}</button>{/if}</div>{/each}</div>{/if}
  <button class="link" onclick={leave}>{g.seats.length === 1 ? 'Cancel this table' : 'Leave this table'}</button>
  <div class="bar"><p><b>{count(g.seats.length, 'moose', 'moose')} seated</b>{!ok ? 'You need at least 2.' : !g.host ? 'The host starts the game.' : g.seats.length < g.size ? (g.fillBots ? 'Computers take the rest.' : 'You can start now.') : 'Everyone is here.'}</p>{#if g.host}<button class="btn main" disabled={!ok || busy} onclick={async () => { busy = true; await act('start'); busy = false; }}>Start</button>{/if}</div>
</main>
