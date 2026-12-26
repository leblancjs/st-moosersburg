<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, messageOf } from '#lib/api.ts';
  import { app } from '#lib/app.svelte.ts';
  $effect(() => { api<{ name: string }>(`/friends/${encodeURIComponent(page.params.code!)}`, {}).then((f) => app.say(`${f.name} is your friend now. No refunds.`), (e) => app.say(messageOf(e))).finally(() => goto('/friends', { replaceState: true })); });
</script>
<main class="wait"><p>Making friends…</p></main>
