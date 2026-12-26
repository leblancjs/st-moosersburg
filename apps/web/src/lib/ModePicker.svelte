<script lang="ts">
  import { MODES, type Mode } from '@moose/game';
  let { mode = $bindable() }: { mode: Mode } = $props();
</script>
<fieldset class="choice"><legend>Rules</legend>{#each Object.entries(MODES) as [k, m] (k)}<label><input type="radio" name="mode" value={k} bind:group={mode} /><span><b>{m.name}</b><span class="mute">{m.blurb}</span></span></label>{/each}</fieldset>
<p><a href="/rules?mode={mode}">Show me how this one works</a></p>
