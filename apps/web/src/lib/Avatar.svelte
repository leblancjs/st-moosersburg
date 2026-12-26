<script lang="ts">
  import { drawPortrait, type Portrait } from '@moose/moose';
  let { portrait, still = false, xl = false }: { portrait: Portrait | Record<string, unknown>; still?: boolean; xl?: boolean } = $props();
  const svg = $derived(drawPortrait(portrait as Portrait, { still }));
</script>
<span class={["av", { xl }]}>{@html svg}</span>
