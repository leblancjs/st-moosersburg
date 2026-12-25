<script lang="ts">
  import '@fontsource/anton/latin-400.css';
  import '@fontsource/patrick-hand/latin-400.css';
  import '@fontsource/patrick-hand/latin-ext-400.css';
  import '../app.css';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';
  import { messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';

  let { children }: LayoutProps = $props();
  let ready = $state(false), failed = $state('');
  /** These work without being signed in. */
  const open = $derived(['/', '/signin', '/rules', '/gallery'].includes(page.url.pathname) || page.url.pathname.startsWith('/j/'));

  async function boot() {
    failed = '';
    try { await app.load(); ready = true; } catch (e) { failed = messageOf(e); }
  }
  $effect(() => { void boot(); });
  $effect(() => { if (ready && !app.me && !open) void goto('/', { replaceState: true }); });
  $effect(() => {
    const heard = (e: MessageEvent) => { if (e.data?.go) void goto(new URL(e.data.go).pathname); };
    navigator.serviceWorker?.addEventListener('message', heard);
    return () => navigator.serviceWorker?.removeEventListener('message', heard);
  });
</script>
<svelte:window onbeforeinstallprompt={(e: Event) => { e.preventDefault(); app.installer = e as unknown as { prompt(): Promise<unknown> }; }} />
<div class={['app', `motion-${app.me?.prefs.motion ?? 'full'}`]}>
  {#if ready && (app.me || open)}{@render children()}
  {:else if failed}<main class="wait"><h1>uh oh</h1><p>{failed}</p><button class="btn main" onclick={boot}>Try again</button></main>
  {:else}<main class="wait"><p>Sharpening the pen…</p></main>{/if}
</div>
<div id="toast" role="status">{#if app.toast}{#key app.toast}<p>{app.toast}</p>{/key}{/if}</div>
