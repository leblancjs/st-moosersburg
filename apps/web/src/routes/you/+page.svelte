<script lang="ts">
  import { goto } from '$app/navigation';
  import type { Prefs } from '@moose/shared';
  import { isOn, turnOff, turnOn } from '#lib/alerts.ts';
  import { api, messageOf } from '#lib/api.ts';
  import { app, count } from '#lib/app.svelte.ts';
  import Avatar from '#lib/Avatar.svelte';
  import Head from '#lib/Head.svelte';
  import Icon from '#lib/Icon.svelte';
  import InstallSheet from '#lib/InstallSheet.svelte';
  import Sheet from '#lib/Sheet.svelte';
  import Switch from '#lib/Switch.svelte';
  import Tabs from '#lib/Tabs.svelte';
  let on = $state(false), install = $state(false), leaving = $state(false);
  const me = $derived(app.me!), p = $derived(me.prefs);
  $effect(() => { void isOn().then((v) => (on = v)); });
  $effect(() => { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (app.me && tz && app.me.prefs.tz !== tz) void app.pref('tz', tz); });
  async function alerts(want: boolean) {
    on = want;
    if (!want) { await turnOff().catch(() => {}); return; }
    const no = await turnOn(); if (no) { on = false; if (no === 'install') install = true; else app.say(no); }
  }
  async function test() { try { const { sent } = await api<{ sent: number }>('/push/test', {}); app.say(sent ? `Sent to ${count(sent, 'device')}.` : 'It didn’t reach any device. Turn alerts off and on again.'); } catch (e) { app.say(messageOf(e)); } }
  async function out() { await turnOff().catch(() => {}); await api('/auth/sign-out', {}); app.me = null; await goto('/'); }
  async function remove() { try { await turnOff().catch(() => {}); await api('/me', undefined, 'DELETE'); await api('/auth/sign-out', {}).catch(() => {}); app.me = null; await goto('/'); } catch (e) { app.say(messageOf(e)); } }
  const set = <K extends keyof Prefs>(k: K) => (v: Prefs[K]) => void app.pref(k, v);
</script>
{#if app.me}
<main class="screen tabbed">
  <Head title="You" />
  <div class="panel row" style="flex-wrap:nowrap"><Avatar portrait={me.portrait} xl /><div class="stack" style="gap:8px"><div><h2>{me.name}</h2><p class="mute">{me.title}</p></div><a class="btn small" href="/portrait">Change portrait</a></div></div>
  {#if me.guest}<div class="panel stack"><h2>You’re a guest</h2><p>Your moose lives in this browser only. Add an email to keep it.</p><a class="btn main wide" href="/signin">Add my email</a></div>{/if}
  <section class="panel"><h2>Alerts</h2>
    <Switch title="Ring this device" note="Ask us to interrupt you." first checked={on} onchange={alerts} />
    <Switch title="It’s my turn" checked={p.turn} onchange={set('turn')} />
    <label class="toggle"><span><b>Remind me</b><br /><span class="mute">Once, if I still haven’t played.</span></span><select value={p.nudge} onchange={(e) => set('nudge')(e.currentTarget.value as Prefs['nudge'])}><option value="2">After 2 hours</option><option value="4">After 4 hours</option><option value="0">Never</option></select></label>
    <Switch title="I’m invited to a game" checked={p.invite} onchange={set('invite')} />
    <Switch title="A game ends" checked={p.ended} onchange={set('ended')} />
    <Switch title="Somebody honks at me" checked={p.honks} onchange={set('honks')} />
    <Switch title="Quiet hours" note="Turn alerts wait until morning." checked={p.quiet} onchange={set('quiet')} />
    {#if p.quiet}<div class="toggle" style="border:0;padding-top:0"><span class="times"><input type="time" value={p.from} aria-label="Quiet from" onchange={(e) => { if (e.currentTarget.value) set('from')(e.currentTarget.value); }} /> to <input type="time" value={p.to} aria-label="Quiet until" onchange={(e) => { if (e.currentTarget.value) set('to')(e.currentTarget.value); }} /></span></div>{/if}
    {#if on}<button class="btn small wide" style="margin-top:10px" onclick={test}><Icon name="bell" />Try it</button>{/if}
  </section>
  <section class="panel"><h2>At the table</h2>
    <Switch title="Honks and coins" first checked={p.sound} onchange={set('sound')} />
    <Switch title="Ask before I end a turn" checked={p.confirm} onchange={set('confirm')} />
    <label class="toggle"><span><b>Moose movement</b></span><select value={p.motion} onchange={(e) => set('motion')(e.currentTarget.value as Prefs['motion'])}><option value="full">Lively</option><option value="calm">Blinking only</option><option value="none">Perfectly still</option></select></label>
  </section>
  <section class="panel stack"><h2>Account</h2>{#if me.email}<p>{me.email}</p><a class="btn small wide" href="/password">{me.hasPassword ? 'Change my password' : 'Pick a password'}</a>{/if}<button class="btn small wide" onclick={() => (install = true)}>Add to Home Screen</button><a class="btn small wide" href="/api/me/export" download>Get a copy of my data</a>{#if !me.guest}<button class="btn small wide" onclick={out}>Sign out</button>{/if}<button class="link" onclick={() => (leaving = true)}>Delete my {me.guest ? 'moose' : 'account'}</button></section>
</main>
<Tabs />
{/if}
{#if install}<InstallSheet onclose={() => (install = false)} />{/if}
{#if leaving}<Sheet label="Delete my account" onclose={() => (leaving = false)}><h2>Delete everything?</h2><p>Your portrait, friends and history go for good. A butler finishes your open games.</p><button class="btn main wide" onclick={remove}>Delete it all</button><button class="btn wide" onclick={() => (leaving = false)}>Keep it</button></Sheet>{/if}
