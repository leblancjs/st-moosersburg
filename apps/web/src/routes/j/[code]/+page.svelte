<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { PACES, type InvitePreview } from '@moose/shared';
  import { api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Avatar from '#lib/Avatar.svelte';
  import Head from '#lib/Head.svelte';
  const code = $derived(page.params.code!);
  let inv = $state.raw<InvitePreview>(), err = $state(''), busy = $state(false);
  $effect(() => { api<InvitePreview>(`/invite/${encodeURIComponent(code)}`).then((i) => { if (i.member) void goto(`/g/${i.id}`, { replaceState: true }); else inv = i; }, (e) => (err = messageOf(e))); });
  async function sit() {
    busy = true;
    try {
      const me = await app.anyone(), { id } = await api<{ id: string }>('/games/join', { code });
      await goto(me.drawn ? `/g/${id}` : `/portrait?then=/g/${id}`);
    } catch (e) { err = messageOf(e); }
    busy = false;
  }
</script>
<main class="screen">
  <Head title="You got dragged into this" back="/" />
  {#if inv}
    <div class="panel stack center"><div class="heads" style="justify-content:center">{#each inv.seats as s, i (i)}<Avatar portrait={s.portrait} />{/each}</div><h2>{inv.host.name} {inv.open ? 'saved you a seat' : 'started without you'}</h2><p>{inv.name}. {inv.size} seats. {PACES[inv.pace].name}.</p></div>
    {#if inv.open}<div class="panel stack"><p class="err" role="alert">{err}</p><button class="btn main wide" disabled={busy} onclick={sit}>Take my seat</button>{#if !app.me}<p class="mute">No account needed. Add an email later to keep your moose.</p><a class="link center" href="/signin?then=/j/{code}">I already have an account</a>{/if}</div>
    {:else}<a class="btn main wide" href="/home">Start my own table</a>{/if}
  {:else}<div class="panel stack"><p role="alert">{err || 'Finding your table…'}</p>{#if err}<a class="btn wide" href="/home">Back</a>{/if}</div>{/if}
</main>
