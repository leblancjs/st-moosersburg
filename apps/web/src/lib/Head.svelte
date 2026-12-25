<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  let { title, back, children }: { title: string; back?: string; children?: Snippet } = $props();
</script>
<header class="head">{#if back}<a class="icon" href={back} aria-label="Back"><Icon name="back" /></a>{/if}<h1>{title}</h1>{@render children?.()}</header>
