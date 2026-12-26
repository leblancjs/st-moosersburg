<script lang="ts">
  /* One page, four steps. Everything uses typed codes, not links: a link would open outside the installed app. */
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { drawCard } from '@moose/moose';
  import { PASSWORD } from '@moose/shared';
  import { ApiError, api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  import Head from '#lib/Head.svelte';
  import Password from '#lib/Password.svelte';

  type Step = 'password' | 'email' | 'code' | 'forgot' | 'reset';
  let step = $state<Step>(page.url.searchParams.get('new') !== null || app.me?.guest ? 'email' : 'password');
  let email = $state(''), password = $state(''), otp = $state(''), err = $state(''), busy = $state(false);
  const then = $derived(page.url.searchParams.get('then')), after = $derived(then?.startsWith('/') && !then.startsWith('//') ? then : '/home');
  const TITLE: Record<Step, string> = { password: 'who are you', email: 'email pls', code: 'go check your email', forgot: 'forgot it already?', reset: 'go check your email' };

  const to = (s: Step) => { step = s; err = ''; otp = ''; password = ''; };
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
    const last = me.drawn ? after : `/portrait?then=${encodeURIComponent(after === '/home' ? '/alerts' : after)}`;
    await goto(me.hasPassword ? last : `/password?then=${encodeURIComponent(last)}`, { replaceState: true });
  }
  const signIn = () => api('/auth/sign-in/email', { email, password }).then(inside);
  const enter = async () => { if (!addressed()) return; if (!password) { err = 'And the password.'; return; } await signIn(); };
  const send = async () => { if (!addressed()) return; await api('/auth/email-otp/send-verification-otp', { email, type: 'sign-in' }); to('code'); };
  const code = async () => { if (!coded()) return; await api('/auth/sign-in/email-otp', { email, otp }); await inside(); };
  const forgot = async () => { if (!addressed()) return; await api('/auth/email-otp/request-password-reset', { email }); to('reset'); };
  const reset = async () => {
    if (!coded()) return;
    if (password.length < PASSWORD.min) { err = `At least ${PASSWORD.min} characters.`; return; }
    await api('/auth/email-otp/reset-password', { email, otp, password }); app.say('New password saved.'); await signIn();
  };
  async function guest() { busy = true; try { await app.anyone(); await goto('/portrait?then=/home'); } catch (x) { err = messageOf(x); } busy = false; }
</script>
{#snippet address()}<label class="f"><span>Email</span><input type="email" autocomplete="username" autocapitalize="none" bind:value={email} /></label>{/snippet}
{#snippet digits()}<label class="f"><span>Six-digit code</span><input inputmode="numeric" maxlength="6" autocomplete="one-time-code" bind:value={otp} style="font-size:28px;letter-spacing:.3em" /></label>{/snippet}
{#snippet oops()}<p class="err" role="alert">{err}</p>{/snippet}
<main class="screen">
  <Head title={TITLE[step]} back={app.me ? '/you' : '/'} />
  {#if !app.config?.email}<p class="demo">Email isn’t set up on this server yet, so only guests can play for now.</p>
  {:else if step === 'password'}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, enter)}>{@render address()}<Password label="Password" bind:value={password} />{@render oops()}<button class="btn main wide" disabled={busy}>Sign in</button><button type="button" class="link" onclick={() => to('forgot')}>Forgot my password</button></form>
    <button class="btn wide" onclick={() => to('email')}>I’m new here</button>
    <button class="link" onclick={() => to('email')}>Email me a code instead</button>
  {:else if step === 'email'}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, send)}><p>{app.me?.guest ? 'Add an email to keep your moose and play on other devices.' : 'We send you a six-digit code. New here or coming back, it’s the same door.'}</p>{@render address()}{@render oops()}<button class="btn main wide" disabled={busy}>Send me a code</button></form>
    <button class="link" onclick={() => to('password')}>I have a password</button>
  {:else if step === 'code'}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, code)}><p>We sent a code to <b>{email}</b>.</p>{@render digits()}{@render oops()}<button class="btn main wide" disabled={busy}>Continue</button><button type="button" class="link" onclick={() => to('email')}>Wrong email, or no code</button></form>
  {:else if step === 'forgot'}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, forgot)}><p>It happens. We send you a code, you pick a new one.</p>{@render address()}{@render oops()}<button class="btn main wide" disabled={busy}>Send me a reset code</button><button type="button" class="link" onclick={() => to('password')}>Wait, I remember</button></form>
  {:else}
    <form class="panel stack" novalidate onsubmit={(e) => act(e, reset)}><p>If <b>{email}</b> has an account, a code is on its way.</p>{@render digits()}<input type="hidden" autocomplete="username" value={email} /><Password label="New password" bind:value={password} fresh /><p class="mute">At least {PASSWORD.min} characters. This signs out your other devices.</p>{@render oops()}<button class="btn main wide" disabled={busy}>Save it and let me in</button><button type="button" class="link" onclick={() => to('forgot')}>Wrong email, or no code</button></form>
  {/if}
  {#if !app.me && (step === 'password' || step === 'email')}<button class="btn wide" disabled={busy} onclick={guest}>Play without an account</button>{/if}
  <div class="push-down" style="width:58%;margin-inline:auto;margin-bottom:-28px">{@html drawCard('butler', { frame: false })}</div>
</main>
