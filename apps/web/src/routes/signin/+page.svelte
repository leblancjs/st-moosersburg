<script lang="ts">
  /* One page, two steps, no passwords. A typed code, not a link: a link would open outside the installed app. */
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { drawCard } from '@moose/moose';
  import { ApiError, api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Head from '#lib/Head.svelte';

  let step = $state<'email' | 'code'>('email');
  let email = $state(''), otp = $state(''), err = $state(''), busy = $state(false);
  const then = $derived(page.url.searchParams.get('then')), after = $derived(then?.startsWith('/') && !then.startsWith('//') ? then : '/home');
  const TITLE = { email: 'email pls', code: 'go check your email' };

  const to = (s: typeof step) => { step = s; err = ''; otp = ''; };
  async function act(e: SubmitEvent, what: () => Promise<void>) {
    e.preventDefault(); if (busy) return;
    err = ''; busy = true;
    try { await what(); } catch (x) { err = x instanceof ApiError && x.status === 429 && x.message.startsWith('Too many') ? 'Too many tries. Wait a minute.' : messageOf(x); }
    busy = false;
  }
  const addressed = () => { email = email.trim(); if (/^\S+@\S+\.\S+$/.test(email)) return true; err = 'Enter an email like jo@example.com.'; return false; };
  const coded = () => { otp = otp.trim(); if (/^\d{6}$/.test(otp)) return true; err = 'Enter all six digits.'; return false; };
  async function inside() {
    const me = await app.load();
    if (!me) throw new Error('That did not work. Try again.');
    await goto(me.drawn ? after : `/portrait?then=${encodeURIComponent(after === '/home' ? '/alerts' : after)}`, { replaceState: true });
  }
  const send = async () => { if (!addressed()) return; await api('/auth/email-otp/send-verification-otp', { email, type: 'sign-in' }); to('code'); };
  const code = async () => { if (!coded()) return; await api('/auth/sign-in/email-otp', { email, otp }); await inside(); };
  async function guest() { busy = true; try { await app.anyone(); await goto('/portrait?then=/home'); } catch (x) { err = messageOf(x); } busy = false; }
</script>
<main class="screen">
  <Head title={TITLE[step]} back={app.me ? '/you' : '/'} />
  {#if !app.config?.email}<p class="demo">Email isn’t set up on this server yet, so only guests can play for now.</p>
  {:else if step === 'email'}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, send)}><p>{app.me?.guest ? 'Add an email to keep your moose and play on other devices.' : 'We send you a six-digit code. New here or coming back, it’s the same door.'}</p><label class="f"><span>Email</span><input type="email" autocomplete="email" autocapitalize="none" bind:value={email} /></label><p class="err" role="alert">{err}</p><button class="btn main wide" disabled={busy}>Send me a code</button></form>
  {:else}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, code)}><p>We sent a code to <b>{email}</b>.</p><label class="f"><span>Six-digit code</span><input inputmode="numeric" maxlength="6" autocomplete="one-time-code" bind:value={otp} style="font-size:28px;letter-spacing:.3em" /></label><p class="err" role="alert">{err}</p><button class="btn main wide" disabled={busy}>Continue</button><button type="button" class="link" onclick={() => to('email')}>Wrong email, or no code</button></form>
  {/if}
  {#if !app.me && step === 'email'}<button class="btn wide" disabled={busy} onclick={guest}>Play without an account</button>{/if}
  <div class="push-down" style="width:58%;margin-inline:auto;margin-bottom:-28px">{@html drawCard('butler', { frame: false })}</div>
</main>
