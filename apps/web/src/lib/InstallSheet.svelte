<script lang="ts">
  import { app } from './app.svelte.ts';
  import Sheet from './Sheet.svelte';
  let { onclose }: { onclose: () => void } = $props();
</script>
<Sheet label="Add to Home Screen" {onclose}>
  <h2>Add it to your Home Screen</h2>
  <ol class="stack"><li><b>On iPhone or iPad:</b> tap Share, then “Add to Home Screen”. Open the game from the new icon and turn alerts on there. Apple only allows alerts this way.</li><li><b>On Android or a computer:</b> your browser offers to install it. Alerts also work without installing.</li></ol>
  {#if app.installer}<button class="btn main wide" onclick={async () => { await app.installer?.prompt(); app.installer = null; onclose(); }}>Install it now</button><button class="link" onclick={onclose}>Not now</button>
  {:else}<button class="btn main wide" onclick={onclose}>Got it</button>{/if}
</Sheet>
