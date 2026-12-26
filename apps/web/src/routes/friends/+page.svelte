<script lang="ts">
  import type { Friend } from '@moose/shared';
  import { api, messageOf } from '#lib/api.ts';
  import { ago, app, share } from '#lib/app.svelte.ts';
  import Avatar from '#lib/Avatar.svelte';
  import Head from '#lib/Head.svelte';
  import Icon from '#lib/Icon.svelte';
  import Sheet from '#lib/Sheet.svelte';
  import Tabs from '#lib/Tabs.svelte';
  let friends = $state.raw<Friend[]>(), picked = $state.raw<Friend | null>(null), err = $state('');
  const load = () => api<Friend[]>('/friends').then((f) => (friends = f), (e) => (err = messageOf(e)));
  $effect(() => { void load(); });
  async function drop(f: Friend) { try { await api(`/friends/${f.id}`, undefined, 'DELETE'); picked = null; await load(); } catch (e) { app.say(messageOf(e)); } }
</script>
<main class="screen tabbed">
  <Head title="Friends" />
  {#if err}<p class="err" role="alert">{err}</p><button class="btn wide" onclick={() => { err = ''; void load(); }}>Try again</button>{/if}
  {#if friends?.length}<div class="panel">{#each friends as f (f.id)}<div class="person"><button style="border:0;background:none;padding:0" onclick={() => (picked = f)} aria-label={`About ${f.name}`}><Avatar portrait={f.portrait} /></button><div><b>{f.name}</b><span class="mute">{f.title}<br />{ago(f.seenAt)}</span></div><a class="btn small" href="/new?with={f.id}">Play</a></div>{/each}</div>
  {:else if friends}<div class="panel center stack"><h2>Nobody. Relatable.</h2><p>Send your link to someone who owes you.</p></div>{/if}
  <div class="panel stack"><h2>Add a friend</h2><p>Send your link. They become your friend when they open it.</p><button class="btn wide" onclick={() => share(`${location.origin}/f/${app.me?.friendCode}`, 'Be my moose friend')}><Icon name="link" />Send my link</button><p class="mute">You are also friends with anyone you have played with. We never read your contacts.</p></div>
</main>
<Tabs />
{#if picked}{const f = $derived(picked)}<Sheet label={f.name} onclose={() => (picked = null)}><div class="row" style="flex-wrap:nowrap"><Avatar portrait={f.portrait} xl /><div><h2>{f.name}</h2><p class="mute">{f.title}</p></div></div><a class="btn main wide" href="/new?with={f.id}">Play together</a><button class="link" onclick={() => drop(f)}>Stop being friends</button></Sheet>{/if}
