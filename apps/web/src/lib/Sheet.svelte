<script lang="ts">
  import type { Snippet } from 'svelte';
  let { label, onclose, children, pay = false }: { label: string; onclose: () => void; children: Snippet; pay?: boolean } = $props();
  const show = (d: HTMLDialogElement) => { d.showModal(); return () => d.close(); };
</script>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class={['sheet', { pay }]} aria-label={label} {@attach show} oncancel={(e) => { e.preventDefault(); onclose(); }} onclick={(e) => { if (e.target === e.currentTarget) onclose(); }}>
  <div>{@render children()}</div>
</dialog>
