<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { drawCard } from '@moose/moose';
  import { api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Head from '#lib/Head.svelte';

  let email = $state(''), sent = $state(false), otp = $state(''), err = $state(''), busy = $state(false), shown = $state('');
  const then = $derived(page.url.searchParams.get('then')), after = $derived(then?.startsWith('/') && !then.startsWith('//') ? then : '/home');

  async function act(what: () => Promise<void>) { err = ''; busy = true; try { await what(); } catch (e) { err = messageOf(e); } busy = false; }
  const send = () => act(async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { err = 'Enter an email like jo@example.com.'; return; }
    await api('/auth/email-otp/send-verification-otp', { email: email.trim(), type: 'sign-in' });
    sent = true;
    if (app.config?.showCodes) shown = (await api<{ code: string | null }>(`/dev/code?email=${encodeURIComponent(email.trim())}`)).code ?? '';
  });
  const enter = () => act(async () => {
    if (!/^\d{6}$/.test(otp.trim())) { err = 'Enter all six digits.'; return; }
    await api('/auth/sign-in/email-otp', { email: email.trim(), otp: otp.trim() });
    const me = await app.load();
    await goto(me?.drawn ? after : `/portrait?then=${encodeURIComponent(after === '/home' ? '/alerts' : after)}`, { replaceState: true });
  });
  const guest = () => act(async () => { await app.anyone(); await goto('/portrait?then=/home'); });
</script>
<main class="screen">
  <Head title={sent ? 'go check your email' : 'email pls'} back={app.me ? '/you' : '/'} />
  {#if sent}
    <form class="panel stack" novalidate onsubmit={(e) => { e.preventDefault(); void enter(); }}>
      <p>We sent a code to <b>{email}</b>.</p>
      {#if shown}<p class="demo">No email on this test server. Your code is <b>{shown}</b>.</p>{/if}
      <label class="f"><span>Six-digit code</span><input inputmode="numeric" maxlength="6" autocomplete="one-time-code" bind:value={otp} style="font-size:28px;letter-spacing:.3em" /></label>
      <p class="err" role="alert">{err}</p>
      <button class="btn main wide" disabled={busy}>Continue</button>
      <button type="button" class="link" onclick={() => { sent = false; otp = ''; shown = ''; err = ''; }}>Wrong email, or no code</button>
    </form>
  {:else}
    <form class="panel stack" novalidate onsubmit={(e) => { e.preventDefault(); void send(); }}>
      <p>{app.me?.guest ? 'Add an email to keep your moose and play on other devices.' : 'We send you a six-digit code. There is no password to forget.'}</p>
      {#if app.config?.email}
        <label class="f"><span>Email</span><input type="email" autocomplete="email" bind:value={email} /></label>
        <p class="err" role="alert">{err}</p>
        <button class="btn main wide" disabled={busy}>Send me a code</button>
      {:else}<p class="demo">Email isn’t set up on this server yet, so only guests can play for now.</p>{/if}
    </form>
    {#if !app.me}<button class="btn wide" disabled={busy} onclick={guest}>Play without an account</button><p class="mute center">New here or coming back, it’s the same door.</p>{/if}
  {/if}
  <div class="push-down" style="width:58%;margin-inline:auto;margin-bottom:-28px">{@html drawCard('butler', { frame: false })}</div>
</main>
