<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { drawCard } from '@moose/moose';
  import { PASSWORD } from '@moose/shared';
  import { api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Head from '#lib/Head.svelte';
  import Password from '#lib/Password.svelte';
  const had = app.me!.hasPassword, then = page.url.searchParams.get('then'), next = then?.startsWith('/') && !then.startsWith('//') ? then : '/you';
  let current = $state(''), password = $state(''), err = $state(''), busy = $state(false);
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (had && !current) { err = 'We need the old one first.'; return; }
    if (password.length < PASSWORD.min) { err = `At least ${PASSWORD.min} characters.`; return; }
    busy = true; err = '';
    try { await api('/me/password', { password, ...(had ? { current } : {}) }); await app.load(); app.say('Password saved.'); await goto(next, { replaceState: true }); } catch (x) { err = messageOf(x); }
    busy = false;
  }
</script>
<main class="screen">
  <Head title={had ? 'Change your password' : 'Pick a password'} back={then ? undefined : '/you'} />
  <form class="panel stack" novalidate onsubmit={save}>
    <input type="text" autocomplete="username" value={app.me?.email ?? ''} readonly hidden />
    {#if had}<Password label="Current password" bind:value={current} />{:else}<p>So you don’t need a code every time.</p>{/if}
    <Password label="New password" bind:value={password} fresh />
    <p class="mute">At least {PASSWORD.min} characters.{had ? ' This signs out your other devices.' : ''}</p>
    <p class="err" role="alert">{err}</p>
    <button class="btn main wide" disabled={busy}>Save it</button>
  </form>
  {#if had}<p class="mute center">Forgot it? Sign out, then choose “Forgot my password”.</p>{:else if then}<a class="link center" href={next}>Skip, I like codes</a>{/if}
  <div class="push-down" style="width:58%;margin-inline:auto;margin-bottom:-28px">{@html drawCard('sideye', { frame: false })}</div>
</main>
