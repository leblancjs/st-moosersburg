<script lang="ts">
  import { goto } from '$app/navigation';
  import { drawCard } from '@moose/moose';
  import { turnOn } from '#lib/alerts.ts';
  import { app } from '#lib/app.svelte.ts';
  import Head from '#lib/Head.svelte';
  import Icon from '#lib/Icon.svelte';
  import InstallSheet from '#lib/InstallSheet.svelte';
  let install = $state(false), err = $state('');
  async function allow() { const no = await turnOn(); if (no === 'install') install = true; else if (no) err = no; else { app.say('Alerts are on.'); await goto('/home'); } }
</script>
<main class="screen">
  <Head title="Can we bug you?" />
  <div style="width:62%;margin:0 auto">{@html drawCard('watch', { frame: false })}</div>
  <div class="panel stack"><p>We ring when it’s your turn, so you can close the app and get on with your life.</p><p class="mute">Never at night, unless you change it. One ring and one reminder per turn.</p><p class="err" role="alert">{err}</p><button class="btn main wide" onclick={allow}><Icon name="bell" />Ring me on my turn</button><a class="btn wide" href="/home">Not now</a></div>
  <button class="link" onclick={() => (install = true)}>On an iPhone? Add the game to your Home Screen first</button>
</main>
{#if install}<InstallSheet onclose={() => (install = false)} />{/if}
